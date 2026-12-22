import * as CFG from './config.js';
import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getDatabase, ref, runTransaction, get } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
export const QUOTA_CAPS = { userDaily: 8, globalDaily: 140, globalMonthly: 4500 };
const AI_KEY_RE = /AIza[0-9A-Za-z_-]{31,45}/g;
export function extractFirebaseConfig() {
const list = [CFG.FIREBASE_CONFIG, CFG.firebaseConfig, CFG.CONFIG?.firebase, CFG.default?.FIREBASE_CONFIG, CFG.default?.firebaseConfig, ...Object.values(CFG)];
for (const c of list) {
if (c && typeof c === 'object' && (c.databaseURL || c.projectId)) return c;
}
throw new Error('Firebase設定が config.js から見つかりません。');
}
export function extractMapsApiKey() {
const fb = extractFirebaseConfig();
const fbKey = String(fb?.apiKey || '').trim();
const direct = [CFG.MAPS_API_KEY, CFG.GOOGLE_MAPS_API_KEY, CFG.STREETVIEW_API_KEY, CFG.SV_API_KEY, CFG.MAPS_KEY, CFG.CONFIG?.MAPS_API_KEY, CFG.CONFIG?.mapsApiKey, CFG.default?.MAPS_API_KEY];
for (const k of direct) {
if (typeof k === 'string' && k.trim().startsWith('AIza') && k.trim() !== fbKey) return k.trim();
}
const found = new Set();
const scan = (o, d = 0) => {
if (!o || d > 3) return;
if (typeof o === 'string') (o.match(AI_KEY_RE) || []).forEach(x => found.add(x));
else if (typeof o === 'object') Object.values(o).forEach(v => scan(v, d + 1));
};
scan(CFG);
for (const k of found) if (k !== fbKey) return k;
for (const k of direct) if (typeof k === 'string' && k.trim().startsWith('AIza')) return k.trim();
throw new Error('Maps専用APIキーが config.js から抽出できません。');
}
let fbBundle = null;
export function getFirebaseServices() {
if (fbBundle) return fbBundle;
const app = getApps().length ? getApp() : initializeApp(extractFirebaseConfig());
fbBundle = { app, auth: getAuth(app), db: getDatabase(app) };
return fbBundle;
}
export async function ensureAnonAuth() {
const { auth } = getFirebaseServices();
if (auth.currentUser) return auth.currentUser;
return new Promise((resolve, reject) => {
const unsub = onAuthStateChanged(auth, async (u) => {
unsub();
if (u) resolve(u);
else signInAnonymously(auth).then(c => resolve(c.user)).catch(reject);
}, reject);
});
}
export function getJstDateKeys() {
const d = new Date(Date.now() + 9 * 3600 * 1000);
const y = d.getUTCFullYear();
const m = String(d.getUTCMonth() + 1).padStart(2, '0');
const day = String(d.getUTCDate()).padStart(2, '0');
return { ymd: `${y}${m}${day}`, ym: `${y}${m}` };
}
async function incCap(dbRef, cap) {
const res = await runTransaction(dbRef, (cur) => {
const n = typeof cur === 'number' ? cur : 0;
return n >= cap ? undefined : n + 1;
}, { applyLocally: false });
return Boolean(res.committed && res.snapshot.val() <= cap);
}
export async function readQuotaSnapshot() {
try {
const user = await ensureAnonAuth();
const { db } = getFirebaseServices();
const { ymd, ym } = getJstDateKeys();
const [u, d, m] = await Promise.all([
get(ref(db, `quota/users/${ymd}/${user.uid}`)),
get(ref(db, `quota/daily/${ymd}`)),
get(ref(db, `quota/monthly/${ym}`))
]);
return { userDaily: u.val() || 0, globalDaily: d.val() || 0, globalMonthly: m.val() || 0, caps: QUOTA_CAPS };
} catch (_) {
return { userDaily: 0, globalDaily: 0, globalMonthly: 0, caps: QUOTA_CAPS };
}
}
let mapsLoadPromise = null;
let sessionQuotaConsumed = false;
export function isMapsAlreadyLoaded() {
return Boolean(window.google?.maps?.StreetViewPanorama);
}
export async function ensureMapsLoadedWithQuota(onStatus) {
if (isMapsAlreadyLoaded()) return { reused: true, consumedNewQuota: false };
if (mapsLoadPromise) return mapsLoadPromise;
mapsLoadPromise = (async () => {
try {
if (onStatus) onStatus('安全クォータを確認中...');
const user = await ensureAnonAuth();
const { db } = getFirebaseServices();
const { ymd, ym } = getJstDateKeys();
if (!sessionQuotaConsumed) {
if (!(await incCap(ref(db, `quota/users/${ymd}/${user.uid}`), QUOTA_CAPS.userDaily))) {
throw new Error(`本日の端末プレイ上限（1日${QUOTA_CAPS.userDaily}回）に達しました。同タブ連戦は消費0回ですが、新規起動は明日以降にお試しください。`);
}
if (!(await incCap(ref(db, `quota/daily/${ymd}`), QUOTA_CAPS.globalDaily))) {
throw new Error(`本日の全体無料枠上限（${QUOTA_CAPS.globalDaily}回）に達しました。明日0時（JST）に回復します。`);
}
if (!(await incCap(ref(db, `quota/monthly/${ym}`), QUOTA_CAPS.globalMonthly))) {
throw new Error(`今月の安全無料枠上限（${QUOTA_CAPS.globalMonthly}回）に達しました。`);
}
sessionQuotaConsumed = true;
}
if (onStatus) onStatus('ストリートビューを起動中...');
await injectMapsScript(extractMapsApiKey());
return { reused: false, consumedNewQuota: true };
} catch (err) {
mapsLoadPromise = null;
throw err;
}
})();
return mapsLoadPromise;
}
function injectMapsScript(apiKey) {
if (isMapsAlreadyLoaded()) return Promise.resolve();
return new Promise((resolve, reject) => {
const cb = '__rgsMapsCb_' + Math.random().toString(36).slice(2, 9);
const timer = setTimeout(() => { delete window[cb]; reject(new Error('Maps API読込タイムアウト')); }, 12000);
window[cb] = () => { clearTimeout(timer); delete window[cb]; resolve(); };
const s = document.createElement('script');
s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&callback=${cb}`;
s.async = true;
s.defer = true;
s.onerror = () => { clearTimeout(timer); delete window[cb]; reject(new Error('Maps APIスクリプト取得失敗')); };
document.head.appendChild(s);
});
}
export const loadMapsWithQuotaGuard = ensureMapsLoadedWithQuota;
export const acquireQuotaAndLoadMaps = ensureMapsLoadedWithQuota;