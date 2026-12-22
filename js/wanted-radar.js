import { distMeters, latLngToXY } from './wall-projector.js';
import { playPopSfx } from './ui-assets.js';
export const FRAME_SKINS = ['wanted', 'pirate', 'neon', 'comic'];
export function pickRandomFrameSkin() {
return FRAME_SKINS[Math.floor(Math.random() * FRAME_SKINS.length)];
}
export function makeDefaultAvatarSvg(name = 'PLAYER') {
const ch = Array.from(String(name || 'P').trim())[0] || 'P';
const safe = ch.replace(/[<>&'"]/g, '');
const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='18' fill='#14192d'/><circle cx='60' cy='60' r='48' fill='#ff1744' stroke='#ffe600' stroke-width='5'/><text x='60' y='76' text-anchor='middle' font-family='sans-serif' font-weight='900' font-size='46' fill='#fff'>${safe}</text></svg>`;
return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
export function compressPhotoFile(file, maxSide = 320) {
return new Promise((resolve, reject) => {
if (!file) return reject(new Error('ファイルが選択されていません'));
const reader = new FileReader();
reader.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
reader.onload = () => {
const img = new Image();
img.onerror = () => reject(new Error('非対応の画像形式です'));
img.onload = () => {
const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
const w = Math.max(16, Math.round(img.width * scale));
const h = Math.max(16, Math.round(img.height * scale));
const cv = document.createElement('canvas');
cv.width = w; cv.height = h;
const ctx = cv.getContext('2d');
ctx.fillStyle = '#1e293b';
ctx.fillRect(0, 0, w, h);
ctx.drawImage(img, 0, 0, w, h);
let q = 0.76;
let out = cv.toDataURL('image/jpeg', q);
while (out.length > 62000 && q > 0.32) {
q -= 0.1;
out = cv.toDataURL('image/jpeg', q);
}
if (out.length > 65000) {
cv.width = 220; cv.height = Math.max(16, Math.round(h * (220 / w)));
cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
out = cv.toDataURL('image/jpeg', 0.55);
}
resolve(out);
};
img.src = String(reader.result || '');
};
reader.readAsDataURL(file);
});
}
const SKIN_TITLES = {
wanted: 'WANTED',
pirate: 'DEAD OR ALIVE',
neon: 'TARGET LOCK',
comic: 'CATCH ME!!'
};
export function renderWantedCards(containerEl, playersObj = {}, oniUid = '') {
if (!containerEl) return;
containerEl.innerHTML = '';
const list = Object.values(playersObj).filter(p => p && p.uid && p.uid !== oniUid);
if (!list.length) {
const empty = document.createElement('div');
empty.className = 'tiny-msg';
empty.textContent = 'ターゲット待機中...';
containerEl.appendChild(empty);
return;
}
for (const p of list) {
const card = document.createElement('div');
const isOut = Boolean(p.caught || p.state === 'caught' || p.state === 'caged');
card.className = 'wanted-card' + (isOut ? ' caught' : '');
const badge = document.createElement('div');
badge.style.cssText = 'font:900 9px sans-serif;background:#111;color:#ffe600;padding:2px 4px;border-radius:4px;margin-bottom:4px';
badge.textContent = isOut ? 'CAUGHT!!' : (SKIN_TITLES[p.frameSkin] || 'WANTED');
const im = document.createElement('img');
im.src = (p.photo && (p.photo.startsWith('data:image/jpeg;base64,') || p.photo.startsWith('data:image/svg+xml')))
? p.photo : makeDefaultAvatarSvg(p.name);
im.alt = p.name || 'player';
const nm = document.createElement('div');
nm.className = 'w-name';
nm.textContent = p.name || '名無し';
card.append(badge, im, nm);
containerEl.appendChild(card);
}
}
export class SonarRadar {
constructor(canvasEl, captionEl) {
this.cv = canvasEl;
this.cap = captionEl;
this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
this.state = null;
this.rafId = 0;
this.lastPulseAt = 0;
this.snapshot = [];
this.heartbeatMode = false;
this.nearestDist = 999;
this.PULSE_MS = 3500;
}
update(data) {
this.state = data;
}
start() {
if (this.rafId) return;
this.lastPulseAt = 0;
const loop = (now) => {
this.draw(now);
this.rafId = requestAnimationFrame(loop);
};
this.rafId = requestAnimationFrame(loop);
}
stop() {
if (this.rafId) cancelAnimationFrame(this.rafId);
this.rafId = 0;
}
capturePulse(now) {
this.lastPulseAt = now;
this.snapshot = [];
this.heartbeatMode = false;
this.nearestDist = 999;
const st = this.state;
if (!st || !st.viewer || typeof st.viewer.lat !== 'number') return;
const v = st.viewer;
const detectRange = Math.max(42, Math.min(72, Number(st.radius || 150) * 0.44));
const realTargets = (st.targets || []).filter(t => t && !t.caught && t.state !== 'caught' && t.state !== 'caged');
for (const t of realTargets) {
const tLat = t.wallLat ?? t.hideLat ?? t.lat;
const tLng = t.wallLng ?? t.hideLng ?? t.lng;
if (typeof tLat !== 'number' || typeof tLng !== 'number') continue;
const d = distMeters(v.lat, v.lng, tLat, tLng);
if (d < this.nearestDist) this.nearestDist = d;
if (d <= detectRange) {
const xy = latLngToXY(tLat, tLng, v.lat, v.lng);
const worldBearing = (Math.atan2(xy.x, xy.y) * 180 / Math.PI + 360) % 360;
const diffAlt = Math.abs(Number(t.wallUpM || 0)) > 3.6;
this.snapshot.push({ worldBearing, dist: d, detectRange, inward: diffAlt, isDecoy: false });
}
}
const nowEpoch = Date.now();
for (const dc of Object.values(st.decoys || {})) {
if (!dc || Number(dc.expiresAt || 0) < nowEpoch || typeof dc.lat !== 'number') continue;
const d = distMeters(v.lat, v.lng, dc.lat, dc.lng);
const effD = Math.min(d, detectRange * 0.72);
const xy = latLngToXY(dc.lat, dc.lng, v.lat, v.lng);
const worldBearing = (Math.atan2(xy.x, xy.y) * 180 / Math.PI + 360) % 360;
this.snapshot.push({ worldBearing, dist: effD, detectRange, inward: false, isDecoy: true });
if (effD < this.nearestDist && this.nearestDist > 18) this.nearestDist = effD;
}
if (this.nearestDist <= 18) {
this.heartbeatMode = true;
playPopSfx('sonar');
} else if (this.snapshot.length > 0) {
playPopSfx('sonar');
}
}
draw(now) {
if (!this.ctx || !this.cv) return;
if (!this.lastPulseAt || now - this.lastPulseAt >= this.PULSE_MS) {
this.capturePulse(now);
}
const ctx = this.ctx;
const w = this.cv.width, h = this.cv.height;
const cx = w * 0.5, cy = h * 0.5, r = Math.min(w, h) * 0.37;
ctx.clearRect(0, 0, w, h);
const age = (now - this.lastPulseAt) / this.PULSE_MS;
const fade = Math.max(0, 1 - age * 1.15);
const hdg = (this.state && this.state.viewer && Number(this.state.viewer.hdg)) || 0;
ctx.save();
ctx.beginPath();
ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
ctx.fillStyle = 'rgba(11,13,23,0.82)';
ctx.fill();
const sweepR = 6 + (r + 6) * Math.min(1, age * 1.4);
ctx.beginPath();
ctx.arc(cx, cy, sweepR, 0, Math.PI * 2);
ctx.strokeStyle = this.heartbeatMode
? `rgba(255,23,68,${(1 - Math.min(1, age * 1.3)) * 0.85})`
: `rgba(0,229,255,${(1 - Math.min(1, age * 1.3)) * 0.65})`;
ctx.lineWidth = 2;
ctx.stroke();
if (this.heartbeatMode) {
const beat = 1 + Math.sin(now * 0.018) * 0.13;
ctx.beginPath();
ctx.arc(cx, cy, r * beat, 0, Math.PI * 2);
ctx.strokeStyle = '#ff1744';
ctx.lineWidth = 5.5;
ctx.shadowColor = '#ff1744';
ctx.shadowBlur = 14;
ctx.stroke();
ctx.shadowBlur = 0;
if (this.cap) {
this.cap.textContent = '💓 18m以内！周囲の壁を探せ';
this.cap.style.color = '#ff1744';
}
} else {
ctx.beginPath();
for (let deg = 0; deg <= 360; deg += 4) {
const rad = (deg - 90) * Math.PI / 180;
let offset = 0;
for (const b of this.snapshot) {
const rel = ((b.worldBearing - hdg + 540) % 360) - 180;
const angDiff = Math.abs((((deg > 180 ? deg - 360 : deg) - rel + 540) % 360) - 180);
if (angDiff < 26) {
const closeness = 1 - Math.min(1, b.dist / b.detectRange);
const env = Math.cos((angDiff / 26) * Math.PI * 0.5);
const wave = Math.sin(deg * 0.45 + now * 0.02) * (5 + closeness * 13) * env * fade;
offset += b.inward ? -Math.abs(wave) : Math.abs(wave);
}
}
const rr = r + offset;
const px = cx + Math.cos(rad) * rr, py = cy + Math.sin(rad) * rr;
if (deg === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
}
ctx.closePath();
const nearMid = this.nearestDist <= 32;
ctx.strokeStyle = this.snapshot.length ? (nearMid ? '#ffe600' : '#00e676') : '#38bdf8';
ctx.lineWidth = this.snapshot.length ? 3 : 2;
ctx.stroke();
if (this.cap) {
if (!this.snapshot.length) {
this.cap.textContent = 'SONAR: 反応なし';
this.cap.style.color = '#38bdf8';
} else {
this.cap.textContent = nearMid ? '⚡ 接近反応あり！' : '📡 ソナー反応検知';
this.cap.style.color = nearMid ? '#ffe600' : '#00e676';
}
}
}
ctx.fillStyle = '#ffe600';
ctx.beginPath();
ctx.moveTo(cx, cy - 7);
ctx.lineTo(cx - 5, cy + 5);
ctx.lineTo(cx + 5, cy + 5);
ctx.closePath();
ctx.fill();
ctx.restore();
}
}