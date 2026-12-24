export const POP_THEME={red:'#ff1744',yellow:'#ffe600',cyan:'#00e5ff',lime:'#00e676',magenta:'#d500f9',orange:'#ff9100',ink:'#080a14',panel:'#11172a'};
const ID_RE=/^[a-z0-9_-]{1,24}$/;
const KEYS=['logoBanner','cutinCatch','cutinBoom','iconDecoy','miniDog','miniClown','miniWire','miniBalloon','iconCage'];
export const PRESET_IMAGE_PACKS={default:{},custom1:Object.fromEntries(KEYS.map(k=>[k,'assets/'+k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase())+'.webp']))};
export const ASSET_META={logoBanner:{label:'タイトル看板'},cutinCatch:{label:'CATCH!!カットイン'},cutinBoom:{label:'BOOM!!カットイン'},iconDecoy:{label:'デコイ'},miniDog:{label:'番犬'},miniClown:{label:'ピエロ'},miniWire:{label:'ワイヤー'},miniBalloon:{label:'風船'},iconCage:{label:'檻救出'}};
const N='http://www.w3.org/2000/svg';
const S={
logoBanner:`<svg xmlns='${N}' viewBox='0 0 440 130'><rect width='440' height='130' rx='14' fill='#080a14'/><polygon points='0,16 440,0 440,96 0,120' fill='#ff1744'/><polygon points='12,24 428,10 418,106 8,114' fill='#11172a' stroke='#ffe600' stroke-width='4.5'/><polygon points='22,30 96,26 84,42 18,44' fill='#00e5ff'/><polygon points='348,92 414,88 408,100 340,102' fill='#d500f9'/><text x='220' y='67' text-anchor='middle' font-family='Impact,system-ui,sans-serif' font-weight='900' font-size='40' fill='#ffe600' stroke='#000' stroke-width='3' transform='rotate(-2 220 67)'>RIDE &amp; GO SEEK!</text><text x='220' y='98' text-anchor='middle' font-family='system-ui,sans-serif' font-weight='900' font-size='13.5' fill='#00e5ff' letter-spacing='2.5'>STREET VIEW TACTICAL CHASE</text></svg>`,
cutinCatch:`<svg xmlns='${N}' viewBox='0 0 420 130'><polygon points='0,22 420,0 404,112 12,128' fill='#0b0d17' stroke='#ffe600' stroke-width='6'/><polygon points='18,32 402,14 390,98 26,112' fill='#ff1744'/><text x='212' y='86' text-anchor='middle' font-family='Impact,sans-serif' font-weight='900' font-size='64' fill='#ffe600' stroke='#000' stroke-width='4' transform='rotate(-3 212 86)'>CATCH!!</text></svg>`,
cutinBoom:`<svg xmlns='${N}' viewBox='0 0 420 150'><polygon points='210,4 252,38 318,14 298,58 386,52 324,88 392,126 296,118 312,148 242,124 206,148 172,122 98,146 122,112 26,122 94,84 28,46 118,54 96,12 168,38' fill='#ffe600' stroke='#000' stroke-width='5'/><polygon points='210,22 248,52 328,46 296,86 338,116 262,110 210,134 156,110 82,114 122,82 84,52 164,52' fill='#ff1744'/><text x='210' y='96' text-anchor='middle' font-family='Impact,sans-serif' font-weight='900' font-size='56' fill='#fff' stroke='#000' stroke-width='4'>BOOM!!</text></svg>`,
iconDecoy:`<svg xmlns='${N}' viewBox='0 0 120 120'><circle cx='60' cy='60' r='54' fill='#14192d' stroke='#00e5ff' stroke-width='4'/><circle cx='60' cy='60' r='38' fill='none' stroke='#d500f9' stroke-width='3' stroke-dasharray='8 6'/><polygon points='34,66 56,50 56,82' fill='#00e676' stroke='#000' stroke-width='2'/><rect x='24' y='58' width='12' height='16' rx='3' fill='#ffe600'/><path d='M66 48Q82 60 66 72M76 40Q98 60 76 80' fill='none' stroke='#00e5ff' stroke-width='4' stroke-linecap='round'/><text x='60' y='104' text-anchor='middle' font-family='Impact,sans-serif' font-size='16' fill='#ffe600'>DECOY</text></svg>`,
miniDog:`<svg xmlns='${N}' viewBox='0 0 160 160'><rect x='8' y='8' width='144' height='144' rx='20' fill='#ff1744' stroke='#ffe600' stroke-width='5'/><polygon points='34,58 22,22 60,42' fill='#14192d' stroke='#000' stroke-width='3'/><polygon points='126,58 138,22 100,42' fill='#14192d' stroke='#000' stroke-width='3'/><circle cx='80' cy='78' r='44' fill='#ffe600' stroke='#000' stroke-width='4'/><rect x='40' y='60' width='34' height='18' rx='4' fill='#0b0d17' stroke='#00e5ff' stroke-width='2'/><rect x='86' y='60' width='34' height='18' rx='4' fill='#0b0d17' stroke='#00e5ff' stroke-width='2'/><polygon points='80,86 70,96 90,96' fill='#0b0d17'/><path d='M60 108L70 100L80 108L90 100L100 108' fill='none' stroke='#000' stroke-width='4'/><text x='80' y='142' text-anchor='middle' font-family='Impact,sans-serif' font-size='22' fill='#fff' stroke='#000' stroke-width='2'>STOP!!</text></svg>`,
miniClown:`<svg xmlns='${N}' viewBox='0 0 160 160'><rect x='8' y='8' width='144' height='144' rx='20' fill='#d500f9' stroke='#00e5ff' stroke-width='5'/><polygon points='46,52 24,16 74,40' fill='#ffe600' stroke='#000' stroke-width='3'/><polygon points='114,52 136,16 86,40' fill='#00e5ff' stroke='#000' stroke-width='3'/><circle cx='80' cy='80' r='42' fill='#fff' stroke='#000' stroke-width='4'/><circle cx='64' cy='70' r='7' fill='#0b0d17'/><circle cx='96' cy='70' r='7' fill='#0b0d17'/><circle cx='80' cy='84' r='11' fill='#ff1744'/><path d='M58 98Q80 116 102 98' fill='none' stroke='#ff1744' stroke-width='5' stroke-linecap='round'/><text x='80' y='142' text-anchor='middle' font-family='Impact,sans-serif' font-size='21' fill='#ffe600' stroke='#000' stroke-width='2'>HOLD!!</text></svg>`,
miniWire:`<svg xmlns='${N}' viewBox='0 0 200 110'><rect x='6' y='6' width='188' height='98' rx='14' fill='#14192d' stroke='#ffe600' stroke-width='4'/><path d='M24 26C75 18 125 38 176 26' fill='none' stroke='#ff1744' stroke-width='7' stroke-linecap='round'/><path d='M24 46C75 56 125 36 176 46' fill='none' stroke='#00e5ff' stroke-width='7' stroke-linecap='round'/><path d='M24 66C75 58 125 76 176 66' fill='none' stroke='#ffe600' stroke-width='7' stroke-linecap='round'/><path d='M24 86C75 94 125 78 176 86' fill='none' stroke='#00e676' stroke-width='7' stroke-linecap='round'/></svg>`,
miniBalloon:`<svg xmlns='${N}' viewBox='0 0 140 160'><ellipse cx='70' cy='68' rx='46' ry='54' fill='#ff1744' stroke='#000' stroke-width='4'/><ellipse cx='52' cy='46' rx='10' ry='18' fill='#fff' opacity='.45' transform='rotate(-20 52 46)'/><polygon points='70,122 58,136 82,136' fill='#ffe600' stroke='#000' stroke-width='3'/><path d='M70 136Q62 148 74 156' fill='none' stroke='#00e5ff' stroke-width='3'/></svg>`,
iconCage:`<svg xmlns='${N}' viewBox='0 0 140 140'><rect x='12' y='16' width='116' height='108' rx='12' fill='#14192d' stroke='#00e5ff' stroke-width='5'/><line x1='40' y1='16' x2='40' y2='124' stroke='#ffe600' stroke-width='5'/><line x1='70' y1='16' x2='70' y2='124' stroke='#ffe600' stroke-width='5'/><line x1='100' y1='16' x2='100' y2='124' stroke='#ffe600' stroke-width='5'/><text x='70' y='80' text-anchor='middle' font-family='Impact,sans-serif' font-size='26' fill='#ff1744' stroke='#fff' stroke-width='1.5'>RESCUE!</text></svg>`
};
let activePack='default';
export function selectAssetPack(id){const s=String(id||'default').trim();activePack=(ID_RE.test(s)&&PRESET_IMAGE_PACKS[s])?s:'default';bindAllAssets();}
export function getInlineSvgDataUri(k){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(S[k]||S.logoBanner);}
export function getAssetSrc(k){const p=(PRESET_IMAGE_PACKS[activePack]||{})[k]||'';return(p&&p.startsWith('assets/')&&!p.includes('..'))?p:getInlineSvgDataUri(k);}
export function applyAssetToImg(el,k){if(!el||!k)return;const fb=getInlineSvgDataUri(k),tg=getAssetSrc(k);el.onerror=()=>{if(el.src!==fb)el.src=fb;};el.src=tg;if(ASSET_META[k]&&!el.alt)el.alt=ASSET_META[k].label;}
export const UI_ICONS={
gear:"<circle cx='12' cy='12' r='3.2'/><path d='M12 2v2.4M12 19.6V22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2 12h2.4M19.6 12H22M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7'/><circle cx='12' cy='12' r='7.2'/>",
soundOn:"<polygon points='11 5 6 9 2 9 2 15 6 15 11 19 11 5'/><path d='M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14'/>",
soundOff:"<polygon points='11 5 6 9 2 9 2 15 6 15 11 19 11 5'/><path d='m22 9-6 6M16 9l6 6'/>",
vibrate:"<rect x='7' y='4' width='10' height='16' rx='2'/><path d='M3 8v8M21 8v8'/>",
bolt:"<polygon points='13 2 4 14 11 14 10 22 20 10 13 10 13 2'/>",
warn:"<path d='M12 3 2 20h20L12 3z'/><path d='M12 9v4M12 17h.01'/>",
crown:"<polygon points='2 18 4 7 9 12 12 5 15 12 20 7 22 18 2 18'/><path d='M3 21h18'/>",
pin:"<path d='M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0z'/><circle cx='12' cy='10' r='3'/>",
search:"<circle cx='11' cy='11' r='7'/><path d='m21 21-4.4-4.4'/>",
copy:"<rect x='9' y='9' width='12' height='12' rx='2'/><path d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'/>",
door:"<path d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9'/>",
hide:"<path d='M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z'/><circle cx='12' cy='12' r='3'/><path d='M3 21 21 3'/>",
chase:"<circle cx='14' cy='4.5' r='2'/><path d='m7 21 3-6 3 2v4M10 15l2.5-5.5L16 11l3-2M7 11l3.5-2.5'/>",
baton:"<path d='m17 3 4 4-14 14-4-4L17 3zM13 7l4 4'/>",
oni:"<path d='M5 9 3 3l5 3a9 9 0 0 1 8 0l5-3-2 6a7.5 7.5 0 1 1-14 0z'/><path d='m9 12 1.5 1M15 12l-1.5 1M9 17h6'/>",
runner:"<circle cx='14' cy='4' r='2'/><path d='m6 20 4-6 3 2 2 4M10 14l2-5 4 2 3-1M6 10l4-2'/>",
eye:"<path d='M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z'/><circle cx='12' cy='12' r='3'/>",
clock:"<circle cx='12' cy='12' r='9'/><polyline points='12 7 12 12 15.5 14'/>",
radar:"<circle cx='12' cy='12' r='9'/><circle cx='12' cy='12' r='4'/><path d='m12 12 6.4-6.4'/>",
map:"<polygon points='3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6'/><path d='M9 3v15M15 6v15'/>",
vote:"<path d='M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7'/>",
stop:"<rect x='4' y='4' width='16' height='16' rx='3'/><path d='m9 9 6 6M15 9l-6 6'/>",
beacon:"<polygon points='12 2 19 9 12 22 5 9 12 2'/><circle cx='12' cy='9' r='2.5'/>",
cage:"<rect x='3' y='4' width='18' height='16' rx='2'/><path d='M9 4v16M15 4v16'/>",
boom:"<polygon points='12 2 15 7.5 21 6.5 17 11.5 21 16.5 15 16 12 22 9 16 3 16.5 7 11.5 3 6.5 9 7.5 12 2'/>",
check:"<polyline points='20 6 9 17 4 12'/>",
play:"<polygon points='6 4 20 12 6 20 6 4'/>",
camera:"<rect x='2' y='6' width='20' height='14' rx='2'/><circle cx='12' cy='13' r='4'/><path d='m8 6 1.5-2.5h5L16 6'/>",
road:"<path d='M4 21 8 3M20 21 16 3M12 5v3M12 11v3M12 17v3'/>",
decoy:"<polygon points='11 5 6 9 3 9 3 15 6 15 11 19 11 5'/><path d='M15 9.5a4 4 0 0 1 0 5M18 7a8 8 0 0 1 0 10'/>",
trophy:"<path d='M6 9H3V5h3M18 9h3V5h-3M6 4h12v5a6 6 0 0 1-12 0V4zM12 15v5M8 20h8'/>",
chart:"<path d='M18 20V10M12 20V4M6 20v-6'/>",
close:"<path d='M18 6 6 18M6 6l12 12'/>",
lock:"<rect x='4' y='11' width='16' height='10' rx='2'/><path d='M8 11V7a4 4 0 0 1 8 0v4'/>",
user:"<circle cx='12' cy='8' r='4'/><path d='M4 20a8 8 0 0 1 16 0'/>",
dice:"<rect x='3' y='3' width='18' height='18' rx='3'/><circle cx='8.5' cy='8.5' r='1.2'/><circle cx='15.5' cy='8.5' r='1.2'/><circle cx='12' cy='12' r='1.2'/><circle cx='8.5' cy='15.5' r='1.2'/><circle cx='15.5' cy='15.5' r='1.2'/>"
};
const SZ_RE=/^(sm|lg|xl)$/;
export function getIconSvg(name){const k=Object.prototype.hasOwnProperty.call(UI_ICONS,name)?name:'bolt';
return `<svg xmlns='${N}' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>${UI_ICONS[k]}</svg>`;
}
export function iconHtml(name,sizeCls=''){const c=SZ_RE.test(sizeCls)?' '+sizeCls:'';
return `<span class='rgs-ico${c}'>${getIconSvg(name)}</span>`;
}
export function setSlotIcon(el,name,sizeCls=''){if(!el)return;
const c=SZ_RE.test(sizeCls)?' '+sizeCls:'';
el.className='rgs-ico'+c;
el.innerHTML=getIconSvg(name);
}
export function bindAllIcons(r=document){if(!r||!r.querySelectorAll)return;
r.querySelectorAll('[data-rgs-icon]').forEach(el=>{setSlotIcon(el,el.getAttribute('data-rgs-icon'),el.getAttribute('data-rgs-icon-size')||'');});
}
export function bindAllAssets(r=document){if(!r||!r.querySelectorAll)return;
r.querySelectorAll('[data-rgs-asset]').forEach(el=>{const k=el.getAttribute('data-rgs-asset');if(el.tagName==='IMG')applyAssetToImg(el,k);});
bindAllIcons(r);
}
const OPT_KEY='rgs_user_options_v1';
export const OPTION_SCHEMA=[
{key:'soundEnabled',type:'boolean',default:false,icon:'soundOn',offIcon:'soundOff',label:'サウンド（効果音・心音）',desc:'効果音と鬼接近時の心音を再生します（初期OFF）'},
{key:'masterVolume',type:'range',default:70,min:0,max:100,step:5,unit:'%',icon:'soundOn',label:'マスター音量',desc:'サウンドON時の全体の音量を調整します'},
{key:'vibrationEnabled',type:'boolean',default:true,icon:'vibrate',label:'バイブレーション',desc:'確保・爆発スタン・ビーコン解除時のみ短く振動します'},
{key:'lowFxMode',type:'boolean',default:false,icon:'bolt',label:'軽量描画モード（省電力）',desc:'常時アニメーションを抑えスマホの発熱を防ぎます'}
];
const optDefs=Object.fromEntries(OPTION_SCHEMA.map(d=>[d.key,d]));
const userOpts=Object.fromEntries(OPTION_SCHEMA.map(d=>[d.key,d.default]));
const optSubs=new Set();
function kIn(o,k){return Boolean(o)&&Object.prototype.hasOwnProperty.call(o,k);}
function sanitizeOpt(k,v){const d=optDefs[k];
if(!d)return undefined;
if(d.type==='boolean')return Boolean(v);
if(d.type==='range'){const n=Number(v);return Number.isFinite(n)?Math.max(d.min,Math.min(d.max,Math.round(n/d.step)*d.step)):d.default;}
return d.default;
}
try{const raw=typeof localStorage!=='undefined'?localStorage.getItem(OPT_KEY):null;
if(raw){const p=JSON.parse(raw);if(p&&typeof p==='object'){OPTION_SCHEMA.forEach(d=>{if(kIn(p,d.key))userOpts[d.key]=sanitizeOpt(d.key,p[d.key]);});}}
}catch(_){}
export function applyBodyOptionClasses(){if(typeof document!=='undefined'&&document.body)document.body.classList.toggle('rgs-low-fx',Boolean(userOpts.lowFxMode));}
if(typeof document!=='undefined'){if(document.body)applyBodyOptionClasses();else document.addEventListener('DOMContentLoaded',applyBodyOptionClasses,{once:true});}
export function getUserOptions(){return {...userOpts};}
export function getOption(k){return kIn(userOpts,k)?userOpts[k]:undefined;}
export function onOptionChange(fn){if(typeof fn!=='function')return()=>{};optSubs.add(fn);return()=>optSubs.delete(fn);}
let ac=null,visBound=false;
function bindAudioVis(){if(visBound||typeof document==='undefined')return;
visBound=true;
document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden){if(ac.state==='running')ac.suspend().catch(()=>{});}else if(userOpts.soundEnabled&&ac.state==='suspended'){ac.resume().catch(()=>{});}});
}
function volScale(){return(!userOpts.soundEnabled||userOpts.masterVolume<=0)?0:Math.max(0,Math.min(1,userOpts.masterVolume/100));}
function ensureAc(){const C=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext);
if(!C)return null;
if(!ac){ac=new C();bindAudioVis();}
if(ac.state==='suspended'&&(typeof document==='undefined'||!document.hidden))ac.resume().catch(()=>{});
return ac;
}
export function unlockAudioFromGesture(playTest=false){if(!userOpts.soundEnabled)return;
try{const c=ensureAc();if(!c)return;if(playTest)playPopSfx('clear');}catch(_){}
}
export function triggerHaptic(kind='tap'){if(!userOpts.vibrationEnabled)return;
try{if(typeof navigator==='undefined'||typeof navigator.vibrate!=='function')return;
const pat=kind==='catch'?[45,30,65]:kind==='boom'?[70,35,70]:(kind==='beacon'||kind==='clear')?[25,25,45]:kind==='rescue'?[30,25,30]:14;
navigator.vibrate(pat);
}catch(_){}
}
export function setOption(k,val,{fromUserGesture=false}={}){if(!kIn(optDefs,k))return getUserOptions();
const nv=sanitizeOpt(k,val);
userOpts[k]=nv;
try{if(typeof localStorage!=='undefined')localStorage.setItem(OPT_KEY,JSON.stringify(userOpts));}catch(_){}
applyBodyOptionClasses();
if(k==='soundEnabled'){if(nv&&fromUserGesture)unlockAudioFromGesture(true);else if(!nv&&ac&&ac.state==='running')ac.suspend().catch(()=>{});}
if(k==='masterVolume'&&nv>0&&userOpts.soundEnabled&&fromUserGesture)unlockAudioFromGesture(false);
if(k==='vibrationEnabled'&&nv&&fromUserGesture)triggerHaptic('tap');
const snap=getUserOptions();
optSubs.forEach(fn=>{try{fn(snap,k,nv);}catch(_){}});
return snap;
}
export function playPopSfx(kind='tap'){const vs=volScale();
if(vs<=0)return;
try{const c=ensureAc();if(!c)return;
const t=c.currentTime,o=c.createOscillator(),g=c.createGain();
o.connect(g);g.connect(c.destination);
if(kind==='sonar'){o.type='sine';o.frequency.setValueAtTime(660,t);o.frequency.exponentialRampToValueAtTime(880,t+.14);g.gain.setValueAtTime(.11*vs,t);g.gain.exponentialRampToValueAtTime(.0008,t+.22);o.start(t);o.stop(t+.23);
}else if(kind==='catch'||kind==='boom'){o.type='sawtooth';o.frequency.setValueAtTime(kind==='boom'?180:520,t);o.frequency.exponentialRampToValueAtTime(kind==='boom'?55:980,t+.25);g.gain.setValueAtTime(.18*vs,t);g.gain.exponentialRampToValueAtTime(.0008,t+.28);o.start(t);o.stop(t+.29);
}else if(kind==='clear'||kind==='rescue'){o.type='triangle';o.frequency.setValueAtTime(523,t);o.frequency.setValueAtTime(659,t+.07);o.frequency.exponentialRampToValueAtTime(880,t+.18);g.gain.setValueAtTime(.13*vs,t);g.gain.exponentialRampToValueAtTime(.0008,t+.22);o.start(t);o.stop(t+.23);
}else if(kind==='alert'){o.type='square';o.frequency.setValueAtTime(340,t);o.frequency.setValueAtTime(260,t+.09);g.gain.setValueAtTime(.1*vs,t);g.gain.exponentialRampToValueAtTime(.0008,t+.18);o.start(t);o.stop(t+.19);
}else{o.type='triangle';o.frequency.setValueAtTime(440,t);o.frequency.exponentialRampToValueAtTime(620,t+.08);g.gain.setValueAtTime(.09*vs,t);g.gain.exponentialRampToValueAtTime(.0008,t+.09);o.start(t);o.stop(t+.1);}
}catch(_){}
}
export function playHeartbeatPulse(intensity=.5){const vs=volScale();
if(vs<=0)return;
try{const c=ensureAc();if(!c)return;
const lv=Math.max(.15,Math.min(1,Number(intensity)||.5))*vs,t=c.currentTime;
[[0,92,44,.26],[.12,78,38,.2]].forEach(([dt,f1,f2,amp])=>{const o=c.createOscillator(),g=c.createGain();
o.type='sine';o.frequency.setValueAtTime(f1,t+dt);o.frequency.exponentialRampToValueAtTime(f2,t+dt+.11);
g.gain.setValueAtTime(Math.max(.002,amp*lv),t+dt);g.gain.exponentialRampToValueAtTime(.0008,t+dt+.12);
o.connect(g);g.connect(c.destination);o.start(t+dt);o.stop(t+dt+.13);});
}catch(_){}
}
let cfmRes=null;
export function askCustomConfirm({title='確認',message='',okLabel='実行する',cancelLabel='キャンセル',danger=false}={}){if(typeof document==='undefined')return Promise.resolve(false);
let m=document.getElementById('confirmModal');
if(!m){m=document.createElement('section');m.id='confirmModal';m.className='sm rgs-confirm-modal';m.hidden=true;
m.innerHTML=`<div class='pc rgs-confirm-card' data-no-svtap='1'><div class='lobby-header'><span class='badge-yellow' id='confirmTitle'></span></div><p class='rgs-confirm-msg' id='confirmMsg'></p><div class='rgs-confirm-actions'><button type='button' class='pb btn-dark' id='confirmCancelBtn'></button><button type='button' class='pb btn-red' id='confirmOkBtn'></button></div></div>`;
document.body.appendChild(m);}
const tEl=document.getElementById('confirmTitle'),mEl=document.getElementById('confirmMsg'),okB=document.getElementById('confirmOkBtn'),ngB=document.getElementById('confirmCancelBtn');
if(cfmRes){const prev=cfmRes;cfmRes=null;prev(false);}
if(tEl){tEl.innerHTML=iconHtml('warn','sm')+'<span></span>';tEl.lastChild.textContent=String(title||'確認');}
if(mEl)mEl.textContent=String(message||'');
if(ngB){ngB.innerHTML=iconHtml('close','sm')+'<span></span>';ngB.lastChild.textContent=String(cancelLabel||'キャンセル');}
if(okB){okB.className='pb '+(danger?'btn-red':'btn-yellow');okB.innerHTML=iconHtml('check','sm')+'<span></span>';okB.lastChild.textContent=String(okLabel||'OK');}
m.hidden=false;
return new Promise(res=>{cfmRes=res;
const done=v=>{if(cfmRes!==res)return;cfmRes=null;m.hidden=true;playPopSfx('tap');res(v);};
if(okB)okB.onclick=()=>done(true);
if(ngB)ngB.onclick=()=>done(false);
});
}