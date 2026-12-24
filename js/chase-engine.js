import{playPopSfx as sfx,iconHtml,triggerHaptic}from'./ui-assets.js';
import{distMeters as dM,xyToLatLng as x2l}from'./wall-projector.js';
import{stepDashForward,findConnectedSpawnPano,pickFarthestOuterNodes,setMovementLocked,findCrossRoadCandidate,crossRoadToOpposite,getCrossRoadCooldownMs,warpPanorama,getDefaultZoom}from'./streetview.js';
import*as SY from'./sync.js';
import*as WM from'./wario-minigames.js';
import*as CC from'./chase-core.js';

export const getDesiredMoveCd=CC.getDesiredMoveCd;
const $=i=>document.getElementById(i),hid=(i,b)=>{const e=$(i);if(e)e.hidden=b;},txt=(i,v)=>{const e=$(i);if(e)e.textContent=v;},on=(i,ev,fn)=>$(i)?.addEventListener(ev,fn);
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const myId=()=>SY.getMyUid(),pPF=SY.patchPlayerFields,pRF=SY.patchRoomFields,uSP=SY.updateSpotProgress,vals=Object.values,rnd=Math.random;

let brg=null,oniCdAt=0,holdId='',locProg=0,lastSyncAt=0,lastTag=0,lastBm=0,holdLoop=0;
let prevRound=-1,prevSt='',prevCg=!1,prevOni='',cageWarped=!1;
const gRm=()=>brg?.getRoom?.(),gPs=()=>brg?.getPose?.(),gWalls=()=>brg?.getWalls?.()||[],cut=(k,m)=>brg?.showCutin?.(k,m);
const isStun=(p,nw=Date.now())=>Boolean(p&&+(p.stunUntil||0)>nw);
const setIcoEl=(id,ic,tx,sz='sm')=>{const e=typeof id==='string'?$(id):id;if(!e)return;e.innerHTML=iconHtml(ic,sz)+'<span></span>';e.lastChild.textContent=tx;};
const setSpanTxt=(btnId,spanId,ic,tx,sz='sm')=>{const sp=spanId?$(spanId):null;if(sp){sp.textContent=tx;return;}const b=$(btnId),s=b?.querySelector('span:last-child');if(s&&b.children.length>=2)s.textContent=tx;else setIcoEl(b,ic,tx,sz);};

export function resetChaseLocalState(){
  WM.cancelWarioMinigame();CC.clearLocalFootprints();CC.stopThreatEffects();
  holdId='';locProg=0;oniCdAt=0;prevSt='';prevCg=!1;prevOni='';cageWarped=!1;
  hid('beaconHoldCenterPopup',!0);hid('victimStateBanner',!0);hid('btnCrossRoad',!0);
}

function ensureCenterPopup(){
  let bx=$('beaconHoldCenterPopup');if(bx)return bx;
  bx=mk('div','beacon-center-popup');bx.id='beaconHoldCenterPopup';bx.hidden=!0;bx.setAttribute('data-no-svtap','1');
  bx.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:48;width:min(320px,88vw);padding:14px 16px;border-radius:18px;background:rgba(9,13,26,.94);border:3px solid #00e5ff;box-shadow:0 12px 32px rgba(0,0,0,.75),0 0 20px rgba(0,229,255,.35);text-align:center;user-select:none;-webkit-user-select:none;touch-action:none';
  bx.innerHTML=`<div id="bcPopTitle" style="font:900 15px var(--f-ui);color:#ffe600;margin-bottom:6px;display:flex;align-items:center;justify-content:center;gap:6px">${iconHtml('beacon','sm')}<span id="bcPopTitleTxt">ビーコン到着！</span></div><div style="width:100%;height:18px;background:#1e293b;border-radius:99px;overflow:hidden;border:2px solid #000;margin-bottom:8px"><div id="bcPopBar" style="width:0%;height:100%;background:linear-gradient(90deg,#00e5ff,#00e676);transition:width .09s linear"></div></div><div id="bcPopSub" style="font:800 13px var(--f-ui);color:#e2e8f0;margin-bottom:10px">10秒長押しでロック解除へ！</div><button id="btnCenterHoldBeacon" type="button" class="pb btn-cyan btn-xl" style="width:100%;padding:14px 10px;font-size:16px;touch-action:none">${iconHtml('bolt','sm')}<span id="bcHoldBtnTxt">長押しでビーコン解除！</span></button>`;
  document.body.appendChild(bx);
  $('btnCenterHoldBeacon')?.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();startHoldBeacon();});
  return bx;
}

function ensureVictimBanner(){
  let el=$('victimStateBanner');if(el)return el;
  el=mk('div','victim-state-banner');el.id='victimStateBanner';el.hidden=!0;el.setAttribute('data-no-svtap','1');
  el.style.cssText='position:fixed;left:50%;top:74px;transform:translateX(-50%);z-index:47;width:min(350px,92vw);padding:10px 14px;border-radius:14px;background:rgba(127,29,29,.94);border:3px solid #ffe600;color:#fff;font:900 14px sans-serif;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.65);pointer-events:none';
  document.body.appendChild(el);return el;
}

function ensureCrossBtn(){
  let b=$('btnCrossRoad');if(b)return b;
  const db=$('btnDashSkill');if(!db?.parentElement)return null;
  b=mk('button','pb btn-yellow btn-sm');
  setIcoEl(b,'road','道路を渡る','sm');b.id='btnCrossRoad';b.type='button';b.hidden=!0;b.setAttribute('data-no-svtap','1');
  db.insertAdjacentElement('afterend',b);
  b.addEventListener('click',()=>{
    const rm=gRm(),me=rm?.players?.[myId()];if(!rm||!me||me.state==='caged'||isStun(me))return;
    const wl=gWalls(),rs=crossRoadToOpposite((a1,o1,a2,o2)=>CC.hasLineOfSight(a1,o1,a2,o2,wl),6e3);
    if(rs.ok){sfx('tap');updProx(rm,gPs());}
  });
  return b;
}

export async function hostInitChaseRound(rm,sp,oniUid=''){
  resetChaseLocalState();
  if(!rm||(rm.mode||'hide')!=='escape')return;
  const s=rm.settings||{},cnt=Math.max(1,Math.min(8,+(s.spotCount||3))),cLa=s.centerLat||35.6329,cLn=s.centerLng||139.8804,rad=s.radius||150;
  const op=rm.players?.[oniUid||rm.oniUid],outer=pickFarthestOuterNodes(cnt,op?.lat??cLa,op?.lng??cLn),fb=Array.isArray(sp?.nodes)?sp.nodes:[],spots={},now=Date.now();
  for(let i=0;i<cnt;i++){
    const id='beacon_'+(i+1);let la,ln,pn='';
    if(i<outer.length){la=outer[i].lat;ln=outer[i].lng;pn=outer[i].pano||'';}
    else if(i<fb.length){la=fb[i].lat;ln=fb[i].lng;pn=fb[i].pano||'';}
    else{const a=(Math.PI*2*i)/cnt+rnd()*.35,d=Math.max(25,rad*(.62+rnd()*.26)),p=x2l(Math.sin(a)*d,Math.cos(a)*d,cLa,cLn);la=+p.lat.toFixed(6);ln=+p.lng.toFixed(6);}
    spots[id]={id,lat:la,lng:ln,pano:pn,progress:0,cleared:!1,clearedBy:'',updatedAt:now};
  }
  await SY.setRoomSpots(spots);
}

async function execTag(rm,tg){
  const now=Date.now();
if(!rm||!tg||now-lastTag<1400)return;
lastTag=now;
sfx('catch');
triggerHaptic('catch');
  const md=rm.mode||'escape',s=rm.settings||{},uid=myId();
  if(md==='baton'){
    cut('cutinCatch',`${tg.name} に鬼バトン交代!!`);
    await pPF(uid,{role:'runner',boostUntil:now+3500,immuneUntil:now+4e3});
    await pPF(tg.uid,{role:'oni',immuneUntil:now+4e3});
    await pRF({oniUid:tg.uid,reason:`${tg.name} が鬼に交代！`});
    return;
  }
  const hpM=+(s.hpMode||2),cHp=+(tg.hp||hpM);
  if(hpM===2&&cHp>1&&tg.state!=='injured'){
    cut('cutinCatch',`${tg.name} 負傷！（加速ブースト）`);
    await pPF(tg.uid,{hp:1,state:'injured',boostUntil:now+3500,immuneUntil:now+2800});
    return;
  }
  const nxC=+(tg.cageCount||0)+1;
  if(s.cageEnabled!==!1&&nxC<+(s.maxCages||2)){
    const out=pickFarthestOuterNodes(2,tg.lat,tg.lng);let cLa,cLn;
    if(out.length){cLa=out[0].lat;cLn=out[0].lng;}
    else{const a=rnd()*Math.PI*2,r=(s.radius||150)*.48,cp=x2l(Math.sin(a)*r,Math.cos(a)*r,s.centerLat||35.6329,s.centerLng||139.8804);cLa=+cp.lat.toFixed(6);cLn=+cp.lng.toFixed(6);}
    cut('iconCage',`${tg.name} を檻に収容!!`);
    await pPF(tg.uid,{state:'caged',cageCount:nxC,cageLat:cLa,cageLng:cLn,stunUntil:0,exposedUntil:0,immuneUntil:now+2e3});
  }else{
    cut('cutinCatch',`${tg.name} を完全確保!!`);
    await pPF(tg.uid,{caught:!0,caughtAt:now,state:'caught',hp:0,stunUntil:0,exposedUntil:0});
  }
}

const nearBc=(rm,p)=>{
  if(!rm||rm.mode!=='escape'||!p)return null;let b=null;
  for(const sp of vals(rm.spots||{})){if(!sp||sp.cleared||typeof sp.lat!=='number')continue;const d=dM(p.lat,p.lng,sp.lat,sp.lng);if(d<=18&&(!b||d<b.d))b={sp,d};}
  return b;
};
const nearCg=(rm,p)=>{
  if(!rm||rm.mode!=='escape'||!p)return null;const uid=myId();let b=null;
  for(const x of vals(rm.players||{})){if(!x||x.uid===uid||x.state!=='caged')continue;const d=dM(p.lat,p.lng,x.cageLat??x.lat,x.cageLng??x.lng);if(d<=14&&(!b||d<b.d))b={p:x,d};}
  return b;
};

async function rescue(rm,al){
  const me=rm?.players?.[myId()];
if(!rm||!al||!me||me.role==='oni'||me.state==='caged'||isStun(me))return;
  sfx('rescue');
triggerHaptic('rescue');
cut('iconCage',`${al.name} を檻から救出!!`);
  const s=rm.settings||{},now=Date.now(),sp=await findConnectedSpawnPano(al.cageLat||s.centerLat||35.6329,al.cageLng||s.centerLng||139.8804,85,s.outdoorOnly!==!1,!1);
  await pPF(al.uid,{state:'normal',hp:+(s.hpMode||2),boostUntil:now+3500,immuneUntil:now+3500,...(sp.ok&&sp.seed?{lat:sp.seed.lat,lng:sp.seed.lng,pano:sp.seed.pano}:{})});
}

function startHoldBeacon(){
  const rm=gRm(),pose=gPs(),uid=myId(),me=rm?.players?.[uid];
  if(!rm||!pose||!me||uid===rm.oniUid||me.caught||me.state==='caught'||me.state==='caged'||isStun(me)||WM.isWarioActive())return;
  const nb=nearBc(rm,pose);if(!nb)return;
  sfx('tap');holdId=nb.sp.id;locProg=+(nb.sp.progress||0);lastSyncAt=Date.now();
}

function launchMinigame(rm,sp,me){
  const tid=sp.id,uid=myId();holdId='';
  WM.startRandomWarioMinigame({
    onWin:async()=>{
      CC.stopThreatEffects();
      sfx('clear');
      triggerHaptic('beacon');
      await uSP(tid,{progress:100,cleared:!0,clearedBy:uid});
      cut('cutinCatch','BEACON CLEAR!!');
    },
    onFail:async gt=>{
      CC.stopThreatEffects();
      sfx('boom');
      triggerHaptic('boom');
      const ps=gPs()||{lat:sp.lat,lng:sp.lng},drp=Math.max(0,Math.round((rm.spots?.[tid]?.progress||95)-25));
      setMovementLocked(!0);
      cut('cutinBoom','BOOM!! 15秒スタン＆鬼に位置露呈!!');
      await Promise.all([uSP(tid,{progress:drp,cleared:!1}),SY.emitBoomAlert({lat:ps.lat,lng:ps.lng,byName:me.name||'RUNNER',gameType:gt,stunMs:15e3})]);
    }
  });
}

function stepHoldLoop(){
  const rm=gRm();
  if(!rm||rm.status!=='playing'||(rm.mode||'hide')==='hide'){
    CC.stopThreatEffects();hid('beaconHoldCenterPopup',!0);hid('victimStateBanner',!0);return;
  }
  const uid=myId(),me=rm.players?.[uid],isO=uid===rm.oniUid,now=Date.now(),pose=gPs();
  const stun=!isO&&isStun(me,now),caged=!isO&&me?.state==='caged',spec=!isO&&!!(me?.caught||me?.state==='caught');
  if(!spec)setMovementLocked(!!(stun||caged));

  const vb=ensureVictimBanner();
  if(caged){vb.hidden=!1;
vb.style.background='rgba(30,41,59,.95)';
setIcoEl(vb,'lock',' 檻に収容中（移動ロック）— 仲間の救出を待て！','sm');
}
  else if(stun){const rs=Math.max(1,Math.ceil((+(me.stunUntil||0)-now)/1e3));
vb.hidden=!1;
vb.style.background='rgba(185,28,28,.95)';
setIcoEl(vb,'boom',` 爆発スタン中！あと ${rs}秒 移動不可（鬼に位置露呈中）`,'sm');
}
  else vb.hidden=!0;

  const oni=rm.players?.[rm.oniUid],oDist=(!isO&&pose&&oni&&typeof oni.lat==='number')?dM(pose.lat,pose.lng,oni.lat,oni.lng):999;
  CC.updateThreatHeartbeatAndVignette({active:!isO&&!caged&&!spec&&(!!holdId||WM.isWarioActive()),oniDist:oDist});

  if(holdId&&!WM.isWarioActive()){
    if(!me||isO||caged||stun||spec||!pose)holdId='';
    else{
      const sp=rm.spots?.[holdId];
      if(!sp||sp.cleared||dM(pose.lat,pose.lng,sp.lat,sp.lng)>19)holdId='';
      else{
        locProg=Math.min(100,Math.max(locProg,+(sp.progress||0))+1);
        if(locProg>=100){uSP(holdId,{progress:99});launchMinigame(rm,sp,me);}
        else if(now-lastSyncAt>=400){lastSyncAt=now;uSP(holdId,{progress:Math.round(locProg)});}
      }
    }
  }
  if(pose)updProx(rm,pose);
}

function updProx(rm,pose){
  if(!rm||!pose||rm.status!=='playing'){hid('beaconHoldCenterPopup',!0);hid('btnCrossRoad',!0);return;}
  const uid=myId(),me=rm.players?.[uid],isO=uid===rm.oniUid,now=Date.now();
  const stun=isStun(me,now),caged=me?.state==='caged',cg=!!(me?.caught||me?.state==='caught');

  const xb=ensureCrossBtn();
  if(xb){
    if((rm.mode||'hide')==='hide'||cg||caged||stun)xb.hidden=!0;
    else{
      const wl=gWalls(),cd=findCrossRoadCandidate((a1,o1,a2,o2)=>CC.hasLineOfSight(a1,o1,a2,o2,wl));
      if(!cd)xb.hidden=!0;
      else{const cr=Math.ceil(getCrossRoadCooldownMs()/1e3);
xb.hidden=!1;
xb.disabled=cr>0;
setIcoEl(xb,'road',cr>0?`横断CT ${cr}s`:`道路を渡る(${cd.dist}m)`,'sm');
}
    }
  }

  if(isO){
    hid('btnHoldSpot',!0);
hid('btnRescueAlly',!0);
hid('beaconHoldCenterPopup',!0);
    const hit=CC.findCatchableTarget(rm,pose,gWalls());
    if(hit?.auto){hid('btnGiantCatch',!0);
execTag(rm,hit.target);
}
    else{hid('btnGiantCatch',!hit);
if(hit)setSpanTxt('btnGiantCatch',null,'boom',`CATCH!! ${hit.target.name} (${hit.dist.toFixed(1)}m)`,'lg');
}
    return;
  }

  hid('btnGiantCatch',!0);
  if(!me||cg||caged||stun||WM.isWarioActive()){hid('btnHoldSpot',!0);
hid('btnRescueAlly',!0);
hid('beaconHoldCenterPopup',!0);
return;
}

  const nb=nearBc(rm,pose),na=nearCg(rm,pose);
  hid('btnHoldSpot',!0);
hid('btnRescueAlly',!na);
  if(na){const rb=$('btnRescueAlly'),rs=rb?.querySelector('span:last-child');if(rs)rs.textContent=`${na.p.name} を救出！`;else setIcoEl(rb,'cage',`${na.p.name} を救出！`,'sm');}

  const pop=ensureCenterPopup();
  if(!nb)pop.hidden=!0;
  else{
    pop.hidden=!1;
    const pct=holdId===nb.sp.id?Math.min(100,locProg):+(nb.sp.progress||0),remS=Math.max(0,(100-pct)/10).toFixed(1);
    const bar=$('bcPopBar'),btn=$('btnCenterHoldBeacon'),holding=holdId===nb.sp.id;
    if(bar)bar.style.width=`${pct.toFixed(0)}%`;
    setSpanTxt('bcPopTitle','bcPopTitleTxt','beacon',`ビーコン解除 (${pct.toFixed(0)}%)`,'sm');
    txt('bcPopSub',holding?`そのまま押し続けろ！残り ${remS}秒`:`あと ${remS}秒の長押し＋ミニゲームで解除！`);
    if(btn){btn.className=holding?'pb btn-lime btn-xl':'pb btn-cyan btn-xl';
setSpanTxt('btnCenterHoldBeacon','bcHoldBtnTxt','bolt',holding?'チャージ中…指を離すな！':'長押しでビーコン解除！(10秒)','sm');
}
  }
}

export function onChaseRoomUpdate(rm){
  if(!rm||rm.status==='lobby'){resetChaseLocalState();return;}
  if(+(rm.round||0)!==prevRound){prevRound=+(rm.round||0);prevSt='normal';prevCg=!1;prevOni=rm.oniUid||'';cageWarped=!1;holdId='';locProg=0;}
  CC.recordLocalFootprints(rm);
  const uid=myId(),me=rm.players?.[uid],isO=uid===rm.oniUid,md=rm.mode||'escape',s=rm.settings||{},now=Date.now();

  if(me){
    const curSt=me.state||'normal',curCg=!!(me.caught||curSt==='caught');
    if(md==='baton'&&rm.oniUid&&prevOni&&rm.oniUid!==prevOni&&rm.oniUid===uid){sfx('catch');
triggerHaptic('catch');
cut('cutinCatch','鬼バトンを受けた！！タッチで押し付けろ！');
}
    prevOni=rm.oniUid||'';
    if(!isO){
      if(curCg&&!prevCg){WM.cancelWarioMinigame();
holdId='';
CC.stopThreatEffects();
sfx('catch');
triggerHaptic('catch');
cut('cutinCatch','確保された！！鬼視点の観戦へ移行');
}
      else if(curSt==='caged'&&prevSt!=='caged'){
        WM.cancelWarioMinigame();
holdId='';
CC.stopThreatEffects();
setMovementLocked(!0);
sfx('catch');
triggerHaptic('catch');
        cut('iconCage','檻に捕まった！！仲間の救出を待て！');
        if(!cageWarped&&typeof me.cageLat==='number'&&typeof me.cageLng==='number'){cageWarped=!0;
warpPanorama({lat:me.cageLat,lng:me.cageLng,hdg:me.hdg||0,pit:0,zoom:getDefaultZoom()});
}
      }else if(curSt==='injured'&&prevSt!=='injured'){sfx('catch');
triggerHaptic('catch');
cut('cutinCatch','負傷した！！加速ブーストで逃げ切れ！');
}
      else if(curSt==='normal'&&prevSt==='caged'){cageWarped=!1;
setMovementLocked(!1);
sfx('rescue');
triggerHaptic('rescue');
cut('iconCage','仲間に救出された！！ダッシュで離脱せよ！');
}
    }
    prevSt=curSt;
prevCg=curCg;
  }

  const sb=$('btnToggleStealth');
  if(me&&sb){const ic=sb.querySelector('[data-rgs-icon]');if(ic){ic.innerHTML='';ic.insertAdjacentHTML('afterbegin',iconHtml(me.stealth?'hide':'runner','sm'));if(ic.firstChild)ic.replaceWith(ic.firstChild);}setSpanTxt('btnToggleStealth','stealthBtnText',me.stealth?'hide':'runner',me.stealth?'歩き(足跡ゼロ)':'走り(足跡ON)','sm');
sb.className=me.stealth?'pb btn-dark btn-sm':'pb btn-cyan btn-sm';
}

  if(md==='escape'){
    const sps=vals(rm.spots||{}),clr=sps.filter(x=>x?.cleared).length,stun=isStun(me,now);
    const msg=me?.state==='caged'?'檻収容中(移動不可)':(stun?`スタン露呈中(${Math.ceil((me.stunUntil-now)/1e3)}s)`:(me?.state==='injured'?'負傷中！次で確保':(isO?'コンパス針と爆発露呈を追いCATCH!!':'ビーコンに近づき中央10秒長押し！')));
    setIcoEl('hudSubStatus','beacon',` ビーコン ${clr}/${sps.length||s.spotCount||3} ｜ ${msg}`,'sm');
  }else setIcoEl('hudSubStatus','baton',isO?' CATCH!!で鬼を押し付けろ！':` 鬼:${rm.players?.[rm.oniUid]?.name||'鬼'}(終了時逃走で勝)`,'sm');

  for(const bm of vals(rm.booms||{})){
    if(bm&&bm.firedAt>lastBm&&(now-bm.firedAt)<15e3){lastBm=bm.firedAt;
if(isO){sfx('boom');
triggerHaptic('boom');
cut('cutinBoom',`${bm.byName} 爆発！15秒位置完全露呈!!`);
}}
  }
  const p=gPs();if(p)updProx(rm,p);
}

export const onChaseLocalPose=(rm,p)=>updProx(rm,p);
export const renderChase3d=(rm,p,segs)=>CC.renderChase3dScene(rm,p,segs,rescue);

export function onChaseTick(rm,remMs,canJudge){
  if(!rm)return;
  const uid=myId(),me=rm.players?.[uid],isO=uid===rm.oniUid,s=rm.settings||{},now=Date.now(),stun=isStun(me,now),caged=me?.state==='caged',db=$('btnDashSkill');
  if(db&&me){
    if(s.festivalDash){db.disabled=caged||stun;
setSpanTxt('btnDashSkill','dashBtnText','bolt','5マス連続ダッシュ','sm');
}
    else if(isO){const lf=Math.max(0,Math.ceil((oniCdAt-now)/1e3));
db.disabled=lf>0;
setSpanTxt('btnDashSkill','dashBtnText','bolt',lf>0?`CT ${lf}s`:'鬼ダッシュ','sm');
}
    else{const dl=+(me.dashLeft??3);
db.disabled=dl<=0||caged||stun;
setSpanTxt('btnDashSkill','dashBtnText','bolt',`ダッシュ(残${dl})`,'sm');
}
  }
  if(canJudge&&rm.status==='playing'){
    const md=rm.mode||'escape',ps=vals(rm.players||{}).filter(p=>p&&p.uid);
    if(md==='escape'){
      const sps=vals(rm.spots||{});
      if(sps.length&&sps.every(x=>x?.cleared)){pRF({status:'ended',winner:'runners',reason:'全ビーコン解除！逃走チーム勝利！'});return;}
      const rns=ps.filter(p=>p.uid!==rm.oniUid);
      if(rns.length&&rns.every(p=>p.caught||p.state==='caught'||p.state==='caged')){pRF({status:'ended',winner:'oni',reason:'全員確保！鬼の勝利！'});return;}
      if(remMs<=0)pRF({status:'ended',winner:'oni',reason:'時間切れ！鬼の阻止勝利！'});
    }else if(md==='baton'&&remMs<=0){
      pRF({status:'ended',winner:'runners',reason:`終了！最後の鬼は ${rm.players?.[rm.oniUid]?.name||'鬼'}！`});
    }
  }
}

export function bindChaseDom(bridge){
  brg=bridge;ensureCenterPopup();ensureVictimBanner();ensureCrossBtn();
  if(!holdLoop)holdLoop=setInterval(stepHoldLoop,100);
  on('btnToggleStealth','click',async()=>{const rm=gRm(),uid=myId(),me=rm?.players?.[uid];if(rm&&me&&!isStun(me)&&me.state!=='caged'){sfx('tap');await pPF(uid,{stealth:!me.stealth});}});
  on('btnDashSkill','click',async()=>{
    const rm=gRm(),uid=myId(),me=rm?.players?.[uid];if(!rm||!me||me.state==='caged'||isStun(me))return;
    const s=rm.settings||{},now=Date.now();
    if(!s.festivalDash){
      if(uid===rm.oniUid){if(now<oniCdAt)return;oniCdAt=now+(+(s.oniDashCd||7))*1e3;}
      else{const dl=+(me.dashLeft??3);if(dl<=0)return;await pPF(uid,{dashLeft:dl-1});}
    }
    sfx('tap');await stepDashForward(s.festivalDash?5:4);
  });
  on('btnGiantCatch','click',()=>{const rm=gRm(),hit=CC.findCatchableTarget(rm,gPs(),gWalls());if(hit)execTag(rm,hit.target);});
  on('btnHoldSpot','pointerdown',e=>{e.preventDefault();startHoldBeacon();});
  const st=()=>{holdId='';};addEventListener('pointerup',st);addEventListener('pointercancel',st);
  on('btnRescueAlly','click',()=>{const rm=gRm(),na=nearCg(rm,gPs());if(rm&&na)rescue(rm,na.p);});
}