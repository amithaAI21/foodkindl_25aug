export const STORAGE_KEY = 'foodkindl.foodwalk.journey.v1';
export const TTL = 24 * 60 * 60 * 1000;
export const MODES = ['walking', 'bike', 'car'];
const VALID_STATES = ['pending', 'visited', 'skipped'];
export function point(value) {
  if (!value || value.latitude == null || value.longitude == null ||
      value.latitude === '' || value.longitude === '') return null;
  const latitude = Number(value.latitude), longitude = Number(value.longitude);
  return Number.isFinite(latitude) && Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
}
export function distance(a, b) {
  a = point(a); b = point(b);
  if (!a || !b) return Infinity;
  const rad = x => x * Math.PI / 180;
  const h = Math.sin(rad(b.latitude - a.latitude)/2)**2 +
    Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(rad(b.longitude - a.longitude)/2)**2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1,h)));
}
// Short-distance approximation for distance to the current route, in metres.
export function distanceToRoute(p, coordinates) {
  p = point(p);
  if (!p || !Array.isArray(coordinates) || coordinates.length < 2) return Infinity;
  const xScale = 111195 * Math.cos(p.latitude * Math.PI/180);
  const yScale = 111195;
  const xy = ([lng,lat]) => [(lng-p.longitude)*xScale,(lat-p.latitude)*yScale];
  let best = Infinity;
  for (let i=1;i<coordinates.length;i++) {
    const [ax,ay] = xy(coordinates[i-1]), [bx,by] = xy(coordinates[i]);
    const dx=bx-ax, dy=by-ay, denom=dx*dx+dy*dy;
    const t=denom ? Math.max(0,Math.min(1,-(ax*dx+ay*dy)/denom)) : 0;
    best=Math.min(best,Math.hypot(ax+t*dx,ay+t*dy));
  }
  return best;
}
export function createJourney({ start, end, selected, travelMode }, now=Date.now()) {
  if (!point(start) || !point(end) || !MODES.includes(travelMode)) throw new Error('Build a valid route first.');
  const unique = new Map();
  for (const p of selected || []) {
    if (p.id == null || !point(p)) throw new Error('A selected stop is missing its location.');
    unique.set(String(p.id), { ...p, id: String(p.id) });
  }
  if (unique.size === 0 || unique.size > 4) throw new Error('Choose between one and four food stops.');
  const stops = [...unique.values()];
  return { version:1, createdAt:now, expiresAt:now+TTL, start, end, travelMode, stops,
    status:Object.fromEntries(stops.map(p=>[p.id,'pending'])), history:[] };
}
export function nextStop(journey) { return journey.stops.find(p=>journey.status[p.id]==='pending') || null; }
export function progress(journey) {
  const statuses=journey.stops.map(p=>journey.status[p.id]);
  const visited=statuses.filter(s=>s==='visited').length, skipped=statuses.filter(s=>s==='skipped').length;
  return { visited, skipped, pending:statuses.length-visited-skipped, total:statuses.length };
}
export function changeStatus(journey,id,to) {
  id=String(id);
  if (!['visited','skipped'].includes(to) || journey.status[id]!=='pending') return journey;
  return { ...journey, status:{...journey.status,[id]:to}, history:[...journey.history,{id,previous:'pending',to}] };
}
export function undoStatus(journey) {
  const action=journey.history.at(-1);
  return action ? {...journey,status:{...journey.status,[action.id]:action.previous},history:journey.history.slice(0,-1)} : journey;
}
export function fallbackOrigin(journey) {
  const last = [...journey.history].reverse().find(a=>journey.status[a.id]==='visited');
  return last ? journey.stops.find(p=>p.id===last.id) || journey.start : journey.start;
}
// Persist only stop IDs, user status/history and planned endpoint coordinates.
// Never store live GPS, names, reviews, photos or route polylines.
export function serialise(journey) {
  return JSON.stringify({ version:1, createdAt:journey.createdAt, expiresAt:journey.expiresAt,
    start:point(journey.start), end:point(journey.end), travelMode:journey.travelMode,
    stops:journey.stops.map(p=>({id:p.id})), status:journey.status, history:journey.history });
}
export function parseSaved(raw, now=Date.now()) {
  try {
    const j=JSON.parse(raw);
    if (!j || j.version!==1 || !Number.isFinite(j.createdAt) || j.expiresAt!==j.createdAt+TTL ||
      j.createdAt>now || now>=j.expiresAt || !point(j.start) || !point(j.end) || !MODES.includes(j.travelMode) ||
      !Array.isArray(j.stops) || j.stops.length<1 || j.stops.length>4 || !Array.isArray(j.history)) return null;
    const ids=j.stops.map(p=>p.id);
    if (new Set(ids).size!==ids.length || ids.some(id=>typeof id!=='string' ||
      !/^(google-[\w-]{1,250}|foodkindl-\d{1,18})$/.test(id) || !VALID_STATES.includes(j.status?.[id]))) return null;
    const replay=Object.fromEntries(ids.map(id=>[id,'pending']));
    for (const a of j.history) {
      if (!ids.includes(a.id) || a.previous!=='pending' || !['visited','skipped'].includes(a.to) || replay[a.id]!=='pending') return null;
      replay[a.id]=a.to;
    }
    if (ids.some(id=>replay[id]!==j.status[id])) return null;
    return j;
  } catch { return null; }
}
export function readSaved() {
  try {
    const raw=localStorage.getItem(STORAGE_KEY);
    const j=parseSaved(raw);
    if (raw && !j) localStorage.removeItem(STORAGE_KEY);
    return j;
  } catch { return null; }
}
export function saveJourney(journey) {
  try { localStorage.setItem(STORAGE_KEY, serialise(journey)); return true; } catch { return false; }
}
export function clearSaved() { try { localStorage.removeItem(STORAGE_KEY); } catch {} }
