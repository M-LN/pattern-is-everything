/* ── Lab kit ──
   Everything the five labs (sandbox/ml, stats, dl, chaos, markets) share:
   canvas and colour helpers, the "Teach me" steps, tips and challenges, and
   the page itself — sidebar, phone bar, previous/next, formula terms. Each
   lab used to carry its own copy of all of it, inline and in engines.js.

   Loaded before the lab's own two files. activities.js then describes the
   activities (TOPICS, TOPIC_NAMES, BUILDERS, NARRATIONS and, where
   a lab has them, EXPLAINERS, HINTS and CHALLENGES); engines.js draws them (ENGINE,
   DRAWS). Those names are only read once the page has loaded. */

/* ── Colours and canvases ──
   Read when a chart is drawn, so it follows the theme; kept between draws
   because some charts ask thousands of times. */
const cssValues = new Map();
function css(name) {
  if (!cssValues.has(name)) cssValues.set(name, getComputedStyle(document.documentElement).getPropertyValue(name).trim());
  return cssValues.get(name);
}
['BLUE', 'GREEN', 'RED', 'ORANGE', 'PURPLE', 'TEAL'].forEach(n =>
  Object.defineProperty(window, n, { get: () => css('--c-' + n.toLowerCase()) }));
Object.defineProperty(window, 'COLORS', { get: () => [BLUE, GREEN, RED, ORANGE, PURPLE, TEAL] });
const MUTED = () => css('--muted');
const BORDER = () => css('--border');
const BG = () => css('--bg');
const SURFACE = () => css('--surface');
const TEXT = () => css('--text');
const MONO = () => css('--mono');
const SANS = () => css('--sans');
/* A #rrggbb colour at the given opacity. */
function tint(color, alpha) {
  const a = Math.round(Math.max(0, Math.min(1, alpha || 0)) * 255);
  return color + a.toString(16).padStart(2, '0');
}

/* The colour a share t of the way from one #rrggbb to another. */
function mix(from, to, t) {
  const at = (hex, i) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
  return '#' + [0, 1, 2].map(i =>
    Math.round(at(from, i) + (at(to, i) - at(from, i)) * t).toString(16).padStart(2, '0')).join('');
}

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function gauss() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const DPR = window.devicePixelRatio || 1;
/* Size a canvas to its box, at the screen's own resolution. The height in the
   markup is the height on the page. It is read once: setting c.height rewrites
   that same attribute, so reading it back on every draw doubled the chart's
   height each time on any screen sharper than 1x. */
function setupCanvas(id) {
  const c = document.getElementById(id);
  if (!c) return null;
  if (!c.logicalHeight) c.logicalHeight = parseInt(c.getAttribute('height'), 10) || 400;
  // As wide as its box: the canvas's own width would be the last one it was
  // given. data-width fixes the width, data-ratio ties the height to it.
  const box = getComputedStyle(c.parentElement);
  const w = Number(c.dataset.width) ||
    c.parentElement.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight) || 300;
  const h = c.dataset.ratio ? w * c.dataset.ratio : c.logicalHeight;
  c.width = Math.round(w * DPR);
  c.height = Math.round(h * DPR);
  c.style.width = w + 'px';
  c.style.height = h + 'px';
  const ctx = c.getContext('2d');
  ctx.scale(DPR, DPR);
  return { c, ctx, w, h };
}

/* Run a chart's own set-up (its first data) the first time it is drawn. Coming
   back to an activity, or changing the theme, then keeps what is on screen. */
const setUp = new Set();
let settingUp = false; // the page draws by itself: nobody did anything, so no tips
function once(key, fn) {
  if (setUp.has(key)) return;
  setUp.add(key);
  const before = settingUp;
  settingUp = true;
  try { fn(); } finally { settingUp = before; }
}

/* Something that moves by itself: step() until it says false, or until the
   reader goes to another activity. */
let running = null;
function run(id, step) {
  cancelAnimationFrame(running);
  const next = () => { if (currentTopic === id && step() !== false) running = requestAnimationFrame(next); };
  running = requestAnimationFrame(next);
}
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Colour a box by what colorAt says at each spot; u and v run 0–1 from its top
   left corner. Worked out in the screen's own pixels and with neighbours of one
   colour joined, so a see-through colour shows no seams. */
function paintField(ctx, x, y, w, h, colorAt, cell = 4) {
  const cols = Math.max(1, Math.round(w / cell)), rows = Math.max(1, Math.round(h / cell));
  const px = i => Math.round((x + i * w / cols) * DPR), py = i => Math.round((y + i * h / rows) * DPR);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let row = 0; row < rows; row++) {
    let from = 0, color = colorAt(0.5 / cols, (row + 0.5) / rows);
    for (let col = 1; col <= cols; col++) {
      const next = col < cols ? colorAt((col + 0.5) / cols, (row + 0.5) / rows) : null;
      if (next === color) continue;
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(px(from), py(row), px(col) - px(from), py(row + 1) - py(row));
      }
      from = col;
      color = next;
    }
  }
  ctx.restore();
}

/* ── Controls ──
   A slider shows its value beside it, with as many decimals as its step, and
   acts as it moves. onControl may be called at every draw: it binds once. */
function showSliderValue(el) {
  const out = el.parentElement.querySelector('.ctrl-val');
  if (out) out.textContent = Number(el.value).toFixed((el.step.split('.')[1] || '').length);
}
function onControl(id, act) {
  const el = document.getElementById(id);
  if (!el || el.bound) return;
  el.bound = true;
  el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    if (el.type === 'range') showSliderValue(el);
    act(el);
  });
}
/* Move a control without acting on it; "Teach me" does this. */
function setControl(id, value) {
  const el = document.getElementById(id);
  el.value = value;
  if (el.type === 'range') showSliderValue(el);
}
const control = id => { const el = document.getElementById(id); return el.type === 'range' ? Number(el.value) : el.value; };
/* A click or tap on a chart, as a place in the chart's own coordinates. Each
   drawing hands over a new act: it knows the size the chart has now. */
function onTap(id, act) {
  const c = document.getElementById(id);
  if (!c) return;
  if (!c.act) c.addEventListener('click', e => {
    const box = c.getBoundingClientRect();
    c.act(e.clientX - box.left, e.clientY - box.top, e);
  });
  c.act = act;
}
/* Draw again whenever one of these controls moves. */
const live = (draw, ...ids) => ids.forEach(id => onControl(id, draw));
/* A step of "Teach me": set these controls, then draw. */
const put = (values, draw) => () => { Object.entries(values).forEach(([id, v]) => setControl(id, v)); draw(); };
const setText = (id, text) => { document.getElementById(id).textContent = text; };

/* Numbers as text, with a real minus sign. */
const percent = (share, digits = 0) => (share * 100).toFixed(digits) + '%';
const number = (v, digits = 2) => v.toFixed(digits).replace('-', '−');

/* ── Axes ── round numbers between lo and hi, about n of them. */
function ticks(lo, hi, n = 5) {
  const rough = (hi - lo) / n, power = 10 ** Math.floor(Math.log10(rough));
  const step = power * [1, 2, 2.5, 5, 10].find(m => m * power >= rough * 0.999);
  const out = [];
  for (let i = Math.ceil(lo / step - 1e-9); i * step <= hi + step * 1e-9; i++) out.push(i * step);
  return Object.assign(out, { decimals: Math.max(0, -Math.floor(Math.log10(step) + 1e-9) + (step / power === 2.5 ? 1 : 0)) });
}
/* A chart in a box of the canvas; gives back where a value goes. */
function panel(ctx, { left, top, width, tall }, [x0, x1], [y0, y1], { title, xName, xTicks = true, yTicks = false } = {}) {
  const p = {
    ctx, left, top, width, tall, x0, x1, bottom: top + tall,
    X: v => left + (v - x0) / (x1 - x0) * width, Y: v => top + (y1 - v) / (y1 - y0) * tall,
  };
  if (title) write(ctx, title, left, top - 12, TEXT(), 'left', 600);
  ctx.lineWidth = 1;
  if (yTicks) {
    const at = ticks(y0, y1, Math.max(2, tall / 55));
    at.forEach(v => {
      strokeLine(ctx, [[left, p.Y(v)], [left + width, p.Y(v)]], BORDER(), 1);
      write(ctx, yTicks === true ? number(v, at.decimals) : yTicks(v), left - 8, p.Y(v) + 4, MUTED(), 'right');
    });
  }
  strokeLine(ctx, [[left, p.bottom], [left + width, p.bottom]], MUTED(), 1);
  if (xTicks) {
    const at = ticks(x0, x1, Math.max(2, width / (width < 200 ? 45 : 70)));
    at.forEach(v => write(ctx, number(v, at.decimals), p.X(v), p.bottom + 18, MUTED(), 'center'));
  }
  if (xName) write(ctx, xName, left + width / 2, p.bottom + (xTicks ? 36 : 18), MUTED(), 'center');
  return p;
}
function write(ctx, text, x, y, color, align = 'left', weight = 400) {
  ctx.fillStyle = color;
  ctx.font = `${weight} 12px ${SANS()}`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}
function strokeLine(ctx, points, color, width = 2, dash = []) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
  ctx.setLineDash([]);
}
const across = (p, f, from, to) => {
  const steps = Math.max(2, Math.ceil((p.X(to) - p.X(from)) / 1.5));
  return Array.from({ length: steps + 1 }, (_, i) => { const x = lerp(from, to, i / steps); return [p.X(x), p.Y(f(x))]; });
};
const curve = (p, f, color, { width = 2, dash, from = p.x0, to = p.x1 } = {}) => strokeLine(p.ctx, across(p, f, from, to), color, width, dash);
/* The area under f between two values. */
function area(p, f, color, from = p.x0, to = p.x1) {
  from = clamp(from, p.x0, p.x1); to = clamp(to, p.x0, p.x1);
  if (from >= to) return;
  p.ctx.fillStyle = color;
  p.ctx.beginPath();
  p.ctx.moveTo(p.X(from), p.Y(0));
  across(p, f, from, to).forEach(([x, y]) => p.ctx.lineTo(x, y));
  p.ctx.lineTo(p.X(to), p.Y(0));
  p.ctx.fill();
}
const upright = (p, x, color, dash = [4, 4], width = 1.5) => strokeLine(p.ctx, [[p.X(x), p.top], [p.X(x), p.bottom]], color, width, dash);
function dot(ctx, x, y, color, r = 4, hollow) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (hollow) { ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke(); }
  else { ctx.fillStyle = color; ctx.fill(); }
}
/* What each line in a chart is: a short stroke of its colour and its name. */
function drawLegend(ctx, x, y, items) {
  ctx.font = `12px ${SANS()}`;
  ctx.textAlign = 'left';
  items.forEach(([label, color]) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y - 5, 14, 3);
    ctx.fillStyle = MUTED();
    ctx.fillText(label, x + 19, y);
    x += 19 + ctx.measureText(label).width + 16;
  });
}

/* ── Formula terms ── a symbol that explains itself when chosen. */
function T(symbol, def) {
  const safe = def.replace(/"/g, '&quot;');
  return `<button type="button" class="fd-term" data-def="${safe}" data-sym="${symbol}">${symbol}</button>`;
}

/* ── Markup ── the parts most activities are made of, for a lab's BUILDERS. */
const MARKUP = (() => {
  const intro = text => `<p class="lab-intro">${text}</p>`;
  const chart = html => `<div class="sandbox-canvas-wrap">${html}</div>`;
  const slider = (id, name, min, max, step, value) => `
    <div class="ctrl-row">
      <label class="ctrl-label" for="${id}">${name}</label>
      <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}">
      <span class="ctrl-val">${value.toFixed((String(step).split('.')[1] || '').length)}</span>
    </div>`;
  const choice = (id, name, options, chosen) => `
    <div class="ctrl-row">
      <label class="ctrl-label" for="${id}">${name}</label>
      <select id="${id}" class="sb-select">${options.map(([value, text]) => `<option value="${value}"${value === chosen ? ' selected' : ''}>${text}</option>`).join('')}</select>
    </div>`;
  const button = (text, act, kind = '') => `<button type="button" class="sb-btn ${kind}" onclick="${act}">${text}</button>`;
  const teach = act => button('Teach me', act, 'quiet teach-btn');
  const controls = (rows, buttons) => `<div class="sandbox-controls">${rows}<div class="ctrl-buttons">${buttons}</div></div>`;
  const metrics = list => `<div class="sandbox-metrics">${list.map(([id, name]) =>
    `<div class="metric"><span class="metric-label">${name}</span><span class="metric-val" id="${id}">—</span></div>`).join('')}</div>`;
  const note = id => `<p class="lab-note" id="${id}" role="status"></p>`;
  const part = (title, text) => `<div class="lab-part"><h3>${title}</h3><p>${text}</p></div>`;
  const how = html => `<details class="sandbox-explainer"><summary>How it works</summary>${html}</details>`;
  const look = items => `<h3>What to look for</h3><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
  return { intro, chart, slider, choice, button, teach, controls, metrics, note, part, how, look };
})();

/* ── "Teach me" ── the steps in NARRATIONS, read beside the running chart. */
const narrationStep = {};
const steppedByHand = new Set();
/* The engines call this as the demonstration runs. Once the reader has stepped
   or closed it themselves, the timed steps no longer pull it along. */
function showNarration(id, step, byHand) {
  if (byHand) steppedByHand.add(id);
  else if (step === 0) steppedByHand.delete(id);
  else if (steppedByHand.has(id)) return;
  const bar = document.getElementById('narrator-' + id);
  const steps = NARRATIONS[id];
  if (!bar || !steps) return;
  narrationStep[id] = step;
  const opened = !bar.classList.contains('active');
  bar.classList.add('active');
  bar.querySelector('.narrator-step').textContent = `${step + 1} of ${steps.length}`;
  bar.querySelector('.narrator-text').textContent = steps[step] || '';
  bar.querySelector('.narrator-prev').disabled = step === 0;
  bar.querySelector('.narrator-next').textContent = step < steps.length - 1 ? 'Next' : 'Done';
  if (opened) bar.scrollIntoView({ block: 'nearest' });
}
/* Run a demonstration: for each step an act that changes the chart (or null),
   then the step's text. It goes on by itself until the reader takes over. */
const tours = {};
let tourTimer = null;
function tour(id, acts, gap = 3500) {
  tours[id] = acts;
  const run = step => {
    if (acts[step]) acts[step]();
    showNarration(id, step);
    if (step + 1 < acts.length) tourTimer = setTimeout(run, gap, step + 1);
  };
  clearTimeout(tourTimer);
  run(0);
}
function hideNarration(id) {
  clearTimeout(tourTimer);
  const bar = document.getElementById('narrator-' + id);
  if (bar) bar.classList.remove('active');
  steppedByHand.add(id);
}
function stepNarration(id, dir) {
  const to = (narrationStep[id] || 0) + dir;
  clearTimeout(tourTimer);
  if (to >= NARRATIONS[id].length) { hideNarration(id); return; }
  if (tours[id] && tours[id][to]) tours[id][to]();
  showNarration(id, to, true);
}
function buildNarratorBar(id) {
  return `<div class="narrator-bar" id="narrator-${id}" role="status">
      <p class="narrator-text"></p>
      <div class="narrator-tools">
        <span class="narrator-step"></span>
        <button type="button" class="sb-btn narrator-prev" onclick="stepNarration('${id}', -1)">Back</button>
        <button type="button" class="sb-btn narrator-next" onclick="stepNarration('${id}', 1)">Next</button>
        <button type="button" class="sb-btn quiet" onclick="hideNarration('${id}')">Close</button>
      </div>
    </div>`;
}

/* ── Tips and challenges ──
   A tip has a trigger, a challenge a checkFn: conditions on the numbers the
   engine reports, joined by && ("accuracy>=90&&depth==1"), or a bare name
   that must be true. */
const LAB = document.documentElement.dataset.lab;
const LAB_KEY = 'sb-' + (LAB === 'markets' ? 'mkt' : LAB);
function readStore(store, name) {
  try { return JSON.parse(store.getItem(`${LAB_KEY}-${name}`)) || {}; } catch (e) { return {}; }
}
function writeStore(store, name, value) {
  try { store.setItem(`${LAB_KEY}-${name}`, JSON.stringify(value)); } catch (e) { /* storage is off */ }
}
function meets(conditions, state) {
  return conditions.split('&&').every(part => {
    const m = part.trim().match(/^(\w+)\s*(>=|<=|==|>|<)\s*(.+)$/);
    if (!m) return !!state[part.trim()];
    const [, key, op, raw] = m, value = state[key], limit = parseFloat(raw);
    if (value === undefined || value === null) return false;
    return op === '>=' ? value >= limit : op === '<=' ? value <= limit : op === '>' ? value > limit :
      op === '<' ? value < limit : String(value) === raw.trim() || value === limit;
  });
}

/* One tip at a time, under the numbers, there until the next one replaces it. */
const shownHints = readStore(sessionStorage, 'hints');
function checkHints(id, state) {
  if (settingUp || typeof HINTS === 'undefined' || !HINTS[id]) return;
  const hint = HINTS[id].find(h => !shownHints[h.id] && meets(h.trigger, state));
  const panel = document.getElementById('hints-' + id);
  if (!hint || !panel) return;
  shownHints[hint.id] = true;
  writeStore(sessionStorage, 'hints', shownHints);
  panel.textContent = 'Tip: ' + hint.message;
}

/* Challenges count from the moment their list is opened. */
const doneChallenges = readStore(localStorage, 'challenges');
function toggleChallenges(id) {
  const panel = document.getElementById('challenge-' + id);
  panel.hidden = !panel.hidden;
  const button = document.querySelector(`#${id} .challenge-btn`);
  if (button) button.setAttribute('aria-expanded', String(!panel.hidden));
  if (panel.hidden) return;
  panel.dataset.opened = 'true';
  renderChallenges(id);
  panel.scrollIntoView({ block: 'nearest' });
}
function renderChallenges(id) {
  document.getElementById('challenge-' + id).innerHTML = CHALLENGES[id].map(ch =>
    `<li class="${doneChallenges[ch.id] ? 'done' : ''}"><strong>${ch.title}</strong>` +
    `${doneChallenges[ch.id] ? '<span class="challenge-done">Done</span>' : ''}<br>${ch.objective}</li>`).join('');
}
function checkChallenges(id, state) {
  const panel = document.getElementById('challenge-' + id);
  if (settingUp || !panel || !panel.dataset.opened) return;
  const met = CHALLENGES[id].filter(ch => !doneChallenges[ch.id] && meets(ch.checkFn, state));
  if (!met.length) return;
  met.forEach(ch => { doneChallenges[ch.id] = true; });
  writeStore(localStorage, 'challenges', doneChallenges);
  renderChallenges(id);
}

/* ── Theme ── set in each page's <head>, before anything is painted. */
function toggleTheme() {
  const d = document.documentElement;
  d.setAttribute('data-theme', d.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  try { localStorage.setItem('theme', d.getAttribute('data-theme')); } catch (e) { /* storage is off */ }
}
/* ── Search ── the site-wide palette (js/ui-enhance.js) covers the labs too. */
function toggleSearch() {
  if (typeof window.__openPalette === 'function') window.__openPalette();
}

/* ── The page ── */
let currentTopic = null;
// The hash names an activity: ui-enhance.js leaves scrolling to this file.
window.readerOwnsHash = true;

function draw() {
  settingUp = true;
  try { if (DRAWS[currentTopic]) DRAWS[currentTopic](); }
  catch (e) { console.warn('Could not draw', currentTopic, e); }
  finally { settingUp = false; }
}

/* Put an activity on screen. Links and the bar change the hash, which calls
   this; Back and Forward do the same. */
function openActivity(id) {
  if (id === currentTopic) return;
  clearTimeout(tourTimer);
  currentTopic = id;
  document.querySelectorAll('.topic').forEach(t => t.classList.toggle('active', t.id === id));
  document.querySelectorAll('#mainNav .ni').forEach(n => {
    const here = n.dataset.topic === id;
    n.classList.toggle('active', here);
    if (here) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current');
  });
  toggleActivityList(false);
  updateReaderBar();
  document.title = `${TOPIC_NAMES[id]} — ${document.documentElement.dataset.labName} — Pattern is Everything`;
  window.scrollTo({ top: 0, behavior: 'instant' });
  draw();
  window.dispatchEvent(new CustomEvent('pp:topic', { detail: { id, path: location.pathname } }));
}
function show(id) {
  if (location.hash === '#' + id) openActivity(id);
  else location.hash = id;
}
function fromHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (TOPICS.includes(id)) return id;
  return location.hash ? null : TOPICS[0];
}
const neighbour = dir => TOPICS[TOPICS.indexOf(currentTopic) + dir];

/* One activity: title, what the lab's builder returns (intro, chart, controls,
   numbers), its explainer, and the shared parts in their places — "Teach me"
   beside the controls that started it, tip and challenges under the numbers. */
function buildActivities() {
  const main = document.getElementById('mainContent');
  TOPICS.forEach(id => {
    const el = document.createElement('div');
    el.className = 'topic';
    el.id = id;
    el.innerHTML = `<h2>${TOPIC_NAMES[id]}</h2>` + BUILDERS[id]() + (typeof EXPLAINERS === 'undefined' ? '' : EXPLAINERS[id] || '');
    el.querySelector('.sandbox-controls').insertAdjacentHTML('beforebegin', buildNarratorBar(id));
    const shared = `<p class="lab-tip" id="hints-${id}" role="status"></p><ul class="challenge-list" id="challenge-${id}" hidden></ul>`;
    const explainer = el.querySelector('.sandbox-explainer');
    if (explainer) explainer.insertAdjacentHTML('beforebegin', shared);
    else el.insertAdjacentHTML('beforeend', shared);
    main.appendChild(el);
  });
}
function buildSidebar() {
  const nav = document.getElementById('mainNav');
  nav.innerHTML = `<a class="ni nav-title" href="/sandbox/">${document.documentElement.dataset.labName}</a>` +
    TOPICS.map(id => `<a class="ni" href="#${id}" data-topic="${id}">${TOPIC_NAMES[id]}</a>`).join('');
}

/* Previous and next under each activity, as under each topic elsewhere. */
function buildNextLinks() {
  const link = (id, cls, dir) => id
    ? `<a class="${cls}" href="#${id}"><div class="tnav-dir">${dir}</div><div class="tnav-name">${TOPIC_NAMES[id]}</div></a>`
    : '<div></div>';
  TOPICS.forEach((id, i) => document.getElementById(id).insertAdjacentHTML('beforeend',
    `<div class="topic-nav">${link(TOPICS[i - 1], 'tnav-btn', '← Previous')}${link(TOPICS[i + 1], 'tnav-btn next', 'Next →')}</div>`));
}

/* The phone bar: previous, title, all activities, next. Same markup and
   styles as in the topic readers (js/collection-reader.js, css/main.css). */
let readerBar = null;
function buildReaderBar() {
  readerBar = document.createElement('div');
  readerBar.className = 'reader-bar';
  readerBar.setAttribute('role', 'navigation');
  readerBar.setAttribute('aria-label', 'Activity navigation');
  readerBar.innerHTML =
    '<button type="button" class="rb-btn rb-prev" aria-label="Previous activity">←</button>' +
    '<button type="button" class="rb-mid" aria-label="Back to the top of this activity">' +
      '<span class="rb-pos"></span><span class="rb-title"></span></button>' +
    '<button type="button" class="rb-btn rb-list" aria-label="All activities" aria-expanded="false" aria-controls="mainNav">☰</button>' +
    '<button type="button" class="rb-btn rb-next" aria-label="Next activity">→</button>';
  readerBar.querySelector('.rb-prev').onclick = () => show(neighbour(-1));
  readerBar.querySelector('.rb-next').onclick = () => show(neighbour(1));
  readerBar.querySelector('.rb-mid').onclick = () => window.scrollTo({ top: 0 });
  readerBar.querySelector('.rb-list').onclick = () => toggleActivityList();
  document.body.appendChild(readerBar);
  document.body.classList.add('has-reader-bar');
}
function toggleActivityList(open) {
  const on = document.body.classList.toggle('nav-open', open);
  if (readerBar) readerBar.querySelector('.rb-list').setAttribute('aria-expanded', String(on));
}
function updateReaderBar() {
  readerBar.querySelector('.rb-pos').textContent = `${TOPICS.indexOf(currentTopic) + 1} / ${TOPICS.length}`;
  readerBar.querySelector('.rb-title').textContent = TOPIC_NAMES[currentTopic];
  readerBar.querySelector('.rb-prev').disabled = !neighbour(-1);
  readerBar.querySelector('.rb-next').disabled = !neighbour(1);
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { toggleActivityList(false); hideTerm(); return; }
  // Modified arrows belong to the browser (Alt+← is Back); a focused control
  // and the open search keep their own.
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const a = document.activeElement;
  if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
  const palette = document.getElementById('cmdkPalette');
  if (palette && !palette.hidden) return;
  const to = neighbour(e.key === 'ArrowLeft' ? -1 : 1);
  if (to) show(to);
});

/* ── Formula terms, explained ── */
let openTerm = null;
function hideTerm() {
  if (!openTerm) return;
  openTerm.classList.remove('fd-active');
  openTerm = null;
  document.getElementById('fd-tooltip').classList.remove('fd-visible');
}
function showTerm(term) {
  const tip = document.getElementById('fd-tooltip');
  hideTerm();
  openTerm = term;
  term.classList.add('fd-active');
  tip.querySelector('.fd-tooltip-symbol').textContent = term.dataset.sym;
  tip.querySelector('.fd-tooltip-def').textContent = term.dataset.def;
  tip.classList.add('fd-visible');
  const r = term.getBoundingClientRect();
  const below = r.bottom + 8 + tip.offsetHeight < innerHeight - 12;
  tip.style.left = clamp(r.left, 12, Math.max(12, innerWidth - tip.offsetWidth - 12)) + 'px';
  tip.style.top = Math.max(12, below ? r.bottom + 8 : r.top - tip.offsetHeight - 8) + 'px';
}
document.addEventListener('click', e => {
  if (document.body.classList.contains('nav-open') && !e.target.closest('#mainNav, .rb-list')) toggleActivityList(false);
  const term = e.target.closest('.fd-term');
  if (term) e.preventDefault(); // inside a <label>, a click would move its control
  if (term && term !== openTerm) showTerm(term);
  else if (!e.target.closest('#fd-tooltip')) hideTerm();
});

/* ── Start ── */
document.addEventListener('DOMContentLoaded', () => {
  const tip = document.createElement('div');
  tip.id = 'fd-tooltip';
  tip.className = 'fd-tooltip';
  tip.setAttribute('role', 'status');
  tip.innerHTML = '<div class="fd-tooltip-symbol"></div><div class="fd-tooltip-def"></div>';
  document.body.appendChild(tip);

  buildActivities();
  buildSidebar();
  buildNextLinks();
  buildReaderBar();
  openActivity(fromHash() || TOPICS[0]);

  window.addEventListener('hashchange', () => { const id = fromHash(); if (id) openActivity(id); });
  window.addEventListener('scroll', hideTerm, { passive: true });

  // A new theme means new colours.
  new MutationObserver(() => { cssValues.clear(); draw(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  // A new width means a new size. Watch the box each chart stands in: the window
  // can change without it, and it can change without the page's own column doing so.
  const widths = new WeakMap();
  const boxes = new ResizeObserver(entries => {
    const changed = entries.filter(({ target, contentRect: { width } }) => {
      const before = widths.get(target);
      widths.set(target, width);
      return before && width && width !== before; // 0 is an activity that is closed
    });
    if (changed.length) requestAnimationFrame(draw);
  });
  document.querySelectorAll('#mainContent canvas').forEach(c => boxes.observe(c.parentElement));
  // Labels are drawn in the page's own fonts, which may arrive after the page.
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(draw);
});
