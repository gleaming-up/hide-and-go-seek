import{applyAssetToImg,playPopSfx}from'./ui-assets.js';
import{EXTRA_GAME_TYPES,mountExtraWarioGame}from'./wario-games-extra.js';

const $=i=>document.getElementById(i),mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
export const ALL_WARIO_GAMES=['balloon','strings','wire','numbers','searchlight',...EXTRA_GAME_TYPES];
let activeCleanup=null,isOpen=!1,lastType='';

export const isWarioActive=()=>isOpen;
export function cancelWarioMinigame(){
  if(activeCleanup){activeCleanup();activeCleanup=null;}
  isOpen=!1;
  const m=$('warioModal');if(m)m.hidden=!0;
}

function pickNextGame(force=''){
  if(force&&ALL_WARIO_GAMES.includes(force))return force;
  const pool=ALL_WARIO_GAMES.filter(g=>g!==lastType);
  const g=pool[(Math.random()*pool.length)|0]||ALL_WARIO_GAMES[0];
  lastType=g;return g;
}

export function startRandomWarioMinigame({onWin,onFail,forceType=''}={}){
  cancelWarioMinigame();
  const modal=$('warioModal'),badge=$('warioTypeBadge'),timerEl=$('warioTimerBar'),promptEl=$('warioPromptText'),stage=$('warioStageArea');
  if(!modal||!stage){onWin?.('fallback');return;}
  isOpen=!0;modal.hidden=!1;stage.innerHTML='';
  const gType=pickNextGame(forceType);
  let finished=!1,iv=0,extraClean=null;

  const done=ok=>{
    if(finished)return;
    finished=!0;clearInterval(iv);
    cancelWarioMinigame();
    if(ok){playPopSfx('tap');onWin?.(gType);}
    else{playPopSfx('boom');onFail?.(gType);}
  };
  const startClock=sec=>{
    const end=Date.now()+sec*1e3;
    if(timerEl)timerEl.textContent=sec.toFixed(1)+'s';
    iv=setInterval(()=>{
      const rem=Math.max(0,(end-Date.now())/1e3);
      if(timerEl)timerEl.textContent=rem.toFixed(1)+'s';
      if(rem<=0)done(!1);
    },80);
  };
  const setCleanup=fn=>{extraClean=fn;};
  activeCleanup=()=>{clearInterval(iv);if(extraClean)extraClean();};

  if(mountExtraWarioGame(gType,{badge,promptEl,stage,startClock,done,setCleanup,playPopSfx}))return;

  if(gType==='balloon'){
    const zMin=58+((Math.random()*18)|0),zW=13+((Math.random()*8)|0),zMax=Math.min(94,zMin+zW);
    let air=8+((Math.random()*20)|0);
    if(badge)badge.textContent='🎈 寸止めバルーン！';
    if(promptEl)promptEl.textContent=`緑ゾーン（${zMin}〜${zMax}%）に入れて「止める」を押せ！（毎回量が変化）`;
    startClock(7.8);
    const img=mk('img'),meter=mk('div'),zone=mk('div'),fill=mk('div'),row=mk('div');
    img.style.cssText='width:62px;height:72px;transition:transform .08s';applyAssetToImg(img,'miniBalloon');
    meter.style.cssText='position:relative;width:100%;height:18px;background:#1e293b;border-radius:99px;overflow:hidden;border:2px solid #000';
    zone.style.cssText=`position:absolute;left:${zMin}%;width:${zMax-zMin}%;top:0;bottom:0;background:rgba(0,230,118,.4);border-inline:2px dashed #00e676`;
    fill.style.cssText=`width:${air}%;height:100%;background:#ff9100`;
    meter.append(zone,fill);
    row.style.cssText='display:flex;gap:8px;width:100%';
    const pumpBtn=mk('button','pb btn-cyan','💨 空気を入れる！'),stopBtn=mk('button','pb btn-lime','✨ ここで止める！');
    pumpBtn.type='button';pumpBtn.style.flex='1';stopBtn.type='button';stopBtn.style.flex='1';stopBtn.disabled=!0;
    row.append(pumpBtn,stopBtn);stage.append(img,meter,row);
    const upd=()=>{
      const inZ=air>=zMin&&air<=zMax;
      fill.style.width=Math.min(100,air)+'%';
      fill.style.background=inZ?'#00e676':(air>zMax?'#ff1744':'#ff9100');
      img.style.transform=`scale(${(0.74+air*0.0062).toFixed(2)})`;
      stopBtn.disabled=!inZ;
    };
    upd();
    const leak=setInterval(()=>{if(!finished){air=Math.max(6,air-(0.9+Math.random()*0.7));upd();}},125);
    pumpBtn.addEventListener('click',()=>{
      playPopSfx('tap');
      air+=7+Math.random()*14.5;
      if(air>=98){done(!1);return;}
      upd();
    });
    stopBtn.addEventListener('click',()=>done(air>=zMin&&air<=zMax));
    setCleanup(()=>clearInterval(leak));
    return;
  }

  if(gType==='strings'){
    if(badge)badge.textContent='🪢 運命のヒモ引き！';
    if(promptEl)promptEl.textContent='🔑カギに繋がっている上のヒモ番号を見極めて引け！';
    startClock(8.2);
    const cols=['#ff1744','#00e5ff','#ffe600','#00e676'],xs=[34,95,155,216];
    const mid1=[0,1,2,3].sort(()=>Math.random()-0.5),endP=[0,1,2,3].sort(()=>Math.random()-0.5);
    while(endP.every((v,i)=>v===i))endP.reverse();
    const keyBottom=(Math.random()*4)|0,winTop=endP.indexOf(keyBottom);
    const topRow=mk('div'),cv=mk('canvas'),botRow=mk('div');
    topRow.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:6px;width:250px;margin:0 auto';
    botRow.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:6px;width:250px;margin:0 auto;text-align:center;font-size:22px';
    cv.width=250;cv.height=116;cv.style.cssText='width:250px;height:116px;background:#090d1a;border-radius:10px;border:2px solid #334155;margin:2px auto';
    const c=cv.getContext('2d');
    for(let i=0;i<4;i++){
      const x0=xs[i],xm=xs[mid1[i]]+(((Math.random()*16)|0)-8),x1=xs[endP[i]];
      c.beginPath();c.moveTo(x0,4);
      c.bezierCurveTo(x0,42,xm,36,xm,58);
      c.bezierCurveTo(xm,82,x1,76,x1,112);
      c.strokeStyle=cols[i];c.lineWidth=4.2;c.lineCap='round';c.stroke();
      const b=mk('button','pb btn-dark',`#${i+1} 引く`);b.type='button';
      b.style.cssText=`padding:6px 2px;font-size:13px;border:2px solid ${cols[i]};color:${cols[i]}`;
      b.addEventListener('click',()=>done(i===winTop));
      topRow.appendChild(b);
    }
    for(let j=0;j<4;j++){
      const ic=mk('div','',j===keyBottom?'🔑':'💣');
      ic.style.cssText=`padding:3px 0;border-radius:8px;background:${j===keyBottom?'rgba(255,230,0,.18)':'rgba(255,23,68,.15)'}`;
      botRow.appendChild(ic);
    }
    stage.append(topRow,cv,botRow);
    return;
  }

  if(gType==='wire'){
    if(badge)badge.textContent='✂️ 爆弾コード切断！';
    startClock(6.0);
    const pool=[
      {id:'red',label:'赤コード',short:'赤',cls:'btn-red'},
      {id:'cyan',label:'青コード',short:'青',cls:'btn-cyan'},
      {id:'yellow',label:'黄コード',short:'黄',cls:'btn-yellow'},
      {id:'lime',label:'緑コード',short:'緑',cls:'btn-lime'}
    ].sort(()=>Math.random()-0.5);
    const target=pool[(Math.random()*pool.length)|0],notMode=Math.random()<0.52;
    if(promptEl)promptEl.textContent=notMode?`【ひっかけ】「${target.short}」以外を1本切れ！！`:`急げ！「${target.label}」を切れ！！`;
    const img=mk('img'),grid=mk('div');
    img.style.cssText='width:142px;height:auto';applyAssetToImg(img,'miniWire');
    grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%';
    pool.forEach(w=>{
      const b=mk('button',`pb ${w.cls}`,`✂️ ${w.label}`);b.type='button';
      b.addEventListener('click',()=>done(notMode?(w.id!==target.id):(w.id===target.id)));
      grid.appendChild(b);
    });
    stage.append(img,grid);
    return;
  }

  if(gType==='numbers'){
    if(badge)badge.textContent='🔢 早押しナンバー！';
    if(promptEl)promptEl.textContent='数字が【小さい順】に5枚すべてタップ！（ミス即爆発）';
    startClock(7.4);
    const set=new Set();while(set.size<5)set.add(1+((Math.random()*19)|0));
    const sorted=[...set].sort((a,b)=>a-b),shuffled=[...sorted].sort(()=>Math.random()-0.5);
    const box=mk('div');box.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;gap:10px;width:100%';
    let idx=0;
    shuffled.forEach(n=>{
      const b=mk('button','pb btn-yellow',String(n));b.type='button';
      b.style.cssText=`width:58px;height:58px;font-size:21px;transform:rotate(${(((Math.random()*24)|0)-12)}deg)`;
      b.addEventListener('click',()=>{
        if(n!==sorted[idx]){done(!1);return;}
        playPopSfx('tap');b.disabled=!0;b.className='pb btn-lime';
        if(++idx>=sorted.length)done(!0);
      });
      box.appendChild(b);
    });
    stage.appendChild(box);
    return;
  }

  // 5. searchlight
  if(badge)badge.textContent='🔦 暗闇サーチライト！';
  if(promptEl)promptEl.textContent='指で照らして暗闇の🔑カギを見つけ出しタップせよ！（💣注意）';
  startClock(8.0);
  const box=mk('div'),mask=mk('div');
  box.style.cssText='position:relative;width:250px;height:146px;border-radius:12px;background:#0b1120;border:2px solid #00e5ff;overflow:hidden;margin:0 auto;touch-action:none;user-select:none';
  const items=[{ok:!0,ic:'🔑'},{ok:!1,ic:'💣'},{ok:!1,ic:'💣'},{ok:!1,ic:'🔩'}];
  const placed=[];
  items.forEach(it=>{
    let x=30,y=30;
    for(let t=0;t<15;t++){
      const cx=28+((Math.random()*194)|0),cy=26+((Math.random()*94)|0);
      if(placed.every(p=>Math.hypot(p.x-cx,p.y-cy)>44)){x=cx;y=cy;break;}
    }
    placed.push({x,y,...it});
    const el=mk('div','',it.ic);
    el.style.cssText=`position:absolute;left:${x-18}px;top:${y-18}px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;font-size:25px;pointer-events:none`;
    box.appendChild(el);
  });
  mask.style.cssText='position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle 42px at 125px 73px,transparent 0%,rgba(2,6,23,.97) 100%)';
  box.appendChild(mask);
  stage.appendChild(box);

  let lx=125,ly=73,lit=!1;
  const moveLight=e=>{
    const r=box.getBoundingClientRect();
    lx=Math.max(10,Math.min(240,((e.clientX-r.left)/Math.max(1,r.width))*250));
    ly=Math.max(10,Math.min(136,((e.clientY-r.top)/Math.max(1,r.height))*146));
    lit=!0;
    mask.style.background=`radial-gradient(circle 44px at ${lx.toFixed(0)}px ${ly.toFixed(0)}px,transparent 0%,rgba(2,6,23,.97) 100%)`;
  };
  box.addEventListener('pointermove',e=>{e.preventDefault();moveLight(e);});
  box.addEventListener('pointerdown',e=>{
    e.preventDefault();moveLight(e);
    for(const p of placed){
      if(Math.hypot(lx-p.x,ly-p.y)<=24){
        if(p.ok)done(!0);
        else if(p.ic==='💣')done(!1);
        return;
      }
    }
    if(lit)playPopSfx('tap');
  });
}