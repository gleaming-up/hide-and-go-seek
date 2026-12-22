import{polys,preloadWalls,snapWall}from'./solo-lab-wall.js?v=3';
import{dst,loadM,findP,unp,sgt,prj}from'./solo-lab-core.js?v=3';
const $=i=>document.getElementById(i),sd=(i,v)=>$(i).style.display=v,log=m=>$('log').textContent=m;
let tA=48.8719,tB=2.7766,sv,svc,role='h',pick=0,al=1,lq=0,sp=0,mm,mOn=0,mkS,mkW,mkO,mkL,bLay;
window.gm_authFailure=()=>{sd('boot','flex');$('sb2').disabled=0;log('Maps認証Err');};
[['ディズニー・パリ',48.8719,2.7766],['柴又参道',35.7565,139.8756],['浅草路地',35.7111,139.7963],['丸の内路地',35.6804,139.7636]].forEach((v,i)=>{
const b=document.createElement('button');b.className='pb'+(i?'':' on');b.textContent=v[0];
b.onclick=()=>{document.querySelectorAll('.pb').forEach(x=>x.classList.remove('on'));b.classList.add('on');[tA,tB]=[v[1],v[2]];$('qm').textContent=v[0];};$('pr').append(b);});
$('qb').onclick=async()=>{const q=$('qi').value.trim();if(!q||Date.now()-lq<1800)return;lq=Date.now();
try{const j=await(await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent(q))).json();
if(j[0]){tA=+j[0].lat;tB=+j[0].lon;$('qm').textContent=j[0].display_name.slice(0,14);}}catch{}};
const dPol=()=>{if(mm&&window.L){bLay?.remove();bLay=L.layerGroup(polys.map(p=>L.polygon(p,{color:'#38bdf8',weight:1,fillOpacity:.2}))).addTo(mm);}};
async function sWal(a,b){$('wl').textContent='壁'+(await preloadWalls(a,b))+'棟';if(sp){Object.assign(sp,snapWall(sp.a,sp.b,sp.hd,sp.pt));drw();}dPol();}
$('sb2').onclick=async()=>{$('sb2').disabled=1;try{await loadM(log);svc=svc||new google.maps.StreetViewService();
const d=await findP(svc,tA,tB);if(!d){log('SVなし');$('sb2').disabled=0;return;}
const pId=d.location.pano,hd=d.links?.[0]?.heading||0,ll=d.location.latLng;sp=0;$('lk').disabled=1;
if(!sv){sv=new google.maps.StreetViewPanorama($('sv'),{pano:pId,pov:{heading:hd,pitch:0},zoom:1,addressControl:0,fullscreenControl:0,motionTrackingControl:0,showRoadLabels:0});
['pano_changed','position_changed','links_changed','pov_changed','zoom_changed'].forEach(e=>sv.addListener(e,drw));onresize=drw;}
else{sv.setPano(pId);sv.setPov({heading:hd,pitch:0});sv.setZoom(1);}
sd('boot','none');sd('hd','flex');sd('ft','flex');setR('h');sWal(ll.lat(),ll.lng());
setTimeout(()=>{google.maps.event.trigger(sv,'resize');drw();},120);
}catch(e){log('Err:'+e.message);$('sb2').disabled=0;}};
$('pl').onclick=()=>{sd('boot','flex');$('sb2').disabled=0;};
$('mb').onclick=()=>{mOn=!mOn;sd('mmWrap',mOn?'block':'none');if(mOn&&window.L){if(!mm){mm=L.map('mmBox',{zoomControl:0,attributionControl:0}).setView([tA,tB],18);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(mm);}dPol();setTimeout(()=>{mm.invalidateSize();updM(1);},80);}};
function updM(ok){if(!mOn||!mm||!sv?.getPosition())return;const pos=sv.getPosition(),p=[pos.lat(),pos.lng()],dot=(ll,r,f)=>L.circleMarker(ll,{radius:r,color:'#000',weight:2,fillColor:f,fillOpacity:1}).addTo(mm);
mkO?mkO.setLatLng(p):mkO=dot(p,5,'#ff1744');
if(sp){const s0=[sp.a,sp.b],w0=al?[sp.aa,sp.ab]:[sp.la5,sp.ln5],c=ok?'#00e676':'#ff1744',da=ok?'':'4,4';
mkS?mkS.setLatLng(s0):mkS=dot(s0,4,'#38bdf8');mkW?mkW.setLatLng(w0):mkW=dot(w0,6,'#ffe600');
mkL?(mkL.setLatLngs([p,w0]),mkL.setStyle({color:c,dashArray:da})):mkL=L.polyline([p,w0],{color:c,weight:2,dashArray:da}).addTo(mm);}
mm.panTo(p,{animate:0});}
$('im').onchange=e=>{const f=e.target.files?.[0];if(!f)return;const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=160;const s=Math.min(i.width,i.height);c.getContext('2d').drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,160,160);$('av').style.backgroundImage='url('+c.toDataURL('image/jpeg',.75)+')';$('av').textContent='';};i.src=URL.createObjectURL(f);};
$('pk').onclick=()=>{pick=!pick;sd('tp',pick?'block':'none');$('st').textContent=pick?'奥の壁をタップ！':'位置タップを押す';};
$('tp').onclick=e=>{const pos=sv?.getPosition();if(!pos)return;sWal(pos.lat(),pos.lng());sp=unp(e.clientX,e.clientY,innerWidth,innerHeight,sv.getPov(),sv.getZoom(),pos.lat(),pos.lng(),sv.getPano(),sv.getLinks());pick=0;sd('tp','none');$('lk').disabled=0;$('ptLbl').textContent=sp.hit?'WALL':'GND';$('st').textContent=sp.mode+'！決定➔鬼へ';drw();};
function setR(r){role=r;pick=0;sd('tp','none');const h=r==='h';$('rb').textContent=h?'①隠れ役':'②鬼役';$('rb').className=h?'bg h':'bg';sd('hc',h?'flex':'none');sd('oc',h?'none':'flex');$('st').textContent=h?'位置タップで設置':'鬼:3歩・地図で確認';drw();}
$('lk').onclick=()=>setR('o');$('bk').onclick=()=>setR('h');$('al').onclick=()=>{al=!al;$('al').textContent='壁吸着:'+(al?'ON':'OFF');drw();};
$('aw').onclick=()=>{let c=sv?.getPano(),pv='',n=0,t=setInterval(()=>{const ls=sv?.getLinks()||[],p=ls.find(l=>l.pano!==pv&&l.pano!==sp?.p)||ls[0];if(!p||n++>=3)return clearInterval(t);pv=c;sv.setPano(c=p.pano);},300);};
function drw(){const el=$('ps'),pos=sv?.getPosition();if(!pos)return sd('ps','none');if(!sp){$('dt').textContent='未設置';updM(1);return sd('ps','none');}
const op=sv.getPano(),oa=pos.lat(),ob=pos.lng(),d=dst(oa,ob,sp.a,sp.b),da=dst(oa,ob,al?sp.aa:sp.la5,al?sp.ab:sp.ln5);$('dt').textContent='壁'+da.toFixed(1)+'m';
let ok=1;if(role==='o')[ok,$('st').textContent]=sgt(sp,op,oa,ob,sv.getLinks()||[],d,al);
updM(ok);if(!ok)return sd('ps','none');const pr=prj(sp,oa,ob,sv.getPov(),sv.getZoom(),innerWidth,innerHeight,al);if(!pr)return sd('ps','none');
Object.assign(el.style,{width:84*pr.sc+'px',height:110*pr.sc+'px',left:pr.sx+'px',top:pr.sy+'px',display:'block'});}
$('ps').onclick=()=>{if(role!=='o')return;try{const a=new(AudioContext||webkitAudioContext)(),t=a.currentTime,o=a.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(50,t+.25);o.connect(a.destination);o.start();o.stop(t+.25);}catch{}sd('ci','flex');setTimeout(()=>sd('ci','none'),1300);};
$('ci').onclick=()=>sd('ci','none');