import { STOPS, CHECKED } from './data.js';

const $ = (s) => document.querySelector(s);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('i95.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('i95.' + k, JSON.stringify(v)); } catch {} },
};
// Google bills this lookup after 1,000 a month per account. Two phones share one key, so each gets just under half.
const MONTHLY_CAP = 475;
const STALE_MS = 3 * 60e3;

const state = { dir: store.get('dir', 'S'), pos: null, locMsg: 'Finding your location…', routes: {}, live: {}, busy: false };

/* ---------- small helpers ---------- */
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const miles = (m) => m / 1609.344;
const fmtMi = (mi) => (mi < 10 ? mi.toFixed(1) : Math.round(mi)) + ' mi';
const fmtDur = (s) => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}`; };
const crow = (a, b) => {
  const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(x));
};
const shown = () => STOPS.filter((s) => state.dir === 'A' || s.dir.includes(state.dir));
const ago = (t) => { const m = Math.round((Date.now() - t) / 60e3); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hr ago` : `${Math.round(m / 1440)} days ago`; };

/* ---------- food hours, always in New Jersey time ---------- */
function njNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), hour: +p.hour + p.minute / 60 };
}
const clock = (h) => h === 24 || h === 0 ? 'midnight' : h === 12 ? 'noon' : `${Math.floor(h) % 12 || 12}${h % 1 ? ':30' : ''} ${h < 12 ? 'AM' : 'PM'}`;
function foodStatus(item, now = njNow()) {
  const h = item.hours?.[now.day];
  if (h === null) return { open: false, text: 'Closed today' };
  if (!h) return { open: null, text: 'Hours not listed' };
  if (h[0] === 0 && h[1] === 24) return { open: true, text: 'Open 24 hours' };
  return { open: now.hour >= h[0] && now.hour < h[1], text: `${clock(h[0])} – ${clock(h[1])}` };
}

/* ---------- driving distance (OSRM, OpenStreetMap roads) ---------- */
let routedFrom = null;
async function loadRoutes() {
  if (!state.pos || (routedFrom && crow(routedFrom, state.pos) < 0.5)) return;
  const from = state.pos;
  const pts = [from, ...STOPS].map((p) => `${p.lon.toFixed(5)},${p.lat.toFixed(5)}`).join(';');
  try {
    const r = await fetch(`https://router.project-osrm.org/table/v1/driving/${pts}?sources=0&annotations=distance,duration`, { signal: AbortSignal.timeout(12000) });
    const j = await r.json();
    if (j.code !== 'Ok') throw new Error(j.code);
    STOPS.forEach((s, i) => { const d = j.distances[0][i + 1]; state.routes[s.id] = d == null ? null : { mi: miles(d), sec: j.durations[0][i + 1] }; });
    routedFrom = from;
  } catch {
    state.routes = {}; routedFrom = null; // cards fall back to a labelled straight-line figure
  }
}

function locate() {
  return new Promise((done) => {
    if (!navigator.geolocation) { state.locMsg = "This browser can't share your location."; return done(); }
    navigator.geolocation.getCurrentPosition(
      (p) => { state.pos = { lat: p.coords.latitude, lon: p.coords.longitude }; state.locMsg = ''; done(); },
      (e) => { if (!state.pos) state.locMsg = e.code === 1 ? 'Location is off, so stops are in road order. Allow location for this site to see driving distance.' : "Couldn't get your location. Tap Refresh to try again."; done(); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  });
}

/* ---------- live status (Google Places) ---------- */
const NAMES = { EV_CONNECTOR_TYPE_CCS_COMBO_1: 'CCS', EV_CONNECTOR_TYPE_NACS: 'NACS', EV_CONNECTOR_TYPE_TESLA: 'NACS', EV_CONNECTOR_TYPE_CHADEMO: 'CHAdeMO', EV_CONNECTOR_TYPE_J1772: 'J1772' };
const monthKey = () => new Date().toISOString().slice(0, 7);
const used = () => { const u = store.get('used', {}); return u.month === monthKey() ? u.n : 0; };

function parseLive(opts) {
  const types = {};
  let updated = 0;
  for (const a of opts?.connectorAggregation ?? []) {
    const t = (types[NAMES[a.type] ?? 'Other'] ??= { count: 0, free: 0, down: 0, known: true, kw: 0 });
    t.count += a.count ?? 0;
    t.kw = Math.max(t.kw, a.maxChargeRateKw ?? 0);
    if (a.availableCount == null) t.known = false; else t.free += a.availableCount;
    t.down += a.outOfServiceCount ?? 0;
    if (a.availabilityLastUpdateTime) updated = Math.max(updated, Date.parse(a.availabilityLastUpdateTime));
  }
  return { types, updated };
}

async function loadLive(force) {
  const key = store.get('key', '');
  if (!key) return;
  // Tesla-only stalls have no place ID here, so they never cost a lookup.
  const due = shown().flatMap((s) => s.chargers).filter((c) => c.place && (force || !state.live[c.place]?.at || Date.now() - state.live[c.place].at > STALE_MS));
  await Promise.all(due.map(async (c) => {
    if (used() >= MONTHLY_CAP) { state.live[c.place] = { error: 'Paused until next month to stay in the free tier' }; return; }
    store.set('used', { month: monthKey(), n: used() + 1 });
    try {
      const r = await fetch(`https://places.googleapis.com/v1/places/${c.place}`, { headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'evChargeOptions' }, signal: AbortSignal.timeout(12000) });
      const j = await r.json();
      if (!r.ok) throw Object.assign(new Error(j.error?.message ?? 'Request failed'), { google: true });
      state.live[c.place] = { ...parseLive(j.evChargeOptions), at: Date.now() };
    } catch (e) {
      state.live[c.place] = { error: e.google ? 'Google rejected the request' : "Couldn't reach Google", detail: e.google ? e.message : '' };
    }
  }));
}

/* ---------- drawing ---------- */
function chargerBlock(s, c) {
  const box = el('div', 'live'), L = state.live[c.place];
  if (s.chargers.length > 1) box.append(el('h3', '', c.op));
  if (c.teslaOnly) { box.append(el('p', 'nolive', `${c.teslaOnly} stalls, listed as Tesla cars only.`)); return box; }
  const plain = (msg) => { box.append(el('p', 'nolive', msg)); };
  const size = s.stalls ? `${s.stalls} stalls. ` : '';
  if (!store.get('key', '')) { plain(size + 'Live status needs a Google key.'); return box; }
  if (!L) { plain(size + 'Checking…'); return box; }
  if (L.error) { plain(size + L.error + '.'); return box; }
  const rows = Object.entries(L.types);
  if (!rows.some(([, t]) => t.known)) { plain(size + 'Google has no live status for this one right now.'); return box; }
  const line = el('div', 'plugs');
  for (const [name, t] of rows) {
    const c = el('div', 'plug ' + (!t.known ? 'unk' : t.free ? 'ok' : 'full'));
    c.append(el('b', '', t.known ? t.free : '–'), el('span', '', t.known ? `of ${t.count} ${name} free` : `${t.count} ${name}, status unknown`));
    if (t.down) c.append(el('i', '', `${t.down} out of service`));
    line.append(c);
  }
  box.append(line);
  const kw = Math.max(...rows.map(([, t]) => t.kw));
  box.append(el('p', 'meta', [kw ? `Up to ${kw} kW` : '', L.updated ? `status from ${ago(L.updated)}` : 'status time not given'].filter(Boolean).join(', ')));
  return box;
}

function card(s) {
  const c = el('article', 'stop'); c.dataset.id = s.id;
  const mm = el('div', 'mm'); mm.append(el('small', '', s.state + ' MILE'), el('strong', '', String(s.mp)));
  const head = el('div', 'head'), who = el('div', 'who');
  const title = el('h2', '', s.name);
  if (s.food.some((x) => x.name === 'Shake Shack')) {
    const b = el('span', 'burger', '🍔'); b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'Has a Shake Shack'); b.title = 'Has a Shake Shack';
    title.append(' ', b);
  }
  who.append(title, el('p', 'meta', `${s.dir === 'NS' ? 'Both directions' : s.dir === 'N' ? 'Northbound' : 'Southbound'}, ${s.town}`));
  const dist = el('div', 'dist'), r = state.routes[s.id];
  if (r) dist.append(el('strong', '', fmtMi(r.mi)), el('span', '', fmtDur(r.sec)));
  else if (state.pos) dist.append(el('strong', '', '~' + fmtMi(crow(state.pos, s))), el('span', '', 'straight line'));
  head.append(mm, who, dist);
  c.append(head, ...s.chargers.map((x) => chargerBlock(s, x)));
  if (s.note) c.append(el('p', 'note', s.note));

  const d = el('details', 'food'), sum = el('summary'), names = el('span', 'names'), now = njNow();
  s.food.forEach((x) => { const st = foodStatus(x, now); names.append(el('span', (st.open === false ? 'shut ' : '') + (x.minor ? 'minor' : ''), x.name + (st.open === false ? ' (closed)' : ''))); });
  sum.append(names, el('span', 'more', 'Hours'));
  const ul = el('ul');
  s.food.forEach((x) => { const li = el('li'); li.append(el('span', '', x.name), el('span', 'meta', foodStatus(x, now).text)); ul.append(li); });
  if (s.foodNote) ul.append(el('li', 'meta', s.foodNote));
  d.append(sum, ul); c.append(d);

  const go = el('a', 'go', 'Directions');
  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  go.href = apple ? `https://maps.apple.com/?daddr=${s.lat},${s.lon}&dirflg=d` : `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}&destination_place_id=${s.chargers[0].place}`;
  go.target = '_blank'; go.rel = 'noopener'; go.setAttribute('aria-label', `Directions to ${s.name}`);
  c.append(go);
  return c;
}

function render() {
  const openIds = new Set([...document.querySelectorAll('.stop details[open]')].map((d) => d.closest('.stop').dataset.id));
  document.querySelectorAll('[data-dir]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.dir === state.dir));
  const dist = (s) => state.routes[s.id]?.mi ?? crow(state.pos, s);
  const list = shown().sort((a, b) => state.pos ? dist(a) - dist(b) : (STOPS.indexOf(a) - STOPS.indexOf(b)) * (state.dir === 'N' ? -1 : 1));
  $('#list').replaceChildren(...list.map(card));
  openIds.forEach((id) => { const d = document.querySelector(`[data-id="${id}"] details`); if (d) d.open = true; });
  $('#loc').textContent = state.locMsg; $('#loc').hidden = !state.locMsg;
  $('#setup').hidden = !!store.get('key', '');
  const err = Object.values(state.live).find((l) => l.detail);
  $('#err').textContent = err ? `Google says: ${err.detail}` : ''; $('#err').hidden = !err;
  $('#refresh').disabled = state.busy; $('#refresh').textContent = state.busy ? 'Checking…' : 'Refresh';
  $('#usage').textContent = `${used()} of ${MONTHLY_CAP} lookups used on this device this month.`;
}

async function refresh(force = false) {
  if (state.busy) return;
  state.busy = true; render();
  await Promise.all([loadLive(force).then(render), locate().then(() => { render(); return loadRoutes(); }).then(render)]);
  state.busy = false; render();
}

/* ---------- wiring ---------- */
document.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', async () => { state.dir = b.dataset.dir; store.set('dir', state.dir); render(); await loadLive(); render(); }));
$('#refresh').addEventListener('click', () => refresh(true));
document.querySelectorAll('.opensettings').forEach((b) => b.addEventListener('click', () => { $('#key').value = store.get('key', ''); $('#settings').showModal(); }));
$('#site').textContent = location.origin + '/*';
$('#checked').textContent = CHECKED;
$('#settings form').addEventListener('submit', (e) => {
  if (e.submitter?.value !== 'save') return;
  store.set('key', $('#key').value.trim()); state.live = {}; render(); loadLive(true).then(render);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
refresh();
