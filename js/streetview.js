import{MAPS_API_KEY,GAME_RULES as G,DEFAULT_AVATAR,calcDistanceM,calcBearingDeg}from"./config.js";
import{trackSvLoad,trackOobEvent}from"./telemetry.js";
let mapsP=null,lfMap=null,lfMk=null,lfCr=null,pano=null,svSvc=null,areaMode="outdoor",canMv=true,lastMv=0,goodPano=null,lastOob=false,poseCb=null,spec=false,curFl=0;
export function loadMapsApi(){
if(window.google&&window.google.maps)return Promise.resolve();
if(!mapsP)mapsP=new Promise((res,rej)=>{
const s=document.createElement("script");
s.src=`https://maps.googleapis.com/maps/api/js?key=${MAPS_API_KEY}&v=weekly`;
s.async=true;s.onload=res;s.onerror=()=>rej(new Error("Maps読込失敗"));
document.head.appendChild(s);
});
return mapsP;
}
export function initLobbyMap(elId,cfg,isHost,onPick){
const lat=Number(cfg.lat||35.6812),lng=Number(cfg.lng||139.7671),rad=Number(cfg.radius||150);
if(!lfMap){
lfMap=L.map(elId,{zoomControl:true}).setView([lat,lng],16);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"&copy; OSM",maxZoom:19}).addTo(lfMap);
lfMk=L.marker([lat,lng],{draggable:isHost}).addTo(lfMap);
lfCr=L.circle([lat,lng],{radius:rad,color:"#38bdf8",fillOpacity:.18}).addTo(lfMap);
lfMap.on("click",e=>{if(lfMk.dragging&&lfMk.dragging.enabled())onPick&&onPick(e.latlng.lat,e.latlng.lng);});
lfMk.on("dragend",()=>{const p=lfMk.getLatLng();onPick&&onPick(p.lat,p.lng);});
}else{
lfMap.setView([lat,lng],lfMap.getZoom());
lfMk.setLatLng([lat,lng]);lfCr.setLatLng([lat,lng]);lfCr.setRadius(rad);
if(lfMk.dragging)isHost?lfMk.dragging.enable():lfMk.dragging.disable();
setTimeout(()=>lfMap.invalidateSize(),80);
}
}
export async function ensurePanorama(el,center,mode,onPose,quotaFn){
await loadMapsApi();
areaMode=mode||"outdoor";poseCb=onPose;
if(!svSvc)svSvc=new google.maps.StreetViewService();
const src=areaMode==="outdoor"?google.maps.StreetViewSource.OUTDOOR:google.maps.StreetViewSource.DEFAULT;
const sp=await new Promise(res=>{
svSvc.getPanorama({location:center,radius:250,source:src},(d,st)=>{
if(st==="OK"&&d&&d.location)res({lat:d.location.latLng.lat(),lng:d.location.latLng.lng(),pano:d.location.pano});
else res({lat:center.lat,lng:center.lng,pano:null});
});
});
if(!pano){
if(quotaFn){const q=await quotaFn();if(!q.allowed)throw new Error(`本日の無料上限(${G.DAILY_SV_LIMIT}回)に達しました！`);}
trackSvLoad();
pano=new google.maps.StreetViewPanorama(el,{
position:{lat:sp.lat,lng:sp.lng},pov:{heading:0,pitch:0},zoom:1,
addressControl:false,showRoadLabels:false,fullscreenControl:false,motionTracking:false,enableCloseButton:false
});
pano.addListener("pano_changed",onPano);
pano.addListener("position_changed",()=>emit());
pano.addListener("pov_changed",()=>emit());
}else{
sp.pano?pano.setPano(sp.pano):pano.setPosition({lat:sp.lat,lng:sp.lng});
pano.setPov({heading:0,pitch:0});
}
goodPano=pano.getPano();lastOob=false;curFl=0;
setMovementEnabled(true);setSpectatorView(false);
setTimeout(()=>emit(true),150);
}
function getFl(loc){
if(!loc)return 0;
const s=String(loc.shortDescription||"")+" "+String(loc.description||"");
const m=s.match(/(B\d+|\d+F)/i);
if(m)return m[1].toUpperCase().startsWith("B")?-parseInt(m[1].slice(1),10):parseInt(m[1],10);
return /地下|駅構内|屋内/i.test(s)?-1:0;
}
function onPano(){
if(!pano||spec)return;
const now=Date.now(),cp=pano.getPano();
if((!canMv||now-lastMv<G.MOVE_COOLDOWN_MS)&&goodPano&&cp!==goodPano){pano.setPano(goodPano);return;}
lastMv=now;
if(!svSvc||!cp){goodPano=cp;emit(true,0);return;}
svSvc.getPanorama({pano:cp},(d,st)=>{
const fl=(st==="OK"&&d)?getFl(d.location):0;
if(areaMode==="outdoor"&&fl!==0&&goodPano&&cp!==goodPano){pano.setPano(goodPano);return;}
goodPano=cp;emit(true,fl);
});
}
function emit(force=false,fl=null){
if(!pano||spec||!poseCb)return;
const p=pano.getPosition(),v=pano.getPov();
if(!p)return;
if(fl!==null)curFl=fl;
poseCb({lat:p.lat(),lng:p.lng(),pano:pano.getPano()||"",heading:Math.round(v.heading||0),pitch:Math.round(v.pitch||0),floor:curFl},force);
}
export function setMovementEnabled(on){canMv=!!on;if(pano)pano.setOptions({linksControl:canMv&&!spec,clickToGo:canMv&&!spec});}
export function setSpectatorView(on){spec=!!on;if(pano)pano.setOptions({linksControl:!spec&&canMv,clickToGo:!spec&&canMv});}
export function applySpectatorPose(sk){
if(!pano||!spec||!sk||sk.lat==null)return;
if(sk.pano&&pano.getPano()!==sk.pano)pano.setPano(sk.pano);else pano.setPosition({lat:sk.lat,lng:sk.lng});
pano.setPov({heading:Number(sk.heading||0),pitch:Number(sk.pitch||0)});
}
export function checkBoundaryOob(pose,cfg){
if(!pose||pose.lat==null||!cfg)return false;
const oob=calcDistanceM(pose.lat,pose.lng,Number(cfg.lat),Number(cfg.lng))>Number(cfg.radius||150);
if(oob&&!lastOob)trackOobEvent();
return lastOob=oob;
}
export function renderProximityTargets(el,sk,hiders,canCatch,onCatch){
if(!el)return;
if(!sk||sk.lat==null||!canCatch){el.innerHTML="";return;}
const hdg=Number(sk.heading||0),out=[];
for(const h of hiders){
if(!h||h.caughtAt||h.lat==null)continue;
const d=calcDistanceM(sk.lat,sk.lng,h.lat,h.lng);
if(d>G.CAPTURE_RADIUS_M)continue;
const df=((calcBearingDeg(sk.lat,sk.lng,h.lat,h.lng)-hdg+540)%360)-180;
if(Math.abs(df)>47.5)continue;
const x=50+(df/47.5)*42,y=52+Math.min(14,(G.CAPTURE_RADIUS_M-d)*.4);
const nm=String(h.name||"標的").replace(/[<>&"']/g,"");
out.push(`<div class="floating-target" data-uid="${h.uid}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%"><img src="${h.avatar||DEFAULT_AVATAR}" alt=""><span>🎯 ${nm}(${Math.round(d)}m)確保!</span></div>`);
}
el.innerHTML=out.join("");
el.querySelectorAll(".floating-target").forEach(n=>{n.onclick=()=>onCatch&&onCatch(n.getAttribute("data-uid"));});
}