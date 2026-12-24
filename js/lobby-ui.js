import{bindAllAssets,playPopSfx,iconHtml,setSlotIcon,OPTION_SCHEMA,getUserOptions,setOption,onOptionChange}from'./ui-assets.js';
import{compressPhotoFile,makeDefaultAvatarSvg}from'./wanted-radar.js';
import{initLobbyMap,updateLobbyMapShape}from'./streetview.js';
import{searchPlaceCandidates}from'./place-search.js';
import{joinOrCreateRoom,leaveCurrentRoom,getMyUid,getCurrentRoomId,updateRoomModeAndSettings,setMyReady,areAllGuestsReady,fetchTelemetrySummary,isRoomOwner,canControlStage,resolveStagePickerUid,setStagePickerPolicy}from'./sync.js';

const $=i=>document.getElementById(i),ae=(e,t,f,o)=>e?.addEventListener(t,f,o),on=(i,t,f,o)=>ae($(i),t,f,o);
const txt=(i,v)=>{const e=$(i);if(e)e.textContent=v;},hid=(i,b)=>{const e=$(i);if(e)e.hidden=b;},val=(i,v)=>{const e=$(i);if(e)e.value=v;};
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const up=p=>updateRoomModeAndSettings(null,p),tap=()=>playPopSfx('tap'),LS=localStorage,enc=encodeURIComponent;
const MN={hide:'かくれんぼ',escape:'脱出チェイス',baton:'バトン鬼'},MI={hide:'hide',escape:'bolt',baton:'baton'},JPG='data:image/jpeg;base64,';
function setIcoTxt(id,ico,tx,sz='sm'){const e=typeof id==='string'?$(id):id;if(!e)return;e.innerHTML=iconHtml(ico,sz)+' <span></span>';e.lastChild.textContent=String(tx??'');}
function renderRolePair(el,ownNm,pkNm,pkLbl='ステージ担当'){if(!el)return;
el.innerHTML='';
const s1=mk('span'),s2=mk('span','',' ／ '),s3=mk('span');
s1.style.cssText=s3.style.cssText='display:inline-flex;align-items:center;gap:4px;';
setIcoTxt(s1,'crown',`オーナー: ${ownNm}`,'sm');
setIcoTxt(s3,'pin',`${pkLbl}: ${pkNm}`,'sm');
el.append(s1,s2,s3);
}
let optMounted=!1;
function mountOptionsUI(){
  if(optMounted)return;
  const box=$('optionsListBox');
  if(!box)return;
  optMounted=!0;
  box.innerHTML='';
  const refs={};
  const syncAll=opts=>{
    const dot=$('rgsGearDot');
    if(dot)dot.classList.toggle('on',Boolean(opts.soundEnabled&&opts.masterVolume>0));
    for(const d of OPTION_SCHEMA){
      const r=refs[d.key],v=opts[d.key];
      if(!r)continue;
      if(r.ico)setSlotIcon(r.ico,(d.type==='boolean'&&!v&&d.offIcon)?d.offIcon:(d.icon||'gear'),'sm');
      if(d.type==='boolean'&&r.sw)r.sw.setAttribute('aria-checked',v?'true':'false');
      if(d.type==='range'&&r.inp){r.inp.value=v;if(r.val)r.val.textContent=`${v}${d.unit||''}`;}
    }
  };
  for(const d of OPTION_SCHEMA){
    const row=mk('div','rgs-opt-row'),meta=mk('div','rgs-opt-meta'),tt=mk('div','rgs-opt-title'),ico=mk('span'),lb=mk('span','',d.label),ds=mk('div','rgs-opt-desc',d.desc||'');
    tt.append(ico,lb);meta.append(tt,ds);row.appendChild(meta);
    if(d.type==='boolean'){
      const sw=mk('button','rgs-switch');sw.type='button';sw.setAttribute('role','switch');
      ae(sw,'click',()=>{const nx=!getUserOptions()[d.key];setOption(d.key,nx,{fromUserGesture:!0});if(d.key!=='soundEnabled')tap();});
      row.appendChild(sw);refs[d.key]={ico,sw};
    }else if(d.type==='range'){
      const wr=mk('div','rgs-range-wrap'),inp=mk('input','rgs-range'),vl=mk('span','rgs-range-val');
      inp.type='range';inp.min=d.min;inp.max=d.max;inp.step=d.step;
      ae(inp,'input',()=>setOption(d.key,+inp.value,{fromUserGesture:!0}));
      ae(inp,'change',()=>tap());
      wr.append(inp,vl);row.appendChild(wr);refs[d.key]={ico,inp,val:vl};
    }
    box.appendChild(row);
  }
  on('rgsGearBtn','click',()=>{const m=$('optionsModal');if(m){m.hidden=!m.hidden;tap();}});
  on('btnCloseOptions','click',()=>{hid('optionsModal',!0);tap();});
  ae($('optionsModal'),'click',e=>{if(e.target===$('optionsModal')){hid('optionsModal',!0);tap();}});
  onOptionChange(syncAll);
  syncAll(getUserOptions());
}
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
  setIcoTxt('placeSearchMsg','pin',`${c.title}${c.subLabel?'（'+c.subLabel+'）':''}`,'sm');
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
    const t1=mk('div');
t1.style.cssText='font-weight:700;color:#fff;font-size:.94rem;display:flex;align-items:center;gap:5px;';
setIcoTxt(t1,'pin',c.title,'sm');
b.appendChild(t1);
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
  bar.innerHTML=`<div id="stageRoleBadge" style="font-size:.84rem;font-weight:700;color:#ffe600;margin-bottom:6px;display:flex;flex-wrap:wrap;align-items:center;gap:4px;"></div><div id="ownerDelegateControls" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;"><label style="font-size:.8rem;color:#fff;display:inline-flex;align-items:center;gap:4px;">${iconHtml('pin','sm')}<span>ステージ指定権:</span></label><select id="pickerModeSelect" style="flex:1;min-width:150px;padding:5px;border-radius:6px;background:#0f172a;color:#fff;border:1px solid #00e5ff;"><option value="owner">① オーナー自身</option><option value="caught_random">② 前試合の被確保者ランダム</option><option value="manual">③ メンバーを指名</option></select><select id="manualPickerUidSelect" hidden style="flex:1;min-width:130px;padding:5px;border-radius:6px;background:#0f172a;color:#ffe600;border:1px solid #ffe600;"></select></div>`;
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
  mountOptionsUI();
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
    renderRolePair($('stageRoleBadge'),ownNm,pkNm,'今回のステージ担当');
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
    const mv=md==='hide'?'スマート1マス前進':'1マス前進＋連続ダッシュ＆道路横断',gs=$('guestSettingsSummary');
    if(gs){
      gs.innerHTML='';
      const hd=mk('div'),bd=mk('div');
      hd.style.cssText='color:#ffe600;font-size:.82rem;margin-bottom:4px;display:flex;flex-wrap:wrap;align-items:center;gap:4px;';
      renderRolePair(hd,ownNm,pkNm,'ステージ担当');
      const mTag=mk('strong');mTag.style.cssText='display:inline-flex;align-items:center;gap:4px;';
      setIcoTxt(mTag,MI[md]||'hide',MN[md]||md,'sm');
      const info=mk('span','',` ／ 半径:${s.radius||150}m ／ 制限:${s.timeLimit||180}秒`+(md==='escape'?` ／ ビーコン:${s.spotCount||3}個`:''));
      const mvRow=mk('div','',`移動: ${mv}`);mvRow.style.marginTop='2px';
      bd.append(mTag,info,mvRow);gs.append(hd,bd);
    }
  }
  const ul=$('lobbyPlayersList');
  if(ul){
    ul.innerHTML='';
    for(const p of ps){
      const li=mk('li','player-item'),lf=mk('div'),im=mk('img'),nm=mk('span','',(p.name||'PLAYER')+(p.online===!1?' (離席)':''));
      lf.style.cssText='display:flex;align-items:center;gap:5px;flex-wrap:wrap;';
      im.src=p.photo||makeDefaultAvatarSvg(p.name);
      lf.append(im,nm);
      if(p.uid===rm.hostUid){const b=mk('span','badge-yellow');setIcoTxt(b,'crown','OWNER','sm');lf.appendChild(b);}
      if(p.uid===pkUid&&p.uid!==rm.hostUid){const b=mk('span','badge-yellow');setIcoTxt(b,'pin','担当','sm');lf.appendChild(b);}
      const ok=p.uid===rm.hostUid||p.uid===pkUid||!!p.ready,st=mk('span');
      st.style.cssText=`display:inline-flex;align-items:center;gap:4px;color:${ok?'#00e676':'#ffe600'}`;
      setIcoTxt(st,ok?'check':'clock',ok?'OK':'待機','sm');
      li.append(lf,st);
      ul.appendChild(li);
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
    const r=!!me.ready;
br.dataset.ready=''+r;
    if($('readyBtnText')){setSlotIcon($('readyBtnIcon'),r?'close':'check');txt('readyBtnText',r?'準備OK（解除）':'準備OK！');}else setIcoTxt(br,r?'close':'check',r?'準備OK（解除）':'準備OK！');
    br.className=r?'pb btn-dark btn-xl':'pb btn-lime btn-xl';
    txt('lobbyStatusMsg',rp+(r?`${pkNm}の開始待ち...`:'準備OKを押してね！'));
  }else if(canEd&&bs){
    const onC=ps.filter(p=>p.online!==!1).length,ok=areAllGuestsReady(rm);bs.disabled=!ok;
    txt('lobbyStatusMsg',rp+(onC<2?'2人以上で開始できます':(!ok?'全員の準備OK待ち':'全員準備OK！開始できます！')));
  }
}