import{distMeters,latLngToXY}from'./wall-projector.js';
import{playPopSfx,iconHtml}from'./ui-assets.js';

export const FRAME_SKINS=['wanted','pirate','neon','comic'];
export const pickRandomFrameSkin=()=>FRAME_SKINS[(Math.random()*FRAME_SKINS.length)|0];
export const calcBeaconVisionRange=(r=150)=>Math.max(25,Math.min(65,Math.round((+r||150)*0.28)));

export function makeDefaultAvatarSvg(name='PLAYER'){
  const ch=Array.from(String(name||'P').trim())[0]||'P',safe=ch.replace(/[<>&'"]/g,'');
  const svg=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='18' fill='#14192d'/><circle cx='60' cy='60' r='48' fill='#ff1744' stroke='#ffe600' stroke-width='5'/><text x='60' y='76' text-anchor='middle' font-family='sans-serif' font-weight='900' font-size='46' fill='#fff'>${safe}</text></svg>`;
  return'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}

export function compressPhotoFile(file,maxSide=320){
  return new Promise((res,rej)=>{
    if(!file)return rej(new Error('ファイルが選択されていません'));
    const rd=new FileReader();
    rd.onerror=()=>rej(new Error('画像の読み込みに失敗しました'));
    rd.onload=()=>{
      const img=new Image();
      img.onerror=()=>rej(new Error('非対応の画像形式です'));
      img.onload=()=>{
        const sc=Math.min(1,maxSide/Math.max(img.width||1,img.height||1)),w=Math.max(16,Math.round(img.width*sc)),h=Math.max(16,Math.round(img.height*sc));
        const cv=document.createElement('canvas');cv.width=w;cv.height=h;
        const c=cv.getContext('2d');c.fillStyle='#1e293b';c.fillRect(0,0,w,h);c.drawImage(img,0,0,w,h);
        let q=0.76,out=cv.toDataURL('image/jpeg',q);
        while(out.length>62e3&&q>0.32){q-=0.1;out=cv.toDataURL('image/jpeg',q);}
        if(out.length>65e3){cv.width=220;cv.height=Math.max(16,Math.round(h*(220/w)));cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);out=cv.toDataURL('image/jpeg',0.55);}
        res(out);
      };
      img.src=String(rd.result||'');
    };
    rd.readAsDataURL(file);
  });
}

const SKIN_TITLES={wanted:'WANTED',pirate:'DEAD OR ALIVE',neon:'TARGET LOCK',comic:'CATCH ME!!'};
const wBrg=(vLa,vLn,tLa,tLn)=>{const p=latLngToXY(tLa,tLn,vLa,vLn);return(Math.atan2(p.x,p.y)*180/Math.PI+360)%360;};

export function renderWantedCards(el,playersObj={},oniUid=''){
  if(!el)return;
  el.innerHTML='';
  const now=Date.now(),list=Object.values(playersObj).filter(p=>p&&p.uid&&p.uid!==oniUid);
  if(!list.length){const e=document.createElement('div');e.className='tiny-msg';e.textContent='ターゲット待機中...';el.appendChild(e);return;}
  for(const p of list){
    const card=document.createElement('div'),caged=p.state==='caged',isOut=!!(p.caught||p.state==='caught'||caged);
    const stun=!isOut&&((p.stunUntil||0)>now||(p.exposedUntil||0)>now);
    card.className='wanted-card'+(isOut?' caught':'');
    const bg=document.createElement('div');
bg.style.cssText=`font:900 9px var(--f-ui,sans-serif);background:${stun?'#ff1744':'#111'};color:${stun?'#fff':'#ffe600'};padding:2px 4px;border-radius:4px;margin-bottom:4px;display:flex;align-items:center;justify-content:center;gap:3px`;
if(caged||stun){bg.innerHTML=iconHtml(caged?'lock':'boom','sm')+'<span></span>';bg.lastChild.textContent=caged?'CAGED':'STUN!!';}
else bg.textContent=isOut?'CAUGHT!!':(SKIN_TITLES[p.frameSkin]||'WANTED');
    const im=document.createElement('img');
    im.src=(p.photo&&(p.photo.startsWith('data:image/jpeg;base64,')||p.photo.startsWith('data:image/svg+xml')))?p.photo:makeDefaultAvatarSvg(p.name);
    im.alt=p.name||'player';
    const nm=document.createElement('div');nm.className='w-name';nm.textContent=p.name||'名無し';
    card.append(bg,im,nm);el.appendChild(card);
  }
}

export class SonarRadar{
  constructor(cv,cap){this.cv=cv;this.cap=cap;this.ctx=cv?cv.getContext('2d'):null;this.state=null;this.rafId=0;this.lastPulseAt=0;this.snapshot=[];this.heartbeatMode=!1;this.nearestDist=999;this.PULSE_MS=3500;this.lastCapKey='';if(cap)cap.style.cssText='display:inline-flex;align-items:center;justify-content:center;gap:3px';}
setCap(ic,tx){if(!this.cap)return;const k=`${ic}|${tx}`;if(this.lastCapKey===k)return;this.lastCapKey=k;if(ic){this.cap.innerHTML=iconHtml(ic,'sm')+'<span></span>';this.cap.lastChild.textContent=tx;}else this.cap.textContent=tx;}
  update(d){this.state=d;}
  start(){if(this.rafId)return;this.lastPulseAt=0;const lp=n=>{this.draw(n);this.rafId=requestAnimationFrame(lp);};this.rafId=requestAnimationFrame(lp);}
  stop(){if(this.rafId)cancelAnimationFrame(this.rafId);this.rafId=0;}

  capturePulse(now){
    this.lastPulseAt=now;this.snapshot=[];this.heartbeatMode=!1;this.nearestDist=999;
    const st=this.state,v=st?.viewer;if(!v||typeof v.lat!=='number')return;
    const md=st.mode||st.room?.mode||'hide',detR=Math.max(42,Math.min(76,(+st.radius||150)*0.45));
    for(const t of(st.targets||[])){
      if(!t||t.caught||t.state==='caught'||t.state==='caged')continue;
      const la=t.wallLat??t.hideLat??t.lat,ln=t.wallLng??t.hideLng??t.lng;
      if(typeof la!=='number'||typeof ln!=='number')continue;
      const d=distMeters(v.lat,v.lng,la,ln);
      if(d<this.nearestDist)this.nearestDist=d;
      if(d<=detR)this.snapshot.push({worldBearing:wBrg(v.lat,v.lng,la,ln),dist:d,detectRange:detR,inward:Math.abs(+(t.wallUpM||0))>3.6});
    }
    const ep=Date.now();
    for(const dc of Object.values(st.decoys||{})){
      if(!dc||+(dc.expiresAt||0)<ep||typeof dc.lat!=='number')continue;
      const ef=Math.min(distMeters(v.lat,v.lng,dc.lat,dc.lng),detR*0.72);
      this.snapshot.push({worldBearing:wBrg(v.lat,v.lng,dc.lat,dc.lng),dist:ef,detectRange:detR,inward:!1});
      if(ef<this.nearestDist&&this.nearestDist>18)this.nearestDist=ef;
    }
    if(md==='hide'&&this.nearestDist<=18){this.heartbeatMode=!0;playPopSfx('sonar');}
    else if(this.snapshot.length||this.nearestDist<=18)playPopSfx('sonar');
  }

  getRole(st){return!!(st.isOni??(st.room&&st.viewerUid?st.viewerUid===st.room.oniUid:!1));}

  collectBeacons(st,v,hdg){
    const raw=st.beacons||st.spots||st.room?.spots,md=st.mode||st.room?.mode||'hide';
    if(!raw||md!=='escape')return[];
    const isO=this.getRole(st),vis=calcBeaconVisionRange(st.actualRadius||st.room?.settings?.radius||st.radius||150),out=[];
    for(const s of Object.values(raw)){
      if(!s||typeof s.lat!=='number'||typeof s.lng!=='number')continue;
      const d=distMeters(v.lat,v.lng,s.lat,s.lng);
      if(!isO&&d>vis)continue;
      out.push({rel:((wBrg(v.lat,v.lng,s.lat,s.lng)-hdg+540)%360)-180,dist:d,cleared:!!s.cleared,active:+(s.progress||0)>0});
    }
    return out;
  }

  collectExposed(st,v,hdg,ep){
    if(!this.getRole(st))return[];
    const mp=new Map();
    for(const p of Object.values(st.room?.players||{})){
      if(!p?.uid||p.uid===st.room?.oniUid||p.caught||p.state==='caught'||p.state==='caged')continue;
      const ex=Math.max(+(p.exposedUntil||0),+(p.stunUntil||0));
      if(ex>ep&&typeof p.lat==='number')mp.set(p.uid,{lat:p.lat,lng:p.lng,rem:Math.ceil((ex-ep)/1e3),nm:p.name||'RUNNER'});
    }
    for(const b of Object.values(st.booms||st.room?.booms||{})){
      if(!b||typeof b.lat!=='number')continue;
      const ex=+(b.expiresAt||((+b.firedAt||0)+15e3));
      if(ex>ep){const k=b.byUid||`${b.lat}_${b.lng}`;if(!mp.has(k))mp.set(k,{lat:b.lat,lng:b.lng,rem:Math.ceil((ex-ep)/1e3),nm:b.byName||'RUNNER'});}
    }
    return[...mp.values()].map(x=>({rel:((wBrg(v.lat,v.lng,x.lat,x.lng)-hdg+540)%360)-180,dist:distMeters(v.lat,v.lng,x.lat,x.lng),rem:x.rem,nm:x.nm})).sort((a,b)=>a.dist-b.dist);
  }

  collectOniArc(st,v,hdg){
    const md=st.mode||st.room?.mode||'hide';
    if(md==='hide'||this.getRole(st))return null;
    const oni=st.room?.players?.[st.room?.oniUid]||(st.targets?.length===1?st.targets[0]:null);
    if(!oni||typeof oni.lat!=='number')return null;
    const d=distMeters(v.lat,v.lng,oni.lat,oni.lng);
    return d<=18.5?{rel:((wBrg(v.lat,v.lng,oni.lat,oni.lng)-hdg+540)%360)-180,dist:d}:null;
  }

  draw(now){
    if(!this.ctx||!this.cv)return;
    if(!this.lastPulseAt||now-this.lastPulseAt>=this.PULSE_MS)this.capturePulse(now);
    const ctx=this.ctx,w=this.cv.width,h=this.cv.height,cx=w*0.5,cy=h*0.5,r=Math.min(w,h)*0.34;
    ctx.clearRect(0,0,w,h);
    const st=this.state||{},v=st.viewer,hdg=+(v?.hdg||0),age=(now-this.lastPulseAt)/this.PULSE_MS,fade=Math.max(0,1-age*1.15),ep=Date.now(),P=Math.PI/180;

    ctx.save();
    const gr=ctx.createRadialGradient(cx,cy,4,cx,cy,r+15);
    gr.addColorStop(0,'rgba(15,23,42,.92)');gr.addColorStop(.78,'rgba(9,13,26,.94)');gr.addColorStop(1,'rgba(2,6,23,.98)');
    ctx.beginPath();ctx.arc(cx,cy,r+14,0,Math.PI*2);ctx.fillStyle=gr;ctx.fill();
    ctx.lineWidth=2;ctx.strokeStyle='rgba(56,189,248,.45)';ctx.stroke();

    ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,-122*P,-58*P);ctx.closePath();ctx.fillStyle='rgba(0,229,255,.09)';ctx.fill();
    ctx.beginPath();ctx.arc(cx,cy,r*0.52,0,Math.PI*2);ctx.strokeStyle='rgba(148,163,184,.18)';ctx.lineWidth=1;ctx.stroke();

    for(let dg=0;dg<360;dg+=30){
      const a=(dg-hdg-90)*P,mj=dg%90===0,r0=r+(mj?6:8),r1=r+12.5;
      ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);ctx.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);
      ctx.strokeStyle=dg===0?'#ff5252':(mj?'rgba(255,255,255,.55)':'rgba(148,163,184,.3)');ctx.lineWidth=mj?2:1;ctx.stroke();
    }

    const swR=5+(r+3)*Math.min(1,age*1.4);
    ctx.beginPath();ctx.arc(cx,cy,swR,0,Math.PI*2);
    ctx.strokeStyle=this.heartbeatMode?`rgba(255,23,68,${(1-Math.min(1,age*1.3))*.85})`:`rgba(0,229,255,${(1-Math.min(1,age*1.3))*.6})`;
    ctx.lineWidth=1.8;ctx.stroke();

    const lowFx=typeof document!=='undefined'&&document.body?.classList.contains('rgs-low-fx');
const okV=v&&typeof v.lat==='number';
    const bcs=okV?this.collectBeacons(st,v,hdg):[],exps=okV?this.collectExposed(st,v,hdg,ep):[],oArc=okV?this.collectOniArc(st,v,hdg):null;

    for(const bc of bcs){
      const a=(bc.rel-90)*P;
      if(bc.cleared){ctx.beginPath();ctx.arc(cx+Math.cos(a)*(r+9),cy+Math.sin(a)*(r+9),2.6,0,Math.PI*2);ctx.fillStyle='rgba(0,230,118,.65)';ctx.fill();}
      else{
        const pl=bc.active?(.75+.25*Math.sin(now*.02)):1,tR=r+13.5,bR=r+4.5;
        ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*tR,cy+Math.sin(a)*tR);ctx.lineTo(cx+Math.cos(a-.14)*bR,cy+Math.sin(a-.14)*bR);ctx.lineTo(cx+Math.cos(a+.14)*bR,cy+Math.sin(a+.14)*bR);ctx.closePath();
        ctx.fillStyle=bc.active?`rgba(255,230,0,${pl})`:'#00e5ff';if(!lowFx){ctx.shadowColor=bc.active?'#ffe600':'#00e5ff';ctx.shadowBlur=7;}ctx.fill();ctx.shadowBlur=0;
}
}
if(this.heartbeatMode){
const bt=1+Math.sin(now*.018)*.12;
ctx.beginPath();ctx.arc(cx,cy,r*bt,0,Math.PI*2);ctx.strokeStyle='#ff1744';ctx.lineWidth=5;if(!lowFx){ctx.shadowColor='#ff1744';ctx.shadowBlur=13;}ctx.stroke();ctx.shadowBlur=0;
    }else{
      ctx.beginPath();
      for(let dg=0;dg<=360;dg+=4){
        const rd=(dg-90)*P;let off=0;
        for(const b of this.snapshot){
          const rel=((b.worldBearing-hdg+540)%360)-180,ad=Math.abs((((dg>180?dg-360:dg)-rel+540)%360)-180);
          if(ad<26){const cl=1-Math.min(1,b.dist/b.detectRange),ev=Math.cos((ad/26)*Math.PI*.5),wv=Math.sin(dg*.45+now*.02)*(4.5+cl*11.5)*ev*fade;off+=b.inward?-Math.abs(wv):Math.abs(wv);}
        }
        const px=cx+Math.cos(rd)*(r+off),py=cy+Math.sin(rd)*(r+off);
        if(dg===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      }
      ctx.closePath();
      const mid=this.nearestDist<=32;
      ctx.strokeStyle=this.snapshot.length?(mid?'#ffe600':'#00e676'):'#38bdf8';ctx.lineWidth=this.snapshot.length?2.8:1.8;ctx.stroke();
    }

    if(oArc){
const a=(oArc.rel-90)*P,pl=.78+.22*Math.sin(now*.025);
ctx.beginPath();ctx.arc(cx,cy,r-1,a-.42,a+.42);ctx.strokeStyle=`rgba(255,23,68,${pl})`;ctx.lineWidth=6.5;if(!lowFx){ctx.shadowColor='#ff1744';ctx.shadowBlur=14;}ctx.stroke();
      ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*(r+5),cy+Math.sin(a)*(r+5));ctx.lineTo(cx+Math.cos(a-.22)*(r-8),cy+Math.sin(a-.22)*(r-8));ctx.lineTo(cx+Math.cos(a+.22)*(r-8),cy+Math.sin(a+.22)*(r-8));ctx.closePath();
      ctx.fillStyle='#ffe600';ctx.fill();ctx.shadowBlur=0;
    }

    for(const ex of exps){
      const a=(ex.rel-90)*P,nd=Math.max(.22,Math.min(.92,ex.dist/90)),tx=cx+Math.cos(a)*(r*nd),ty=cy+Math.sin(a)*(r*nd);
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(tx,ty);ctx.strokeStyle='rgba(255,23,68,.75)';ctx.lineWidth=2;ctx.setLineDash([4,3]);ctx.stroke();ctx.setLineDash([]);
      ctx.beginPath();ctx.arc(tx,ty,4.5+Math.sin(now*.03)*1.4,0,Math.PI*2);ctx.fillStyle='#ff1744';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#ffe600';ctx.stroke();
    }

    ctx.fillStyle='#ffe600';ctx.beginPath();ctx.moveTo(cx,cy-7);ctx.lineTo(cx-5,cy+5);ctx.lineTo(cx+5,cy+5);ctx.closePath();ctx.fill();
    ctx.restore();

    if(this.cap){
if(exps.length){const e0=exps[0];this.setCap('boom',`露呈:${e0.nm} ${Math.round(e0.dist)}m (${e0.rem}s)`);this.cap.style.color='#ff1744';}
else if(oArc){this.setCap('warn',`鬼接近 ${Math.round(oArc.dist)}m！赤方向注意`);this.cap.style.color='#ff1744';}
else if(this.heartbeatMode){this.setCap('oni','18m以内！周囲の壁を探せ');this.cap.style.color='#ff1744';}
else if(this.snapshot.length){const m=this.nearestDist<=32;this.setCap(m?'bolt':'radar',m?'接近反応あり！':'ソナー反応検知');this.cap.style.color=m?'#ffe600':'#00e676';}
else{const n=bcs.filter(b=>!b.cleared).length;this.setCap(n?'beacon':'',n?`ビーコン針:${n}基`:'SONAR: 反応なし');this.cap.style.color=n?'#00e5ff':'#38bdf8';}
    }
  }
}