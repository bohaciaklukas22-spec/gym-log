{
/* ===== helpers ===== */
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem('gym.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('gym.' + k, JSON.stringify(v)); } catch {} } };
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return n >= 0 && n < 10000 ? Math.round(n * 100) / 100 : null; };
const f = (n, d = 1) => (n ?? 0).toLocaleString('en-GB', { maximumFractionDigits: d });
const iso = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const noon = k => +new Date(k + 'T12:00');
const day = (t, o = { day: 'numeric', month: 'short' }) => new Date(t).toLocaleDateString('en-GB', o);
const ago = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - n); return +d; };
const monday = back => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7 - 7 * back); return +d; };
const pl = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const P = (a, b) => `aria-pressed="${!!(a === b)}"`;
const uid = c => c + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

/* ===== muscles and exercises ===== */
const C = { Chest: '#ff9f0a', Back: '#409cff', Traps: '#7d7aff', Shoulders: '#ffd60a', Biceps: '#da8fff', Triceps: '#ff6482', Forearms: '#b59469', Legs: '#30d158', Abs: '#70d7ff' };
const LEGS = ['Quads', 'Hamstrings', 'Glutes', 'Calves'];
const PARTS = { Chest: ['Upper', 'Mid', 'Lower'], Back: ['Lats', 'Upper back', 'Lower back'], Shoulders: ['Front', 'Side', 'Rear'], Legs: LEGS, Abs: ['Upper', 'Lower', 'Obliques'], Biceps: ['Whole', 'Long head', 'Short head', 'Brachialis'], Triceps: ['Whole', 'Long head', 'Outer head'], Forearms: ['Inner', 'Outer'] };
const one = m => (PARTS[m] || ['']).map(p => ({ m, p, l: p || m }));
const MS = ['Chest', 'Back', 'Biceps', 'Triceps', 'Shoulders', 'Legs', 'Abs', 'Forearms', 'Traps'];
const slotName = (m, p) => !p ? m : ['Lats', 'Upper back', 'Lower back', 'Obliques', 'Brachialis', ...LEGS].includes(p) ? p : p + ' ' + m.toLowerCase();
/* what an exercise aims at, in gym words: the same names are used in lists, in Summary and in tips */
const AREA = { Back: { Lats: 'width', 'Upper back': 'thickness', 'Lower back': 'lower back' }, Legs: { Quads: 'quads', Hamstrings: 'hamstrings', Glutes: 'glutes', Calves: 'calves' }, Biceps: { Whole: 'whole biceps', 'Long head': 'long head', 'Short head': 'short head', Brachialis: 'brachialis' }, Triceps: { Whole: 'whole triceps', 'Long head': 'long head', 'Outer head': 'outer head' }, Forearms: { Inner: 'inner forearm', Outer: 'outer forearm' } };
const area = (m, p) => AREA[m]?.[p] || (m === 'Shoulders' ? p.toLowerCase() + ' shoulders' : m === 'Chest' ? p.toLowerCase() + ' chest' : m === 'Abs' && p !== 'Obliques' ? p.toLowerCase() + ' abs' : p.toLowerCase());
const focusOf = e => { const p = (PARTS[e.m] || []).includes(e.p) ? e.p : ''; return e.m === 'Back' && p ? { Lats: 'Lats, width', 'Upper back': 'Mid back, thickness', 'Lower back': 'Lower back' }[p] : p ? cap(area(e.m, p)) : INFO[e.id]?.[0] || e.m; }, cap = t => t[0].toUpperCase() + t.slice(1);
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const BASE = {}; for (const [n, m, p, s, show, id] of LIB) BASE[id || slug(n)] = { n, m, p, s, show: !!show };
/* ready workouts, one for each muscle; everything in them can be changed */
const TPL = {
  'm-chest': { n: 'Chest', pic: 'Chest', ex: ['incline-dumbbell-press', 'bench-press', 'pec-deck', 'dips'] },
  'm-lats': { n: 'Back Width', pic: 'Lats', ex: ['lat-pulldown', 'one-arm-pulldown', 'straight-arm-pulldown'] },
  'm-upper': { n: 'Back Thickness', pic: 'Upper back', ex: ['chest-supported-row', 'barbell-row', 'seated-cable-row'] },
  'm-biceps': { n: 'Biceps', pic: 'Biceps', ex: ['incline-dumbbell-curl', 'cable-curl', 'hammer-curl'] },
  'm-triceps': { n: 'Triceps', pic: 'Triceps', ex: ['triceps-pushdown', 'overhead-cable-extension', 'skull-crusher'] },
  'm-shoulders': { n: 'Shoulders', pic: 'Shoulders', ex: ['dumbbell-shoulder-press', 'lateral-raise', 'reverse-pec-deck'] },
  'm-legs': { n: 'Legs', pic: 'Legs', ex: ['squat', 'romanian-deadlift', 'leg-extension', 'lying-leg-curl', 'standing-calf-raise'] },
  'm-abs': { n: 'Abs', pic: 'Abs', ex: ['cable-crunch', 'hanging-leg-raise', 'russian-twist'] }
}; for (const i in TPL) TPL[i].ty = 'ex';
const EFF = [['Easy', '#28d7e6'], ['High', '#ff8a3d'], ['Failure', '#ff4141']];

/* ===== storage: first on the phone, then in the private database ===== */
const D = { w: {}, b: {}, x: {}, t: {}, s: {} }, NAMES = { w: 'workouts', b: 'body', x: 'exercises', t: 'templates', s: 'settings' };
let pend = ls.get('pending', {}), db = null, base = null, assets = null, dl = null, conn = 0, note = '';
const sure = {}, busy = {}, tm = {};
/* legs used to be four muscles; older saved data is read as one muscle with four parts */
const uniq = l => [...new Set(l)], isLeg = m => LEGS.includes(m), leg = m => isLeg(m) ? 'Legs' : m, legSlot = v => isLeg(v) ? 'Legs/' + v : v;
function legs(c, d, id) {
  if (!d) return d;
  if (c === 'w') { for (const e of d.ex || []) e.m = leg(e.m); if (d.slots) d.slots = d.slots.map(legSlot); if (d.plan) d.plan = uniq(d.plan.map(leg)); }
  else if (c === 'x') { if (isLeg(d.m)) { d.p = d.m; d.m = 'Legs'; } if (d.s) d.s = uniq(d.s.map(leg)).filter(m => m !== d.m); if (!d.p && BASE[id]?.m === d.m) d.p = BASE[id].p; }
  else if (c === 't') { if (d.mus) d.mus = d.mus.map(legSlot); }
  else if (c === 's' && d.goals?.mus) { const g = d.goals.mus; for (const m of LEGS) if (g[m]) { const a = g.Legs || { n: 0, s: 0 }, b = g[m]; g.Legs = { n: Math.max(a.n || 0, b.n || 0), s: (a.s || 0) + (b.s || 0) }; delete g[m]; } }
  return d;
}
const overlay = () => { for (const k in pend) { const c = k[0], i = k.slice(2); if (pend[k].d) D[c][i] = legs(c, structuredClone(pend[k].d), i); else delete D[c][i]; } };
const can = c => { if (conn === 2 || (conn === 1 && sure[c])) return true; shutMenu(); toast('Still loading your data, try again in a moment.'); return false; };
function put(c, i, d) {
  const u = Date.now(); if (d) { d.u = u; D[c][i] = d; } else delete D[c][i];
  const k = c + '/' + i; pend[k] = { d: d ? structuredClone(d) : null, u }; ls.set('pending', pend);
  clearTimeout(tm[k]); tm[k] = setTimeout(() => flush(k), 500);
}
async function flush(k) {
  if (!base || busy[k] || !pend[k]) return; busy[k] = 1; const v = pend[k]; let ok = true;
  try { const r = db.doc(base + NAMES[k[0]] + '/' + k.slice(2)); v.d ? await r.set(v.d) : await r.delete(); if (pend[k] === v) { delete pend[k]; ls.set('pending', pend); } say(''); }
  catch (e) { ok = false; say(e?.code === 'quota_exceeded' ? 'Storage is full. New changes stay on this phone only.' : 'Not synced yet. Your changes are safe on this phone.'); }
  busy[k] = 0; if (pend[k]) setTimeout(() => flush(k), ok ? 0 : 15000);
}
const flushAll = () => Object.keys(pend).forEach(flush); addEventListener('online', flushAll); addEventListener('pagehide', flushAll);
const say = t => { note = t; if ($('note')) $('note').textContent = t; };
function take(c, snap) {
  const old = D[c], n = {};
  for (const s of snap.docs) { const d = s.data(), k = c + '/' + s.id; if (pend[k] && pend[k].u < d.u) { delete pend[k]; ls.set('pending', pend); } n[s.id] = old[s.id]?.u > d.u ? old[s.id] : legs(c, structuredClone(d), s.id); }
  D[c] = n; overlay(); const first = !sure[c] && !snap.metadata?.fromCache; if (first) sure[c] = 1; if (c === 'x') dipsIn(first); if (first && c === 'w' && F.back) { F.back = 0; if (active() && S.length === 1 && cur().v === 'home') S = [{ v: 'home' }, { v: 'log' }]; }
  if (hold) { if (Object.keys(NAMES).every(k => sure[k])) unhold(); return; }
  if (first || JSON.stringify(old) !== JSON.stringify(D[c])) soft();
}
const soft = () => { if (!/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) && !$('dlg').open) render(); };
async function connect() {
  const late = setTimeout(() => say('Your saved data cannot be reached yet. New sets are kept on this phone.'), 10000);
  try {
    const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]), id = d && u && await u.id(); if (!id) throw 0;
    db = d; base = 'data/users/' + id + '/lists/'; conn = 1;
    for (const c in NAMES) db.collection(base + NAMES[c]).onSnapshot(s => { if (!s.metadata?.fromCache && c === 'w') { clearTimeout(late); say(''); } take(c, s); }, () => { clearTimeout(late); say('Your saved data could not be loaded. Open the app again.'); });
    flushAll();
  } catch { clearTimeout(late); conn = 2; unhold(); say('This browser window cannot store data safely. Open the app from your home screen, not in a private window.'); soft(); }
  claude.use('assets').then(a => { assets = a; if (cur().v === 'sum' || $('drw').open) soft(); }).catch(() => {});
  claude.use('downloads').then(a => { dl = a; if (cur().v === 'set') soft(); }).catch(() => {});
}

/* ===== data views ===== */
const myDips = () => Object.keys(D.x).filter(i => !BASE[i] && !D.x[i].del && /\bdip|bradl/i.test(D.x[i].n || '') && (/tri[ck]?[ck]?ep/i.test(D.x[i].n) || D.x[i].m === 'Triceps')); // own triceps dips
function dipsIn(first) { // explained like the ready one; muscle and parts are set once, later changes by hand stay
  const l = myDips(); for (const i of l) INFO[i] = INFO['triceps-dips']; if (!first || !l.length || ls.get('dips', false)) return; ls.set('dips', true);
  for (const i of l) { const e = D.x[i]; if (e.m !== 'Triceps' || e.p !== 'Whole' || (e.s || []).join() !== 'Chest,Shoulders') put('x', i, { ...structuredClone(e), m: 'Triceps', p: 'Whole', s: ['Chest', 'Shoulders'] }); }
}
const allEx = () => { const o = { ...BASE, ...D.x }; if (!D.x['triceps-dips'] && myDips().length) delete o['triceps-dips']; return Object.keys(o).filter(i => !o[i].del).map(i => ({ id: i, ...o[i] })).sort((a, b) => a.n.localeCompare(b.n)); };
const EX = e => { const x = D.x[e.x] || BASE[e.x]; return x ? { ...x, id: e.x } : { n: e.n || 'Exercise', m: e.m || 'Chest', p: '', s: [], id: e.x }; };
const inSlot = (m, p) => allEx().filter(e => e.m === m && (p == null || (e.p || '') === p));
/* a muscle slot in a template or workout: "Biceps", or with a part "Chest/Upper" */
const sm = v => v.split('/')[0], sp = v => v.split('/')[1] || '', slotL = v => slotName(sm(v), sp(v)), slotMs = l => [...new Set(l.map(sm))];
const fillSlot = (w, x) => { if (!w.slots) return; const e = EX({ x }); let i = w.slots.indexOf(e.m + '/' + (e.p || '')); if (i < 0) i = w.slots.indexOf(e.m); if (i >= 0) w.slots.splice(i, 1); if (!w.slots.length) delete w.slots; };
const tpls = () => { // ready ones first, in their own order
  const o = { ...TPL, ...D.t }; return Object.keys(o).filter(i => !o[i].del).map(i => ({ id: i, ...o[i] })); };
const cfg = () => ({ rest: 120, auto: true, eff: true, col: ls.get('col', 'red'), glow: ls.get('glow', false), line: ls.get('line', true), glass: ls.get('glass', false), mode: ls.get('mode', 'dark'), ...D.s.main });
/* app color: button, text on it, outline, light accent for text, tint of the current set */
const COLS = { linen: ['Linen, navy, amber', '#ffb020', '#13203b', '#ffb020', '#ffb020', '#2f3650'], red: ['Red', '#d3222a', '#fff', '#d3222a', '#ff6b66', '#3a1c1e'], orange: ['Orange', '#ff7a1a', '#0a0a0b', '#ff7a1a', '#ff9a4d', '#3a2413'], blue: ['Blue', '#2f7bff', '#0a0a0b', '#2f7bff', '#7fb0ff', '#16263f'], lime: ['Lime', '#a6e22e', '#0a0a0b', '#a6e22e', '#b9ee4b', '#26310f'], purple: ['Purple', '#9b6bff', '#0a0a0b', '#9b6bff', '#bda0ff', '#271d40'], white: ['No color', '#fff', '#0a0a0b', '#2c2c30', '#fff', '#2a2a2e'] };
const swatch = k => k === 'linen' ? '<i class="tri"><u></u><u></u><u></u></i>' : `<i class="dot" style="width:20px;height:20px;border-radius:10px;background:${(COLS[k] || COLS.red)[1]}"></i>`;
const sun = matchMedia('(prefers-color-scheme: light)'); sun.addEventListener('change', () => { if (cfg().col === 'linen' && cfg().mode === 'auto') soft(); });
function theme() {
  const s = cfg(), lin = s.col === 'linen', lt = lin && (s.mode === 'light' || s.mode === 'auto' && sun.matches), c = lt ? [...COLS.linen.slice(0, 4), '#13203b', '#ffe9bf'] : COLS[s.col] || COLS.red, e = document.documentElement;
  e.classList.toggle('lin', lin); e.classList.toggle('lt', lt); [RED, SKIN] = FIGC[lt ? 'light' : lin ? 'dark' : 'std']; ls.set('mode', s.mode); document.querySelector('meta[name=theme-color]')?.setAttribute('content', lt ? '#13203b' : lin ? '#0c1528' : '#000000'); ['--ac', '--on', '--ol', '--al', '--tint'].forEach((k, i) => e.style.setProperty(k, c[i + 1])); e.classList.toggle('glow', !!s.glow && s.line !== false); e.classList.toggle('noline', s.line === false); e.classList.toggle('glass', !!s.glass); ls.set('glass', !!s.glass); ls.set('line', s.line !== false); ls.set('col', s.col); ls.set('glow', !!s.glow);
}
/* the running workout counts as soon as an exercise is finished: only its finished exercises, always read live, so edits show everywhere */
const seen = w => { if (!w.on) return w; const ex = w.ex.filter(e => e.f && e.s.some(s => s.d)); return { ...w, ex, end: Math.max(w.start, ...ex.flatMap(e => e.s.map(s => s.at || 0))) }; };
const past = () => Object.entries(D.w).map(([i, w]) => [i, seen(w)]).filter(([, w]) => !w.on || w.ex.length).sort((a, b) => b[1].start - a[1].start);
const active = () => Object.keys(D.w).find(i => D.w[i].on);
const work = e => e.s.filter(s => s.d && !s.w1);
const vol = ss => ss.reduce((a, s) => a + (s.k || 0) * (s.r || 0), 0);
const rm = s => !s.k || !s.r || s.r > 12 ? 0 : s.r === 1 ? s.k : s.k * (1 + s.r / 30);
const mus = w => { const o = {}; for (const e of w.ex) { const n = work(e).length; if (n) { const m = EX(e).m; o[m] = (o[m] || 0) + n; } } return o; };
const nSets = w => w.ex.reduce((a, e) => a + work(e).length, 0);
const lifted = w => w.ex.reduce((a, e) => a + vol(work(e)), 0), nReps = w => w.ex.reduce((a, e) => a + work(e).reduce((b, s) => b + (s.r || 0), 0), 0);
const kilos = n => [f(n, 0), 'kg']; // always kilograms, also for big totals
const name = w => w.n || Object.keys(mus(w)).map((m, i) => i ? m.toLowerCase() : m).slice(0, 4).join(', ') || 'Workout';
const mins = w => Math.max(1, Math.round(((w.end || w.start) - w.start) / 6e4));
const hist = (x, before = Infinity, skip) => past().filter(([i, w]) => i !== skip && w.start < before).map(([i, w]) => ({ i, t: w.start, s: w.ex.filter(e => e.x === x).flatMap(work) })).filter(h => h.s.length);
const st = s => s.r + (s.k ? '\u00a0×\u00a0' + f(s.k, 2) + '\u00a0kg' : '');
/* how long ago something was trained, in calendar days */
const when = t => { const n = Math.max(0, Math.round((noon(iso()) - noon(iso(t))) / 864e5)); return n === 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; };
const lastDone = test => { const r = past().find(([, w]) => w.ex.some(e => work(e).length && test(EX(e)))), t = r ? 'Last: ' + when(r[1].start) : sure.w || conn === 2 ? 'Not trained yet' : ''; return t && `<span class="dim">${t}</span>`; };
const week = () => { const o = {}; for (const [, w] of past()) if (w.start >= ago(6)) for (const [m, n] of Object.entries(mus(w))) o[m] = (o[m] || 0) + n; return o; };

/* ===== screen size: two fingers or Settings; kept on this device only ===== */
let Z = 1, R = 1;
function setZoom(z) { // R tells how this browser reports positions inside a zoomed page
  Z = Math.min(1.3, Math.max(.8, Math.round((+z || 1) * 50) / 50)); document.body.style.zoom = Z; document.documentElement.style.setProperty('--z', Z); document.documentElement.classList.toggle('bigz', innerWidth / Z < 345);
  const p = document.createElement('div'); p.style.cssText = 'position:fixed;left:0;top:0;width:100px;height:1px;visibility:hidden'; document.body.append(p); R = p.getBoundingClientRect().width / 100 || 1; p.remove();
}
const box = e => { const b = e.getBoundingClientRect(); return { top: b.top / R, left: b.left / R, right: b.right / R, bottom: b.bottom / R, width: b.width / R }; }, vw = () => innerWidth / Z, vh = () => innerHeight / Z;
setZoom(ls.get('zoom', 1));

/* ===== motion: pages grow out of what was tapped and shrink back into it ===== */
let from = null, moving = null;
const calm = { matches: true }, /* no animations when something opens, closes or switches; only a finger can drag a window */ EASE = 'cubic-bezier(.32,.72,0,1)';
const settle = () => { const f = moving; moving = null; f?.(); };
function ghost(cls) {
  const a = $('app'), b = box(a), g = a.cloneNode(true); g.removeAttribute('id'); g.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  g.className = 'app ghost ' + cls; g.setAttribute('aria-hidden', 'true'); g.inert = true; Object.assign(g.style, { top: b.top + 'px', left: b.left + 'px', width: b.width + 'px' });
  if (!$('top').hidden) { const h = $('top').cloneNode(true); h.removeAttribute('id'); Object.assign(h.style, { position: 'absolute', top: -b.top + 'px', left: 0, right: 0 }); g.append(h); }
  document.body.append(g); return g;
}
const lower = () => ({ t: vh() * .55, l: vw() * .2, r: vw() * .8, b: vh() * .75 });
const clip = (el, r) => { const b = box(el); r ??= { t: 0, l: b.left, r: b.right, b: vh(), c: 0 }; return `inset(${Math.max(0, r.t - b.top)}px ${Math.max(0, b.right - r.r)}px ${Math.max(0, b.bottom - r.b)}px ${Math.max(0, r.l - b.left)}px round ${r.c ?? 22}px)`; };
function expand(r, change) {
  settle(); if (calm.matches) return change(); const g = ghost('under'); change(); const a = $('app'), an = a.animate([{ clipPath: clip(a, r || lower()), backgroundColor: 'var(--c3a3a40)' }, { clipPath: clip(a), backgroundColor: 'var(--c000000)' }], { duration: 440, easing: EASE });
  for (const c of [...a.children].slice(0, 25)) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); g.animate([{ opacity: 1 }, { opacity: .3 }], { duration: 440, fill: 'forwards' });
  moving = () => { an.cancel(); g.remove(); }; const m = moving; an.onfinish = () => { if (moving === m) settle(); };
}
function collapse(r, change) {
  settle(); if (calm.matches) return change(); const g = ghost('over'), full = clip(g); change();
  const an = g.animate([{ clipPath: full, opacity: 1, backgroundColor: 'var(--c000000)' }, { opacity: 1, offset: .7 }, { clipPath: clip(g, r || lower()), opacity: 0, backgroundColor: 'var(--c3a3a40)' }], { duration: 380, easing: EASE, fill: 'forwards' });
  moving = () => g.remove(); const m = moving; an.onfinish = () => { if (moving === m) settle(); };
}
/* cards that open in place change their height smoothly */
function unfold(sel) {
  const old = [...document.querySelectorAll('#app ' + sel)].map(e => e.offsetHeight); render(); if (calm.matches) return;
  document.querySelectorAll('#app ' + sel).forEach((e, i) => { const n = e.offsetHeight; if (old[i] && Math.abs(old[i] - n) > 4) { e.style.overflow = 'hidden'; e.animate([{ height: old[i] + 'px' }, { height: n + 'px' }], { duration: 300, easing: EASE }).onfinish = () => { e.style.overflow = ''; }; } });
}

/* closes the small choice row under a set, then applies the choice */

/* ===== navigation ===== */
let S = [{ v: 'home' }], F = {}, files = [], rest = Math.max(0, ls.get('rest', 0)), rsv = rest, rsl = ls.get('restl', 0), undo = null, tt, ac;
const cur = () => S.at(-1), wid = () => cur().id || active();
const go = (v, p = {}) => { cur().y = scrollY; const o = from; expand(o, () => { S.push({ v, ...p, o }); render(); scrollTo(0, 0); }); };
const back = () => collapse(cur().o, () => { if (S.length > 1) S.pop(); else S = [{ v: 'home' }]; render(); scrollTo(0, cur().y || 0); });
const svg = (p, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${p}</svg>`;
const I = { back: svg('<path d="M15 5l-7 7 7 7"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), more: svg('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/>'), chev: svg('<path d="M9 5l7 7-7 7"/>', 'class="chev"'), set: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>') };
const hb = (t, r = '') => `<div class="hd b"><button class="ic" data-a="back" aria-label="Back">${I.back}</button><h1>${esc(t)}</h1>${r}</div>`;
const dot = m => `<i class="dot" style="background:${C[m] || 'var(--cffffff)'}"></i>`, dots = a => `<span class="dots">${a.map(dot).join('')}</span>`, dots2 = a => `<span class="dots${a.length > 1 ? ' d2' : ''}">${a.map(dot).join('')}</span>`;
const avatar = (x = '') => { const a = cfg().av; if (a) return `<span class="av ${x}"><img src="${LOCAL.pic(a)}" alt=""></span>`; const g = FIG.F.slice(0, 5).map(([m, d]) => `<path d="${d}" fill="${{ base: '#d9d9de', hair: '#5a5a62' }[m] || '#ec3a35'}"/>`).join(''); return `<span class="av ${x}"><svg viewBox="92 0 116 116" stroke="#37373c" stroke-width="1.500" aria-hidden="true"><g>${g}</g><g transform="translate(300 0) scale(-1 1)">${g}</g></svg></span>`; };
const sw = '<span class="sw"><i></i></span>';
const starI = on => `<svg width="24" height="24" style="flex:none" viewBox="0 0 24 24" fill="${on ? 'var(--star)' : 'none'}" stroke="${on ? 'var(--star)' : 'var(--c8a8a92)'}" stroke-width="1.800" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.500l2.900 6.100 6.700.900-4.900 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.400 9.500l6.700-.900z"/></svg>`;
const TABS = ['home', 'his', 'sum', 'lib'], NAV = [['home', 'Home', '<path d="M4 11l8-7 8 7v9H4z"/>'], ['his', 'History', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'], 0, ['sum', 'Summary', '<circle cx="12" cy="4.500" r="2.500"/><path d="M5 9h14M9 9v12M15 9v12M9 15h6"/>'], ['lib', 'Library', '<path d="M5 4v16M10 4v16M14 5l5 15"/>']];
/* the header of the main windows stays in place while they change under it */
const swap = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
function topDraw(v) {
  const [a, h, r] = $('top').children; swap(a, avatar()); swap(h, v === 'home' ? day(Date.now(), { weekday: 'long' }) + ', ' + day(Date.now()) : NAV.find(n => n && n[0] === v)[1]);
  swap(r, v === 'lib' ? '<button class="pill" data-a="exf">+ New</button>' : `<button class="ic" data-a="chat" aria-label="Assistant">${svg('<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8 11h.01M12 11h.01M16 11h.01" stroke-width="2.500"/>')}</button>`);
}
function shutMenu() {
  const d = $('drw'); if (!d.open || d.dataset.c) return; if (calm.matches) return d.close();
  d.dataset.c = 1; const an = d.animate([{ transform: 'none' }, { transform: 'translateX(-100%)' }], { duration: 220, easing: EASE, fill: 'forwards' }); an.onfinish = () => { d.close(); delete d.dataset.c; an.cancel(); };
}
/* the picture of the last screen stays until all saved data is here */
let hold = !!window.SNAP; const unhold = () => { if (!hold) return; hold = false; const y = scrollY; render(); scrollTo(0, y); };
if (hold) { setTimeout(unhold, 2000); addEventListener('click', e => { if (hold) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); }
const snapSave = () => {
  if (hold) return; const v = cur().v, d = document.documentElement; if (!(v === 'home' && S.length === 1 || v === 'log' && !cur().id) || $('dlg').open || $('drw').open || conn !== 1 || !sure.w) return localStorage.removeItem('gym.snap');
  const c = $('app').cloneNode(true), q = $('app').querySelectorAll('input,textarea'); c.querySelectorAll('input,textarea').forEach((n, i) => n.tagName === 'TEXTAREA' ? n.textContent = q[i].value : n.setAttribute('value', q[i].value));
  const h = n => n.innerHTML.replace(/src="blob:[^"]*"/g, ''); const o = { v, at: Date.now(), c: d.className, s: d.getAttribute('style') || '', b: document.body.className, y: Math.round(scrollY), app: h(c), foot: h($('foot')), top: h($('top')) };
  if (o.app.length + o.foot.length + o.top.length < 3e5) ls.set('snap', o); else localStorage.removeItem('gym.snap'); // room in the phone stays for workouts
};
document.addEventListener('visibilitychange', () => { if (document.hidden) snapSave(); }); addEventListener('pagehide', snapSave);
document.addEventListener('pics', () => { if (cur().v !== 'log') soft(); });
function render() {
  if (hold) return; theme();
  const c = cur(); if (['log', 'det'].includes(c.v) && !D.w[wid()]) { S = [{ v: 'home' }]; return render(); }
  const main = S.length === 1 && TABS.includes(c.v); $('top').hidden = !main; if (main) topDraw(c.v); if ($('drw').open && !$('drw').dataset.c) $('drw').innerHTML = V.menu();
  $('app').innerHTML = (main ? '<div class="hd"></div>' : '') + '<p id="note" role="status"></p>' + V[c.v](c); $('note').textContent = note;
  $('foot').innerHTML = c.v === 'log' ? (D.w[wid()].on ? '<div class="bar" id="rest"></div><button class="addf" data-a="addx" aria-label="Add exercise">' + svg('<path d="M12 5v14M5 12h14" stroke-width="2.400"/>') + '</button>' : '') : TABS.includes(c.v) && S.length === 1 ? `<nav class="bar" aria-label="Main">${NAV.map(n => n ? `<button data-a="tab" data-v="${n[0]}"${n[0] === c.v ? ' aria-current="page"' : ''}>${svg(n[2])}${n[1]}</button>` : `<button class="plus" data-a="plus" aria-label="${active() ? 'Workout running, continue' : 'New workout'}">${active() ? '<span class="live"><i></i><span id="live"></span></span>' + svg('<path d="M8 5.500v13l11-6.500z" fill="currentColor"/>') : svg('<path d="M12 4v16M4 12h16"/>')}</button>`).join('')}</nav>` : '';
  document.body.classList.toggle('run', !!$('live')); restDraw(); if ($('ll')) libList(); draw();
  ls.set('nav', { S: S.map(({ v, id, t, m, p, g }) => ({ v, id, t, m, p, g })), at: Date.now() });
}

const totals = (l, one) => { const add = g => l.reduce((a, w) => a + g(w), 0), [k, u] = kilos(add(lifted)), m = add(mins), t = one || m < 100 ? [m, 'minutes'] : [f(m / 60), 'hours']; return `<div class="stats four">${[[add(nSets), 'sets'], [f(add(nReps), 0), 'reps'], [k + '\u00a0' + u, 'lifted'], t].map(([v, n]) => `<div><b>${v}</b><span class="dim">${n}</span></div>`).join('')}</div>`; };
/* one line per set, the way a paper log reads */
/* small picture of a muscle, cut out of the body figure; the arm for biceps and triceps is drawn apart */
const CROP = { Chest: ['F', '52 82 196 196'], Shoulders: ['F', '38 82 224 224'], Abs: ['F', '66 176 168 168'], Legs: ['F', '60 318 180 180'], Forearms: ['F', '4 226 122 122'], Back: ['B', '46 82 208 252'], Lats: ['B', '46 100 208 208'], 'Upper back': ['B', '46 82 208 208'], Traps: ['B', '66 62 168 168'] };
function pic(k) {
  const on = 'var(--ac)', off = 'var(--c66666e)', wrap = (vb, h) => `<svg class="pic" viewBox="${vb}" stroke="var(--c0c0c0d)" stroke-linejoin="round" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${h}</svg>`;
  if (k === 'Biceps' || k === 'Triceps') return wrap('0 0 100 100', `<g stroke-width="2.500"><path d="M8 58C8 44 18 36 30 38L36 46V74L26 80C14 80 8 70 8 58Z" fill="${off}"/><path d="M35 57C36 38 48 28 58 32C66 35 70 44 70 54Z" fill="${k === 'Biceps' ? on : off}"/><path d="M35 58L71 55C78 62 78 74 69 81C58 89 42 86 35 76Z" fill="${k === 'Triceps' ? on : off}"/><path d="M71 53C66 42 67 30 71 23H87C93 36 93 54 87 67L79 74C78 66 76 58 71 53Z" fill="${off}"/><path d="M70 21C67 12 72 5 80 5C89 5 92 12 88 21Z" fill="${off}"/></g>`);
  const [s, vb] = CROP[k] || CROP.Chest, hit = (m, d) => k === 'Lats' ? d.startsWith('M81 175') : k === 'Upper back' ? m === 'Traps' || d.startsWith('M118 140') : m === k, g = FIG[s].map(([m, d]) => `<path d="${d}" fill="${hit(m, d) ? on : m === 'trunk' ? 'var(--c35353a)' : off}"/>`).join('');
  return wrap(vb, `<g stroke-width="3.500"><g>${g}</g><g transform="translate(300 0) scale(-1 1)">${g}</g></g>`);
}
const tplPic = t => { // every muscle of the routine, two at most, the main one first
  const ms = t.ty === 'mus' ? slotMs(t.mus) : [...new Set(t.ex.map(x => EX({ x }).m))], m = rtM(t), l = [m, ...ms.filter(q => q !== m)].slice(0, 2), k = TPL[t.id]?.pic; if (k && ms.length < 2 && (k === m || CROP[k] && m === 'Back')) return pic(k);
  return l.length > 1 ? `<span class="pic2">${l.map(pic).join('')}</span>` : pic(l[0]); };
/* Upper, Mid, Lower and so on: the same choice wherever exercises of one muscle are listed */
const partBar = c => PARTS[c.m] ? `<div class="chips pb" role="group" aria-label="Part of ${c.m.toLowerCase()}">${[['', 'All'], ...PARTS[c.m].map(p => [p, partN(p)])].map(([p, l]) => `<button data-a="prt" data-v="${p}" ${P(c.p || '', p)}>${l}</button>`).join('')}</div>` : '';
/* New workout, Add exercise and routines go muscle, part, exercise; muscles without parts skip the middle step */
const partN = p => p === 'Upper back' ? 'Mid back' : p, partT = (m, p) => p === 'Upper back' ? 'Mid back' : slotName(m, p), stepOf = (m, p) => PARTS[m] && !p ? 'part' : 'pick';
const partList = (m, v, sub) => `<div class="stack">${PARTS[m].map(p => `<button class="big" data-a="go" data-v="${v}" data-m="${m}" data-p="${p}"><span class="g">${partN(p)}${sub(p)}</span>${I.chev}</button>`).join('')}</div>`;
const split = (l, row, box = 'stack') => [['Starred', l.filter(e => e.show)], ['Other exercises', l.filter(e => !e.show)]].filter(q => q[1].length).map(([h, q]) => `<h2 class="sth">${h}<span class="dim">${q.length}</span></h2><div class="${box}">${q.map(row).join('')}</div>`).join('');
const wid0 = () => S.findLast(s => s.v === 'log')?.id || active();
/* the muscle a routine belongs to: the one with the most exercises */
const rtM = t => { const l = t.ty === 'mus' ? t.mus.map(sm) : t.ex.map(x => EX({ x }).m); return MS.map(m => [m, l.filter(q => q === m).length]).sort((a, b) => b[1] - a[1])[0][0]; };
/* the routine that usually goes with the running workout: first by routines trained together, then by muscles trained together.
   At least twice in 60 days and in half of the similar workouts, otherwise nothing is offered */
function rtNext(w) {
  const l = tpls(), old = past().filter(([, q]) => !q.on && q.start >= ago(60)).map(q => q[1]), M = [...new Set([...w.ex.filter(e => !e.off).map(e => EX(e).m), ...slotMs(w.slots || [])])], fits = t => { const m = t.ty === 'mus' ? slotMs(t.mus) : t.ex.map(x => EX({ x }).m); return m.length && !m.some(q => M.includes(q)); };
  if (!M.length) return null; const top = (ws, of, ok) => { const c = {}; ws.forEach(q => new Set(of(q)).forEach(k => { if (ok(k)) c[k] = (c[k] || 0) + 1; })); const b = Object.entries(c).sort((a, z) => z[1] - a[1])[0]; return b && b[1] > 1 && b[1] >= ws.length / 2 ? b[0] : null; };
  const a = top(old.filter(q => (q.rts || []).some(i => w.rts?.includes(i))), q => q.rts, i => l.some(t => t.id === i && fits(t))); if (a) return l.find(t => t.id === a);
  const m = top(old.filter(q => Object.keys(mus(q)).some(k => M.includes(k))), q => Object.keys(mus(q)), k => !M.includes(k)); if (!m) return null;
  const used = t => old.findIndex(q => q.rts?.includes(t.id)), c = l.filter(t => rtM(t) === m && fits(t)); return c.sort((a, b) => (used(a) < 0) - (used(b) < 0) || used(a) - used(b) || !!TPL[a.id] - !!TPL[b.id])[0] || null;
}
const rtTip = w => { const t = rtNext(w); return t ? `<button class="card rtt" data-a="rgo1" data-v="${t.id}">${tplPic(t)}<span class="g"><b>Add ${esc(t.n)}</b><span class="dim">Routine you often train with this</span></span>${PLUS}</button>` : ''; };
const rtPick = () => { const l = tpls(), own = t => !TPL[t.id]; return MS.map(m => { const q = l.filter(t => rtM(t) === m).sort((a, b) => own(b) - own(a)); return q.length ? `<h2 class="sth">${m}</h2><div class="list">${q.map(t => `<div class="row rtr"><button data-a="rgo1" data-v="${t.id}">${tplPic(t)}<span class="g"><b>${esc(t.n)}</b><span class="dim">${esc(t.ty === 'mus' ? t.mus.map(slotL).join(', ') : t.ex.map(x => EX({ x }).n).join(', '))}</span></span></button><button class="ic" data-a="tpl" data-v="${t.id}" aria-label="Edit ${esc(t.n)}">${svg('<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>')}</button></div>`).join('')}</div>` : ''; }).join(''); };
const lastTpl = t => { const k = TPL[t.id]?.pic, [m, p] = k === 'Lats' || k === 'Upper back' ? ['Back', k] : [k]; return lastDone(k ? q => q.m === m && (!p || q.p === p) : t.ty === 'mus' ? q => slotMs(t.mus).includes(q.m) : q => t.ex.includes(q.id)); };
const tplList = () => `<div class="list pics">${tpls().map(t => `<button class="row" data-a="go" data-v="rt" data-id="${t.id}">${tplPic(t)}<span class="g">${esc(t.n)}${lastTpl(t)}</span>${I.chev}</button>`).join('') || '<p class="dim" style="padding:14px 16px">No routines yet. Make one with New.</p>'}</div>`;
const setLines = e => { let n = 0; return `<div class="sl">${e.s.filter(q => q.d).map(q => `<div><span class="${q.w1 ? 'wu' : 'dim'}">${q.w1 ? 'Warm-up' : 'Set ' + ++n}</span><span><span class="rp"><b>${q.r}</b> ${q.r === 1 ? 'rep' : 'reps'}</span>${q.k ? `<span class="kg"><b>${f(q.k, 2)}</b> kg</span>` : ''}</span>${EFF[q.e] ? `<span class="ef2"><i class="dot" style="background:${EFF[q.e][1]}"></i>${EFF[q.e][0]}</span>` : ''}${q.n ? `<span class="snt">${esc(q.n)}</span>` : ''}</div>`).join('')}</div>${e.note ? `<p class="dim" style="margin-top:6px">${esc(e.note)}</p>` : ''}`; };
/* one session of an exercise against the one before: sets, reps, volume, average weight per rep */
const tally = ss => { const n = ss.reduce((a, q) => a + (q.r || 0), 0), v = vol(ss); return [ss.length, n, v, n ? v / n : 0]; };
const VS = [['Sets', '#ff4d7d'], ['Reps', '#3ddc6b'], ['Volume (kg)', '#3fd0e0'], ['kg per rep', '#ffa726']];
function versus(now, old) {
  const a = tally(now), b = tally(old), show = i => i < 2 || a[2] || b[2];
  return `<div class="vs">${VS.map(([l, c], i) => { if (!show(i)) return ''; const d = a[i] - b[i], e = Math.abs(d) < .05, up = d > 0, dg = i === 3 ? 1 : 0; return `<div><span class="vb" style="--c:${c}"><i style="height:${Math.min(100, a[i] / (b[i] || a[i] || 1) * 100)}%"></i></span><span><span class="dim">${l}</span><b>${f(a[i], dg)}</b><span class="vd${e ? '' : up ? ' up' : ' dn'}">${e ? 'same as before' : `${up ? '▲' : '▼'} ${f(Math.abs(d), dg)}${b[i] ? ` (${f(Math.abs(d) / b[i] * 100, 0)}%)` : ''}`}</span></span></div>`; }).join('')}</div>`;
}
function chase(e, old) { // while logging: how much of last time is already done
  // arrows compare with the same number of sets last time, so they are fair before the exercise is finished
  const a = tally(work(e)), b = tally(old), p = tally(old.slice(0, a[0])), all = e.s.every(q => q.d), dir = i => { const d = i ? a[i] - p[i] : a[0] > b[0] || all ? a[0] - b[0] : 0; return !a[0] || Math.abs(d) < .05 ? '' : d > 0 ? '<em class="up" role="img" aria-label="better">▲</em>' : '<em class="dn" role="img" aria-label="worse">▼</em>'; };
  return `<div class="ch">${VS.map(([l, c], i) => i > 1 && !b[2] && !a[2] ? '' : `<div style="--c:${c}"><span class="dim">${['Sets', 'Reps', 'Volume', 'kg/rep'][i]}${dir(i)}</span><b>${f(a[i], i === 3 ? 1 : 0)}<small>/${f(b[i], i === 3 ? 1 : 0)}</small></b><span class="hb"><i style="width:${Math.min(100, a[i] / (b[i] || 1) * 100)}%"></i></span></div>`).join('')}</div>`;
}
function setDir(e, y, old) { // reps count only at the same weight: fewer reps with more weight is not worse
  const s = e.s[y], l = !s.w1 && s.r && old?.[e.s.slice(0, y).filter(q => !q.w1).length], dk = l ? (s.k || 0) - (l.k || 0) : 0, em = (d, n) => Math.abs(d) < .001 ? '' : `<em class="${d > 0 ? 'up' : 'dn'}" role="img" aria-label="${d > 0 ? 'more' : 'less'} ${n} than last time">${d > 0 ? '▲' : '▼'}</em>`;
  return l ? [em(dk ? 0 : s.r - l.r, 'reps'), em(dk, 'weight')] : ['', ''];
}
const cols = t => `<div class="set sth2"><h3>${t}</h3><span>Reps</span><span>Kg</span><span>Note</span></div>`;
/* the set to do now: the first open one below the last ticked one, warm-ups first as on the screen */
const nextSet = e => { const o = [...e.s.keys()].sort((a, b) => !!e.s[b].w1 - !!e.s[a].w1 || a - b), l = o.findLastIndex(y => e.s[y].d); return o.slice(l + 1).find(y => !e.s[y].d) ?? o.find(y => !e.s[y].d); };
/* sets above this one, in the order on the screen, that were not ticked. Asked once: left out on purpose is remembered until the app closes */
const leftOut = new Set, setKey = (id, e, y) => [id, e.x, e.oc || 1, y].join('|');
function missedSets(id, e, y) { const o = [...e.s.keys()].sort((a, b) => !!e.s[b].w1 - !!e.s[a].w1 || a - b), l = o.slice(0, o.indexOf(y)).filter(q => !e.s[q].d && !leftOut.has(setKey(id, e, q))); return l.length ? l : null; }
function askMissed(id, x, y) {
  const E = () => D.w[id].ex[x], e = E(), l = missedSets(id, e, y), nm = q => (e.s[q].w1 ? 'Warm-up set ' : 'Working set ') + (e.s.filter((s, i) => !!s.w1 === !!e.s[q].w1 && i <= q).length), go1 = () => A.ck('', { x, y, ok: 1 }), empty = l.find(q => !e.s[q].r);
  ask(l.length > 1 ? l.length + ' sets above are not ticked' : nm(l[0]) + ' is not ticked', (l.length > 1 ? l.map(nm).join(', ') + '. ' : '') + `You are ticking ${nm(y).toLowerCase()}.`, [
    empty == null ? [l.length > 1 ? `Tick all ${l.length + 1}` : 'Tick both', () => { const q = E(); for (const i of l) { const s = q.s[i]; s.d = true; s.at = Date.now(); delete s.a; delete s.o; } go1(); }, 'pri'] : ['Fill in the reps', () => $('r' + x + '_' + empty)?.focus(), 'pri'],
    ['Only this one', () => { for (const i of l) leftOut.add(setKey(id, e, i)); go1(); }]]);
}
const clockOf = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
/* when an exercise began: its first ticked set. Times outside the workout (sets ticked later while editing) are not shown */
const hm = (a, b) => clockOf(a) + (b && clockOf(b) !== clockOf(a) ? '–' + clockOf(b) : '');
const timesEx = (w, e) => { const l = e.s.filter(s => s.d && s.at >= w.start - 6e4 && s.at <= (w.on ? Date.now() : w.end || w.start) + 6e4).map(s => s.at); return l.length ? [Math.min(...l), Math.max(...l)] : null; };
const exTime = (w, e) => { const t = timesEx(w, e); return t ? hm(...t) : ''; }, wTime = w => w.on ? 'Since ' + clockOf(w.start) : hm(w.start, w.end);
const exLog = (w, link) => w.ex.map(e => { const h = `${dot(EX(e).m)}<b>${esc(EX(e).n)}</b><span class="xt">${exTime(w, e)}</span>`; return `<div class="xl">${link ? `<button class="xh" data-a="go" data-v="exd" data-id="${esc(e.x)}">${h}${I.chev}</button>` : `<div class="xh">${h}</div>`}${setLines(e)}</div>`; }).join('');
/* one workout at a glance: body, numbers, records, and every exercise behind a row that opens */
const redOf = w => { const k = mus(w); return m => RED[Math.min(6, k[m] || 0)]; };
const figOf = (s, sh, t) => { const g = FIG[s].map(([m, d]) => `<path d="${d}" fill="${SKIN[m] || sh(m)}"/>`).join('') + `<path d="${FIG[s + 'L']}" fill="none" stroke-width="1.600" stroke-opacity=".35" stroke-linecap="round"/>`; return `<svg viewBox="6 4 288 616" stroke="var(--c18181a)" stroke-width="1.200" stroke-linejoin="round" role="img" aria-label="${t}"><g>${g}</g><g transform="translate(300 0) scale(-1 1)">${g}</g></svg>`; };
const recs = (w, id) => [...new Set(w.ex.map(e => e.x))].flatMap(x => { const old = hist(x, w.start, id).flatMap(q => q.s), now = w.ex.filter(e => e.x === x).flatMap(work); if (!old.length || !now.length) return []; const b = now.reduce((a, q) => rm(q) > rm(a) ? q : a); return rm(b) > Math.max(...old.map(rm)) + .01 ? [[EX({ x, n: w.ex.find(e => e.x === x).n }).n, st(b)]] : []; });
const nums = w => { const [k, u] = kilos(lifted(w)); return [[mins(w), mins(w) === 1 ? 'minute' : 'minutes'], [nSets(w), nSets(w) === 1 ? 'set' : 'sets'], [f(nReps(w), 0), 'reps'], ...(lifted(w) ? [[k + '\u00a0' + u, 'lifted']] : [])]; };
function glance(w, id, link) {
  const R = recs(w, id), o = F.fo === id, n = w.ex.length;
  return `<div class="duo">${figOf('F', redOf(w), 'Front of the body')}${figOf('B', redOf(w), 'Back of the body')}</div><div class="wnum">${nums(w).map(([a, b]) => `<div><b>${a}</b><span class="dim">${b}</span></div>`).join('')}</div>${R.length ? `<div class="wrec"><b>${R.length > 1 ? 'New records' : 'New record'}</b>${R.map(([a, b]) => `<div><span>${esc(a)}</span><b>${b}</b></div>`).join('')}</div>` : ''}
  <div class="fold"><button data-a="xfold" data-v="${id}" aria-expanded="${o}"><b class="g">Exercises</b><span class="dim">${n}</span>${I.chev}</button>${o ? exLog(w, link) : ''}</div>`;
}
/* history on Home: month by month, a tile with the date and what was trained */
function homeLog(p, head = true) {
  if (!p.length) return `<p class="dim" style="padding:8px 6px">${sure.w || conn === 2 ? 'Tap + to log your first workout.' : 'Loading…'}</p>`;
  const mon = w => day(w.start, { month: 'long', year: 'numeric' }), n = F.hl || 10; let m = '';
  return (head ? '<h2 style="font-size:22px;padding:8px 6px 0">History</h2>' : '') + p.slice(0, n).map(([i, w]) => {
    const k = mon(w), h = k === m ? '' : `<div class="hm"><span>${m = k}</span><span>${pl(p.filter(q => mon(q[1]) === k).length, 'workout')}</span></div>${totals(p.filter(q => mon(q[1]) === k).map(q => q[1]))}`;
    return h + `<button class="card hl" data-a="det" data-v="${i}"><span class="tile">${day(w.start, { weekday: 'short' })}<b>${new Date(w.start).getDate()}</b></span><span class="g"><b>${esc(name(w))}${w.on ? ' <em>Running</em>' : ''}</b><span class="dim ht">${w.on ? wTime(w) : `${pl(nSets(w), 'set')} · ${mins(w)} min`}</span><span class="dim xs">${w.ex.filter(e => work(e).length).map(e => esc(EX(e).n)).join(', ')}</span></span>${dots(Object.keys(mus(w)))}</button>`; }).join('') + (p.length > n ? '<button class="dash" data-a="hmore">Show older</button>' : '');
}
const V = {
  home() {
    const p = past(), by = {}; for (const [i, w] of p) (by[iso(w.start)] ??= []).push([i, w]);
    const used = new Set;
    const d7 = [6, 5, 4, 3, 2, 1, 0].map(n => { const t = ago(n), ws = by[iso(t)] || [], ms = [...new Set(ws.flatMap(([, w]) => Object.keys(mus(w))))]; ms.forEach(m => used.add(m)); const tag = ws.length ? 'button' : 'div';
      return `<${tag}${ws.length ? ` data-a="day" data-v="${iso(t)}" aria-label="Open workout from ${day(t)}"` : ''}><span class="c${n ? '' : ' now'}">${day(t, { weekday: 'short' })}<b>${new Date(t).getDate()}</b></span><span class="ds">${ms.map(dot).join('')}</span></${tag}>`; }).join('');
    return instCard() + `<section class="card"><h2 style="text-align:center">Last 7 days</h2><div class="d7">${d7}</div>${used.size ? `<div class="leg">${Object.keys(C).filter(k => used.has(k)).map(k => `<span>${dot(k)}${k}</span>`).join('')}</div>` : ''}</section>${sure.w || conn === 2 ? nextCard() + easyCard() + weekCard() + weekSum() : ''}${homeLog(p)}`;
  },
  goals() {
    const g = goals(), n = thisWeek().length, c = streak(g.wk), b = bwGoal(), ms = Object.keys(C).filter(m => g.mus[m]), xs = Object.keys(g.ex);
    return hb('Goals') + `<div class="list">${stp('Workouts a week', g.wk, 'gwk', '')}<div class="row" style="gap:12px">${ticks(n, g.wk)}<b>${n}/${g.wk}</b></div>${c ? `<div class="row dim" style="min-height:44px">Goal met ${pl(c, 'week')}${c > 1 ? ' in a row' : ''}</div>` : ''}</div>
    <div class="list"><button class="row" data-a="go" data-v="plan"><span class="g"><b>Training plan</b><span class="dim">${groups().length ? groups().map(gName).join(' → ') : 'Your workouts in order'}</span></span>${I.chev}</button></div>
    <h2 style="padding:4px 6px 0">Muscles each week</h2><div class="list">${ms.map(m => { const q = g.mus[m], t = timesOf(m), z = setsOf(m), ok = (!q.n || t >= q.n) && (!q.s || z >= q.s); return `<button class="row" data-a="gmus" data-v="${m}">${dot(m)}<span class="g"><b>${m}</b><span class="dim">${[q.n && `${t} of ${pl(q.n, 'time')}`, q.s && `${z} of ${pl(q.s, 'set')}`].filter(Boolean).join(', ')}</span></span>${ok ? '<span class="okd">✓</span>' : ''}${I.chev}</button>`; }).join('')}<button class="row add2" data-a="go" data-v="gpm">+ Add muscle goal</button></div>
    <h2 style="padding:4px 6px 0">Exercises</h2><div class="list">${xs.map(x => { const q = exGoal(x), e = EX({ x, n: exName(x) }); return `<button class="row" data-a="gex" data-v="${esc(x)}">${dot(e.m)}<span class="g"><b>${esc(e.n)}</b><span class="dim">Goal ${goalText(q.g)}${q.done ? ', reached' : ', ' + q.left}</span>${line1(q.done ? 1 : q.p, q.done)}</span>${q.done ? '<span class="okd">✓</span>' : ''}${I.chev}</button>`; }).join('')}<button class="row add2" data-a="go" data-v="gpx">+ Add exercise goal</button></div>
    <h2 style="padding:4px 6px 0">Body weight</h2><div class="list">${g.bw ? `<button class="row" data-a="gbw"><span class="g"><b>${f(g.bw.k)} kg</b><span class="dim">${b.now == null ? 'Log your weight in Summary, Body' : b.done ? 'Reached, now ' + f(b.now) + ' kg' : 'Now ' + f(b.now) + ' kg'}</span>${line1(b.p, b.done)}</span>${b.done ? '<span class="okd">✓</span>' : ''}${I.chev}</button>` : '<button class="row add2" data-a="gbw">+ Add body weight goal</button>'}</div>`;
  },
  plan(c) { // three steps: routines, what is trained together and how often, and the days that come out of it
    const G = groups(), v = c.pv || (G.some(g => g.m.length) ? 's' : 'r'), used = new Set(G.flatMap(g => g.m));
    return hb('Training plan') + `<div class="seg">${[['s', 'Schedule'], ['g', 'Workouts'], ['r', 'Routines']].map(([k, l]) => `<button data-a="pv" data-v="${k}" ${P(v, k)}>${l}</button>`).join('')}</div>` + (v === 'r' ? planRts(G, used) : v === 'g' ? `<p class="dim" style="padding:0 6px">What you train together and how often. The order decides who goes first.</p>` + (G.length ? planRows(G, nextGroup()) : planEmpty()) + (G.length ? `<div class="list"><button class="row" data-a="go" data-v="psum"><span class="g"><b>Plan summary</b><span class="dim">What you train too little by this plan</span></span>${I.chev}</button></div>` : '') : planDays(G));
  },
  grp(c) { // one workout of the plan: how often, and the routines it is made of
    const G = groups(), g = G[c.id]; if (!g) return hb('Workout');
    return hb(gName(g)) + (g.m.length ? fqCard(g) : '<p class="dim" style="padding:0 6px">Add a muscle first.</p>') + (g.m.includes('Back') ? backBox() : '') + (g.m.length ? `<h2 class="sth">Routines</h2><div class="list pics">${g.m.flatMap(m => ptOf(m)).map(partRow).join('')}</div>` : '') + `<button class="dash" data-a="gmed">Change muscles</button><button class="sec" data-a="gnext">Train this next</button><button class="bad" style="min-height:44px;text-align:center" data-a="grm">Delete workout</button>`;
  },
  gmu(c) { const l = F.gm || []; return hb(c.id == null ? 'New workout' : 'Muscles') + `<p class="dim" style="padding:0 6px">Which muscles do you train together? They stay in the order you tap them.</p><div class="list pics">${MS.map(m => { const i = l.indexOf(m); return `<button class="row" data-a="gmt" data-v="${m}" ${P(i >= 0, true)}>${pic(m)}<span class="g">${m}</span>${i >= 0 ? `<b class="num on">${i + 1}</b>` : '<b class="num"></b>'}</button>`; }).join('')}</div><button class="pri" data-a="gmsv">${c.id == null ? 'Next: how often' : 'Save'}</button>`; },
  pmu(c) { return hb(c.m) + planPart(c.m); },
  gpm() { const g = goals(); return hb('Pick a muscle') + `<div class="list">${Object.keys(C).filter(m => !g.mus[m]).map(m => `<button class="row" data-a="gmus" data-v="${m}">${dot(m)}<span class="g"><b>${m}</b></span>${I.chev}</button>`).join('')}</div>`; },
  gpx(c) {
    const g = goals(); if (!c.g) return hb('Pick a muscle') + `<div class="stack">${MS.map(k => `<button class="big" data-a="go" data-v="gpx" data-g="${k}">${pic(k)}<span class="g">${k}</span>${I.chev}</button>`).join('')}</div>`;
    const l = allEx().filter(e => e.m === c.g && !g.ex[e.id]).map(e => ({ ...e, h: hist(e.id)[0] })).filter(e => e.show || e.h).sort((a, b) => !!b.h - !!a.h);
    return hb('Pick an exercise') + `<div class="list">${l.map(e => `<button class="row" data-a="gex" data-v="${e.id}">${dot(e.m)}<span class="g"><b>${esc(e.n)}</b>${e.h ? `<span class="dim">Last: ${st(topSet(e.h.s))}</span>` : ''}</span>${I.chev}</button>`).join('')}</div>`;
  },
  gform(c) {
    const q = F.g, old = c.t === 'm' ? goals().mus[c.m] : c.t === 'x' ? goals().ex[c.id] : goals().bw; let b = '';
    if (c.t === 'm') b = `<div class="list">${stp('Times a week', q.n || '–', 'gst', 'n', 'Days with at least one working set')}${stp('Working sets a week', q.s || '–', 'gst', 's', 'Also used in the Report')}</div>`;
    else if (c.t === 'x') { const h = hist(c.id).flatMap(z => z.s), top = h.length && topSet(h); b = `<div class="two"><label class="f">Reps<input data-i="gr" id="gr" inputmode="numeric" autocomplete="off" value="${q.r ?? ''}" placeholder="5"></label><label class="f">Weight in kg<input data-i="gk" id="gk" inputmode="decimal" autocomplete="off" value="${q.k ?? ''}" placeholder="100"></label></div><p class="dim" style="padding:0 4px">${top ? 'Best so far: ' + st(top) + '. ' : ''}Leave the weight empty for bodyweight exercises.</p>`; }
    else { const z = bwGoal().now; b = `<label class="f">Weight in kg<input data-i="gk" id="gk" inputmode="decimal" autocomplete="off" value="${q.k ?? ''}" placeholder="80"></label>${z ? `<p class="dim" style="padding:0 4px">Now ${f(z)} kg.</p>` : ''}`; }
    return hb(c.t === 'm' ? c.m : c.t === 'x' ? EX({ x: c.id, n: exName(c.id) }).n : 'Body weight') + b + `<button class="pri" data-a="gsave">Save goal</button>${old ? '<button class="bad" style="min-height:44px;text-align:center" data-a="gdel">Remove goal</button>' : ''}`;
  },
  new(c) { // a muscle first, its exercises next
    const w = D.w[active()], only = c.g || (c.rep == null && w?.plan);
    const ed = S.findLast(s => s.v === 'log')?.id, two = c.rep == null && !ed && !c.g, rt = two && ls.get('newt', 'ex') === 'rt';
    return hb(c.rep != null ? 'Replace exercise' : w ? 'Add to workout' : only ? 'Pick a muscle' : 'New workout') + (two && w ? rtTip(w) : '') + (two ? `<div class="seg">${[['ex', 'Exercises'], ['rt', 'Routines']].map(([k, l]) => `<button data-a="newt" data-v="${k}" ${P(rt ? 'rt' : 'ex', k)}>${l}</button>`).join('')}</div>` : '') + (rt ? '<button class="dash" data-a="go" data-v="rpm">+ New routine</button>' + rtPick() : `<input data-i="nq" id="nq" type="search" placeholder="Search exercises" aria-label="Search exercises" autocomplete="off" value="${esc(c.q || '')}"><div id="nl" class="stack">${newHTML(c)}</div>`);
  },
  rt(c) { // a ready workout before it starts
    const t = tpls().find(q => q.id === c.id); if (!t) return hb('Workout'); const ms = t.ty === 'mus' ? slotMs(t.mus) : [...new Set(t.ex.map(x => EX({ x }).m))];
    return hb(t.n, `<button class="ic" data-a="tpl" data-v="${t.id}" aria-label="Edit this routine">${svg('<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>')}</button>`) + `<div class="rth">${tplPic(t)}<p class="dim">${ms.length === 1 && !isOpt(ms[0]) ? `Recommended sets: ${recT(recW(ms[0]))} a week, ${recT(recD(ms[0]))} in one workout` : ms.join(', ')}</p></div><button class="pri" data-a="stpl" data-v="${t.id}">Start workout</button>
    <div class="list">${t.ty === 'mus' ? t.mus.map(v => `<div class="row">${dot(sm(v))}<span class="g">${slotL(v)}<span class="dim">You pick the exercise in the workout</span></span></div>`).join('') : t.ex.map((x, y) => { const h = hist(x)[0], sn = t.sx?.[y]?.n || preOf(x).n; return `<div class="wi"><button class="row" data-a="go" data-v="exd" data-id="${esc(x)}" style="padding-right:58px"><span class="g"><b>${esc(EX({ x }).n)}</b>${foc(x)}<span class="dim">${[sn && pl(sn, 'working set'), h && 'Last ' + st(h.s.at(-1))].filter(Boolean).join(', ') || 'Not trained yet'}</span></span></button>${infoB(x)}</div>`; }).join('') || '<p class="dim" style="padding:14px 16px">No exercises yet. Add them with the pencil.</p>'}</div>`;
  },
  tme(c) { // adding exercises to a template: muscle, part, then as many stars as needed
    const has = F.t?.ex || [], cnt = t => { const n = has.filter(x => t(EX({ x }))).length; return n ? `<span class="dim">${n} in this ${'routine'}</span>` : ''; };
    if (c.m && stepOf(c.m, c.p) === 'part') return hb(c.m) + partList(c.m, 'tme', p => cnt(e => e.m === c.m && e.p === p)) + '<button class="pri" data-a="tdone">Done</button>';
    if (c.m) { const all = inSlot(c.m, c.p), l = all.filter(e => e.show || c.all || has.includes(e.id)); return hb(partT(c.m, c.p)) + `<p class="dim" style="padding:0 4px">Tap the exercises you want in this ${'routine'}.</p><div class="stack">${l.map(e => `<div class="wi st"><button class="big" style="min-height:72px" data-a="te" data-v="${e.id}" ${P(has.includes(e.id), true)}><span class="g">${esc(e.n)}${foc(e.id)}${lastSet(e.id)}</span><span class="addp${has.includes(e.id) ? ' on' : ''}">${has.includes(e.id) ? '✓ Added' : '+ Add'}</span></button>${infoB(e.id)}</div>`).join('')}</div>${all.length > l.length || c.all ? `<button class="sec" data-a="pall">${c.all ? 'Show fewer' : 'Show all ' + all.length}</button>` : ''}<button class="pri" data-a="tdone">Done</button>`; }
    return hb('Add exercise') + `<div class="list pics">${MS.map(m => `<button class="row" data-a="go" data-v="tme" data-m="${m}">${pic(m)}<span class="g">${m}${cnt(e => e.m === m)}</span>${I.chev}</button>`).join('')}</div>`;
  },
  tmg(c) { // adding a muscle to a template looks like picking one in New workout
    const n = t => { const k = F.t?.mus?.filter(t).length; return k ? `<span class="dim">${k} in this routine</span>` : ''; };
    return hb(c.g || 'Add muscle') + `<div class="list pics">${c.g ? [[c.g, 'Any part of ' + c.g.toLowerCase()], ...one(c.g).map(q => [q.m + '/' + q.p, q.l])].map(([v, l]) => `<button class="row" data-a="tm" data-v="${v}">${dot(c.g)}<span class="g">${l}${n(q => q === v)}</span></button>`).join('') : MS.map(m => `<button class="row" ${PARTS[m] ? `data-a="go" data-v="tmg" data-g="${m}"` : `data-a="tm" data-v="${m}"`}>${pic(m)}<span class="g">${m}${n(q => sm(q) === m)}</span>${PARTS[m] ? I.chev : ''}</button>`).join('')}</div>`;
  },
  part(c) { return hb(c.m) + partList(c.m, 'pick', p => lastDone(q => q.m === c.m && q.p === p)); },
  pick(c) { // starred exercises of one part, all of them on request; a tap starts logging
    const all = inSlot(c.m, c.p), sh = all.filter(e => e.show), l = c.all ? all : sh, more = `<button class="sec" data-a="pall">${c.all ? 'Show only starred' : `Show all exercises (${all.length})`}</button>`;
    const row = e => `<div class="wi${c.all ? ' ws' : ''}">${useBtn(e)}${c.all ? `<button class="ic sta" data-a="star" data-v="${e.id}" ${P(!!e.show, true)} aria-label="Star ${esc(e.n)}">${starI(e.show)}</button>` : ''}</div>`;
    return hb(partT(c.m, c.p)) + (l.length ? '' : '<p class="dim" style="padding:4px 6px">No starred exercises here. Open all of them and star the ones you use.</p>') + `${c.all ? split(all, row) : `<div class="stack">${l.map(row).join('')}</div>`}${more}<button class="dash" data-a="exf" data-m="${c.m}"${c.p == null ? '' : ` data-p="${c.p}"`}>+ New exercise</button>`;
  },
  log(c) {
    const id = wid(), w = D.w[id], op = c.op ?? nextEx(w), ib = (a, v, l, i, x = '') => `<button class="ic" data-a="${a}" data-v="${v}" ${x} aria-label="${l}">${i}</button>`;
    const mid = `${(w.slots || []).map((v, n) => `<div class="wi"><button class="big slot" data-a="slotp" data-x="${n}">${dot(sm(v))}<span class="g">${slotL(v)}<span class="dim">Tap to pick an exercise</span></span></button><button class="ic inf" data-a="slotx" data-x="${n}" aria-label="Remove ${slotL(v)}">${I.x}</button></div>`).join('')}
    ${w.ex.length || w.slots ? '' : '<p class="dim" style="text-align:center;padding:20px">No exercises yet.</p>'}
    ${w.on || !(w.ex.length || w.slots) ? ADDB : ''}${w.on ? rtTip(w) : ''}`, all = w.on && w.ex.some(e => e.f) && !w.slots && w.ex.every(e => e.f || e.off);
    return `<div class="hd b"><button class="ic" data-a="lx" aria-label="${w.on ? 'Leave the screen, the workout keeps running' : 'Close'}">${w.on ? svg('<path d="M5 9l7 7 7-7"/>') : I.x}</button><h1 style="text-align:center;font-size:22px;font-variant-numeric:tabular-nums"${w.on ? ' id="clock"' : ''}>${w.on ? '' : 'Edit workout'}</h1>${w.on ? `<button class="ic" data-a="chat" aria-label="Assistant">${svg('<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8 11h.01M12 11h.01M16 11h.01" stroke-width="2.500"/>')}</button>` : ''}<button class="pill" data-a="fin">${w.on ? 'Finish' : 'Done'}</button></div>
    ${w.on ? '' : `<label class="f">Date<input type="date" id="wd" data-i="wd" value="${iso(w.start)}" max="${iso()}"></label>`}<div id="aim">${w.on ? aim(w) : ''}</div>
    ${w.on ? '' : `${ADDB}<h2 class="sth">Exercises<span class="dim">${w.ex.length}</span></h2>`}${(cards => { const o = screenOrder(w), k = w.on ? o.filter(x => !w.ex[x].f).length : o.length; return o.slice(0, k).map(cards).join('') + (w.on ? mid + (o.length > k ? `<h2 class="sth">Done<span class="dim">${o.length - k}</span></h2>` : '') + o.slice(k).map(cards).join('') : ''); })(x => { const e = w.ex[x], q = EX(e), h = prevOf(e, w.start, id), o = x === op, fin = e.f || !w.on, tk = e.s.filter(s => s.d), all = e.s.map((s, y) => [s, y]), tm = exTime(w, e), wu = all.filter(([s]) => s.w1), ws = all.filter(([s]) => !s.w1), n = esc(q.n), nxt = w.on && !e.f ? nextSet(e) : -1;
      const row = ([s, y], k) => { const [ar, ak] = setDir(e, y, h?.s), at = `data-x="${x}" data-y="${y}"`, l = s.w1 ? 'Warm-up set ' + (k + 1) : 'Working set ' + (k + 1); return `<div class="set${s.d ? ' done' : s.a ? ' pre' : ''}${y === nxt ? ' nxt' : ''}"><button class="ck" data-a="ck" ${at} aria-pressed="${!!s.d}" aria-label="${l} done"><span>${s.w1 ? 'W' : k + 1}</span></button><label><input id="r${x}_${y}" data-i="r" ${at} aria-label="Reps, ${l.toLowerCase()}" inputmode="numeric" autocomplete="off" value="${s.r ?? ''}" placeholder="–"><span id="ar${x}_${y}">${ar}</span></label><label><input id="k${x}_${y}" data-i="k" ${at} aria-label="Kg, ${l.toLowerCase()}" inputmode="decimal" autocomplete="off" value="${s.k ?? ''}" placeholder="–"><span id="ak${x}_${y}">${ak}</span></label><button class="nb${s.n ? ' has' : ''}" data-a="nopen" ${at} aria-expanded="false" aria-label="Note for ${l.toLowerCase()}"><span>${esc(s.n || 'Note')}</span></button><button class="ic" data-a="setm" ${at} aria-label="Options for ${l.toLowerCase()}">${I.more}</button><textarea class="sn" id="n${x}_${y}" data-i="sn" ${at} rows="1" maxlength="120" enterkeyhint="done" placeholder="Note for this set" aria-label="Note for ${l.toLowerCase()}">${esc(s.n || '')}</textarea></div>`; };
      return `<section class="card ex${o ? ' now' : ''}"><div class="exh"><button data-a="op" data-x="${x}" aria-expanded="${o}">${e.f && !o ? '<span class="okd" aria-label="Done">✓</span>' : `<i style="background:${C[q.m]}"></i>`}<span><b>${n}</b><span class="dim">${o || !fin ? esc(focusOf(q)) + (o ? '' : '</span><span class="dim">') : ''}${o ? '' : fin ? tk.map(s => (s.w1 ? 'W ' : '') + st(s)).join(', ') : tk.length ? pl(tk.length, 'set') + ' done' : h ? 'Last: ' + h.s.map(st).join(', ') : 'Not started'}</span>${tm ? `<span class="dim ht">${e.f || !w.on ? tm : 'Started ' + tm.split('–')[0]}</span>` : ''}${ssText(w, e)}</span></button>${w.on && !e.f && !tk.length ? `<button class="nt" data-a="chg" data-x="${x}" aria-label="Change or discard ${n}">Change or<br>discard</button>` : ''}<button class="ic" data-a="exm" data-x="${x}" aria-label="Options for ${n}">${I.more}</button></div>
      ${o ? `${h ? `<div id="ch${x}">${chase(e, h.s)}</div>` : ''}${memo(e.x) ? `<button class="memo" data-a="memo" data-v="${esc(e.x)}" aria-label="Edit pinned note">${svg(PIN)}<span>${esc(memo(e.x))}</span></button>` : ''}${wu.length ? cols('Warm-up') + wu.map(row).join('') : ''}${cols('Working')}${ws.map(row).join('')}${e.note ? `<button class="enote" data-a="enote" data-x="${x}" aria-label="Edit note for this workout">${esc(e.note)}</button>` : ''}
      <div class="xfoot"><button data-a="adds" data-x="${x}" data-v="1">${PLUS}Warm-up</button><button data-a="adds" data-x="${x}" data-v="">${PLUS}Working</button><i></i>${ib('lasts', esc(e.x), 'Last workouts with ' + n, svg('<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>'))}${ib('go', 'exd', 'Chart and progress of ' + n, svg('<path d="M6 20v-6M12 20V4M18 20v-9" stroke-width="2.500"/>'), `data-id="${esc(e.x)}"`)}${ib('star', esc(e.x), 'Star ' + n, starI(q.show), P(!!q.show, true))}</div>
      <div class="xdone">${fin ? '' : `<button class="pri sdg" data-a="sdn" data-x="${x}"${tk.length < e.s.length ? '' : ' disabled'}>Set done</button>`}<button class="pri${fin ? '' : ' exr'}" data-a="exd1" data-x="${x}">${fin ? 'Save changes' : 'Exercise done'}</button></div>` : ''}</section>`; })}
    ${w.ex.some(e => e.off) ? `<h2 style="font-size:16px;padding:6px 6px 0">Discarded today</h2><div class="list">${w.ex.map((e, x) => e.off ? `<button class="row" data-a="offx" data-x="${x}">${dot(EX(e).m)}<span class="g">${esc(EX(e).n)}</span><span style="color:var(--al)">Bring back</span></button>` : '').join('')}</div>` : ''}${all ? '<button class="pri" data-a="fin">Finish workout</button>' : ''}<button class="bad" style="min-height:44px;text-align:center" data-a="delw" data-v="${id}">${w.on ? 'Discard workout' : 'Delete workout'}</button>`;
  },
  rtn() { return hb('Routines', '<button class="pill" data-a="go" data-v="rpm">+ New</button>') + tplList(); },
  rpm() { return hb('New routine') + `<p class="dim" style="padding:0 6px">Which muscle is it for?</p><div class="list pics">${MS.map(m => { const n = tpls().filter(t => rtM(t) === m).length; return `<button class="row" data-a="rpick" data-v="${m}">${pic(m)}<span class="g">${m}${n ? `<span class="dim">${pl(n, 'routine')}</span>` : ''}</span>${I.chev}</button>`; }).join('')}</div>`; },
  rmk(c) { // all parts of one muscle on one screen, so one upper and two mid are picked at once
    const has = F.t?.ex || [], all = allEx().filter(e => e.m === c.m), l = all.filter(e => c.all || e.show || has.includes(e.id)), ps = PARTS[c.m] ? [...PARTS[c.m], ''] : [''], of = (l, p) => l.filter(e => PARTS[c.m] ? p ? e.p === p : !PARTS[c.m].includes(e.p) : true);
    return hb(c.m) + `<p class="dim" style="padding:0 6px">Tap the exercises you want in this routine.</p>${ps.map(p => { const q = of(l, p), n = q.filter(e => has.includes(e.id)).length; return q.length ? `<h2 class="sth">${p ? cap(partN(p)) : PARTS[c.m] ? 'Other' : c.m}<span class="dim">${n ? n + ' picked' : ''}</span></h2><div class="list">${q.map(e => { const l = has.flatMap((x, n) => x === e.id ? [n + 1] : []), i = l.length; return `<div class="row rtr"><button data-a="te" data-v="${e.id}" ${P(i > 0, true)}><span class="g"><b>${esc(e.n)}</b>${lastSet(e.id)}</span>${i ? `<b class="num on">${l.join(', ')}</b>` : '<span class="addp">+ Add</span>'}</button>${i ? `<button class="agn" data-a="tagain" data-v="${e.id}" aria-label="Add ${esc(e.n)} again">+ Again</button>` : ''}</div>`; }).join('')}</div>` : ''; }).join('')}${all.length > l.length || c.all ? `<button class="dash" data-a="pall">${c.all ? 'Show fewer' : `Show all exercises (${all.length})`}</button>` : ''}<button class="pri" data-a="tdone">${has.length ? `Done, ${pl(has.length, 'exercise')}` : 'Done'}</button><button class="sec" data-a="go" data-v="tme">Add another muscle</button>`;
  },
  chg(c) { // another exercise for the same part, or none today
    const w = D.w[wid0()], e = w?.ex[c.x]; if (!e || e.x !== c.e) return hb('Change or discard'); const q = EX(e), part = (PARTS[q.m] || []).includes(q.p) ? q.p : '', inW = w.ex.filter(z => !z.off).map(z => z.x), l = allEx().filter(z => z.m === q.m && !inW.includes(z.id) && (c.all || !part || z.p === part)), tk = e.s.some(s => s.d);
    const row = z => `<div class="wi"><button class="big" style="min-height:72px" data-a="swp" data-v="${z.id}"><span class="g">${esc(z.n)}${foc(z.id)}${lastDay(z.id)}</span></button>${infoB(z.id)}</div>`;
    return hb('Change or discard') + `<section class="card chd"><span class="g"><b>${esc(q.n)}</b><span class="dim">${esc(focusOf(q))}</span></span>${tk ? '' : `<button class="sec bad" data-a="notd" data-x="${c.x}">Discard</button>`}</section><p class="dim" style="padding:0 6px">${tk ? 'The sets you ticked stay saved. ' : ''}${part && !c.all ? `Other exercises for ${q.m === 'Back' ? 'back ' + area(q.m, part) : area(q.m, part)}:` : `All exercises for ${q.m.toLowerCase()}:`}</p>${l.length ? split(l, row) : '<p class="dim" style="padding:4px 6px">No other exercise for this part.</p>'}${part ? `<button class="dash" data-a="pall">${c.all ? 'Only the same part' : `Show all for ${q.m.toLowerCase()}`}</button>` : ''}`;
  },
  lst() { // every muscle with the day it was last trained, longest ago first; the ones never trained at the end
    const p = past(), l = MS.map(m => [m, p.find(([, w]) => w.ex.some(e => EX(e).m === m && work(e).length))]).sort((a, b) => (a[1]?.[1].start ?? Infinity) - (b[1]?.[1].start ?? Infinity)), y = new Date().getFullYear(), ok = sure.w || conn === 2;
    return hb('Last trained') + `<div class="list pics">${l.map(([m, q]) => q ? `<button class="row" data-a="go" data-v="det" data-id="${q[0]}">${pic(m)}<span class="g">${m}<span class="dim">${cap(when(q[1].start))}</span></span><b class="ldt">${day(q[1].start, { weekday: 'short', day: 'numeric', month: 'short', ...(new Date(q[1].start).getFullYear() === y ? {} : { year: 'numeric' }) })}</b>${I.chev}</button>` : `<div class="row">${pic(m)}<span class="g">${m}<span class="dim">${ok ? 'Not trained yet' : 'Loading…'}</span></span></div>`).join('')}</div>`;
  },
  psum() { const G = groups(); return hb('Plan summary') + (G.length ? calSum(G) : planEmpty('Put your workouts in order and say how often you want each.')); },
  his(c) { // the tab: a month to look through and every workout below it; with a day: only its workouts
    if (!c.d) {
      const p = past(), now = new Date(), a = new Date(now.getFullYear(), now.getMonth() - (F.hm || 0), 1, 12), y = a.getFullYear(), m = a.getMonth(), end = +new Date(y, m + 1, 1), on = {}, seenM = new Set, old = p.length && p.at(-1)[1].start < +new Date(y, m, 1), btn = (v, l, off, x = '') => `<button class="ic" data-a="hmon" data-v="${v}" aria-label="${l}"${x}${off ? ' disabled' : ''}>${I.back}</button>`;
      for (const [, w] of p) if (w.start >= +new Date(y, m, 1) && w.start < end) for (const q of Object.keys(mus(w))) { (on[iso(w.start)] ??= new Set).add(q); seenM.add(q); }
      return `<section class="card" style="padding:8px"><div class="hd b" style="min-height:0">${btn(1, 'Earlier month', !old)}<h2 style="flex:1;text-align:center">${day(a, { month: 'long', year: 'numeric' })}</h2>${btn(-1, 'Later month', !F.hm, ' style="transform:scaleX(-1)"')}</div><div class="mo cl7">${[...'MTWTFSS'].map(h => `<span class="dim">${h}</span>`).join('')}${'<span></span>'.repeat((a.getDay() + 6) % 7)}${[...Array(new Date(y, m + 1, 0).getDate())].map((_, d) => { const k = iso(new Date(y, m, d + 1, 12)), t = k === iso() ? 't' : '', l = on[k] && MS.filter(q => on[k].has(q)); return l ? `<button class="cd" data-a="day" data-v="${k}" aria-label="Open workout from ${day(noon(k))}: ${l.join(', ')}"><b class="on ${t}">${d + 1}</b><span class="cdd">${l.map(dot).join('')}</span></button>` : `<span class="cd"><b class="${t}">${d + 1}</b></span>`; }).join('')}</div>${seenM.size ? `<div class="leg" style="padding:8px 6px 6px">${MS.filter(q => seenM.has(q)).map(q => `<span>${dot(q)}${q}</span>`).join('')}</div>` : ''}</section>${homeLog(p.filter(q => q[1].start < end), false)}`;
    }
    const p = past().filter(([, w]) => iso(w.start) === c.d), g = {}; for (const r of p) (g[day(r[1].start, { month: 'long', year: 'numeric' })] ??= []).push(r);
    return hb(day(noon(c.d), { weekday: 'long', day: 'numeric', month: 'short' })) + (p.length ? Object.entries(g).map(([m, l]) => `<div class="hd" style="min-height:0;padding-right:6px"><h2 style="flex:1">${m}</h2><span class="dim">${pl(l.length, 'workout')}</span></div>${l.map(([i, w]) => { const o = (F.ho ?? p[0][0]) === i; return `<section class="card hw"><button class="hh" data-a="hop" data-v="${i}" aria-expanded="${o}"><b>${day(w.start, { weekday: 'long', day: 'numeric', month: 'short' })}</b><span${w.on ? ' style="color:var(--al)"' : ''}>${w.on ? 'Running' : clockOf(w.start)}</span>${I.chev}</button><div class="hs"><span>${esc(name(w))}</span>${dots(Object.keys(mus(w)))}</div>${o ? '' : `<p class="dim">${pl(nSets(w), 'set')}, ${pl(nReps(w), 'rep')}${lifted(w) ? `, ${f(lifted(w), 0)}\u00a0kg` : ''}, ${mins(w)}\u00a0min</p>`}${o ? glance(w, i, false) + `<button class="sec" style="width:100%;margin-top:14px;min-height:46px" data-a="det" data-v="${i}">Open workout</button>` : ''}</section>`; }).join('')}`).join('') : `<p class="dim" style="padding:0 6px">${sure.w || conn === 2 ? 'Every exercise you finish shows up here.' : 'Loading…'}</p>${(sure.w || conn === 2) && !active() ? '<button class="pri" data-a="plus">Start your first workout</button>' : ''}`);
  },
  det(c) {
    const w = seen(D.w[c.id]), g = goals().wk, wk = c.fresh && w.start >= monday(0) ? thisWeek().length : -1;
    return hb(c.fresh ? 'Workout done' : day(w.start, { weekday: 'long' }) + ', ' + day(w.start), w.on ? '' : `<button class="ic" data-a="delw" data-v="${c.id}" aria-label="Delete workout">${svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>')}</button>`) + `
    <section class="card gc"><p class="dim" style="text-align:center;margin-bottom:8px">${c.fresh ? day(w.start, { weekday: 'long' }) + ', ' + day(w.start) + ', ' : ''}${wTime(w)}</p>${glance(w, c.id, true)}</section>
    ${wk >= 0 ? `<section class="card" style="display:flex;align-items:center;gap:12px"><b>This week</b>${ticks(wk, g)}<b>${wk}/${g}</b></section>` : ''}
    ${w.on ? '<p class="dim" style="padding:0 6px">This workout is still running. Exercises show up here once they are done.</p><button class="pri" data-a="plus">Continue workout</button>' : `<div style="display:grid;grid-template-columns:1fr 1.300fr;gap:8px">${c.fresh ? '<button class="pri" style="grid-column:span 2" data-a="back">Done</button>' : `<button class="pri" style="grid-column:span 2" data-a="again" data-v="${c.id}">Do it again</button>`}${dl ? `<button class="sec" style="grid-column:span 2" data-a="shw" data-v="${c.id}">Share as image</button>` : ''}<button class="sec" data-a="edit" data-v="${c.id}">Edit</button><button class="sec" data-a="totpl" data-v="${c.id}">Save as routine</button></div>`}`;
  },
  sum(c) {
    const t = SUM[c.t] ? c.t : 'w'; return `<div class="seg">${[['w', '7 days'], ['y', 'Year'], ['b', 'Body'], ['r', 'Report']].map(([k, l]) => `<button data-a="sett" data-v="${k}" ${P(t, k)}>${l}</button>`).join('')}</div>` + SUM[t]();
  },
  lib() {
    return `<input id="q" data-i="q" type="search" placeholder="Search exercises" aria-label="Search exercises" value="${esc(F.q || '')}"><div class="list pics" id="ll">${libHTML()}</div>`;
  },
  mex(c) { // library: one muscle, starred exercises first
    const l = inSlot(c.m, c.p), a = l.filter(e => e.show), b = l.filter(e => !e.show), open = c.all || !a.length;
    return hb(c.m, `<button class="ic" data-a="exf" data-m="${c.m}" aria-label="New exercise">${svg('<path d="M12 5v14M5 12h14"/>')}</button>`) + partBar(c) + `<p class="dim" style="padding:0 4px">Starred exercises show up in New workout.</p>${open ? split(l, exRow, 'list') : `<div class="list">${a.map(exRow).join('')}</div>`}${a.length && b.length ? `<button class="dash" data-a="pall">${open ? 'Show fewer' : `Show more exercises (${b.length})`}</button>` : ''}`;
  },
  menu() {
    const w = active(), row = (l, sub, a) => `<button class="row" ${a}><span class="g"><b>${l}</b><span class="dim">${sub}</span></span>${I.chev}</button>`, group = (t, l) => `<h2>${t}</h2><div class="list">${l}</div>`, jump = (l, sub, v, t = '') => row(l, sub, `data-a="jump" data-v="${v}" data-t="${t}"`);
    return `<div class="hd b">${avatar('lg')}<span class="dim" style="flex:1">${pl(past().length, 'workout')} logged</span><button class="ic" data-a="mx" aria-label="Close menu">${I.x}</button></div>${assets ? `<label class="sec">${cfg().av ? 'Change photo' : 'Add your photo'}<input type="file" id="av" accept="image/*" aria-label="Choose a profile photo"></label>` : ''}${cfg().av ? '<button class="bad" style="min-height:44px;text-align:center" data-a="avdel">Remove photo</button>' : ''}
    ${group('Training', row('New workout', 'Pick a muscle and an exercise', 'data-a="plus"') + row('Routines', 'Exercises you train together', 'data-a="go" data-v="rtn"') + row('Training plan', 'What to train and when', 'data-a="go" data-v="plan"') + row('Last trained', 'When you last trained each muscle', 'data-a="go" data-v="lst"') + jump('Library', 'All exercises, add your own', 'lib'))}
    ${group('Results', jump('Last 7 days', 'Sets for each muscle', 'sum', 'w') + jump('Recommended sets', 'How many working sets per muscle', 'sum', 'w') + row('Goals', 'Workouts, muscles, weights', 'data-a="go" data-v="goals"') + jump('Report', 'What improved and what to do next', 'sum', 'r') + jump('Full year', 'Workout calendar and statistics', 'sum', 'y') + jump('Weight and photos', 'Log and compare', 'sum', 'b') + jump('History', 'Calendar and all workouts', 'his'))}
    <h2>App</h2><div class="list">${row('Assistant', 'Tell it what to log', 'data-a="chat"')}${row('Settings', 'Color, rest time, backup', 'data-a="go" data-v="set"')}<claude-share hidden><button class="row"><span class="g"><b>Share app</b><span class="dim">Choose who can open the link</span></span>${I.chev}</button></claude-share></div>`;
  },
  exd(c) {
    const e = EX({ x: c.id, n: exName(c.id) }), h = hist(c.id), last = h[0];
    return hb(e.n, `<button class="ic" data-a="exf" data-v="${c.id}" aria-label="Edit exercise">${svg('<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>')}</button>`) + picOf(c.id) + `<section class="card stack" style="gap:12px"><div class="row" style="padding:0;border:0;min-height:0"><span class="g dim" style="margin:0">Primary</span><span style="display:flex;align-items:center;gap:8px;font-weight:600">${dot(e.m)}${esc(focusOf(e))}</span></div><div class="row" style="padding:0;border:0;min-height:0"><span class="g dim" style="margin:0">Secondary</span><span style="display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px 12px">${e.s.map(m => `<span style="display:flex;align-items:center;gap:6px">${dot(m)}${m}</span>`).join('') || 'None'}</span></div><div class="row" style="padding:0;border:0;min-height:0"><span class="g dim" style="margin:0">Last done</span><span>${last ? day(last.t, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never'}</span></div>${last ? `<div class="row" style="padding:0;border:0;min-height:0"><span class="g dim" style="margin:0">Last set</span><span>${setT(last.s.at(-1))}</span></div>` : ''}<div class="row" style="padding:0;border:0;min-height:44px;gap:6px"><span class="g dim" style="margin:0">Rest time</span><button class="ic" data-a="rset" data-v="-15" data-id="${c.id}" aria-label="Less rest">−</button><b style="width:44px;text-align:center">${mmss(restOf(c.id))}</b><button class="ic" data-a="rset" data-v="15" data-id="${c.id}" aria-label="More rest">+</button></div>${preRows(c.id)}<button class="row" style="padding:0;border:0;min-height:44px;gap:12px" data-a="memo" data-v="${c.id}"><span class="dim" style="margin:0;flex:none">Pinned note</span><span style="flex:1;text-align:right;overflow-wrap:anywhere">${esc(memo(c.id)) || '<span style="color:var(--al)">+ Add</span>'}</span></button></section>${goalCard(c.id)}${INFO[c.id] ? `<section class="card"><span class="dim">Best for</span><h2 style="margin:2px 0 6px">${esc(INFO[c.id][0])}</h2><p style="color:var(--cc3c3c9)">${esc(INFO[c.id][1])}</p></section>` : ''}
    ${h[1] ? `<section class="card"><h2>Compared to previous</h2><p class="dim" style="margin:2px 0 14px">${day(last.t)} against ${day(h[1].t)}</p>${versus(last.s, h[1].s)}</section>` : ''}${last ? prog(c.id) + `<div class="hd" style="min-height:0;padding-right:6px"><h2 style="flex:1">History</h2><span class="dim">${pl(h.length, 'workout')}</span></div><section class="card hw">${h.slice(0, c.more ? 500 : 10).map(x => `<div class="xl"><button class="hh" data-a="det" data-v="${x.i}"><b>${day(x.t, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}</b><span>${clockOf(x.t)}</span>${I.chev}</button>${seen(D.w[x.i]).ex.filter(e => e.x === c.id).map(setLines).join('')}</div>`).join('')}</section>${h.length > 10 && !c.more ? '<button class="dash" data-a="more">Show all</button>' : ''}` : '<p class="dim" style="padding:0 6px">Your chart, records and history show up here after the first workout with this exercise.</p>'}
    ${S.some(q => q.v === 'log') ? '<button class="pri" data-a="back">Back to workout</button>' : `<button class="pri" data-a="use" data-v="${c.id}">${active() ? 'Add to running workout' : 'Start workout with this'}</button>`}`;
  },
  exf(c) {
    const e = F.e, ps = PARTS[e.m]; const chips = (l, on, a) => `<div class="chips">${l.map(m => `<button data-a="${a}" data-v="${m}" ${P(on(m), true)}>${dot(C[m] ? m : e.m)}${m}</button>`).join('')}</div>`;
    return hb(c.id ? 'Edit exercise' : 'New exercise') + `<label class="f">Name<input id="en" data-i="en" value="${esc(e.n)}" maxlength="60" placeholder="Exercise name" autocomplete="off"></label>
    <div class="seg">${[['p', 'Primary muscle'], ['s', 'Secondary muscles']].map(([k, l]) => `<button data-a="sett" data-v="${k}" ${P(c.t || 'p', k)}>${l}</button>`).join('')}</div>
    <p class="dim" style="padding:0 4px">${c.t === 's' ? 'Tap to add or remove. Just for information, not counted in Summary.' : 'Tap the muscle this exercise trains most.'}</p>
    <section class="card"><div class="bp">${pickFig('F', 'Front', e)}${pickFig('B', 'Back', e)}</div><div class="bpl"><span class="dim">Primary</span><span><i class="dot" style="background:${RED[5]}"></i>${e.m}</span><span class="dim">Secondary</span><span>${e.s.length ? `<i class="dot" style="background:${RED[2]}"></i>${e.s.join(', ')}` : 'None'}</span></div></section>${ps ? '<h2 style="font-size:16px">Part</h2>' + chips(ps, p => e.p === p, 'ep') : ''}
    <div class="list"><button class="row" data-a="esh" ${P(e.show, true)}><span class="g">Show in New workout under ${esc(slotName(e.m, e.p))}</span>${sw}</button></div>
    <button class="pri" data-a="esave">Save exercise</button>${c.id ? '<button class="bad" style="min-height:44px;text-align:center" data-a="edel">Delete exercise</button>' : ''}`;
  },
  tpl(c) {
    const t = F.t;
    return hb(c.id ? 'Edit routine' : 'New routine') + `<label class="f">Routine name<input id="tn" data-i="tn" value="${esc(t.n)}" maxlength="50" placeholder="For example Upper body" autocomplete="off"></label><div class="seg">${[['ex', 'With exercises'], ['mus', 'Muscles only']].map(([k, l]) => `<button data-a="tty" data-v="${k}" ${P(t.ty, k)}>${l}</button>`).join('')}</div>` +
      (t.ty === 'mus' ? `<p class="dim" style="padding:0 4px">Put it together from muscles. You pick the exercise for each one when you train.</p>${t.mus.length ? `<h2 style="font-size:16px;padding:0 4px">Order</h2><div class="list">${t.mus.map((v, n) => `<div class="row" style="padding-right:6px"><b style="width:16px">${n + 1}</b>${dot(sm(v))}<span class="g">${slotL(v)}</span>${n ? `<button class="ic" style="background:none" data-a="tmup" data-x="${n}" aria-label="Move up">${svg('<path d="M12 19V5M6 11l6-6 6 6"/>')}</button>` : ''}<button class="ic" style="background:none" data-a="tmx" data-x="${n}" aria-label="Remove">${I.x}</button></div>`).join('')}</div>` : ''}<button class="dash" data-a="go" data-v="tmg">+ Add muscle</button>`
        : `${t.ex.length ? `<h2 class="sth">Exercises<span class="dim">${t.ex.length}</span></h2><div class="list">${t.ex.map((x, n) => { const nm = esc(EX({ x }).n), p = preOf(x), own = t.sx?.[n]; return `<div class="row pls"><div class="plt"><b class="num">${n + 1}</b><span class="g"><b>${nm}</b>${foc(x)}</span>${n ? `<button class="ic" data-a="tup" data-x="${n}" aria-label="Move ${nm} up">${svg('<path d="M12 19V5M6 11l6-6 6 6"/>')}</button>` : ''}<button class="ic" data-a="trm" data-x="${n}" aria-label="Remove ${nm}">${I.x}</button></div>${own ? step2(own, `data-a="tset" data-x="${n}"`, nm) : `<div class="two2">${[['Warm-up', 'w', 5], ['Working', 'n', 10]].map(([l, k, hi]) => `<div><span class="dim">${l}</span><button class="ic" data-a="pre" data-v="-1" data-k="${k}" data-id="${esc(x)}" aria-label="Fewer ${l.toLowerCase()} sets of ${nm}"${p[k] ? '' : ' disabled'}>−</button><b class="ns">${p[k] || 'Off'}</b><button class="ic" data-a="pre" data-v="1" data-k="${k}" data-id="${esc(x)}" aria-label="More ${l.toLowerCase()} sets of ${nm}"${p[k] >= hi ? ' disabled' : ''}>+</button></div>`).join('')}</div>`}<button class="agn" data-a="tagain" data-v="${esc(x)}" aria-label="Add ${nm} again">+ Add again</button></div>`; }).join('')}</div>` : ''}<button class="dash" data-a="tadd">+ Add exercise</button>`) +
      `<button class="pri" data-a="tsave">Save routine</button>${c.id ? '<button class="bad" style="min-height:44px;text-align:center" data-a="tdel">Delete routine</button>' : ''}`;
  },
  set(c) {
    const s = cfg(); return hb('Settings') + `<div class="list sty"><button class="row" data-a="fold" data-v="sty" aria-expanded="${!!c.sty}"><b class="g">Style</b>${c.sty ? '' : swatch(s.col)}${I.chev}</button>${c.sty ? `<button class="row in" data-a="fold" data-v="pal" aria-expanded="${!!c.pal}"><span class="g">Color</span><span class="dim" style="margin:0">${(COLS[s.col] || COLS.red)[0]}</span>${swatch(s.col)}${I.chev}</button>${c.pal ? Object.entries(COLS).map(([k, q]) => `<button class="row in2" data-a="col" data-v="${k}" ${P(s.col, k)}>${swatch(k)}<span class="g">${q[0]}</span>${s.col === k ? svg('<path d="M5 13l5 5 9-11" stroke-width="2.500"/>', 'class="tk"') : ''}</button>`).join('') : ''}${s.col === 'linen' ? `<div class="row in"><span class="g">Mode</span><div class="seg">${[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']].map(([k, l]) => `<button data-a="mode" data-v="${k}" ${P(s.mode, k)}>${l}</button>`).join('')}</div></div>` : ''}<button class="row in" data-a="tog" data-v="line" ${P(s.line !== false, true)}><span class="g">Outlines</span>${sw}</button>${s.line === false ? '' : `<button class="row in" data-a="tog" data-v="glow" ${P(!!s.glow, true)}><span class="g">Glowing outlines</span>${sw}</button>`}<button class="row in" data-a="tog" data-v="glass" ${P(!!s.glass, true)}><span class="g">See-through bottom bar</span>${sw}</button>` : ''}</div>
    <div class="list"><div class="row"><span class="g">Screen size<span class="dim" style="display:block">Or two fingers</span></span><button class="ic" data-a="zoom" data-v="-.1" aria-label="Smaller"${Z <= .8 ? ' disabled' : ''}>−</button><button data-a="zoom" data-v="0" aria-label="Reset to 100%" style="width:52px;min-height:44px;text-align:center;font-weight:600">${Math.round(Z * 100)}%</button><button class="ic" data-a="zoom" data-v=".1" aria-label="Bigger"${Z >= 1.3 ? ' disabled' : ''}>+</button></div></div>
    <h2 style="padding:0 6px">Logging</h2><div class="list">${rngRows('')}<div class="row"><span class="g">Rest time<span class="dim" style="display:block">Each exercise can have its own</span></span><button class="ic" data-a="rs" data-v="-15" aria-label="Less rest">−</button><b style="width:44px;text-align:center">${mmss(s.rest)}</b><button class="ic" data-a="rs" data-v="15" aria-label="More rest">+</button></div><button class="row" data-a="tog" data-v="auto" ${P(s.auto, true)}><span class="g">Start rest after each set</span>${sw}</button></div>
        ${dl ? `<h2 style="padding:0 6px">Your data</h2><div class="list"><button class="row" data-a="csv" data-v="w"><span class="g">Export workouts</span><span class="dim">CSV</span></button><button class="row" data-a="csv" data-v="b"><span class="g">Export body weight</span><span class="dim">CSV</span></button></div>` : ''}${dataRows()}`;
  },
  bent(c) {
    const b = D.b[c.id]; if (!b) return hb('Body'); return hb(day(noon(c.id), { weekday: 'long', day: 'numeric', month: 'short' })) + `<div class="stack">${b.kg ? `<p style="font-size:30px;font-weight:600;padding:0 6px">${f(b.kg)} kg</p>` : ''}${(b.ph || []).map(i => `<div><img class="full" src="${LOCAL.pic(i)}" alt="Progress photo"><button class="bad" style="min-height:44px;width:100%;text-align:center" data-a="phd" data-v="${enc(i)}">Delete photo</button></div>`).join('')}</div><button class="sec" data-a="bdel">Delete this entry</button>`;
  },
  cmp() {
    const l = shots(), a = F.ca ?? l[0]?.i, b = F.cb ?? l.at(-1)?.i, s = (id, v) => { const o = l.find(x => x.i === v) || l[0]; return `<div><select id="${id}" data-i="${id}" aria-label="Photo">${l.map((x, n) => `<option value="${enc(x.i)}"${x === o ? ' selected' : ''}>${day(noon(x.d), { day: 'numeric', month: 'short', year: '2-digit' })}${x.n > 1 ? ' (' + x.k + ')' : ''}</option>`).join('')}</select><img src="${LOCAL.pic(o.i)}" alt="Photo from ${day(noon(o.d))}"><p style="text-align:center;margin-top:8px;font-weight:600">${D.b[o.d].kg ? f(D.b[o.d].kg) + ' kg' : ''}</p></div>`; };
    return hb('Compare photos') + (l.length ? `<div class="cmp">${s('ca', a)}${s('cb', b)}</div>` : '');
  }
};
const enc = i => String(i).replace(/[^\w-]/g, '');
const shots = () => Object.keys(D.b).sort().flatMap(d => (D.b[d].ph || []).map((i, k, a) => ({ i, d, k: k + 1, n: a.length })));
const useBtn = e => `<button class="big" style="min-height:72px" data-a="use" data-v="${e.id}"><span class="g">${esc(e.n)}${foc(e.id)}${lastSet(e.id)}</span></button>${infoB(e.id)}`;
/* New workout: muscles, or straight to an exercise when something is typed; every word has to be in the name, names that start with it first, then starred ones */
function newHTML(c) {
  const w = (c.q || '').trim().toLowerCase().split(/\s+/).filter(Boolean), only = c.g || (c.rep == null && D.w[active()]?.plan);
  if (!w.length) return `<div class="list pics">${(only || MS).map(m => `<button class="row" data-a="go" data-v="${stepOf(m)}" data-m="${m}">${pic(m)}<span class="g">${m}${lastDone(q => q.m === m)}</span>${I.chev}</button>`).join('')}</div>${only ? '<button class="dash" data-a="allm">All muscles</button>' : ''}`;
  const at = e => e.n.toLowerCase().startsWith(w[0]), l = allEx().filter(e => { const n = e.n.toLowerCase(); return w.every(x => n.includes(x)); }).sort((a, b) => at(b) - at(a) || !!b.show - !!a.show);
  return l.length ? `<div class="stack">${l.map(e => `<div class="wi">${useBtn(e)}</div>`).join('')}</div>` : '<p class="dim" style="padding:8px 6px">No exercise found.</p><button class="dash" data-a="exf">+ New exercise</button>';
}
const libList = () => { $('ll').innerHTML = libHTML(); };
/* short focus under the name, the explanation behind the i */
/* one picture of an exercise, so it is clear which machine it is; own exercises have none */
const picOf = x => { const id = PICS[x] ? x : myDips().includes(x) ? 'triceps-dips' : '', p = id && PICS[id]; if (!p) return ''; const [f, t] = Array.isArray(p) ? p : [p]; return `<figure class="xp"><img src="ex/${f}.webp" width="640" height="480" alt="How ${esc(EX({ x }).n)} looks">${t ? `<figcaption>${t}</figcaption>` : ''}</figure>`; };
addEventListener('error', e => { if (e.target.matches?.('.xp img')) e.target.closest('.xp').remove(); }, true); // offline before the pictures were saved
const picSave = async () => { // all pictures to the phone once, in the background, so they show without internet
  try { const l = [...new Set(Object.values(PICS).map(p => 'ex/' + [p].flat()[0] + '.webp'))], c = await caches.open('gym-pics-1'); for (const u of l) if (!await c.match(u)) { const q = await fetch(u); if (q.ok) await c.put(u, q); } } catch { /* next time */ }
};
if ('caches' in window) setTimeout(picSave, 4000);
const foc = x => `<span class="dim foc">${esc(focusOf(EX({ x })))}</span>`, infoB = x => INFO[x] ? `<button class="ic inf" data-a="info" data-v="${x}" aria-label="About ${esc(EX({ x }).n)}">${svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.800v.01" stroke-width="2.200"/>')}</button>` : '';
const setT = q => q.k ? st(q) : pl(q.r, 'rep'), lastDay = x => { const h = hist(x)[0]; return h ? `<span class="ltr">Last trained ${when(h.t)}${DAYS(h.t) > 1 ? ', ' + day(h.t) : ''}</span>` : '<span class="dim">Not trained yet</span>'; }, lastSet = x => { const h = hist(x)[0]; return h ? `<span class="dim">Last set ${setT(h.s.at(-1))}, ${when(h.t)}</span>` : ''; };
const exRow = e => `<div class="row" style="padding:0"><button class="g" style="display:flex;align-items:center;gap:12px;padding:10px 0 10px 16px" data-a="go" data-v="exd" data-id="${e.id}"><span><b>${esc(e.n)}</b>${foc(e.id)}${lastSet(e.id)}</span></button><button style="width:56px;height:56px;display:grid;place-items:center;flex:none" data-a="star" data-v="${e.id}" ${P(!!e.show, true)} aria-label="Show ${esc(e.n)} in New workout">${starI(e.show)}</button></div>`;
const cntOf = l => `<span class="dim">${pl(l.length, 'exercise')}, ${l.filter(e => e.show).length} starred</span>`;
function libHTML() { // muscles with pictures; typing in search lists exercises instead
  const q = (F.q || '').trim().toLowerCase(), all = allEx(); if (!q) return MS.map(m => `<button class="row" data-a="go" data-v="mex" data-m="${m}">${pic(m)}<span class="g">${m}${cntOf(all.filter(e => e.m === m))}</span>${I.chev}</button>`).join('');
  return all.filter(e => e.n.toLowerCase().includes(q)).map(exRow).join('') || '<p style="padding:20px 16px">No exercise found here. Add it with New.</p>';
}
/* ===== summary ===== */
const FIGC = { std: [['#55555a', '#63393c', '#78292d', '#95262b', '#b5242a', '#d8252c', '#ff3038'], { base: '#7c7c82', hair: '#3a3a3e', trunk: '#36363a' }], dark: [['#3d4e74', '#5f5c63', '#81694f', '#a37a42', '#c48a35', '#e29d2a', '#ffb020'], { base: '#53638a', hair: '#0c1528', trunk: '#2a3b5f' }], light: [['#c9c2ba', '#d3bd9b', '#dcb97f', '#e5b566', '#eeb34d', '#f7b136', '#ffa800'], { base: '#b3aca5', hair: '#13203b', trunk: '#8f8c8c' }] }; let [RED, SKIN] = FIGC.std;
/* body figure for choosing muscles: dark red is primary, light red secondary */
function pickFig(s, t, e) {
  const seen = new Set, half = main => FIG[s].map(([m, d]) => {
    if (!C[m]) return `<path d="${d}" fill="${SKIN[m]}"/>`;
    const on = e.m === m || e.s.includes(m), key = main && !seen.has(m); seen.add(m);
    return `<path d="${d}" fill="${e.m === m ? RED[5] : on ? RED[2] : RED[0]}" data-a="bm" data-v="${m}"${key ? ` tabindex="0" role="button" aria-label="${m}" ${P(on, true)}` : ' aria-hidden="true"'}/>`;
  }).join('') + `<path d="${FIG[s + 'L']}" fill="none" stroke-width="1.600" stroke-opacity=".35" stroke-linecap="round" pointer-events="none"/>`;
  return `<div><h2>${t}</h2><svg viewBox="6 4 288 616" stroke="var(--c18181a)" stroke-width="1.200" stroke-linejoin="round" role="group" aria-label="${t} of the body"><g>${half(true)}</g><g transform="translate(300 0) scale(-1 1)">${half(false)}</g></svg></div>`;
}
document.addEventListener('keydown', e => {
  const p = e.target.closest?.('path[data-a]'); if (!p || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); const v = p.dataset.v, l = p.closest('svg').getAttribute('aria-label');
  p.dispatchEvent(new MouseEvent('click', { bubbles: true })); document.querySelector(`#app svg[aria-label="${l}"] path[tabindex][data-v="${v}"]`)?.focus();
});
let series = [];
function prog(id) {
  const h = hist(id).reverse(), bw = h.every(x => x.s.every(s => !s.k)), top = x => Math.max(...x.s.map(s => (bw ? s.r : s.k) || 0));
    series = h.map(x => ({ t: x.t, v: top(x) })); const all = h.flatMap(x => x.s), best = all.reduce((a, s) => (s.k || 0) > (a.k || 0) || ((s.k || 0) === (a.k || 0) && s.r > a.r) ? s : a), r1 = Math.max(...all.map(rm)), g = series.at(-1).v - series[0].v, u = bw ? ' reps' : ' kg';
  return `<section class="card"><div style="display:flex;justify-content:space-between;align-items:flex-end"><div><span class="dim">Top working set</span><br><b style="font-size:30px;line-height:1.2;font-weight:600">${f(series.at(-1).v, 2)}${u}</b></div>${series.length > 1 && g ? `<b style="font-size:15px;color:${g > 0 ? 'var(--c9be22d)' : 'var(--cc3c3c9)'};padding-bottom:6px">${g > 0 ? '+' : '−'}${f(Math.abs(g), 2)}${u} since ${day(series[0].t)}</b>` : ''}</div><svg class="chart" id="c1" role="img" aria-label="Top working set over time"></svg></section>
    <div class="rec"><div><b>${st(best).replace('\u00a0kg', ' kg')}</b><span>Best set</span></div><div><b>${r1 ? f(r1, 0) + ' kg' : '–'}</b><span>Estimated 1 rep max</span></div><div><b>${bw ? '–' : f(Math.max(...h.map(x => vol(x.s))), 0) + ' kg'}</b><span>Most volume in a workout</span></div></div>`;
}
/* body weight: the number, what changed, and a smooth curve with the goal line */
function hero(l) {
  if (!l.length) return ''; const c = l.at(-1), rg = F.bg || 0, p = rg ? l.filter(q => q.t >= noon(iso()) - rg * 864e5 - 36e5) : l, was = n => l.findLast(q => q.t <= c.t - n * 864e5 + 36e5), sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + f(Math.abs(n));
  const ch = [['7 days', was(7)], ['30 days', was(30)], ['since start', l.length > 1 && l[0]]].filter(q => q[1]);
  return `<section class="card hero"><span class="dim">${iso(c.t) === iso() ? "Today's weight" : 'Last weigh-in, ' + when(c.t)}</span><div class="hk">${f(c.v)}<small>kg</small></div>${ch.length ? `<div class="hc">${ch.map(([n, q]) => `<span><b>${sg(Math.round((c.v - q.v) * 10) / 10)} kg</b>${n}</span>`).join('')}</div>` : '<p class="dim" style="margin-top:6px">The curve starts with your next weigh-in.</p>'}${p.length > 1 ? curve(p, goals().bw?.k) : l.length > 1 ? '<p class="dim" style="padding:28px 0;text-align:center">Fewer than two weigh-ins in this time.</p>' : ''}${l.length > 3 ? `<div class="hr">${[[30, 'Month'], [90, '3 months'], [365, 'Year'], [0, 'All']].map(([v, n]) => `<button data-a="bg" data-v="${v}" ${P(rg, v)}>${n}</button>`).join('')}</div>` : ''}</section>`;
}
function curve(p, goal) {
  const W = 340, H = 140, v = p.map(q => q.v); let a = Math.min(...v), b = Math.max(...v); const g = goal && goal > a - 6 && goal < b + 6; if (g) { a = Math.min(a, goal); b = Math.max(b, goal); }
  const z = Math.max(.6, (b - a) * .18); a -= z; b += z; const t0 = p[0].t, t1 = p.at(-1).t, Y = n => 10 + (b - n) / (b - a) * (H - 20), q = p.map(o => [8 + (o.t - t0) / (t1 - t0 || 1) * (W - 20), Y(o.v)]), e = q.at(-1), dd = t => day(t, { day: 'numeric', month: 'short', year: 'numeric' });
  let d = 'M' + q[0]; for (let i = 1; i < q.length; i++) { const m = (q[i - 1][0] + q[i][0]) / 2; d += `C${m} ${q[i - 1][1]} ${m} ${q[i][1]} ${q[i]}`; }
  return `<svg class="cv" viewBox="0 0 ${W} ${H + 22}" role="img" aria-label="Body weight from ${f(v[0])} to ${f(v.at(-1))} kg"><defs><linearGradient id="cvg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--al)" stop-opacity=".45"/><stop offset="1" stop-color="var(--al)" stop-opacity="0"/></linearGradient></defs><path d="${d}L${e[0]} ${H}L${q[0][0]} ${H}Z" fill="url(#cvg)"/>${g ? `<path d="M0 ${Y(goal)}H${W}" stroke="var(--cffffff)" stroke-opacity=".6" stroke-dasharray="3 5"/><text x="2" y="${Y(goal) - 6}" fill="var(--cffffff)">goal ${f(goal)}</text>` : ''}<path d="${d}" fill="none" stroke="var(--al)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${p.length < 16 ? q.slice(0, -1).map(o => `<circle cx="${o[0]}" cy="${o[1]}" r="3" fill="var(--al)"/>`).join('') : ''}<circle cx="${e[0]}" cy="${e[1]}" r="9" fill="var(--al)" fill-opacity=".3"/><circle cx="${e[0]}" cy="${e[1]}" r="4.500" fill="var(--cffffff)"/><text x="2" y="${H + 17}">${dd(t0)}</text><text x="${W - 2}" y="${H + 17}" text-anchor="end">${dd(t1)}</text></svg>`;
}
/* balance inside a muscle: how the working sets split between its parts, and which part should get more
   the shares are a rule of thumb: parts that other lifts train anyway (front shoulders, glutes, lower back) are never asked for */
const SHARE = { Back: [[['Lats'], .33], [['Upper back'], .33]], Chest: [[['Upper'], .25], [['Mid', 'Lower'], .33]], Shoulders: [[['Side'], .25], [['Rear'], .15]], Legs: [[['Quads'], .25], [['Hamstrings'], .2], [['Calves'], .1]], Triceps: [[['Long head'], .3]] };
const partSets = ws => { const o = {}; for (const w of ws) for (const e of w.ex) { const q = EX(e), n = work(e).length; if (n && (PARTS[q.m] || []).includes(q.p)) (o[q.m] ??= {})[q.p] = (o[q.m][q.p] || 0) + n; } return o; };
const short = (m, p) => m === 'Back' ? area(m, p) : p.toLowerCase();
function balance(m, c, weeks = 1) { // null: too few sets to say anything
  const n = Object.values(c || {}).reduce((a, b) => a + b, 0); if (n < 5 || !SHARE[m] || m === 'Back' && weeks <= 1.5 && bOn()) return null; const has = l => l.reduce((a, p) => a + (c[p] || 0), 0);
  const low = SHARE[m].map(([l, k]) => ({ l, k, v: has(l) })).filter(q => q.v / n < q.k - .02).sort((a, b) => a.v / n / a.k - b.v / n / b.k)[0], top = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; if (!low) return { ok: true, n };
  const p = low.l[0], add = Math.min(4, Math.max(2, Math.ceil((low.k * n - low.v) / (1 - low.k) / weeks))), all = allEx().filter(e => e.m === m && e.p === p && e.show), x = (all.find(e => hist(e.id).length) || all[0])?.id;
  const most = c[top] / n >= .6 ? 'mostly ' + short(m, top) : 'needs more ' + short(m, p), did = low.v ? `Only ${low.v} of ${n} sets were for ${m === 'Triceps' ? 'the ' : ''}${area(m, p)}.` : `None of your ${n} sets were for ${m === 'Triceps' ? 'the ' : ''}${area(m, p)}.`;
  return { ok: false, n, p, x, most, gap: low.k * n - low.v, why: `${did} ${weeks > 1.5 ? `Add about ${add} sets a week` : `Next time add ${add} sets`}${x ? ', like ' + EX({ x }).n : ''}.` };
}
function balCard() { // last 7 days
  const o = partSets(past().filter(([, w]) => w.start >= ago(6)).map(q => q[1])), ms = Object.keys(C).filter(m => o[m] && SHARE[m]); if (!ms.length) return '';
  return `<h2 style="padding:4px 6px 0">Balance</h2><section class="card bal">${ms.map(m => { const c = o[m], n = Object.values(c).reduce((a, b) => a + b, 0), b = balance(m, c), ps = PARTS[m]; return `<div><div class="bh"><b>${m}</b><span class="${b ? b.ok ? 'ok' : 'hi' : 'dim'}">${b ? b.ok ? 'Balanced' : cap(b.most) : m === 'Back' && bOn() ? 'Alternates' : 'Too few sets to tell'}</span></div><div class="bb" role="img" aria-label="${ps.map(p => area(m, p) + ' ' + (c[p] || 0)).join(', ')}">${ps.map((p, i) => c[p] ? `<i style="flex:${c[p]};background:color-mix(in srgb,${C[m]} ${[100, 62, 36, 20][i]}%,var(--c18181a))"></i>` : '').join('')}</div><div class="bl">${ps.map((p, i) => `<span${c[p] ? '' : ' class="dim"'}><i class="dot" style="background:color-mix(in srgb,${C[m]} ${[100, 62, 36, 20][i]}%,var(--c18181a))"></i>${cap(short(m, p))} <b>${c[p] || 0}</b></span>`).join('')}</div>${b && !b.ok ? `<p>${esc(b.why)}</p>` : ''}</div>`; }).join('')}</section>`;
}
const SUM = {
  w() {
    const k = week(), sh = m => RED[Math.min(6, Math.ceil((k[m] || 0) / 2))], l = Object.keys(C).sort((a, b) => (k[b] || 0) - (k[a] || 0)), n = past().filter(([, w]) => w.start >= ago(6));
    const fig = (s, t) => { const g = FIG[s].map(([m, d]) => `<path d="${d}" fill="${SKIN[m] || sh(m)}"/>`).join('') + `<path d="${FIG[s + 'L']}" fill="none" stroke-width="1.600" stroke-opacity=".35" stroke-linecap="round"/>`; return `<div><h2>${t}</h2><svg viewBox="6 4 288 616" stroke="var(--c18181a)" stroke-width="1.200" stroke-linejoin="round" role="img" aria-label="${t} of the body, redder means more sets"><g>${g}</g><g transform="translate(300 0) scale(-1 1)">${g}</g></svg></div>`; };
    return `<section class="card body"><div><h2>Sets</h2>${l.map(m => `<div class="l"${k[m] ? '' : ' style="color:var(--dim)"'}><i class="dot" style="background:${sh(m)}"></i><span>${m}</span><b class="${(k[m] || 0) > recW(m)[1] && !goals().mus[m]?.s ? 'hi' : !isOpt(m) && (k[m] || 0) >= recW(m)[0] ? 'ok' : ''}">${k[m] || 0}${isOpt(m) ? '' : `<small>/${recT(recW(m))}</small>`}</b></div>`).join('')}</div>${fig('F', 'Front')}${fig('B', 'Back')}</section>
    ${(q => `<section class="card"><b>${q.length ? 'Still to train' : 'Nothing left to train'}</b><p class="dim" style="margin-top:2px">${q.length ? 'Sets left to the recommended number in 7 days' : 'Every muscle has its recommended sets in 7 days.'}</p>${q.length ? `<div class="todo">${q.map(([m, n]) => `<div>${dot(m)}<span>${m}</span><b>${n}</b></div>`).join('')}</div>` : ''}</section>`)(Object.keys(C).map(m => [m, recW(m)[0] - (k[m] || 0)]).filter(q => q[1] > 0).sort((a, b) => b[1] - a[1]))}
    <section class="card dim"><div style="display:flex;justify-content:space-between"><span>No sets</span><span>11 or more</span></div><div class="scale">${RED.map(c => `<i style="background:${c}"></i>`).join('')}</div>Working sets in 7 days / recommended for a week. Warm-ups are not counted.</section>
    <div class="stats s4"><div><b>${n.length}</b><span class="dim">workout${n.length === 1 ? '' : 's'}</span></div><div><b>${Object.values(k).reduce((a, b) => a + b, 0)}</b><span class="dim">working sets</span></div><div><b>${f(n.reduce((a, [, w]) => a + nReps(w), 0), 0)}</b><span class="dim">reps</span></div><div><b>${l.filter(m => !k[m]).length}</b><span class="dim">muscles missed</span></div></div>${balCard()}`;
  },
  y() { // the whole year on one screen: a filled dot is a day with a workout; tapping a muscle below shows only its days
    const now = new Date(), ty = now.getFullYear(), y = F.yr ?? ty, all = past(), first = all.length ? new Date(all.at(-1)[1].start).getFullYear() : ty, ws = all.map(q => q[1]).filter(w => new Date(w.start).getFullYear() === y), days = {}, td = iso();
    for (const w of ws) { const q = days[iso(w.start)] ??= new Set; Object.keys(mus(w)).forEach(m => q.add(m)); }
    const ks = Object.keys(days).sort(), cnt = Object.keys(C).map(m => [m, ks.filter(d => days[d].has(m)).length]).filter(q => q[1]).sort((a, b) => b[1] - a[1]), fm = cnt.some(q => q[0] === F.ym) ? F.ym : '', on = new Set(ks.filter(d => !fm || days[d].has(fm)));
    const month = m => { const a = new Date(y, m, 1, 12), ds = [...Array(new Date(y, m + 1, 0).getDate())].map((_, d) => iso(new Date(y, m, d + 1, 12))), n = ds.filter(d => on.has(d)).length, l = day(a, { month: 'long' }); return `<button data-a="mon" data-v="${m}" aria-label="${l}: ${pl(n, 'training day')}, open the month"><span class="ym${n ? ' has' : ''}">${l.slice(0, 3)}${n ? `<b>${n}</b>` : ''}</span><span class="yd">${'<i class="e"></i>'.repeat((a.getDay() + 6) % 7)}${ds.map(d => `<i class="${on.has(d) ? 'on' : ''}${d === td ? ' t' : ''}"></i>`).join('')}</span></button>`; };
    const big = m => { const a = new Date(y, m, 1, 12); return `<section class="card mo">${[...'MTWTFSS'].map(h => `<span class="dim">${h}</span>`).join('')}${'<span></span>'.repeat((a.getDay() + 6) % 7)}${[...Array(new Date(y, m + 1, 0).getDate())].map((_, d) => { const k = iso(new Date(y, m, d + 1, 12)), t = k === td ? ' t' : ''; return on.has(k) ? `<button class="on${t}" data-a="day" data-v="${k}" aria-label="Open workout from ${day(noon(k))}">${d + 1}</button>` : `<span class="n${t}">${d + 1}</span>`; }).join('')}<button class="ya" data-a="mon" data-v="">Whole year</button>${only}</section>`; };
    const only = fm ? `<button class="ya" data-a="ym" data-v="${fm}">Only ${fm.toLowerCase()} days. Show all</button>` : '', mo = F.mo, nav = (a, v, l, off, x = '') => `<button class="ic" data-a="${a}" data-v="${v}" aria-label="${l}"${x}${off ? ' disabled' : ''}>${I.back}</button>`, flip = ' style="transform:scaleX(-1)"', ttl = t => `<h2 style="flex:1;text-align:center;font-size:26px">${t}</h2>`;
    const head = mo == null ? `<div class="hd b">${nav('yr', y - 1, 'Earlier year', y <= first)}${ttl(y)}${nav('yr', y + 1, 'Later year', y >= ty, flip)}</div><section class="card yr">${[...Array(12)].map((_, m) => month(m)).join('')}${only}</section>`
      : `<div class="hd b">${nav('mon', mo - 1, 'Earlier month', y <= first && !mo)}${ttl(day(new Date(y, mo, 1, 12), { month: 'long' }) + ' ' + y)}${nav('mon', mo + 1, 'Later month', y >= ty && mo >= now.getMonth(), flip)}</div>${big(mo)}`;
    if (!ks.length) return head + `<p class="dim" style="text-align:center;padding:8px">${sure.w || conn === 2 ? `No workouts in ${y} yet.` : 'Loading…'}</p>`;
    const pm = [...Array(12)].map((_, m) => ks.filter(d => +d.slice(5, 7) === m + 1).length), top = Math.max(...pm), wk = [...new Set(ks.map(d => { const t = new Date(noon(d)); t.setDate(t.getDate() - (t.getDay() + 6) % 7); return iso(t); }))]; let run = 0, best = 0;
    wk.forEach((k, i) => { run = i && Math.round((noon(k) - noon(wk[i - 1])) / 864e5) === 7 ? run + 1 : 1; best = Math.max(best, run); });
    const sum = g => ws.reduce((a, w) => a + g(w), 0), mx = cnt[0]?.[1] || 1, kv = (a, b) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`;
    return head + `<section class="card"><span class="dim">In ${y}</span><b style="display:block;font-size:24px;line-height:1.3;font-weight:600">You trained on ${pl(ks.length, 'day')}</b></section>
    ${cnt.length ? `<h2 style="padding:4px 6px 0">What you trained</h2><div class="list">${cnt.map(([m, n]) => `<button class="row" data-a="ym" data-v="${m}" ${P(fm, m)}>${pic(m)}<span class="g">${m}<span class="yb"><i style="width:${n / mx * 100}%;background:${C[m]}"></i></span></span><b>${n}×</b></button>`).join('')}</div>` : ''}
    <h2 style="padding:4px 6px 0">Year in numbers</h2><section class="card">${kv('Best month', `${day(new Date(y, pm.indexOf(top), 1, 12), { month: 'long' })}, ${pl(top, 'day')}`)}${kv('Weeks in a row with a workout', best)}${kv('Working sets', f(sum(nSets), 0))}${kv('Reps', f(sum(nReps), 0))}${kv('Lifted', f(sum(lifted), 0) + '\u00a0kg')}</section>`;
  },
  b() {
    const e = F.b ??= { d: iso(), kg: '' }, ks = Object.keys(D.b).sort(), l = ks.filter(k => D.b[k].kg), sh = shots(), bser = l.map(k => ({ t: noon(k), v: D.b[k].kg }));
    return hero(bser) + (l.length ? bodyPower() : '') + `<section class="card stack"><div class="two"><label class="f">Weight in kg<input id="bw" data-i="bw" inputmode="decimal" autocomplete="off" value="${esc(e.kg)}" placeholder="${l.length ? f(bser.at(-1).v) : '80.5'}"></label><label class="f">Date<input id="bd" data-i="bd" type="date" value="${e.d}" max="${iso()}"></label></div>
    ${assets ? `<div class="ph">${files.map((x, i) => `<div><img src="${x.url}" alt="New photo"><button class="x" data-a="unf" data-x="${i}" aria-label="Remove photo">×</button></div>`).join('')}<label class="add"${files.length ? '' : ' style="grid-column:span 3;aspect-ratio:auto;min-height:56px"'}>+ Add photos<input type="file" id="pf" accept="image/*" multiple aria-label="Add photos"></label></div>` : ''}<button class="pri" id="bs" data-a="bsave">Save</button></section>
    ${sh.length ? `<div class="hd" style="padding-right:0"><h2 style="flex:1">Photos</h2>${sh.length > 1 ? '<button class="pill" style="background:var(--c2a2a2e);color:var(--cffffff)" data-a="go" data-v="cmp">Compare</button>' : ''}</div><div class="ph">${sh.slice(-30).reverse().map(x => `<button data-a="go" data-v="bent" data-id="${x.d}" aria-label="Photo from ${day(noon(x.d))}"><img loading="lazy" src="${LOCAL.pic(x.i)}" alt=""><span style="position:absolute;left:0;right:0;bottom:0;padding:4px 8px;background:#0a0a0bb0;font-size:13px">${day(noon(x.d))}</span></button>`).join('')}</div>` : ''}
    ${ks.length ? `<h2 style="padding:0 6px">Entries</h2><div class="list">${ks.reverse().slice(0, 60).map(k => `<button class="row" data-a="go" data-v="bent" data-id="${k}"><span class="g">${day(noon(k), { day: 'numeric', month: 'short', year: 'numeric' })}${D.b[k].ph?.length ? `<span class="dim">${pl(D.b[k].ph.length, 'photo')}</span>` : ''}</span><b>${D.b[k].kg ? f(D.b[k].kg) + ' kg' : ''}</b>${I.chev}</button>`).join('')}</div>` : ''}`;
  }
};
/* ===== goals: workouts and muscles per week, exercise weights, body weight ===== */
const goals = () => ({ wk: 4, bw: null, ...cfg().goals, mus: { ...cfg().goals?.mus }, ex: { ...cfg().goals?.ex } });
const setGoals = g => { if (!can('s')) return false; put('s', 'main', { ...cfg(), goals: structuredClone(g) }); return true; };
const thisWeek = () => inSpan(monday(0), monday(-1));
const timesOf = m => new Set(thisWeek().filter(w => mus(w)[m]).map(w => iso(w.start))).size;
const setsOf = m => thisWeek().reduce((a, w) => a + (mus(w)[m] || 0), 0);
const streak = n => { let c = inSpan(monday(0), monday(-1)).length >= n ? 1 : 0; for (let i = 1; i < 520 && inSpan(monday(i), monday(i - 1)).length >= n; i++) c++; return c; };
const goalText = g => (g.r ? g.r + (g.k ? '\u00a0×\u00a0' : g.r === 1 ? ' rep' : ' reps') : '') + (g.k ? f(g.k, 2) + '\u00a0kg' : '');
const hits = (q, g) => (q.k || 0) >= (g.k || 0) && (q.r || 0) >= (g.r || 1);
function exGoal(x) { // best result that counts toward the goal, and how far it is
  const g = goals().ex[x], all = hist(x).flatMap(q => q.s), ok = all.filter(q => q.r >= (g.r || 1)), b = g.k ? Math.max(0, ...ok.map(q => q.k || 0)) : Math.max(0, ...all.map(q => q.r)), t = g.k || g.r;
  return { g, b, p: Math.min(1, b / t), done: all.some(q => hits(q, g)), left: g.k ? f(Math.max(0, t - b), 2) + ' kg to go' : pl(Math.max(0, t - b), 'rep') + ' to go' };
}
function bwGoal() { const g = goals().bw, l = Object.keys(D.b).sort().filter(k => D.b[k].kg), now = l.length ? D.b[l.at(-1)].kg : null; if (!g || now == null) return { g, now, p: 0 }; const a = g.from ?? now, t = g.k - a, done = t < 0 ? now <= g.k : t > 0 ? now >= g.k : Math.abs(now - g.k) < .05; return { g, now, done, p: done ? 1 : t ? Math.max(0, Math.min(1, (now - a) / t)) : 0 }; }
const ticks = (n, t) => `<span class="gt">${[...Array(t)].map((_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`;
const line1 = (p, done) => `<span class="gl"><i style="width:${p * 100}%${done ? ';background:var(--c9be22d)' : ''}"></i></span>`;
const stp = (l, v, a, k, sub = '') => `<div class="row"><span class="g">${l}${sub ? `<span class="dim">${sub}</span>` : ''}</span><button class="ic" data-a="${a}" data-v="${k}" data-x="-1" aria-label="Less">−</button><b style="width:36px;text-align:center">${v}</b><button class="ic" data-a="${a}" data-v="${k}" data-x="1" aria-label="More">+</button></div>`;
function weekCard() {
  const g = goals(), n = thisWeek().length, c = streak(g.wk), ms = Object.keys(C).filter(m => g.mus[m]?.n), xs = Object.keys(g.ex).map(x => ({ x, ...exGoal(x) })).filter(q => !q.done).sort((a, b) => b.p - a.p).slice(0, 2);
  return `<button class="card wkc" data-a="go" data-v="goals" aria-label="Goals, ${n} of ${g.wk} workouts this week"><span class="wl"><b>This week</b>${ticks(n, g.wk)}<b>${n}/${g.wk}</b></span>${ms.length ? `<span class="gm">${ms.map(m => { const t = timesOf(m), ok = t >= g.mus[m].n; return `<span${ok ? ' class="ok"' : ''}>${dot(m)}${m} <b>${t}/${g.mus[m].n}</b></span>`; }).join('')}</span>` : ''}${xs.map(q => `<span class="gx"><span><span>${esc(EX({ x: q.x, n: exName(q.x) }).n)}</span><b>${q.g.k ? f(q.b, 2) + ' / ' + f(q.g.k, 2) + ' kg' : q.b + ' / ' + pl(q.g.r, 'rep')}</b></span>${line1(q.p)}</span>`).join('')}${c > 1 ? `<span class="dim">Goal met ${c} weeks in a row</span>` : ''}</button>`;
}
function nextUp() { // the workout that is ready soonest; when more are ready, the muscle that waited longest compared with how often it should be trained
  const g = goals(), p = past(); if (!p.length) return null; const t0 = noon(iso()), age = w => Math.round((t0 - noon(iso(w.start))) / 864e5), last = {}; for (const [, w] of p) for (const m in mus(w)) last[m] ??= w;
  const toMon = Math.round((noon(iso(monday(-1))) - t0) / 864e5), all = Object.keys(C).filter(m => last[m] || g.mus[m]?.n), near = all.filter(m => g.mus[m]?.n || age(last[m]) < 60);
  const l = (near.length ? near : all).map(m => { const n = g.mus[m]?.n, a = last[m] ? age(last[m]) : 21; return { m, a, w: last[m], v: a / (7 / (n || 1.5)), d: Math.max(0, 2 - a, n && timesOf(m) >= n ? toMon : 0) }; }).sort((a, b) => a.d - b.d || b.v - a.v);
  const b = l[0]; if (!b) return null; if (!b.w) return { ms: [b.m], fresh: b.m, d: b.d };
  // everything trained lately still rests: offer a main muscle that has not been trained yet or for a long time
  const miss = b.d > 0 && ['Chest', 'Back', 'Legs', 'Shoulders', 'Biceps', 'Triceps'].find(m => !last[m] || age(last[m]) >= 60); if (miss) return { ms: [miss], fresh: miss, d: 0, w: last[miss] };
  return { ms: Object.keys(mus(b.w)).filter(m => (l.find(q => q.m === m)?.d ?? 0) <= b.d), w: b.w, d: b.d };
}
function nextCard() {
  if (active()) return ''; const np = nextGroup(); if (np) return `<button class="card nx" data-a="tnext">${dots(np.ms.slice(0, 4))}<span class="g"><span class="dim">${np.k === iso() ? 'Train today' : 'Train next, ' + dayTxt(np.k)}</span><b>${mList(bName(np.ms, np.bs))}</b><span class="dim">${np.moved ? `You trained ${mList(np.moved).toLowerCase()} today, so the plan moved<br>` : np.mix ? 'Left over from your last workouts<br>' : np.add ? cap(mList(np.add)) + ' left from last time<br>' : ''}${np.then.map(([k, l]) => `${cap(dayTxt(k))}: ${mList(l).toLowerCase()}`).join('<br>')}</span></span><span class="go">${svg('<path d="M8 5.500v13l11-6.500z" fill="currentColor"/>')}</span></button>`; const q = nextUp(); if (!q) return ''; const join = a => a.slice(0, 3).map((m, i) => i ? m.toLowerCase() : m).join(', ');
  return `<button class="card nx" data-a="tnext">${dots(q.ms.slice(0, 4))}<span class="g"><span class="dim">Train next</span><b>${join(bName(q.ms, bOn() && !q.fresh && bNext()))}</b><span class="dim">${q.fresh ? q.w ? 'Last: ' + when(q.w.start) : goals().mus[q.fresh]?.n ? 'You have a goal but no sets yet' : 'Not trained yet' : (q.d ? dayWord(q.d) + ', last: ' : 'Last: ') + when(q.w.start)}</span></span><span class="go">${svg('<path d="M8 5.500v13l11-6.500z" fill="currentColor"/>')}</span></button>`;
}

/* ===== coach: today's goal, stuck exercises, easy week. Everything is worked out from the log =====
   rep range and weight step: own ones of the exercise, otherwise the common range from Settings */
const rngOf = x => D.x[x]?.rng || cfg().rng || [6, 12], STEPS = [.5, 1, 1.25, 2, 2.5, 5, 10];
const stepK = (x, k) => D.x[x]?.step || (k < 10 ? 1 : k < 30 ? 2 : 2.5), r2 = n => Math.round(n * 100) / 100;
const easyL = () => cfg().eas || [], easyAt = t => easyL().some(([a, b]) => t >= a && t < b), easyNow = () => easyL().find(([a, b]) => Date.now() >= a && Date.now() < b);
const histN = (x, before, skip) => hist(x, before, skip).filter(q => !easyAt(q.t)); // easy weeks are lighter on purpose, so they never count as a drop
const topK = s => Math.max(...s.map(q => q.k || 0)), lighter = (x, k) => { const p = stepK(x, k), n = Math.max(p, k - Math.max(p, Math.round(k * .1 / p) * p)); return n < k ? r2(n) : k; };
function target(x, skip, pn) { // the lightest honest step forward: one more rep, and more weight once every set reached the top of the range
  const h = histN(x, Infinity, skip)[0]; if (!h) return null; const [lo, hi] = rngOf(x), K = topK(h.s), rb = D.x[x]?.rb, p = stepK(x, K), n0 = pn || preOf(x).n;
  let l = h.s.map(q => ({ k: q.k || null, r: q.r })), why = ''; const top = l.filter(q => (q.k || 0) === K), low = Math.min(...top.map(q => q.r));
  if (easyNow()) { l = l.slice(0, Math.ceil(l.length / 2)).map(q => ({ k: q.k && lighter(x, q.k), r: K ? q.r : Math.max(1, Math.round(q.r * .7)) })); return { l, why: 'Easy week: lighter and fewer sets. Stop well before failure.' }; }
  if (rb && rb.t > h.t && K) { l = l.map(q => ({ ...q, k: Math.min(q.k || 0, rb.k) || null })); why = 'Lighter on purpose. Clean reps, then build back up.'; }
  else if (Date.now() - h.t > 21 * 864e5) why = `Last done ${when(h.t)}. Matching it is enough today.`;
  else if (low >= hi && K) { const k = r2(K + p); for (const q of top) { q.r = Math.min(hi, Math.max(lo, Math.floor((K * (1 + Math.min(q.r, 20) / 30) / k - 1) * 30) - 1)); q.k = k; } why = `Every set reached ${hi} reps, so more weight. ${lo} or more reps is fine.`; }
  else if (low >= hi) why = `Every set reached ${hi} reps. Add weight or a harder variation.`;
  else if (K && Math.max(...top.map(q => q.r)) < lo && K - p > 0) { for (const q of top) { q.k = r2(K - p); q.r = lo; } why = `Every set was under ${lo} reps, so a little lighter.`; }
  else { top.find(q => q.r === low).r++; why = `One more rep than last time. More weight at ${hi} reps in every set.`; }
  while (n0 > l.length) l.push({ ...l.at(-1) }); return { l, why };
}
const tgtText = l => l.every(q => q.k === l[0].k) ? (l[0].k ? f(l[0].k, 2) + '\u00a0kg × ' : '') + l.map(q => q.r).join(', ') + (l[0].k ? '' : ' reps') : l.map(st).join(', ');
/* workouts since the last step forward: more weight than before, or more reps at that weight (best set, or the best three together) */
function stall(x, before = Infinity) {
  const rb = D.x[x]?.rb?.t || 0, h = histN(x, before), t = h[0]?.t || 0, l = h.filter(q => q.t > t - 120 * 864e5 && q.t > rb).reverse(); if (l.length < 4 || Math.min(before, Date.now()) - t > 21 * 864e5) return 0;
  const at = (s, k) => s.filter(q => (q.k || 0) >= k).map(q => q.r).sort((a, b) => b - a), sum = a => a.slice(0, 3).reduce((p, q) => p + q, 0); let last = 0;
  l.forEach((q, i) => { if (!i) return; const k = topK(q.s), n = at(q.s, k), old = l.slice(0, i).map(z => at(z.s, k)).filter(z => z.length); if (!old.length || n[0] > Math.max(...old.map(z => z[0])) || sum(n) > Math.max(...old.map(sum))) last = i; });
  const n = l.length - 1 - last; return n >= 3 ? n : 0;
}
function tired() { // several exercises lower at once, and no easy week lately
  const now = Date.now(), last = Math.max(0, ...easyL().map(q => q[1])); if (easyNow() || now - last < 21 * 864e5 || now < (cfg().dlno || 0)) return null;
  const xs = [...new Set(inSpan(now - 14 * 864e5, now + 1).filter(w => !w.on).flatMap(w => w.ex.filter(e => work(e).length).map(e => e.x)))], l = xs.map(x => ({ x, h: histN(x) })).filter(q => q.h.length > 2 && !(D.x[q.x]?.rb?.t > q.h[3]?.t));
  const dn = l.filter(({ h }) => { const o = h.slice(1, 4); return topK(h[0].s) <= Math.max(...o.map(q => topK(q.s))) && power(topSet(h[0].s)) < Math.max(...o.map(q => power(topSet(q.s)))) * .97; }); return dn.length > 2 && dn.length >= l.length / 2 ? dn.map(q => q.x) : null;
}
const btn2 = (a, l, c, v = '') => `<button class="${c}" data-a="${a}" data-v="${v}">${l}</button>`;
function easyCard() {
  const e = easyNow(); if (e) return `<section class="card coach"><b>Easy week until ${day(e[1], { weekday: 'long', day: 'numeric', month: 'short' })}</b><p>Goals are about 10% lighter with half the sets. Your progress is not judged by this week.</p><div class="two">${btn2('ezend', 'End it now', 'sec')}</div></section>`;
  const t = tired(); if (!t) return ''; return `<section class="card coach"><b>Time for an easy week?</b><p>${pl(t.length, 'exercise')} went down: ${t.slice(0, 3).map(x => esc(EX({ x, n: exName(x) }).n)).join(', ')}${t.length > 3 ? ' and more' : ''}. A lighter week can help you recover.</p><div class="two">${btn2('ezgo', 'Start easy week', 'pri')}${btn2('ezno', 'Not now', 'sec')}</div></section>`;
}
function weekSum() { // last week in three lines, until it is closed
  const k = iso(monday(1)); if (ls.get('wsum', '') === k) return ''; const R = report('w', 1); if (!R.ws.length) return ''; const nm = l => l.slice(0, 3).map(e => esc(e.n)).join(', ') + (l.length > 3 ? ` and ${l.length - 3} more` : ''), up = R.ex.filter(e => e.k === 'up').sort((a, b) => (b.p || 0) - (a.p || 0)), sk = R.ex.filter(e => stall(e.x, R.b)), a = advice(R, 'w')[0];
  return `<section class="card coach"><div class="ct"><b>Last week</b><button class="ic" data-a="wsx" data-v="${k}" aria-label="Close last week">${I.x}</button></div><p><span class="dim">Better</span>${up.length ? nm(up) : 'Nothing this time'}</p><p><span class="dim">Stuck</span>${sk.length ? nm(sk) : 'Nothing'}</p><p><span class="dim">One thing for this week</span><b>${esc(a.h)}</b>${esc(a.p)}</p>${btn2('jump', 'Open report', 'sec', 'sum').replace('data-a', 'data-t="r" data-a')}</section>`;
}
/* body weight next to strength: the last two weeks against the four weeks before them */
function bodyPower() {
  const now = Date.now(), a = now - 14 * 864e5, b = now - 42 * 864e5, avg = l => l.reduce((p, q) => p + q, 0) / l.length, kg = (x, y) => Object.keys(D.b).filter(k => D.b[k].kg && noon(k) >= x && noon(k) < y).map(k => D.b[k].kg), n = kg(a, now + 864e5), o = kg(b, a);
  const xs = [...new Set(inSpan(a, now + 1).flatMap(w => w.ex.map(e => e.x)))].map(x => { const h = histN(x).filter(q => q.t >= b && topK(q.s)), best = l => Math.max(...l.map(q => power(topSet(q.s)))), p = h.filter(q => q.t >= a), q = h.filter(z => z.t < a); return p.length && q.length ? (best(p) / best(q) - 1) * 100 : null; }).filter(q => q != null);
  const head = '<section class="card coach"><b>Weight and strength</b>'; if (!n.length || !o.length || xs.length < 2) return head + `<p>${!n.length || !o.length ? 'Log your weight about once a week' : 'Train at least two exercises regularly'} and in a few weeks you will see here whether strength grows with your weight or drops with it.</p></section>`;
  const w = avg(n) - avg(o), s = avg(xs), wd = Math.abs(w) < avg(o) * .005 ? 0 : Math.sign(w), sd = Math.abs(s) < 1.5 ? 0 : Math.sign(s), sg = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + f(Math.abs(v), d);
  const T = { '1,1': 'You are gaining weight and strength together.', '1,0': 'Your weight is going up but strength stays. Look at the goals of your main exercises.', '1,-1': 'Your weight is going up while strength drops. Check your sleep, and whether you need an easier week.', '0,1': 'Your weight is steady and strength is growing.', '0,0': 'Weight and strength are both steady.', '0,-1': 'Your weight is steady but strength drops. Check your sleep, and whether you need an easier week.', '-1,1': 'You are losing weight and still getting stronger.', '-1,0': 'You are losing weight and keeping your strength.', '-1,-1': 'Strength is dropping along with your weight. Losing more slowly, enough protein and sleep help to keep it.' };
  return head + `<div class="bps"><span><b>${sg(w, 1)} kg</b><span class="dim">body weight</span></span><span><b style="color:${sd > 0 ? 'var(--c9be22d)' : sd < 0 ? 'var(--cff6b66)' : 'inherit'}">${sg(s, 1)}%</b><span class="dim">strength, ${pl(xs.length, 'exercise')}</span></span></div><p>${T[wd + ',' + sd]}</p><p class="dim">Last 2 weeks against the 4 weeks before.</p></section>`;
}
const stuckRow = (x, n, at) => `<button class="tg stk" data-a="stuck" data-v="${esc(x)}" data-n="${n}"${at == null ? '' : ` data-x="${at}"`}><span class="g">No progress in ${n} workouts</span><span class="go2">Options</span></button>`;
function goalCard(x) { const t = target(x); if (!t) return ''; const n = easyNow() ? 0 : stall(x); return `<section class="card coach"><span class="dim">Next goal</span><h2>${tgtText(t.l)}</h2><p>${t.why}</p>${n ? stuckRow(x, n) : ''}</section>`; }
const rngRows = (x, dlg) => { const [a, b] = x ? rngOf(x) : cfg().rng || [6, 12], row = (l, k, v) => `<div class="row"${dlg ? ' style="padding:0;border:0;min-height:44px;gap:6px"' : ''}><span class="g${dlg ? ' dim' : ''}"${dlg ? ' style="margin:0"' : ''}>${l}</span><button class="ic" data-a="rng" data-v="-1" data-k="${k}" data-id="${esc(x || '')}" aria-label="${l}, less">−</button><b style="width:44px;text-align:center">${v}</b><button class="ic" data-a="rng" data-v="1" data-k="${k}" data-id="${esc(x || '')}" aria-label="${l}, more">+</button></div>`; return row('Reps from', 'a', a) + row('Reps to', 'b', b) + (x ? row('Weight step, kg', 's', D.x[x]?.step ? f(D.x[x].step, 2) : 'Auto') : ''); };
const setX = (x, g) => { const { id, ...e } = EX({ x, n: exName(x) }), n = structuredClone(e); g(n); put('x', x, n); };
const ADDB = '<button class="dash" style="border-style:solid" data-a="addx">+ Add exercise</button>', PLUS = svg('<circle cx="12" cy="12" r="9.500"/><path d="M12 8v8M8 12h8"/>'), nextEx = w => w.ex.findIndex(e => !e.f && !e.off);
/* recommended working sets, from and to: in a week and in one workout. A weekly goal set by the user comes first */
const REC = { Chest: [12, 16], Back: [14, 18], Traps: [4, 6], Shoulders: [10, 14], Biceps: [8, 12], Triceps: [8, 12], Forearms: [3, 6], Legs: [12, 18], Abs: [6, 10] }, RECD = { Chest: [6, 8], Back: [7, 9], Traps: [3, 4], Shoulders: [6, 8], Biceps: [4, 6], Triceps: [4, 6], Forearms: [2, 3], Legs: [10, 13], Abs: [3, 5] };
const recW = m => { const s = goals().mus[m]?.s; return s ? [s, s] : isOpt(m) ? [0, Infinity] : REC[m]; }, recT = ([a, b]) => a === b ? a : a + '–' + b;
/* one workout: the weekly goal split by its times a week, 15 sets in 2 workouts = 7-8; without both numbers the recommended range */
const recD = m => { const { s, n } = goals().mus[m] || {}; return s && n ? [Math.max(1, Math.floor(s / n)), Math.ceil(s / n)] : isOpt(m) ? [0, Infinity] : RECD[m]; };
function aim(w) { // sets per muscle in this workout against the recommended number
  const n = mus(w), ms = [...new Set([...w.ex.filter(e => !e.off).map(e => EX(e).m), ...slotMs(w.slots || [])])], one = ms.length === 1; if (!ms.length) return '';
  return `<div class="aim${one ? ' one' : ''}">${ms.map(m => { const pn = w.ex.filter(e => !e.off && e.pn && EX(e).m === m).reduce((x, e) => x + e.pn, 0), [a, b] = pn ? [pn, pn] : recD(m), k = n[m] || 0, no = b === Infinity, t = no ? '' : k < a ? pl(a - k, 'more set') + ' to go' : k <= b ? 'Right on target' : 'Above target, that is enough'; return `<div role="img" aria-label="${m}: ${pl(k, 'working set')}, ${pn ? 'your plan' : goals().mus[m]?.s && goals().mus[m].n ? 'your goal' : 'recommended'} ${no ? 'number of sets not set' : a === b ? a : a + ' to ' + b}. ${t}"><span class="at"><span><b class="${k > b ? 'hi' : !no && k >= a ? 'ok' : ''}">${k}</b>${no ? '' : '/' + recT([a, b])}</span><span class="dim">${one && !no ? t : m}</span></span><span class="ab">${[...Array(no ? k : Math.max(b, k))].map((_, i) => `<i class="${i < k ? i < b ? 'on' : 'hi' : i >= a - 1 ? 'op' : ''}"></i>`).join('')}</span></div>`; }).join('')}</div>`;
}
const PIN = '<path d="M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6zM12 15v5"/>', memo = x => D.x[x]?.memo || '';
const preRows = x => { const p = preOf(x), row = (l, k) => `<div class="row" style="padding:0;border:0;min-height:44px;gap:6px"><span class="g dim" style="margin:0">${l}</span><button class="ic" data-a="pre" data-v="-1" data-k="${k}" data-id="${esc(x)}" aria-label="Fewer ${l.toLowerCase()}">−</button><b style="width:44px;text-align:center">${p[k] || 'Off'}</b><button class="ic" data-a="pre" data-v="1" data-k="${k}" data-id="${esc(x)}" aria-label="More ${l.toLowerCase()}">+</button></div>`; return row('Warm-up sets', 'w') + row('Working sets', 'n') + rngRows(x, true); };
const steps = (v, l, k, lo, hi, at, nm) => `<div><span class="dim">${l}</span><button class="ic" ${at} data-v="-1" data-k="${k}" aria-label="Fewer ${l.toLowerCase()} sets of ${nm}"${v <= lo ? ' disabled' : ''}>−</button><b class="ns">${v || 'Off'}</b><button class="ic" ${at} data-v="1" data-k="${k}" aria-label="More ${l.toLowerCase()} sets of ${nm}"${v >= hi ? ' disabled' : ''}>+</button></div>`;
const step2 = (p, at, nm) => `<div class="two2">${steps(p.w, 'Warm-up', 'w', 0, 5, at, nm)}${steps(p.n, 'Working', 'n', 1, 10, at, nm)}</div>`, stepTo = (p, k, v) => { p[k] = Math.min(k === 'w' ? 5 : 10, Math.max(k === 'w' ? 0 : 1, p[k] + +v)); };
function rpBox(x) { const e = D.w[wid()].ex[x], nm = esc(EX(e).n); $('dlg').innerHTML = `<h2>${nm}</h2><p>${nth(e.oc || 1)} time in this workout, so it has its own number of sets. To keep it for next time, change it in the routine.</p>${step2(e.rp, `data-a="rpre" data-x="${x}"`, nm)}<div class="stack" style="margin-top:14px"><button class="pri" data-a="opt" data-x="-1">Done</button></div>`; if (!$('dlg').open) $('dlg').showModal(); }
function setsBox(x) { $('dlg').innerHTML = `<h2>${esc(EX({ x, n: exName(x) }).n)}</h2><p>How many sets this exercise opens with, every time you start it. With working sets off, one opens and every finished set opens the next. Reps and weight step are used for the next goal on the exercise page.</p><div class="stack">${preRows(x)}<button class="pri" data-a="opt" data-x="-1">Done</button></div>`; if (!$('dlg').open) $('dlg').showModal(); }
function memoBox(x) { const e = EX({ x, n: exName(x) }); $('dlg').innerHTML = `<h2>${esc(e.n)}</h2><p>This note shows every time you open the exercise.</p><div class="stack"><input id="mm" maxlength="200" autocomplete="off" value="${esc(memo(x))}" placeholder="Seat on 4, narrow grip" aria-label="Pinned note"><button class="pri" data-a="msave" data-v="${esc(x)}">Save note</button><button class="sec" style="background:none" data-a="opt" data-x="-1">Cancel</button></div>`; $('dlg').showModal(); }
/* what would be lost when finishing now: whole exercises by name, then single sets */
const leftText = w => { const z = w.ex.filter(e => !e.off && e.s.length && !e.s.some(s => s.d)).map(e => EX(e).n), m = w.ex.filter(e => !e.off && e.s.some(s => s.d)).map(e => [EX(e).n, e.s.filter(s => !s.d && !s.o && (w.on || !s.a)).length]).filter(q => q[1]), l = z.length > 3 ? [...z.slice(0, 2), z.length - 2 + ' more'] : z, and = q => q.length < 2 ? q.join('') : q.slice(0, -1).join(', ') + ' and ' + q.at(-1);
  return [z.length && `${and(l)} ${z.length > 1 ? 'are' : 'is'} not done and will not be saved.`, m.length && `${and(m.map(([n, c]) => `${pl(c, 'set')} of ${n}`))} not ticked${z.length ? '.' : ', so not saved.'}`].filter(Boolean).join(' '); };
const DAYN = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], plan = () => cfg().plan || {};
/* training plan: workouts in the order they are trained, each with its muscles (m) and exercises with sets (x).
   Older plans with a routine for each weekday are read as the same workouts in the same order */
const setNext = (d, m) => { if (!can('s')) return false; const { cday, ...s } = cfg(); put('s', 'main', { ...s, tn: { d, m } }); return true; }; // Train this next: one day chosen by hand
const SPLIT = [['Chest', 'Triceps'], ['Back', 'Biceps'], ['Shoulders'], ['Legs'], ['Abs']], SMALL = ['Abs', 'Traps', 'Forearms'], OPT = ['Traps', 'Forearms'];
const mList = l => l.map((m, i) => i ? m.toLowerCase() : m).join(', '), gName = g => mList(g.m) || 'Empty workout', gSets = (g, m) => g.x.filter(e => EX(e).m === m).reduce((a, e) => a + e.s, 0);
const isX = x => { const q = D.x[x] || BASE[x]; return q && !q.del; };
const trainedX = () => { const o = {}; for (const [, w] of past()) for (const e of w.ex) { const n = work(e).length; if (n) (o[e.x] ??= { t: w.start, s: Math.min(5, n) }); } return o; }; // last time and number of sets of everything done so far
const setsFor = (x, t = trainedX()) => preOf(x).n || t[x]?.s || 3;
/* back: one workout for width, the next one for thickness. What was really trained decides which one is next, or a choice made by hand after it */
const BS = { w: ['width', 'Lats'], t: ['thickness', 'Upper back'] }, bOn = () => !cfg().bk?.off, flip = s => s === 'w' ? 't' : 'w', bSide = x => { const c = EX({ x }).m === 'Back' && cover(x); return !c ? '' : c[0] === 2 ? 'w' : 't'; }; // the lower back goes with thickness; no part set: every time
const bName = (l, s) => l.map(m => m === 'Back' && s ? 'Back ' + BS[s][0] : m);
function bDays() { // sets for each side by day, oldest first
  const o = {}; for (const [, w] of past().slice().reverse()) for (const e of w.ex) { const s = bSide(e.x), n = s && work(e).length; if (n) { const d = o[iso(w.start)] ??= { w: 0, t: 0, at: 0 }; d[s] += n; d.at = Math.max(d.at, w.start); } } return o;
}
function bNext() { let s = 't', at = 0; for (const d of Object.values(bDays())) { s = d.w === d.t ? flip(s) : d.w > d.t ? 'w' : 't'; at = d.at; } const b = cfg().bk; return b?.n && b.at > at ? b.n : flip(s); }
const bCand = (s, T) => [...new Set([...Object.keys(T), ...TPL[s === 'w' ? 'm-lats' : 'm-upper'].ex])].filter(x => isX(x) && EX({ x }).m === 'Back' && cover(x)?.[s === 'w' ? 0 : 1] === 2); // done lately first, then common ones
/* the plan is put together from routines, one for each part: a muscle, the back has two. A routine chosen by hand comes first, then the own one saved last,
   then what older plans had picked, then the ready one */
const PT = { Chest: 'm-chest', 'Back/w': 'm-lats', 'Back/t': 'm-upper', Biceps: 'm-biceps', Triceps: 'm-triceps', Shoulders: 'm-shoulders', Legs: 'm-legs', Abs: 'm-abs' };
const PKEYS = ['Chest', 'Triceps', 'Back/w', 'Back/t', 'Biceps', 'Shoulders', 'Legs', 'Abs'], ptM = k => k.split('/')[0], ptS = k => k.split('/')[1] || '', ptN = k => ptS(k) ? 'Back ' + BS[ptS(k)][0] : k, ptOf = (m, s) => m !== 'Back' ? [m] : s ? ['Back/' + s] : ['Back/w', 'Back/t'], ptPic = k => ptS(k) ? BS[ptS(k)][1] : k;
const rtPart = t => { if (t.ty !== 'ex' || !t.ex.length) return ''; const m = EX({ x: t.ex[0] }).m; if (t.ex.some(x => EX({ x }).m !== m)) return ''; if (m !== 'Back') return m; const n = s => t.ex.filter(x => bSide(x) === s).length; return n('t') > n('w') ? 'Back/t' : 'Back/w'; };
const ptAll = k => { const l = tpls().filter(t => (t.id === PT[k] || rtPart(t) === k) && t.ty === 'ex'), own = t => D.t[t.id]?.u || 0; return l.sort((a, b) => own(b) - own(a)); };
function partR(k) { // { id, n, ex, sx, mine }; no exercises: they are picked in the workout
  const l = ptAll(k), c = l.find(t => t.id === cfg().pr?.[k]) || l.find(t => D.t[t.id]); if (c) return { ...c, ex: c.ex.filter(isX), sx: c.sx?.filter((_, i) => isX(c.ex[i])), mine: true, n: c.id === PT[k] && c.n === TPL[c.id]?.n ? ptN(k) : c.n };
  const old = [...new Set((cfg().gr || []).flatMap(g => g.x.map(e => e.x)).filter(x => isX(x) && EX({ x }).m === ptM(k) && (!ptS(k) || bSide(x) !== flip(ptS(k)))))], id = PT[k];
  return { id, n: ptN(k), ty: 'ex', ex: old.length > 1 || !id ? old : [...new Set([...old, ...(TPL[id].ex || []).filter(isX)])].slice(0, old.length ? 3 : 9), mine: old.length > 0 };
}
const partX = k => { const q = partR(k), T = trainedX(); return q.ex.map((x, i) => ({ x, s: q.sx?.[i]?.n || setsFor(x, T), ...(ptS(k) ? { sd: ptS(k) } : {}) })); };
const sideOf = e => e.sd ?? bSide(e.x);
const bSets = g => { const n = g.x.reduce((a, e) => a + e.s, 0); if (!bOn() || !g.m.includes('Back')) return [n, n]; const q = [...'wt'].map(s => n - g.x.filter(e => sideOf(e) === flip(s)).reduce((a, e) => a + e.s, 0)); return [Math.min(...q), Math.max(...q)]; };
function groups() { // always a fresh copy, so it can be changed and saved. Exercises come from the routines
  const c = cfg(), full = l => { const M = {}; return l.map(g => ({ ...g, x: g.m.flatMap(m => (M[m] ??= ptOf(m).flatMap(partX)).map(e => ({ ...e }))) })); };
  if (c.gr) return full(c.gr.map(g => ({ m: [...new Set([...g.m, ...g.x.filter(e => isX(e.x)).map(e => EX(e).m)])], ...(g.f ? { f: { ...g.f } } : {}), ...(g.a != null ? { a: g.a } : {}) })));
  return full(Object.keys(plan()).sort().flatMap(d => { const t = tpls().find(q => q.id === plan()[d]); if (!t) return []; return [{ m: t.ty === 'mus' ? slotMs(t.mus) : [...new Set(t.ex.filter(isX).map(x => EX({ x }).m))] }]; }));
}
const gPut = (G, o = {}) => { if (!can('s')) return false; const s = { ...cfg(), gr: G.map(({ m, f, a, x }) => ({ m, x: x.map(e => ({ x: e.x, s: e.s })), ...(f ? { f } : {}), ...(a != null ? { a } : {}) })), ...o }; if (!s.gs) delete s.gs; put('s', 'main', s); return true; };
/* how often: f.t w = n times a week, d = every n-th day, x = every n-th workout (only for the added ones). a: added to other workouts, no day of its own */
const isAdd = g => g.a ?? (g.m.length > 0 && g.m.every(m => SMALL.includes(m))), fqOf = g => g.f || (isAdd(g) ? { t: g.m.includes('Abs') ? 'd' : 'x', n: 2 } : { t: 'w', n: 1 }), perOf = f => f.t === 'w' ? 7 / f.n : f.n;
const nthW = n => n === 1 ? '' : n === 2 ? '2nd ' : n === 3 ? '3rd ' : n + 'th ', fqText = g => { const f = fqOf(g); return f.t === 'w' ? f.n + '× a week' : `Every ${nthW(f.n)}${f.t === 'd' ? 'day' : 'workout'}`; };
const dnum = k => Math.round((noon(k) - noon('2020-01-01')) / 864e5), dkey = (k, n) => { const d = new Date(noon(k)); return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)); };
const perWeek = G => { const l = G.filter(g => g.m.length), main = l.filter(g => !isAdd(g)); return (main.length ? main : l).reduce((a, g) => a + 7 / perOf(fqOf(g)), 0); };
/* the days ahead. Every muscle remembers when it was trained; a day gets the workout that waits the longest for its turn, the order of the plan decides a tie.
   Whatever was really trained counts, so another workout or a missed day moves the rest by itself. A workout set with Train this next comes first */
function schedule(to, skip) {
  const G = groups(), ids = [...G.keys()].filter(i => G[i].m.length), adds = ids.filter(i => isAdd(G[i])), some = adds.length < ids.length, main = some ? ids.filter(i => !isAdd(G[i])) : ids, t0 = iso(), H = {}, T = new Set, out = {}, tn = cfg().tn, own = tn ? { [tn.d]: tn.m } : {};
  const big = g => { const l = g.m.filter(m => !SMALL.includes(m)); return l.length ? l : g.m; }, h = (i, m) => H[i + '/' + m] ??= [], lag = (i, m, n) => h(i, m).length ? n - h(i, m).at(-1) : Infinity, week = (i, m, n) => h(i, m).filter(q => q > n - 7).length;
  const S = perWeek(G), row = S <= 3.5 ? 1 : S <= 4.5 ? 2 : S <= 5.5 ? 3 : 7;
  const home = (m, M, n) => ids.filter(i => G[i].m.includes(m)).sort((a, b) => G[b].m.filter(q => M.includes(q)).length - G[a].m.filter(q => M.includes(q)).length || (lag(b, m, n) === lag(a, m, n) ? a - b : lag(b, m, n) - lag(a, m, n)))[0];
  const mark = (M, n) => { const l = M.map(m => [home(m, M, n), m]); if (!some || M.some(m => !SMALL.includes(m))) T.add(n); for (const [i, m] of l) if (i != null) h(i, m).push(n); };
  const pick = n => {
    let r = 0; while (T.has(n - 1 - r)) r++; if (r >= row) return null; const c = [];
    for (const i of main) {
      const f = fqOf(G[i]), k = perOf(f), k0 = Math.max(1, Math.floor(k)), B = big(G[i]), due = B.filter(m => lag(i, m, n) >= k0 && (f.t !== 'w' || week(i, m, n) < f.n)); if (!due.length) continue;
      const near = Math.min(k0, Math.max(2, k0 - 2)), inc = B.filter(m => due.includes(m) || lag(i, m, n) >= near); c.push({ i, ms: G[i].m.filter(m => inc.includes(m) || !B.includes(m) && lag(i, m, n) > 1), full: inc.length === B.length, r: Math.max(...due.map(m => Math.min(2, lag(i, m, n) / k))) });
    }
    if (!c.length) return null; c.sort((a, b) => b.r - a.r || a.i - b.i); const parts = c.filter(q => !q.full), few = parts.flatMap(q => q.ms).length < 2, best = c.find(q => q.full), use = c[0].full ? [c[0]] : !few ? parts : best ? [c[0], best] : null; if (!use) return null;
    const items = use.flatMap(q => q.ms.map(m => ({ i: q.i, m }))), done = [...T].filter(q => q < n);
    if (some) for (const i of adds) { const f = fqOf(G[i]); if (f.t === 'd') continue; const l = Math.min(...G[i].m.map(m => lag(i, m, n))); if (f.t === 'x' ? l === Infinity || done.filter(q => q > n - l).length >= f.n - 1 : l >= Math.max(1, Math.floor(perOf(f))) && (f.t !== 'w' || week(i, G[i].m[0], n) < f.n)) for (const m of G[i].m) if (!items.some(q => q.m === m)) items.push({ i, m }); }
    return { items, ms: [...new Set(items.map(q => q.m))], i: (best && use.includes(best) ? best : use[0]).i, mix: !c[0].full && !few, add: !c[0].full && few ? c[0].ms : null };
  };
  const real = {}; for (const [, w] of past()) { const k = iso(w.start), l = Object.keys(mus(w)); if (l.length) real[k] = [...new Set([...l, ...(real[k] || [])])]; }
  for (const k of Object.keys(real).sort()) { if (k < t0) { if (k > iso(ago(90))) mark(real[k], dnum(k)); out[k] = { ms: MS.filter(m => real[k].includes(m)), act: true }; } }
  for (let j = 0, k = t0; k <= to && j < 800; j++, k = dkey(t0, j)) {
    const n = dnum(k); if (k === t0 && real[k] && !skip) { mark(real[k], n); out[k] = { ms: MS.filter(m => real[k].includes(m)), act: true }; continue; }
    if (own[k]) { const M = own[k]; out[k] = { ms: M, own: true, items: M.map(m => ({ i: home(m, M, n) ?? -1, m })), i: M.length ? home(M[0], M, n) ?? -1 : -1 }; if (M.length) mark(M, n); continue; }
    let p = ids.length ? pick(n) : null;
    if (some) for (const i of adds) { const f = fqOf(G[i]); if (f.t !== 'd') continue; const L = G[i].m.filter(m => !p?.ms.includes(m)); if (!L.length || Math.min(...L.map(m => lag(i, m, n))) < f.n) continue; p ??= { items: [], ms: [], i }; for (const m of L) { p.items.push({ i, m }); p.ms.push(m); } }
    if (p) mark(p.ms, n); out[k] = p || { ms: [] };
  }
  if (bOn()) { const B = bDays(); let s = bNext(); for (const k of Object.keys(out).sort()) if (out[k].ms.includes('Back')) { if (out[k].act) { const d = B[k]; if (d && Math.max(d.w, d.t) >= .7 * (d.w + d.t)) out[k].bs = d.w > d.t ? 'w' : 't'; } else { out[k].bs = s; s = flip(s); } } }
  return out;
}
function nextGroup() { // the first day ahead with something to train
  if (!groups().some(g => g.m.length) && !(cfg().tn?.d >= iso())) return null; const t0 = iso(), s = schedule(dkey(t0, 21)), l = Object.keys(s).filter(k => k >= t0 && !s[k].act && s[k].ms.length).sort(), k = l[0]; if (!k) return null;
  let moved = null; if (s[t0]?.act) { const was = schedule(t0, true)[t0]?.ms || []; if (was.some(m => !SMALL.includes(m) && !s[t0].ms.includes(m))) moved = s[t0].ms; }
  return { ...s[k], k, moved, then: l.slice(1, 3).map(q => [q, bName(s[q].ms, s[q].bs)]) };
}
const nextFree = () => schedule(iso())[iso()]?.act ? dkey(iso(), 1) : iso(); // today, or tomorrow when today is trained
const dayTxt = k => k === iso() ? 'today' : k === dkey(iso(), 1) ? 'tomorrow' : day(noon(k), { weekday: 'short', day: 'numeric', month: 'short' });
const planRows = (G, nx) => `<div class="list">${G.map((g, i) => { const [lo, n] = bSets(g), on = nx && !nx.mix && !nx.own && nx.i === i; return `<div class="row prow"><button data-a="go" data-v="grp" data-id="${i}"><b class="num${on ? ' on' : ''}">${i + 1}</b><span class="g"><b>${esc(gName(g))}</b><span class="fq">${fqText(g)}${isAdd(g) ? ', added' : ''}<span class="dim">${n ? (lo < n ? lo + '–' : '') + pl(n, 'set') : 'No exercises'}</span></span></span>${on ? '<em class="nxt1">Next</em>' : ''}</button>${i ? `<button class="ic" data-a="gup" data-x="${i}" aria-label="Move ${esc(gName(g))} up">${svg('<path d="M12 19V5M6 11l6-6 6 6"/>')}</button>` : '<span style="width:44px"></span>'}</div>`; }).join('')}</div><button class="dash" data-a="gnew">+ Add workout</button>${perWeek(G) > 7.01 ? `<p class="hi2">This is ${f(perWeek(G), 1)} workouts a week, more than there are days. Some will come later than you set.</p>` : ''}`;
/* calendar summary: what one week of the plan trains on average. how often is counted from the calendar itself, so it is what really fits in */
function planWeek(G) {
  const t0 = iso(), s = schedule(dkey(t0, 69)), n = {}; for (let j = 14; j < 70; j++) { const d = s[dkey(t0, j)]; for (const { i, m } of d?.items || []) for (const q of m === 'Back' && d.bs ? [m, m + d.bs] : [m]) n[i + '/' + q] = (n[i + '/' + q] || 0) + 1 / 8; }
  const fr = (i, m) => n[i + '/' + m] || 0, rows = m => G.flatMap((g, i) => g.x.filter(e => EX(e).m === m).map(e => ({ i, x: e.x, s: e.s * fr(i, m === 'Back' && bOn() ? m + sideOf(e) : m), one: e.s, c: cover(e.x) }))), k = {}; for (const m of MS) { const v = Math.round(rows(m).reduce((a, e) => a + e.s, 0)); if (v) k[m] = v; }
  return { fr, rows, k };
}
function planLow(G, W) { // what the plan trains too little: { m, t, why, b: button, ops: more sets, f: more often, go: open something }
  const out = [], T = trainedX(), name = x => EX({ x }).n, size = i => G[i].x.reduce((a, e) => a + e.s, 0);
  for (const m of MS) {
    if (isOpt(m)) continue; const [lo, hi] = recW(m), n = W.k[m] || 0, R = W.rows(m), at = [...G.keys()].filter(i => G[i].m.includes(m)), rec = `${pl(n, 'set')} a week in your plan, ${recT([lo, hi])} recommended.`;
    if (!at.length) { out.push({ m, t: `${m} ${/s$/.test(m) && m !== 'Biceps' && m !== 'Triceps' ? 'are' : 'is'} not in your plan`, why: `${recT([lo, hi])} sets a week recommended.`, b: 'Add', go: 'new' }); continue; }
    if (!R.length) { out.push({ m, t: 'No exercises picked for ' + m.toLowerCase(), why: 'Pick them, so the sets can be counted.', b: 'Pick', go: at[0] }); continue; }
    const i = at.filter(i => W.fr(i, m) > 0).sort((a, b) => size(a) - size(b))[0] ?? at[0], f = Math.max(.5, W.fr(i, m)) * (m === 'Back' && bOn() ? .5 : 1), fresh = hs => allEx().filter(e => e.m === m && !R.some(q => q.x === e.id) && (!hs || cover(e.id)?.[hs[0]] === 2)).map((e, j) => ({ e, j, p: (T[e.id] ? 0 : 2) + (e.show ? 0 : 1) + (hs && BASE[e.id] ? 0 : .5) })).sort((a, b) => a.p - b.p || a.j - b.j)[0]?.e.id;
    const L = lacks(R, m)[0]; if (L) { // a part of the muscle with too little
      const x = fresh(L.hs), nm = HEADS[m].h[L.hs[0]][1], why = L.v ? `Only ${Math.round(L.v)} of ${Math.round(L.b)} weekly sets are mainly for ${nm}.` : `No exercise in your plan is mainly for ${nm}.`; let d = Math.max(2, Math.min(4, Math.ceil((lo - n) / f))); while (d < 4 && lacks([...R, { x, s: d * f, c: cover(x) }], m).some(q => q.hs[0] === L.hs[0])) d++;
      if (x) { if (n + d * f <= hi + 1) out.push({ m, t: `${name(x)}, ${pl(d, 'set')}${G.length > 1 ? ' in workout ' + (i + 1) : ''}`, why, b: 'Add', ops: [{ i, x, d }] }); else out.push({ m, t: `Swap one exercise for ${name(x)}`, why, b: 'Open', go: i }); continue; }
    }
    if (n >= lo) continue; const d = Math.ceil((lo - n) / f - .01), g = G[i], q = fqOf(g), more = q.t === 'w' && q.n < 4 && n * (q.n + 1) / q.n <= hi + 2 && n * (q.n + 1) / q.n >= lo && perWeek(G) + 1 <= 7.01 && g.m.every(z => z === m || SMALL.includes(z) || (W.k[z] || 0) * (q.n + 1) / q.n <= recW(z)[1] + 2);
    if (d > 3 && more) { out.push({ m, t: `Train ${mList(g.m).toLowerCase()} ${q.n + 1}× a week instead of ${q.n}×`, why: rec, b: 'Change', f: i }); continue; }
    const c = R.filter(e => e.i === i && e.one < 5).map(e => ({ x: e.x, s: e.one, d: 0 })), room = c.reduce((a, e) => a + 5 - e.s, 0);
    if (d < 4 && room >= d) { for (let z = d; z > 0; z--) { const e = c.filter(e => e.s < 5).sort((a, b) => a.d - b.d || a.s - b.s)[0]; e.s++; e.d++; } const l = c.filter(e => e.d); out.push({ m, t: l.map(e => `${pl(e.d, 'more set')} of ${name(e.x)}`).join(', '), why: rec, b: 'Add', ops: l.map(e => ({ i, x: e.x, d: e.d })) }); }
    else { const x = fresh(); if (x) out.push({ m, t: `${name(x)}, ${pl(Math.min(4, Math.max(2, d)), 'set')}${G.length > 1 ? ' in workout ' + (i + 1) : ''}`, why: rec, b: 'Add', ops: [{ i, x, d: Math.min(4, Math.max(2, d)) }] }); }
  }
  return out;
}
const lowHTML = (l, all) => `<section class="card tips">${l.map(t => `<div class="tip"><div><div class="th">${dot(t.m)}<span class="dim">${t.m}</span></div><b class="tt">${esc(t.t)}</b><p>${esc(t.why)}</p></div><button class="sec" data-a="clow" data-x="${all.indexOf(t)}" aria-label="${t.b}: ${esc(t.t)}">${t.b}</button></div>`).join('')}</section>`;
function calSum(G) {
  const W = planWeek(G), l = planLow(G, W), many = MS.filter(m => (W.k[m] || 0) > recW(m)[1]);
  return `<p class="dim" style="padding:0 6px">What one week of your plan trains. Sets are counted from the exercises in your workouts.</p>` + planBody(G, W.k) + (l.length ? `<h2 class="sth">Too little in your plan<span class="dim">${l.length}</span></h2>${lowHTML(l, l)}` : `<section class="card"><b class="ok">Nothing is trained too little</b><p class="dim" style="margin-top:4px">Every muscle gets at least the recommended sets.</p></section>`)
    + (many.length ? `<p class="hi2">More than recommended: ${mList(many).toLowerCase()}.</p>` : '') + `<h2 class="sth">Parts of each muscle</h2><div class="list">${MS.filter(m => W.k[m]).map(m => { const R = W.rows(m), p = HEADS[m] ? HEADS[m].h.map(([s], h) => [s, Math.round(headN(R, [h]))]).filter(q => q[1]).map(q => q.join(' ')).join(', ') : R.map(e => EX({ x: e.x }).n).join(', '); return `<button class="row" data-a="go" data-v="pmu" data-m="${m}">${dot(m)}<span class="g"><b>${m}</b><span class="dim">${esc(p) || 'Parts not set'}</span></span>${I.chev}</button>`; }).join('')}</div>`;
}
const partRow = k => { const q = partR(k), s = partX(k).reduce((a, e) => a + e.s, 0), many = ptAll(k).length > 1; return `<div class="row prt"><button data-a="pte" data-v="${k}">${pic(ptPic(k))}<span class="g"><b>${ptN(k)}</b><span class="dim">${q.ex.length ? (q.mine && q.n !== ptN(k) ? esc(q.n) + ', ' : '') + `${pl(q.ex.length, 'exercise')}, ${pl(s, 'set')}` : 'No exercises yet'}</span></span>${many ? '' : I.chev}</button>${many ? `<button class="agn" data-a="ptc" data-v="${k}" aria-label="Choose another ${ptN(k).toLowerCase()} routine">Switch</button>` : ''}</div>`; };
const planRts = (G, used) => `<p class="dim" style="padding:0 6px">One routine for each part. Tap a part and pick its exercises.</p><div class="list pics">${[...PKEYS, ...OPT.filter(m => used.has(m))].map(partRow).join('')}</div>${G.length ? '' : '<button class="pri" data-a="pv" data-v="g">Next: what you train together</button>'}`;
function planDays(G) { // two weeks ahead, worked out from what was really trained
  if (!G.some(g => g.m.length)) return '<p class="dim" style="padding:0 6px">Say what you train together and how often, and your days show up here.</p><button class="pri" data-a="pv" data-v="g">Set up workouts</button>';
  const t0 = iso(), s = schedule(dkey(t0, 13)), row = j => { const k = dkey(t0, j), q = s[k], l = bName(q.ms, q.bs); return `<div class="row dy${l.length ? '' : ' off'}"><span class="dyn"><b>${j ? day(noon(k), { weekday: 'short' }) : 'Today'}</b><span class="dim">${day(noon(k), { day: 'numeric', month: 'short' })}</span></span><span class="g">${l.length ? q.ms.map((m, y) => `<span class="dym">${dot(m)}${l[y]}</span>`).join('') : 'Rest'}</span>${q.act ? '<span class="okd" role="img" aria-label="Done">✓</span>' : ''}</div>`; }, wk = a => `<div class="list">${[...Array(7)].map((_, j) => row(a + j)).join('')}</div>`;
  return `<h2 class="sth">Next 7 days</h2>${wk(0)}<h2 class="sth">The week after</h2>${wk(7)}<p class="dim" style="padding:0 6px">Miss a day or train something else and the days move by themselves.</p>${perWeek(G) > 7.01 ? `<p class="hi2">This is ${f(perWeek(G), 1)} workouts a week, more than there are days. Some will come later than you set.</p>` : ''}`;
}
const planEmpty = t => `${t ? `<p class="dim" style="padding:0 6px">${t}</p>` : ''}<section class="card"><b>Ready split</b><div class="spl">${SPLIT.map((m, i) => `<div><b class="num">${i + 1}</b>${dots2(m)}<span>${mList(m)}</span></div>`).join('')}</div><p class="dim" style="margin:10px 0 12px">Abs come every 2nd day. You can change everything.</p><button class="pri" style="width:100%" data-a="gready">Use this split</button></section><button class="dash" data-a="gnew">+ Make my own</button>`;
const backBox = () => { const on = bOn(), s = on && bNext(); return `<section class="card"><button class="row in" style="padding:0" data-a="bsw" ${P(on, true)}><span class="g">Alternate back<span class="dim">Once width, once thickness</span></span><span class="sw"><i></i></span></button>${on ? `<p class="dim" style="margin:14px 0 8px">Next back workout</p><div class="seg">${[...'wt'].map(k => `<button data-a="bnx" data-v="${k}" ${P(s, k)}>${cap(BS[k][0])}</button>`).join('')}</div>` : ''}</section>`; };
function fqCard(g) { // how often one workout of the plan comes
  const f = fqOf(g), a = isAdd(g), o = a ? [['w', 'Per week'], ['d', 'By days'], ['x', 'By workouts']] : [['w', 'Times a week'], ['d', 'Every few days']], mx = f.t === 'w' ? 7 : 14;
  return `<section class="card"><b>How often</b><div class="seg" style="margin-top:12px">${o.map(([k, l]) => `<button data-a="gfq" data-v="${k}" ${P(f.t, k)}>${l}</button>`).join('')}</div><div class="stp"><button class="ic" data-a="gfn" data-v="-1" aria-label="Less"${f.n < 2 ? ' disabled' : ''}>−</button><b>${f.t === 'w' ? f.n + '×<small>a week</small>' : `Every ${nthW(f.n)}<small>${f.t === 'd' ? 'day' : 'workout'}</small>`}</b><button class="ic" data-a="gfn" data-v="1" aria-label="More"${f.n >= mx ? ' disabled' : ''}>+</button></div>${g.m.some(m => SMALL.includes(m)) || g.a ? `<button class="row in" style="padding:12px 0 0" data-a="gad" ${P(a, true)}><span class="g">Add to other workouts<span class="dim">${f.t === 'd' && a ? 'On a free day it comes alone' : 'No day of its own'}</span></span><span class="sw"><i></i></span></button>` : ''}</section>`;
}
function startGroup(np) { // the routines of the day; a part without exercises asks for one
  const ex = [], slots = [], rts = []; for (const m of np.ms) for (const k of ptOf(m, m === 'Back' && np.bs)) { const q = partR(k), l = tplEx(q).filter(e => !ex.some(z => z.x === e.x)); if (!q.ex.length) slots.push(ptS(k) ? 'Back/' + ptPic(k) : m); else { ex.push(...l); if (q.mine && q.id) rts.push(q.id); } }
  begin({ ex, ...(rts.length ? { rts } : {}), ...(slots.length ? { slots } : {}) });
}
/* parts of a muscle as people train them: [short name, name in a sentence]; how much an exercise does for each part: 2 mostly, 1 helps.
   need: the smallest share of the sets a part should get, a rule of thumb. Parts that other lifts train anyway are never asked for */
const HEADS = {
  Chest: { h: [['Upper', 'the upper chest'], ['Mid', 'the middle chest'], ['Lower', 'the lower chest']], c: { Upper: [2, 1, 0], Mid: [1, 2, 1], Lower: [0, 1, 2] }, need: [[[0], .25], [[1, 2], .33]] },
  Back: { h: [['Width', 'width'], ['Thickness', 'thickness'], ['Lower', 'the lower back']], c: { Lats: [2, 1, 0], 'Upper back': [1, 2, 0], 'Lower back': [0, 1, 2] }, need: [[[0], .33], [[1], .33]] },
  Shoulders: { h: [['Front', 'the front shoulders'], ['Side', 'the side shoulders'], ['Rear', 'the rear shoulders']], c: { Front: [2, 1, 0], Side: [0, 2, 0], Rear: [0, 0, 2] }, need: [[[1], .25], [[2], .15]] },
  Legs: { h: [['Quads', 'quads'], ['Hams', 'hamstrings'], ['Glutes', 'glutes'], ['Calves', 'calves']], c: { Quads: [2, 0, 1, 0], Hamstrings: [0, 2, 1, 0], Glutes: [1, 1, 2, 0], Calves: [0, 0, 0, 2] }, need: [[[0], .25], [[1], .2], [[3], .1]], keep: true },
  Abs: { h: [['Upper', 'the upper abs'], ['Lower', 'the lower abs'], ['Obliques', 'the obliques']], c: { Upper: [2, 1, 0], Lower: [1, 2, 0], Obliques: [1, 0, 2] }, need: [[[0], .2], [[1], .2]] },
  Biceps: { h: [['Long', 'the long head'], ['Short', 'the short head'], ['Brachialis', 'the brachialis, under the biceps']], c: { Whole: [2, 2, 1], 'Long head': [2, 1, 1], 'Short head': [1, 2, 1], Brachialis: [1, 1, 2] }, need: [[[0], .25], [[1], .25], [[2], .15]] },
  Triceps: { h: [['Long', 'the long head, the biggest part of the triceps'], ['Outer', 'the outer head'], ['Inner', 'the inner head']], c: { Whole: [1, 2, 2], 'Long head': [2, 1, 1], 'Outer head': [1, 2, 2] }, need: [[[0], .3], [[1], .3]] },
  Forearms: { h: [['Inner', 'the inner forearm'], ['Outer', 'the outer forearm']], c: { Inner: [2, 0], Outer: [0, 2] }, need: [] }
}, COVX = { 'skull-crusher': [2, 2, 2], 'leg-extension': [2, 0, 0, 0], 'lying-leg-curl': [0, 2, 0, 0], 'seated-leg-curl': [0, 2, 0, 0], 'cable-kickback': [0, 0, 2, 0], 'hip-abduction-machine': [0, 0, 2, 0], 'front-raise': [2, 0, 0] };
const cover = x => { const q = EX({ x }); return D.x[x]?.p != null && D.x[x].p !== BASE[x]?.p ? HEADS[q.m]?.c[q.p] : COVX[x] || HEADS[q.m]?.c[q.p]; };
const gTot = G => { const o = {}; for (const g of G) for (const e of g.x) { const m = EX(e).m; o[m] = (o[m] || 0) + e.s; } return o; }, tone = (m, n = 0) => isOpt(m) ? '' : n > recW(m)[1] ? 'hi' : n >= recW(m)[0] ? 'ok' : '';
const gRows = (G, m) => G.flatMap((g, i) => g.x.filter(e => EX(e).m === m).map(e => ({ i, x: e.x, s: e.s, c: cover(e.x) })));
const headN = (R, hs) => R.reduce((a, e) => a + (e.c && hs.some(h => e.c[h] === 2) ? e.s : 0), 0);
function lacks(R, m) { // parts with too small a share, the worst first
  const b = R.reduce((a, e) => a + (e.c ? e.s : 0), 0), n = R.reduce((a, e) => a + e.s, 0); if (n && !b) return [];
  return (HEADS[m]?.need || []).map(([hs, k]) => ({ hs, k, v: headN(R, hs), b })).filter(q => !b || q.v / b < q.k - .02).sort((a, z) => b ? a.v / a.k - z.v / z.k : 0);
}
const isOpt = m => OPT.includes(m) && !goals().mus[m]?.s;
function planBody(G, k = gTot(G)) { // the body as this week would train it
  const sh = m => RED[Math.min(6, Math.ceil((k[m] || 0) / 2))], l = Object.keys(C).sort((a, b) => (k[b] || 0) - (k[a] || 0));
  return `<section class="card body"><div><h2>Sets</h2>${l.map(m => `<div class="l"${k[m] ? '' : ' style="color:var(--dim)"'}><i class="dot" style="background:${sh(m)}"></i><span>${m}</span><b class="${tone(m, k[m])}">${k[m] || 0}${isOpt(m) ? '' : `<small>/${recT(recW(m))}</small>`}</b></div>`).join('')}</div><div><h2>Front</h2>${figOf('F', sh, 'Front of the body, stronger color means more planned sets')}</div><div><h2>Back</h2>${figOf('B', sh, 'Back of the body, stronger color means more planned sets')}</div></section>`;
}
function planPart(m) { // one muscle: which exercise works which part
  const G = groups(), Q = planWeek(G), R = Q.rows(m), n = Q.k[m] || 0, H = HEADS[m], all = planLow(G, Q), t = all.filter(q => q.m === m), side = Math.round(MS.filter(q => q !== m).flatMap(Q.rows).filter(e => EX({ x: e.x }).s?.includes(m)).reduce((a, e) => a + e.s, 0));
  const v = H?.h.map((_, h) => Math.round(headN(R, [h]))), mx = Math.max(1, ...(v || [])), asked = h => H.need.some(([hs]) => hs[0] === h), lk = lacks(R, m).map(q => q.hs[0]);
  return `<section class="card" style="--c:${C[m]}"><div class="bh"><b>${pl(n, 'set')} a week</b><span class="${tone(m, n) || 'dim'}">${isOpt(m) ? '' : recT(recW(m)) + ' recommended'}</span></div>${H ? `<div class="hds">${H.h.map(([s], h) => `<div><span>${s}</span><i><u style="width:${v[h] / mx * 100}%"></u></i><b class="${lk.includes(h) ? 'hi' : ''}">${v[h] ? pl(v[h], 'set') : asked(h) && !(m === 'Chest' && h && v[2]) ? 'Missing' : '0 sets'}</b></div>`).join('')}</div>` : ''}</section>
  <h2 style="padding:4px 6px 0">What your exercises work</h2><section class="card cov" style="--c:${C[m]};--n:${H?.h.length || 0}">${H ? `<div class="cr dim"><span></span>${H.h.map(([s]) => `<span>${s === 'Brachialis' ? 'Brach.' : s === 'Thickness' ? 'Thick' : s === 'Obliques' ? 'Obliq.' : s}</span>`).join('')}</div>` : ''}${R.map(e => `<div class="cr"><span><b>${esc(EX(e).n)}</b><small class="dim">${pl(Math.round(e.s), 'set')} a week${G.length > 1 ? ', workout ' + (e.i + 1) : ''}</small></span>${H ? H.h.map(([s], h) => { const q = e.c?.[h] || 0; return `<span>${q ? `<i class="cv${q}" role="img" aria-label="${s}: ${q > 1 ? 'works most' : 'helps'}"></i>` : ''}</span>`; }).join('') : ''}</div>`).join('') || '<p class="dim">No exercises yet.</p>'}${H && R.length ? '<p class="dim cl"><i class="cv2"></i>works most<i class="cv1"></i>helps</p>' : ''}</section>
  ${t.length ? `<h2 class="sth">Too little</h2>${lowHTML(t, all)}` : lk.length || !tone(m, n) ? '' : `<section class="card"><b class="ok">${H?.need.length ? 'Every part is covered' : 'Enough sets'}</b><p class="dim" style="margin-top:4px">Nothing to change here.</p></section>`}
  ${side ? `<p class="dim" style="padding:0 6px">${pl(side, 'set')} a week for other muscles also ${side === 1 ? 'works' : 'work'} the ${m.toLowerCase()} a bit. They are not counted here.</p>` : ''}`;
}
const dayWord = n => n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : day(ago(-n), { weekday: 'long', day: 'numeric', month: 'short' });
/* supersets: exercises that share a mark take turns, the rest starts after the last of them */
const mates = (w, e) => e.ss ? w.ex.filter(q => q.ss === e.ss && !q.off) : [e], ssText = (w, e) => { const l = mates(w, e).filter(q => q !== e); return l.length ? `<span class="ssn">Superset with ${esc(l.map(q => EX(q).n).join(', '))}</span>` : ''; };

/* ===== week and month report: everything is worked out from the log, on the phone ===== */
const span = (t, o) => { if (t === 'w') return [monday(o), monday(o - 1)]; const d = new Date(), y = d.getFullYear(), m = d.getMonth(); return [+new Date(y, m - o, 1), +new Date(y, m - o + 1, 1)]; };
const inSpan = (a, b) => past().filter(([, w]) => w.start >= a && w.start < b).map(([, w]) => w);
const power = q => !q.r ? 0 : q.k ? q.k * (1 + Math.min(q.r, 20) / 30) : q.r; // one number for a set, so weight and reps compare fairly
const topSet = ss => ss.reduce((a, q) => power(q) > power(a) ? q : a);
goal = m => recW(m)[0];
function report(t, o) {
  const [a, b] = span(t, o), [pa] = span(t, o + 1), ws = inSpan(a, b), pv = inSpan(pa, a), now = Date.now(), live = now < b, weeks = t === 'w' ? 1 : Math.max(1, (Math.min(b, now) - a) / 6048e5);
  const sets = {}, side = {}, sum = l => ({ n: l.length, s: l.reduce((x, w) => x + nSets(w), 0), m: l.reduce((x, w) => x + mins(w), 0) }); let rated = 0, fail = 0;
  for (const w of ws) for (const e of w.ex) { const q = EX(e), l = work(e); if (!l.length) continue; sets[q.m] = (sets[q.m] || 0) + l.length; for (const m of q.s) side[m] = (side[m] || 0) + l.length; for (const z of l) if (z.e != null) { rated++; if (z.e === 2) fail++; } }
  const ids = [...new Set(ws.flatMap(w => w.ex.filter(e => work(e).length).map(e => e.x)))];
  const ex = ids.map(x => {
    const h = hist(x, b), inn = h.filter(q => q.t >= a), ez = easyAt(inn[0].t), old = h.find(q => q.t < a && !easyAt(q.t)) || (inn.length > 1 ? inn.at(-1) : null), y = old && topSet(old.s), z0 = topSet(inn[0].s), up = y?.k && power(z0) <= power(y) * 1.015 ? inn[0].s.filter(q => q.k > y.k) : [], hv = up.length > 0, z = hv ? topSet(up) : z0, far = hv && z.r < y.r / 2, p = !ez && y && power(y) ? (power(z) / power(y) - 1) * 100 : null;
    const same = !ez && stall(x, b) > 0;
    // more weight with fewer reps is a step up; only when less than half of the reps are left was the jump too big
    return { x, n: EX({ x, n: exName(x) }).n, z, y, p, same, hv: hv && !ez, far: far && !ez, k: ez ? 'flat' : hv ? far ? 'flat' : 'up' : p == null ? 'new' : p > 1.5 ? 'up' : p < -1.5 ? 'down' : 'flat', hard: inn[0].s.length > 1 && inn[0].s.every(q => q.e === 2), high: !ez && inn[0].s.filter(q => (q.k || 0) === topK(inn[0].s)).every(q => q.r >= rngOf(x)[1]) };
  });
  const back = +new Date(a - 28 * 864e5), cnt = {}; for (const w of inSpan(back, a)) for (const e of w.ex) if (work(e).length) cnt[e.x] = (cnt[e.x] || 0) + 1;
  const gone = Object.keys(cnt).filter(x => cnt[x] > 1 && !ids.includes(x)).map(x => ({ x, n: EX({ x, n: exName(x) }).n }));
  return { a, b, ws, live, weeks, parts: partSets(ws), sets, side, ex, gone, rated, fail, now: sum(ws), old: sum(pv) };
}
function advice(R, t) {
  const o = [], add = (c, h, p, x) => o.push({ c, h, p, x }), per = m => (R.sets[m] || 0) / R.weeks, tip = m => { const l = allEx().filter(e => e.m === m && e.show); return (l.find(e => hist(e.id).length) || l[0])?.id; }, nm = x => x ? EX({ x }).n : '';
  for (const e of R.ex.filter(e => e.k === 'down').sort((p, q) => p.p - q.p).slice(0, 2)) add('down', e.n + ' went down', e.hard ? 'Every set was to failure. Next time stop 1 or 2 reps earlier and rest a bit longer.' : `Aim for ${st(e.y)} again. Rest longer before the hard sets. If it drops once more, take about 10% off and build back up.`, e.x);
  for (const e of R.ex.filter(e => e.far).slice(0, 2)) add('flat', e.n + ': big jump in weight', `Reps fell from ${e.y.r} to ${e.z.r}. Try a weight between ${f(e.y.k, 2)} and ${f(e.z.k, 2)} kg until you are back at ${e.y.r} reps.`, e.x);
  for (const [m, b] of Object.keys(C).map(m => [m, balance(m, R.parts[m], R.weeks)]).filter(q => q[1] && !q[1].ok).sort((p, q) => q[1].gap - p[1].gap).slice(0, 2)) add('miss', `${m}: ${b.most}`, b.why, b.x); // the two most lopsided muscles, all of them are in 7 days
  const stuck = R.ex.filter(e => e.same && !e.hv && e.k !== 'down').slice(0, 4); if (stuck.length) add('flat', stuck.map(e => e.n).join(', ') + (stuck.length > 1 ? ' are stuck' : ' is stuck'), 'No progress in the last three workouts or more. Open the exercise for options: go lighter and build back up, change the sets, or swap it for a while.', stuck.length > 1 ? '' : stuck[0].x);
  for (const e of R.ex.filter(e => e.hv && !e.far).slice(0, 2)) add('up', e.n + ': more weight', `Up from ${f(e.y.k, 2)} to ${f(e.z.k, 2)} kg. Stay at ${f(e.z.k, 2)} kg until you reach ${pl(e.y.r, 'rep')} again.`, e.x);
  for (const e of R.ex.filter(e => e.k === 'up' && !e.hv && e.high && e.z.k).slice(0, 2)) add('up', 'Go heavier on ' + e.n, `All sets reached ${rngOf(e.x)[1]} reps. Try ${f(e.z.k + stepK(e.x, e.z.k), 2)} kg.`, e.x);
  const none = Object.keys(C).filter(m => !R.sets[m]), direct = none.filter(m => !R.side[m]), only = none.filter(m => R.side[m]);
  if (direct.length) { const l = direct.slice(0, 3).map(tip).filter(Boolean).map(nm); add('miss', (R.live && t === 'w' ? 'Still missing this week: ' : 'Not trained: ') + direct.join(', '), 'Add 3 to 4 sets a week for each, a few muscles at a time.' + (l.length ? ' Try ' + l.join(', ') + '.' : '')); }
  if (only.length && !(R.live && t === 'w')) add('miss', 'Only worked as secondary: ' + only.join(', '), 'They had no sets of their own. Add 2 to 3 direct sets if you want them to grow.');
  if (!(R.live && t === 'w') && !R.ws.some(w => easyAt(w.start))) {
    for (const m of Object.keys(R.sets).filter(m => per(m) + (R.side[m] || 0) / R.weeks / 2 < goal(m)).sort((p, q) => per(p) / goal(p) - per(q) / goal(q)).slice(0, 2)) add('miss', `${m}: a bit low`, `${f(per(m)) === '1' ? '1 set' : f(per(m)) + ' sets'} a week. Add 2 to 3 sets a week and build up to about ${goal(m)}.`, tip(m));
    if (R.old.n - R.now.n >= (t === 'w' ? 2 : 4)) add('flat', 'Fewer workouts than before', `${R.now.n} instead of ${R.old.n}. If time is short, two or three full workouts beat many skipped ones.`);
  }
  for (const m of Object.keys(R.sets).filter(m => per(m) > (m === 'Legs' ? 30 : 20)).slice(0, 1)) add('flat', `${m}: a lot of sets`, `${f(per(m))} sets a week. If you feel tired or stop improving, cut 3 or 4 of them.`);
  const ch = per('Chest'), bk = per('Back'); if (ch >= 6 && bk < ch * .6) add('miss', 'Back is behind chest', `${f(bk)} sets against ${f(ch)}. Even them out with more rows and pulldowns.`, tip('Back'));
  if (R.rated >= 8 && R.fail / R.rated > .5) add('flat', 'Many sets to failure', `${Math.round(R.fail / R.rated * 100)}% of your rated sets. Keep failure for the last set and leave 1 or 2 reps in the others.`);
  if (!o.some(q => q.c !== 'up')) add('up', 'Keep going', 'Your plan works. Stay with it and add a rep or a little weight whenever all sets feel good.');
  return o.slice(0, 8);
}
const MARK = { up: ['var(--c9be22d)', 'M12 19V5M6 11l6-6 6 6'], down: ['var(--cff6b66)', 'M12 5v14M6 13l6 6 6-6'], flat: ['var(--cffd23f)', 'M5 9h14M5 15h14'], miss: ['var(--c7fb)', 'M12 5v14M5 12h14'], new: ['var(--cc3c3c9)', 'M12 5v14M5 12h14'] };
const mark = k => `<span class="mk" style="color:${MARK[k][0]}">${svg(`<path d="${MARK[k][1]}" stroke-width="2.500"/>`)}</span>`;
SUM.r = () => {
  const t = F.rt || 'w', first = past().at(-1)?.[1].start, o = F.ro ?? (inSpan(...span(t, 1)).length ? 1 : 0), R = report(t, o), wk = t === 'w';
  const lab = wk ? day(R.a) + ' – ' + day(R.b - 432e5) : day(R.a, { month: 'long', year: 'numeric' }), sub = o === 0 ? (wk ? 'This week so far' : 'This month so far') : o === 1 ? (wk ? 'Last week' : 'Last month') : o + (wk ? ' weeks ago' : ' months ago');
  const dif = k => { if (R.live || !R.old.n) return ''; const d = R.now[k] - R.old[k]; return `<span class="dim" style="${d > 0 ? 'color:var(--c9be22d)' : ''}">${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)} vs before</span>`; };
  const nav = `<div class="chips">${[['w', 'Week'], ['m', 'Month']].map(([k, l]) => `<button data-a="rt" data-v="${k}" ${P(t, k)}>${l}</button>`).join('')}</div><div class="hd b"><button class="ic" data-a="ro" data-v="${o + 1}" aria-label="Earlier"${!first || first >= R.a ? ' disabled' : ''}>${I.back}</button><div style="flex:1;text-align:center"><h2>${sub}</h2><span class="dim">${lab}</span></div><button class="ic" data-a="ro" data-v="${o - 1}" aria-label="Later" style="transform:scaleX(-1)"${o ? '' : ' disabled'}>${I.back}</button></div>`;
  if (!R.ws.length) return nav + `<p class="dim" style="padding:12px 6px;text-align:center">${sure.w || conn === 2 ? 'No finished workouts here. The report fills in after your first one.' : 'Loading…'}</p>`;
  const g = k => R.ex.filter(e => e.k === k), ms = Object.keys(C).sort((p, q) => (R.sets[q] || 0) - (R.sets[p] || 0)), mx = Math.max(12, ...ms.map(m => Math.max(goal(m), (R.sets[m] || 0) / R.weeks))), up = g('up').sort((p, q) => q.p - p.p), dn = g('down').sort((p, q) => p.p - q.p);
  const row = e => `<button class="row" data-a="go" data-v="exd" data-id="${esc(e.x)}">${mark(e.k)}<span class="g"><b>${esc(e.n)}</b><span class="dim">${e.y ? st(e.y) + ' → ' + st(e.z) : st(e.z) + ', first time'}</span></span>${e.p != null && e.k !== 'flat' ? `<b style="color:${MARK[e.k][0]}">${e.hv ? '+' + f(e.z.k - e.y.k, 2) + ' kg' : (e.p > 0 ? '+' : '−') + f(Math.abs(e.p), 0) + '%'}</b>` : ''}</button>`;
  const line = [up.length && pl(up.length, 'exercise') + ' up', dn.length && dn.length + ' down', g('flat').length && g('flat').length + ' the same'].filter(Boolean).join(', ');
  return nav + `<section class="card"><h2 style="font-size:20px;line-height:1.25">${line || 'First results saved'}</h2><p class="dim" style="margin:4px 0 14px">${up.length ? 'Best progress: ' + esc(up[0].n) + '.' : line ? 'No exercise improved this time.' : 'Next time you will see what changed.'}</p><div class="stats" style="padding:0"><div><b>${R.now.n}</b><span class="dim">workout${R.now.n === 1 ? '' : 's'}</span><br>${dif('n')}</div><div><b>${R.now.s}</b><span class="dim">working sets</span><br>${dif('s')}</div><div><b>${R.now.m}</b><span class="dim">minutes</span><br>${dif('m')}</div></div></section>
  <h2 style="padding:4px 6px 0">What to do next</h2><div class="list">${(ad => (F.adv ? ad : ad.slice(0, 3)).map(q => { const tag = q.x ? 'button' : 'div'; return `<${tag} class="row" style="align-items:flex-start;padding-block:12px"${q.x ? ` data-a="go" data-v="exd" data-id="${esc(q.x)}"` : ''}>${mark(q.c)}<span class="g"><b>${esc(q.h)}</b><span class="dim" style="font-size:15px;color:var(--cc3c3c9)">${esc(q.p)}</span></span>${q.x ? I.chev : ''}</${tag}>`; }).join('') + (ad.length > 3 ? `<button class="row" data-a="adv"><span class="g" style="text-align:center;font-weight:600">${F.adv ? 'Show fewer' : `Show ${ad.length - 3} more`}</span></button>` : ''))(advice(R, t))}</div>
  <h2 style="padding:4px 6px 0">Exercises</h2><div class="list">${[...up, ...dn, ...g('flat'), ...g('new')].map(row).join('')}</div>
  ${R.gone.length ? `<div style="padding:0 6px"><h2 style="font-size:16px">Not done this time</h2><p class="dim" style="margin-top:4px">${R.gone.map(q => esc(q.n)).join(', ')}</p></div>` : ''}
  <h2 style="padding:4px 6px 0">Muscles${wk ? '' : ', sets per week'}</h2><section class="card">${ms.map(m => { const v = (R.sets[m] || 0) / R.weeks; return `<div class="mb"${v ? '' : ' style="color:var(--dim)"'}><span>${m}</span><span class="tr"><i style="width:${v / mx * 100}%;background:${C[m]}"></i>${goal(m) ? `<u style="left:${goal(m) / mx * 100}%"></u>` : ''}</span><b>${f(v)}</b></div>`; }).join('')}<p class="dim" style="margin-top:12px">The white mark is your goal. Where you have not set one, it is the lower end of the recommended sets.</p></section>
  <p class="dim" style="padding:0 6px">Tips are general and come only from your log. Skip anything that hurts.</p>`;
};
const exName = i => { for (const [, w] of past()) for (const e of w.ex) if (e.x === i) return e.n; };
function line(el, d) {
  if (!el) return; const w = el.clientWidth, h = 180; if (!w) return;
  let a = Math.min(...d.map(x => x.v)), b = Math.max(...d.map(x => x.v)); const pad = Math.max((b - a) * .2, 1); a = Math.max(0, a - pad); b += pad;
  const L = 42, t0 = d[0].t, t1 = d.at(-1).t, X = t => t1 === t0 ? (L + w) / 2 : L + 6 + (t - t0) / (t1 - t0) * (w - L - 14), Y = v => 10 + (b - v) / (b - a) * (h - 44); let o = '';
  for (let i = 0; i < 3; i++) { const v = a + (b - a) * i / 2; o += `<line x1="${L}" x2="${w}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--c34343a)"/><text x="0" y="${Y(v) + 4}">${f(v, b - a < 12 ? 1 : 0)}</text>`; }
  o += `<polyline points="${d.map(x => X(x.t) + ',' + Y(x.v)).join(' ')}" fill="none" stroke="var(--al)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` + (d.length < 40 ? d : d.slice(-1)).map(x => `<circle cx="${X(x.t)}" cy="${Y(x.v)}" r="4.500" fill="var(--al)"/>`).join('');
  el.innerHTML = o + (t1 === t0 ? `<text x="${X(t0)}" y="${h - 4}" text-anchor="middle">${day(t0)}</text>` : `<text x="${L}" y="${h - 4}">${day(t0)}</text><text x="${w}" y="${h - 4}" text-anchor="end">${day(t1)}</text>`);
}
const draw = () => { if ($('c1')) line($('c1'), series); }; addEventListener('resize', draw);

/* ===== rest timer, messages ===== */
const restOf = x => D.x[x]?.rest ?? cfg().rest, nowX = () => { const c = cur(), w = c.v === 'log' && D.w[wid()]; return w ? w.ex[c.op ?? nextEx(w)]?.x : null; };
function restDraw() {
  const el = $('rest'), l = Math.ceil((rest - Date.now()) / 1000); if (rest && l <= 0) { rest = 0; beep(); toast('Rest is over, next set.'); }
  if (rest !== rsv) { ls.set('rest', rsv = rest); ls.set('restl', rsl); } if (rest && rest - Date.now() > rsl) { rsl = rest - Date.now(); ls.set('restl', rsl); }
  if (el) { el.style.setProperty('--p', rest ? Math.max(0, (rest - Date.now() - 500) / rsl) : 0); el.classList.toggle('on', !!rest); } const x0 = nowX(), len = restOf(x0); let m = $('rm');
  if (rest && !el && active()) { if (!m) { m = document.createElement('button'); m.id = 'rm'; m.dataset.a = 'rback'; m.innerHTML = 'Rest <b></b>'; m.setAttribute('aria-label', 'Rest is running, back to workout'); document.body.append(m); } m.className = $('foot').firstChild ? 'nv' : cur().v === 'chat' ? 'ch' : ''; m.lastChild.textContent = mmss(l); } else m?.remove();
  const mode = rest ? 'on' : 'off' + x0 + len; if (el) { if (el.dataset.m !== mode) { el.dataset.m = mode; el.innerHTML = rest ? '<div class="g"><span class="dim">Rest</span><b id="rt"></b></div><button data-a="radd" data-v="-15">−15 s</button><button data-a="radd" data-v="15">+15 s</button><button class="pill" data-a="rskip">Skip</button>' : `<div class="g"><span class="dim">Rest</span><b>${mmss(len)}</b></div><button data-a="rset" data-v="-15" aria-label="15 seconds less for this exercise">−</button><button data-a="rset" data-v="15" aria-label="15 seconds more for this exercise">+</button><button class="pill" data-a="rgo">Start rest</button>`; } if (rest && $('rt')) $('rt').textContent = mmss(l); }
  const w = D.w[active()]; if (w && ($('clock') || $('live'))) { const s = Math.max(0, Math.floor((Date.now() - w.start) / 1000)); const x = Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); for (const k of ['clock', 'live']) if ($(k)) $(k).textContent = x; }
}
setInterval(restDraw, 500);
function startRest(x) { rsl = restOf(x) * 1000; rest = Date.now() + rsl; try { ac ??= new (window.AudioContext || window.webkitAudioContext); ac.resume(); } catch {} restDraw(); }
function beep() { try { for (const t of [0, .25, .5]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = .15; o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .14); } } catch {} }
function toast(t, u) { undo = u || null; $('toast').innerHTML = `<span>${esc(t)}</span>${u ? '<button data-a="undo">Undo</button>' : ''}`; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => { $('toast').hidden = true; undo = null; }, u ? 7000 : 3500); }
let opts = []; function ask(h, p, o) { opts = o; $('dlg').innerHTML = `<h2>${esc(h)}</h2>${p ? `<p>${esc(p)}</p>` : ''}<div class="stack">${o.map(([l, , c], i) => `<button class="${c || 'sec'}" data-a="opt" data-x="${i}">${esc(l)}</button>`).join('')}<button class="sec" style="background:none" data-a="opt" data-x="-1">Cancel</button></div>`; $('dlg').showModal(); }

/* ===== actions ===== */
/* an exercise opens with its own default number of sets; without one it opens one working set and every finished set opens the next.
   Numbers come from the same set of last time and stay grey (a) until ticked or changed; o: opened by itself, so it is dropped quietly if unused */
const sorted = l => [...l.filter(s => s.w1), ...l.filter(s => !s.w1)], lastSets = (x, oc = 0) => { const p = past().map(([, w]) => w.ex.filter(e => e.x === x && work(e).length)).filter(l => l.length), own = l => l.filter(e => (e.oc || 0) === oc), l = (oc && p.find(l => own(l).length)) || p[0] || [], o = own(l); return (o.length ? o : l).flatMap(e => e.s.filter(s => s.d)); };
/* the same exercise can be in a workout more times. oc: which time it is (1 = the second), rp: its own number of sets; the first one uses the default number */
const nth = n => n === 1 ? '2nd' : n === 2 ? '3rd' : n + 1 + 'th', ocNext = (w, x) => { const l = w.ex.filter(e => e.x === x && !e.off); return l.length ? Math.max(...l.map(e => e.oc || 0)) + 1 : 0; };
const planOf = e => ({ ...preOf(e.x), ...(e.pn ? { n: e.pn } : {}), ...e.rp });
const prevOf = (e, before, skip) => { const l = hist(e.x, before, skip), own = h => D.w[h.i].ex.filter(q => q.x === e.x && (q.oc || 0) === (e.oc || 0)).flatMap(work); if (e.oc) { const h = l.find(h => own(h).length); return h && { ...h, s: own(h) }; } const s = l[0] && own(l[0]); return l[0] && { ...l[0], s: s.length ? s : l[0].s }; }; // the same time of the last workout
const tplEx = t => t.ex.map((x, i) => fromR(x, { oc: t.ex.slice(0, i).filter(q => q === x).length, rp: t.sx?.[i] })).filter(e => isX(e.x));
const planN = x => (cfg().gr || []).flatMap(g => g.x || []).find(e => e.x === x)?.s || 0, preOf = x => ({ w: 0, n: planN(x), ...D.x[x]?.pre });
function addSet(e, w1, last = lastSets(e.x, e.oc)) { // the next set, with last time's numbers when it was done last time
  const l = last.filter(s => !!s.w1 === !!w1), own = e.s.filter(s => !!s.w1 === !!w1), i = own.length, p = own[i - 1], q = l[i], moved = p?.d && p.k != null && l[i - 1] && p.k !== l[i - 1].k && q && q.k === l[i - 1].k;
  const tg = !w1 && e.tg?.[i]; if (tg) { const g0 = e.tg[i - 1], n = { k: p?.d && g0 && p.k !== g0.k && tg.k === g0.k ? p.k : tg.k, r: tg.r, d: false, a: true }; e.s.push(n); return n; }
  const n = { k: (moved ? p.k : q ? q.k : !w1 && p?.d ? p.k : null) ?? null, r: q?.r ?? null, d: false, a: true, ...(w1 ? { w1: true } : {}) };
  if (w1) e.s.splice(i, 0, n); else e.s.push(n); return n;
}
function planSets(e, last) { // sets nobody touched yet follow the default number, everything else stays
  const p = planOf(e), has = w1 => e.s.filter(s => !!s.w1 === !!w1).length; e.s = sorted(e.s.filter(s => s.d || !s.a || s.n)); while (has(1) < p.w) addSet(e, 1, last); while (has(0) < p.n) addSet(e, 0, last); if (!p.n && !e.s.some(s => !s.d && !s.w1)) addSet(e, 0, last).o = true; return e;
}
function openNext(w, e) { // after a finished set: today's weight for the next empty set, and a new set when there is no default number
  if (!w.on || e.f) return; const l = e.s.filter(s => !s.w1), i = l.findIndex(s => !s.d), p = l[i - 1]; if (i > 0 && p.d && l[i].a && l[i].k == null && l[i].r == null) l[i].k = p.k ?? null;
  if (i < 0 && !planOf(e).n) addSet(e, 0).o = true;
}
const fill = (x, src, o = {}) => { const q = EX({ x }); return planSets({ x, n: q.n, m: q.m, s: [], ...(o.oc ? { oc: o.oc } : {}), ...(o.rp ? { rp: { ...o.rp } } : {}) }, src && src.length ? src : lastSets(x, o.oc)); };
const fromR = (x, o) => ({ ...fill(x, null, o), rt: true }); // came with a routine: only these can be put off with Not today
/* the open exercise comes fully into view, once the cards around it have stopped moving */
const screenOrder = w => { const l = w.ex.map((e, x) => x).filter(x => !w.ex[x].off); return w.on ? [...l.filter(x => !w.ex[x].f), ...l.filter(x => w.ex[x].f).reverse()] : l.reverse(); };
/* storage keeps the order in which exercises were done; the one being trained goes right after the finished ones, a superset as a whole */
function toFront(w, e) {
  const l = mates(w, e).filter(q => !q.f), at = w.ex.filter(q => q.f).length, i = Math.min(...l.map(q => w.ex.indexOf(q))); if (i > at) { w.ex = w.ex.filter(q => !l.includes(q)); w.ex.splice(at, 0, ...l); } return w.ex.indexOf(e);
}
const toNow = () => setTimeout(() => { if (cur().v !== 'log') return; const e = document.querySelector('.ex.now'), behavior = calm.matches ? 'auto' : 'smooth'; if (!e) return scrollY > 4 && scrollTo({ top: 0, behavior }); const q = e.getBoundingClientRect(); if (q.top < 8 || q.bottom > innerHeight - 110) e.scrollIntoView({ block: 'start', behavior }); }, calm.matches ? 0 : 330);
function closeEx(id, l, msg) { // finished exercises go on top; Undo opens them again with all their sets
  const w = D.w[id], old = l.map(e => [e.x, e.s.find(s => s.d).at, structuredClone(e.s)]), here = () => cur().v === 'log' && wid() === id;
  for (const e of l) { e.s = e.s.filter(s => s.d); e.f = true; w.ex.splice(w.ex.indexOf(e), 1); w.ex.splice(w.ex.filter(q => q.f).length, 0, e); }
  put('w', id, w); if (here()) { cur().op = undefined; unfold('.ex'); toNow(); } else soft();
  toast(msg, () => { const z = D.w[id]; if (!z?.on) return; let at = -1; for (const [x, t, ss] of old) { const i = z.ex.findIndex(q => q.f && q.x === x && q.s.some(k => k.at === t)); if (i < 0) continue; delete z.ex[i].f; z.ex[i].s = ss; if (at < 0) at = i; } put('w', id, z); if (here()) { if (at >= 0) cur().op = at; unfold('.ex'); toNow(); } else soft(); });
}
const saveW = () => put('w', wid(), D.w[wid()]);
function begin(o, op) { const id = uid('w'); put('w', id, { start: Date.now(), on: true, ex: [], ...o }); expand(from, () => { S = [{ v: 'home' }, { v: 'log', ...(op ? { op } : {}) }]; render(); scrollTo(0, 0); }); if (op) toNow(); }
const running = () => { if (!active()) return false; S = [{ v: 'home' }, { v: 'log' }]; render(); toast('Finish the running workout first.'); return true; };
const A = {
  back, opt(v, d) { $('dlg').close(); opts[d.x]?.[1](); }, undo() { const u = undo; $('toast').hidden = true; undo = null; u?.(); },
  menu() { const d = $('drw'); if (d.open) return; settle(); d.innerHTML = V.menu(); d.showModal(); d.focus(); d.scrollTop = 0; }, mx() {},
  tab(v) { slideTo(v); }, go(v, d) { go(v, { m: d.m, p: d.p, g: d.g, id: d.id }); }, sett(v) { delete F.mo; cur().t = v; render(); },
  plus() { active() ? go('log') : go('new'); }, day(v) { const l = past().filter(([, w]) => iso(w.start) === v); l.length === 1 ? go('det', { id: l[0][0] }) : go('his', { d: v }); }, det(v) { go('det', { id: v }); },
  jump(v, d) { expand(from, () => { S = [{ v, ...(d.t ? { t: d.t } : {}) }]; render(); scrollTo(0, 0); }); }, more() { cur().more = true; render(); },
  avdel() { if (!can('s')) return; const s = cfg(), o = s.av; delete s.av; put('s', 'main', s); render(); assets?.delete(o).catch(() => {}); },
  allm() { const w = D.w[active()]; if (w?.plan) { delete w.plan; put('w', active(), w); } delete cur().g; S.forEach(s => { if (s.v === 'new') delete s.g; }); render(); },
  pall() { cur().all = !cur().all; render(); },
  use(v) {
    const n = S.findLast(s => s.v === 'new' || s.v === 'log'), ed = S.findLast(s => s.v === 'log')?.id, id = ed || active();
    if (!id) return begin({ ex: [fill(v)], ...(n?.g && n.v === 'new' ? { plan: n.g } : {}) });
    const w = D.w[id], e = fill(v, null, { oc: ocNext(n?.rep != null ? { ex: w.ex.filter((q, i) => i !== n.rep) } : w, v) }); let at = w.ex.length; if (n?.rep != null) { at = n.rep; w.ex[at] = e; } else { if (w.on) { at = w.ex.findIndex(q => !q.f && !q.s.some(z => z.d)); if (at < 0) at = w.ex.length; } w.ex.splice(at, 0, e); fillSlot(w, v); } put('w', id, w);
    const i = S.findLastIndex(s => s.v === 'log'); expand(from, () => { S = i < 0 ? [{ v: 'home' }, { v: 'log' }] : S.slice(0, i + 1); cur().op = at; render(); scrollTo(0, 0); toNow(); });
  },
  clow(v, d) { // one tip of the summary: more sets, more often, or the place where it can be fixed
    const G = groups(), t = planLow(G, planWeek(G))[d.x]; if (!t) return; if (t.go === 'new') { F.gm = [t.m]; return go('gmu'); } if (t.go != null) return go('grp', { id: t.go }); if (t.ops && !can('x')) return;
    const was = groups(), pre = {}; if (t.f != null) { const q = fqOf(G[t.f]); G[t.f].f = { t: q.t, n: q.n + 1 }; }
const wt = {}; if (t.ops && !can('t')) return;
    for (const { x, d } of t.ops || []) {
      const m = EX({ x }).m, k = m === 'Back' ? 'Back/' + (bSide(x) || 'w') : m, q = partR(k), id = q.id || uid('t'), s = Math.min(10, (partX(k).find(e => e.x === x)?.s || 0) + d); pre[x] = structuredClone(D.x[x]?.pre || null);
      if (!q.ex.includes(x)) { if (!(id in wt)) wt[id] = structuredClone(D.t[id] || null); const { u, ...o } = D.t[id] || { n: q.n, ty: 'ex' }; put('t', id, { ...o, n: q.n, ty: 'ex', ex: [...q.ex, x], ...(q.sx ? { sx: [...q.sx, null] } : {}) }); }
      setX(x, n => { n.pre = { w: preOf(x).w, n: s }; });
    }
    if (t.f != null && !gPut(G)) return; render(); toast('Changed in your plan.', () => { for (const x in pre) setX(x, n => { if (pre[x]) n.pre = pre[x]; else delete n.pre; }); for (const id in wt) put('t', id, wt[id]); if (t.f != null) gPut(was); render(); });
  },
  gfq(v) { const G = groups(), g = G[cur().id], f = fqOf(g); if (f.t === v) return; g.f = { t: v, n: v === 'w' ? Math.min(7, Math.max(1, Math.round(7 / f.n))) : Math.max(1, Math.round(7 / f.n)) }; if (gPut(G)) render(); },
  gfn(v) { const G = groups(), g = G[cur().id], f = fqOf(g); g.f = { t: f.t, n: Math.min(f.t === 'w' ? 7 : 14, Math.max(1, f.n + +v)) }; if (gPut(G)) render(); },
  gad() { const G = groups(), g = G[cur().id]; g.a = !isAdd(g); delete g.f; if (gPut(G)) render(); },
  hmon(v) { F.hm = Math.max(0, (F.hm || 0) + +v); delete F.hl; render(); }, hmore() { F.hl = (F.hl || 10) + 20; render(); }, ym(v) { delete F.mo; F.ym = F.ym === v ? '' : v; render(); scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); },
  zoom(v) { setZoom(+v ? Z + +v : 1); ls.set('zoom', Z); render(); },
  slotp(v, d) { const q = D.w[wid()].slots[d.x], m = sm(q), p = sp(q); go(stepOf(m, p), { m, ...(p ? { p } : {}) }); },
  slotx(v, d) { const id = wid(), w = D.w[id], q = w.slots.splice(d.x, 1)[0]; if (!w.slots.length) delete w.slots; put('w', id, w); render(); toast(slotL(q) + ' removed.', () => { const z = D.w[id]; if (z?.on) { (z.slots ??= []).splice(d.x, 0, q); put('w', id, z); render(); } }); },
  stpl(v, d) { if (running()) return; const t = tpls().find(x => x.id === v); t.ty === 'ex' ? begin({ n: t.n, rts: [t.id], ex: tplEx(t) }, 0) : begin({ n: t.n, rts: [t.id], slots: [...t.mus] }); },
  again(v) { if (running()) return; const w = D.w[v]; begin({ ...(w.n ? { n: w.n } : {}), ex: w.ex.map(e => ({ ...fill(e.x, hist(e.x)[0] ? undefined : e.s, { oc: e.oc, rp: e.oc ? { w: Math.min(5, e.s.filter(s => s.w1).length), n: Math.min(10, Math.max(1, work(e).length)) } : null }), ...(e.ss ? { ss: e.ss } : {}) })) }); },
  edit(v) { go('log', { id: v, op: D.w[v].ex.length - 1 }); }, lx() { back(); }, addx() { go('new'); }, op(v, d) { const c = cur(), w = D.w[wid()], o = c.op ?? nextEx(w); c.op = o === d.x ? -1 : d.x; unfold('.ex'); },
  setm(v, d) { // options of one set
    const id = wid(), s0 = D.w[id].ex[d.x].s[d.y], E = () => D.w[id].ex[d.x], save = () => { put('w', id, D.w[id]); render(); }; // always the live copy: a save can replace it while the question is open
    ask((s0.w1 ? 'Warm-up' : 'Working') + ' set', '', [[s0.w1 ? 'Make it a working set' : 'Make it a warm-up set', () => { const s = E().s[d.y]; if (s.w1) delete s.w1; else s.w1 = true; E().s = sorted(E().s); save(); }], ['Remove this set', () => { const x = E().x, s = E().s.splice(d.y, 1)[0]; save(); toast('Set removed.', () => { const q = D.w[id]?.ex[d.x]; if (q?.x === x) { q.s.splice(d.y, 0, s); save(); } }); }, 'sec bad']]);
  },
  adds(v, d) { const w = D.w[wid()], e = w.ex[d.x]; if (w.on) addSet(e, v); else { const l = e.s.filter(q => !!q.w1 === !!v), n = { k: l.at(-1)?.k ?? null, r: l.at(-1)?.r ?? null, d: false, a: true, ...(v ? { w1: true } : {}) }; if (v) e.s.splice(l.length, 0, n); else e.s.push(n); } cur().op = d.x; saveW(); unfold('.ex'); },
  pre(v, d) { // default number of sets of one exercise; a running workout follows at once
    const x = d.id, k = d.k; if (!can('x')) return; const p = preOf(x), { id, ...e } = EX({ x, n: exName(x) }); p[k] = Math.min(k === 'w' ? 5 : 10, Math.max(0, p[k] + +v)); const n = { ...structuredClone(e), pre: p }; if (!p.w && !p.n && !planN(x)) delete n.pre; put('x', x, n);
    const a = active(), w = D.w[a]; if (w) { let t = 0; for (const q of w.ex) if (q.x === x && !q.f) { if (k === 'n') delete q.pn; planSets(q); t = 1; } if (t) put('w', a, w); } if ($('dlg').open) setsBox(x); render();
  },
  rpre(v, d) { const w = D.w[wid()], e = w.ex[d.x]; if (!e?.rp) return; stepTo(e.rp, d.k, v); planSets(e); saveW(); render(); rpBox(d.x); },
  tset(v, d) { const p = F.t.sx?.[d.x]; if (p) { stepTo(p, d.k, v); render(); } },
  tagain(v) { // the same exercise once more, at the end
    const t = F.t; if (t.ex.length > 39) return; t.sx = t.ex.map((_, i) => t.sx?.[i] || null); t.ex.push(v); t.sx.push({ w: 0, n: setsFor(v) }); render(); toast(EX({ x: v }).n + ' added again.', () => { const i = t.ex.lastIndexOf(v); if (F.t === t && i >= 0) { t.ex.splice(i, 1); t.sx.splice(i, 1); render(); } });
  },
  trm(v, d) { const t = F.t, x = t.ex[d.x]; t.sx = t.ex.map((_, i) => t.sx?.[i] || null); t.ex.splice(d.x, 1); t.sx.splice(d.x, 1); const l = t.ex.flatMap((q, i) => q === x ? [i] : []); if (l.length === 1) t.sx[l[0]] = null; render(); },
  rng(v, d) { // rep range and weight step, of one exercise or common for all
    const x = d.id, z = +v; if (!can(x ? 'x' : 's')) return;
    if (d.k === 's') setX(x, n => { const i = STEPS.indexOf(n.step) + z; if (i < 0) delete n.step; else n.step = STEPS[Math.min(i, STEPS.length - 1)]; });
    else { let [a, b] = x ? rngOf(x) : cfg().rng || [6, 12]; if (d.k === 'a') { a = Math.min(29, Math.max(1, a + z)); b = Math.max(b, a + 1); } else { b = Math.min(30, Math.max(2, b + z)); a = Math.min(a, b - 1); } if (x) setX(x, n => { n.rng = [a, b]; }); else put('s', 'main', { ...cfg(), rng: [a, b] }); }
    if ($('dlg').open) setsBox(x); render();
  },
  stuck(v, d) {
    const x = v, log = d.x != null, id = wid(), h = histN(x, Infinity, id)[0], K = h ? topK(h.s) : 0, k = K ? lighter(x, K) : 0, q = EX({ x, n: exName(x) });
    ask(q.n, `No progress in ${d.n} workouts. Pick one change and give it a few weeks. If you slept or ate badly lately, start there.`, [...(k && k < K ? [[`Go down to ${f(k, 2)} kg and build back up`, () => { if (!can('x')) return; setX(x, n => { n.rb = { t: Date.now(), k }; }); render(); toast(`Next goal starts at ${f(k, 2)} kg.`, () => { setX(x, n => { delete n.rb; }); render(); }); }]] : []), ['Change the number of sets', () => setsBox(x)], ['Swap for a similar exercise', () => log ? go('new', { rep: +d.x }) : go('mex', { m: q.m, ...(q.p ? { p: q.p } : {}) })]]);
  },
  ezgo() { if (!can('s')) return; const old = easyL(), t = Date.now(); put('s', 'main', { ...cfg(), eas: [...old.slice(-11), [t, ago(-7)]] }); render(); toast('Easy week started.', () => { put('s', 'main', { ...cfg(), eas: old }); render(); }); },
  ezend() { if (!can('s')) return; const old = easyL(), t = Date.now(); put('s', 'main', { ...cfg(), eas: old.map(([a, b]) => [a, Math.min(b, t)]) }); render(); toast('Easy week ended.', () => { put('s', 'main', { ...cfg(), eas: old }); render(); }); },
  ezno() { if (!can('s')) return; put('s', 'main', { ...cfg(), dlno: ago(-14) }); render(); }, wsx(v) { ls.set('wsum', v); render(); },
  lasts(v) { const l = past().filter(([i, w]) => i !== wid() && w.ex.some(e => e.x === v && work(e).length)).slice(0, 8); $('dlg').innerHTML = `<h2>${esc(EX({ x: v, n: exName(v) }).n)}</h2><div class="lasts">${l.map(([, w]) => `<div class="xl"><b>${day(w.start, { weekday: 'long', day: 'numeric', month: 'short' })}</b>${w.ex.filter(e => e.x === v).map(setLines).join('')}</div>`).join('') || '<p>No earlier workouts with this exercise.</p>'}</div><button class="sec" style="width:100%;margin-top:14px" data-a="opt" data-x="-1">Close</button>`; $('dlg').showModal(); },
  enote(v, d) { const e = D.w[wid()].ex[d.x]; $('dlg').innerHTML = `<h2>${esc(EX(e).n)}</h2><p>Note for this workout only.</p><div class="stack"><input id="en1" maxlength="500" autocomplete="off" value="${esc(e.note || '')}" aria-label="Note for this workout"><button class="pri" data-a="ensave" data-x="${d.x}">Save note</button><button class="sec" style="background:none" data-a="opt" data-x="-1">Cancel</button></div>`; $('dlg').showModal(); },
  ensave(v, d) { const e = D.w[wid()].ex[d.x], t = $('en1').value.trim(); if (t) e.note = t; else delete e.note; saveW(); $('dlg').close(); render(); },
  notd(v, d) { const id = wid(), w = D.w[id], e = w.ex[d.x], l = mates(w, e); e.off = true; delete e.ss; if (l.length === 2) l.forEach(q => delete q.ss); const lg = S.findLast(s => s.v === 'log'); if (lg) delete lg.op; put('w', id, w); if (cur().v === 'chg') { back(); toast(EX(e).n + ' discarded.', () => A.offx('', { x: D.w[id]?.ex.findIndex(q => q.off && q.x === e.x) })); } else unfold('.ex'); },
  chg(v, d) { go('chg', { x: d.x, e: D.w[wid()].ex[d.x].x }); },
  swp(v) { // the new one keeps the place, the superset and the planned number of sets; ticked sets of the old one stay
    const c = cur(), id = wid0(), w = D.w[id], e = w?.ex[c.x]; if (!e || e.x !== c.e) return back(); const was = structuredClone(w.ex), n0 = e.pn || preOf(e.x).n, tk = e.s.some(s => s.d), n = planSets({ x: v, n: EX({ x: v }).n, m: EX({ x: v }).m, s: [], ...(e.ss ? { ss: e.ss } : {}), ...(e.rt ? { rt: true } : {}), ...(n0 && !preOf(v).n ? { pn: n0 } : {}) }, lastSets(v));
    if (tk) { e.s = e.s.filter(s => s.d); e.f = true; delete e.ss; w.ex.splice(c.x, 1); const at = w.ex.filter(q => q.f).length; w.ex.splice(at, 0, e, n); } else w.ex[c.x] = n;
    const i = w.ex.indexOf(n), lg = S.findLast(s => s.v === 'log'); if (lg) lg.op = i; put('w', id, w); back(); toast('Changed to ' + n.n + '.', () => { const z = D.w[id]; if (!z?.on) return; z.ex = was; put('w', id, z); S.forEach(s => delete s.op); render(); }); toNow();
  },
  newt(v) { ls.set('newt', v); render(); },
  rgo1(v) { // show the routine, only Start workout starts it; a running workout gets it right away
    const id = active(), t = tpls().find(q => q.id === v); if (!t) return; if (!id) return go('rt', { id: v }); const w = D.w[id]; let n = 0;
    if (t.ty === 'mus') { w.slots = [...(w.slots || []), ...t.mus]; n = 1; } else { const had = new Set(w.ex.filter(e => !e.off).map(e => e.x)), l = tplEx(t).filter(e => !had.has(e.x)); w.ex = w.ex.filter(e => !l.some(q => q.x === e.x)); w.ex.push(...l); n = l.length; }
    if (!n) return toast('Everything from this routine is already in the workout.'); w.rts = [...new Set([...(w.rts || []), t.id])]; if (w.n && !w.n.split(' + ').includes(t.n)) w.n = (w.n + ' + ' + t.n).slice(0, 60); put('w', id, w); S = [{ v: 'home' }, { v: 'log' }]; render(); scrollTo(0, 0); toast(t.n + ' added.');
  },
  rpick(v) { const l = tpls().map(t => t.n.toLowerCase()); let n = v, i = 1; while (l.includes(n.toLowerCase())) n = v + ' ' + ++i; F.t = { n, ty: 'ex', ex: [], mus: [] }; S.pop(); S.push({ v: 'tpl' }); go('rmk', { m: v }); },
  tadd() { const l = [...new Set(F.t.ex.map(x => EX({ x }).m))]; l.length === 1 ? go('rmk', { m: l[0] }) : go('tme'); },
  offx(v, d) { const id = wid0(), w = D.w[id], e = w?.ex[d.x]; if (!e) return; delete e.off; delete cur().op; put('w', id, w); unfold('.ex'); },
  ck(v, d) {
    const id = wid(), w = D.w[id], e = w.ex[d.x], s = e.s[d.y]; if (cur().op == null) cur().op = d.x; if (!s.d && !s.r) { $('r' + d.x + '_' + d.y).focus(); toast('Add the reps first.'); return; }
    if (!s.d && w.on && !d.ok && missedSets(id, e, +d.y)) return askMissed(id, d.x, +d.y);
    s.d = !s.d; delete s.a; delete s.o; if (s.d) { if (w.on) s.at = Date.now(); openNext(w, e); } else { if (w.on) { delete s.at; s.a = true; if (e.s.at(-1).o) e.s.pop(); } } const from0 = d.x; if (s.d && w.on && !e.f) { d.x = toFront(w, e); cur().op = d.x; } saveW();
    let hop = -1, msg = ''; if (s.d && w.on && !s.w1) { const l = mates(w, e).filter(q => q === e || q.s.some(z => !z.d && !z.w1)), i = l.indexOf(e); if (l.length > 1) { hop = w.ex.indexOf(l[(i + 1) % l.length]); if (i < l.length - 1) rest = 0; } }
    const mid = hop > d.x && work(w.ex[hop]).length < work(e).length;
    if (s.d && w.on) { if ((cfg().auto || rest) && !mid) startRest(e.x); if (!s.w1) { const old = [...hist(e.x, Infinity, id).flatMap(h => h.s), ...work(e).filter(q => q !== s)].map(rm); if (Math.max(0, ...old) && rm(s) > Math.max(...old) + .01) msg = 'New record: ' + st(s) + '.'; const gl = goals().ex[e.x]; if (gl && hits(s, gl) && !hist(e.x).some(q => q.s.some(z => hits(z, gl)))) msg = 'Goal reached: ' + goalText(gl) + '!'; } }
    if (msg) toast(msg);
    const go2 = () => { cur().op = hop; unfold('.ex'); toNow(); };
    unfold('.ex'); if (d.x !== from0) toNow(); const tk = s.d && document.querySelector(`.ck[data-x="${d.x}"][data-y="${d.y}"]`); if (tk) { tk.classList.add('pop'); setTimeout(() => tk.classList.remove('pop'), 560); }
    if (hop >= 0) calm.matches ? go2() : setTimeout(() => { if (cur().v === 'log' && wid() === id && cur().op === d.x) go2(); }, 480);
  },
  nopen(v, d, b) { // the small note field opens to the full width below the set and closes again when left
    const r = document.querySelector(`.nb[data-x="${d.x}"][data-y="${d.y}"]`)?.closest('.set'); if (!r) return; if (r.classList.contains('no')) return shutNote(r); r.classList.add('no'); r.querySelector('.nb').setAttribute('aria-expanded', true); const t = r.querySelector('.sn'); tall(t); t.focus(); t.setSelectionRange(t.value.length, t.value.length);
  },
  sdn(v, d) { // ticks the next open set below the last ticked one, warm-ups first as on the screen; same as its circle
    const y = nextSet(D.w[wid()].ex[d.x]);
    if (y != null) A.ck('', { ...d, y });
  },
  exd1(v, d) { // finished exercise folds up and moves above the ones still to do
    const id = wid(), w = D.w[id], e = w.ex[d.x], n = e.s.filter(s => !s.d && !s.o).length; if (!e.s.some(s => s.d)) { toast('Tick at least one set first.'); return; }
    if (w.on && !e.f) return closeEx(id, [e], n ? 'Saved without ' + pl(n, 'unticked set') + '.' : EX(e).n + ' done.');
    e.s = e.s.filter(s => s.d); cur().op = w.on ? undefined : -1; put('w', id, w); unfold('.ex'); toast('Exercise saved.');
  },
  exm(v, d) {
    const c = cur(), id = wid(), w = D.w[id], x = d.x, so = screenOrder(w), k = so.indexOf(x), sib = n => { const y = so[k + n]; return y != null && !!w.ex[y].f === !!w.ex[x].f ? y : -1; }, mv = y => () => { [w.ex[x], w.ex[y]] = [w.ex[y], w.ex[x]]; c.op = y; put('w', id, w); render(); }, nx = w.on && !w.ex[x].f ? sib(1) : -1;
    ask(EX(w.ex[x]).n, '', [['Sets, reps and weight step', () => w.on && w.ex[x].rp ? rpBox(x) : setsBox(w.ex[x].x)], [w.on ? 'Change or discard' : 'Replace exercise', () => w.on ? A.chg('', { x }) : go('new', { rep: x })], [memo(w.ex[x].x) ? 'Edit pinned note' : 'Pin a note', () => memoBox(w.ex[x].x)], [w.ex[x].note ? 'Edit note for this workout' : 'Note for this workout', () => A.enote('', { x })],
      ...(nx >= 0 && !(w.ex[x].ss && w.ex[x].ss === w.ex[nx].ss) ? [['Superset with ' + EX(w.ex[nx]).n, () => { const a = w.ex[x], b = w.ex[nx], k = a.ss || b.ss || uid('s'), ob = b.ss; w.ex.forEach(q => { if (q === a || q === b || (ob && q.ss === ob)) q.ss = k; }); put('w', id, w); render(); toast('Superset. Rest starts after the last exercise.'); }]] : []), ...(mates(w, w.ex[x]).length > 1 ? [['Take out of superset', () => { const l = mates(w, w.ex[x]); delete w.ex[x].ss; if (l.length === 2) l.forEach(q => delete q.ss); put('w', id, w); render(); }]] : []), ...(sib(-1) >= 0 ? [['Move up', mv(sib(-1))]] : []), ...(sib(1) >= 0 ? [['Move down', mv(sib(1))]] : []), ['Remove exercise', () => { const e = w.ex.splice(x, 1)[0]; put('w', id, w); render(); toast('Exercise removed.', () => { if (D.w[id]) { D.w[id].ex.splice(x, 0, e); put('w', id, D.w[id]); render(); } }); }, 'sec bad']]);
  },
  fin() {
    const id = wid(), w = D.w[id], left = leftText(w); if (!w.ex.some(e => e.s.some(s => s.d))) { toast('Tick at least one set first.'); return; }
    const fresh = w.on, end = () => { w.ex = w.ex.map(({ f, off, rt, tg, pn, rp, ...e }) => ({ ...e, s: e.s.filter(s => s.d).map(({ a, ...s }) => s) })).filter(e => e.s.length); if (w.on) { const l = Math.max(...w.ex.flatMap(e => e.s.map(s => s.at || 0))); w.on = false; w.end = l && Date.now() - l > 72e5 ? l : Date.now(); delete w.plan; delete w.slots; } put('w', id, w); rest = 0; expand(from, () => { S = [{ v: 'home' }, { v: 'det', id, fresh }]; render(); scrollTo(0, 0); }); toast(fresh ? 'Workout saved.' : 'Changes saved.'); };
    left ? ask(w.on ? 'Finish workout?' : 'Save changes?', left, [[w.on ? 'Finish' : 'Save', end, 'pri']]) : end();
  },
  delw(v) { const w = D.w[v]; ask(w.on ? 'Discard this workout?' : 'Delete this workout?', '', [[w.on ? 'Discard' : 'Delete', () => { put('w', v, null); rest = 0; S = [{ v: 'home' }]; render(); toast(w.on ? 'Workout discarded.' : 'Workout deleted.', () => { put('w', v, w); render(); }); }, 'sec bad']]); },
  rt(v) { F.rt = v; delete F.ro; render(); }, ro(v) { F.ro = +v; render(); },
  yr(v) { F.yr = +v; render(); }, mon(v) { if (v === '') delete F.mo; else { const y = F.yr ?? new Date().getFullYear(); F.yr = +v < 0 ? y - 1 : +v > 11 ? y + 1 : y; F.mo = (+v + 12) % 12; } render(); scrollTo(0, 0); }, bg(v) { F.bg = +v; render(); },
  memo(v) { memoBox(v); }, msave(v) { if (!can('x')) return; const t = $('mm').value.trim().slice(0, 200), { id, ...e } = EX({ x: v, n: exName(v) }), n = structuredClone(e); if (t) n.memo = t; else delete n.memo; $('dlg').close(); put('x', v, n); render(); toast(t ? 'Note pinned.' : 'Note removed.'); },
  pv(v) { cur().pv = v; render(); scrollTo(0, 0); },
  pte(v) { // the routine of one part opens for editing; a new one starts with picking
    const q = partR(v); F.t = structuredClone({ n: q.n, ty: 'ex', ex: q.ex, mus: [], ...(q.sx ? { sx: q.sx } : {}) }); F.t.pt = v; go('tpl', { id: q.id }); if (!q.ex.length) go('rmk', { m: ptM(v) });
  },
  ptc(v) { const l = ptAll(v), now = partR(v).id; ask(ptN(v), 'Which routine does the plan use?', l.map(t => [(t.id === now ? '✓ ' : '') + t.n, () => { if (!can('s')) return; put('s', 'main', { ...cfg(), pr: { ...cfg().pr, [v]: t.id } }); render(); }, t.id === now ? 'pri' : 'sec'])); },
  gready() { if (gPut(SPLIT.map(m => ({ m: [...m], x: [] })), { gs: null })) render(); },
  gnew() { F.gm = []; go('gmu'); }, gmed() { F.gm = [...groups()[cur().id].m]; go('gmu', { id: cur().id }); }, gmt(v) { const l = F.gm ??= []; F.gm = l.includes(v) ? l.filter(m => m !== v) : [...l, v]; render(); },
  gmsv() {
    const l = F.gm || [], id = cur().id, G = groups(); if (!l.length) return toast('Pick at least one muscle.'); if (id == null && G.some(g => g.m.length === l.length && l.every(m => g.m.includes(m)))) return toast('This workout is already in your plan.'); if (id == null && G.length > 13) return toast('That is the most a plan can hold.');
    const o = id == null ? { m: [], x: [] } : G[id], g = { m: [...l], x: [], ...(o.f ? { f: o.f } : {}), ...(o.a != null ? { a: o.a } : {}) }, n = id == null ? G.length : +id; G[n] = g; if (!gPut(G)) return;
    if (id == null) { S.pop(); go('grp', { id: n }); } else back();
  },
  gup(v, d) { const G = groups(), i = d.x; [G[i - 1], G[i]] = [G[i], G[i - 1]]; if (gPut(G, { gs: null })) render(); },
  bsw() { if (!can('s')) return; put('s', 'main', { ...cfg(), bk: bOn() ? { off: true } : {} }); render(); },
  bnx(v) { if (!can('s')) return; put('s', 'main', { ...cfg(), bk: { n: v, at: Date.now() } }); render(); },
  gnext() { const k = nextFree(), g = groups()[cur().id]; if (!g.m.length || !setNext(k, g.m)) return; back(); toast(`${gName(g)} is planned for ${dayTxt(k)}.`); },
  grm() { const G = groups(), was = groups(), gs = cfg().gs; G.splice(cur().id, 1); if (!gPut(G, { gs: null })) return; back(); toast('Workout deleted.', () => { gPut(was, { gs }); render(); }); },

  star(v) { if (!can('x')) return; const { id, ...e } = EX({ x: v }); put('x', v, { ...structuredClone(e), show: !e.show }); render(); }, prt(v) { if (v) cur().p = v; else delete cur().p; render(); },
  exf(v, d) { const m = d.m || 'Chest'; F.e = v ? structuredClone(EX({ x: v })) : { n: '', m, p: d.p ?? PARTS[m]?.[0] ?? '', s: [], show: true }; go('exf', { id: v }); },
  bm(v) { const e = F.e; if (cur().t === 's') return v === e.m ? toast(v + ' is already the primary muscle.') : A.es(v); if (v !== e.m) A.em(v); },
  em(v) { const e = F.e; e.m = v; e.p = PARTS[v]?.[0] || ''; e.s = e.s.filter(m => m !== v); render(); }, ep(v) { F.e.p = v; render(); }, es(v) { const e = F.e; e.s = e.s.includes(v) ? e.s.filter(m => m !== v) : [...e.s, v]; render(); }, esh() { F.e.show = !F.e.show; render(); },
  esave() { const { n, m, p, s, show } = F.e, id = cur().id; if (!n.trim()) { $('en').focus(); toast('Give the exercise a name.'); return; } if (allEx().some(e => e.id !== id && e.n.toLowerCase() === n.trim().toLowerCase())) { toast('An exercise with this name already exists.'); return; } if (!can('x')) return; put('x', id || uid('c'), { n: n.trim(), m, p, s, show: !!show, ...(memo(id) ? { memo: memo(id) } : {}), ...(D.x[id]?.rest ? { rest: D.x[id].rest } : {}), ...(D.x[id]?.pre ? { pre: D.x[id].pre } : {}), ...Object.fromEntries(['rng', 'step', 'rb'].filter(k => D.x[id]?.[k]).map(k => [k, D.x[id][k]])) }); back(); toast('Exercise saved.'); },
  edel() { if (!can('x')) return; const id = cur().id, { id: _, ...e } = EX({ x: id }); put('x', id, { ...structuredClone(e), del: true }); back(); if (cur().v === 'exd') back(); toast('Exercise deleted. Your history keeps it.', () => { put('x', id, { ...e, del: false }); render(); }); },
  tpl(v) { const t = v && tpls().find(x => x.id === v); F.t = { n: '', ty: 'ex', ...structuredClone(t || {}) }; F.t.ex ??= []; F.t.mus ??= []; go('tpl', { id: v }); },
  totpl(v) { const w = D.w[v]; F.t = { n: w.n || '', ty: 'ex', ex: w.ex.map(e => e.x), sx: w.ex.map((e, i) => w.ex.findIndex(q => q.x === e.x) < i ? { w: Math.min(5, e.s.filter(s => s.w1).length), n: Math.min(10, Math.max(1, e.s.filter(s => !s.w1).length)) } : null), mus: [] }; go('tpl'); },
  tty(v) { F.t.ty = v; render(); }, tm(v) { const t = F.t; if (!t) return back(); if (t.mus.length < 20) t.mus = [...t.mus, v]; const i = S.findLastIndex(q => q.v === 'tpl'); S = [...S.slice(0, i + 1), S.at(-1)]; back(); }, tmx(v, d) { F.t.mus.splice(d.x, 1); render(); }, tmup(v, d) { const e = F.t.mus; [e[d.x - 1], e[d.x]] = [e[d.x], e[d.x - 1]]; render(); }, tdone() { const i = S.findLastIndex(q => q.v === 'tpl'); S = i < 0 ? [{ v: 'home' }, S.at(-1)] : [...S.slice(0, i + 1), S.at(-1)]; back(); }, te(v) { const t = F.t; if (!t) return back(); if (t.ex.includes(v)) { if (t.sx) t.sx = t.sx.filter((_, i) => t.ex[i] !== v); t.ex = t.ex.filter(m => m !== v); } else { t.ex = [...t.ex, v]; t.sx?.push(null); } render(); }, tup(v, d) { for (const e of [F.t.ex, F.t.sx]) if (e) [e[d.x - 1], e[d.x]] = [e[d.x], e[d.x - 1]]; render(); },
  info(v) { $('dlg').innerHTML = `<h2>${esc(EX({ x: v }).n)}</h2>${picOf(v)}<p><b style="color:var(--cffffff)">${esc(INFO[v][0])}</b></p><p>${esc(INFO[v][1])}</p><div class="stack"><button class="sec" data-a="opt" data-x="-1">Close</button></div>`; $('dlg').showModal(); },
  tsave() { const t = F.t; if (!t.n.trim()) { $('tn').focus(); toast('Give the routine a name.'); return; } if (!(t.ty === 'ex' ? t.ex : t.mus).length) { toast(t.ty === 'ex' ? 'Add at least one exercise.' : 'Pick at least one muscle.'); return; } if (!can('t')) return; const nid = cur().id || uid('t'); put('t', nid, t.ty === 'ex' ? { n: t.n.trim(), ty: 'ex', ex: t.ex, ...(t.sx?.some(Boolean) ? { sx: t.sx } : {}) } : { n: t.n.trim(), ty: 'mus', mus: t.mus }); if (t.pt && cfg().pr?.[t.pt] !== nid) put('s', 'main', { ...cfg(), pr: { ...cfg().pr, [t.pt]: nid } }); back(); toast('Routine saved.'); },
  tdel() { if (!can('t')) return; const id = cur().id, { id: _, ...t } = tpls().find(x => x.id === id); put('t', id, { ...t, del: true }); back(); toast('Routine deleted.', () => { put('t', id, { ...t, del: false }); render(); }); },
  rs(v) { if (!can('s')) return; const s = cfg(); s.rest = Math.min(600, Math.max(15, s.rest + +v)); put('s', 'main', s); render(); }, tog(v) { if (!can('s')) return; const s = cfg(); s[v] = !s[v]; put('s', 'main', s); render(); },
  fold(v) { const c = cur(); c[v] = !c[v]; if (v === 'sty') c.pal = false; unfold('.list'); },
  mode(v) { if (!can('s')) return; put('s', 'main', { ...cfg(), mode: v }); render(); },
  col(v) { if (!can('s')) return; const s = cfg(); s.col = v; put('s', 'main', s); render(); },
  gwk(v, d) { const g = goals(); g.wk = Math.min(7, Math.max(1, g.wk + d.x)); if (setGoals(g)) render(); },
  gmus(v) { F.g = { n: 2, s: 0, ...goals().mus[v] }; go('gform', { t: 'm', m: v }); },
  gex(v) { const h = hist(v).flatMap(z => z.s), o = goals().ex[v]; F.g = o ? { ...o } : { r: h.length ? topSet(h).r : null, k: null }; go('gform', { t: 'x', id: v }); },
  gbw() { F.g = { ...goals().bw }; go('gform', { t: 'b' }); },
  gst(v, d) { const q = F.g, z = q[v] || 0; q[v] = v === 's' && !z && d.x > 0 ? REC[cur().m][0] : Math.min(v === 'n' ? 7 : 40, Math.max(0, z + d.x)); render(); },
  gsave() {
    const c = cur(), q = F.g, g = goals(), k = q.k === '' || q.k == null ? null : num(q.k), n = q.r === '' || q.r == null ? null : Math.round(num(q.r) || 0);
    if (c.t === 'm') { if (!q.n && !q.s) return toast('Set how many times or sets a week.'); g.mus[c.m] = { n: q.n || 0, s: q.s || 0 }; }
    else if (c.t === 'x') { if (!k && !n) { $('gk').focus(); return toast('Enter the weight or the reps you want to reach.'); } g.ex[c.id] = { k: k || null, r: n || 1 }; }
    else { if (!k || k < 30 || k > 300) { $('gk').focus(); return toast('Enter a weight in kg, like 80.'); } g.bw = { k, from: g.bw?.k === k ? g.bw.from ?? null : bwGoal().now }; }
    if (!setGoals(g)) return; const i = S.findLastIndex(z => z.v === 'goals'); if (i >= 0) S = [...S.slice(0, i + 1), c]; back(); toast('Goal saved.');
  },
  gdel() { const c = cur(), g = goals(), old = structuredClone(g); if (c.t === 'm') delete g.mus[c.m]; else if (c.t === 'x') delete g.ex[c.id]; else g.bw = null; if (!setGoals(g)) return; back(); toast('Goal removed.', () => { setGoals(old); render(); }); },
  tnext() {
    const np = nextGroup(); if (np) return running() || startGroup(np);
    const q = nextUp(); if (!q || running()) return; if (q.fresh) return go(stepOf(q.fresh), { m: q.fresh });
    const l = q.w.ex.filter(e => q.ms.includes(EX(e).m) && work(e).length).map(e => e.x), at = l.findIndex(x => EX({ x }).m === 'Back'); if (at >= 0 && bOn()) { const s = bNext(), own = l.filter(x => bSide(x) === s), b = own.length > 1 ? own : bCand(s, trainedX()).slice(0, 3); l.splice(0, l.length, ...l.slice(0, at), ...b, ...l.slice(at).filter(x => !bSide(x))); }
    begin({ ex: l.map(x => fill(x)) });
  },
  adv() { F.adv = !F.adv; render(); },
  xfold(v) { F.fo = F.fo === v ? '' : v; unfold('.fold'); },
  async shw(v) { // draws the summary as a picture, without the exercise list
    const w = seen(D.w[v]), W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'), css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim(), F1 = (z, b = 600) => `${b} ${z}px Inter, -apple-system, Arial, sans-serif`; c.width = W; c.height = H;
    g.fillStyle = '#0a0a0b'; g.fillRect(0, 0, W, H); g.beginPath(); g.roundRect(40, 40, W - 80, H - 80, 60); g.fillStyle = '#18181a'; g.fill(); g.lineWidth = 5; g.strokeStyle = css('--ac'); g.stroke();
    const put1 = (t, x, y, z, col = '#fff', al = 'center', mx = 900) => { g.font = F1(z); while (g.measureText(t).width > mx && z > 20) g.font = F1(--z); g.fillStyle = col; g.textAlign = al; g.fillText(t, x, y); };
    put1(day(w.start, { weekday: 'long' }) + ', ' + day(w.start), W / 2, 128, 34, '#a5a5ad'); put1(name(w), W / 2, 200, 62);
    const R = recs(w, v).slice(0, 3), sc = (R.length ? 640 : 800) / 616, sh = redOf(w);
    [['F', W / 2 - 215], ['B', W / 2 + 215]].forEach(([s, x]) => { for (const m of [1, -1]) { g.save(); g.translate(x, 240); g.scale(sc * m, sc); g.translate(-150, -4); g.lineWidth = 1.2; g.lineJoin = 'round'; g.strokeStyle = '#18181a'; for (const [k, d] of FIG[s]) { const p = new Path2D(d); g.fillStyle = SKIN[k] || sh(k); g.fill(p); g.stroke(p); } g.globalAlpha = .35; g.lineWidth = 1.6; g.stroke(new Path2D(FIG[s + 'L'])); g.restore(); } });
    const N = nums(w), y = R.length ? 980 : 1160; N.forEach(([a, b], i) => { const x = 90 + (W - 180) / N.length * (i + .5); put1(String(a), x, y, 64, '#fff', 'center', 210); put1(b, x, y + 46, 30, '#a5a5ad'); });
    if (R.length) { put1(R.length > 1 ? 'New records' : 'New record', 110, y + 126, 34, '#9be22d', 'left'); R.forEach(([a, b], i) => { put1(a, 110, y + 180 + i * 50, 34, '#fff', 'left', 560); put1(b, W - 110, y + 180 + i * 50, 34, '#fff', 'right'); }); }
    const blob = await new Promise(ok => c.toBlob(ok, 'image/png')); try { await dl.save({ filename: `workout-${iso(w.start)}.png`, data: blob }); } catch (e) { if (e?.code !== 'declined') toast('The picture could not be shared here.'); }
  },
  hop(v) { const l = past(), o = F.ho ?? (cur().d ? l.find(([, w]) => iso(w.start) === cur().d) : l[0])?.[0]; F.ho = o === v ? '' : v; unfold('.hw'); },
  rgo() { startRest(nowX()); }, rback() { const i = S.findLastIndex(q => q.v === 'log' && !q.id); if (i < 0) return go('log'); collapse(null, () => { S = S.slice(0, i + 1); render(); }); },
  rset(v, d) { const x = d.id || nowX(); if (!x) return A.rs(v); if (!can('x')) return; const { id, ...e } = EX({ x, n: exName(x) }); put('x', x, { ...structuredClone(e), rest: Math.min(600, Math.max(15, restOf(x) + +v)) }); d.id ? render() : restDraw(); },
  rskip() { rest = 0; restDraw(); }, radd(v) { rest += v * 1000; restDraw(); },
  unf(v, d) { URL.revokeObjectURL(files.splice(d.x, 1)[0].url); render(); },
  async bsave() {
    const e = F.b, kg = num(e.kg); if (String(e.kg).trim() && (!kg || kg < 20 || kg > 400)) { toast('Enter your weight in kg, like 80.5.'); return; } if (!kg && !files.length) { $('bw').focus(); toast('Enter your weight or add a photo.'); return; } if (!can('b')) return;
    const ph = [], b = $('bs'), d = e.d || iso(); b.disabled = true; let bad = 0;
    for (const [i, x] of [...files].entries()) { b.textContent = `Uploading photo ${i + 1} of ${files.length + ph.length}…`; try { const r = await assets.upload(x.blob, { type: 'image/jpeg' }); ph.push(r.id); URL.revokeObjectURL(x.url); files = files.filter(q => q !== x); } catch (er) { bad = er?.code === 'quota_or_state' ? 2 : 1; } }
    if (kg || ph.length) { const o = structuredClone(D.b[d] || {}); if (kg) o.kg = kg; if (ph.length) o.ph = [...(o.ph || []), ...ph]; put('b', d, o); }
    if (!bad) F.b = null; else e.kg = ''; render(); toast(bad === 2 ? 'Photo storage is full. Delete some older photos.' : bad ? 'Some photos did not upload. Tap Save to try again.' : 'Saved.');
  },
  phd(v) { const d = cur().id; ask('Delete this photo?', 'It cannot be brought back.', [['Delete photo', async () => { if (!can('b')) return; const o = structuredClone(D.b[d]); o.ph = o.ph.filter(i => i !== v); if (!o.kg && !o.ph.length) { put('b', d, null); back(); } else { put('b', d, o); render(); } try { await assets?.delete(v); } catch { toast('The photo is hidden, but its file could not be removed.'); } }, 'sec bad']]); },
  bdel() { const d = cur().id, b = D.b[d]; ask('Delete this entry?', b.ph?.length ? 'Its photos will be deleted for good.' : '', [['Delete', async () => { if (!can('b')) return; put('b', d, null); back(); for (const i of b.ph || []) try { await assets?.delete(i); } catch {} }, 'sec bad']]); },
  async csv(v) {
    const c = s => '"' + String(s ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"', r = v === 'w' ? ['Date;Exercise;Muscle;Set;Type;Kg;Reps;Effort;Note'] : ['Date;Kg;Photos'], k = n => String(n ?? '').replace('.', ',');
    if (v === 'w') past().reverse().forEach(([, w]) => w.ex.forEach(e => e.s.filter(s => s.d).forEach((s, i) => r.push([iso(w.start), c(EX(e).n), EX(e).m, i + 1, s.w1 ? 'Warm-up' : 'Working', k(s.k), s.r, EFF[s.e]?.[0] || '', c([s.n, i ? '' : e.note].filter(Boolean).join(', '))].join(';'))))); else Object.keys(D.b).sort().forEach(d => r.push([d, k(D.b[d].kg), D.b[d].ph?.length || 0].join(';')));
    try { await dl.save({ filename: v === 'w' ? 'workouts.csv' : 'body-weight.csv', data: '\ufeff' + r.join('\r\n') }); } catch (e) { if (e?.code !== 'declined') toast('The file could not be saved here.'); }
  }
};
$('drw').addEventListener('click', e => { const r = $('drw').getBoundingClientRect(); if (e.target === $('drw') && (e.clientX > r.right || e.clientX < r.left)) shutMenu(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || drag?.g) return; if (b.closest('#drw')) { if ($('drw').dataset.c) return; if (b.dataset.a !== 'avdel') shutMenu(); } const d = b.dataset, q = box(b); from = { t: q.top, l: q.left, r: q.right, b: q.bottom, c: parseFloat(getComputedStyle(b).borderRadius) || 16 }; A[d.a](d.v, { ...d, x: +d.x, y: +d.y }); });
document.addEventListener('input', e => {
  const t = e.target, i = t.dataset.i; if (i === 'k' || i === 'r') { const w = D.w[wid()], { x, y } = t.dataset, s = w.ex[x].s[y], n = num(t.value); s[i] = i === 'r' && n != null ? Math.round(n) : n; delete s.a; delete s.o; const cy = i === 'k' ? carry(w, +x, +y, n) : []; if (s.d && !s.r) { s.d = false; t.closest('.set').classList.remove('done'); } t.closest('.set').classList.remove('pre'); saveW(); if (w.on) $('aim').innerHTML = aim(w); const g = $('ch' + x), l = g && prevOf(w.ex[x], w.start, wid()); if (l) { g.innerHTML = chase(w.ex[x], l.s); for (const z of [+y, ...cy]) [$(`ar${x}_${z}`).innerHTML, $(`ak${x}_${z}`).innerHTML] = setDir(w.ex[x], z, l.s); } }
  else if (i === 'sn') { const q = D.w[wid()].ex[t.dataset.x].s[t.dataset.y], v = t.value.slice(0, 120); if (v) { q.n = v; delete q.o; } else delete q.n; saveW(); tall(t); } else if (i === 'q') { F.q = t.value; libList(); } else if (i === 'nq') { cur().q = t.value; $('nl').innerHTML = newHTML(cur()); } else if (i === 'gk' || i === 'gr') F.g[i[1]] = t.value; else if (i === 'en') F.e.n = t.value; else if (i === 'tn') F.t.n = t.value; else if (i === 'bw') F.b.kg = t.value; else if (i === 'bd') F.b.d = t.value;
});
document.addEventListener('change', async e => {
  const t = e.target, i = t.dataset.i; if (i === 'ca' || i === 'cb') { F[i] = t.value; render(); }
  if (i === 'wd' && t.value) { const w = D.w[wid()], len = (w.end || w.start) - w.start, o = new Date(w.start), [y, m, d] = t.value.split('-'); o.setFullYear(y, m - 1, d); const by = +o - w.start; w.start = +o; w.end = w.start + len; for (const e of w.ex) for (const q of e.s) if (q.at) q.at += by; saveW(); }
  if (t.id === 'av' && t.files[0] && can('s')) { t.closest('label').firstChild.textContent = 'Uploading…'; try { const x = await shrink(t.files[0], 400), u = await assets.upload(x.blob, { type: 'image/jpeg' }), s = cfg(), old = s.av; URL.revokeObjectURL(x.url); s.av = u.id; put('s', 'main', s); if (old) assets.delete(old).catch(() => {}); } catch { shutMenu(); toast('The photo could not be uploaded. Try another one.'); } t.blur(); render(); }
  if (t.id === 'pf') { const l = [...t.files]; let bad = 0; for (const x of l) try { files.push(await shrink(x)); } catch { bad++; } t.blur(); if (cur().v === 'sum') render(); if (bad) toast('This photo could not be opened. Try a JPEG or PNG.'); }
});
/* the weight typed in one set goes on to the later sets that had the same weight and are not ticked yet */
let cry = null;
function carry(w, x, y, n) {
  if (!cry || cry.x !== x || cry.y !== y) return []; const l = cry.l.filter(z => { const q = w.ex[x].s[z]; return q && !q.d; });
  for (const z of l) { w.ex[x].s[z].k = n ?? cry.k; const el = $(`k${x}_${z}`); if (el) el.value = w.ex[x].s[z].k ?? ''; } return l;
}
document.addEventListener('focusin', e => { const t = e.target, { x, y } = t.dataset; cry = null; if (t.dataset.i === 'k' && t.closest('.set')) { const l = D.w[wid()]?.ex[x]?.s, s = l?.[y]; if (s && !s.w1) cry = { x: +x, y: +y, k: s.k ?? null, l: l.map((q, z) => z).filter(z => z > +y && !l[z].w1 && !l[z].d && (l[z].k ?? null) === (s.k ?? null)) }; } });
/* note of one set: grows with its text; closing waits a moment so a tap on another button still lands */
const tall = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
const shutNote = r => { r.classList.remove('no'); const v = r.querySelector('.sn').value.trim(), b = r.querySelector('.nb'); b.classList.toggle('has', !!v); b.setAttribute('aria-expanded', false); b.firstChild.textContent = v || 'Note'; };
document.addEventListener('focusout', e => { const t = e.target; if (t.matches('.set .sn')) setTimeout(() => { if (document.activeElement !== t && t.isConnected && t.closest('.set').classList.contains('no')) shutNote(t.closest('.set')); }, 350); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.matches?.('.set .sn')) { e.preventDefault(); e.target.blur(); } });
document.addEventListener('focusin', e => { if (e.target.matches('.set input')) setTimeout(() => e.target.select?.()); });
/* Photos are made smaller before upload, which also drops the location stored in them */
async function shrink(file, max = 1600) {
  const u = URL.createObjectURL(file); try { const im = new Image; im.src = u; await im.decode(); const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const blob = await new Promise((r, j) => c.toBlob(b => b ? r(b) : j(), 'image/jpeg', .85)); return { blob, url: URL.createObjectURL(blob) }; } finally { URL.revokeObjectURL(u); }
}

/* ===== the four main windows sit side by side and follow the finger ===== */
let drag = null;
const setTab = v => { S = [{ v }]; render(); scrollTo(0, 0); };
function peek(v) { // the neighbouring window, drawn beside the current one
  const b = box($('app')), g = document.createElement('div'); g.className = 'app ghost'; g.setAttribute('aria-hidden', 'true'); g.inert = true; Object.assign(g.style, { top: 0, left: b.left + 'px', width: b.width + 'px' });
  g.innerHTML = '<div class="hd"></div>' + V[v]({ v }).replace(/ id="/g, ' data-gid="'); const q = g.querySelector('[data-gid=ll]'); if (q) q.innerHTML = libHTML(); document.body.append(g); return g;
}
const step = () => $('app').offsetWidth + 16, shift = (el, x) => { el.style.transform = `translate3d(${x}px,0,0)`; }; /* finger distance is turned into page pixels below */
function glide(g, x, dir, v) { // finish the move: to window v, or back when v is empty
  const a = $('app'), w = step(), end = v ? -dir * w : 0, ms = Math.max(160, Math.min(320, Math.abs(end - x) * .9)), o = { duration: ms, easing: EASE, fill: 'forwards' };
  if (v) topDraw(v);
  if (v) document.querySelectorAll('nav [data-v]').forEach(n => n.dataset.v === v ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'));
  const an = a.animate([{ transform: `translate3d(${x}px,0,0)` }, { transform: `translate3d(${end}px,0,0)` }], o); g?.animate([{ transform: `translate3d(${x + dir * w}px,0,0)` }, { transform: `translate3d(${end + dir * w}px,0,0)` }], o);
  moving = () => { if (v) setTab(v); an.cancel(); a.style.transform = ''; g?.remove(); }; const m = moving; an.onfinish = () => { if (moving === m) settle(); };
}
function slideTo(v) {
  settle(); const i = TABS.indexOf(cur().v), n = TABS.indexOf(v); if (S.length > 1 || i < 0 || cur().d) return expand(from, () => setTab(v)); if (i === n) { scrollTo(0, 0); if (cur().t) setTab(v); return; }
  setTab(v);
}
document.addEventListener('touchstart', e => {
  const t = e.touches[0]; if (drag?.g || drag?.lock) return; drag = null; if (moving) settle(); const n = TABS.indexOf(cur().v);
  if (e.touches.length > 1 || S.length > 1 || n < 0 || cur().d || $('dlg').open || $('drw').open || t.clientX < 20 || t.clientX > innerWidth - 20 || e.target.closest('input,select,.bar,#toast')) return;
  const c = e.target.closest('.chips.x'); if (c && c.scrollWidth > c.clientWidth) return; drag = { x: t.clientX, y: t.clientY, n, dx: 0, dir: 0, pts: [] };
}, { passive: true });
document.addEventListener('touchmove', e => {
  const d = drag, t = e.touches[0]; if (!d) return; const dx = t.clientX - d.x, dy = t.clientY - d.y;
  if (!d.lock) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; if (Math.abs(dx) <= Math.abs(dy) * 1.2) { drag = null; return; } d.lock = true; d.off = dx; document.activeElement?.blur(); }
  if (e.cancelable) e.preventDefault(); d.dx = (dx - d.off) / Z; d.pts.push([Date.now(), t.clientX]); if (d.pts.length > 5) d.pts.shift();
  const dir = d.dx < 0 ? 1 : d.dx > 0 ? -1 : d.dir; if (dir !== d.dir) { d.g?.remove(); d.dir = dir; const v = TABS[d.n + dir]; d.g = v ? peek(v) : null; }
  if (!d.g) d.dx *= .25; shift($('app'), d.dx); if (d.g) shift(d.g, d.dx + dir * step());
}, { passive: false });
const drop = cancel => { const d = drag; drag = null; if (!d?.lock) return; const p = d.pts, sp = p.length > 1 ? (p.at(-1)[1] - p[0][1]) / Math.max(1, p.at(-1)[0] - p[0][0]) : 0, on = !cancel && d.g && (Math.abs(d.dx) > step() * .35 && sp * d.dir < .3 || sp * d.dir < -.35 && Math.abs(d.dx) > 20); glide(d.g, d.dx, d.dir || 1, on ? TABS[d.n + d.dir] : ''); };
document.addEventListener('touchend', () => drop(false)); document.addEventListener('touchcancel', () => drop(true));

const DAYS = t => Math.round((noon(iso()) - noon(iso(t))) / 864e5);
/* ===== assistant: understands short commands in Slovak and English, works without internet =====
   It only prepares an entry. Nothing is written until Save is tapped or "áno" is sent. */
const flat = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[×✕*]/g, ' x ').replace(/[’`]/g, "'");
const SKN = { nula: 0, jeden: 1, jedna: 1, jedno: 1, jednu: 1, dva: 2, dve: 2, tri: 3, styri: 4, pat: 5, sest: 6, sedem: 7, osem: 8, devat: 9, desat: 10, jedenast: 11, dvanast: 12, trinast: 13, strnast: 14, patnast: 15, sestnast: 16, sedemnast: 17, osemnast: 18, devatnast: 19, dvadsat: 20, tridsat: 30, styridsat: 40, patdesiat: 50, sestdesiat: 60, sedemdesiat: 70, osemdesiat: 80, devatdesiat: 90, sto: 100, dvesto: 200, tristo: 300, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 };
const wordNum = w => { if (w in SKN) return SKN[w]; const h = /^(sto|dvesto|tristo)(.+)$/.exec(w); if (h) { const r = wordNum(h[2]); return r == null || r > 99 ? null : SKN[h[1]] + r; } const m = /^(dvadsat|tridsat|styridsat|patdesiat|sestdesiat|sedemdesiat|osemdesiat|devatdesiat)(.+)$/.exec(w); return m && SKN[m[2]] > 0 && SKN[m[2]] < 10 ? SKN[m[1]] + SKN[m[2]] : null; };
function digits(t) { // "osemdesiat dva a pol" -> 82.5
  const o = []; let run = null, last = 0; const end = () => { if (run != null) o.push(String(run)); run = null; };
  for (const w of t.split(/\s+/)) { const n = wordNum(w); if (n != null) { if (run != null && ((last >= 100 && n < 100) || (last >= 20 && last < 100 && n > 0 && n < 10))) run += n; else { end(); run = n; } last = n; } else { end(); o.push(w); } } end();
  return o.join(' ').replace(/(\d+) (?:a|and) (?:pol|half)\b/g, '$1.5').replace(/(\d+) cel\w* (\d+)/g, '$1.$2');
}
/* names people really say at the gym, exercise ids on the left; an equal match offers a choice */
const SAY = {
  'bench-press': 'bench|benc|bencpres|benchpress|tlak lavicke|tlak rovnej lavicke|tlaky lavicke|tlak hrudnik|tlak cinkou', 'incline-barbell-press': 'tlak sikmej lavicke|sikmy bench|incline bench|tlak sikmej lavicke cinkou', 'incline-dumbbell-press': 'tlak sikmej lavicke jednorucky|sikmy tlak jednorucky|incline jednorucky', 'dumbbell-press': 'tlak jednorucky|tlaky jednorucky|bench jednorucky|tlak lavicke jednorucky', 'decline-press': 'tlak dole hlavou|negativny bench|tlak zapornej lavicke', 'machine-chest-press': 'tlak stroji|tlaky stroji|hrudnik stroji|chest press', 'pec-deck': 'peck deck|pekdek|motylik|butterfly', 'cable-fly': 'protismerne kladky|rozpazovanie kladke|kladky hrudnik|cable crossover', 'dumbbell-fly': 'rozpazovanie jednorucky|rozpazovanie lavicke|rozpazky', 'incline-dumbbell-fly': 'rozpazovanie sikmej lavicke', 'push-up': 'kliky|klik|pushup', 'dips': 'dipy|bradla|kliky bradlach',
  'lat-pulldown': 'stahovanie kladky|stahovanie hornej kladky|sirsie stahovanie|horna kladka|pritahy hornej kladky|pulldown', 'pull-up': 'zhyby|zhyb|zhyby nadhmatom|pullup|pull ups', 'chin-up': 'zhyby podhmatom|chinup', 'straight-arm-pulldown': 'stahovanie vystretymi rukami|pulover kladke', 'chest-supported-t-bar-row': 'veslovanie na opierke|veslovanie v lahu|tbar s opierkou|lying tbar row', 'machine-pulldown': 'vertical traction|machine pulldown|vertikalna trakcia|stahovanie na stroji|stahovaci stroj|pulldown stroj', 'close-grip-pulldown': 'stahovanie uzkym uchopom|stahovanie uzko', 'one-arm-pulldown': 'stahovanie jednou rukou', 'barbell-row': 'pritahy cinky|pritahy predklone|veslovanie cinkou|pritahy|veslovanie', 'seated-cable-row': 'veslovanie kladke|pritahy spodnej kladky|spodna kladka|veslovanie|pritahy', 'one-arm-dumbbell-row': 'pritahy jednorucky|pritahy jednou rukou|veslovanie jednoruckou|veslovanie|pritahy', 'machine-row': 'veslovanie stroji|pritahy stroji|veslovanie|pritahy', 't-bar-row': 't bar|tbar|pritahy t osi', 'chest-supported-row': 'pritahy oporou', 'deadlift': 'mrtvy tah|mrtvola', 'back-extension': 'hyperextenzie|hyperextenzia|zaklony', 'good-morning': 'dobre rano|good morning', 'rack-pull': 'rack pull',
  'dumbbell-shrug': 'krcenie ramien|trapezy|shrugs', 'barbell-shrug': 'krcenie ramien cinkou|krcenie ramien|trapezy|shrugs', 'upright-row': 'pritahy brade', 'overhead-press': 'tlak nad hlavu|vojensky tlak|tlak stoji|military press|ohp|tlaky nad hlavu', 'dumbbell-shoulder-press': 'tlak nad hlavu jednorucky|tlaky ramena jednorucky|tlak ramena|shoulder press', 'machine-shoulder-press': 'tlak ramena stroji', 'arnold-press': 'arnold|arnoldov tlak|arnoldove tlaky', 'front-raise': 'predpazovanie|zdvihy pred seba', 'lateral-raise': 'upazovanie|upazovanie jednorucky|bocne zdvihy|lateraly|lateral', 'cable-lateral-raise': 'upazovanie kladke', 'machine-lateral-raise': 'upazovanie stroji', 'reverse-pec-deck': 'zadne ramena stroji|reverzny pec deck|obrateny pec deck', 'face-pull': 'facepull|face pulls|pritahy tvari', 'bent-over-reverse-fly': 'upazovanie predklone|zadne ramena',
  'dumbbell-curl': 'bicepsovy zdvih jednorucky|zdvihy jednorucky|biceps jednorucky|biceps|bicepsovy zdvih|bicepsove zdvihy|curl', 'barbell-curl': 'bicepsovy zdvih cinkou|biceps cinkou|biceps velkou cinkou|biceps|bicepsovy zdvih|bicepsove zdvihy|curl', 'hammer-curl': 'kladiva|kladivovy zdvih|kladivove zdvihy|hammer', 'machine-preacher-curl': 'biceps na stroji|scottova lavica stroj|preacher curl stroj|preacher stroj', 'preacher-curl': 'scottova lavica|scottovej lavici|biceps scottovej lavici|biceps lavicke', 'cable-curl': 'biceps kladke|biceps|curl', 'incline-dumbbell-curl': 'biceps sikmej lavicke', 'concentration-curl': 'koncentrovany zdvih|koncentrovany biceps', 'triceps-pushdown': 'stahovanie triceps|triceps kladke|triceps|tricepsove stahovanie|pushdown', 'skull-crusher': 'francuzsky tlak|triceps cinkou|skullcrusher', 'overhead-cable-extension': 'triceps nad hlavou kladke|triceps nad hlavou', 'close-grip-bench-press': 'uzky bench|bench uzko|tlak uzkym uchopom', 'overhead-dumbbell-extension': 'triceps jednoruckou nad hlavou|triceps nad hlavou', 'triceps-kickback': 'kickback triceps|zapazovanie', 'wrist-curl': 'zapastie|predlaktie|predlaktia', 'reverse-curl': 'biceps nadhmatom', 'farmer-s-walk': 'farmarska chodza|farmar walk',
  'squat': 'drep|drepy|squats', 'front-squat': 'predny drep|predne drepy', 'hack-squat': 'hack drep|hacken|haken|hacken drep', 'leg-press': 'legpress|tlak nohami|tlaky nohami|leg pres', 'leg-extension': 'predkopavanie|predkop|kvadricepsy stroji', 'lunges': 'vypady|vypad|lunge', 'romanian-deadlift': 'rumunsky mrtvy tah|rumunsky tah|rdl|rumun', 'stiff-leg-deadlift': 'mrtvy tah vystretych nohach|mrtvy tah vystretymi nohami', 'lying-leg-curl': 'zakopavanie|zakopavanie lahu|leg curl|zakop', 'seated-leg-curl': 'zakopavanie sede|leg curl|zakopavanie', 'hip-thrust': 'hiptrust|hip trust|zdvih panvy cinkou|zdvihy panvy', 'bulgarian-split-squat': 'bulharsky drep|bulharske drepy|bulhar', 'cable-kickback': 'zanozovanie kladke|zanozovanie|kickback', 'hip-abduction-machine': 'unozovanie|unozovanie stroji|abduktory|abduction', 'glute-bridge': 'mostik|glute most', 'standing-calf-raise': 'lytka stoji|lytka|vypony|vypony stoji|calf raise', 'seated-calf-raise': 'lytka sede|vypony sede|calf raise', 'leg-press-calf-raise': 'lytka leg press|vypony leg press',
  'cable-crunch': 'skracovacky kladke|brucho kladke', 'crunch': 'skracovacky|brusaky|brucho', 'machine-crunch': 'brucho stroji|skracovacky stroji', 'hanging-leg-raise': 'zdvihy noh vise|pritahovanie noh vise|zdvihanie noh vise|zdvihy noh', 'lying-leg-raise': 'zdvihy noh lahu|zdvihanie noh lahu|zdvihy noh', 'side-bend': 'uklony', 'russian-twist': 'rusky twist|ruske twisty|rusky', 'cable-woodchop': 'drevorubac|woodchop'
};
const BODYW = new Set(['push-up', 'pull-up', 'chin-up', 'dips', 'crunch', 'reverse-crunch', 'hanging-leg-raise', 'lying-leg-raise', 'back-extension', 'glute-bridge', 'russian-twist']);
const words = s => flat(s).replace(/[^a-z0-9.]+/g, ' ').trim().split(' ').filter(Boolean), PREP = new Set(['na', 's', 'so', 'v', 'vo', 'do', 'pri', 'od', 'the', 'with', 'on', 'of', 'o', 'z', 'za', 'k', 'ku']);
const alike = (a, t) => { // a = known word, t = said word in any case ending
  if (a === t) return true; if (a.length < 3) return false; let c = 0; while (c < a.length && a[c] === t[c]) c++;
  if (a.length === 3) return c === 3 && t.length <= 4; const need = a.length < 5 ? a.length : a.length < 7 ? a.length - 1 : a.length - 2; if (c >= need && t.length - c <= 4) return true;
  return a.length > 5 && Math.abs(a.length - t.length) < 2 && slip(a, t);
};
const slip = (a, b) => { let i = 0; while (a[i] === b[i] && i < a.length) i++; const r = (x, y) => a.slice(i + x) === b.slice(i + y); return r(1, 1) || r(1, 0) || r(0, 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && r(2, 2)); };
function findEx(t) { // best matching exercises and the words that named them
  const said = words(t).filter(w => !/^[\d.]+(x|kg)?/.test(w)), best = { n: 0, l: [], hit: [] };
  for (const e of allEx()) for (const p of [e.n, ...(SAY[e.id] || '').split('|')]) { const q = words(p).filter(w => !PREP.has(w)); if (!q.length) continue;
    const left = [...said], hit = []; let ok = true, n = 0; for (const a of q) { let i = left.indexOf(a); if (i < 0) i = left.findIndex(w => alike(a, w)); if (i < 0) { ok = false; break; } n += a.length + (left[i] === a ? .5 : 0); hit.push(left.splice(i, 1)[0]); } if (!ok) continue;
    n += q.length; if (n > best.n + .6) Object.assign(best, { n, l: [e.id], hit }); else if (n > best.n - .6 && !best.l.includes(e.id)) { best.l.push(e.id); } }
  if (!best.n) return null; let rest = ' ' + flat(t) + ' '; for (const h of best.hit) rest = rest.replace(new RegExp('(^|[^a-z0-9])' + h.replace(/[.]/g, '\\.') + '(?![a-z0-9])'), '$1 '); return { l: best.l, rest };
}
function readSets(t, x, prev) { // numbers -> {n, k, r} groups; miss tells what still has to be asked
  let s = ' ' + digits(t.replace(/(\d),(\d)/g, '$1.$2').replace(/(\d)\s*krat\s+(?=\d|[a-z]+)/g, '$1 x ').replace(/\s+/g, ' ').trim()) + ' ';
  s = s.replace(/\bkrat\b/g, ' x ').replace(/\d+\. ?(?:seri\w*|set)/g, ' ').replace(/(\d)([a-z])/g, '$1 $2').replace(/\bx(\d)/g, 'x $1').replace(/\s+/g, ' ');
  const o = {}, grab = (re, k) => { s = s.replace(re, (m, n) => { if (o[k] != null) return m; o[k] = +n; return ' '; }); };
  if (/\b(rozcvic\w*|zahriev\w*|zahriat\w*|warm ?up)\b/.test(s)) o.w1 = true;
  if (/\b(bez (vahy|zavazia)|vlastn\w+ vah\w*|no weight|bodyweight)\b/.test(s)) o.free = true;
  grab(/(\d+) (?:x )?(?:seri[aeiou]*\w*|sad[ay]?\b|sets?\b)/g, 'n');
  const KG = '(?:kg|kil\\w*)', extra = { w1: o.w1, e: o.e }, G = [], D1 = '(\\d+(?:\\.\\d+)?)'; const mk = (n, r, k) => ({ n, r, k, ...extra }); let m;
  if ((m = new RegExp(`(\\d+) x (\\d+) (?:x|po|s|so|at|@|na|with)? ?${D1} ?${KG}?`).exec(s)) && !new RegExp(`^ ?x`).test(s.slice(m.index + m[0].length))) return { g: [mk(+m[1], +m[2], +m[3])] };
  const pr = [...s.matchAll(new RegExp(`${D1} ?(${KG})? ?(?:x|po|na) ${D1} ?(${KG})?`, 'g'))];
  if (pr.length > 1) { for (const q of pr) { let [a, b] = [+q[1], +q[3]]; if (q[2] || (!q[4] && a > 30 && b <= 30)) [a, b] = [b, a]; G.push(mk(1, a, b)); } return { g: G }; }
  if (pr.length) { const q = pr[0], a = +q[1], b = +q[3]; s = s.replace(q[0], ' '); grab(new RegExp(`${D1} ?${KG}`, 'g'), 'k'); const z = (/\d+(?:\.\d+)?/.exec(s) || [])[0];
    if (q[2]) return { g: [mk(o.n || 1, b, a)] }; if (q[4]) return { g: [mk(o.n || 1, a, b)] }; if (o.k != null || (z && !o.n)) return { g: [mk(a, b, o.k ?? +z)] };
    if (o.free) return { g: [mk(o.n || a, o.n ? a : b, null)] }; if (o.n) return { g: [a > 30 && b <= 30 ? mk(o.n, b, a) : mk(o.n, a, b)] };
    const lw = x && lastKg(x); if (a <= 6 && b >= 5 && b <= 30 && !(lw && Math.abs(b - lw) <= lw * .3)) return { g: [mk(a, b, null)], miss: BODYW.has(x) && !lw ? '' : 'k' };
    return { g: [a > 30 && b <= 30 ? mk(1, b, a) : mk(1, a, b)] }; }
  grab(new RegExp(`${D1} ?${KG}`, 'g'), 'k'); grab(/(\d+) (?:opak\w*|reps?\b|repet\w*)/g, 'r'); if (o.r == null) grab(/(?:opak\w*|reps?) (\d+)/g, 'r');
  const l = (s.match(/\d+(?:\.\d+)?/g) || []).map(Number); if (o.n == null && l.length + (o.k != null) + (o.r != null) === 3) o.n = l[0] > 30 ? l.splice(1, 1)[0] : l.shift();
  if (o.r == null && o.k == null && l.length > 1) { [o.r, o.k] = l[0] > 30 && l[1] <= 30 ? [l[1], l[0]] : l; } else if (l.length) { if (o.k != null && o.r == null) o.r = l[0]; else if (o.r != null && o.k == null) o.k = l[0]; else if (o.r == null && o.k == null) { if (prev) return { g: [{ ...mk(1, l[0], prev.k), e: o.e ?? prev.e, w1: prev.w1 }] }; l[0] > 30 && !o.free && !BODYW.has(x) ? o.k = l[0] : o.r = l[0]; } }
  if (o.r == null && o.k == null) return { g: [], ...(o.n ? { n: o.n } : {}), ...extra, free: o.free };
  return { g: [mk(o.n || 1, o.r ?? null, o.k ?? null)], miss: o.r == null ? 'r' : o.k == null && !o.free && !(BODYW.has(x) && !lastKg(x)) ? 'k' : '' };
}
function lastKg(x) { const w = D.w[active()], q = w?.ex.filter(e => e.x === x).flatMap(e => e.s.filter(s => s.d && s.k)).at(-1); return q?.k ?? hist(x)[0]?.s.filter(s => s.k).at(-1)?.k ?? null; }
/* cuts a sentence into parts, one exercise or one set each; a decimal comma stays */
const parts = t => flat(t).replace(/,(\d+(?:[.,]\d+)?) ?x/g, ' ; $1 x').split(/[;\n]|,(?!\d)|\bpotom\b|\bthen\b|\.\s+(?=\D)|\.$/).flatMap(p => { const a = p.split(/ (?:a|and) /), o = [a.shift() ?? '']; for (const q of a) findEx(q) && /\d/.test(o.at(-1)) ? o.push(q) : o[o.length - 1] += ' a ' + q; return o; }).map(p => p.trim()).filter(Boolean);

let talk = ls.get('chat', []), want = null, ctx = null, undoTalk = null;
const T = (sk, en) => ls.get('lang', 'sk') === 'en' ? en : sk;
const reply = (t, o = {}) => { talk.push({ t, ...o }); return false; };
const setTxt = q => (q.n > 1 ? q.n + ' × ' : '') + (q.r ?? '?') + ' ' + T(q.r === 1 ? 'opakovanie' : q.r > 1 && q.r < 5 ? 'opakovania' : 'opakovaní', q.r === 1 ? 'rep' : 'reps') + (q.k ? ', ' + f(q.k, 2) + ' kg' : ', ' + T('bez váhy', 'no weight')) + (q.w1 ? ', ' + T('rozcvička', 'warm-up') : '') + (EFF[q.e] ? ', ' + EFF[q.e][0] : '');
const nowEx = () => { const w = D.w[active()]; if (!w) return ctx && Date.now() - ctx.at < 18e5 ? ctx.x : null; let b = ctx && { x: ctx.x, at: ctx.at }; for (const e of w.ex) for (const s of e.s) if (s.at > (b?.at || 0)) b = e.f ? null : { x: e.x, at: s.at }; return b?.x || w.ex.find(e => !e.f)?.x || null; };
const order = l => { const w = D.w[active()]; return l.map(x => ({ x, n: (w?.ex.some(e => e.x === x && !e.f) ? 1e15 : 0) + (hist(x)[0]?.t || 0) })).sort((a, b) => b.n - a.n); };
const MUSK = [[/hrudn|prsi|chest/, ['Chest']], [/chrb|\bback/, ['Back']], [/trap/, ['Traps']], [/ramen|ramien|shoulder/, ['Shoulders']], [/biceps/, ['Biceps']], [/triceps/, ['Triceps']], [/predlak|forearm/, ['Forearms']], [/bruch|\babs/, ['Abs']], [/noh|leg|kvadr|stvorhlav|quad|hamstr|zadne stehn|zadok|zadk|glute|lytk|calves|calf/, ['Legs']], [/ruk|arms/, ['Biceps', 'Triceps', 'Forearms']]];
const agoTxt = t => { const n = DAYS(t); return n === 0 ? T('dnes', 'today') : n === 1 ? T('včera', 'yesterday') : T('pred ' + n + ' dňami', n + ' days ago'); };
const help = () => reply(T('Napíš alebo nadiktuj napríklad:\nbench 8x80\ndrepy 3 série po 5 so 100 kg\n10 opakovaní 60 kg (k rovnakému cviku)\nvážim 82,4\nkoľko som dal naposledy na bench\nukonči tréning', 'Type or dictate, for example:\nbench 8x80\nsquat 3 sets of 5 at 100 kg\n10 reps 60 kg (same exercise)\nI weigh 82.4\nlast bench press\nfinish workout'));
const offer = ops => { want = null; talk.push({ ops, st: 'open' }); };
const askEx = (l, q) => { want = { ...q, miss: 'x' }; reply(T('Ktorý cvik myslíš?', 'Which exercise do you mean?'), { ch: l.slice(0, 5).map(x => [EX({ x }).n, 'x:' + x]) }); };
const bad = q => q.r != null && (q.r < 1 || q.r > 200 || q.r % 1) || q.k > 999 || q.n > 20 || q.n < 1;
function settleSets(list) { // list of {x, g, miss}: asks for what is missing, otherwise shows the card
  if (list.some(o => o.g.some(bad))) return reply(T('Tie čísla nesedia. Skús napríklad „bench 8x80“, najprv opakovania, potom kilá.', 'Those numbers look off. Try "bench 8x80", reps first, then kilos.'));
  const i = list.findIndex(o => o.miss); if (i >= 0) { const o = list[i], n = EX({ x: o.x }).n, lw = lastKg(o.x); want = { miss: o.miss, list, i }; return reply(o.miss === 'k' ? T(`${n}, ${o.g[0].n > 1 ? o.g[0].n + ' série po ' : ''}${o.g[0].r} opakovaní: s akou váhou?`.replace(/(\d+) série/, (m, c) => +c > 4 ? c + ' sérií' : m), `${n}, ${o.g[0].n > 1 ? o.g[0].n + ' sets of ' : ''}${pl(o.g[0].r, 'rep')}: what weight?`) : T(`${n}, ${f(o.g[0].k, 2)} kg: koľko opakovaní?`, `${n}, ${f(o.g[0].k, 2)} kg: how many reps?`), o.miss === 'k' ? { ch: [...(lw ? [[f(lw, 2) + ' kg', lw + ' kg']] : []), [T('Bez váhy', 'No weight'), T('bez váhy', 'no weight')]] } : {}); }
  ctx = { x: list.at(-1).x, at: Date.now() }; offer(list.map(o => ({ k: 'sets', x: o.x, g: o.g })));
}
function hear(raw) {
  const t = flat(raw).trim(), has = re => re.test(t), id = active(), w = D.w[id], open = talk.findLast(m => m.st === 'open');
  if (/\b(the|weigh|reps?|sets?|last|finish|start|workout|undo|delete|how|what|yes|weight|squats?)\b/.test(t) && !/\b(opak|seri|vaz|kolk|zac|ukonc|ano|nie)/.test(t)) ls.set('lang', 'en'); else if (/[áäčďéíĺľňóôŕšťúýž]/i.test(raw) || /\b(opak\w*|seri\w*|vazim|kolko|zac\w*|ukonc\w*|ano|nie|drep\w*|tlak\w*|kil[oa]\w*)\b/.test(t)) ls.set('lang', 'sk');
  if (has(/^(ano|hej|jasne|uloz|uloz to|ok|okej|dobre|potvrd\w*|yes|yep|save|save it)[.! ]*$/)) return open ? commit(open) : reply(T('Nie je čo uložiť.', 'There is nothing to save.'));
  if (has(/^(nie|zrus|zrus to|nechcem|no|cancel)[.! ]*$/)) { want = null; if (open) { open.st = 'no'; return reply(T('Dobre, neuložené.', 'Okay, not saved.')); } return reply(T('Dobre.', 'Okay.')); }
  if (has(/^(vrat\w*|spat|undo)\b/)) return undoTalk ? undoLast() : reply(T('Nemám čo vrátiť.', 'There is nothing to undo.'));
  if (has(/^(ahoj|cau|cauko|nazdar|dobry den|hi|hello|hey|help|pomoc|pomoz|co vies|\?)(?![a-z])/) && !has(/\d/)) return help();
  if (has(/^(dakujem|dakuj|vdaka|diky|thanks|thank you)/)) return reply(T('Rado sa stalo.', 'You are welcome.'));
  const nt = /^\s*(?:napíš |zapíš |pridaj |add )?(?:poznámk[auy]|poznamk[auy]|note)\s*:?\s*(.+)$/i.exec(raw);
  if (nt) { const x = nowEx(); return w && w.ex.some(e => e.x === x) ? offer([{ k: 'note', x, t: nt[1].slice(0, 500) }]) : reply(T('Poznámku pridám, keď beží tréning a je v ňom cvik.', 'I can add a note once a workout with an exercise is running.')); }
  if (has(/^(zmaz|vymaz|odstran|delete|remove)/)) { const l = w && w.ex.flatMap(e => e.s.filter(s => s.d).map(s => ({ x: e.x, s }))).sort((a, b) => (a.s.at || 0) - (b.s.at || 0)).at(-1); return l && has(/seri|set|posled|last/) ? offer([{ k: 'del', x: l.x, at: l.s.at, g: [{ n: 1, ...l.s }] }]) : reply(T('Viem zmazať poslednú sériu bežiaceho tréningu. Iné mazanie urob priamo v tréningu.', 'I can delete the last set of the running workout. Delete anything else in the workout itself.')); }
  if (has(/\b(ukonc\w*|skonc\w*|koncim|koniec|finish|end)\b|hotov\w* (cvik|trening)|(cvik|trening) (je )?hotov|exercise done|workout done/)) { if (!w) return reply(T('Žiadny tréning nebeží.', 'No workout is running.')); if (has(/\bcvik|exercise/)) { const x = nowEx(), e = w.ex.find(q => q.x === x && !q.f); return e?.s.some(s => s.d) ? offer([{ k: 'exd', x }]) : reply(T('Cvik ešte nemá žiadnu sériu.', 'This exercise has no sets yet.')); } return w.ex.some(e => e.s.some(s => s.d)) ? offer([{ k: 'fin' }]) : reply(T('Tréning ešte nemá žiadnu sériu.', 'The workout has no sets yet.')); }
  if (has(/^(pauza|oddych|rest)\b/)) { const n = +(/\d+/.exec(digits(t)) || [cfg().rest])[0] * (has(/min/) ? 60 : 1); if (n < 5 || n > 1800) return reply(T('Pauza môže byť od 5 sekúnd do 30 minút.', 'Rest can be 5 seconds to 30 minutes.')); startRest(); rsl = n * 1000; rest = Date.now() + rsl; restDraw(); return reply(T(`Pauza ${mmss(n)} beží.`, `Rest ${mmss(n)} is running.`)); }
  /* questions */
  const fx = findEx(t), q = has(/\?|^(kolko|kedy|aky|aka|ake|co |how|when|what|show|ukaz)|naposled|minule|posledn|\blast\b|rekord|record|najviac|maxim/);
  if (q) {
    if (has(/vaz(im|il)|moja vaha|weigh/)) { const k = Object.keys(D.b).filter(i => D.b[i].kg).sort().at(-1); return reply(k ? T(`Naposledy ${f(D.b[k].kg)} kg (${agoTxt(noon(k))}).`, `Last ${f(D.b[k].kg)} kg (${agoTxt(noon(k))}).`) : T('Váhu ešte nemáš zapísanú.', 'No body weight logged yet.')); }
    if (has(/tyzd|week|mesiac|month/)) { const mo = has(/mesiac|month/), from = mo ? +new Date(new Date().getFullYear(), new Date().getMonth(), 1) : monday(0), l = past().map(p => p[1]).filter(v => v.start >= from), s = l.reduce((a, v) => a + nSets(v), 0), [k, u] = kilos(l.reduce((a, v) => a + lifted(v), 0)); return reply(T(`${mo ? 'Tento mesiac' : 'Tento týždeň'}: tréningy ${l.length}, série ${s}, spolu ${k} ${u}.`, `${mo ? 'This month' : 'This week'}: ${pl(l.length, 'workout')}, ${pl(s, 'set')}, ${k} ${u} in total.`)); }
    if (fx && !(has(/kedy|when/) && MUSK.some(([r]) => r.test(t)))) { const x = order(fx.l)[0].x, h = hist(x), n = EX({ x }).n; ctx = { x, at: Date.now() }; if (!h.length) return reply(T(`${n}: zatiaľ nič zapísané.`, `${n}: nothing logged yet.`)); if (has(/rekord|record|najviac|maxim|najlep|best/)) { const b = h.flatMap(p => p.s.map(s => ({ s, t: p.t }))).reduce((a, c) => (c.s.k || 0) > (a.s.k || 0) || ((c.s.k || 0) === (a.s.k || 0) && c.s.r > a.s.r) ? c : a); return reply(T(`${n}, najviac: ${st(b.s)} (${agoTxt(b.t)}).`, `${n}, best: ${st(b.s)} (${agoTxt(b.t)}).`)); } return reply(`${n}, ${agoTxt(h[0].t)}:\n${h[0].s.map(st).join('\n')}`); }
    const ms = MUSK.find(([r]) => r.test(t))?.[1]; if (ms) { const l = past().find(([, v]) => v.ex.some(e => work(e).length && ms.includes(EX(e).m))); return reply(l ? T(`Naposledy ${agoTxt(l[1].start)}.`, `Last trained ${agoTxt(l[1].start)}.`) : T('Túto partiu ešte nemáš zapísanú.', 'Not trained yet.')); }
    if (has(/trening|workout|cvicil/)) { const l = past()[0]; return reply(l ? T(`Posledný tréning ${agoTxt(l[1].start)}: ${name(l[1])}, série ${nSets(l[1])}.`, `Last workout ${agoTxt(l[1].start)}: ${name(l[1])}, ${pl(nSets(l[1]), 'set')}.`) : T('Ešte nemáš žiadny tréning.', 'No workouts yet.')); }
  }
  /* body weight */
  if (has(/\b(vazim|vazil|vazila|telesna vaha|moja vaha|body ?weight|i weigh)\b|^vaha\b/) && !(has(/body ?weight/) && fx)) { const k = +(/\d+(?:\.\d+)?/.exec(digits(t.replace(/(\d),(\d)/, '$1.$2').replace(/^vaha/, ''))) || [])[0], d = has(/predvcer/) ? 2 : has(/vcera|yesterday/) ? 1 : 0; return k >= 30 && k <= 300 ? offer([{ k: 'bw', d: iso(ago(d)), kg: Math.round(k * 10) / 10 }]) : reply(T('Koľko kíl? Napríklad „vážim 82,4“.', 'How many kilos? For example "I weigh 82.4".')); }
  /* start */
  if (has(/^(zac\w*|spust\w*|start|novy trening|new workout|begin|ideme)/) && !has(/\d/)) { if (w) return reply(T('Tréning už beží.', 'A workout is already running.')); const said = words(t), tp = tpls().find(q => words(q.n).filter(a => a !== 'day').every(a => said.some(s => alike(a, s)))); return offer([{ k: 'start', ...(tp ? { tpl: tp.id } : fx ? { x: order(fx.l)[0].x } : {}) }]); }
  if (has(/\b(vcera|predvcerom|yesterday)\b/)) return reply(T('Do starších dní série nezapisujem. Otvor tréning v History a uprav ho.', 'I only log into the current workout. Open an older one in History and edit it.'));
  /* the answer to my own question */
  if (want && want.miss !== 'x' && !fx) { const o = want.list[want.i], n = +(/\d+(?:\.\d+)?/.exec(digits(t.replace(/(\d),(\d)/g, '$1.$2'))) || [])[0], no = has(/\b(bez|nic|ziadn\w*|none|no weight|vlastn\w*)\b/); if (want.miss === 'k' && (no || n >= 0) || want.miss === 'r' && n > 0) { o.g.forEach(g => { g[want.miss] = no ? null : n; }); o.miss = ''; return settleSets(want.list); } }
  if (want?.miss === 'x' && fx && !has(/\d/)) { const c = order(fx.l), q = want; if (c.length > 1 && !c[0].n) return askEx(fx.l, q); return withEx(c[0].x, q.src); }
  /* repeat the last set */
  if (has(/\b(to iste|rovnak\w*|este raz|same|again)\b/) && !has(/\d/)) { const x = fx ? order(fx.l)[0].x : nowEx(), s = w?.ex.filter(e => e.x === x).flatMap(e => e.s.filter(z => z.d)).at(-1); return s ? settleSets([{ x, g: [{ n: 1, r: s.r, k: s.k, w1: s.w1, e: s.e }] }]) : reply(T('Nemám čo zopakovať, v tomto tréningu ešte nie je séria.', 'There is no set to repeat in this workout yet.')); }
  /* correcting the open card: "nie, 85 kg" */
  if (open?.ops[0].k === 'sets' && open.ops.length === 1 && !fx && has(/\d/)) { const o = readSets(t.replace(/^nie[, ]*/, ''), open.ops[0].x), g = o.g[0], fix = /^nie\b|^no\b|^oprav/.test(t); if (g && o.g.length === 1 && (fix || g.r == null || (g.k == null && o.miss))) { open.st = 'no'; const g2 = open.ops[0].g.map(p => ({ ...p, r: g.r ?? p.r, k: g.k ?? p.k })); return settleSets([{ x: open.ops[0].x, g: g2 }]); } }
  return withEx(null, t);
}
function withEx(first, t) { // every part of the sentence to its exercise
  let x = first, prev = null; const out = [];
  for (const p of parts(t)) {
    const fd = findEx(p); let body = flat(p); if (fd) { body = fd.rest; if (!(first && fd.l.includes(first))) { const c = order(fd.l); if (c.length > 1 && !c[0].n) return askEx(fd.l, { src: t }); x = c[0].x; prev = null; } }
    const cx = x || nowEx(), r = readSets(body, cx, prev); if (!r.g.length) { if (fd) out.push({ x, g: [], n: r.n }); continue; }
    if (!cx) { want = { miss: 'x', src: t }; return reply(T('Ku ktorému cviku to mám zapísať?', 'Which exercise is it for?')); }
    x = cx; prev = r.g.at(-1); const l = out.at(-1); if (l && l.x === x && !l.miss) { l.g.push(...r.g); l.miss = r.miss; if (r.miss) { const lg = l.g.at(-1); if (r.miss === 'k' && l.g.length > 1) { lg.k = l.g.at(-2).k; l.miss = ''; } } } else out.push({ x, g: r.g, miss: r.miss });
  }
  const full = out.filter(o => o.g.length); if (full.length) return settleSets(full);
  if (out.length) { const o = out[0], h = hist(o.x)[0]; ctx = { x: o.x, at: Date.now() }; return reply(`${EX({ x: o.x }).n}. ${h ? T('Naposledy ', 'Last time ') + h.s.slice(0, 5).map(st).join(', ') + '. ' : ''}${T('Povedz mi opakovania a váhu, napríklad 8x80.', 'Tell me reps and weight, for example 8x80.')}`); }
  reply(T('Tomuto nerozumiem.', 'I did not get that.')); return help();
}
function commit(m) {
  if (!m.ops.every(o => can({ bw: 'b' }[o.k] || 'w')) || !can('x')) return; let id = active(); const was = id ? structuredClone(D.w[id]) : null, b0 = {}, msgs = []; let nav = null, single = 0;
  for (const o of m.ops) {
    if (o.k === 'bw') { b0[o.d] = D.b[o.d] ? structuredClone(D.b[o.d]) : null; put('b', o.d, { ...(D.b[o.d] || {}), kg: o.kg }); continue; }
    if (o.k === 'start') { if (id) continue; const t = o.tpl && tpls().find(q => q.id === o.tpl); id = uid('w'); put('w', id, { start: Date.now(), on: true, ...(t?.ty === 'mus' ? { slots: [...t.mus] } : {}), ex: t ? (t.ty === 'mus' ? [] : tplEx(t)) : o.x ? [fill(o.x)] : [], ...(t ? { n: t.n } : {}) }); nav = 'log'; continue; }
    if (o.k !== 'sets' && !id) { m.st = 'no'; reply(T('Ten tréning už nebeží.', 'That workout is not running anymore.')); return; }
    if (!id) { id = uid('w'); D.w[id] = { start: Date.now(), on: true, ex: [] }; }
    const w = D.w[id]; let i = w.ex.findLastIndex(e => e.x === o.x), e = w.ex[i];
    if (o.k === 'sets') {
      if (!e) { i = w.ex.push(e = fill(o.x)) - 1; fillSlot(w, o.x); if (o.g.every(g => !g.w1)) e.s = e.s.filter(s => !s.w1); }
      for (const g of o.g) for (let n = 0; n < g.n; n++) {
        const pool = hist(o.x, Infinity, id).flatMap(h => h.s).concat(work(e)).map(rm), top = Math.max(0, ...pool); let y = e.s.findIndex(s => !s.d && !!s.w1 === !!g.w1); if (y < 0) { y = g.w1 ? e.s.filter(s => s.w1).length : e.s.length; e.s.splice(y, 0, {}); }
        const s = e.s[y] = { k: g.k ?? null, r: g.r, d: true, at: Date.now() + n, ...(g.w1 ? { w1: true } : {}), ...(EFF[g.e] ? { e: g.e } : {}) }; single++;
        const gl = goals().ex[o.x]; if (!g.w1 && top && rm(s) > top + .01) msgs[0] = T('Nový rekord: ', 'New record: ') + st(s); if (!g.w1 && gl && hits(s, gl) && !hist(o.x).some(q => q.s.some(z => hits(z, gl)))) msgs[1] = T('Cieľ splnený: ', 'Goal reached: ') + goalText(gl) + '!';
      }
      openNext(w, e); delete e.off; if (!e.f) i = toFront(w, e); S.forEach(v => { if (v.v === 'log' && !v.id) { v.op = i; } });
    } else if (o.k === 'note') e.note = o.t; else if (o.k === 'del') { const y = e?.s.findIndex(s => s.d && s.at === o.at) ?? -1; if (y >= 0) e.s.splice(y, 1); }
    else if (o.k === 'exd') { e.s = e.s.filter(s => s.d); e.f = true; w.ex.splice(i, 1); w.ex.splice(w.ex.filter(q => q.f).length, 0, e); S.forEach(v => delete v.op); }
    else if (o.k === 'fin') { w.ex = w.ex.map(({ f, off, rt, pn, rp, ...q }) => ({ ...q, s: q.s.filter(s => s.d) })).filter(q => q.s.length); const l = Math.max(...w.ex.flatMap(q => q.s.map(s => s.at || 0))); w.on = false; w.end = l && Date.now() - l > 72e5 ? l : Date.now(); delete w.plan; delete w.slots; rest = 0; nav = 'det'; }
    put('w', id, w);
  }
  if (single && (cfg().auto || rest)) startRest(m.ops.findLast(o => o.k === 'sets')?.x);
  m.st = 'done'; talk.forEach(q => delete q.last); m.last = true; undoTalk = { m, id, was, b0 }; if (msgs.length) reply(msgs.filter(Boolean).join('\n'));
  if (nav) { const at = id; S = nav === 'log' ? [{ v: 'home' }, { v: 'log' }] : [{ v: 'home' }, { v: 'det', id: at, fresh: true }]; ls.set('chat', talk.slice(-60)); document.activeElement?.blur(); render(); scrollTo(0, 0); toast(nav === 'log' ? 'Workout started.' : 'Workout saved.'); return true; }
}
function undoLast() { const u = undoTalk; undoTalk = null; if (!u) return; if (u.id) put('w', u.id, u.was); for (const d in u.b0) put('b', d, u.b0[d]); u.m.st = 'undone'; delete u.m.last; S.forEach(v => delete v.op); if (rest && !u.was) rest = 0; reply(T('Vrátené späť.', 'Undone.')); }
const opHTML = o => { const n = o.x && EX({ x: o.x }), h = n ? `<div class="xh">${dot(n.m)}<b>${esc(n.n)}</b></div>` : ''; return o.k === 'sets' ? h + o.g.map(g => `<p>${esc(setTxt(g))}</p>`).join('') : o.k === 'bw' ? `<b>${T('Telesná váha', 'Body weight')}</b><p>${f(o.kg)} kg, ${agoTxt(noon(o.d))}</p>` : o.k === 'note' ? h + `<p>${T('Poznámka', 'Note')}: ${esc(o.t)}</p>` : o.k === 'del' ? h + `<p>${T('Zmazať sériu', 'Delete the set')}: ${esc(setTxt(o.g[0]))}</p>` : o.k === 'exd' ? h + `<p>${T('Cvik hotový', 'Exercise done')}</p>` : o.k === 'fin' ? `<b>${T('Ukončiť a uložiť tréning', 'Finish and save the workout')}</b>` : `<b>${T('Začať tréning', 'Start a workout')}</b>${o.tpl ? `<p>${esc(tpls().find(q => q.id === o.tpl)?.n)}</p>` : h}`; };
const ST = { done: () => T('Zapísané', 'Saved'), no: () => T('Neuložené', 'Not saved'), undone: () => T('Vrátené späť', 'Undone') };
const msgsHTML = () => talk.map((m, i) => m.me ? `<div class="me">${esc(m.t)}</div>` : m.ops ? `<div class="bot op">${m.ops.map(opHTML).join('')}${m.st === 'open' && m.ops.some(o => o.k === 'sets') && !active() ? `<p class="dim">${T('Začne sa nový tréning.', 'This starts a new workout.')}</p>` : ''}${m.st === 'open' ? `<div class="yn"><button class="pri" data-a="cyes" data-v="${i}">Save</button><button class="sec" data-a="cno" data-v="${i}">Cancel</button></div>` : `<div class="yn dim"><span class="g">${m.st === 'done' ? '✓ ' : ''}${m.st === 'done' && m.ops[0].k === 'del' ? T('Zmazané', 'Deleted') : ST[m.st]?.() || ''}</span>${m.last && undoTalk ? '<button class="un" data-a="cundo">Undo</button>' : ''}</div>`}</div>` : `<div class="bot">${esc(m.t).replace(/\n/g, '<br>')}</div>${m.ch && i === talk.length - 1 ? `<div class="chs">${m.ch.map(([l, v]) => `<button data-a="cpick" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>` : ''}`).join('');
V.chat = () => hb('Assistant', `<button class="ic" id="cclr"${talk.length ? '' : ' hidden'} data-a="cclr" aria-label="Clear the conversation">${svg('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>')}</button>`) + `<div id="msgs" class="msgs" role="log">${talk.length ? msgsHTML() : `<div class="bot">Povedz mi, čo mám zapísať, po slovensky alebo po anglicky. Nič neuložím, kým to nepotvrdíš.</div><div class="chs">${['bench 8x80', 'drepy 3x5 100 kg', 'vážim 82,4', 'koľko som cvičil tento týždeň'].map(q => `<button data-a="cex" data-v="${q}">${q}</button>`).join('')}</div><p class="dim">Hovoriť môžeš cez mikrofón na klávesnici iPhonu.</p>`}</div><div class="say" id="say"><input id="cin" maxlength="300" autocomplete="off" enterkeyhint="send" placeholder="Napr. bench 8x80" aria-label="Message"><button class="go" data-a="csend" aria-label="Send">${svg('<path d="M12 20V5M5 12l7-7 7 7"/>')}</button></div>`;
const chatEnd = () => scrollTo(0, 1e6), chatDraw = () => { talk = talk.slice(-60); ls.set('chat', talk.map(({ last, ...m }) => m)); if (cur().v !== 'chat') return; $('msgs').innerHTML = msgsHTML(); $('cclr').hidden = !talk.length; chatEnd(); };
const heard = t => { t = t.trim(); if (!t) return; talk.push({ me: 1, t }); let gone = false; try { gone = hear(t) === true; } catch (e) { console.error(e); reply(T('Tomuto nerozumiem. Skús to povedať inak.', 'I did not get that. Try saying it another way.')); } if (!gone) chatDraw(); };
Object.assign(A, {
  chat() { go('chat'); setTimeout(chatEnd, 30); }, csend() { const i = $('cin'), t = i.value; i.value = ''; heard(t); i.focus(); }, cex(v) { heard(v); },
  cyes(v) { const m = talk[v]; if (m?.st === 'open' && !commit(m)) chatDraw(); }, cno(v) { if (talk[v]?.st === 'open') talk[v].st = 'no'; chatDraw(); }, cundo() { undoLast(); chatDraw(); },
  cpick(v) { if (!v.startsWith('x:')) return heard(v); const x = v.slice(2), q = want; talk.push({ me: 1, t: EX({ x }).n }); want = null; withEx(x, q?.src || EX({ x }).n); chatDraw(); },
  cclr() { talk = []; want = null; undoTalk = null; ls.set('chat', []); render(); }
});
document.addEventListener('keydown', e => { if (e.target.id === 'cin' && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); A.csend(); } });
/* keep the message box right above the iPhone keyboard */
const lift = () => { const v = visualViewport, h = v ? Math.max(0, innerHeight - v.height - v.offsetTop) : 0; document.documentElement.style.setProperty('--kb', h > 60 ? h / Z + 'px' : '0px'); if (h > 60 && document.activeElement?.id === 'cin') chatEnd(); };
if (window.visualViewport) { visualViewport.addEventListener('resize', lift); visualViewport.addEventListener('scroll', lift); }

/* two fingers make everything bigger or smaller, the spot between them stays in place */
let pin = null; const gap = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
const sizeTo = (z, y) => { const o = Z; setZoom(z); if (o === Z) return; if (!$('dlg').open && !$('drw').open) scrollTo(0, (scrollY + y) * Z / o - y); clearTimeout(tt); undo = null; $('toast').innerHTML = `<span>Screen size ${Math.round(Z * 100)}%</span>`; $('toast').hidden = false; tt = setTimeout(() => { $('toast').hidden = true; }, 1200); };
const pinEnd = () => { if (!pin) return; pin = null; ls.set('zoom', Z); if (cur().v === 'set') soft(); draw(); };
document.addEventListener('touchstart', e => { if (e.touches.length === 2) { if (drag) drop(true); settle(); pin = { g: gap(e), z: Z }; } }, { passive: true });
document.addEventListener('touchmove', e => { if (!pin || e.touches.length !== 2) return; if (e.cancelable) e.preventDefault(); sizeTo(pin.z * gap(e) / pin.g, (e.touches[0].clientY + e.touches[1].clientY) / 2); }, { passive: false });
for (const n of ['touchend', 'touchcancel']) document.addEventListener(n, e => { if (e.touches.length < 2) pinEnd(); });
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault());
let wh = 0; document.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); pin ??= { z: Z, w: 0 }; pin.w += e.deltaY; sizeTo(pin.z * Math.exp(-pin.w / 300), e.clientY); clearTimeout(wh); wh = setTimeout(pinEnd, 250); }, { passive: false });

/* ===== backup and restore, phone version ===== */
const backupInfo = () => { const t = ls.get('backup', 0); return t ? 'Last: ' + when(t) : 'Not saved yet'; };
const dataRows = () => `<h2 style="padding:0 6px">Backup</h2><div class="list"><button class="row" data-a="bkup"><span class="g">Save a backup<span class="dim">Workouts, weight, photos and settings</span></span><span class="dim" style="margin:0">${backupInfo()}</span></button><label class="row" style="cursor:pointer"><span class="g">Restore from a backup<span class="dim">Adds the file to what is already here</span></span>${I.chev}<input type="file" id="rst" aria-label="Choose a backup file"></label></div><p class="dim" style="padding:0 6px">Your data is only in this phone. Keep a backup in Files or iCloud Drive.</p><h2 style="padding:0 6px">Updates</h2><div class="list"><button class="row" data-a="upd"><span class="g">${LOCAL.ready ? 'Install the new version' : 'Check for updates'}<span class="dim">Version 2026-12-28-bfcca7</span></span>${I.chev}</button></div>`;
/* the app restarts itself for a new version, never while something is being typed or edited */
if (navigator.standalone === true) document.documentElement.classList.add('ios');
const calmNow = () => ['home', 'his', 'sum', 'lib', 'set', 'det'].includes(cur().v) && !$('dlg').open && !$('drw').open && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) && !drag && !moving;
const restart = () => { ls.set('updated', 1); location.reload(); };
let woke = Date.now(); const maybe = () => { if (LOCAL.ready && calmNow()) restart(); };
document.addEventListener('newversion', () => { if (Date.now() - woke < 3e4) maybe(); if (cur().v === 'set') soft(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { woke = Date.now(); maybe(); } });
if (ls.get('updated', 0)) { ls.set('updated', 0); setTimeout(() => toast('Updated to the newest version.'), 700); }
const instCard = () => LOCAL.phone && !LOCAL.standalone ? `<section class="card inst"><h2>Put the app on your home screen</h2><p class="dim">In Safari tap Share (it can be under ⋯), then Add to Home Screen, and open it from the new icon.</p><p><b>Do this before you log anything.</b> The icon keeps its own data, so workouts logged here in Safari do not show there.</p></section>` : '';
const SAFE = /^[\w-]{1,60}$/, isN = (n, lo, hi) => typeof n === 'number' && n >= lo && n <= hi, okR = q => Array.isArray(q) && isN(q[0], 1, 29) && isN(q[1], q[0] + 1, 30);
/* A backup is a file from outside, so only known fields with sensible values get in */
function readBackup(o) {
  if (o?.app !== 'gym-log' || !o.data) throw 0; for (const c of 'wxts') for (const [i, d] of Object.entries(o.data[c] || {})) if (d && typeof d === 'object') legs(c, d, i);
  const txt = (s, n = 500) => String(s ?? '').slice(0, n), docs = [], pics = new Set, obj = q => q && typeof q === 'object' ? Object.entries(q).filter(([i, d]) => SAFE.test(i) && d && typeof d === 'object') : [];
  const newer = (c, i, d) => { const a = D[c][i]; if (!a || !(a.u >= d.u)) docs.push([c, i, d]); };
  for (const [i, d] of obj(o.data.w)) { if (!isN(d.start, 1, 1e14) || !Array.isArray(d.ex)) continue;
    const w = { start: d.start, end: isN(d.end, d.start, 1e14) ? d.end : d.start, on: false, u: +d.u || 1, ex: d.ex.filter(e => e && SAFE.test(e.x) && Array.isArray(e.s)).map(e => ({ x: e.x, n: txt(e.n, 80), m: C[e.m] ? e.m : 'Chest', s: e.s.filter(s => s && s.d && isN(s.r, 1, 9999)).map(s => ({ k: isN(s.k, 0, 9999) ? s.k : null, r: s.r, d: true, ...(s.w1 ? { w1: true } : {}), ...(s.n ? { n: txt(s.n, 120) } : {}), ...(EFF[s.e] ? { e: +s.e } : {}), ...(isN(s.at, 1, 1e14) ? { at: s.at } : {}) })), ...(e.note ? { note: txt(e.note) } : {}), ...(SAFE.test(e.ss || '') ? { ss: e.ss } : {}), ...(isN(e.oc, 1, 20) ? { oc: Math.round(e.oc) } : {}) })).filter(e => e.s.length) };
    if (d.n) w.n = txt(d.n, 60); if (Array.isArray(d.rts)) w.rts = d.rts.filter(i => SAFE.test(i)).slice(0, 10); if (w.ex.length) newer('w', i, w); }
  for (const [i, d] of obj(o.data.b)) if (/^\d{4}-\d\d-\d\d$/.test(i)) { const ph = (Array.isArray(d.ph) ? d.ph : []).filter(p => SAFE.test(p) && o.photos?.[p]); ph.forEach(p => pics.add(p)); if (isN(d.kg, 1, 999) || ph.length) newer('b', i, { kg: isN(d.kg, 1, 999) ? d.kg : null, u: +d.u || 1, ...(ph.length ? { ph } : {}) }); }
  for (const [i, d] of obj(o.data.x)) if (d.del) newer('x', i, { n: txt(d.n, 80), m: C[d.m] ? d.m : 'Chest', p: '', s: [], del: true, u: +d.u || 1 }); else if (d.n && C[d.m]) newer('x', i, { n: txt(d.n, 80), m: d.m, p: PARTS[d.m]?.includes(d.p) ? d.p : '', s: (Array.isArray(d.s) ? d.s : []).filter(m => C[m]), show: !!d.show, ...(d.memo ? { memo: txt(d.memo, 200) } : {}), ...(isN(d.rest, 15, 600) ? { rest: d.rest } : {}), ...(d.pre && isN(d.pre.w, 0, 5) && isN(d.pre.n, 0, 10) ? { pre: { w: d.pre.w, n: d.pre.n } } : {}), ...(okR(d.rng) ? { rng: [d.rng[0], d.rng[1]] } : {}), ...(STEPS.includes(d.step) ? { step: d.step } : {}), ...(d.rb && isN(d.rb.t, 1, 1e14) && isN(d.rb.k, 0, 9999) ? { rb: { t: d.rb.t, k: d.rb.k } } : {}), u: +d.u || 1 });
  for (const [i, d] of obj(o.data.t)) newer('t', i, d.del ? { n: txt(d.n, 60), ty: 'ex', ex: [], del: true, u: +d.u || 1 } : { n: txt(d.n, 60), ty: d.ty === 'mus' ? 'mus' : 'ex', u: +d.u || 1, ...(d.ty === 'mus' ? { mus: (d.mus || []).filter(v => typeof v === 'string' && C[sm(v)] && (!sp(v) || PARTS[sm(v)]?.includes(sp(v)))) } : (l => ({ ex: l.map(q => q[0]), ...(l.some(q => q[1]) ? { sx: l.map(q => q[1]) } : {}) }))((d.ex || []).map((x, i) => [x, (p => p && isN(p.w, 0, 5) && isN(p.n, 1, 10) ? { w: Math.round(p.w), n: Math.round(p.n) } : null)(d.sx?.[i])]).filter(q => SAFE.test(q[0])))) });
  const s = o.data.s?.main; if (s) { const g = s.goals || {}, q = { rest: isN(s.rest, 15, 600) ? s.rest : 120, auto: s.auto !== false, eff: s.eff !== false, col: COLS[s.col] ? s.col : 'red', glow: !!s.glow, line: s.line !== false, glass: !!s.glass, mode: ['light', 'dark', 'auto'].includes(s.mode) ? s.mode : 'dark', u: +s.u || 1 };
    if (okR(s.rng)) q.rng = [s.rng[0], s.rng[1]]; if (Array.isArray(s.eas)) q.eas = s.eas.filter(e => Array.isArray(e) && isN(e[0], 1, 1e14) && isN(e[1], e[0], 1e14)).slice(-12).map(e => [e[0], e[1]]); if (isN(s.dlno, 1, 1e14)) q.dlno = s.dlno;
    if (s.tn && /^\d{4}-\d\d-\d\d$/.test(s.tn.d) && Array.isArray(s.tn.m)) { const m = [...new Set(s.tn.m.filter(q => C[q]))]; if (m.length) q.tn = { d: s.tn.d, m }; } if (Array.isArray(s.sk)) q.sk = s.sk.filter(e => e && SAFE.test(e.x) && isN(e.s, 1, 20)).slice(0, 80).map(e => ({ x: e.x, s: Math.round(e.s) })); if (Array.isArray(s.gr)) q.gr = s.gr.filter(g => g && Array.isArray(g.m) && Array.isArray(g.x)).slice(0, 14).map(g => ({ m: [...new Set(g.m.filter(m => C[m]))], x: g.x.filter(e => e && SAFE.test(e.x) && isN(e.s, 1, 10)).slice(0, 40).map(e => ({ x: e.x, s: Math.round(e.s) })), ...(g.f && 'wdx'.includes(g.f.t) && isN(g.f.n, 1, 14) ? { f: { t: g.f.t, n: Math.round(g.f.n) } } : {}), ...(typeof g.a === 'boolean' ? { a: g.a } : {}), ...(g.bf ? { bf: true } : {}) })); if (s.pr && typeof s.pr === 'object') q.pr = Object.fromEntries(Object.entries(s.pr).filter(([k, v]) => C[k.split('/')[0]] && /^[A-Za-z]+(\/[wt])?$/.test(k) && SAFE.test(v)).slice(0, 12)); if (s.bk && typeof s.bk === 'object') q.bk = s.bk.off ? { off: true } : 'wt'.includes(s.bk.n || '-') && isN(s.bk.at, 1, 1e14) ? { n: s.bk.n, at: s.bk.at } : {}; if (s.gs && isN(s.gs.t, 1, 1e14) && isN(s.gs.i, 0, 13)) q.gs = { t: s.gs.t, i: Math.round(s.gs.i) };
    if (s.plan) q.plan = Object.fromEntries(Object.entries(s.plan).filter(([d, t]) => /^[1-7]$/.test(d) && SAFE.test(t)));
    if (s.goals) q.goals = { wk: isN(g.wk, 1, 14) ? g.wk : 4, mus: Object.fromEntries(obj(g.mus).filter(([m]) => C[m]).map(([m, v]) => [m, { n: +v.n || 0, s: +v.s || 0 }])), ex: Object.fromEntries(obj(g.ex).map(([x, v]) => [x, JSON.parse(JSON.stringify(v, (k, z) => k === '' || typeof z === 'number' ? z : null))])), bw: g.bw && isN(g.bw.k, 1, 999) ? JSON.parse(JSON.stringify(g.bw, (k, z) => k === '' || typeof z === 'number' ? z : null)) : null };
    if (SAFE.test(s.av || '') && o.photos?.[s.av]) { q.av = s.av; pics.add(s.av); } newer('s', 'main', q); }
  const photos = [...pics].filter(p => !LOCAL.pic(p)).map(p => { const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(o.photos[p]); if (!m) throw 0; const b = atob(m[2]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return [p, new Blob([a], { type: 'image/' + m[1] })]; });
  return { docs, photos };
}
Object.assign(A, {
  async upd() {
    if (LOCAL.ready) return restart(); if (!navigator.onLine) return toast('Connect to the internet to check.'); toast('Checking…');
    try { if (!await LOCAL.check()) return toast('You have the newest version.'); toast('Downloading the new version…'); const t = Date.now(), w = setInterval(() => { if (LOCAL.ready) { clearInterval(w); restart(); } else if (Date.now() - t > 6e4) { clearInterval(w); toast('The download is slow. Try again later.'); } }, 300); }
    catch { toast('The check did not work. Try again later.'); }
  },
  async bkup() {
    if (!can('w') || !can('b') || !can('x') || !can('t') || !can('s')) return;
    toast('Preparing your backup…'); const ids = [...new Set([cfg().av, ...Object.values(D.b).flatMap(b => b.ph || [])].filter(Boolean))];
    try {
      const data = structuredClone(D); for (const i in data.w) if (data.w[i].on) delete data.w[i];
      const text = JSON.stringify({ app: 'gym-log', v: 1, at: Date.now(), data, photos: await LOCAL.photos(ids) }), mb = text.length / 1e6; $('toast').hidden = true;
      ask('Backup is ready', `${pl(past().filter(([, w]) => !w.on).length, 'workout')}, ${pl(Object.values(D.b).filter(b => b.kg).length, 'weigh-in')}, ${pl(ids.length, 'photo')}. ${mb < .1 ? 'Under 0.1' : f(mb)} MB.${active() ? ' The running workout is not in it.' : ''}`, [['Save the file', async () => { try { await dl.save({ filename: `gym-log-backup-${iso()}.json`, data: text }); ls.set('backup', Date.now()); if (cur().v === 'set') render(); toast('Backup saved.'); } catch (e) { if (e?.code !== 'declined') toast('The file could not be saved here.'); } }, 'pri']]);
    } catch { toast('The backup could not be made. Try again.'); }
  }
});
document.addEventListener('change', async e => {
  const t = e.target; if (t.id !== 'rst' || !t.files[0]) return; const file = t.files[0]; t.value = ''; t.blur();
  if (!['w', 'b', 'x', 't', 's'].every(can)) return;
  let r; try { await LOCAL.pics; r = readBackup(JSON.parse(await file.text())); } catch { toast('This is not a Gym log backup.'); return; }
  const n = c => r.docs.filter(d => d[0] === c).length; if (!r.docs.length) { toast('Everything from this backup is already here.'); return; }
  ask('Restore this backup?', `It adds ${pl(n('w'), 'workout')}, ${pl(n('b'), 'body entry').replace('entrys', 'entries')} and ${pl(r.photos.length, 'photo')}${n('s') ? ', and brings your settings and goals' : ''}. Nothing you already have here is deleted.`, [['Restore', async () => {
    try { await LOCAL.restore(r.docs.map(([c, i, d]) => [NAMES[c] + '/' + i, d]), r.photos); for (const [c, i] of r.docs) delete pend[c + '/' + i]; ls.set('pending', pend); ls.set('nav', null); location.reload(); }
    catch (er) { toast(er?.code === 'quota_exceeded' ? 'There is not enough space in the phone.' : 'The backup could not be restored.'); }
  }, 'pri']]);
});

/* ===== start ===== */
function boot(d) {
  overlay(); const n = ls.get('nav', null); if (d?.S) { S = d.S.filter(s => s.v !== 'menu'); if (!S.length) S = [{ v: 'home' }]; F = d.F || {}; rest = d.rest || 0; } else if (n && Date.now() - n.at < 18e5 && n.S.at(-1)?.v === 'log' && !n.S.at(-1).id) { if (active()) S = [{ v: 'home' }, { v: 'log' }]; else F.back = 1; }
  render(); connect();
}
const hot = undefined; hot?.snapshot(() => ({ S, F, rest })); if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
