// Postcodes and distances for the Cleaner map.
// Locations come from postcodes.io (free, no key, Ordnance Survey open data) and are kept in this browser,
// so each postcode is looked up once. Pins sit on the postcode's centre, never on a house.
import {days} from './operations.mjs';

const FULL = /\b([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})\b/i;
const OUTWARD = /\b([A-Z]{1,2}\d[A-Z\d]?)\b/i;

/** "pr15ns" → "PR1 5NS"; "pr1" → "PR1"; anything else → "". */
export function normPostcode(value) {
  const s = String(value || '').toUpperCase().trim();
  const full = s.match(FULL); if (full) return full[1] + ' ' + full[2];
  const out = s.replace(/\s+/g, '').match(/^([A-Z]{1,2}\d[A-Z\d]?)$/); return out ? out[1] : '';
}
export const outward = pc => normPostcode(pc).split(' ')[0] || '';

/** A cleaner's starting point: the Base postcode, otherwise the first postcode written in "Areas covered". */
export function cleanerPostcode(c) {
  const base = normPostcode(c?.basePostcode); if (base) return {postcode: base, guessed: false};
  const text = String(c?.coverage || '');
  const full = text.match(FULL); if (full) return {postcode: full[1].toUpperCase() + ' ' + full[2].toUpperCase(), guessed: true};
  for (const word of text.split(/[\s,;/()&+-]+/)) { const pc = normPostcode(word); if (pc && OUTWARD.test(word) && /\d/.test(word)) return {postcode: pc, guessed: true}; }
  return {postcode: '', guessed: false};
}

/** Postcode of a job or lead: its postcode field, otherwise one written in the address. */
export function recordPostcode(r) {
  return normPostcode(r?.postcode) || normPostcode((String(r?.address || '').match(FULL) || [])[0]) || '';
}

/** Straight-line distance in miles. */
export function miles(a, b) {
  if (!a || !b) return null;
  const rad = x => x * Math.PI / 180, R = 3958.8;
  const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export const fmtMiles = m => m == null ? '—' : m < 0.1 ? 'under 0.1 mi' : (m < 10 ? m.toFixed(1) : Math.round(m)) + ' mi';

/** Day name (Mon…Sun) for a YYYY-MM-DD date. */
export const weekday = date => days[(new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7];
/** Availability slot for a HH:MM start time. */
export function slotFor(time) {
  const h = Number(String(time || '').slice(0, 2)); if (!Number.isFinite(h) || !time) return '';
  return h < 5 ? 'Overnight' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : h < 22 ? 'Evening' : 'Overnight';
}
/** "yes", "no" or "unset" for a cleaner on a day (and, when given, the slot of a start time). */
export function availableOn(c, date, time) {
  const a = c?.availability; if (!a || !Object.values(a).some(v => v?.length)) return 'unset';
  const list = a[weekday(date)] || []; if (!list.length) return 'no';
  const slot = slotFor(time); return !slot || list.includes(slot) ? 'yes' : 'no';
}

const KEY = 'crm.geo.v1', DAY = 864e5;
function readCache() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } }
function writeCache(cache) { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch {} }

/**
 * Look up postcodes and return {postcode: [lat, lng] | null}. Found ones are kept for 90 days and
 * missing ones for 1 day. A full postcode that no longer exists falls back to its area (PR1 5NS → PR1).
 */
export async function geocode(list) {
  const cache = readCache(), now = Date.now(), fresh = e => e && now - e.t < (e.p ? 90 : 1) * DAY;
  const wanted = [...new Set(list.map(normPostcode).filter(Boolean))], todo = wanted.filter(pc => !fresh(cache[pc]));
  const full = todo.filter(pc => pc.includes(' ')), areas = new Set(todo.filter(pc => !pc.includes(' ')));
  for (let i = 0; i < full.length; i += 100) {
    try {
      const r = await fetch('https://api.postcodes.io/postcodes', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({postcodes: full.slice(i, i + 100)})});
      const {result = []} = await r.json();
      for (const {query, result: hit} of result) { const pc = normPostcode(query); if (hit) cache[pc] = {p: [hit.latitude, hit.longitude], t: now}; else { cache[pc] = {p: null, t: now}; areas.add(outward(pc)); } }
    } catch {}
  }
  await Promise.all([...areas].filter(pc => !fresh(cache[pc])).map(async pc => {
    try { const r = await fetch('https://api.postcodes.io/outcodes/' + encodeURIComponent(pc)), j = await r.json(); cache[pc] = {p: j.result ? [j.result.latitude, j.result.longitude] : null, t: now}; } catch {}
  }));
  writeCache(cache);
  const out = {}; for (const pc of wanted) out[pc] = cache[pc]?.p || (pc.includes(' ') ? cache[outward(pc)]?.p : null) || null; return out;
}
