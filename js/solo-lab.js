import{G,dst,loadM,findP,unp,sgt,prj}from'./solo-lab-core.js?v=2';
const $=i=>document.getElementById(i),sd=(i,v)=>$(i).style.display=v,log=m=>$('log').textContent=m;
let tA=35.7565,tB=139.8756,sv,svc,role='h',pick=0,al=1,lq=0,sp=0,mm,mOn=0,mkH,mkO,mkC,mkL;
window.gm_authFailure=()=>{sd('boot','flex');$('sb2').disabled=0;log('Maps認証エラー(キー確認)');};
[['柴又参道',35.7565,139.8756],['浅草路地',35.7111,139.7963],['ディズニーパリ',48.8719,2.7766],['丸の内路地',35.6804,139.7636]].forEach((v,i)=>{
const b=document.createElement('button');b.className='pb'+(i?'':' on');b.textContent=v[0];
b.onclick=()=>{document.querySelectorAll('.pb').forEach(x=>x.classList.remove('on'));b.classList.add('on');[tA,tB]=[v[1],v[2]];$('qm').textContent='選択：'+v[0];};$('pr').append(b);});
$('qb').onclick=async()=>{const q=$('qi').value.trim();if(!q||Date.now()-lq<1800)return;lq=Date.now();$('qm').textContent='...';
try{const j=await(await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent(q))).json();
if(!j[0])return $('qm').textContent='なし';tA=+j[0].lat;tB=+j[0].lon;$('qm').textContent=j[0].display_name.slice(0,16);}catch{$('qm').textContent='失敗';}};
const rec=()=>{const p=sv?.getPano(),pos=sv?.getPosition();if(p&&pos)G.set(p,{a:pos.lat(),b:pos.lng(),ls:(sv.getLinks()||[]).map(l=>({p:l.pano,h:l.heading||0}))});};
$('sb2').onclick=async()=>{$('sb2').disabled=1;try{await loadM(log);svc=svc||new google.maps.StreetViewService();
log('③道路SV検索...');const d=await findP(svc,tA,tB);if(!d){log('付近にSVなし。別場所を選択');$('sb2').disabled=0;return;}
const pId=d.location.pano,hd=d.links?.[0]?.heading||0;sp=0;$('lk').disabled=1;
if(!sv){sv=new google.maps.StreetViewPanorama($('sv'),{pano:pId,pov:{heading:hd,pitch:0},zoom:1,visible:true,addressControl:false,fullscreenControl:false,motionTrackingControl:false,showRoadLabels:false});
['pano_changed','position_changed','links_changed','pov_changed','zoom_changed'].forEach(e=>sv.addListener(e,()=>{rec();drw();}));onresize=drw;}
else{sv.setPano(pId);sv.setPov({heading:hd,pitch:0});sv.setZoom(1);sv.setVisible(true);}
sd('boot','none');sd('hd','flex');sd('ft','flex');setR('h');setTimeout(()=>{google.maps.event.trigger(sv,'resize');rec();drw();},120);
}catch(e){log('エラー:'+e.message);$('sb2').disabled=0;}};
$('pl').onclick=()=>{sd('boot','flex');$('sb2').disabled=0;$('sb2').textContent='移動(SV再利用)';};
$('mb').onclick=()=>{mOn=!mOn;sd('mmWrap',mOn?'flex':'none');if(mOn&&window.L){if(!mm){mm=L.map('mmBox',{zoomControl:false,attributionControl:false}).setView([tA,tB],18);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(mm);}setTimeout(()=>{mm.invalidateSize();updM(1);},80);}};
function updM(ok){if(!mOn||!mm||!sv?.getPosition())return;const pos=sv.getPosition(),p=[pos.lat(),pos.lng()];
mkO?mkO.setLatLng(p):mkO=L.circleMarker(p,{radius:6,color:'#fff',weight:2,fillColor:'#ff1744',fillOpacity:1}).addTo(mm);
if(sp){const h=[sp.a,sp.b],c=ok?'#00e676':'#ff1744',da=ok?'':'4,4';
mkH?(mkH.setLatLng(h),mkC.setLatLng(h)):(mkH=L.circleMarker(h,{radius:6,color:'#000',weight:2,fillColor:'#00e676',fillOpacity:1}).addTo(mm),mkC=L.circle(h,{radius:28,color:'#00e5ff',weight:1,fillOpacity:.08}).addTo(mm));
mkL?(mkL.setLatLngs([p,h]),mkL.setStyle({color:c,dashArray:da})):mkL=L.polyline([p,h],{color:c,weight:2,dashArray:da}).addTo(mm);}
mm.panTo(p,{animate:false});}
$('im').onchange=e=>{const f=e.target.files?.[0];if(!f)return;const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=160;const s=Math.min(i.width,i.height);c.getContext('2d').drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,160,160);$('av').style.backgroundImage='url('+c.toDataURL('image/jpeg',.76)+')';$('av').textContent='';};i.src=URL.createObjectURL(f);};
$('pk').onclick=()=>{pick=!pick;sd('tp',pick?'block':'none');$('st').textContent=pick?'壁や看板をタップ！':'位置タップを押す';};
$('tp').onclick=e=>{const pos=sv?.getPosition();if(!pos)return;rec();sp=unp(e.clientX,e.clientY,innerWidth,innerHeight,sv.getPov(),sv.getZoom(),pos.lat(),pos.lng(),sv.getPano(),sv.getLinks());pick=0;sd('tp','none');$('lk').disabled=0;$('st').textContent='設置OK！決定➔鬼へ';drw();};
function setR(r){role=r;pick=0;sd('tp','none');const h=r==='h';$('rb').textContent=h?'①隠れ役':'②鬼役';$('rb').className=h?'bg h':'bg';sd('hc',h?'flex':'none');sd('oc',h?'none':'flex');$('st').textContent=h?'歩いて位置タップで設置':'鬼:3歩離れる・地図で検証';drw();}
$('lk').onclick=()=>setR('o');$('bk').onclick=()=>setR('h');$('al').onclick=()=>{al=!al;$('al').textContent='案1:'+(al?'ON':'OFF');drw();};
$('aw').onclick=async()=>{if(!sv||!svc)return;$('aw').disabled=1;let c=sv.getPano(),pv='';
for(let n=0;n<3;n++){const d=await new Promise(r=>svc.getPanorama({pano:c},(x,s)=>r(s==='OK'?x:0)));if(!d?.links?.length)break;
G.set(c,{a:d.location.latLng.lat(),b:d.location.latLng.lng(),ls:d.links.map(l=>({p:l.pano,h:l.heading||0}))});
const nx=d.links.find(l=>l.pano!==pv&&l.pano!==sp?.p)||d.links[0];pv=c;c=nx.pano;}sv.setPano(c);$('aw').disabled=0;};
function drw(){const el=$('ps'),pos=sv?.getPosition();if(!pos)return sd('ps','none');if(!sp){$('dt').textContent='未設置';updM(1);return sd('ps','none');}
const op=sv.getPano(),oa=pos.lat(),ob=pos.lng(),d=dst(oa,ob,sp.a,sp.b);$('dt').textContent=d.toFixed(1)+'m';
let ok=1;if(role==='o')[ok,$('st').textContent]=sgt(sp,op,oa,ob,sv.getLinks()||[],d,al);
updM(ok);if(!ok)return sd('ps','none');const pr=prj(sp,op,oa,ob,d,sv.getPov(),sv.getZoom(),innerWidth,innerHeight,al);if(!pr)return sd('ps','none');
Object.assign(el.style,{width:84*pr.sc+'px',height:110*pr.sc+'px',left:pr.sx+'px',top:pr.sy+'px',display:'block'});}
$('ps').onclick=()=>{if(role!=='o')return;try{const a=new(AudioContext||webkitAudioContext)(),t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='sawtooth';o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(48,t+.3);g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.32);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.33);}catch{}sd('ci','flex');setTimeout(()=>sd('ci','none'),1300);};
$('ci').onclick=()=>sd('ci','none');