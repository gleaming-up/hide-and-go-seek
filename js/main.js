import{installInspectGuard}from"./config.js";
import{resetMatchTelemetry,setSpectating,getLocalMetrics,recordMatchAnalytics}from"./telemetry.js";
import{renderWantedGrid,RadarRenderer}from"./wanted-radar.js";
import*as S from"./sync.js";
import*as V from"./streetview.js";
import{$,hide,esc,showScr,initGateAndLobby,renderLobbyView}from"./lobby-ui.js";
installInspectGuard();
const radar=new RadarRenderer($("radar-canvas"),$("radar-seeker-icon"),$("radar-skin-label"));
let myPose=null,clk=null,fin=false,sentId=null;
const host=()=>ctx.room?.hostUid===S.getMyUid(),fmt=s=>`${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
const ctx={
roomId:null,room:null,svId:null,
stop(){radar.stop();clearInterval(clk);clk=null;setSpectating(false);},
async onRoom(rm){
if(!rm){alert("部屋が解散または30分経過で自動閉鎖されました。");ctx.stop();ctx.roomId=ctx.room=null;return showScr("screen-gate");}
ctx.room=rm;
if(rm.status==="lobby"){radar.stop();ctx.svId=null;fin=false;hide("modal-result",1);showScr("screen-lobby");renderLobbyView(rm,ctx.roomId);}
else if(rm.status==="playing"&&rm.match){showScr("screen-game");await renderGame(rm);}
}
};
initGateAndLobby(ctx);
$("btn-lock-hide").onclick=()=>{
if(!ctx.room||!ctx.roomId||!myPose)return;
if(V.checkBoundaryOob(myPose,ctx.room.settings))return alert("エリア外では確定できません！");
V.setMovementEnabled(false);S.updateMyPlayer(ctx.roomId,{...myPose,locked:true,oob:false});
};
$("btn-toggle-wanted").onclick=()=>hide("modal-wanted",0);
$("btn-close-wanted").onclick=()=>hide("modal-wanted",1);
$("btn-back-lobby").onclick=async()=>{hide("modal-result",1);if(host()&&ctx.roomId)await S.resetRoomToLobby(ctx.roomId);};
async function renderGame(rm){
const m=rm.match,c=rm.settings||{},my=S.getMyUid(),pls=rm.players||{},me=pls[my],isSk=my===m.seekerUid,skP=pls[m.seekerUid];
if(ctx.svId!==m.id){
ctx.svId=m.id;fin=false;resetMatchTelemetry();
try{
await V.ensurePanorama($("sv-container"),{lat:+c.lat,lng:+c.lng},c.areaMode,(p,f)=>{
myPose=p;const oob=V.checkBoundaryOob(p,ctx.room?.settings);
hide("oob-warning",!oob);$("btn-lock-hide").disabled=oob;S.syncMyPoseThrottled(ctx.roomId,{...p,oob},f);
},()=>S.consumeDailySvQuota());
}catch(er){alert(er.message);if(host())await S.resetRoomToLobby(ctx.roomId);return;}
if(!clk)clk=setInterval(tick,500);
}
renderWantedGrid($("wanted-grid"),pls,m.seekerUid,m.wantedFrames);
renderWantedGrid($("blindfold-wanted-grid"),pls,m.seekerUid,m.wantedFrames);
const hd=Object.values(pls).filter(p=>p.uid!==m.seekerUid),rem=hd.filter(p=>!p.caughtAt);
$("hud-remaining-count").textContent=`残り${rem.length}人`;
if(m.phase==="hiding"){
$("hud-phase-badge").textContent=isSk?"👹鬼・暗記中":"🫣隠れ中";
hide("seeker-blindfold-overlay",!isSk);hide("radar-box",1);radar.stop();hide("hider-action-bar",isSk);
V.setSpectatorView(false);setSpectating(false);
if(isSk)V.setMovementEnabled(false);
else{const lk=!!me?.locked;V.setMovementEnabled(!lk);hide("btn-lock-hide",lk);$("hider-status-msg").textContent=lk?"✅隠れ確定！待機中":"円内で隠れ場所を探して確定！";}
V.renderProximityTargets($("proximity-targets-layer"),null,[],false,null);
}else if(m.phase==="seeking"){
hide("seeker-blindfold-overlay",1);hide("radar-box",0);
$("hud-phase-badge").textContent=isSk?"👹探索中!":(me?.caughtAt?"👀確保済・観戦":"🤫潜伏・鬼観戦");
radar.setSkin(m.radarSkin,skP?.avatar);radar.updateTargets(skP,rem,+(c.radius||150));radar.start();
if(isSk){
hide("hider-action-bar",1);V.setSpectatorView(false);V.setMovementEnabled(true);setSpectating(false);
V.renderProximityTargets($("proximity-targets-layer"),myPose||skP,rem,true,u=>S.markPlayerCaught(ctx.roomId,u));
}else{
V.setMovementEnabled(false);V.setSpectatorView(true);setSpectating(true);V.applySpectatorPose(skP);
hide("oob-warning",1);hide("btn-lock-hide",1);hide("hider-action-bar",0);
$("hider-status-msg").textContent=me?.caughtAt?"🎯確保済！鬼視点を観戦中":"👀追加費0円で鬼視点を観戦中！";
V.renderProximityTargets($("proximity-targets-layer"),skP,rem,false,null);
}
if(!rem.length&&host()&&!fin){fin=true;await finish("seeker");}
}else if(m.phase==="finished"){
radar.stop();setSpectating(false);
if(sentId!==m.id){sentId=m.id;S.updateMyPlayer(ctx.roomId,getLocalMetrics()).catch(()=>{});}
const cg=hd.filter(p=>p.caughtAt),skN=esc(pls[m.seekerUid]?.name||"鬼"),wS=m.winner==="seeker";
$("result-title").textContent=wS?"👹 鬼の全員確保勝利！":"🎉 隠れチームの逃げ切り勝利！";
$("result-summary").textContent=wS?`鬼（${skN}）が全員を発見！`:`${hd.length-cg.length}人が逃げ切りました！`;
$("result-stats-detail").innerHTML=`<b>鬼:</b>${skN} ／ <b>確保:</b>${cg.length}/${hd.length}人<br>`+hd.map(p=>`・${esc(p.name)}:${p.caughtAt?"確保済":"🌟生還!"}`).join("<br>");
$("btn-back-lobby").textContent=host()?"ロビーへ戻る（連戦）":"部屋主待機中...";
$("btn-back-lobby").disabled=!host();hide("modal-result",0);
}
}
async function tick(){
const rm=ctx.room,m=rm?.match;if(!rm||rm.status!=="playing"||!m)return;
const now=Date.now();
if(m.phase==="hiding"){
const l=Math.max(0,Math.ceil((m.seekStartAt-now)/1e3));$("hud-timer").textContent=fmt(l);$("blindfold-timer").textContent=String(l);
if(l<=0){const me=rm.players?.[S.getMyUid()];if(me&&S.getMyUid()!==m.seekerUid&&!me.locked&&myPose)S.updateMyPlayer(ctx.roomId,{...myPose,locked:true});if(host())await S.updateMatchState(ctx.roomId,{phase:"seeking"});}
}else if(m.phase==="seeking"){
const l=Math.max(0,Math.ceil((m.endAt-now)/1e3));$("hud-timer").textContent=fmt(l);
if(l<=0&&host()&&!fin){fin=true;await finish("hiders");}
}
}
async function finish(w){
if(!ctx.room||!ctx.roomId)return;
sentId=ctx.room.match.id;await S.updateMyPlayer(ctx.roomId,getLocalMetrics());
await S.updateMatchState(ctx.roomId,{phase:"finished",winner:w,finishedAt:Date.now()});
if(!ctx.room.match.telemetrySaved){await recordMatchAnalytics(S,{...ctx.room,match:{...ctx.room.match,winner:w}},w);await S.updateMatchState(ctx.roomId,{telemetrySaved:true});}
}