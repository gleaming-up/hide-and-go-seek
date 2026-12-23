import { calcDistanceM, calcBearingDeg } from './config.js';
import { xyToLatLng } from './wall-projector.js';

let G = { key: '', centerLat: 0, centerLng: 0, radius: 150, outdoorOnly: true, map: new Map(), list: [], seed: null };

export function calcMaxGridNodes(radius = 150) {
  const r = Math.max(50, Math.min(500, Number(radius) || 150));
  return Math.max(28, Math.min(160, Math.round(r * 0.55)));
}

export function makeBoardKey(roomId = '', round = 0, lat = 0, lng = 0, radius = 150, outdoorOnly = true) {
  return [String(roomId || 'local'), Number(round) || 0, Number(lat || 0).toFixed(5), Number(lng || 0).toFixed(5), Math.round(Number(radius) || 150), outdoorOnly === false ? 0 : 1].join('|');
}

export function clearGridState() {
  G = { key: '', centerLat: 0, centerLng: 0, radius: 150, outdoorOnly: true, map: new Map(), list: [], seed: null };
}

export const getGridState = () => G;
export const getGridNodes = () => G.list;
export const getGridNode = (pid) => (pid && G.map.get(pid)) || null;
export const isGridNode = (pid) => Boolean(pid && G.map.has(pid));
const angDiff = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);

function qByLoc(svc, lat, lng, radius, outdoor, best = true) {
  return new Promise((res) => {
    const gm = window.google?.maps;
    if (!gm || !svc) return res(null);
    const req = { location: { lat, lng }, radius: Math.max(15, Math.round(radius)), preference: best ? gm.StreetViewPreference.BEST : gm.StreetViewPreference.NEAREST };
    if (outdoor) req.source = gm.StreetViewSource.OUTDOOR;
    svc.getPanorama(req, (d, st) => res(st === 'OK' && d?.location?.latLng ? d : null));
  });
}

function qById(svc, pano) {
  return new Promise((res) => {
    if (!svc || !pano) return res(null);
    svc.getPanorama({ pano }, (d, st) => res(st === 'OK' && d?.location?.latLng ? d : null));
  });
}

async function findSeed(svc, cLat, cLng, radius, outdoorOnly, deadline) {
  const probes = [{ lat: cLat, lng: cLng, r: Math.max(45, Math.round(radius * 0.45)) }];
  for (const deg of [0, 60, 120, 180, 240, 300]) {
    const a = (deg * Math.PI) / 180, dist = Math.max(24, radius * 0.44);
    const pt = xyToLatLng(Math.sin(a) * dist, Math.cos(a) * dist, cLat, cLng);
    probes.push({ lat: pt.lat, lng: pt.lng, r: Math.max(40, Math.round(radius * 0.38)) });
  }
  const modes = outdoorOnly ? [[true, true], [true, false], [false, true], [false, false]] : [[false, true], [false, false]];
  for (const pr of probes) {
    if (Date.now() > deadline) break;
    for (const [out, best] of modes) {
      const d = await qByLoc(svc, pr.lat, pr.lng, pr.r, out, best);
      if (d?.location?.pano && Array.isArray(d.links) && d.links.length >= 1) return d;
    }
  }
  return null;
}

export async function buildConnectedGrid(svc, { boardKey = '', centerLat, centerLng, radius = 150, outdoorOnly = true } = {}) {
  const cLat = Number(centerLat), cLng = Number(centerLng), rad = Math.max(50, Math.min(500, Number(radius) || 150));
  if (!svc || Number.isNaN(cLat) || Number.isNaN(cLng)) return { ok: false, seed: null, nodes: [], map: G.map };
  if (boardKey && G.key === boardKey && G.list.length >= 4) return { ok: true, seed: G.seed, nodes: G.list, map: G.map };

  const t0 = Date.now(), deadline = t0 + 3600, maxN = calcMaxGridNodes(rad), limR = rad * 1.06;
  const seedData = await findSeed(svc, cLat, cLng, rad, outdoorOnly, t0 + 1400);
  if (!seedData?.location?.latLng) { clearGridState(); return { ok: false, seed: null, nodes: [], map: G.map }; }

  const raw = new Map();
  const addRaw = (d, isRoot = false) => {
    const pid = d?.location?.pano, ll = d?.location?.latLng;
    const links = (d?.links || []).filter((l) => l && l.pano).map((l) => ({ pano: String(l.pano), heading: Number(l.heading || 0) }));
    if (!pid || !ll || !links.length) return null;
    const lat = Number(ll.lat().toFixed(6)), lng = Number(ll.lng().toFixed(6)), distCenter = calcDistanceM(cLat, cLng, lat, lng);
    if (!isRoot && distCenter > limR) return null;
    const node = { pano: String(pid), lat, lng, distCenter, links, lc: links.length };
    raw.set(node.pano, node);
    return node;
  };

  const root = addRaw(seedData, true);
  if (!root) { clearGridState(); return { ok: false, seed: null, nodes: [], map: G.map }; }

  const q = root.links.map((l) => l.pano), seen = new Set([root.pano]);
  while (q.length && raw.size < maxN && Date.now() < deadline) {
    const batch = [];
    while (q.length && batch.length < 5) {
      const id = q.shift();
      if (id && !seen.has(id)) { seen.add(id); batch.push(id); }
    }
    if (!batch.length) break;
    const ds = await Promise.all(batch.map((id) => qById(svc, id)));
    for (const d of ds) {
      if (raw.size >= maxN) break;
      const n = addRaw(d, false);
      if (n) for (const l of n.links) if (!seen.has(l.pano) && q.length < maxN * 2) q.push(l.pano);
    }
  }

  const adj = new Map();
  for (const id of raw.keys()) adj.set(id, new Set());
  for (const n of raw.values()) {
    for (const l of n.links) {
      const peer = raw.get(l.pano);
      if (peer && peer.links.some((pl) => pl.pano === n.pano)) {
        adj.get(n.pano).add(peer.pano);
        adj.get(peer.pano).add(n.pano);
      }
    }
  }

  const clean = new Map(), walk = [root.pano];
  while (walk.length) {
    const id = walk.shift();
    if (clean.has(id)) continue;
    const nb = adj.get(id);
    if (!nb || !nb.size) continue;
    const orig = raw.get(id), validLinks = orig.links.filter((l) => nb.has(l.pano));
    if (!validLinks.length) continue;
    clean.set(id, { ...orig, links: validLinks, lc: validLinks.length });
    for (const nx of nb) if (!clean.has(nx)) walk.push(nx);
  }

  const list = [...clean.values()];
  let span = 0;
  for (let i = 1; i < list.length; i++) span = Math.max(span, calcDistanceM(list[0].lat, list[0].lng, list[i].lat, list[i].lng));
  if (list.length < 4 || span < 18) { clearGridState(); return { ok: false, seed: null, nodes: [], map: G.map }; }

  list.sort((a, b) => a.distCenter - b.distCenter);
  G = { key: boardKey || makeBoardKey('auto', 0, cLat, cLng, rad, outdoorOnly), centerLat: cLat, centerLng: cLng, radius: rad, outdoorOnly: outdoorOnly !== false, map: clean, list, seed: list[0] };
  return { ok: true, seed: G.seed, nodes: list, map: clean };
}

export function pickSpawnNode(random = true, excludePano = '') {
  const cands = G.list.filter((n) => n.pano !== excludePano);
  if (!cands.length) return G.seed;
  if (!random) return cands[0];
  const inside = cands.filter((n) => n.distCenter <= G.radius * 0.94);
  const pool = inside.length >= 2 ? inside : cands;
  const multi = pool.filter((n) => n.lc >= 2);
  const ar = multi.length >= 2 ? multi : pool;
  return ar[Math.floor(Math.random() * ar.length)];
}

export function pickFarthestOuterNodes(count = 3, avoidLat = null, avoidLng = null) {
  if (!G.list.length || count <= 0) return [];
  const outer = G.list.filter((n) => n.distCenter >= G.radius * 0.42 && n.distCenter <= G.radius * 1.02);
  const pool = outer.length >= count ? outer : G.list, sel = [];
  let first = pool[0], bs = -1;
  for (const n of pool) {
    const ad = (typeof avoidLat === 'number' && typeof avoidLng === 'number') ? calcDistanceM(avoidLat, avoidLng, n.lat, n.lng) : 0;
    const sc = n.distCenter + ad * 0.65;
    if (sc > bs) { bs = sc; first = n; }
  }
  sel.push(first);
  const tgt = Math.min(count, pool.length);
  while (sel.length < tgt) {
    let best = null, mx = -1;
    for (const n of pool) {
      if (sel.some((s) => s.pano === n.pano)) continue;
      let md = Infinity;
      for (const s of sel) md = Math.min(md, calcDistanceM(n.lat, n.lng, s.lat, s.lng));
      const ab = (typeof avoidLat === 'number' && typeof avoidLng === 'number') ? Math.min(60, calcDistanceM(avoidLat, avoidLng, n.lat, n.lng) * 0.2) : 0;
      const sc = md + n.distCenter * 0.25 + ab;
      if (sc > mx) { mx = sc; best = n; }
    }
    if (!best) break;
    sel.push(best);
  }
  return sel;
}

export function findCrossRoadTarget({ curPano = '', lat, lng, heading = 0, directPanos = [], canSee = null } = {}) {
  if (!G.list.length || typeof lat !== 'number' || typeof lng !== 'number') return null;
  const dir = new Set(directPanos.filter(Boolean));
  if (curPano) dir.add(curPano);
  const cur = G.map.get(curPano);
  if (cur) for (const l of cur.links) dir.add(l.pano);
  let best = null, bs = Infinity;
  for (const n of G.list) {
    if (dir.has(n.pano)) continue;
    const dist = calcDistanceM(lat, lng, n.lat, n.lng);
    if (dist < 8 || dist > 28) continue;
    const br = calcBearingDeg(lat, lng, n.lat, n.lng), df = angDiff(br, heading);
    if (df > 70) continue;
    if (typeof canSee === 'function' && canSee(lat, lng, n.lat, n.lng) === false) continue;
    const sc = df * 0.45 + Math.abs(dist - 15);
    if (sc < bs) { bs = sc; best = { pano: n.pano, lat: n.lat, lng: n.lng, dist: Math.round(dist), heading: Math.round(br) }; }
  }
  return best;
}
