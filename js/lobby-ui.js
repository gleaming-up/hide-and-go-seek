import{GAME_RULES as G,DEFAULT_AVATAR as AV}from"./config.js";
import{renderTelemetrySummaryHtml}from"./telemetry.js";
import{compressAvatarFile,pickRandomWantedFrames}from"./wanted-radar.js";
import*as S from"./sync.js";
import*as V from"./streetview.js";
export const $=id=>document.getElementById(id),hide=(id,on)=>$(id).classList.toggle("hidden",!!on);
export const showScr=id=>["screen-gate","screen-lobby","screen-game"].forEach(k=>hide(k,k!==id));
export const esc=s=>String(s||"").replace(/[<>&"']/g,"");
export function initGateAndLobby(ctx){
$("my-avatar-preview").src=AV;
const err=m=>{$("gate-error").textContent=m||"";hide("gate-error",!m);},host=()=>ctx.room?.hostUid===S.getMyUid();
S.initAuthAndQuota((u,l)=>{$("gate-quota-badge").textContent=`本日無料枠:${Math.max(0,l-u)}/${l}`;}).catch(()=>{$("gate-quota-badge").textContent="待機中";});
const n0=localStorage.getItem("hgs_name");if(n0)$("gate-nickname").value=n0;
$("btn-enter-gate").onclick=async()=>{
err("");const nm=$("gate-nickname").value.trim(),wd=$("gate-passphrase").value.trim();
try{$("btn-enter-gate").disabled=1;localStorage.setItem("hgs_name",nm);const r=await S.enterRoom(nm,wd);
ctx.roomId=r.roomId;ctx.svId=null;$("lobby-room-word").textContent=r.wordLabel;showScr("screen-lobby");S.subscribeRoom(r.roomId,ctx.onRoom);
}catch(e){err(e.message||"入室失敗");}finally{$("btn-enter-gate").disabled=0;}
};
$("btn-leave-room").onclick=async()=>{ctx.stop();const id=ctx.roomId;ctx.roomId=ctx.room=ctx.svId=null;await S.leaveRoom(id);showScr("screen-gate");};
$("btn-pick-avatar").onclick=()=>$("input-avatar-file").click();
$("input-avatar-file").onchange=async e=>{
const f=e.target.files?.[0];if(!f||!ctx.roomId)return;
try{const u=await compressAvatarFile(f);$("my-avatar-preview").src=u;await S.updateMyPlayer(ctx.roomId,{avatar:u});}catch(x){alert("画像失敗");}
};
$("btn-ready-toggle").onclick=()=>{const m=ctx.room?.players?.[S.getMyUid()];if(m&&ctx.roomId)S.updateMyPlayer(ctx.roomId,{ready:!m.ready});};
const sc=p=>host()&&S.updateRoomSettings(ctx.roomId,p);
$("select-preset-spot").onchange=e=>{const[a,o]=e.target.value.split(",").map(Number);sc({lat:a,lng:o});};
$("btn-use-gps").onclick=()=>host()&&navigator.geolocation?.getCurrentPosition(p=>sc({lat:+p.coords.latitude.toFixed(6),lng:+p.coords.longitude.toFixed(6)}),()=>alert("現在地不可"));
$("input-radius").oninput=e=>{$("label-radius").textContent=`${e.target.value}m`;};
$("input-radius").onchange=e=>sc({radius:+e.target.value});
$("select-area-mode").onchange=e=>sc({areaMode:e.target.value});
$("select-seeker-mode").onchange=e=>sc({seekerMode:e.target.value});
$("input-hide-sec").onchange=e=>sc({hideSec:+e.target.value});
$("input-seek-sec").onchange=e=>sc({seekSec:+e.target.value});
$("btn-start-match").onclick=async()=>{
if(!host()||!ctx.room)return;
const pls=Object.values(ctx.room.players||{});if(pls.length<2)return alert("2〜5人で合流してください！");
const c=ctx.room.settings||{},sk=c.seekerMode==="host"?S.getMyUid():pls[Math.floor(Math.random()*pls.length)].uid;
const skin=G.RADAR_SKINS[Math.floor(Math.random()*G.RADAR_SKINS.length)],fm=pickRandomWantedFrames(ctx.room.players);
const now=Date.now(),hM=+(c.hideSec||60)*1e3,sM=+(c.seekSec||300)*1e3;
await S.startRoomMatch(ctx.roomId,{id:"m_"+now,phase:"hiding",seekerUid:sk,radarSkin:skin,wantedFrames:fm,startAt:now,seekStartAt:now+hM,endAt:now+hM+sM,winner:null,telemetrySaved:false},fm,+(ctx.room.matchCount||0)+1);
};
$("btn-open-stats").onclick=async()=>{
hide("modal-telemetry",0);$("telemetry-content").textContent="読込中...";
try{const d=await S.fetchTelemetryStats();$("telemetry-content").innerHTML=renderTelemetrySummaryHtml(d.summary,d.recent);}catch(e){$("telemetry-content").textContent="取得失敗";}
};
$("btn-close-telemetry").onclick=()=>hide("modal-telemetry",1);
}
export function renderLobbyView(rm,roomId){
const my=S.getMyUid(),host=rm.hostUid===my,pls=Object.values(rm.players||{}).sort((a,b)=>(a.joinedAt||0)-(b.joinedAt||0)),me=rm.players?.[my];
if(me){$("my-avatar-preview").src=me.avatar||AV;$("btn-ready-toggle").classList.toggle("is-ready",!!me.ready);$("btn-ready-toggle").textContent=me.ready?"✅準備OK!":"準備OK";}
$("lobby-players-list").innerHTML=pls.map(p=>`<li class="player-item"><div class="player-left"><img class="player-thumb" src="${p.avatar||AV}" alt=""><span>${p.uid===rm.hostUid?"👑":""}${esc(p.name)}${p.uid===my?"(自分)":""}</span></div><span>${p.away?'<span class="away-pill">離席</span>':(p.ready?"✅OK":"待機")}</span></li>`).join("");
const c=rm.settings||{};
$("role-setting-badge").textContent=host?"あなたが部屋主":"部屋主設定中";
hide("host-settings-panel",!host);hide("guest-rules-summary",host);
$("label-radius").textContent=`${c.radius||150}m`;$("input-radius").value=c.radius||150;
$("select-area-mode").value=c.areaMode||"outdoor";$("select-seeker-mode").value=c.seekerMode||"random";
$("input-hide-sec").value=c.hideSec||60;$("input-seek-sec").value=c.seekSec||300;
if(!host)$("guest-rules-summary").innerHTML=`<b>範囲:</b>半径${c.radius||150}m(${c.areaMode==="all"?"全部":"屋外"}) ／ <b>鬼:</b>${c.seekerMode==="host"?"部屋主":"抽選"}<br><b>時間:</b>隠れ${c.hideSec||60}秒・探索${Math.round((c.seekSec||300)/60)}分 ※待機中`;
V.initLobbyMap("lobby-leaflet-map",c,host,(a,o)=>rm.hostUid===S.getMyUid()&&S.updateRoomSettings(roomId,{lat:+a.toFixed(6),lng:+o.toFixed(6)}));
}