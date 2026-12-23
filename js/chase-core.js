import * as WP from './wall-projector.js';
import { makeDefaultAvatarSvg, calcBeaconVisionRange } from './wanted-radar.js';
import { getMyUid } from './sync.js';

const $ = (i) => document.getElementById(i);
const mk = (t, c, tx) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (tx != null) e.textContent = tx;
  return e;
};

const lastPos = new Map(), trails = [];
let audioCtx = null, lastBeatAt = 0;

export function getDesiredMoveCd(rm, me) {
  if (!me) return 350;
  const now = Date.now();
  if ((me.stunUntil || 0) > now || me.state === 'caged') return 9999;
  return (me.boostUntil || 0) > now ? 150 : (me.stealth ? 620 : 330);
}

export function clearLocalFootprints() {
  lastPos.clear();
  trails.length = 0;
}

export function recordLocalFootprints(rm) {
  const now = Date.now();
  while (trails.length && (now - trails[0].at) > 5000) trails.shift();
  for (const p of Object.values(rm?.players || {})) {
    if (!p?.uid || typeof p.lat !== 'number' || p.caught || p.state === 'caught' || p.state === 'caged') continue;
    const pv = lastPos.get(p.uid);
    lastPos.set(p.uid, { lat: p.lat, lng: p.lng });
    if ((p.stunUntil || 0) > now) continue;
    if (!p.stealth && pv && WP.distMeters(pv.lat, pv.lng, p.lat, p.lng) >= 1.5) {
      trails.push({ uid: p.uid, lat: p.lat, lng: p.lng, at: now });
      if (trails.length > 90) trails.shift();
    }
  }
}

export function hasLineOfSight(aLa, aLn, bLa, bLn, segs) {
  const d = WP.distMeters(aLa, aLn, bLa, bLn);
  if (d < 5.2 || !segs?.length) return true;
  const xy = WP.latLngToXY(bLa, bLn, aLa, aLn), dx = xy.x / d, dy = xy.y / d;
  for (const s of segs) {
    const a = WP.latLngToXY(s[0], s[1], aLa, aLn), b = WP.latLngToXY(s[2], s[3], aLa, aLn);
    const vx = b.x - a.x, vy = b.y - a.y, det = dx * (-vy) - dy * (-vx);
    if (Math.abs(det) < 1e-7) continue;
    const t = (a.x * (-vy) - a.y * (-vx)) / det, u = (dx * a.y - dy * a.x) / det;
    if (t >= 0.8 && t < d - 0.8 && u >= 0 && u <= 1) return false;
  }
  return true;
}

export function findCatchableTarget(rm, pose, segs) {
  const uid = getMyUid(), now = Date.now();
  if (!rm || rm.status !== 'playing' || rm.oniUid !== uid || !pose || (rm.players?.[uid]?.immuneUntil || 0) > now) return null;
  let best = null;
  for (const p of Object.values(rm.players || {})) {
    if (!p || p.uid === uid || p.caught || p.state === 'caught' || p.state === 'caged' || (p.immuneUntil || 0) > now || typeof p.lat !== 'number') continue;
    const d = WP.distMeters(pose.lat, pose.lng, p.lat, p.lng);
    if (d > 12.2) continue;
    if (d <= 5) return { target: p, dist: d, auto: true };
    const xy = WP.latLngToXY(p.lat, p.lng, pose.lat, pose.lng);
    const brg = (Math.atan2(xy.x, xy.y) * 180 / Math.PI + 360) % 360;
    if (Math.abs(((brg - (pose.hdg || 0) + 540) % 360) - 180) <= 46 && hasLineOfSight(pose.lat, pose.lng, p.lat, p.lng, segs)) {
      if (!best || d < best.dist) best = { target: p, dist: d, auto: false };
    }
  }
  return best;
}

function ensureThreatVignette() {
  let el = $('threatVignetteOverlay');
  if (el) return el;
  el = mk('div');
  el.id = 'threatVignetteOverlay';
  el.hidden = true;
  el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:55;transition:opacity .12s ease;box-shadow:inset 0 0 70px 24px rgba(255,23,68,0.82);border:4px solid rgba(255,23,68,0.75);';
  document.body.appendChild(el);
  return el;
}

function playLubDub(intensity = 0.5) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const t0 = audioCtx.currentTime;
    const vol = Math.min(0.45, 0.12 + intensity * 0.32);
    const thump = (delay, freqStart, freqEnd, gainPeak) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqStart, t0 + delay);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + delay + 0.11);
      gain.gain.setValueAtTime(0.001, t0 + delay);
      gain.gain.linearRampToValueAtTime(gainPeak, t0 + delay + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.13);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0 + delay);
      osc.stop(t0 + delay + 0.14);
    };
    thump(0, 92 + intensity * 24, 38, vol);
    thump(0.14 - intensity * 0.03, 112 + intensity * 28, 44, vol * 0.82);
  } catch (_) {}
}

export function stopThreatEffects() {
  const el = $('threatVignetteOverlay');
  if (el) { el.hidden = true; el.style.opacity = '0'; }
}

export function updateThreatHeartbeatAndVignette({ active = false, oniDist = 999 } = {}) {
  const el = ensureThreatVignette();
  if (!active || typeof oniDist !== 'number' || oniDist > 48) {
    el.hidden = true;
    el.style.opacity = '0';
    return;
  }
  const closeness = Math.max(0, Math.min(1, (48 - oniDist) / 40));
  const intervalMs = Math.round(940 - closeness * 660);
  const now = Date.now();
  el.hidden = false;
  const pulse = 0.35 + closeness * 0.45 + Math.sin(now * (0.007 + closeness * 0.018)) * 0.2;
  el.style.opacity = Math.max(0.18, Math.min(1, pulse)).toFixed(2);
  if (now - lastBeatAt >= intervalMs) {
    lastBeatAt = now;
    playLubDub(closeness);
  }
}

export function renderChase3dScene(rm, pose, segs, onRescueClick) {
  const spotLight = $('rainbowSpotlight');
  if (spotLight) spotLight.style.display = 'none';
  const tLay = $('trailLayer'), sLay = $('spotMarkersLayer'), pLay = $('postersLayer');
  if (!tLay || !sLay || !pLay || !rm || !pose) return;
  tLay.innerHTML = '';
  sLay.innerHTML = '';

  const vw = innerWidth, vh = innerHeight, uid = getMyUid(), now = Date.now();
  const me = rm.players?.[uid];
  const isOniView = uid === rm.oniUid || Boolean(me?.caught || me?.state === 'caught');
  const radius = Number(rm.settings?.radius || 150);
  const runnerBeaconVis = calcBeaconVisionRange(radius);

  const projG = (la, ln, up) => WP.projectGroundSpot({
    viewerLat: pose.lat, viewerLng: pose.lng, hdg: pose.hdg, pit: pose.pit, zoom: pose.zoom, vw, vh, lat: la, lng: ln, upM: up
  });

  for (const tr of trails) {
    if (tr.uid === uid) continue;
    const g = projG(tr.lat, tr.lng, -1.3);
    if (!g.visible || g.dist > 34) continue;
    const d = mk('div', 'neon-trail-dot');
    d.style.left = g.x + 'px';
    d.style.top = g.y + 'px';
    d.style.opacity = ((5000 - (now - tr.at)) / 5000).toFixed(2);
    tLay.appendChild(d);
  }

  if (rm.mode === 'escape') {
    for (const sp of Object.values(rm.spots || {})) {
      if (!sp || typeof sp.lat !== 'number') continue;
      const g = projG(sp.lat, sp.lng, 0.25);
      if (!g.visible) continue;
      if (!isOniView && g.dist > runnerBeaconVis) continue;
      const pct = Math.round(sp.progress || 0);
      const label = sp.cleared
        ? '✅ BEACON CLEAR'
        : `📡 ビーコン ${pct}% (${Math.round(g.dist)}m)`;
      const el = mk('div', 'spot-marker-3d' + (sp.cleared ? ' cleared' : ''), label);
      el.style.left = g.x + 'px';
      el.style.top = g.y + 'px';
      sLay.appendChild(el);
    }
  }

  // 15s full position exposure pins for Oni / Spectator
  if (isOniView) {
    const exposedMap = new Map();
    for (const p of Object.values(rm.players || {})) {
      if (!p?.uid || p.uid === rm.oniUid || p.caught || p.state === 'caught' || p.state === 'caged') continue;
      const exp = Math.max(Number(p.exposedUntil || 0), Number(p.stunUntil || 0));
      if (exp > now && typeof p.lat === 'number') {
        exposedMap.set(p.uid, { lat: p.lat, lng: p.lng, name: p.name || 'RUNNER', rem: Math.ceil((exp - now) / 1000) });
      }
    }
    for (const bm of Object.values(rm.booms || {})) {
      if (!bm || typeof bm.lat !== 'number') continue;
      const exp = Number(bm.expiresAt || (Number(bm.firedAt || 0) + 15000));
      if (exp > now) {
        const key = bm.byUid || `${bm.lat}_${bm.lng}`;
        if (!exposedMap.has(key)) {
          exposedMap.set(key, { lat: bm.lat, lng: bm.lng, name: bm.byName || 'RUNNER', rem: Math.ceil((exp - now) / 1000) });
        }
      }
    }
    for (const ex of exposedMap.values()) {
      const g = projG(ex.lat, ex.lng, 1.35);
      if (!g.visible) continue;
      const el = mk('div', 'boom-alert-pin', `💥 露呈:${ex.name} (${Math.round(g.dist)}m / ${ex.rem}s)`);
      el.style.left = g.x + 'px';
      el.style.top = g.y + 'px';
      sLay.appendChild(el);
    }
  }

  for (const p of Object.values(rm.players || {})) {
    if (!p || p.uid === uid || p.caught || p.state === 'caught' || typeof p.lat !== 'number') continue;
    if (p.state === 'caged') {
      const g = projG(p.cageLat ?? p.lat, p.cageLng ?? p.lng, 0.1);
      if (g.visible && g.dist <= 55) {
        const cg = mk('div', 'cage-marker-3d', `🔒 檻:${p.name} (${Math.round(g.dist)}m)`);
        cg.style.left = g.x + 'px';
        cg.style.top = g.y + 'px';
        if (onRescueClick) {
          cg.addEventListener('click', () => {
            if (uid !== rm.oniUid && g.dist <= 14) onRescueClick(rm, p);
          });
        }
        sLay.appendChild(cg);
      }
      continue;
    }
    const pr = WP.projectPosterToScreen({
      viewerLat: pose.lat, viewerLng: pose.lng, hdg: pose.hdg, pit: pose.pit, zoom: pose.zoom, vw, vh,
      target: { lat: p.lat, lng: p.lng, wallUpM: 0 }, segments: segs, maxVisibleM: 26, previewMode: false
    });
    if (!pr.visible) continue;
    const isStunned = (p.stunUntil || 0) > now;
    const wrap = mk('div', 'wall-poster-wrap front-focus');
    const inn = mk('div', 'wall-poster-inner');
    const im = mk('img', 'wall-poster-img');
    const prefix = p.uid === rm.oniUid ? '👹 ' : (isStunned ? '💥スタン! ' : '🏃 ');
    const cp = mk('div', 'wall-poster-cap', prefix + (p.name || 'PLAYER'));
    wrap.style.transform = pr.matrix;
    wrap.style.pointerEvents = 'none';
    inn.style.outline = p.uid === rm.oniUid ? '3px solid #ff1744' : (isStunned ? '3px solid #ffe600' : '3px solid #00e5ff');
    im.src = p.photo || makeDefaultAvatarSvg(p.name);
    inn.append(im, cp);
    wrap.appendChild(inn);
    pLay.appendChild(wrap);
  }
}
