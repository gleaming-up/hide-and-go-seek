import{applyAssetToImg,playPopSfx}from'./ui-assets.js';
const $=i=>document.getElementById(i);
let activeCleanup=null,isOpen=false;
export function isWarioActive(){return isOpen;}
export function cancelWarioMinigame(){
if(activeCleanup){activeCleanup();activeCleanup=null;}
isOpen=false;
const m=$('warioModal');if(m)m.hidden=true;
}
const GAMES=['daruma','memory','wire','numbers','balloon'];
export function startRandomWarioMinigame({onWin,onFail,forceType=''}={}){
cancelWarioMinigame();
const modal=$('warioModal'),badge=$('warioTypeBadge'),timerEl=$('warioTimerBar'),promptEl=$('warioPromptText'),stage=$('warioStageArea');
if(!modal||!stage){onWin?.('fallback');return;}
isOpen=true;modal.hidden=false;stage.innerHTML='';
const gType=GAMES.includes(forceType)?forceType:GAMES[(Math.random()*GAMES.length)|0];
let finished=false,iv=0;
const done=(ok)=>{
if(finished)return;
finished=true;
clearInterval(iv);
cancelWarioMinigame();
if(ok){playPopSfx('tap');onWin?.(gType);}
else{playPopSfx('boom');onFail?.(gType);}
};
const startClock=(sec)=>{
const end=Date.now()+sec*1000;
if(timerEl)timerEl.textContent=sec.toFixed(1)+'s';
iv=setInterval(()=>{
const rem=Math.max(0,(end-Date.now())/1000);
if(timerEl)timerEl.textContent=rem.toFixed(1)+'s';
if(rem<=0)done(false);
},80);
};
activeCleanup=()=>{clearInterval(iv);};
if(gType==='daruma'){
if(badge)badge.textContent='🐶 わんこだるま！';
if(promptEl)promptEl.textContent='緑のうちにボタン長押し！警告が出たら指を離せ！';
startClock(8.5);
const img=document.createElement('img');
img.style.cssText='width:86px;height:86px;border-radius:12px';
const useClown=Math.random()<0.5;
applyAssetToImg(img,useClown?'miniClown':'miniDog');
const barWrap=document.createElement('div');
barWrap.style.cssText='width:100%;height:16px;background:#1e293b;border-radius:99px;overflow:hidden;border:2px solid #000';
const bar=document.createElement('div');
bar.style.cssText='width:0%;height:100%;background:#00e676;transition:width .06s';
barWrap.appendChild(bar);
const btn=document.createElement('button');
btn.className='pb btn-lime btn-xl';
btn.textContent='👆 ここを押し続けろ！（SAFE）';
stage.append(img,barWrap,btn);
let holding=false,danger=false,warn=false,prog=0;
const setHold=(b)=>{holding=b;};
btn.addEventListener('pointerdown',(e)=>{e.preventDefault();setHold(true);});
const rel=()=>{setHold(false);};
window.addEventListener('pointerup',rel);
window.addEventListener('pointercancel',rel);
let phaseAt=Date.now()+1100+Math.random()*700;
const loop=setInterval(()=>{
if(finished)return;
const now=Date.now();
if(!warn&&!danger&&now>=phaseAt){
warn=true;phaseAt=now+480;
btn.className='pb btn-yellow btn-xl';btn.textContent='⚠️ くるぞ…指を離す準備！';
}else if(warn&&now>=phaseAt){
warn=false;danger=true;phaseAt=now+850+Math.random()*500;
btn.className='pb btn-red btn-xl';btn.textContent='🚨 STOP!! 押すな！！';
img.style.transform='scale(1.12)';
}else if(danger&&now>=phaseAt){
danger=false;phaseAt=now+1100+Math.random()*700;
btn.className='pb btn-lime btn-xl';btn.textContent='👆 今だ！押し続けろ！';
img.style.transform='scale(1)';
}
if(holding){
if(danger){done(false);return;}
prog=Math.min(100,prog+3.4);
bar.style.width=prog+'%';
if(prog>=100)done(true);
}
},60);
activeCleanup=()=>{clearInterval(iv);clearInterval(loop);window.removeEventListener('pointerup',rel);window.removeEventListener('pointercancel',rel);};
}else if(gType==='memory'){
if(badge)badge.textContent='🃏 スピード神経衰弱！';
if(promptEl)promptEl.textContent='6枚のパネルから3ペアを素早く揃えろ！';
startClock(9.5);
const icons=['⚡','💎','🔥','⚡','💎','🔥'].sort(()=>Math.random()-0.5);
const grid=document.createElement('div');
grid.className='wario-grid';
let first=null,lock=false,matched=0;
icons.forEach((ic,idx)=>{
const b=document.createElement('button');
b.className='pb btn-cyan';
b.style.cssText='height:54px;font-size:22px';
b.textContent='？';
b.addEventListener('click',()=>{
if(lock||b.dataset.done||first?.idx===idx)return;
playPopSfx('tap');
b.textContent=ic;b.className='pb btn-yellow';
if(!first){first={idx,ic,el:b};return;}
if(first.ic===ic){
b.dataset.done='1';first.el.dataset.done='1';
b.className='pb btn-lime';first.el.className='pb btn-lime';
first=null;matched++;
if(matched>=3)done(true);
}else{
lock=true;const prev=first.el;first=null;
setTimeout(()=>{if(finished)return;b.textContent='？';prev.textContent='？';b.className='pb btn-cyan';prev.className='pb btn-cyan';lock=false;},380);
}
});
grid.appendChild(b);
});
stage.appendChild(grid);
}else if(gType==='wire'){
if(badge)badge.textContent='✂️ ひっかけワイヤー！';
startClock(5.8);
const wires=[
{id:'red',label:'赤ワイヤー',cls:'btn-red'},
{id:'cyan',label:'青ワイヤー',cls:'btn-cyan'},
{id:'yellow',label:'黄ワイヤー',cls:'btn-yellow'},
{id:'lime',label:'緑ワイヤー',cls:'btn-lime'}
];
const target=wires[(Math.random()*wires.length)|0];
const notMode=Math.random()<0.55;
if(promptEl){
promptEl.textContent=notMode?`【ひっかけ】「${target.label.slice(0,1)}」以外を1本切れ！！`:`急げ！「${target.label}」を切れ！！`;
}
const img=document.createElement('img');
img.style.cssText='width:150px;height:auto';
applyAssetToImg(img,'miniWire');
const grid=document.createElement('div');
grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%';
wires.sort(()=>Math.random()-0.5).forEach(w=>{
const b=document.createElement('button');
b.className=`pb ${w.cls}`;
b.textContent=`✂️ ${w.label}`;
b.addEventListener('click',()=>{
const ok=notMode?(w.id!==target.id):(w.id===target.id);
done(ok);
});
grid.appendChild(b);
});
stage.append(img,grid);
}else if(gType==='numbers'){
if(badge)badge.textContent='🔢 ステッカー早押し！';
if(promptEl)promptEl.textContent='1 → 2 → 3 → 4 → 5 の順番にタップ！（ミス即爆発）';
startClock(7.0);
const box=document.createElement('div');
box.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;gap:10px;width:100%';
let nextN=1;
[1,2,3,4,5].sort(()=>Math.random()-0.5).forEach(n=>{
const b=document.createElement('button');
b.className='pb btn-yellow';
b.style.cssText=`width:56px;height:56px;font-size:22px;transform:rotate(${((Math.random()*22)-11).toFixed(0)}deg)`;
b.textContent=String(n);
b.addEventListener('click',()=>{
if(n!==nextN){done(false);return;}
playPopSfx('tap');
b.disabled=true;b.className='pb btn-lime';
nextN++;
if(nextN>5)done(true);
});
box.appendChild(b);
});
stage.appendChild(box);
}else{
if(badge)badge.textContent='🎈 寸止めバルーン！';
if(promptEl)promptEl.textContent='連打で緑ゾーン（72〜92%）まで膨らませて「止める」を押せ！';
startClock(7.5);
const img=document.createElement('img');
img.style.cssText='width:64px;height:74px;transition:transform .08s';
applyAssetToImg(img,'miniBalloon');
const meter=document.createElement('div');
meter.style.cssText='position:relative;width:100%;height:18px;background:#1e293b;border-radius:99px;overflow:hidden;border:2px solid #000';
const zone=document.createElement('div');
zone.style.cssText='position:absolute;left:72%;width:20%;top:0;bottom:0;background:rgba(0,230,118,.38);border-inline:2px dashed #00e676';
const fill=document.createElement('div');
fill.style.cssText='width:12%;height:100%;background:#ff9100';
meter.append(zone,fill);
const row=document.createElement('div');
row.style.cssText='display:flex;gap:8px;width:100%';
const pumpBtn=document.createElement('button');
pumpBtn.className='pb btn-cyan';pumpBtn.style.flex='1';pumpBtn.textContent='💨 空気を入れる！';
const stopBtn=document.createElement('button');
stopBtn.className='pb btn-lime';stopBtn.style.flex='1';stopBtn.textContent='✨ ここで止める！';
stopBtn.disabled=true;
row.append(pumpBtn,stopBtn);
stage.append(img,meter,row);
let air=12;
const upd=()=>{
fill.style.width=Math.min(100,air)+'%';
fill.style.background=(air>=72&&air<=92)?'#00e676':(air>92?'#ff1744':'#ff9100');
img.style.transform=`scale(${(0.75+air*0.006).toFixed(2)})`;
stopBtn.disabled=!(air>=72&&air<=92);
};
const leak=setInterval(()=>{if(!finished){air=Math.max(8,air-1.3);upd();}},120);
pumpBtn.addEventListener('click',()=>{
playPopSfx('tap');
air+=13+Math.random()*5;
if(air>=98){done(false);return;}
upd();
});
stopBtn.addEventListener('click',()=>{
if(air>=72&&air<=92)done(true);else done(false);
});
activeCleanup=()=>{clearInterval(iv);clearInterval(leak);};
}
}