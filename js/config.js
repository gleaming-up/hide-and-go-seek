export const MAPS_API_KEY="AIzaSyDHOdz3e9PU45MiddaI_YYD_v4w52oEZvk";
export const FIREBASE_CONFIG={apiKey:"AIzaSyCc0ErFok4_nRxmVKguF4SmSClYTFpOLE4",authDomain:"hide-and-go-seek-518001.firebaseapp.com",databaseURL:"https://hide-and-go-seek-518001-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"hide-and-go-seek-518001",storageBucket:"hide-and-go-seek-518001.firebasestorage.app",messagingSenderId:"190144125237",appId:"1:190144125237:web:9218a57b3a72d216e6947c"};
export const GAME_RULES={DAILY_SV_LIMIT:140,ROOM_IDLE_TTL_MS:1800000,HOST_FAILOVER_MS:25000,MOVE_COOLDOWN_MS:350,CAPTURE_RADIUS_M:28,POV_SYNC_MS:200,AVATAR_SIZE:320,AVATAR_QUALITY:0.8,WANTED_FRAMES:["pirate","jp_police","western","cyber"],RADAR_SKINS:["ecg_fire","sonar","magic","cyber_wave"]};
export const DEFAULT_AVATAR="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%231e293b'/%3E%3Ccircle cx='40' cy='32' r='14' fill='%2338bdf8'/%3E%3Cpath d='M16 70c4-14 44-14 48 0' fill='%2338bdf8'/%3E%3C/svg%3E";
export function todayKey(){return new Date(Date.now()+32400000).toISOString().slice(0,10);}
export function hashPassphrase(raw){
  const s=String(raw||"").trim().replace(/\s+/g,"").toLowerCase();
  let a=0xdeadbeef^s.length,b=0x41c6ce57^s.length;
  for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);
  b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
  return "rm_"+((b>>>0).toString(36)+(a>>>0).toString(36));
}
export function calcDistanceM(a1,o1,a2,o2){
  const r=Math.PI/180,dA=(a2-a1)*r,dO=(o2-o1)*r;
  const x=Math.sin(dA/2)**2+Math.cos(a1*r)*Math.cos(a2*r)*Math.sin(dO/2)**2;
  return 12742000*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));
}
export function calcBearingDeg(a1,o1,a2,o2){
  const r=Math.PI/180,dO=(o2-o1)*r;
  const y=Math.sin(dO)*Math.cos(a2*r),x=Math.cos(a1*r)*Math.sin(a2*r)-Math.sin(a1*r)*Math.cos(a2*r)*Math.cos(dO);
  return (Math.atan2(y,x)*180/Math.PI+360)%360;
}
export function detectDeviceType(){return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)?"mobile":"pc";}
export function installInspectGuard(){
  document.addEventListener("contextmenu",e=>e.preventDefault());
  document.addEventListener("keydown",e=>{
    const k=(e.key||"").toUpperCase();
    if(k==="F12"||((e.ctrlKey||e.metaKey)&&e.shiftKey&&["I","J","C"].includes(k))||((e.ctrlKey||e.metaKey)&&k==="U"))e.preventDefault();
  });
}