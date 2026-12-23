const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
export const EXTRA_GAMES=['scrub','mole','dial','cups','trace'];

export function runExtraWarioGame(gType,{badge,promptEl,stage,startClock,done,setCleanup,playPopSfx}){
  if(gType==='scrub'){
    if(badge)badge.textContent='🧽 泥汚れゴシゴシ拭き！';
    if(promptEl)promptEl.textContent='指（マウス）でこすって泥を85%以上ピカピカに拭き取れ！';
    startClock(7.5);
    const wrap=mk('div');
    wrap.style.cssText='position:relative;width:240px;height:130px;margin:0 auto;border-radius:14px;overflow:hidden;border:3px solid #00e5ff;background:linear-gradient(135deg,#0f172a,#1d4ed8);touch-action:none;user-select:none;';
    const under=mk('div','',`⚡ BEACON #${100+((Math.random()*899)|0)} ⚡`);
    under.style.cssText='position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 1.2rem sans-serif;color:#ffe600;text-shadow:0 0 10px #00e5ff;';
    const cv=mk('canvas');cv.width=240;cv.height=130;
    cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;cursor:pointer;touch-action:none;';
    const pctEl=mk('div','','清掃率: 0% / 85%');
    pctEl.style.cssText='text-align:center;font:800 .9rem sans-serif;color:#00e676;margin-top:6px;';
    wrap.append(under,cv);stage.append(wrap,pctEl);
    const c=cv.getContext('2d');
    c.fillStyle='#5c4033';c.fillRect(0,0,240,130);
    for(let i=0;i<18;i++){c.fillStyle=i%2?'#3e2723':'#795548';c.beginPath();c.arc(Math.random()*240,Math.random()*130,12+Math.random()*22,0,Math.PI*2);c.fill();}
    let down=!1,strokes=0;
    const wipe=e=>{
      const r=cv.getBoundingClientRect(),x=((e.clientX-r.left)/Math.max(1,r.width))*240,y=((e.clientY-r.top)/Math.max(1,r.height))*130;
      c.save();c.globalCompositeOperation='destination-out';c.beginPath();c.arc(x,y,23,0,Math.PI*2);c.fill();c.restore();
      if(++strokes%5===0){
        const d=c.getImageData(0,0,240,130).data;let clr=0,tot=0;
        for(let i=3;i<d.length;i+=16){tot++;if(d[i]<90)clr++;}
        const pct=Math.min(100,Math.round((clr/Math.max(1,tot))*100));
        pctEl.textContent=`清掃率: ${pct}% / 85%`;
        if(pct>=85)done(!0);
      }
    };
    const onD=e=>{e.preventDefault();down=!0;playPopSfx('tap');wipe(e);},onM=e=>{if(!down)return;e.preventDefault();wipe(e);},onU=()=>{down=!1;};
    cv.addEventListener('pointerdown',onD);window.addEventListener('pointermove',onM,{passive:!1});window.addEventListener('pointerup',onU);window.addEventListener('pointercancel',onU);
    setCleanup(()=>{window.removeEventListener('pointermove',onM);window.removeEventListener('pointerup',onU);window.removeEventListener('pointercancel',onU);});
    return!0;
  }
  if(gType==='mole'){
    if(badge)badge.textContent='⚡ ニセモノ注意モグラ叩き！';
    if(promptEl)promptEl.textContent='⚡コアだけを3回叩け！（💣爆弾を叩くと即爆発！）';
    startClock(8.5);
    const st=mk('div','','撃破: 0 / 3');st.style.cssText='font:900 .95rem sans-serif;color:#ffe600;text-align:center;';
    const grid=mk('div');grid.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;';
    const cells=[];let hits=0;
    for(let i=0;i<6;i++){
      const b=mk('button','pb btn-dark','🕳️');b.type='button';b.dataset.kind='empty';b.style.cssText='height:60px;font-size:1.5rem;border:2px solid #38bdf8;';
      b.addEventListener('click',()=>{
        const k=b.dataset.kind;if(k==='empty')return;
        if(k==='bomb'){done(!1);return;}
        playPopSfx('tap');b.dataset.kind='empty';b.textContent='✨';b.className='pb btn-lime';
        st.textContent=`撃破: ${++hits} / 3`;if(hits>=3)done(!0);
      });
      cells.push(b);grid.appendChild(b);
    }
    stage.append(st,grid);
    const spawn=()=>{
      cells.forEach(b=>{b.dataset.kind='empty';b.textContent='🕳️';b.className='pb btn-dark';});
      const idx=[0,1,2,3,4,5].sort(()=>Math.random()-.5),cb=cells[idx[0]];
      cb.dataset.kind='core';cb.textContent='⚡';cb.className='pb btn-yellow';
      const bc=Math.random()<.65?2:1;
      for(let j=1;j<=bc;j++){const bb=cells[idx[j]];bb.dataset.kind='bomb';bb.textContent='💣';bb.className='pb btn-red';}
    };
    spawn();
    const lp=setInterval(spawn,740+((Math.random()*220)|0));
    setCleanup(()=>clearInterval(lp));
    return!0;
  }
  if(gType==='dial'){
    const wd=11+((Math.random()*5)|0),low=14+((Math.random()*(82-wd-14))|0),hi=low+wd;
    if(badge)badge.textContent='🔐 ダイヤル金庫合わせ！';
    if(promptEl)promptEl.textContent=`目盛りを【 ${low} 〜 ${hi} 】に合わせてロック解除を押せ！`;
    startClock(7.5);
    const iv=low>50?8+((Math.random()*20)|0):78+((Math.random()*16)|0);
    const rd=mk('div','',`現在値: ${iv}`);rd.style.cssText='font:900 1.25rem sans-serif;color:#00e5ff;text-align:center;';
    const bar=mk('div');bar.style.cssText='position:relative;width:100%;height:20px;background:#0f172a;border-radius:99px;border:2px solid #fff;overflow:hidden;';
    const zn=mk('div');zn.style.cssText=`position:absolute;left:${low}%;width:${wd}%;top:0;bottom:0;background:rgba(0,230,118,.42);border-inline:2px solid #00e676;`;
    const pin=mk('div');pin.style.cssText=`position:absolute;left:${iv}%;top:0;bottom:0;width:4px;background:#ffe600;transform:translateX(-50%);`;
    bar.append(zn,pin);
    const sl=mk('input');sl.type='range';sl.min='0';sl.max='100';sl.value=String(iv);sl.style.cssText='width:100%;height:34px;accent-color:#ffe600;cursor:pointer;';
    const btn=mk('button','pb btn-lime btn-xl','🔓 ロック解除！（外すと爆発）');btn.type='button';
    const sync=()=>{const v=+sl.value,ok=v>=low&&v<=hi;pin.style.left=v+'%';rd.textContent=`現在値: ${v} ${ok?'✨LOCK ON!':''}`;rd.style.color=ok?'#00e676':'#00e5ff';};
    sync();
    sl.addEventListener('input',()=>{playPopSfx('tap');sync();});
    btn.addEventListener('click',()=>{const v=+sl.value;done(v>=low&&v<=hi);});
    stage.append(rd,bar,sl,btn);
    return!0;
  }
  if(gType==='cups'){
    if(badge)badge.textContent='🎩 シャッフル3択カップ！';
    if(promptEl)promptEl.textContent='🌟スターが入ったカップを目で追え！';
    startClock(8.5);
    const ar=mk('div');ar.style.cssText='position:relative;width:252px;height:96px;margin:6px auto;';
    const sx=[8,92,176],star=(Math.random()*3)|0;let okPick=!1;
    const cups=[0,1,2].map(id=>{
      const b=mk('button','pb btn-cyan',id===star?'🌟':'🥤');b.type='button';b.dataset.slot=''+id;
      b.style.cssText=`position:absolute;top:12px;left:0;width:68px;height:72px;font-size:1.75rem;transition:transform .24s ease;transform:translateX(${sx[id]}px);`;
      b.addEventListener('click',()=>{if(!okPick)return;b.textContent=id===star?'🌟':'💨';done(id===star);});
      ar.appendChild(b);return b;
    });
    stage.appendChild(ar);
    const tms=[];
    tms.push(setTimeout(()=>{
      cups.forEach(b=>{b.textContent='🥤';b.className='pb btn-yellow';});
      let sp=0;const tot=5+((Math.random()*2)|0);
      const iv=setInterval(()=>{
        const a=(Math.random()*3)|0,b=(a+1+((Math.random()*2)|0))%3;
        const ca=cups.find(c=>+c.dataset.slot===a),cb=cups.find(c=>+c.dataset.slot===b);
        if(ca&&cb){ca.dataset.slot=''+b;cb.dataset.slot=''+a;ca.style.transform=`translateX(${sx[b]}px)`;cb.style.transform=`translateX(${sx[a]}px)`;playPopSfx('tap');}
        if(++sp>=tot){
          clearInterval(iv);
          tms.push(setTimeout(()=>{okPick=!0;if(promptEl)promptEl.textContent='今だ！🌟が入っているカップをタップ！';cups.forEach(c=>{c.className='pb btn-lime';});},250));
        }
      },280);
      tms.push(iv);
    },900));
    setCleanup(()=>tms.forEach(t=>{clearTimeout(t);clearInterval(t);}));
    return!0;
  }
  if(gType==='trace'){
    if(badge)badge.textContent='✨ ネオン一筆書きなぞり！';
    if(promptEl)promptEl.textContent='1 → 2 → 3 → 4 → 5 を順番になぞって繋げ！';
    startClock(8.0);
    const cv=mk('canvas');cv.width=250;cv.height=150;
    cv.style.cssText='display:block;width:250px;height:150px;margin:0 auto;background:#0b1120;border:2px solid #00e5ff;border-radius:12px;touch-action:none;cursor:crosshair;';
    stage.appendChild(cv);
    const c=cv.getContext('2d');
    const ps=[[[34,118],[72,34],[125,114],[178,34],[216,118]],[[38,40],[212,40],[44,116],[125,28],[208,116]],[[40,76],[95,28],[165,32],[210,96],[118,124]],[[210,34],[125,30],[42,74],[125,120],[210,116]]];
    const bs=ps[(Math.random()*ps.length)|0],fx=Math.random()<.5;
    const pts=bs.map(([x,y])=>({x:(fx?250-x:x)+(((Math.random()*14)|0)-7),y:y+(((Math.random()*12)|0)-6)}));
    let nx=0,ptr=null,drg=!1;
    const drw=()=>{
      c.clearRect(0,0,250,150);
      if(nx>0){
        c.beginPath();c.moveTo(pts[0].x,pts[0].y);
        for(let i=1;i<nx;i++)c.lineTo(pts[i].x,pts[i].y);
        if(drg&&ptr)c.lineTo(ptr.x,ptr.y);
        c.strokeStyle='#00e676';c.lineWidth=5;c.shadowColor='#00e5ff';c.shadowBlur=10;c.stroke();c.shadowBlur=0;
      }
      pts.forEach((p,i)=>{
        const hit=i<nx,cur=i===nx;
        c.beginPath();c.arc(p.x,p.y,cur?17:14,0,Math.PI*2);
        c.fillStyle=hit?'#00e676':(cur?'#ffe600':'#1e293b');c.fill();
        c.lineWidth=2.5;c.strokeStyle=cur?'#ff1744':'#00e5ff';c.stroke();
        c.fillStyle=hit||cur?'#000':'#fff';c.font='900 14px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(''+(i+1),p.x,p.y+1);
      });
    };
    const chk=e=>{
      const r=cv.getBoundingClientRect(),x=((e.clientX-r.left)/Math.max(1,r.width))*250,y=((e.clientY-r.top)/Math.max(1,r.height))*150;
      ptr={x,y};
      const t=pts[nx];
      if(t&&Math.hypot(x-t.x,y-t.y)<=23){playPopSfx('tap');if(++nx>=pts.length){drw();done(!0);return;}}
      drw();
    };
    drw();
    const onD=e=>{e.preventDefault();drg=!0;chk(e);},onM=e=>{if(!drg)return;e.preventDefault();chk(e);},onU=()=>{drg=!1;ptr=null;drw();};
    cv.addEventListener('pointerdown',onD);window.addEventListener('pointermove',onM,{passive:!1});window.addEventListener('pointerup',onU);window.addEventListener('pointercancel',onU);
    setCleanup(()=>{window.removeEventListener('pointermove',onM);window.removeEventListener('pointerup',onU);window.removeEventListener('pointercancel',onU);});
    return!0;
  }
  return!1;
}