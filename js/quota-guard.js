import * as CFG from './config.js';
let mapsLoadPromise=null,sessionQuotaApproved=false;
export function extractMapsApiKey(){
  const cands=[CFG.MAPS_API_KEY,CFG.GOOGLE_MAPS_API_KEY,CFG.STREET_VIEW_API_KEY,CFG.API_KEY,CFG.CONFIG&&CFG.CONFIG.mapsApiKey,CFG.CONFIG&&CFG.CONFIG.MAPS_API_KEY,CFG.default&&CFG.default.mapsApiKey,CFG.default&&CFG.default.MAPS_API_KEY];
  const fbKey=(CFG.FIREBASE_CONFIG&&CFG.FIREBASE_CONFIG.apiKey)||(CFG.CONFIG&&CFG.CONFIG.firebase&&CFG.CONFIG.firebase.apiKey)||'';
  for(const c of cands){if(typeof c==='string'&&c.trim().startsWith('AIza')&&c.trim()!==fbKey)return c.trim();}
  for(const k of Object.keys(CFG)){const v=CFG[k];if(typeof v==='string'&&v.trim().startsWith('AIza')&&v.trim()!==fbKey)return v.trim();}
  return(typeof fbKey==='string'&&fbKey.startsWith('AIza'))?fbKey:'';
}
export function extractFirebaseConfig(){
  if(CFG.FIREBASE_CONFIG&&CFG.FIREBASE_CONFIG.databaseURL)return CFG.FIREBASE_CONFIG;
  if(CFG.firebaseConfig&&CFG.firebaseConfig.databaseURL)return CFG.firebaseConfig;
  if(CFG.CONFIG&&CFG.CONFIG.firebase)return CFG.CONFIG.firebase;
  if(CFG.default&&CFG.default.firebaseConfig)return CFG.default.firebaseConfig;
  for(const k of Object.keys(CFG)){const v=CFG[k];if(v&&typeof v==='object'&&v.databaseURL&&v.apiKey)return v;}
  return null;
}
function getJstDateKeys(){
  const j=new Date(Date.now()+9*3600000),y=j.getUTCFullYear(),m=String(j.getUTCMonth()+1).padStart(2,'0'),d=String(j.getUTCDate()).padStart(2,'0');
  return{ymd:`${y}${m}${d}`,ym:`${y}${m}`};
}
async function bumpCounter(rtdbMod,db,path,limit){
  const{ref,runTransaction}=rtdbMod;
  const res=await runTransaction(ref(db,path),cur=>{const n=(typeof cur==='number'?cur:0)+1;return n>limit?undefined:n;});
  return Boolean(res&&res.committed);
}
export async function acquireSvQuotaAndLoadMaps({rtdbMod,db,uid}){
  if(sessionQuotaApproved&&window.google&&window.google.maps)return{ok:true,reused:true};
  if(!sessionQuotaApproved){
    if(!rtdbMod||!db||!uid)return{ok:false,reason:'認証またはデータベース接続を確認できませんでした。'};
    const{ymd,ym}=getJstDateKeys();
    if(!await bumpCounter(rtdbMod,db,`quota/users/${ymd}/${uid}`,8))return{ok:false,reason:'本日の端末別プレイ上限（1日8回・同タブ連戦は消費0）に達しました。'};
    if(!await bumpCounter(rtdbMod,db,`quota/daily/${ymd}`,140))return{ok:false,reason:'本日の全体無料プレイ枠（140回）の上限に達しました。'};
    if(!await bumpCounter(rtdbMod,db,`quota/monthly/${ym}`,4500))return{ok:false,reason:'今月の無料プレイ保護上限（4,500回）に達しました。'};
    sessionQuotaApproved=true;
  }
  await ensureGoogleMapsLoaded();
  return{ok:true,reused:false};
}
export function ensureGoogleMapsLoaded(){
  if(window.google&&window.google.maps&&window.google.maps.StreetViewPanorama)return Promise.resolve(window.google.maps);
  if(mapsLoadPromise)return mapsLoadPromise;
  const key=extractMapsApiKey();
  if(!key)return Promise.reject(new Error('Maps APIキーが見つかりません。'));
  mapsLoadPromise=new Promise((resolve,reject)=>{
    const cb='__rgsMapsReady_'+Math.random().toString(36).slice(2,8);
    window[cb]=()=>{delete window[cb];resolve(window.google.maps);};
    const sc=document.createElement('script');
    sc.src=`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&callback=${cb}`;
    sc.async=true;sc.defer=true;
    sc.onerror=()=>{mapsLoadPromise=null;reject(new Error('Google Maps JS APIの読み込みに失敗しました。'));};
    document.head.appendChild(sc);
  });
  return mapsLoadPromise;
}
export function isQuotaApprovedInTab(){return sessionQuotaApproved;}