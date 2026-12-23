import{initializeApp,getApps}from'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import{getAuth,signInAnonymously,onAuthStateChanged}from'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import*as RTDB from'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
import{extractFirebaseConfig}from'./quota-guard.js';
import{pickRandomFrameSkin,makeDefaultAvatarSvg}from'./wanted-radar.js';
import{resetPanoramaSessionCache}from'./streetview.js';
const{getDatabase,ref,get,set,update,remove,onValue,onDisconnect,runTransaction}=RTDB;
let app=null,auth=null,db=null,myUid='',curRid='',unsub=null,lastAct=0,lastPose=0;
const STALE=18e5,nop=()=>{},rp=p=>ref(db,p),rmp=s=>ref(db,`rooms/${curRid}${s?'/'+s:''}`),O=Object,S=String,N=Number,nowMs=()=>Date.now();
export const getRtdbContext=()=>({rtdbMod:RTDB,db,uid:myUid}),getMyUid=()=>myUid,getCurrentRoomId=()=>curRid;
export const sanitizeRoomId=r=>S(r||'').trim().replace(/[.#$/\[\]\s]+/g,'-').slice(0,20);
export const defaultSettings=()=>({centerLat:35.6329,centerLng:139.8804,radius:150,timeLimit:180,hideTime:45,outdoorOnly:!0,spawnMode:'random',spotCount:3,hpMode:2,cageEnabled:!0,maxCages:2,festivalDash:!1,runnerDashMax:3,oniDashCd:7});
export const resolveStagePickerUid=rm=>(rm?.stagePickerUid&&rm?.players?.[rm.stagePickerUid])?rm.stagePickerUid:(rm?.hostUid||'');
export const isRoomOwner=(rm,u=myUid)=>!!(rm&&u&&rm.hostUid===u);
export const canControlStage=(rm,u=myUid)=>!!(rm&&u&&(rm.hostUid===u||resolveStagePickerUid(rm)===u));
export async function initFirebaseAuth(){
  if(myUid&&db)return{uid:myUid,db};
  const cfg=extractFirebaseConfig();if(!cfg)throw new Error('Firebase設定未検出');
  app=getApps().length?getApps()[0]:initializeApp(cfg);auth=getAuth(app);db=getDatabase(app);
  if(auth.currentUser){myUid=auth.currentUser.uid;return{uid:myUid,db};}
  await signInAnonymously(auth);
  return new Promise((res,rej)=>{const u=onAuthStateChanged(auth,x=>{if(x){myUid=x.uid;u();res({uid:myUid,db});}},rej);});
}
async function cleanStale(){
  if(!db)return;
  try{
    const s=await get(rp('roomIndex'));if(!s.exists())return;
    const nw=nowMs(),t=[];
    for(const[id,v]of O.entries(s.val()||{}))if(!v||(nw-N(v.updatedAt||0))>STALE)t.push(remove(rp(`rooms/${id}`)).catch(nop),remove(rp(`roomIndex/${id}`)).catch(nop));
    if(t.length)await Promise.all(t.slice(0,12));
  }catch(_){}
}
export async function joinOrCreateRoom({roomCode,playerName,photoData,onRoomUpdate}){
  const nw=nowMs();if(nw-lastAct<2500)throw new Error('2.5秒待ってね');lastAct=nw;
  await initFirebaseAuth();
  const rid=sanitizeRoomId(roomCode);if(!rid)throw new Error('合言葉を入力してね');
  if(curRid&&curRid!==rid)resetPanoramaSessionCache();
  cleanStale();
  const rr=rp(`rooms/${rid}`),sn=await get(rr),nm=S(playerName||'PLAYER').trim().slice(0,16)||'PLAYER';
  const ph=(photoData&&(photoData.startsWith('data:image/jpeg;base64,')||photoData.startsWith('data:image/svg+xml')))?photoData:makeDefaultAvatarSvg(nm);
  const mk=(rdy,la=35.6329,ln=139.8804)=>({uid:myUid,name:nm,photo:ph,role:'hider',ready:rdy,online:!0,hidden:!1,caught:!1,lat:la,lng:ln,pano:'',hdg:0,pit:0,zoom:1,frameSkin:pickRandomFrameSkin(),decoyUsed:!1,state:'normal',hp:2,cageCount:0,dashLeft:3,stealth:!1,stunUntil:0,exposedUntil:0,joinedAt:nw,updatedAt:nw});
  if(!sn.exists()||(nw-N(sn.val().updatedAt||0)>STALE)){
    resetPanoramaSessionCache();
    await set(rr,{hostUid:myUid,pickerMode:'owner',stagePickerUid:myUid,oniUid:'',status:'lobby',mode:'hide',assetPack:'default',round:0,createdAt:nw,updatedAt:nw,settings:defaultSettings(),players:{[myUid]:mk(!0)}});
  }else{
    const rm=sn.val(),ps=rm.players||{};
    if(!ps[myUid]){
      if(rm.status!=='lobby')throw new Error('試合中のため入室不可');
      if(O.values(ps).filter(p=>p&&p.online!==!1).length>=5)throw new Error('満員（最大5人）です');
      resetPanoramaSessionCache();
      await set(rp(`rooms/${rid}/players/${myUid}`),mk(!1,rm.settings?.centerLat||35.6329,rm.settings?.centerLng||139.8804));
    }else await update(rp(`rooms/${rid}/players/${myUid}`),{name:nm,photo:ph,online:!0,updatedAt:nw});
    await update(rr,{updatedAt:nw});
  }
  await set(rp(`roomIndex/${rid}`),{updatedAt:nw});
  try{onDisconnect(rp(`rooms/${rid}/players/${myUid}/online`)).set(!1);}catch(_){}
  if(unsub){unsub();unsub=null;}
  curRid=rid;unsub=onValue(rr,s=>onRoomUpdate?.(s.val()||null));
  return{roomId:rid,uid:myUid};
}
export async function leaveCurrentRoom(){
  const nw=nowMs();if(nw-lastAct<2500)return!1;lastAct=nw;
  if(unsub){unsub();unsub=null;}
  const rid=curRid;curRid='';resetPanoramaSessionCache();
  if(!rid||!db||!myUid)return!0;
  try{
    const rr=rp(`rooms/${rid}`),s=await get(rr);
    if(s.exists()){
      const r=s.val(),ps={...(r.players||{})};delete ps[myUid];
      const rem=O.values(ps).filter(p=>p&&p.uid).sort((a,b)=>N(a.joinedAt||0)-N(b.joinedAt||0));
      if(!rem.length){await remove(rr);await remove(rp(`roomIndex/${rid}`)).catch(nop);}
      else{
        await remove(rp(`rooms/${rid}/players/${myUid}`));
        const pt={updatedAt:nw};
        if(r.hostUid===myUid)pt.hostUid=rem[0].uid;
        if(r.stagePickerUid===myUid)pt.stagePickerUid=pt.hostUid||r.hostUid||rem[0].uid;
        await update(rr,pt);
      }
    }
  }catch(_){}
  return!0;
}
const caughtPool=rm=>O.values(rm?.players||{}).filter(p=>p&&p.uid&&p.online!==!1&&p.uid!==rm.oniUid&&(p.caught||p.state==='caught'||p.state==='caged'));
export async function setStagePickerPolicy(rm,pickerMode='owner',targetUid=''){
  if(!db||!curRid||!rm||!isRoomOwner(rm))return!1;
  const md=['owner','caught_random','manual'].includes(pickerMode)?pickerMode:'owner';
  let nx=rm.hostUid;
  if(md==='manual'&&targetUid&&rm.players?.[targetUid])nx=targetUid;
  else if(md==='caught_random'){const pl=caughtPool(rm);nx=pl.length?pl[(Math.random()*pl.length)|0].uid:resolveStagePickerUid(rm);}
  const up={pickerMode:md,stagePickerUid:nx,updatedAt:nowMs()};
  if(nx&&rm.players?.[nx])up[`players/${nx}/ready`]=!0;
  await update(rmp(),up);return!0;
}
export async function updateRoomModeAndSettings(mode,patch={}){
  if(!db||!curRid)return;
  const nw=nowMs(),up={updatedAt:nw};if(mode)up.mode=mode;
  await update(rmp(),up);
  if(O.keys(patch).length)await update(rmp('settings'),patch);
  await set(rp(`roomIndex/${curRid}`),{updatedAt:nw}).catch(nop);
}
export async function setMyReady(b){if(db&&curRid&&myUid)await update(rmp(`players/${myUid}`),{ready:!!b,updatedAt:nowMs()});}
export function areAllGuestsReady(rm){
  if(!rm?.players)return!1;
  const pk=resolveStagePickerUid(rm),on=O.values(rm.players).filter(p=>p&&p.online!==!1);
  return on.length>=2&&on.every(p=>p.uid===rm.hostUid||p.uid===pk||!!p.ready);
}
export function getAbortVoteSummary(rm,u=myUid){
  const on=O.values(rm?.players||{}).filter(p=>p&&p.uid&&p.online!==!1),tot=on.length,nd=Math.max(1,((tot/2)|0)+1),av=rm?.abortVote||null;
  const yes=av?.votes?on.filter(p=>av.votes[p.uid]===!0).length:0;
  return{active:!!av?.proposedBy,proposedBy:av?.proposedBy||'',proposedName:av?.proposedName||'',yesCount:yes,needed:nd,totalOnline:tot,myVoted:!!(u&&av?.votes?.[u]===!0),passed:!!(av?.proposedBy&&yes>=nd)};
}
export async function castAbortVote(rm,approve=!0){
  if(!db||!curRid||!myUid||!rm||rm.status==='lobby')return!1;
  const nw=nowMs(),nm=S(rm.players?.[myUid]?.name||'PLAYER').slice(0,24);
  if(!rm.abortVote?.proposedBy){if(!approve)return!1;await set(rmp('abortVote'),{proposedBy:myUid,proposedName:nm,startedAt:nw,votes:{[myUid]:!0}});}
  else await set(rmp(`abortVote/votes/${myUid}`),!!approve);
  await update(rmp(),{updatedAt:nw}).catch(nop);return!0;
}
export async function clearAbortVote(){if(db&&curRid)await remove(rmp('abortVote')).catch(nop);}
export async function saveSharedWalls(k,j){if(db&&curRid&&j&&j.length<=64e3)await set(rmp('walls'),{centerKey:S(k).slice(0,64),json:j,updatedAt:nowMs()}).catch(nop);}
export async function syncMyPose(p,force=!1){
  if(!db||!curRid||!myUid||!p)return;
  const nw=nowMs();if(!force&&nw-lastPose<200)return;lastPose=nw;
  await update(rmp(`players/${myUid}`),{lat:p.lat,lng:p.lng,pano:S(p.pano||'').slice(0,128),hdg:p.hdg,pit:p.pit,zoom:p.zoom,updatedAt:nw}).catch(nop);
}
export async function confirmHideSpot(p,w){
  if(!db||!curRid||!myUid)return;
  await update(rmp(`players/${myUid}`),{hidden:!0,hideLat:p.lat,hideLng:p.lng,hidePano:S(p.pano||'').slice(0,128),hideHdg:p.hdg,hidePit:p.pit,wallHit:!!w.wallHit,wallLat:w.wallLat,wallLng:w.wallLng,wallNx:w.wallNx,wallNy:w.wallNy,wallDist:w.wallDist,wallUpM:w.wallUpM,updatedAt:nowMs()});
}
export async function fireDecoyWave(lat,lng,by='観戦者',durMs=52000){
  if(!db||!curRid||!myUid)return!1;
  const pr=rmp(`players/${myUid}`),s=await get(pr);if(!s.exists()||s.val().decoyUsed)return!1;
  const nw=nowMs(),d=Math.max(45e3,Math.min(6e4,N(durMs)||52e3));
  await update(pr,{decoyUsed:!0,updatedAt:nw});
  await set(rmp(`decoys/${myUid}`),{lat:+lat.toFixed(6),lng:+lng.toFixed(6),firedAt:nw,expiresAt:nw+d,byName:S(by||'観戦者').slice(0,24)});
  return!0;
}
export async function patchPlayerFields(u,f){if(db&&curRid&&u)await update(rmp(`players/${u}`),{...f,updatedAt:nowMs()});}
export async function patchRoomFields(f){if(!db||!curRid)return;const nw=nowMs();await update(rmp(),{...f,updatedAt:nw});await set(rp(`roomIndex/${curRid}`),{updatedAt:nw}).catch(nop);}
export async function setRoomSpots(sp){if(db&&curRid)await set(rmp('spots'),sp);}
export async function updateSpotProgress(id,f){if(db&&curRid&&id)await update(rmp(`spots/${id}`),{...f,updatedAt:nowMs()});}
export async function emitBoomAlert({lat,lng,byName,gameType,stunMs=15000}){
  if(!db||!curRid||!myUid)return;
  const nw=nowMs(),d=Math.max(5e3,N(stunMs)||15e3),bid=`${myUid.slice(0,8)}_${nw.toString(36)}`,gt=S(gameType||'minigame').replace(/[^a-z0-9_-]/gi,'').slice(0,28)||'minigame';
  await Promise.all([
    set(rmp(`booms/${bid}`),{lat:+lat.toFixed(6),lng:+lng.toFixed(6),byUid:myUid,byName:S(byName||'RUNNER').slice(0,24),gameType:gt,firedAt:nw,expiresAt:nw+d}).catch(nop),
    update(rmp(`players/${myUid}`),{stunUntil:nw+d,exposedUntil:nw+d,updatedAt:nw}).catch(nop)
  ]);
}
export async function resetRoomToLobby(rm,abortReason=''){
  if(!db||!curRid||!rm)return;
  resetPanoramaSessionCache();
  const nw=nowMs(),pm=rm.pickerMode||'owner';let nx=rm.hostUid;
  if(pm==='caught_random'){const pl=caughtPool(rm);nx=pl.length?pl[(Math.random()*pl.length)|0].uid:rm.hostUid;}
  else if(pm==='manual'&&rm.stagePickerUid&&rm.players?.[rm.stagePickerUid])nx=rm.stagePickerUid;
  const up={status:'lobby',winner:'',reason:S(abortReason||'').slice(0,120),stagePickerUid:nx||rm.hostUid,abortVote:null,decoys:null,spots:null,booms:null,updatedAt:nw};
  for(const u of O.keys(rm.players||{})){
    const b=`players/${u}/`;
    up[b+'ready']=(u===rm.hostUid||u===nx);up[b+'hidden']=!1;up[b+'caught']=!1;up[b+'decoyUsed']=!1;
    up[b+'state']='normal';up[b+'pano']='';up[b+'hidePano']='';up[b+'stunUntil']=0;up[b+'exposedUntil']=0;up[b+'updatedAt']=nw;
  }
  await update(rmp(),up);
}
export async function forceAbortByOwner(rm){if(!rm||!isRoomOwner(rm))return!1;await resetRoomToLobby(rm,'オーナーの強制終了によりロビーへ戻りました');return!0;}
export async function recordMatchTelemetry({mode,winner,durationSec,centerLat,centerLng,playerCount}){
  if(!db)return;
  try{
    const gk=`${Math.round(centerLat*100)}_${Math.round(centerLng*100)}`;
    await runTransaction(rp(`analytics/matches/${mode||'hide'}_${winner||'end'}`),c=>N(c||0)+1);
    await runTransaction(rp(`analytics/areas/${gk}`),c=>N(c||0)+1);
    await set(rp(`analytics/recent/${nowMs()}`),{mode:S(mode||'hide'),winner:S(winner||''),sec:Math.round(durationSec||0),n:N(playerCount||2)});
  }catch(_){}
}
export async function fetchTelemetrySummary(){if(!db)await initFirebaseAuth();const s=await get(rp('analytics'));return s.exists()?s.val():{};}