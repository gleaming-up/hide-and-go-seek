import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import{getAuth,signInAnonymously}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import{getDatabase,ref,get,set,update,remove,onValue,onDisconnect,runTransaction,query,limitToLast}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";
import{FIREBASE_CONFIG,GAME_RULES as G,DEFAULT_AVATAR,todayKey,hashPassphrase,detectDeviceType}from"./config.js";
import{trackReconnect}from"./telemetry.js";
const app=initializeApp(FIREBASE_CONFIG),auth=getAuth(app),db=getDatabase(app),R=p=>ref(db,p);
let uid=null,unsub=null,hb=null,lpAt=0;
export const getMyUid=()=>uid;
export async function initAuthAndQuota(cb){
uid=(await signInAnonymously(auth)).user.uid;
onValue(R(`dailyQuota/${todayKey()}`),s=>cb&&cb(Number(s.val()||0),G.DAILY_SV_LIMIT));
return uid;
}
export async function consumeDailySvQuota(){
let allowed=false,count=0;
await runTransaction(R(`dailyQuota/${todayKey()}`),c=>{
const v=Number(c||0);
if(v>=G.DAILY_SV_LIMIT){count=v;return v;}
allowed=true;return count=v+1;
});
return{allowed,count};
}
export async function enterRoom(name,word){
if(!uid)await initAuthAndQuota();
const nm=String(name||"").trim().slice(0,12),wd=String(word||"").trim().slice(0,24);
if(!nm||!wd)throw new Error("名前と合言葉を入力してください。");
const id=hashPassphrase(wd),rRef=R(`rooms/${id}`),now=Date.now();
let rm=(await get(rRef)).val();
if(rm&&now-Number(rm.updatedAt||0)>G.ROOM_IDLE_TTL_MS){await remove(rRef);rm=null;}
const ex=rm&&rm.players&&rm.players[uid],cnt=Object.keys((rm&&rm.players)||{}).length;
if(rm&&!ex){
if(rm.status==="playing"&&cnt>0)throw new Error("現在試合中のため途中入室できません。決着後に合流してください！");
if(cnt>=5)throw new Error("この合言葉の部屋は満員（最大5人）です！");
}
const dev=detectDeviceType();
if(!rm||!cnt){
await set(rRef,{id,wordLabel:wd,hostUid:uid,status:"lobby",matchCount:0,createdAt:now,updatedAt:now,
settings:{lat:35.6812,lng:139.7671,radius:150,areaMode:"outdoor",seekerMode:"random",hideSec:60,seekSec:300},
players:{[uid]:{uid,name:nm,avatar:DEFAULT_AVATAR,ready:false,joinedAt:now,lastSeen:now,away:false,device:dev}}});
}else{
if(ex)trackReconnect();
await update(R(`rooms/${id}/players/${uid}`),ex?{name:nm,away:false,lastSeen:now,device:dev}:{uid,name:nm,avatar:DEFAULT_AVATAR,ready:false,joinedAt:now,lastSeen:now,away:false,device:dev});
await update(rRef,{updatedAt:now});
}
onDisconnect(R(`rooms/${id}/players/${uid}`)).update({away:true,lastSeen:now});
return{roomId:id,wordLabel:wd};
}
export function subscribeRoom(id,cb){
unsubscribeRoom();
const rRef=R(`rooms/${id}`);
const off=onValue(rRef,async sn=>{
const rm=sn.val();
if(!rm)return cb(null);
const now=Date.now();
if(now-Number(rm.updatedAt||0)>G.ROOM_IDLE_TTL_MS){await remove(rRef);return cb(null);}
const pls=rm.players||{},h=pls[rm.hostUid];
const gone=!h||(h.away&&now-Number(h.lastSeen||0)>G.HOST_FAILOVER_MS)||(now-Number(h.lastSeen||0)>G.HOST_FAILOVER_MS*2);
if(gone&&pls[uid]){
const cds=Object.values(pls).filter(p=>!p.away&&now-Number(p.lastSeen||0)<=G.HOST_FAILOVER_MS).sort((a,b)=>Number(a.joinedAt||0)-Number(b.joinedAt||0));
if(cds[0]&&cds[0].uid===uid)update(rRef,{hostUid:uid,updatedAt:now}).catch(()=>{});
}
cb(rm);
});
const vis=()=>{
if(!uid||!id)return;
if(!document.hidden)trackReconnect();
update(R(`rooms/${id}/players/${uid}`),{away:document.hidden,lastSeen:Date.now()}).catch(()=>{});
};
document.addEventListener("visibilitychange",vis);
hb=setInterval(()=>{if(uid&&id)update(R(`rooms/${id}/players/${uid}`),{away:document.hidden,lastSeen:Date.now()}).catch(()=>{});},8000);
unsub=()=>{off();document.removeEventListener("visibilitychange",vis);};
}
export function unsubscribeRoom(){if(unsub){unsub();unsub=null;}if(hb){clearInterval(hb);hb=null;}}
export async function leaveRoom(id){
unsubscribeRoom();
if(!id||!uid)return;
await remove(R(`rooms/${id}/players/${uid}`));
const s=await get(R(`rooms/${id}/players`));
if(!s.exists())await remove(R(`rooms/${id}`));else await update(R(`rooms/${id}`),{updatedAt:Date.now()});
}
export function updateMyPlayer(id,p){
if(!id||!uid)return Promise.resolve();
const now=Date.now();
update(R(`rooms/${id}`),{updatedAt:now}).catch(()=>{});
return update(R(`rooms/${id}/players/${uid}`),{...p,lastSeen:now});
}
export function syncMyPoseThrottled(id,pose,force=false){
const now=Date.now();
if(!force&&now-lpAt<G.POV_SYNC_MS)return;
lpAt=now;updateMyPlayer(id,pose).catch(()=>{});
}
export const updateRoomSettings=(id,p)=>update(R(`rooms/${id}/settings`),p).then(()=>update(R(`rooms/${id}`),{updatedAt:Date.now()}));
export async function startRoomMatch(id,m,fmap,cnt){
const now=Date.now(),up={status:"playing",matchCount:cnt,updatedAt:now,match:m};
Object.keys(fmap).forEach(u=>{up[`players/${u}/caughtAt`]=null;up[`players/${u}/locked`]=false;up[`players/${u}/wantedFrame`]=fmap[u];up[`players/${u}/oob`]=false;});
await update(R(`rooms/${id}`),up);
}
export const updateMatchState=(id,p)=>update(R(`rooms/${id}/match`),p).then(()=>update(R(`rooms/${id}`),{updatedAt:Date.now()}));
export const markPlayerCaught=(id,u)=>update(R(`rooms/${id}/players/${u}`),{caughtAt:Date.now()});
export const resetRoomToLobby=id=>update(R(`rooms/${id}`),{status:"lobby",match:null,updatedAt:Date.now()});
export async function saveMatchTelemetry(mId,log){
await set(R(`analytics/matches/${mId}`),log);
await runTransaction(R("analytics/summary"),c=>{
const s=c||{totalMatches:0,seekerWins:0,totalSvLoads:0,totalPlayers:0,mobilePlayers:0,pcPlayers:0,areaCounts:{}};
s.totalMatches=Number(s.totalMatches||0)+1;
if(log.winner==="seeker")s.seekerWins=Number(s.seekerWins||0)+1;
s.totalSvLoads=Number(s.totalSvLoads||0)+Number(log.svLoads||0);
s.totalPlayers=Number(s.totalPlayers||0)+Number(log.players||0);
s.mobilePlayers=Number(s.mobilePlayers||0)+Number(log.mobileCnt||0);
s.pcPlayers=Number(s.pcPlayers||0)+Number(log.pcCnt||0);
if(!s.areaCounts)s.areaCounts={};
const ak=String(log.areaGrid||"0_0").replace(/[.#$/\[\]]/g,"_");
s.areaCounts[ak]=Number(s.areaCounts[ak]||0)+1;
return s;
});
}
export async function fetchTelemetryStats(){
const[ss,rs]=await Promise.all([get(R("analytics/summary")),get(query(R("analytics/matches"),limitToLast(5)))]);
return{summary:ss.val(),recent:Object.values(rs.val()||{}).sort((a,b)=>Number(b.ts||0)-Number(a.ts||0))};
}