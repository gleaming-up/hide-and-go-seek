import { calcDistanceM } from './config.js';

const qCache = new Map();
const candCache = new Map();
let lastSearchAt = 0;

function formatOsmCandidate(item, fallback) {
  const lat = Number(Number(item.lat).toFixed(6));
  const lng = Number(Number(item.lon).toFixed(6));
  const addr = item.address || {};
  const rawParts = String(item.display_name || fallback).split(',').map((s) => s.trim()).filter(Boolean);
  const title = item.name || rawParts[0] || fallback;
  const subParts = [
    addr.country_code && addr.country_code !== 'jp' ? (addr.country || '') : '',
    addr.province || addr.state || addr.region || '',
    addr.city || addr.ward || addr.town || addr.village || addr.county || '',
    addr.suburb || addr.quarter || addr.neighbourhood || ''
  ].filter((x, idx, arr) => x && x !== title && arr.indexOf(x) === idx);
  const subLabel = subParts.length ? subParts.join(' ') : rawParts.slice(1, 4).join(' ');
  return {
    lat,
    lng,
    title: String(title).slice(0, 40),
    subLabel: String(subLabel || '').slice(0, 60),
    label: subLabel ? `${title}（${subLabel}）` : String(title)
  };
}

function formatGsiCandidate(item, fallback) {
  const c = item?.geometry?.coordinates;
  if (!Array.isArray(c) || c.length < 2) return null;
  const lng = Number(Number(c[0]).toFixed(6));
  const lat = Number(Number(c[1]).toFixed(6));
  const full = String(item?.properties?.title || fallback).trim();
  const m = full.match(/^(.+?[都道府県])(.+?[市区町村郡])(.*)$/);
  let title = full;
  let subLabel = '日本';
  if (m) {
    const rest = (m[3] || '').trim();
    title = rest || (m[2] + rest) || full;
    subLabel = `${m[1]}${m[2]}`;
  }
  return {
    lat,
    lng,
    title: String(title).slice(0, 40),
    subLabel: String(subLabel).slice(0, 60),
    label: full
  };
}

export async function searchPlaceCandidates(raw, maxResults = 6) {
  const q = String(raw || '').trim();
  if (!q) throw new Error('駅名・施設名・住所を入力してください');
  const limit = Math.max(1, Math.min(8, Number(maxResults) || 6));
  const key = `${q.toLowerCase().replace(/\s+/g, ' ')}|${limit}`;
  if (candCache.has(key)) return candCache.get(key);

  const now = Date.now();
  if (now - lastSearchAt < 1800) {
    throw new Error('連続検索を防ぐため1.8秒ほど待ってから押してください');
  }
  lastSearchAt = now;

  const enc = encodeURIComponent(q);
  const merged = [];
  const pushUnique = (cand) => {
    if (!cand || Number.isNaN(cand.lat) || Number.isNaN(cand.lng)) return;
    const dup = merged.some((x) => calcDistanceM(x.lat, x.lng, cand.lat, cand.lng) < 120 && x.title === cand.title);
    if (!dup) merged.push(cand);
  };

  const [osmRes, gsiRes] = await Promise.allSettled([
    fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=${limit}&accept-language=ja,en&q=${enc}`, {
      headers: { Accept: 'application/json' }
    }).then((r) => (r.ok ? r.json() : [])),
    fetch(`https://msearch.gsi.go.jp/address-search/AddressSearch?q=${enc}`).then((r) => (r.ok ? r.json() : []))
  ]);

  if (osmRes.status === 'fulfilled' && Array.isArray(osmRes.value)) {
    for (const it of osmRes.value.slice(0, limit)) {
      if (it?.lat != null && it?.lon != null) pushUnique(formatOsmCandidate(it, q));
    }
  }
  if (gsiRes.status === 'fulfilled' && Array.isArray(gsiRes.value)) {
    for (const it of gsiRes.value.slice(0, limit)) {
      pushUnique(formatGsiCandidate(it, q));
    }
  }

  if (!merged.length) {
    throw new Error(`「${q}」が見つかりません。市区町村や駅名を足してください`);
  }

  const out = merged.slice(0, limit);
  candCache.set(key, out);
  qCache.set(q.toLowerCase().replace(/\s+/g, ' '), out[0]);
  return out;
}

export async function searchPlaceByQuery(raw) {
  const q = String(raw || '').trim();
  const key = q.toLowerCase().replace(/\s+/g, ' ');
  if (qCache.has(key)) return qCache.get(key);
  const list = await searchPlaceCandidates(q, 5);
  return list[0];
}

export function detectFloor(loc) {
  if (!loc) return 0;
  const s = `${loc.shortDescription || ''} ${loc.description || ''}`;
  const m = s.match(/(B\d+|\d+F)/i);
  if (m) return m[1].toUpperCase().startsWith('B') ? -parseInt(m[1].slice(1), 10) : parseInt(m[1], 10);
  return /地下|駅構内/i.test(s) ? -1 : 0;
}

const offPt = (c, d, a) => ({
  lat: c.lat + (d * Math.cos(a)) / 111320,
  lng: c.lng + (d * Math.sin(a)) / (111320 * Math.max(0.2, Math.cos((c.lat * Math.PI) / 180)))
});
const qLoc = (sv, loc, r, src) => new Promise((res) => sv.getPanorama({ location: loc, radius: r, source: src }, (d, st) => res(st === 'OK' && d?.location?.latLng ? d : null)));
const qId = (sv, id) => new Promise((res) => sv.getPanorama({ pano: id }, (d, st) => res(st === 'OK' && d?.location?.latLng ? d : null)));

async function checkWalk(sv, d0, mode) {
  const lk0 = d0?.links || [];
  if (!lk0.length) return null;
  const la0 = d0.location.latLng.lat(), ln0 = d0.location.latLng.lng(), p0 = d0.location.pano, fl0 = detectFloor(d0.location);
  if (mode === 'outdoor' && fl0 !== 0) return null;
  const vis = new Set([p0]), q = lk0.slice(0, 3).map((x) => x.pano).filter(Boolean);
  let maxD = 0, st = 0;
  while (q.length && st < 6) {
    const pid = q.shift();
    if (!pid || vis.has(pid)) continue;
    vis.add(pid); st++;
    const d = await qId(sv, pid);
    if (!d || (mode === 'outdoor' && detectFloor(d.location) !== 0)) continue;
    maxD = Math.max(maxD, calcDistanceM(la0, ln0, d.location.latLng.lat(), d.location.latLng.lng()));
    if (vis.size >= 4 && maxD >= 24) return { lat: la0, lng: ln0, pano: p0, fl: fl0 };
    for (const x of (d.links || [])) if (x.pano && !vis.has(x.pano) && q.length < 8) q.push(x.pano);
  }
  return (vis.size >= 4 && maxD >= 22) ? { lat: la0, lng: ln0, pano: p0, fl: fl0 } : null;
}

export async function findPlayableSpawn(sv, ct, rd, mode, rnd, skip = '') {
  const oS = google.maps.StreetViewSource.OUTDOOR, dS = google.maps.StreetViewSource.DEFAULT, n = rnd ? 9 : 7;
  for (let i = 0; i < n; i++) {
    let pt = ct, qr = Math.max(45, Math.min(130, Math.round(rd * 0.6)));
    if (rnd) { pt = offPt(ct, rd * 0.82 * Math.sqrt(Math.random()), Math.random() * 6.283); qr = Math.max(40, Math.min(110, Math.round(rd * 0.5))); }
    else if (i > 0) { pt = offPt(ct, Math.min(rd * 0.78, 24 * i), i * 2.399); qr = Math.max(50, Math.round(rd * 0.55)); }
    let d = await qLoc(sv, pt, qr, mode === 'outdoor' ? oS : dS);
    if (!d && mode === 'outdoor') d = await qLoc(sv, pt, qr, dS);
    if (!d || d.location.pano === skip) continue;
    if (calcDistanceM(d.location.latLng.lat(), d.location.latLng.lng(), ct.lat, ct.lng) > rd * 1.05) continue;
    const ok = await checkWalk(sv, d, mode);
    if (ok) return ok;
  }
  return null;
}
