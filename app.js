'use strict';

/* =========================================================
   Zoner — line up time zones, find a call time that works.
   All conversions go through Intl, so DST / BST / etc. are
   resolved for the exact date you're looking at.
   ========================================================= */

const MAX_ZONES = 6;
const MIN = 60e3, STEP = 15 * MIN, HOUR = 60 * MIN, DAY = 24 * HOUR;
const SLOTS = DAY / STEP; // 96
const STORE = 'zoner:v1';

// [display name, IANA zone, region/country, extra search keywords]
const PLACES = [
  ['Bangkok', 'Asia/Bangkok', 'Thailand', 'ict chiang mai phuket'],
  ['Chiang Mai', 'Asia/Bangkok', 'Thailand', ''],
  ['Phuket', 'Asia/Bangkok', 'Thailand', ''],
  ['London', 'Europe/London', 'United Kingdom', 'uk england britain gmt bst'],
  ['Manchester', 'Europe/London', 'United Kingdom', 'uk england'],
  ['Edinburgh', 'Europe/London', 'United Kingdom', 'uk scotland'],
  ['Dublin', 'Europe/Dublin', 'Ireland', ''],
  ['New York', 'America/New_York', 'United States', 'usa us nyc eastern est edt'],
  ['Washington, D.C.', 'America/New_York', 'United States', 'usa us dc eastern'],
  ['Boston', 'America/New_York', 'United States', 'usa us eastern'],
  ['Miami', 'America/New_York', 'United States', 'usa us florida eastern'],
  ['Atlanta', 'America/New_York', 'United States', 'usa us georgia eastern'],
  ['Toronto', 'America/Toronto', 'Canada', 'eastern'],
  ['Montreal', 'America/Toronto', 'Canada', 'eastern'],
  ['Chicago', 'America/Chicago', 'United States', 'usa us central cst cdt'],
  ['Dallas', 'America/Chicago', 'United States', 'usa us texas central'],
  ['Houston', 'America/Chicago', 'United States', 'usa us texas central'],
  ['Austin', 'America/Chicago', 'United States', 'usa us texas central'],
  ['Mexico City', 'America/Mexico_City', 'Mexico', ''],
  ['Denver', 'America/Denver', 'United States', 'usa us colorado mountain mst mdt'],
  ['Phoenix', 'America/Phoenix', 'United States', 'usa us arizona mountain'],
  ['Los Angeles', 'America/Los_Angeles', 'United States', 'usa us california la pacific pst pdt'],
  ['San Francisco', 'America/Los_Angeles', 'United States', 'usa us california sf bay area pacific pst pdt'],
  ['San Diego', 'America/Los_Angeles', 'United States', 'usa us california pacific'],
  ['Seattle', 'America/Los_Angeles', 'United States', 'usa us washington pacific'],
  ['Portland', 'America/Los_Angeles', 'United States', 'usa us oregon pacific'],
  ['Las Vegas', 'America/Los_Angeles', 'United States', 'usa us nevada pacific'],
  ['Vancouver', 'America/Vancouver', 'Canada', 'pacific'],
  ['Anchorage', 'America/Anchorage', 'United States', 'usa us alaska'],
  ['Honolulu', 'Pacific/Honolulu', 'United States', 'usa us hawaii hst'],
  ['São Paulo', 'America/Sao_Paulo', 'Brazil', 'sao paulo'],
  ['Rio de Janeiro', 'America/Sao_Paulo', 'Brazil', ''],
  ['Buenos Aires', 'America/Argentina/Buenos_Aires', 'Argentina', ''],
  ['Bogotá', 'America/Bogota', 'Colombia', ''],
  ['Lima', 'America/Lima', 'Peru', ''],
  ['Santiago', 'America/Santiago', 'Chile', ''],
  ['Lisbon', 'Europe/Lisbon', 'Portugal', ''],
  ['Paris', 'Europe/Paris', 'France', 'cet cest'],
  ['Berlin', 'Europe/Berlin', 'Germany', 'cet cest'],
  ['Amsterdam', 'Europe/Amsterdam', 'Netherlands', 'cet'],
  ['Brussels', 'Europe/Brussels', 'Belgium', 'cet'],
  ['Madrid', 'Europe/Madrid', 'Spain', 'cet'],
  ['Barcelona', 'Europe/Madrid', 'Spain', 'cet'],
  ['Rome', 'Europe/Rome', 'Italy', 'cet'],
  ['Milan', 'Europe/Rome', 'Italy', 'cet'],
  ['Zurich', 'Europe/Zurich', 'Switzerland', 'cet'],
  ['Geneva', 'Europe/Zurich', 'Switzerland', 'cet'],
  ['Vienna', 'Europe/Vienna', 'Austria', 'cet'],
  ['Copenhagen', 'Europe/Copenhagen', 'Denmark', 'cet'],
  ['Stockholm', 'Europe/Stockholm', 'Sweden', 'cet'],
  ['Oslo', 'Europe/Oslo', 'Norway', 'cet'],
  ['Warsaw', 'Europe/Warsaw', 'Poland', 'cet'],
  ['Prague', 'Europe/Prague', 'Czechia', 'cet'],
  ['Athens', 'Europe/Athens', 'Greece', 'eet'],
  ['Helsinki', 'Europe/Helsinki', 'Finland', 'eet'],
  ['Istanbul', 'Europe/Istanbul', 'Türkiye', 'turkey'],
  ['Kyiv', 'Europe/Kyiv', 'Ukraine', 'kiev'],
  ['Moscow', 'Europe/Moscow', 'Russia', 'msk'],
  ['Cairo', 'Africa/Cairo', 'Egypt', ''],
  ['Lagos', 'Africa/Lagos', 'Nigeria', 'wat'],
  ['Nairobi', 'Africa/Nairobi', 'Kenya', 'eat'],
  ['Johannesburg', 'Africa/Johannesburg', 'South Africa', 'sast'],
  ['Cape Town', 'Africa/Johannesburg', 'South Africa', 'sast'],
  ['Tel Aviv', 'Asia/Jerusalem', 'Israel', ''],
  ['Dubai', 'Asia/Dubai', 'United Arab Emirates', 'uae gst'],
  ['Abu Dhabi', 'Asia/Dubai', 'United Arab Emirates', 'uae'],
  ['Riyadh', 'Asia/Riyadh', 'Saudi Arabia', ''],
  ['Karachi', 'Asia/Karachi', 'Pakistan', ''],
  ['Mumbai', 'Asia/Kolkata', 'India', 'ist bombay'],
  ['Delhi', 'Asia/Kolkata', 'India', 'ist new delhi'],
  ['Bangalore', 'Asia/Kolkata', 'India', 'ist bengaluru'],
  ['Kathmandu', 'Asia/Kathmandu', 'Nepal', ''],
  ['Dhaka', 'Asia/Dhaka', 'Bangladesh', ''],
  ['Yangon', 'Asia/Yangon', 'Myanmar', 'rangoon'],
  ['Ho Chi Minh City', 'Asia/Ho_Chi_Minh', 'Vietnam', 'saigon'],
  ['Hanoi', 'Asia/Ho_Chi_Minh', 'Vietnam', ''],
  ['Phnom Penh', 'Asia/Phnom_Penh', 'Cambodia', ''],
  ['Jakarta', 'Asia/Jakarta', 'Indonesia', 'wib'],
  ['Bali', 'Asia/Makassar', 'Indonesia', 'denpasar wita'],
  ['Kuala Lumpur', 'Asia/Kuala_Lumpur', 'Malaysia', ''],
  ['Singapore', 'Asia/Singapore', 'Singapore', 'sgt'],
  ['Manila', 'Asia/Manila', 'Philippines', ''],
  ['Hong Kong', 'Asia/Hong_Kong', 'China', 'hkt'],
  ['Shanghai', 'Asia/Shanghai', 'China', 'cst'],
  ['Beijing', 'Asia/Shanghai', 'China', 'cst'],
  ['Shenzhen', 'Asia/Shanghai', 'China', ''],
  ['Taipei', 'Asia/Taipei', 'Taiwan', ''],
  ['Seoul', 'Asia/Seoul', 'South Korea', 'kst'],
  ['Tokyo', 'Asia/Tokyo', 'Japan', 'jst'],
  ['Perth', 'Australia/Perth', 'Australia', 'awst'],
  ['Adelaide', 'Australia/Adelaide', 'Australia', 'acst'],
  ['Brisbane', 'Australia/Brisbane', 'Australia', 'aest'],
  ['Sydney', 'Australia/Sydney', 'Australia', 'aest aedt'],
  ['Melbourne', 'Australia/Melbourne', 'Australia', 'aest aedt'],
  ['Auckland', 'Pacific/Auckland', 'New Zealand', 'nzst nzdt'],
  ['UTC', 'UTC', 'Coordinated Universal Time', 'gmt zulu z'],
];

/* ---------------- time math ---------------- */

const fmtCache = new Map();
function partsFmt(tz) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23',
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short',
    });
    fmtCache.set(tz, f);
  }
  return f;
}

/** Wall-clock parts of instant `ms` in zone `tz`. */
function parts(tz, ms) {
  const o = {};
  for (const p of partsFmt(tz).formatToParts(ms)) {
    if (p.type === 'weekday') o.weekday = p.value;
    else if (p.type !== 'literal') o[p.type] = +p.value;
  }
  if (o.hour === 24) o.hour = 0;
  return o;
}

/** UTC offset of `tz` at instant `ms`, in minutes. */
function offsetMin(tz, ms) {
  const p = parts(tz, ms);
  const asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUTC - Math.floor(ms / 1000) * 1000) / MIN);
}

/** Instant for wall-clock y-m-d h:mi in `tz`. */
function zonedToUtc(tz, y, m, d, h = 0, mi = 0) {
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const off1 = offsetMin(tz, guess - offsetMin(tz, guess) * MIN);
  let t = guess - off1 * MIN;
  const off2 = offsetMin(tz, t);
  if (off2 !== off1) t = guess - off2 * MIN;
  return t;
}

function isValidTz(tz) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
}

const abbrCache = new Map();
function tzAbbr(tz, ms) {
  const key = tz + '|' + offsetMin(tz, ms);
  if (abbrCache.has(key)) return abbrCache.get(key);
  let out = '';
  for (const loc of ['en-US', 'en-GB']) {
    try {
      const p = new Intl.DateTimeFormat(loc, { timeZone: tz, timeZoneName: 'short' })
        .formatToParts(ms).find(x => x.type === 'timeZoneName');
      if (p && !/^(GMT|UTC)[+\-−]/.test(p.value)) { out = p.value; break; }
    } catch { /* ignore */ }
  }
  abbrCache.set(key, out);
  return out;
}

function fmtOffset(min) {
  if (min === 0) return 'UTC';
  const s = min < 0 ? '−' : '+';
  const a = Math.abs(min), h = Math.floor(a / 60), m = a % 60;
  return `UTC${s}${h}${m ? ':' + String(m).padStart(2, '0') : ''}`;
}

function fmtDiff(min) {
  if (min === 0) return 'same time';
  const s = min < 0 ? '−' : '+';
  const a = Math.abs(min), h = Math.floor(a / 60), m = a % 60;
  return `${s}${h}h${m ? ' ' + m + 'm' : ''}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fmtDate(p) { return `${p.weekday} ${p.day} ${MONTHS[p.month - 1]}`; }

function fmtClock(h, mi, { compact = false } = {}) {
  const mm = String(mi).padStart(2, '0');
  if (!state.h12) return { main: `${String(h).padStart(2, '0')}:${mm}`, suffix: '' };
  const suffix = h < 12 ? 'am' : 'pm';
  const hh = h % 12 || 12;
  if (compact && mi === 0) return { main: `${hh}`, suffix };
  return { main: `${hh}:${mm}`, suffix };
}
function clockText(h, mi, opts) { const c = fmtClock(h, mi, opts); return c.suffix ? `${c.main} ${c.suffix}` : c.main; }
function hourLabel(h) {
  if (!state.h12) return String(h).padStart(2, '0');
  return `${h % 12 || 12}${h < 12 ? 'a' : 'p'}`;
}

function dayNum(p) { return Date.UTC(p.year, p.month - 1, p.day) / DAY; }

/* ---------------- state ---------------- */

const sysTz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } })();
const prefers12 = (() => {
  try {
    const hc = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle;
    return hc ? (hc === 'h12' || hc === 'h11') : true;
  } catch { return true; }
})();

function labelFor(tz) {
  const hit = PLACES.find(p => p[1] === tz);
  return hit ? hit[0] : tz.split('/').pop().replace(/_/g, ' ');
}

function defaultZones() {
  const zs = [{ tz: sysTz, label: labelFor(sysTz) }];
  for (const tz of ['Europe/London', 'America/New_York']) {
    if (tz !== sysTz) zs.push({ tz, label: labelFor(tz) });
  }
  return zs;
}

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    if (s && typeof s === 'object') return s;
  } catch { /* storage unavailable */ }
  return {};
}
function saveState() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* ignore */ }
}

const state = Object.assign(
  { zones: null, h12: prefers12, ideal: [9, 18], ok: [5, 22], duration: 60 },
  loadState()
);
state.zones = (Array.isArray(state.zones) ? state.zones : []).filter(z => z && isValidTz(z.tz)).slice(0, MAX_ZONES);
if (!state.zones.length) state.zones = defaultZones();

const view = { y: 0, m: 0, d: 0, idx: 0, editIdx: -1 };
const homeTz = () => state.zones[0].tz;
const dayStart = () => zonedToUtc(homeTz(), view.y, view.m, view.d);
const cursorMs = () => dayStart() + view.idx * STEP;

function setDay(y, m, d) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  view.y = dt.getUTCFullYear(); view.m = dt.getUTCMonth() + 1; view.d = dt.getUTCDate();
}

/** Put the view on the home-zone day containing instant `ms`, cursor at `ms`. */
function focusInstant(ms) {
  const p = parts(homeTz(), ms);
  setDay(p.year, p.month, p.day);
  view.idx = clampIdx(Math.round((ms - dayStart()) / STEP));
}
const clampIdx = i => Math.max(0, Math.min(SLOTS - 1, i));

/* ---------------- comfort model ---------------- */

/** Comfort class at a local fractional hour. */
function classAt(h) {
  if (h >= state.ideal[0] && h < state.ideal[1]) return 'ideal';
  if (h >= state.ok[0] && h < state.ok[1]) return 'ok';
  return 'night';
}
const RANK = { ideal: 0, ok: 1, night: 2 };

/** Pain of a call from local hour h0 to h1 (h1 may exceed 24). 0 = inside working hours. ≥100 = outside acceptable. */
function pain(h0, h1) {
  const [is, ie] = state.ideal, [os, oe] = state.ok;
  if (h0 >= is && h1 <= ie) return 0;
  if (h0 >= os && h1 <= oe) return Math.max(0, is - h0) + Math.max(0, h1 - ie);
  return 100 + Math.max(0, os - h0) + Math.max(0, h1 - oe);
}

/** Per-slot local info for every zone across the viewed day. */
function buildGrid() {
  const start = dayStart();
  return state.zones.map(z => {
    const rows = new Array(SLOTS);
    let off = offsetMin(z.tz, start);
    for (let s = 0; s < SLOTS; s++) {
      const t = start + s * STEP;
      // Offsets only change at DST transitions; re-check every hour.
      if (s % 4 === 0) off = offsetMin(z.tz, t);
      const local = new Date(t + off * MIN);
      const h = local.getUTCHours(), mi = local.getUTCMinutes();
      rows[s] = {
        h, mi, frac: h + mi / 60,
        dayNum: Math.floor((t + off * MIN) / DAY),
        weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][local.getUTCDay()],
        cls: classAt(h + mi / 60),
      };
    }
    return rows;
  });
}

function bestTimes(grid) {
  const n = state.zones.length;
  const durH = state.duration / 60;
  const durSlots = Math.round(state.duration / 15);
  const cand = [];
  for (let s = 0; s < SLOTS; s++) {
    const pains = [];
    for (let z = 0; z < n; z++) {
      const r = grid[z][s];
      pains.push(pain(r.frac, r.frac + durH));
    }
    const max = Math.max(...pains), sum = pains.reduce((a, b) => a + b, 0);
    cand.push({ s, pains, max, sum, ok: max < 100 });
  }
  const better = (a, b) => a.max - b.max || a.sum - b.sum || a.s - b.s;

  // Group contiguous feasible starts into windows; keep the best start of each.
  const windows = [];
  let cur = null;
  for (const c of cand) {
    if (c.ok) {
      if (!cur) { cur = { from: c.s, to: c.s, best: c }; windows.push(cur); }
      else { cur.to = c.s; if (better(c, cur.best) < 0) cur.best = c; }
    } else cur = null;
  }
  // A window touching both ends of the day is one window across midnight.
  if (windows.length > 1 && windows[0].from === 0 && windows.at(-1).to === SLOTS - 1) {
    const last = windows.pop();
    if (better(last.best, windows[0].best) < 0) windows[0].best = last.best;
    windows[0].wrapFrom = last.from;
  }
  windows.forEach(w => { w.endSlot = w.to + durSlots; });
  windows.sort((a, b) => better(a.best, b.best));
  const fallback = windows.length ? null : cand.slice().sort(better)[0];
  return { windows: windows.slice(0, 4), fallback };
}

function dstNote(tz) {
  // Look ahead ~6 weeks from the viewed day for a clock change.
  const start = dayStart();
  const off0 = offsetMin(tz, start);
  for (let k = 1; k <= 42; k++) {
    const t = start + k * DAY;
    const off = offsetMin(tz, t);
    if (off !== off0) {
      let lo = t - DAY, hi = t;
      while (hi - lo > MIN) { const mid = Math.floor((lo + hi) / 2); if (offsetMin(tz, mid) === off0) lo = mid; else hi = mid; }
      const p = parts(tz, hi);
      const delta = off - off0;
      const dir = delta > 0 ? 'forward' : 'back';
      const amt = Math.abs(delta) % 60 ? `${Math.abs(delta)}m` : `${Math.abs(delta) / 60}h`;
      return `Clocks go ${dir} ${amt} on <b>${fmtDate(p)}</b>`;
    }
  }
  return '';
}

/* ---------------- DOM ---------------- */

const $ = (s, r = document) => r.querySelector(s);
const rowsEl = $('#rows');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const list = a => a.length <= 2 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

let grid = [];

/** Home stays first; everyone else runs west → east by UTC offset on the viewed day.
    Array sort is stable, so places on the same offset keep the order they were added. */
function sortZones() {
  const t = dayStart() + 12 * HOUR;
  const before = state.zones.map(z => z.tz + z.label).join();
  const [home, ...rest] = state.zones;
  rest.sort((a, b) => offsetMin(a.tz, t) - offsetMin(b.tz, t));
  state.zones = [home, ...rest];
  if (state.zones.map(z => z.tz + z.label).join() !== before) {
    view.editIdx = -1;
    saveState();
  }
}

function render() {
  sortZones();
  grid = buildGrid();
  renderDate();
  renderRows();
  renderSuggestions();
  renderCursor();
  const full = state.zones.length >= MAX_ZONES;
  $('#addBtn').disabled = full;
  $('#addBtn').textContent = full ? `Up to ${MAX_ZONES} places` : '+ Add place';
}

function renderDate() {
  const p = parts(homeTz(), dayStart() + 12 * HOUR);
  const today = parts(homeTz(), Date.now());
  const diff = dayNum(p) - dayNum(today);
  const rel = diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : diff === -1 ? 'Yesterday' : '';
  $('#dateText').innerHTML = `${p.weekday} ${p.day} ${MONTHS[p.month - 1]}${p.year !== today.year ? ' ' + p.year : ''}${rel ? ` <span class="rel">· ${rel}</span>` : ''}`;
  $('#dateInput').value = `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

function bandHTML(rows, every) {
  let html = '';
  let runStart = 0;
  for (let s = 1; s <= SLOTS; s++) {
    if (s === SLOTS || rows[s].cls !== rows[runStart].cls) {
      html += `<i class="sg ${rows[runStart].cls}" style="left:${runStart / SLOTS * 100}%;width:${(s - runStart) / SLOTS * 100}%"></i>`;
      runStart = s;
    }
  }
  for (let s = 0; s < SLOTS; s++) {
    const r = rows[s];
    if (r.mi !== 0) continue;
    const isMid = r.h === 0 && s > 0;
    if (!isMid && (r.h % every !== 0 || s === 0)) continue;
    const left = s / SLOTS * 100;
    if (left > 96) continue;
    html += `<span class="hl ${r.cls}${isMid ? ' midnight' : ''}" style="left:${left}%">${isMid ? r.weekday : hourLabel(r.h)}</span>`;
  }
  const now = Date.now(), start = dayStart();
  if (now >= start && now < start + DAY) html += `<span class="now-dot" style="left:${(now - start) / DAY * 100}%" title="Now"></span>`;
  return html + '<span class="cur"></span>';
}

function renderRows() {
  const width = rowsEl.clientWidth || 340;
  const every = width >= 620 ? 2 : 3;
  rowsEl.innerHTML = state.zones.map((z, i) => {
    const note = dstNote(z.tz);
    const editor = view.editIdx === i ? `
      <div class="editor">
        <input class="rename" data-i="${i}" value="${esc(z.label)}" aria-label="Name" maxlength="40" enterkeyhint="done">
        ${i > 0 ? `<button type="button" data-act="home" data-i="${i}">Make home</button>` : ''}
        ${state.zones.length > 1 ? `<button type="button" class="danger" data-act="remove" data-i="${i}">Remove</button>` : ''}
        <button type="button" class="done" data-act="done">Done</button>
      </div>` : '';
    return `
    <div class="zone" data-i="${i}">
      <div class="zone-slide">
        <div class="zone-head">
          <div class="zone-id">
            <div class="name-line">
              <button class="name-btn" type="button" data-act="edit" data-i="${i}">${esc(z.label)}</button>
              ${state.zones.length > 1 ? `<button class="x" type="button" data-act="remove" data-i="${i}" aria-label="Remove ${esc(z.label)}">×</button>` : ''}
            </div>
            <div class="meta"></div>
          </div>
          <div class="zone-time"><div class="t"></div><div class="d"></div></div>
        </div>
        ${editor}
        <div class="band" data-band>${bandHTML(grid[i], every)}</div>
        ${note ? `<div class="dst-note">${note}</div>` : ''}
      </div>
    </div>`;
  }).join('');
}

function renderCursor() {
  const t = cursorMs();
  const home = homeTz();
  const homeOff = offsetMin(home, t);
  const homeDay = dayNum(parts(home, t));
  const left = view.idx / SLOTS * 100;
  const spanW = (state.duration / 15) / SLOTS;

  document.querySelectorAll('.band').forEach(b => {
    const c = b.querySelector('.cur');
    c.style.left = left + '%';
    c.style.setProperty('--w', (b.clientWidth * spanW) + 'px');
  });

  state.zones.forEach((z, i) => {
    const el = rowsEl.children[i];
    if (!el) return;
    const p = parts(z.tz, t);
    const off = offsetMin(z.tz, t);
    const c = fmtClock(p.hour, p.minute);
    $('.t', el).innerHTML = `${c.main}${c.suffix ? `<small>${c.suffix}</small>` : ''}`;
    const dd = dayNum(p) - homeDay;
    $('.d', el).textContent = dd ? `${p.weekday} ${p.day} ${MONTHS[p.month - 1]}` : '';
    const bits = [];
    if (i === 0) bits.push('Home');
    bits.push(tzAbbr(z.tz, t) || fmtOffset(off));
    if (i > 0) bits.push(fmtDiff(off - homeOff));
    $('.meta', el).textContent = bits.join(' · ');
  });

  document.querySelectorAll('.sug').forEach(b => b.classList.toggle('active', +b.dataset.s === view.idx));
  const nowIdx = Math.round((Date.now() - dayStart()) / STEP);
  $('#nowBtn').hidden = nowIdx === view.idx;
  updateCalendarLink();
}

function renderSuggestions() {
  const ol = $('#suggestions');
  const durLabel = { 30: '30 min', 45: '45 min', 60: '1 hour', 90: '1½ hours', 120: '2 hours' }[state.duration] || `${state.duration} min`;
  if (state.zones.length < 2) {
    $('#suggestSub').textContent = '';
    ol.innerHTML = `<li class="empty">Add another place to see times that work for everyone.</li>`;
    return;
  }
  const { windows, fallback } = bestTimes(grid);
  $('#suggestSub').textContent = `${durLabel} call`;

  const card = (c, w) => {
    const home = grid[0][c.s];
    const hc = fmtClock(home.h, home.mi);
    const others = state.zones.slice(1).map((z, k) => {
      const r = grid[k + 1][c.s];
      const dd = r.dayNum - home.dayNum;
      const day = dd ? ` ${r.weekday}` : '';
      return `<span><span class="who">${esc(z.label)}</span>${clockText(r.h, r.mi)}${day}</span> `;
    }).join('');

    // In words: who pays for this slot.
    const early = [], late = [], night = [];
    state.zones.forEach((z, i) => {
      const p = c.pains[i];
      if (!p) return;
      const who = i === 0 ? 'you' : z.label;
      if (p >= 100) night.push(who);
      else (grid[i][c.s].frac < state.ideal[0] ? early : late).push(who);
    });
    const bits = [];
    if (night.length) bits.push(`outside calling hours for ${list(night)}`);
    if (early.length) bits.push(`early for ${list(early)}`);
    if (late.length) bits.push(`late for ${list(late)}`);
    let note = bits.length ? bits.join(', ') : 'working hours for everyone';
    note = note[0].toUpperCase() + note.slice(1);
    if (w && (w.to > w.from || w.wrapFrom != null)) {
      const a = grid[0][w.wrapFrom ?? w.from];
      const e = parts(homeTz(), dayStart() + w.endSlot * STEP);
      note += ` · window ${clockText(a.h, a.mi)}–${clockText(e.hour, e.minute)}`;
    }
    return `<li><button class="sug" type="button" data-s="${c.s}">
      <span class="sug-time">${hc.main}${hc.suffix ? `<small>${hc.suffix}</small>` : ''}</span>
      <span class="sug-others">${others}</span>
      <span class="sug-note">${note}</span>
    </button></li>`;
  };

  if (windows.length) {
    ol.innerHTML = windows.map(w => card(w.best, w)).join('');
  } else {
    const [os, oe] = state.ok;
    ol.innerHTML = `<li class="empty">No ${durLabel} slot keeps everyone between ${clockText(os, 0)} and ${clockText(oe % 24, 0)}. Least painful:</li>` + card(fallback, null);
  }
}

/* ---------------- interactions ---------------- */

function setIdx(i, { wrap = false } = {}) {
  if (wrap && (i < 0 || i >= SLOTS)) {
    focusInstant(cursorMs() + (i - view.idx) * STEP);
    render();
    return;
  }
  const n = clampIdx(i);
  if (n === view.idx) return;
  view.idx = n;
  renderCursor();
}

function dismissHint() {
  if ($('#hint').hidden) return;
  $('#hint').hidden = true;
  try { localStorage.setItem(STORE + ':hinted', '1'); } catch { /* ignore */ }
}
try { $('#hint').hidden = !!localStorage.getItem(STORE + ':hinted'); } catch { $('#hint').hidden = false; }

// Scrub: drag or tap on any band. Horizontal drags scrub; vertical swipes scroll the page.
(() => {
  let a = null;
  const idxFromX = (band, x) => {
    const r = band.getBoundingClientRect();
    return Math.floor(((x - r.left) / r.width) * SLOTS);
  };
  document.addEventListener('pointerdown', e => {
    const band = e.target.closest('[data-band]');
    if (!band) return;
    a = { band, x: e.clientX, y: e.clientY, id: e.pointerId, on: e.pointerType === 'mouse' };
    if (a.on) { band.setPointerCapture(e.pointerId); setIdx(idxFromX(band, e.clientX)); dismissHint(); e.preventDefault(); }
  });
  document.addEventListener('pointermove', e => {
    if (!a || e.pointerId !== a.id) return;
    if (!a.on) {
      const dx = Math.abs(e.clientX - a.x), dy = Math.abs(e.clientY - a.y);
      if (dx > 4 && dx > dy) { a.on = true; dismissHint(); try { a.band.setPointerCapture(e.pointerId); } catch { /* */ } }
      else if (dy > 8) { a = null; return; }
    }
    if (a.on) setIdx(idxFromX(a.band, e.clientX));
  });
  const end = e => {
    if (!a || e.pointerId !== a.id) return;
    if (!a.on && e.type === 'pointerup') setIdx(idxFromX(a.band, e.clientX));
    a = null;
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
})();

// Swipe a row's header left to remove it (touch).
let swallowClick = false;
(() => {
  let s = null;
  rowsEl.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || state.zones.length < 2) return;
    const head = e.target.closest('.zone-head');
    if (!head || e.target.closest('input')) return;
    const zone = head.closest('.zone');
    s = { zone, slide: zone.firstElementChild, x: e.clientX, y: e.clientY, id: e.pointerId, dx: 0, on: false };
  });
  rowsEl.addEventListener('pointermove', e => {
    if (!s || e.pointerId !== s.id) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.on) {
      if (dx < -8 && Math.abs(dx) > Math.abs(dy)) {
        s.on = true;
        s.zone.classList.add('swiping');
        try { s.zone.setPointerCapture(e.pointerId); } catch { /* */ }
      } else if (Math.abs(dy) > 8 || dx > 8) { s = null; return; }
    }
    if (s.on) {
      s.dx = Math.min(0, dx);
      s.slide.style.transform = `translateX(${s.dx}px)`;
    }
  });
  const end = e => {
    if (!s || e.pointerId !== s.id) return;
    const { zone, slide, on, dx } = s;
    s = null;
    if (!on) return;
    swallowClick = true;
    setTimeout(() => { swallowClick = false; }, 300);
    slide.classList.add('snap');
    if (dx < -zone.clientWidth * 0.3 && e.type === 'pointerup') {
      slide.style.transform = 'translateX(-100%)';
      setTimeout(() => removeZone(+zone.dataset.i), 200);
    } else {
      slide.style.transform = '';
      setTimeout(() => { zone.classList.remove('swiping'); slide.classList.remove('snap'); }, 230);
    }
  };
  rowsEl.addEventListener('pointerup', end);
  rowsEl.addEventListener('pointercancel', end);
})();

function removeZone(i) {
  if (state.zones.length < 2) return;
  const t = cursorMs();
  const [z] = state.zones.splice(i, 1);
  view.editIdx = -1;
  saveState();
  if (i === 0) focusInstant(t);
  render();
  toast(`Removed ${z.label}`, 'Undo', () => {
    const t2 = cursorMs();
    state.zones.splice(Math.min(i, state.zones.length), 0, z);
    saveState();
    if (i === 0) focusInstant(t2);
    render();
  });
}

document.addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return;
  if (e.target.matches('input, select, textarea')) return;
  const step = e.shiftKey ? 4 : 1;
  if (e.key === 'ArrowRight') { setIdx(view.idx + step, { wrap: true }); dismissHint(); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { setIdx(view.idx - step, { wrap: true }); dismissHint(); e.preventDefault(); }
  else if (e.key === 'n' || e.key === 'N') goNow();
});

function shiftDay(delta) {
  const idx = view.idx;
  setDay(view.y, view.m, view.d + delta);
  view.idx = idx;
  render();
}
$('#prevDay').onclick = () => shiftDay(-1);
$('#nextDay').onclick = () => shiftDay(1);
$('#dateInput').addEventListener('change', e => {
  const [y, m, d] = e.target.value.split('-').map(Number);
  if (y && m && d) { setDay(y, m, d); render(); }
});

function goNow() { focusInstant(Math.round(Date.now() / STEP) * STEP); render(); }
$('#nowBtn').onclick = goNow;

function commitRename(input) {
  const i = +input.dataset.i;
  if (!state.zones[i]) return;
  state.zones[i].label = input.value.trim() || labelFor(state.zones[i].tz);
  saveState();
}

rowsEl.addEventListener('click', e => {
  if (swallowClick) { e.preventDefault(); return; }
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  const i = +b.dataset.i;
  const input = rowsEl.querySelector('.rename');
  if (input) commitRename(input);
  switch (b.dataset.act) {
    case 'remove': removeZone(i); break;
    case 'edit':
      view.editIdx = view.editIdx === i ? -1 : i;
      render();
      if (view.editIdx === i) { const r = rowsEl.querySelector('.rename'); r.focus(); r.select(); }
      break;
    case 'done': view.editIdx = -1; render(); break;
    case 'home': {
      const t = cursorMs();
      const [z] = state.zones.splice(i, 1);
      state.zones.unshift(z);
      view.editIdx = -1;
      saveState();
      focusInstant(t);
      render();
      break;
    }
  }
});
rowsEl.addEventListener('keydown', e => {
  if (!e.target.matches('.rename')) return;
  if (e.key === 'Enter' || e.key === 'Escape') {
    if (e.key === 'Enter') commitRename(e.target);
    view.editIdx = -1;
    render();
  }
});
rowsEl.addEventListener('change', e => { if (e.target.matches('.rename')) commitRename(e.target); });

$('#suggestions').addEventListener('click', e => {
  const b = e.target.closest('.sug');
  if (!b) return;
  setIdx(+b.dataset.s);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

let resizeT;
window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(render, 120); });

/* ---------------- search / add ---------------- */

const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let INDEX = null;
function buildIndex() {
  const out = [], seen = new Set();
  for (const [name, tz, region, kw] of PLACES) {
    if (!isValidTz(tz)) continue;
    out.push({ name, tz, region, hay: norm(`${name} ${region} ${kw} ${tz}`), n: norm(name) });
    seen.add(norm(name));
  }
  let ids = [];
  try { ids = Intl.supportedValuesOf('timeZone'); } catch { /* older browsers: curated list only */ }
  for (const id of ids) {
    const segs = id.split('/');
    if (segs.length < 2) continue;
    const name = segs.at(-1).replace(/_/g, ' ');
    if (seen.has(norm(name))) continue;
    const region = segs.slice(0, -1).join(' / ').replace(/_/g, ' ');
    out.push({ name, tz: id, region, hay: norm(`${name} ${region} ${id}`), n: norm(name) });
  }
  return out;
}

function search(q) {
  INDEX ||= buildIndex();
  q = norm(q.trim());
  if (!q) return INDEX.slice(0, 24);
  const res = [];
  for (const e of INDEX) {
    let score = -1;
    if (e.n.startsWith(q)) score = 0;
    else if (e.n.split(/[\s-]/).some(w => w.startsWith(q))) score = 1;
    else if (e.hay.split(/[\s/,]+/).some(w => w.startsWith(q))) score = 2;
    else if (e.hay.includes(q)) score = 3;
    if (score >= 0) res.push([score, e]);
  }
  res.sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name));
  return res.slice(0, 40).map(r => r[1]);
}

let results = [], sel = 0;
function renderResults() {
  const ul = $('#results');
  const now = Date.now();
  if (!results.length) { ul.innerHTML = `<li class="none">No matches. Try a nearby big city.</li>`; return; }
  ul.innerHTML = results.map((r, i) => {
    const p = parts(r.tz, now);
    return `<li class="${i === sel ? 'sel' : ''}"><button type="button" data-k="${i}">
      <span><div class="r-name">${esc(r.name)}</div><div class="r-region">${esc(r.region)}</div></span>
      <span class="r-time">${clockText(p.hour, p.minute)}<br><span class="r-region">${fmtOffset(offsetMin(r.tz, now))}</span></span>
    </button></li>`;
  }).join('');
}

function openAdd() {
  if (state.zones.length >= MAX_ZONES) return;
  const dlg = $('#addDialog');
  $('#searchInput').value = '';
  results = search(''); sel = 0; renderResults();
  dlg.showModal();
  setTimeout(() => $('#searchInput').focus(), 30);
}
function addPlace(r) {
  if (!r) return;
  state.zones.push({ tz: r.tz, label: r.name });
  saveState();
  $('#addDialog').close();
  render();
}
$('#addBtn').onclick = openAdd;
$('#searchInput').addEventListener('input', e => { results = search(e.target.value); sel = 0; renderResults(); });
$('#searchInput').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { sel = Math.min(results.length - 1, sel + 1); renderResults(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); renderResults(); e.preventDefault(); }
  else if (e.key === 'Enter') { e.preventDefault(); addPlace(results[sel]); }
});
$('#results').addEventListener('click', e => {
  const b = e.target.closest('button[data-k]');
  if (b) addPlace(results[+b.dataset.k]);
});
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', e => { if (e.target === d) d.close(); }); // tap outside closes
}

/* ---------------- settings ---------------- */

function hourOptions(sel, from, to, value) {
  sel.innerHTML = '';
  for (let h = from; h <= to; h++) {
    const o = document.createElement('option');
    o.value = h; o.textContent = h === 24 ? (state.h12 ? '12 am (midnight)' : '24:00') : clockText(h, 0);
    if (h === value) o.selected = true;
    sel.appendChild(o);
  }
}
function fillSettings() {
  for (const r of document.querySelectorAll('input[name=clock]')) r.checked = (r.value === '12') === state.h12;
  hourOptions($('#idealStart'), 0, 23, state.ideal[0]);
  hourOptions($('#idealEnd'), 1, 24, state.ideal[1]);
  hourOptions($('#okStart'), 0, 23, state.ok[0]);
  hourOptions($('#okEnd'), 1, 24, state.ok[1]);
  $('#duration').value = String(state.duration);
}
$('#settingsBtn').onclick = () => { fillSettings(); $('#settingsDialog').showModal(); };
$('#settingsDialog').addEventListener('change', () => {
  state.h12 = document.querySelector('input[name=clock]:checked')?.value !== '24';
  let is = +$('#idealStart').value, ie = +$('#idealEnd').value;
  let os = +$('#okStart').value, oe = +$('#okEnd').value;
  if (ie <= is) ie = Math.min(24, is + 1);
  // "Will take a call" always contains working hours.
  os = Math.min(os, is); oe = Math.max(oe, ie);
  state.ideal = [is, ie]; state.ok = [os, oe];
  state.duration = +$('#duration').value || 60;
  saveState();
  fillSettings();
  render();
});

/* ---------------- share: copy + calendar ---------------- */

function summaryLines() {
  const t = cursorMs();
  return state.zones.map(z => {
    const p = parts(z.tz, t);
    const abbr = tzAbbr(z.tz, t) || fmtOffset(offsetMin(z.tz, t));
    return `${z.label}: ${clockText(p.hour, p.minute)} ${fmtDate(p)} (${abbr})`;
  });
}

$('#copyBtn').onclick = async () => {
  const t = cursorMs();
  const u = new Date(t);
  const utc = `${String(u.getUTCHours()).padStart(2, '0')}:${String(u.getUTCMinutes()).padStart(2, '0')} UTC`;
  const text = summaryLines().join('\n') + `\n(${utc})`;
  try { await navigator.clipboard.writeText(text); toast('Times copied'); }
  catch { toast('Couldn’t reach the clipboard'); }
};

// Inside a sandboxed frame (e.g. hosted in Claude) downloads are blocked,
// so the .ics button is hidden there; the Google Calendar link works everywhere.
const FRAMED = (() => { try { return window.self !== window.top; } catch { return true; } })();
const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const callTitle = () => {
  const others = state.zones.slice(1).map(z => z.label);
  return others.length ? `Call · ${others.join(' / ')}` : 'Call';
};
function updateCalendarLink() {
  const a = $('#gcalBtn');
  const t = cursorMs();
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: callTitle(),
    dates: `${stamp(t)}/${stamp(t + state.duration * MIN)}`,
    details: summaryLines().join('\n'),
  });
  a.href = `https://calendar.google.com/calendar/render?${q}`;
}

if (FRAMED) $('#icsBtn').hidden = true;
$('#icsBtn').onclick = async () => {
  const t = cursorMs();
  const escIcs = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const title = callTitle();
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zoner//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${t}-${Math.random().toString(36).slice(2)}@zoner`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(t)}`,
    `DTEND:${stamp(t + state.duration * MIN)}`,
    `SUMMARY:${escIcs(title)}`,
    `DESCRIPTION:${escIcs(summaryLines().join('\n'))}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
  const file = new File([ics], 'call.ics', { type: 'text/calendar' });
  try {
    if (navigator.canShare?.({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
      await navigator.share({ files: [file], title });
      return;
    }
  } catch (err) { if (err?.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = 'call.ics';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Calendar file downloaded');
};

let toastT;
let toastFn = null;
function toast(msg, actionLabel, onAction) {
  const el = $('#toast'), btn = $('#toastAction');
  $('#toastMsg').textContent = msg;
  toastFn = onAction || null;
  btn.hidden = !onAction;
  btn.textContent = actionLabel || '';
  el.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.classList.remove('show'); toastFn = null; }, onAction ? 5000 : 1800);
}
$('#toastAction').onclick = () => {
  const fn = toastFn;
  toastFn = null;
  $('#toast').classList.remove('show');
  if (fn) fn();
};

/* ---------------- boot ---------------- */

goNow();
// Keep "now" markers fresh.
setInterval(() => { if (!document.hidden) render(); }, 5 * 60e3);

if ('serviceWorker' in navigator && !FRAMED && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
