import{iconHtml}from'./ui-assets.js';
export const EXTRA_GAME_TYPES=['scrub','mole','dial','cups','trace'];
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const N='http://www.w3.org/2000/svg';
const EX_SVG={
brush:`<svg xmlns='${N}' viewBox='0 0 24 24' width='16' height='16' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'><rect x='3' y='11' width='18' height='8' rx='2'/><path d='M7 11V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v5M7 15h10'/></svg>`,
node:`<svg xmlns='${N}' viewBox='0 0 24 24' width='16' height='16' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round'><circle cx='5' cy='18' r='2.5'/><circle cx='12' cy='6' r='2.5'/><circle cx='19' cy='18' r='2.5'/><path d='M6.5 16 10.5 8M13.5 8l4 8'/></svg>`,
hole:`<svg xmlns='${N}' viewBox='0 0 40 40' width='32' height='32'><ellipse cx='20' cy='25' rx='15' ry='8' fill='#050811' stroke='#475569' stroke-width='2.4'/><ellipse cx='20' cy='26.5' rx='10' ry='4.2' fill='#0f172a'/></svg>`,
core:`<svg xmlns='${N}' viewBox='0 0 40 40' width='32' height='32'><polygon points='20,3 34,13 28,33 12,33 6,13' fill='#0f172a' stroke='#00e5ff' stroke-width='2.4'/><polygon points='22,7 12,21 20,21 17,33 28,18 20,18' fill='#ffe600' stroke='#000' stroke-width='1.5' stroke-linejoin='round'/></svg>`,
bomb:`<svg xmlns='${N}' viewBox='0 0 40 40' width='32' height='32'><circle cx='18' cy='23' r='11.5' fill='#111827' stroke='#fff' stroke-width='2.2'/><rect x='15' y='9.5' width='6' height='3.5' rx='1' fill='#94a3b8'/><path d='M20 9.5Q25 4 30 7.5' fill='none' stroke='#ffe600' stroke-width='2.2' stroke-linecap='round'/><polygon points='31,2.5 32.8,6.2 36.5,7 33.2,9.5 34,13.2 30.8,10.8 27.6,12.8 28.6,9.2 26,6.8 29.6,6.2' fill='#ffe600'/></svg>`,
hit:`<svg xmlns='${N}' viewBox='0 0 40 40' width='30' height='30'><circle cx='20' cy='20' r='14' fill='#064e3b' stroke='#fff' stroke-width='2.4'/><polyline points='13 20.5 18 25.5 27.5 15' fill='none' stroke='#ffe600' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'/></svg>`,
cup:`<svg xmlns='${N}' viewBox='0 0 44 44' width='36' height='36'><polygon points='11,8 33,8 38,34 6,34' fill='#0f172a' stroke='#fff' stroke-width='2.4' stroke-linejoin='round'/><line x1='9' y1='21' x2='35' y2='21' stroke='#00e5ff' stroke-width='2.4'/><rect x='4' y='33' width='36' height='4.5' rx='2' fill='#ffe600' stroke='#000' stroke-width='1.5'/></svg>`,
star:`<svg xmlns='${N}' viewBox='0 0 44 44' width='36' height='36'><polygon points='22,4 27.5,15.5 40,17.2 31,26 33.2,38.5 22,32.5 10.8,38.5 13,26 4,17.2 16.5,15.5' fill='#ffe600' stroke='#000' stroke-width='2.4' stroke-linejoin='round'/><circle cx='22' cy='22' r='4.2' fill='#fff'/></svg>`,
miss:`<svg xmlns='${N}' viewBox='0 0 44 44' width='34' height='34' fill='none' stroke='#94a3b8' stroke-width='3' stroke-linecap='round'><circle cx='22' cy='22' r='13' stroke-dasharray='5 4'/><path d='M16 16 28 28M28 16 16 28'/></svg>`
};
const setExBdg=(el,ic,tx)=>{if(!el)return;el.innerHTML=(EX_SVG[ic]?`<span class='rgs-ico sm'>${EX_SVG[ic]}</span>`:iconHtml(ic,'sm'))+'<span></span>';el.lastChild.textContent=tx;};

export function mountExtraWarioGame(gType,{badge,promptEl,stage,startClock,done,setCleanup,playPopSfx}){
  if(gType==='scrub'){
setExBdg(badge,'brush','泥汚れゴシゴシ拭き！');
if(promptEl)promptEl.textContent='指やマウスでこすって泥を85%以上拭き取れ！';
startClock(7.5);
const wrap=mk('div'),core=mk('div'),cv=mk('canvas'),meter=mk('div','','清掃率: 0% / 85%');
core.innerHTML=`${iconHtml('beacon','lg')}<span>BEACON CORE</span>${iconHtml('bolt','lg')}`;
wrap.style.cssText='position:relative;width:240px;height:140px;border-radius:14px;overflow:hidden;border:3px solid #00e5ff;background:linear-gradient(135deg,#0f172a,#1e293b);margin:0 auto;touch-action:none;user-select:none';
core.style.cssText='position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:6px;font:900 18px var(--f-ui,sans-serif);color:#ffe600;letter-spacing:1px';
    cv.width=240;cv.height=140;cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;cursor:pointer;touch-action:none';
    meter.style.cssText='font:800 13px sans-serif;color:#00e676;margin-top:6px;text-align:center';
    wrap.append(core,cv);stage.append(wrap,meter);
    const c=cv.getContext('2d');c.fillStyle='#4e342e';c.fillRect(0,0,240,140);
    for(let i=0;i<14;i++){c.fillStyle=i%2?'#3e2723':'#6d4c41';c.beginPath();c.arc(20+Math.random()*200,15+Math.random()*110,14+Math.random()*18,0,Math.PI*2);c.fill();}
    let dn=!1,st=0;
    const rub=e=>{
      const r=cv.getBoundingClientRect(),x=((e.clientX-r.left)/Math.max(1,r.width))*240,y=((e.clientY-r.top)/Math.max(1,r.height))*140;
      c.globalCompositeOperation='destination-out';c.beginPath();c.arc(x,y,23,0,Math.PI*2);c.fill();
      if(++st%5===0){
        const d=c.getImageData(0,0,240,140).data;let cl=0,tt=0;
        for(let i=3;i<d.length;i+=16){tt++;if(d[i]<60)cl++;}
        const pct=Math.min(100,Math.round((cl/Math.max(1,tt))*100));
        meter.textContent=`清掃率: ${pct}% / 85%`;
        if(pct>=85)done(!0);
      }
    };
    cv.addEventListener('pointerdown',e=>{e.preventDefault();dn=!0;playPopSfx('tap');rub(e);});
    cv.addEventListener('pointermove',e=>{if(dn){e.preventDefault();rub(e);}});
    const up=()=>{dn=!1;};window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
    setCleanup(()=>{window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);});
    return!0;
  }

  if(gType==='mole'){
setExBdg(badge,'bolt','ニセモノ注意モグラ叩き！');
if(promptEl)promptEl.textContent='黄色の「電撃コア」だけ3回叩け！（赤の導火線ボムは即爆発！）';
startClock(8.0);
const status=mk('div','','HIT: 0 / 3'),grid=mk('div'),cells=[];
status.style.cssText='font:900 14px var(--f-num,sans-serif);color:#ffe600';
grid.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%';
let hits=0,act=new Array(6).fill('empty');
for(let i=0;i<6;i++){
const b=mk('button','pb btn-dark');b.type='button';b.style.cssText='height:58px';b.innerHTML=EX_SVG.hole;
b.addEventListener('click',()=>{
if(act[i]==='core'){act[i]='empty';b.innerHTML=EX_SVG.hit;b.className='pb btn-lime';playPopSfx('tap');hits++;status.textContent=`HIT: ${hits} / 3`;if(hits>=3)done(!0);}
else if(act[i]==='bomb')done(!1);
});
cells.push(b);grid.appendChild(b);
}
stage.append(status,grid);
const wave=()=>{
act=new Array(6).fill('empty');
cells.forEach(b=>{b.innerHTML=EX_SVG.hole;b.className='pb btn-dark';});
const idx=[0,1,2,3,4,5].sort(()=>Math.random()-0.5),ci=idx[0],bc=1+((Math.random()*2)|0);
act[ci]='core';cells[ci].innerHTML=EX_SVG.core;cells[ci].className='pb btn-yellow';
for(let k=1;k<=bc;k++){const bi=idx[k];act[bi]='bomb';cells[bi].innerHTML=EX_SVG.bomb;cells[bi].className='pb btn-red';}
};
    wave();
    const lp=setInterval(wave,760+((Math.random()*220)|0));
    setCleanup(()=>clearInterval(lp));
    return!0;
  }

  if(gType==='dial'){
setExBdg(badge,'lock','ダイヤル金庫合わせ！');
const tgt=16+((Math.random()*68)|0),tol=4+((Math.random()*3)|0),minV=Math.max(2,tgt-tol),maxV=Math.min(98,tgt+tol);
const initV=tgt>50?(8+((Math.random()*22)|0)):(72+((Math.random()*22)|0));
if(promptEl)promptEl.textContent=`メモリを緑ゾーン（${minV}〜${maxV}）に合わせて解除せよ！`;
startClock(7.2);
const readEl=mk('div','',`現在値: ${initV}`),bar=mk('div'),zone=mk('div'),pin=mk('div'),sl=mk('input'),btn=mk('button','pb btn-lime btn-xl');
setExBdg(btn,'check','ロック解除！');
readEl.style.cssText='font:900 22px var(--f-num,sans-serif);color:#00e5ff;padding:6px 14px;border-radius:10px;background:#0f172a;border:2px solid #00e5ff';
    bar.style.cssText='position:relative;width:100%;height:18px;background:#1e293b;border-radius:99px;overflow:hidden;border:2px solid #000';
    zone.style.cssText=`position:absolute;left:${minV}%;width:${maxV-minV}%;top:0;bottom:0;background:rgba(0,230,118,.42);border-inline:2px solid #00e676`;
    pin.style.cssText=`position:absolute;left:${initV}%;top:0;bottom:0;width:4px;background:#ffe600;transform:translateX(-50%)`;
    bar.append(zone,pin);
    sl.type='range';sl.min='0';sl.max='100';sl.value=String(initV);sl.style.cssText='width:100%;height:34px;accent-color:#ffe600;cursor:pointer';
    btn.type='button';
    const sync=()=>{const v=+sl.value,ok=v>=minV&&v<=maxV;pin.style.left=v+'%';readEl.textContent=`現在値: ${v}${ok?' (LOCK ON!)':''}`;readEl.style.color=ok?'#00e676':'#00e5ff';readEl.style.borderColor=ok?'#00e676':'#00e5ff';};
    sl.addEventListener('input',sync);
    btn.addEventListener('click',()=>{const v=+sl.value;done(v>=minV&&v<=maxV);});
    sync();stage.append(readEl,bar,sl,btn);
    return!0;
  }

  if(gType==='cups'){
setExBdg(badge,'trophy','シャッフル3択カップ！');
if(promptEl)promptEl.textContent='黄金スターが入ったカップを目で追え！止まったらタップ！';
startClock(8.5);
const arena=mk('div'),slots=[0,88,176],cupSlot=[0,1,2],winCup=(Math.random()*3)|0,tms=[];
arena.style.cssText='position:relative;width:252px;height:86px;margin:4px auto';
let canPick=!1,dead=!1;
const btns=[0,1,2].map(cid=>{
const b=mk('button',cid===winCup?'pb btn-yellow':'pb btn-cyan');
b.innerHTML=cid===winCup?EX_SVG.star:EX_SVG.cup;
b.type='button';b.style.cssText=`position:absolute;top:10px;left:0;width:72px;height:66px;transition:transform .24s ease;transform:translateX(${slots[cid]}px)`;
b.addEventListener('click',()=>{if(!canPick)return;canPick=!1;b.innerHTML=cid===winCup?EX_SVG.star:EX_SVG.miss;b.className=cid===winCup?'pb btn-lime':'pb btn-dark';done(cid===winCup);});
arena.appendChild(b);return b;
});
stage.appendChild(arena);
tms.push(setTimeout(()=>{
if(dead)return;
btns.forEach(b=>{b.innerHTML=EX_SVG.cup;b.className='pb btn-cyan';});
let st=0;const tot=5+((Math.random()*2)|0);
const iv=setInterval(()=>{
if(dead){clearInterval(iv);return;}
const a=(Math.random()*3)|0,b=(a+1+((Math.random()*2)|0))%3,tp=cupSlot[a];
cupSlot[a]=cupSlot[b];cupSlot[b]=tp;
btns.forEach((el,i)=>{el.style.transform=`translateX(${slots[cupSlot[i]]}px)`;});
playPopSfx('tap');
if(++st>=tot){clearInterval(iv);tms.push(setTimeout(()=>{if(!dead){canPick=!0;if(promptEl)promptEl.textContent='今だ！黄金スターが入っているカップをタップ！';}},250));}
      },300);
      tms.push(iv);
    },850));
    setCleanup(()=>{dead=!0;tms.forEach(t=>{clearTimeout(t);clearInterval(t);});});
    return!0;
  }

  if(gType==='trace'){
setExBdg(badge,'node','ネオン一筆書きなぞり！');
    if(promptEl)promptEl.textContent='1 → 2 → 3 → 4 → 5 を順番になぞって回路を繋げ！';
    startClock(7.8);
    const pats=[[[28,110],[72,28],[125,110],[178,28],[222,110]],[[34,32],[214,32],[40,112],[125,24],[210,112]],[[125,22],[216,68],[176,120],[74,120],[34,68]],[[32,72],[86,26],[125,116],[170,26],[218,72]]];
    let pts=pats[(Math.random()*pats.length)|0].map(([x,y])=>[Math.max(24,Math.min(226,x+(((Math.random()*18)|0)-9))),Math.max(22,Math.min(122,y+(((Math.random()*14)|0)-7)))]);
    if(Math.random()<0.5)pts=pts.map(([x,y])=>[250-x,y]);
    const cv=mk('canvas');cv.width=250;cv.height=144;
    cv.style.cssText='width:250px;height:144px;border-radius:12px;background:#090d1a;border:2px solid #00e5ff;margin:0 auto;touch-action:none;cursor:pointer';
    stage.appendChild(cv);
    const c=cv.getContext('2d');let nx=0,ptr=null,drg=!1;
    const drw=()=>{
      c.clearRect(0,0,250,144);
      if(nx>0){
        c.beginPath();for(let i=0;i<nx;i++)if(i===0)c.moveTo(pts[i][0],pts[i][1]);else c.lineTo(pts[i][0],pts[i][1]);
        if(drg&&ptr)c.lineTo(ptr[0],ptr[1]);
        c.strokeStyle='#00e676';c.lineWidth=4;c.stroke();
      }
      pts.forEach(([x,y],i)=>{
        const ht=i<nx,cr=i===nx;
        c.beginPath();c.arc(x,y,cr?17:15,0,Math.PI*2);c.fillStyle=ht?'#00e676':(cr?'#ffe600':'#1e293b');c.fill();
        c.lineWidth=2.5;c.strokeStyle=ht?'#fff':'#00e5ff';c.stroke();
        c.fillStyle=(ht||cr)?'#090d1a':'#fff';c.font='900 14px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(i+1),x,y+1);
      });
    };
    const chk=e=>{
      const r=cv.getBoundingClientRect(),x=((e.clientX-r.left)/Math.max(1,r.width))*250,y=((e.clientY-r.top)/Math.max(1,r.height))*144;
      ptr=[x,y];const tg=pts[nx];
      if(tg&&Math.hypot(x-tg[0],y-tg[1])<=22){nx++;playPopSfx('tap');if(nx>=pts.length){drw();done(!0);return;}}
      drw();
    };
    cv.addEventListener('pointerdown',e=>{e.preventDefault();drg=!0;chk(e);});
    cv.addEventListener('pointermove',e=>{if(drg){e.preventDefault();chk(e);}});
    const up=()=>{drg=!1;ptr=null;drw();};window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
    drw();setCleanup(()=>{window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);});
    return!0;
  }
  return!1;
}