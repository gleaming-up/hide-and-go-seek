import { distMeters, xyToLatLng } from './wall-projector.js';
let lMap=null,lMk=null,lCir=null,mMap=null,mCir=null,mPin=null,mCone=null,pano=null,svSvc=null;
const listeners=[];
let cdUntil=0,moveCdMs=350,lastPano='',spectating=false,skipGuard=false;
const OSM='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export function initLobbyMap(boxId,lat=35.6329,lng=139.8804,rad=150,onMoved=null){
const el=document.getElementById(boxId);
if(!el||!window.L)return null;
if(lMap){setTimeout(()=>lMap.invalidateSize(),60);return lMap;}
lMap=L.map(el,{zoomControl:true,attributionControl:true}).setView([lat,lng],16);
L.tileLayer(OSM,{maxZoom:19,attribution:'&copy; OSM'}).addTo(lMap);
lCir=L.circle([lat,lng],{radius:rad,color:'#00e5ff',fillColor:'#00e5ff',fillOpacity:.16,weight:2}).addTo(lMap);
lMk=L.marker([lat,lng],{draggable:true}).addTo(lMap);
lMk.on('drag',()=>{if(lCir)lCir.setLatLng(lMk.getLatLng());});
const notify=(ll)=>{lMk.setLatLng(ll);if(lCir)lCir.setLatLng(ll);if(typeof onMoved==='function')onMoved(Number(ll.lat.toFixed(6)),Number(ll.lng.toFixed(6)));};
lMk.on('dragend',()=>notify(lMk.getLatLng()));
lMap.on('click',e=>{if(e&&e.latlng)notify(e.latlng);});
return lMap;
}
export function updateLobbyMapShape(lat,lng,rad,fly=false){
if(!lMap||!lMk||!lCir)return;
const c=lMk.getLatLng();
if(Math.abs(c.lat-lat)>2e-5||Math.abs(c.lng-lng)>2e-5){
lMk.setLatLng([lat,lng]);lCir.setLatLng([lat,lng]);
if(fly)lMap.setView([lat,lng],16);
}
lCir.setRadius(Number(rad||150));
}
export function initGameMinimap(boxId,cLat,cLng,rad){
const el=document.getElementById(boxId);
if(!el||!window.L)return;
if(!mMap){
mMap=L.map(el,{zoomControl:false,attributionControl:false,dragging:false,scrollWheelZoom:false,doubleClickZoom:false,touchZoom:false}).setView([cLat,cLng],16);
L.tileLayer(OSM,{maxZoom:19}).addTo(mMap);
mCir=L.circle([cLat,cLng],{radius:rad,color:'#00e5ff',fillColor:'#00e5ff',fillOpacity:.14,weight:2}).addTo(mMap);
mPin=L.circleMarker([cLat,cLng],{radius:4,color:'#ffe600',fillColor:'#ffe600',fillOpacity:1}).addTo(mMap);
mCone=L.polygon([[cLat,cLng],[cLat,cLng],[cLat,cLng]],{color:'#00e676',fillColor:'#00e676',fillOpacity:.45,weight:2}).addTo(mMap);
}else{
mMap.setView([cLat,cLng],16);mCir.setLatLng([cLat,cLng]);mCir.setRadius(rad);mPin.setLatLng([cLat,cLng]);
}
setTimeout(()=>mMap&&mMap.invalidateSize(),80);
}
export function refreshMinimapSize(){if(mMap)setTimeout(()=>mMap.invalidateSize(),50);}
export function updateGameMinimapCone(lat,lng,hdg=0,isOni=false){
if(!mMap||!mCone||typeof lat!=='number'||typeof lng!=='number')return;
const col=isOni?'#ff1744':'#00e676',r1=(hdg-28)*Math.PI/180,r2=(hdg+28)*Math.PI/180;
const p1=xyToLatLng(Math.sin(r1)*24,Math.cos(r1)*24,lat,lng),p2=xyToLatLng(Math.sin(r2)*24,Math.cos(r2)*24,lat,lng);
mCone.setStyle({color:col,fillColor:col});
mCone.setLatLngs([[lat,lng],[p1.lat,p1.lng],[p2.lat,p2.lng]]);
mMap.panTo([lat,lng],{animate:false});
}
export function ensureSinglePanorama(cid='svContainer'){
if(!window.google||!window.google.maps)throw new Error('Maps API not loaded');
if(!svSvc)svSvc=new google.maps.StreetViewService();
if(pano)return pano;
pano=new google.maps.StreetViewPanorama(document.getElementById(cid),{
position:{lat:35.6329,lng:139.8804},pov:{heading:0,pitch:0},zoom:1,
addressControl:false,fullscreenControl:false,motionTracking:false,motionTrackingControl:false,
showRoadLabels:false,enableCloseButton:false,clickToGo:true,linksControl:true,panControl:true,zoomControl:false
});
const emit=()=>{
const pos=pano.getPosition(),pov=pano.getPov()||{heading:0,pitch:0};
if(!pos)return;
const s={lat:Number(pos.lat().toFixed(6)),lng:Number(pos.lng().toFixed(6)),pano:String(pano.getPano()||''),hdg:Number((pov.heading||0).toFixed(1)),pit:Number((pov.pitch||0).toFixed(1)),zoom:Number((pano.getZoom()??1).toFixed(2))};
for(const fn of listeners)fn(s);
};
pano.addListener('pano_changed',()=>{
const cur=String(pano.getPano()||'');
if(!spectating&&!skipGuard&&lastPano&&cur&&cur!==lastPano){
const now=Date.now();
if(now<cdUntil){skipGuard=true;pano.setPano(lastPano);setTimeout(()=>{skipGuard=false;},60);return;}
cdUntil=now+moveCdMs;
}
if(cur)lastPano=cur;
emit();
});
pano.addListener('position_changed',emit);
pano.addListener('pov_changed',emit);
pano.addListener('zoom_changed',emit);
return pano;
}
export function onPanoramaPose(cb){listeners.push(cb);}
export function applyMovementOptions({mode='hide',spectator=false,festivalDash=false,moveCd=350}){
spectating=Boolean(spectator);moveCdMs=moveCd;
if(!pano)return;
if(spectating){
pano.setOptions({clickToGo:false,linksControl:false,panControl:false,scrollwheel:false,disableDoubleClickZoom:true});
return;
}
const ctg=(mode==='hide')||Boolean(festivalDash);
pano.setOptions({clickToGo:ctg,linksControl:true,panControl:true,scrollwheel:true,disableDoubleClickZoom:!ctg});
}
export function warpPanorama({panoId='',lat,lng,hdg=0,pit=0,zoom=1}){
if(!pano)return;
skipGuard=true;
if(panoId){lastPano=panoId;pano.setPano(panoId);}
else if(typeof lat==='number'&&typeof lng==='number')pano.setPosition({lat,lng});
pano.setPov({heading:Number(hdg||0),pitch:Number(pit||0)});
pano.setZoom(Number(zoom??1));
setTimeout(()=>{lastPano=String(pano.getPano()||lastPano||'');skipGuard=false;},120);
}
export function getCurrentPose(){
if(!pano||!pano.getPosition())return null;
const pos=pano.getPosition(),pov=pano.getPov()||{heading:0,pitch:0};
return{lat:Number(pos.lat().toFixed(6)),lng:Number(pos.lng().toFixed(6)),pano:String(pano.getPano()||''),hdg:Number((pov.heading||0).toFixed(1)),pit:Number((pov.pitch||0).toFixed(1)),zoom:Number((pano.getZoom()??1).toFixed(2))};
}
function getByLoc(lat,lng,radius,outdoor){
return new Promise(res=>{
if(!svSvc)svSvc=new google.maps.StreetViewService();
const q={location:{lat,lng},radius,preference:google.maps.StreetViewPreference.NEAREST};
if(outdoor)q.source=google.maps.StreetViewSource.OUTDOOR;
svSvc.getPanorama(q,(d,st)=>res(st==='OK'&&d&&d.location?d:null));
});
}
function getById(pid){
return new Promise(res=>{
if(!svSvc)svSvc=new google.maps.StreetViewService();
svSvc.getPanorama({pano:pid},(d,st)=>res(st==='OK'&&d&&d.location?d:null));
});
}
async function verifyGraph(seed,maxN=10,limitMs=2800){
const t0=Date.now();
if(!seed||!seed.location||!Array.isArray(seed.links)||!seed.links.length)return{ok:false,nodes:[]};
const sLL=seed.location.latLng,sLat=sLL.lat(),sLng=sLL.lng(),vis=new Map();
vis.set(seed.location.pano,{pano:seed.location.pano,lat:Number(sLat.toFixed(6)),lng:Number(sLng.toFixed(6))});
const q=seed.links.map(l=>l.pano).filter(Boolean).slice(0,4);
let maxD=0;
while(q.length&&vis.size<maxN&&(Date.now()-t0)<limitMs){
const pid=q.shift();
if(!pid||vis.has(pid))continue;
const d=await getById(pid);
if(!d||!d.location||!d.location.latLng)continue;
const lat=d.location.latLng.lat(),lng=d.location.latLng.lng(),sp=distMeters(sLat,sLng,lat,lng);
if(sp>maxD)maxD=sp;
vis.set(pid,{pano:pid,lat:Number(lat.toFixed(6)),lng:Number(lng.toFixed(6))});
for(const lk of(d.links||[]))if(lk&&lk.pano&&!vis.has(lk.pano)&&q.length<12)q.push(lk.pano);
if(vis.size>=maxN&&maxD>=24)break;
}
return{ok:vis.size>=4&&maxD>=24,nodes:Array.from(vis.values())};
}
export async function findConnectedSpawnPano(cLat,cLng,rad=150,outdoor=true,randOff=true){
const dl=Date.now()+3000;
for(let i=0;i<4;i++){
if(Date.now()>dl)break;
let qLat=cLat,qLng=cLng;
if(randOff&&i<3){
const a=Math.random()*Math.PI*2,r=Math.random()*Math.max(20,rad*0.68),p=xyToLatLng(Math.sin(a)*r,Math.cos(a)*r,cLat,cLng);
qLat=p.lat;qLng=p.lng;
}
let c=await getByLoc(qLat,qLng,Math.max(55,Math.round(rad*0.6)),outdoor);
if(!c&&outdoor)c=await getByLoc(qLat,qLng,Math.max(65,Math.round(rad*0.7)),false);
if(!c)continue;
const g=await verifyGraph(c,10,Math.max(600,dl-Date.now()));
if(g.ok)return{ok:true,seed:g.nodes[0],nodes:g.nodes};
}
const fb=await getByLoc(cLat,cLng,Math.max(100,rad),false);
if(fb&&fb.location&&fb.location.latLng){
const n={pano:fb.location.pano,lat:Number(fb.location.latLng.lat().toFixed(6)),lng:Number(fb.location.latLng.lng().toFixed(6))};
return{ok:true,seed:n,nodes:[n]};
}
return{ok:false,seed:null,nodes:[]};
}
export async function stepDashForward(steps=2){
if(!pano)return false;
let cur=pano.getPano(),moved=false;
const hdg=(pano.getPov()&&pano.getPov().heading)||0;
for(let i=0;i<steps;i++){
const d=i===0?{links:pano.getLinks()}:await getById(cur);
const lks=(d&&d.links)||[];
if(!lks.length)break;
let best=null,bd=999;
for(const lk of lks){
if(!lk||!lk.pano)continue;
const df=Math.abs((((lk.heading||0)-hdg+540)%360)-180);
if(df<bd){bd=df;best=lk;}
}
if(!best||bd>85)break;
cur=best.pano;moved=true;
}
if(moved&&cur)warpPanorama({panoId:cur,hdg,pit:(pano.getPov()&&pano.getPov().pitch)||0,zoom:pano.getZoom()||1});
return moved;
}