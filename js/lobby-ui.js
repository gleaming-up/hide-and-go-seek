import{bindAllAssets,playPopSfx}from'./ui-assets.js';
import{compressPhotoFile,makeDefaultAvatarSvg}from'./wanted-radar.js';
import{initLobbyMap,updateLobbyMapShape}from'./streetview.js';
import{searchPlaceCandidates}from'./place-search.js';
import{joinOrCreateRoom,leaveCurrentRoom,getMyUid,getCurrentRoomId,updateRoomModeAndSettings,setMyReady,areAllGuestsReady,fetchTelemetrySummary,isRoomOwner,canControlStage,resolveStagePickerUid,setStagePickerPolicy}from'./sync.js';

const $=i=>document.getElementById(i),ae=(e,t,f,o)=>e?.addEventListener(t,f,o),on=(i,t,f,o)=>ae($(i),t,f,o);
const txt=(i,v)=>{const e=$(i);if(e)e.textContent=v;},hid=(i,b)=>{const e=$(i);if(e)e.hidden=b;},val=(i,v)=>{const e=$(i);if(e)e.value=v;};
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const up=p=>updateRoomModeAndSettings(null,p),tap=()=>playPopSfx('tap'),LS=localStorage,enc=encodeURIComponent;
const MN={hide:'🕵️ かくれんぼ',escape:'⚡ 脱出チェイス',baton:'🔥 バトン鬼'},JPG='data:image/jpeg;base64,';
const SL=[['radius','ValLabel'],['timeLimit','ValLabel'],['hideTime','ValLabel'],['spotCount','Val']];
const SELS=[['spawnMode',v=>({spawnMode:v})],['outdoor',v=>({outdoorOnly:v!=='all'})],['hpMode',v=>({hpMode:+v||2})],['cageEnabled',v=>({cageEnabled:v==='true'})],['festivalDash',v=>({festivalDash:v==='true'})]];
let selPhoto='',selOni='random',edSl=!1,curRm=null;
export const getSelectedOniChoice=()=>selOni;

function ensureCandBox(){
  let box=$('placeCandidatesList');if(box)return box;
  const anc=$('placeSearchMsg')||$('placeSearchInput');if(!anc?.parentElement)return null;
  box=mk('div','place-candidates-list');box.id='placeCandidatesList';box.hidden=!0;
  box.style.cssText='display:flex;flex-direction:column;gap:6px;margin:6px 0 10px;max-height:220px;overflow-y:auto;';
  anc.insertAdjacentElement('afterend',box);return box;
}
function pickCand(c){
  const rs=$('radiusSlider'),rad=+(rs?.value||curRm?.settings?.radius||150);
  if(rs){rs.dataset.lat=c.lat;rs.dataset.lng=c.lng;}
  txt('placeSearchMsg',`📍 ${c.title}${c.subLabel?'（'+c.subLabel+'）':''}`);
  updateLobbyMapShape(c.lat,c.lng,rad,!0);
  const box=$('placeCandidatesList');if(box){box.innerHTML='';box.hidden=!0;}
  up({centerLat:c.lat,centerLng:c.lng});
}
function renderCands(list){
  const box=ensureCandBox();if(!box){pickCand(list[0]);return;}
  box.innerHTML='';
  if(list.length===1){box.hidden=!0;pickCand(list[0]);return;}
  txt('placeSearchMsg',`候補が${list.length}件見つかりました（タップで選択）`);
  for(const c of list){
    const b=mk('button','pb btn-dark');b.type='button';
    b.style.cssText='text-align:left;padding:8px 10px;border:1px solid #00e5ff;border-radius:8px;line-height:1.35;cursor:pointer;';
    const t1=mk('div','',`📍 ${c.title}`);t1.style.cssText='font-weight:700;color:#fff;font-size:.94rem;';b.appendChild(t1);
    if(c.subLabel){const t2=mk('div','',c.subLabel);t2.style.cssText='font-size:.77rem;color:#9ee8ff;margin-top:2px;';b.appendChild(t2);}
    ae(b,'click',()=>{tap();pickCand(c);});box.appendChild(b);
  }
  box.hidden=!1;
}
function ensureDelegBar(){
  let bar=$('stageDelegationBar');if(bar)return bar;
  const pnl=$('hostSettingsPanel');if(!pnl)return null;
  bar=mk('div','delegation-bar');bar.id='stageDelegationBar';
  bar.style.cssText='margin:0 0 10px;padding:8px 10px;border:2px solid #ffe600;border-radius:10px;background:rgba(15,23,42,.88);';
  bar.innerHTML='<div id="stageRoleBadge" style="font-size:.84rem;font-weight:700;color:#ffe600;margin-bottom:6px;"></div><div id="ownerDelegateControls" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;"><label style="font-size:.8rem;color:#fff;">🎯ステージ指定権:</label><select id="pickerModeSelect" style="flex:1;min-width:150px;padding:5px;border-radius:6px;background:#0f172a;color:#fff;border:1px solid #00e5ff;"><option value="owner">① オーナー自身</option><option value="caught_random">② 前試合の被確保者ランダム</option><option value="manual">③ メンバーを指名</option></select><select id="manualPickerUidSelect" hidden style="flex:1;min-width:130px;padding:5px;border-radius:6px;background:#0f172a;color:#ffe600;border:1px solid #ffe600;"></select></div>';
  pnl.prepend(bar);
  on('pickerModeSelect','change',async e=>{
    if(!curRm||!isRoomOwner(curRm))return;tap();
    const md=e.target.value||'owner',ms=$('manualPickerUidSelect');
    if(ms)ms.hidden=md!=='manual';
    await setStagePickerPolicy(curRm,md,md==='manual'?(ms?.value||curRm.hostUid):'');
  });
  on('manualPickerUidSelect','change',async e=>{
    if(!curRm||!isRoomOwner(curRm))return;tap();
    await setStagePickerPolicy(curRm,'manual',e.target.value||curRm.hostUid);
  });
  return bar;
}

export function initGateAndLobbyUI({onRoomSnapshot,onHostStartMatch}){
  bindAllAssets();
  const sN=LS.getItem('rgs_name')||'',sP=LS.getItem('rgs_photo')||'',pI=$('photoPreviewImg'),nI=$('playerNameInput'),cI=$('roomCodeInput');
  if(sN&&nI)nI.value=sN;
  selPhoto=(sP&&(sP.startsWith(JPG)||sP.startsWith('data:image/svg+xml')))?sP:makeDefaultAvatarSvg(sN||'P');
  if(pI)pI.src=selPhoto;
  const inv=new URLSearchParams(location.search).get('room')||'';if(inv&&cI)cI.value=inv.slice(0,20);
  ae(nI,'input',()=>{if(!selPhoto.startsWith(JPG)){selPhoto=makeDefaultAvatarSvg(nI.value.trim()||'P');if(pI)pI.src=selPhoto;}});
  on('photoFileInput','change',async e=>{
    const f=e.target.files?.[0];if(!f)return;
    try{txt('gateMsg','圧縮中...');selPhoto=await compressPhotoFile(f,320);if(pI)pI.src=selPhoto;try{LS.setItem('rgs_photo',selPhoto);}catch(_){}txt('gateMsg','写真OK！');tap();}
    catch(er){txt('gateMsg',er.message||'失敗');}
  });
  on('btnEnterRoom','click',async()=>{
    const nm=(nI?.value||'').trim()||'PLAYER',cd=(cI?.value||'').trim();
    if(!cd){txt('gateMsg','合言葉を入れてね！');return;}
    $('btnEnterRoom').disabled=!0;txt('gateMsg','接続中...');
    try{LS.setItem('rgs_name',nm);}catch(_){}
    try{tap();await joinOrCreateRoom({roomCode:cd,playerName:nm,photoData:selPhoto,onRoomUpdate:rm=>{curRm=rm;renderLobbyFromRoom(rm);onRoomSnapshot?.(rm);}});txt('gateMsg','');}
    catch(er){txt('gateMsg',er.message||'入室失敗');}
    finally{$('btnEnterRoom').disabled=!1;}
  });
  on('btnCopyInvite','click',async()=>{
    const rid=getCurrentRoomId();if(!rid)return;
    try{await navigator.clipboard.writeText(`${location.origin}${location.pathname}?room=${enc(rid)}`);txt('lobbyStatusMsg','招待URLコピー完了！');tap();}
    catch(_){txt('lobbyStatusMsg',`合言葉: ${rid}`);}
  });
  on('btnLeaveRoom','click',async()=>{
    if(!await leaveCurrentRoom()){txt('lobbyStatusMsg','2.5秒待ってね');return;}
    curRm=null;hid('lobbyScreen',!0);hid('gateScreen',!1);
  });
  on('btnOpenStats','click',async()=>{
    hid('statsModal',!1);txt('statsContentBox','集計中...');
    try{const st=await fetchTelemetrySummary(),rows=Object.entries(st.matches||{}).map(([k,v])=>`・${k}: ${v}回`);$('statsContentBox').innerHTML=rows.length?rows.join('<br>'):'まだ統計なし';}
    catch(_){txt('statsContentBox','取得失敗');}
  });
  on('btnCloseStats','click',()=>hid('statsModal',!0));
  $('modeTabsWrap')?.querySelectorAll('.mode-tab').forEach(b=>ae(b,'click',()=>{if(!curRm||!canControlStage(curRm))return;tap();updateRoomModeAndSettings(b.getAttribute('data-mode')||'hide',{});}));
  const runSearch=async()=>{
    if(!curRm||!canControlStage(curRm))return;
    const btn=$('btnPlaceSearch');if(btn)btn.disabled=!0;txt('placeSearchMsg','候補を検索中...');
    try{renderCands(await searchPlaceCandidates($('placeSearchInput')?.value||'',6));}
    catch(er){const bx=$('placeCandidatesList');if(bx)bx.hidden=!0;txt('placeSearchMsg',er.message||'検索失敗');}
    finally{if(btn)btn.disabled=!1;}
  };
  on('btnPlaceSearch','click',runSearch);
  on('placeSearchInput','keydown',e=>{if(e.key==='Enter'){e.preventDefault();runSearch();}});
  for(const[k,sf]of SL){
    const sl=$(k+'Slider'),lid=k+sf;if(!sl)continue;
    const lk=()=>{edSl=!0;};ae(sl,'pointerdown',lk);ae(sl,'touchstart',lk,{passive:!0});
    ae(sl,'input',()=>{edSl=!0;txt(lid,sl.value);if(k==='radius')updateLobbyMapShape(+(sl.dataset.lat||35.6329),+(sl.dataset.lng||139.8804),+sl.value,!1);});
    ae(sl,'change',async()=>{if(curRm&&canControlStage(curRm))await up({[k]:+sl.value});setTimeout(()=>{edSl=!1;},250);});
  }
  for(const[k,fn]of SELS)on(k+'Select','change',e=>{if(curRm&&canControlStage(curRm))up(fn(e.target.value));});
  on('oniSelect','change',e=>{selOni=e.target.value||'random';});
  on('btnToggleReady','click',async()=>{tap();await setMyReady($('btnToggleReady').dataset.ready!=='true');});
  on('btnStartMatch','click',()=>{if(!curRm||!canControlStage(curRm))return;tap();onHostStartMatch?.();});
}

export function renderLobbyFromRoom(rm){
  curRm=rm;
  if(!rm){hid('lobbyScreen',!0);hid('gateScreen',!1);return;}
  if(rm.status!=='lobby'){hid('gateScreen',!0);hid('lobbyScreen',!0);return;}
  hid('gateScreen',!0);hid('lobbyScreen',!1);txt('lobbyRoomLabel',getCurrentRoomId());
  const uid=getMyUid(),isOwn=isRoomOwner(rm,uid),pkUid=resolveStagePickerUid(rm),canEd=canControlStage(rm,uid);
  const s=rm.settings||{},md=rm.mode||'hide',ps=Object.values(rm.players||{}).filter(p=>p&&p.uid);
  const ownNm=rm.players?.[rm.hostUid]?.name||'OWNER',pkNm=rm.players?.[pkUid]?.name||ownNm;
  $('modeTabsWrap')?.querySelectorAll('.mode-tab').forEach(b=>{b.classList.toggle('active',b.getAttribute('data-mode')===md);b.disabled=!canEd;});
  hid('hostSettingsPanel',!canEd);hid('guestSettingsSummary',canEd);
  if(canEd){
    ensureDelegBar();
    txt('stageRoleBadge',`👑 オーナー: ${ownNm} ／ 🎯 今回のステージ担当: ${pkNm}`);
    hid('ownerDelegateControls',!isOwn);
    if(isOwn){
      const pm=rm.pickerMode||'owner',ms=$('manualPickerUidSelect');val('pickerModeSelect',pm);
      if(ms){
        ms.innerHTML='';
        for(const p of ps){const o=mk('option','',`${p.name||'PLAYER'}${p.uid===rm.hostUid?' (オーナー)':''}`);o.value=p.uid;ms.appendChild(o);}
        ms.value=rm.players?.[pkUid]?pkUid:rm.hostUid;ms.hidden=pm!=='manual';
      }
    }
    const cLa=s.centerLat||35.6329,cLn=s.centerLng||139.8804,rad=s.radius||150,rs=$('radiusSlider');
    const df={radius:rad,timeLimit:s.timeLimit||180,hideTime:s.hideTime||45,spotCount:s.spotCount||3};
    initLobbyMap('lobbyMapBox',cLa,cLn,rad,(la,ln)=>{if(!canControlStage(curRm))return;if(rs){rs.dataset.lat=la;rs.dataset.lng=ln;}up({centerLat:la,centerLng:ln});});
    if(rs){rs.dataset.lat=cLa;rs.dataset.lng=cLn;}
    if(!edSl){for(const[k,sf]of SL){val(k+'Slider',df[k]);txt(k+sf,df[k]);}updateLobbyMapShape(cLa,cLn,rad,!1);}
    [['spawnMode',s.spawnMode||'random'],['outdoor',s.outdoorOnly===!1?'all':'outdoor'],['hpMode',''+(s.hpMode||2)],['cageEnabled',''+(s.cageEnabled!==!1)],['festivalDash',''+!!s.festivalDash]].forEach(([k,v])=>val(k+'Select',v));
    [['hideTimeWrap',md!=='hide'],['chaseCustomBox',md==='hide'],['spotCountWrap',md!=='escape'],['cageModeWrap',md!=='escape']].forEach(([i,b])=>hid(i,b));
  }else{
    const mv=md==='hide'?'スマート1マス前進':'1マス前進＋連続ダッシュ＆道路横断';
    $('guestSettingsSummary').innerHTML=`<div style="color:#ffe600;font-size:.82rem;margin-bottom:4px;">👑 オーナー: ${ownNm} ／ 🎯 ステージ担当: ${pkNm}</div><strong>${MN[md]||md}</strong>／半径:<strong>${s.radius||150}m</strong>／制限:<strong>${s.timeLimit||180}秒</strong><br>移動:${mv}`+(md==='escape'?`／ビーコン:<strong>${s.spotCount||3}個</strong>`:'');
  }
  const ul=$('lobbyPlayersList');
  if(ul){
    ul.innerHTML='';
    for(const p of ps){
      const li=mk('li','player-item'),lf=mk('div'),im=mk('img');
      const bg=(p.uid===rm.hostUid?' 👑':'')+(p.uid===pkUid&&p.uid!==rm.hostUid?' 🎯担当':'')+(p.online===!1?' (離席)':'');
      const nm=mk('span','',(p.name||'PLAYER')+bg);
      lf.style.cssText='display:flex;align-items:center';im.src=p.photo||makeDefaultAvatarSvg(p.name);lf.append(im,nm);
      const ok=p.uid===rm.hostUid||p.uid===pkUid||!!p.ready,st=mk('span','',ok?'✅ OK':'⏳ 待機');
      st.style.color=ok?'#00e676':'#ffe600';li.append(lf,st);ul.appendChild(li);
    }
  }
  const os=$('oniSelect');
  if(canEd&&os){
    const pv=selOni;os.innerHTML='<option value="random">ランダム選出</option>';
    for(const p of ps){const o=mk('option','',p.name||'PLAYER');o.value=p.uid;os.appendChild(o);}
    if([...os.options].some(o=>o.value===pv))os.value=pv;else selOni='random';
  }
  const me=rm.players?.[uid],br=$('btnToggleReady'),bs=$('btnStartMatch'),rp=rm.reason?`【${rm.reason}】 `:'';
  hid('btnToggleReady',canEd);hid('btnStartMatch',!canEd);
  if(!canEd&&me&&br){
    const r=!!me.ready;br.dataset.ready=''+r;br.textContent=r?'✅ 準備OK(解除)':'🙋 準備OK！';
    br.className=r?'pb btn-dark btn-xl':'pb btn-lime btn-xl';
    txt('lobbyStatusMsg',rp+(r?`${pkNm}の開始待ち...`:'準備OKを押してね！'));
  }else if(canEd&&bs){
    const onC=ps.filter(p=>p.online!==!1).length,ok=areAllGuestsReady(rm);bs.disabled=!ok;
    txt('lobbyStatusMsg',rp+(onC<2?'2人以上で開始できます':(!ok?'全員の準備OK待ち':'全員準備OK！開始できます！')));
  }
}