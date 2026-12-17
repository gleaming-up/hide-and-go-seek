import{todayKey,detectDeviceType}from"./config.js";
const c={sv:0,oob:0,alt:0,rec:0,spAt:0,spSec:0,lastAlt:0};
export function resetMatchTelemetry(){c.sv=c.oob=c.alt=c.rec=c.spAt=c.spSec=c.lastAlt=0;}
export function trackSvLoad(){c.sv++;}
export function trackOobEvent(){c.oob++;}
export function trackAltFloorHit(){const n=Date.now();if(n-c.lastAlt>5000){c.alt++;c.lastAlt=n;}}
export function trackReconnect(){c.rec++;}
export function setSpectating(on){if(on&&!c.spAt)c.spAt=Date.now();else if(!on&&c.spAt){c.spSec+=Math.round((Date.now()-c.spAt)/1e3);c.spAt=0;}}
export function getLocalMetrics(){setSpectating(false);return{svLoads:c.sv,oobEvents:c.oob,altFloorHits:c.alt,reconnects:c.rec,spectateSec:c.spSec,device:detectDeviceType()};}
export function roundAreaGrid(a,o){return`${(Math.round(Number(a||0)*100)/100).toFixed(2)}_${(Math.round(Number(o||0)*100)/100).toFixed(2)}`;}
export async function recordMatchAnalytics(api,room,win){
if(!api||!room||!room.match)return null;
const m=room.match,g=room.settings||{},pls=Object.values(room.players||{});
const hd=pls.filter(p=>p.uid!==m.seekerUid),cg=hd.filter(p=>p.caughtAt);
const sc=cg.map(p=>Math.max(1,Math.round((p.caughtAt-(m.seekStartAt||m.startAt))/1e3))).sort((a,b)=>a-b);
const log={dt:todayKey(),ts:Date.now(),areaGrid:roundAreaGrid(g.lat,g.lng),areaMode:g.areaMode||"outdoor",radiusM:Number(g.radius||150),hideSec:Number(g.hideSec||60),seekSec:Number(g.seekSec||300),players:pls.length,mobileCnt:pls.filter(p=>p.device==="mobile").length,pcCnt:pls.filter(p=>p.device==="pc").length,winner:win||"hiders",caughtCnt:cg.length,hiderCnt:hd.length,firstCatchSec:sc[0]||null,avgCatchSec:sc.length?Math.round(sc.reduce((a,b)=>a+b,0)/sc.length):null,radarSkin:m.radarSkin||"ecg_fire",streak:Number(room.matchCount||1),svLoads:pls.reduce((s,p)=>s+Number(p.svLoads||0),0)||Math.max(1,c.sv),oobCnt:pls.reduce((s,p)=>s+Number(p.oobEvents||0),0),altCnt:pls.reduce((s,p)=>s+Number(p.altFloorHits||0),0),reconnectCnt:pls.reduce((s,p)=>s+Number(p.reconnects||0),0)};
try{await api.saveMatchTelemetry(m.id||("m_"+Date.now()),log);}catch(e){}
return log;
}
export function renderTelemetrySummaryHtml(s,rec=[]){
if(!s||!s.totalMatches)return"まだ蓄積データがありません。1試合遊ぶと勝率・人気街エリア・SV起動実測値が自動集計されます！";
const t=Number(s.totalMatches||0),wr=t?Math.round(Number(s.seekerWins||0)/t*100):0,sv=t?(Number(s.totalSvLoads||0)/t).toFixed(1):"0.0";
const ar=s.areaCounts?Object.entries(s.areaCounts).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>`${k.replace("_",",")}(${v}回)`).join(" / "):"-";
const rw=rec.slice(0,5).map(x=>`・[${x.dt}] ${x.players}人 ${x.radiusM}m(${x.areaMode==="all"?"全部":"屋外"})→${x.winner==="seeker"?"鬼勝":"隠勝"}(${x.caughtCnt}/${x.hiderCnt}・SV:${x.svLoads})`).join("<br>");
return`<b>累計試合:</b> ${t}回 ／ <b>鬼勝率:</b> ${wr}%<br><b>平均SV起動(原価実測):</b> ${sv}回/試合<br><b>累計参加:</b> ${s.totalPlayers||0}人(スマホ:${s.mobilePlayers||0}/PC:${s.pcPlayers||0})<br><b>人気エリア:</b> ${ar}<hr style="opacity:.2;margin:6px 0"><b>直近ログ:</b><br>${rw||"なし"}`;
}