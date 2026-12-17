import{GAME_RULES,DEFAULT_AVATAR,calcDistanceM,calcBearingDeg}from"./config.js";
import{trackAltFloorHit}from"./telemetry.js";
const FM={pirate:{h:"WANTED",s:"DEAD OR ALIVE"},jp_police:{h:"指名手配",s:"接近タップで確保"},western:{h:"REWARD",s:"OUTLAW HIDER"},cyber:{h:"TARGET_LOCK",s:"SCANNING"}};
const SM={ecg_fire:{l:"心電炎波",b:"#38bdf8",n:"#ef4444",m:"#f59e0b",f:"#22c55e"},sonar:{l:"深海ソナー",b:"#22d3ee",n:"#f43f5e",m:"#fde047",f:"#34d399"},magic:{l:"異界魔導陣",b:"#c084fc",n:"#fb7185",m:"#facc15",f:"#60a5fa"},cyber_wave:{l:"電脳パルス",b:"#38bdf8",n:"#ff2e63",m:"#08d9d6",f:"#a8ff78"}};
export function compressAvatarFile(file){
return new Promise((res,rej)=>{
if(!file)return rej(new Error("未選択"));
const rd=new FileReader();
rd.onerror=()=>rej(new Error("読込失敗"));
rd.onload=()=>{
const im=new Image();
im.onerror=()=>rej(new Error("変換失敗"));
im.onload=()=>{
const sz=GAME_RULES.AVATAR_SIZE||320,cv=document.createElement("canvas");
cv.width=cv.height=sz;
const sd=Math.min(im.width,im.height);
cv.getContext("2d").drawImage(im,(im.width-sd)/2,(im.height-sd)/2,sd,sd,0,0,sz,sz);
res(cv.toDataURL("image/jpeg",GAME_RULES.AVATAR_QUALITY||0.8));
};
im.src=rd.result;
};
rd.readAsDataURL(file);
});
}
export function pickRandomWantedFrames(pls){
const fs=GAME_RULES.WANTED_FRAMES,mp={};
Object.keys(pls||{}).forEach((u,i)=>{mp[u]=fs[(i+Math.floor(Math.random()*fs.length))%fs.length];});
return mp;
}
export function renderWantedGrid(el,pls,seekerUid,fmap={}){
if(!el)return;
const hd=Object.values(pls||{}).filter(p=>p.uid!==seekerUid);
if(!hd.length){el.innerHTML="<p>ターゲット待機中...</p>";return;}
el.innerHTML=hd.map(p=>{
const fk=fmap[p.uid]||p.wantedFrame||"pirate",mt=FM[fk]||FM.pirate;
const nm=String(p.name||"名無し").replace(/[<>&"']/g,""),src=p.avatar||DEFAULT_AVATAR;
const cg=p.caughtAt?`<div class="stamp-caught">確保済!</div>`:"";
return`<div class="wanted-card frame-${fk}"><div class="wanted-head">${mt.h}</div><img src="${src}" alt="${nm}"><div class="wanted-name">${nm}</div><div class="wanted-sub">${mt.s}</div>${cg}</div>`;
}).join("");
}
export class RadarRenderer{
constructor(cv,ic,lb){this.cv=cv;this.ctx=cv?cv.getContext("2d"):null;this.ic=ic;this.lb=lb;this.skin="ecg_fire";this.tgs=[];this.detR=60;this.raf=0;}
setSkin(k,av){
this.skin=SM[k]?k:"ecg_fire";
if(this.ic)this.ic.src=av||DEFAULT_AVATAR;
if(this.lb)this.lb.textContent=`${this.detR}m以内で反応｜外:同階/内:別階`;
}
updateTargets(sk,hiders,maxR=150){
const detR=Math.max(40,Math.min(65,Math.round(Number(maxR||150)*0.42)));
this.detR=detR;
if(this.lb)this.lb.textContent=`${detR}m以内で反応｜外:同階/内:別階`;
if(!sk||sk.lat==null){this.tgs=[];return;}
const sf=Number(sk.floor||0),ls=[];
for(const h of hiders){
if(!h||h.caughtAt||h.lat==null)continue;
const d=calcDistanceM(sk.lat,sk.lng,h.lat,h.lng);
if(d>detR)continue;
const br=calcBearingDeg(sk.lat,sk.lng,h.lat,h.lng);
const rel=(br-Number(sk.heading||0)+360)%360,alt=Number(h.floor||0)!==sf;
if(alt)trackAltFloorHit();
ls.push({d,rad:(rel-90)*Math.PI/180,alt,detR});
}
this.tgs=ls;
}
start(){if(this.raf||!this.ctx)return;const lp=t=>{this.draw(t*0.001);this.raf=requestAnimationFrame(lp);};this.raf=requestAnimationFrame(lp);}
stop(){if(this.raf){cancelAnimationFrame(this.raf);this.raf=0;}}
draw(sec){
const ctx=this.ctx,w=this.cv.width,h=this.cv.height,cx=w/2,cy=h/2,bR=54,sk=SM[this.skin]||SM.ecg_fire;
ctx.clearRect(0,0,w,h);
ctx.fillStyle="rgba(9,13,22,.72)";ctx.beginPath();ctx.arc(cx,cy,84,0,Math.PI*2);ctx.fill();
ctx.strokeStyle="rgba(148,163,184,.28)";ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,bR,0,Math.PI*2);ctx.stroke();
if(!this.tgs.length){
ctx.strokeStyle="rgba(148,163,184,.42)";ctx.lineWidth=1.8;
ctx.beginPath();ctx.arc(cx,cy,bR,0,Math.PI*2);ctx.stroke();
return;
}
let col=sk.f,mr=1;
for(const g of this.tgs)mr=Math.min(mr,g.d/g.detR);
if(mr<0.42)col=sk.n;else if(mr<0.72)col=sk.m;
ctx.strokeStyle=col;ctx.lineWidth=2.5;ctx.beginPath();
for(let i=0;i<=144;i++){
const a=(i/144)*Math.PI*2-Math.PI;
let off=0;
for(const g of this.tgs){
let da=Math.abs(a-Math.atan2(Math.sin(g.rad),Math.cos(g.rad)));
if(da>Math.PI)da=Math.PI*2-da;
if(da<0.42){
const env=Math.cos((da/0.42)*(Math.PI/2))**2,px=Math.max(0.05,1-g.d/g.detR);
const amp=(3+px*25)*env*Math.abs(Math.sin(da*(14+px*16)-sec*(5+px*13)));
off+=g.alt?-amp:amp;
}
}
const r=Math.max(23,Math.min(83,bR+off)),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
}
ctx.closePath();ctx.stroke();
}
}