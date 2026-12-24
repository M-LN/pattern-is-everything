/* ── Chaos lab ── what each activity computes and draws.
   ENGINE holds what the page calls, DRAWS draws an activity when it opens.
   Every activity opens with a result, and every control acts as it moves. */

const ENGINE = {};
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;

/* ═══ The logistic map ═══ */

const grow = (r, x) => r * x * (1 - x);
function steps(r, x, count) {
  const out = [x];
  for (let i = 0; i < count; i++) out.push(x = grow(r, x));
  return out;
}
/* Where it ends: the values it goes round, or none if it never repeats, and
   what a small difference is multiplied by at each step, on average. */
function longRun(r) {
  let x = 0.3, sum = 0;
  for (let i = 0; i < 20000; i++) x = grow(r, x);
  const tail = steps(r, x, 4000);
  for (let i = 0; i < 4000; i++) sum += Math.log(Math.max(Math.abs(r * (1 - 2 * tail[i])), 1e-300));
  const rate = Math.exp(sum / 4000);
  // It comes to rest very slowly just where one value becomes two (r = 3)
  const again = p => tail.slice(0, 400).every((v, i) => Math.abs(v - tail[i + p]) < (p === 1 ? 0.005 : 1e-4));
  for (let p = 1; p <= 64; p++) if ((rate < 1 || p === 1) && again(p)) return { rate, cycle: tail.slice(0, p) };
  return { rate, cycle: null };
}
function inWords({ cycle }) {
  if (!cycle) return 'it never repeats itself';
  if (cycle.length === 1) return cycle[0] < 0.005 ? 'it dies out' : `it comes to rest at ${number(cycle[0], 3)}`;
  return `it goes round ${cycle.length} values` + (cycle.length <= 8 ? `: ${cycle.map(v => number(v, 3)).join(', ')}` : '');
}
const stacked = id => document.getElementById(id).parentElement.clientWidth < 620;

function drawLM() {
  const c = document.getElementById('lmCanvas'), narrow = stacked('lmCanvas');
  c.logicalHeight = narrow ? 620 : 340;
  const { ctx, w } = setupCanvas('lmCanvas'), r = control('lmR'), path = steps(r, control('lmX0'), 60);
  const p = panel(ctx, { left: 42, top: 34, width: narrow ? w - 58 : w * 0.58 - 42, tall: narrow ? 200 : 250 }, [0, 60], [0, 1],
    { title: 'Size of the population', xName: 'Step', yTicks: true });
  const at = path.map((v, i) => [p.X(i), p.Y(v)]);
  strokeLine(ctx, at, tint(BLUE, 0.45), 1.2);
  at.forEach(([x, y], i) => dot(ctx, x, y, i ? BLUE : RED, i ? 2.5 : 4.5));

  // The same steps on the curve: up to it, across to the diagonal, and again
  const side = narrow ? Math.min(w - 58, 250) : Math.min(250, w * 0.42 - 70);
  const q = panel(ctx, { left: narrow ? 42 : w - side - 16, top: narrow ? 316 : 34, width: side, tall: side }, [0, 1], [0, 1],
    { title: 'From one step to the next', xName: 'Now', yTicks: true });
  curve(q, x => x, MUTED(), { width: 1, dash: [4, 4] });
  curve(q, x => grow(r, x), GREEN, { width: 2.5 });
  for (let i = 0; i < 60; i++) {
    const [a, b] = [path[i], path[i + 1]];
    strokeLine(ctx, [[q.X(a), q.Y(i ? a : 0)], [q.X(a), q.Y(b)], [q.X(b), q.Y(b)]], tint(BLUE, 0.25 + 0.6 * i / 60), 1.2);
  }
  dot(ctx, q.X(path[0]), q.Y(0), RED, 4.5);

  const end = longRun(r), size = end.cycle ? end.cycle.length : 0;
  setText('lmEnd', !size ? 'Never repeats' : size > 1 ? `${size} values in turn` : end.cycle[0] < 0.005 ? 'Dies out' : 'One value');
  setText('lmRate', `× ${number(end.rate)}`);
  setText('lmNote', `At r = ${number(r)} ${inWords(end)}.`);
}
ENGINE.teachLM = () => tour('logistic-map', [
  put({ lmR: 2.8, lmX0: 0.1 }, drawLM), null, put({ lmR: 3.2 }, drawLM), put({ lmR: 3.5 }, drawLM), put({ lmR: 3.9 }, drawLM),
]);


/* ═══ The butterfly effect ═══ */

const APART = 0.1, FAR = 80;
/* The step at which two that start a small difference apart are no longer alike. */
function partAt(r, x, off) {
  let y = x + off;
  for (let i = 0; i <= 400; i++) {
    if (Math.abs(x - y) >= APART) return i;
    x = grow(r, x); y = grow(r, y);
  }
  return null;
}
const BE = { starts: Array.from({ length: 300 }, () => 0.05 + 0.9 * Math.random()) };
const tenth = v => `10${[...String(v)].map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(d)]).join('')}`;
function drawBE() {
  const s = setupCanvas('beCanvas');
  if (!s) return;
  const { ctx, w } = s, r = control('beR'), off = Number(control('beOff')), x = control('beX');
  const a = steps(r, x, FAR), b = steps(r, x + off, FAR), gap = a.map((v, i) => Math.abs(v - b[i]));
  const part = partAt(r, x, off), { rate } = longRun(r);
  const p = panel(ctx, { left: 46, top: 44, width: w - 62, tall: 150 }, [0, FAR], [0, 1], { yTicks: true });
  drawLegend(ctx, 46, 20, [['one', BLUE], ['the other', ORANGE]]);
  strokeLine(ctx, b.map((v, i) => [p.X(i), p.Y(v)]), ORANGE, 1.8);
  strokeLine(ctx, a.map((v, i) => [p.X(i), p.Y(v)]), BLUE, 1.8);

  const low = Math.floor(Math.min(Math.log10(off), -4)) - 1;
  const q = panel(ctx, { left: 46, top: 254, width: w - 62, tall: 110 }, [0, FAR], [low, 0],
    { title: 'The difference between them', xName: 'Step', yTicks: v => v ? Number.isInteger(v) ? tenth(v) : '' : '1' });
  const height = d => q.Y(Math.max(low, Math.log10(Math.max(d, 1e-30))));
  if (rate > 1) strokeLine(ctx, [0, Math.log(APART / off) / Math.log(rate)].map(i => [q.X(i), height(off * rate ** i)]), MUTED(), 1.5, [5, 4]);
  strokeLine(ctx, gap.map((d, i) => [q.X(i), height(d)]), PURPLE, 2);
  if (part !== null && part <= FAR) {
    upright(p, part, RED); upright(q, part, RED);
    write(ctx, `apart after ${part} steps`, p.X(part) + 6, 36, RED, 'left', 600);
  }
  setText('beApart', part === null ? 'Never' : `${part} steps`);
  setText('beRate', `× ${number(rate)}`);
  const list = BE.starts.map(v => partAt(r, v, off)), chaos = rate > 1.02 && !list.includes(null);
  setText('beNote', chaos
    ? `From 300 other starts it takes ${mean(list).toFixed(0)} steps on average. If the difference were 1,000 times smaller, it would take about ${Math.round(Math.log(1000) / Math.log(rate))} more.`
    : `At r = ${number(r)} there is no chaos: ${inWords(longRun(r))}, and the difference shrinks.`);
}
ENGINE.teachBE = () => tour('butterfly-effect', [
  put({ beR: 3.9, beOff: '0.001', beX: 0.3 }, drawBE), null, put({ beOff: '0.000001' }, drawBE), put({ beOff: '0.000000001' }, drawBE),
  put({ beR: 3.5, beOff: '0.001' }, drawBE),
]);


/* ═══ The bifurcation diagram ═══ */

/* What part of it is shown: r across, x up, and the r it starts at. */
const VIEWS = {
  whole: { r: [2.5, 4], x: [0, 1], step: 0.005, at: 3.835 },
  crowd: { r: [3.54, 3.58], x: [0.46, 0.54], step: 0.0001, at: 3.566 },
  gap: { r: [3.8, 3.87], x: [0, 1], step: 0.0002, at: 3.835 },
  inside: { r: [3.836, 3.8572], x: [0.452, 0.548], step: 0.0001, at: 3.845 },
};
/* How often each height is visited, for every r: dark where that is often. */
const BIF = {};
function bifPicture(name, width, tall) {
  const key = [name, width, tall, BLUE].join();
  if (BIF.key === key) return BIF.picture;
  const { r, x: [low, high] } = VIEWS[name], c = document.createElement('canvas'), seen = new Uint16Array(tall);
  c.width = width; c.height = tall;
  const ctx = c.getContext('2d'), pixels = ctx.createImageData(width, tall), ink = [1, 3, 5].map(i => parseInt(BLUE.slice(i, i + 2), 16));
  for (let i = 0; i < width; i++) {
    const rate = lerp(r[0], r[1], (i + 0.5) / width);
    let x = 0.3;
    for (let k = 0; k < 1500; k++) x = grow(rate, x);
    seen.fill(0);
    let hits = 0;
    for (let k = 0; k < 16000 && hits < 5000; k++) {
      x = grow(rate, x);
      const j = Math.floor((high - x) / (high - low) * tall);
      if (j >= 0 && j < tall) { seen[j]++; hits++; }
    }
    for (let j = 0; j < tall; j++) if (seen[j]) {
      const o = 4 * (j * width + i);
      pixels.data.set(ink, o);
      pixels.data[o + 3] = 255 * (1 - Math.exp(-0.5 * seen[j] / hits * tall));
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return Object.assign(BIF, { key, picture: c }).picture;
}
function bifView() {
  const { r, step, at } = VIEWS[control('bifView')], el = document.getElementById('bifR');
  Object.assign(el, { min: r[0], max: r[1], step });
  setControl('bifR', at);
  drawBIF();
}
function drawBIF() {
  const c = document.getElementById('bifCanvas');
  c.logicalHeight = stacked('bifCanvas') ? 340 : 430;
  const { ctx, w, h } = setupCanvas('bifCanvas'), name = control('bifView'), view = VIEWS[name], r = control('bifR');
  const box = { left: 46, top: 20, width: w - 62, tall: h - 72 }, fine = Math.min(DPR, 1.5);
  const p = panel(ctx, box, view.r, view.x, { xName: 'Growth rate (r)', yTicks: true });
  ctx.drawImage(bifPicture(name, Math.round(box.width * fine), Math.round(box.tall * fine)), box.left, box.top, box.width, box.tall);
  if (name === 'whole') [[2.75, '1 value'], [3.2247, '2'], [3.4968, '4']].forEach(([at, text]) => write(ctx, text, p.X(at), p.Y(0.94), MUTED(), 'center'));
  if (name === 'whole') [3, 3.44949, 3.54409].forEach(at => upright(p, at, MUTED(), [2, 4], 1));
  upright(p, r, RED, []);
  const end = longRun(r);
  (end.cycle || []).forEach(v => { if (v >= view.x[0] && v <= view.x[1]) dot(ctx, p.X(r), p.Y(v), RED, 4); });
  const digits = name === 'whole' ? 3 : 4;
  setText('bifNote', `At r = ${number(r, digits)} ${inWords(end)}.`);
  onTap('bifCanvas', x => {
    const [a, b] = VIEWS[control('bifView')].r, wide = c.clientWidth - 62;
    setControl('bifR', clamp(lerp(a, b, (x - 46) / wide), a, b));
    drawBIF();
  });
}
const bifAt = (view, r) => () => { setControl('bifView', view); bifView(); if (r) { setControl('bifR', r); drawBIF(); } };
ENGINE.teachBIF = () => tour('bifurcation', [
  bifAt('whole', 2.8), bifAt('whole', 3.3), bifAt('crowd'), bifAt('whole', 3.835), bifAt('inside'),
]);


/* ═══ The Lorenz attractor ═══ */

const LOR = { long: 50, step: 0.005 };
function lorenzPath(start, rho) {
  const count = LOR.long / LOR.step, dt = LOR.step, out = new Float32Array(3 * (count + 1));
  const slope = ([x, y, z]) => [10 * (y - x), x * (rho - z) - y, x * y - 8 / 3 * z];
  const ahead = (s, k, t) => [s[0] + k[0] * t, s[1] + k[1] * t, s[2] + k[2] * t];
  let s = start;
  out.set(s);
  for (let i = 1; i <= count; i++) { // Runge–Kutta, fourth order
    const a = slope(s), b = slope(ahead(s, a, dt / 2)), c = slope(ahead(s, b, dt / 2)), d = slope(ahead(s, c, dt));
    s = s.map((v, k) => v + dt / 6 * (a[k] + 2 * b[k] + 2 * c[k] + d[k]));
    out.set(s, 3 * i);
  }
  return out;
}
function lorenzRun() {
  const rho = control('lorRho'), start = [1 + 4 * LOR.luck[0], 1 + 4 * LOR.luck[1], rho - 1];
  if (LOR.for === `${rho} ${start}`) return;
  const one = lorenzPath(start, rho), two = lorenzPath([start[0] + 1e-5, start[1], start[2]], rho), count = one.length / 3;
  let wide = 1, high = 1, side = 1, part = null, most = 0;
  const rounds = [];
  for (let i = 0; i < count; i++) {
    const [x, y, z] = one.subarray(3 * i, 3 * i + 3);
    wide = Math.max(wide, Math.hypot(x, y)); high = Math.max(high, z); side = Math.max(side, Math.abs(x));
    if (part === null && Math.hypot(x - two[3 * i], y - two[3 * i + 1], z - two[3 * i + 2]) > 5) part = i * LOR.step;
    if (i > count - 1000) most = Math.max(most, Math.abs(z - one[one.length - 1]));
    if (i > 200 && i < count - 1 && z > one[3 * i - 1] && z >= one[3 * i + 5]) { // the top of a round
      const right = x > 0;
      if (rounds.length && rounds.at(-1).right === right) rounds.at(-1).n++; else rounds.push({ right, n: 1 });
    }
  }
  Object.assign(LOR, { for: `${rho} ${start}`, one, two, wide, high, side, part, rounds, rest: most < 0.5 });
}
ENGINE.newLOR = () => { LOR.luck = [Math.random(), Math.random()]; setControl('lorTime', LOR.long); drawLOR(); };
function drawLOR() {
  lorenzRun();
  const { ctx, w } = setupCanvas('lorCanvas'), turn = control('lorTurn') * Math.PI / 180, now = control('lorTime'), { one, two } = LOR;
  const tall = 300, half = Math.min(w / 2 - 16, 300), X = (P, i) => w / 2 + (P[i] * Math.cos(turn) + P[i + 1] * Math.sin(turn)) / LOR.wide * half, Y = (P, i) => 14 + (1 - P[i + 2] / LOR.high) * (tall - 20);
  const trace = (P, from, to, color, width) => {
    ctx.beginPath();
    for (let i = from; i <= to; i++) ctx.lineTo(X(P, 3 * i), Y(P, 3 * i));
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  };
  const at = Math.round(now / LOR.step), tail = Math.max(0, at - 200);
  trace(one, 0, one.length / 3 - 1, tint(TEXT(), 0.22), 0.8);
  [[two, ORANGE], [one, BLUE]].forEach(([P, color]) => { trace(P, tail, at, color, 2.2); dot(ctx, X(P, 3 * at), Y(P, 3 * at), color, 6); });

  const reach = Math.ceil(LOR.side / 10) * 10;
  const p = panel(ctx, { left: 42, top: tall + 40, width: w - 58, tall: 100 }, [0, LOR.long], [-reach, reach], { title: 'Left or right (x)', xName: 'Time', yTicks: true });
  [[two, ORANGE], [one, BLUE]].forEach(([P, color]) => strokeLine(ctx, Array.from({ length: Math.floor(at / 6) + 1 }, (_, i) => [p.X(i * 6 * LOR.step), p.Y(P[18 * i])]), color, 1.6));
  if (LOR.part !== null) upright(p, LOR.part, RED);
  setText('lorApart', LOR.part === null ? 'Never' : `${LOR.part.toFixed(1)} units`);
  setText('lorNote', LOR.rest
    ? `At ρ = ${number(control('lorRho'), 1)} both come to rest, and at the same place. There is no butterfly.`
    : `Rounds on one side before it changes to the other: ${LOR.rounds.slice(0, 14).map(q => q.n).join(', ')} …`);
}
ENGINE.playLOR = () => {
  let t = 0;
  run('lorenz-attractor', () => { t = Math.min(LOR.long, t + (still() ? LOR.long : 0.07)); setControl('lorTime', t); drawLOR(); return t < LOR.long; });
};
ENGINE.teachLOR = () => tour('lorenz-attractor', [
  () => { setControl('lorRho', 28); setControl('lorTurn', 0); ENGINE.playLOR(); }, null, null,
  () => { cancelAnimationFrame(running); put({ lorTime: LOR.long, lorTurn: 60 }, drawLOR)(); },
  put({ lorRho: 14, lorTurn: 0 }, drawLOR),
], 6000);


/* ═══ Wolfram's rules ═══ */

const WOL = { mark: null };
const wolBit = (rule, three) => rule >> three & 1;
/* Every row, wide enough that nothing from beyond the picture is missed. */
function wolRows(rule, cols, rows) {
  const wide = cols + 2 * rows, mid = rows + (cols >> 1);
  let row = Uint8Array.from({ length: wide }, (_, i) => control('wolStart') === 'one' ? i === mid : WOL.luck[i % WOL.luck.length] < 0.5);
  const all = [row];
  while (all.length < rows) {
    const last = row;
    row = last.map((v, i) => wolBit(rule, (last[i - 1] || 0) << 2 | v << 1 | (last[i + 1] || 0)));
    all.push(row);
  }
  return all;
}
function drawWOL() {
  const rule = control('wolRule'), { ctx, w, h } = setupCanvas('wolCanvas'), cell = w < 560 ? 3 : 5;
  const cols = Math.ceil(w / cell), rows = Math.floor(h / cell), all = wolRows(rule, cols, rows), from = rows;
  ctx.fillStyle = BLUE;
  all.forEach((row, j) => {
    for (let i = 0; i < cols; i++) {
      if (!row[from + i]) continue;
      let n = 1;
      while (i + n < cols && row[from + i + n]) n++;
      ctx.fillRect(i * cell, j * cell, n * cell, cell);
      i += n;
    }
  });
  const mark = WOL.mark && WOL.mark[0] < rows && WOL.mark[1] < cols ? WOL.mark : null;
  const three = mark && [-1, 0, 1].map(d => all[mark[0] - 1][from + mark[1] + d]), code = mark && three[0] << 2 | three[1] << 1 | three[2];
  ctx.strokeStyle = RED; ctx.lineWidth = 2;
  if (mark) {
    ctx.strokeRect((mark[1] - 1) * cell - 1, (mark[0] - 1) * cell - 1, 3 * cell + 2, cell + 1);
    ctx.strokeRect(mark[1] * cell - 1, mark[0] * cell, cell + 2, cell + 2);
  }

  // The rule itself: what three cells become, for each of the eight there are
  const t = setupCanvas('wolTable'), one = t.w / 8, size = Math.min(16, (one - 10) / 3);
  for (let k = 0; k < 8; k++) {
    const code2 = 7 - k, x = k * one + (one - 3 * size) / 2, box = (i, y, on) => {
      t.ctx.fillStyle = on ? BLUE : SURFACE();
      t.ctx.fillRect(x + i * size, y, size, size);
      t.ctx.strokeStyle = MUTED(); t.ctx.lineWidth = 1;
      t.ctx.strokeRect(x + i * size + 0.5, y + 0.5, size - 1, size - 1);
    };
    [0, 1, 2].forEach(i => box(i, 10, code2 >> (2 - i) & 1));
    box(1, 20 + size, wolBit(rule, code2));
    if (code === code2) { t.ctx.strokeStyle = RED; t.ctx.lineWidth = 2; t.ctx.strokeRect(x - 5, 4, 3 * size + 10, 2 * size + 22); }
  }
  const names = v => v.map(on => on ? 'blue' : 'empty').join(', ');
  setText('wolNote', mark
    ? `The marked cell is ${wolBit(rule, code) ? 'blue' : 'empty'}, because the three above it are ${names(three)}. The rule has one answer for that, and it is the same everywhere.`
    : `Rule ${rule} is ${rule.toString(2).padStart(8, '0')} in binary: the lower row above, with 1 for blue.`);
  onTap('wolTable', x => { setControl('wolRule', control('wolRule') ^ 1 << 7 - clamp(Math.floor(x / (t.c.clientWidth / 8)), 0, 7)); drawWOL(); });
  onTap('wolCanvas', (x, y) => {
    const c = document.getElementById('wolCanvas').clientWidth < 560 ? 3 : 5;
    WOL.mark = [Math.max(1, Math.floor(y / c)), Math.floor(x / c)];
    drawWOL();
  });
}
const wolShow = (rule, start) => put({ wolRule: rule, wolStart: start }, () => { WOL.mark = null; drawWOL(); });
ENGINE.wolShow = (rule, start) => wolShow(rule, start)();
ENGINE.wolNew = () => { WOL.luck = Array.from({ length: 1400 }, Math.random); setControl('wolStart', 'many'); drawWOL(); };
ENGINE.teachWOL = () => tour('wolfram-rules', [
  wolShow(90, 'one'),
  () => { WOL.mark = [16, Math.floor(document.getElementById('wolCanvas').clientWidth / (stacked('wolCanvas') ? 3 : 5) / 2) + 16]; drawWOL(); },
  wolShow(30, 'one'), wolShow(184, 'many'), wolShow(110, 'many'),
], 5000);


/* ═══ Game of Life ═══ */

/* The plane has no edge: only the live cells are kept, each as one number. */
const LIFE = { cells: new Set(), counts: [], running: false };
const cellKey = (x, y) => (x + 50000) * 100000 + y + 50000;
const cellAt = key => [Math.floor(key / 100000) - 50000, key % 100000 - 50000];
const AROUND = [-1, 0, 1].flatMap(x => [-1, 0, 1].map(y => x * 100000 + y)).filter(Boolean);
const PATTERNS = {
  gun: { size: 44, at: [-18, -15], note: 'Gosper’s glider gun, from 1970. It fires a glider every 30 generations, and never stops.',
    rows: ['........................O', '......................O.O', '............OO......OO............OO', '...........O...O....OO............OO',
      'OO........O.....O...OO', 'OO........O...O.OO....O.O', '..........O.....O.......O', '...........O...O', '............OO'] },
  glider: { size: 36, at: [-12, -12], note: 'A glider. After 4 generations it has the same shape again, one cell further down and to the right.', rows: ['.O', '..O', 'OOO'] },
  blinker: { size: 24, at: [-1, 0], note: 'A blinker. It is back where it started after 2 generations.', rows: ['OOO'] },
  pulsar: { size: 32, at: [-6, -6], note: 'A pulsar. It is back where it started after 3 generations.',
    rows: ['..OOO...OOO', '', 'O....O.O....O', 'O....O.O....O', 'O....O.O....O', '..OOO...OOO', '', '..OOO...OOO', 'O....O.O....O', 'O....O.O....O', 'O....O.O....O', '', '..OOO...OOO'] },
  five: { size: 120, at: [-1, -1], note: 'The R-pentomino: five cells. Let it run, and see how long it takes to settle.', rows: ['.OO', 'OO', '.O'] },
  random: { size: 100, note: 'Three cells in ten are alive, chosen at random.' },
  empty: { size: 36, note: 'Draw with the pointer, then press Run.' },
};
const lifeCell = w => w / PATTERNS[control('golStart')].size * (w < 560 ? 1 : 0.5);
function lifeStep() {
  const near = new Map(), next = new Set();
  LIFE.cells.forEach(key => AROUND.forEach(d => near.set(key + d, (near.get(key + d) || 0) + 1)));
  near.forEach((n, key) => { if (n === 3 || n === 2 && LIFE.cells.has(key)) next.add(key); });
  LIFE.cells = next;
  LIFE.counts.push(next.size);
}
ENGINE.lifeStart = () => {
  const name = control('golStart'), { rows, at } = PATTERNS[name], c = document.getElementById('golCanvas');
  LIFE.cells = new Set();
  const w = c.parentElement.clientWidth, cell = lifeCell(w), wide = Math.floor(w / cell / 2), tall = Math.floor((c.logicalHeight || 360) / cell / 2);
  if (name === 'gun') at[0] = 4 - wide; // at the left, with room for the gliders
  if (rows) rows.forEach((row, y) => [...row].forEach((v, x) => { if (v === 'O') LIFE.cells.add(cellKey(at[0] + x, at[1] + y)); }));
  if (name === 'random') for (let x = -wide; x < wide; x++) for (let y = -tall; y < tall; y++) if (Math.random() < 0.3) LIFE.cells.add(cellKey(x, y));
  LIFE.counts = [LIFE.cells.size];
  lifeRun(name !== 'empty' && !still());
};
/* From when on the count of live cells only repeats itself. */
function lifeSettled() {
  const n = LIFE.counts, last = n.length - 1;
  for (const p of [1, 2, 3, 4, 6, 8, 14, 15, 30]) {
    let g = last;
    while (g >= p && n[g] === n[g - p]) g--;
    if (last - g >= 100 + p) return g + 1 - p;
  }
  return null;
}
function drawGOL() {
  const { ctx, w, h } = setupCanvas('golCanvas'), cell = lifeCell(w), name = control('golStart');
  if (cell >= 7) {
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.5; ctx.beginPath();
    for (let x = w / 2 % cell; x < w; x += cell) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = h / 2 % cell; y < h; y += cell) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
  }
  ctx.fillStyle = BLUE;
  const gap = cell >= 7 ? 1 : 0.4;
  LIFE.cells.forEach(key => { const [x, y] = cellAt(key); ctx.fillRect(w / 2 + x * cell + gap / 2, h / 2 + y * cell + gap / 2, cell - gap, cell - gap); });

  const s = setupCanvas('golCount'), n = LIFE.counts, far = Math.max(100, n.length - 1), top = Math.max(10, Math.max(...n) * 1.1), skip = Math.ceil(n.length / 800);
  const p = panel(s.ctx, { left: 42, top: 30, width: s.w - 58, tall: 80 }, [0, far], [0, top], { title: 'Live cells, on screen and beyond', yTicks: true, xName: 'Generation' });
  strokeLine(s.ctx, n.filter((_, i) => i % skip === 0).map((v, i) => [p.X(i * skip), p.Y(v)]), BLUE, 1.8);
  setText('golGen', (n.length - 1).toLocaleString('en-US'));
  setText('golLive', LIFE.cells.size.toLocaleString('en-US'));
  const settled = name === 'five' || name === 'random' || name === 'empty' ? lifeSettled() : null;
  setText('golNote', settled && LIFE.cells.size ? `Settled: since generation ${settled.toLocaleString('en-US')} the number of live cells only repeats itself.` : PATTERNS[name].note);
}
function lifeRun(on) {
  LIFE.running = on;
  document.getElementById('golRun').textContent = on ? 'Pause' : 'Run';
  if (on) {
    let due = 0, before = performance.now();
    run('game-of-life', () => {
      if (!LIFE.running) return false;
      const now = performance.now();
      due += Math.min(200, now - before) / 1000 * control('golSpeed');
      before = now;
      if (due < 1) return true;
      for (; due >= 1; due--) lifeStep();
      drawGOL();
    });
  }
  drawGOL();
}
ENGINE.lifeToggle = () => lifeRun(!LIFE.running);
ENGINE.lifeOne = () => { lifeStep(); lifeRun(false); };
function lifePaint() {
  const c = document.getElementById('golCanvas');
  if (c.bound) return;
  c.bound = true;
  let on = null;
  const paint = e => {
    const box = c.getBoundingClientRect(), cell = lifeCell(box.width);
    const key = cellKey(Math.floor((e.clientX - box.left - box.width / 2) / cell), Math.floor((e.clientY - box.top - box.height / 2) / cell));
    if (on === null) on = !LIFE.cells.has(key);
    if (on) LIFE.cells.add(key); else LIFE.cells.delete(key);
    LIFE.counts = LIFE.counts.slice(0, -1).concat(LIFE.cells.size);
    drawGOL();
  };
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); on = null; paint(e); });
  c.addEventListener('pointermove', e => { if (on !== null) paint(e); });
  ['pointerup', 'pointercancel'].forEach(name => c.addEventListener(name, () => { on = null; }));
}
const lifeShow = (name, speed) => put({ golStart: name, golSpeed: speed }, ENGINE.lifeStart);
ENGINE.teachGOL = () => tour('game-of-life', [
  lifeShow('blinker', 2), null, lifeShow('glider', 8), lifeShow('gun', 20), lifeShow('five', 60),
], 6000);


/* ═══ What each activity draws when it opens ═══ */

const DRAWS = {
  'logistic-map': () => { live(drawLM, 'lmR', 'lmX0'); drawLM(); },
  'butterfly-effect': () => { live(drawBE, 'beR', 'beOff', 'beX'); drawBE(); },
  bifurcation: () => { onControl('bifView', bifView); live(drawBIF, 'bifR'); drawBIF(); },
  'lorenz-attractor': () => { once('lor', ENGINE.newLOR); live(drawLOR, 'lorTime', 'lorTurn', 'lorRho'); drawLOR(); },
  'wolfram-rules': () => {
    once('wol', () => { WOL.luck = Array.from({ length: 1400 }, Math.random); });
    onControl('wolStart', () => { WOL.mark = null; drawWOL(); }); live(drawWOL, 'wolRule'); drawWOL();
  },
  'game-of-life': () => {
    once('gol', () => { ENGINE.lifeStart(); for (let i = 0; i < 110; i++) lifeStep(); });
    onControl('golStart', ENGINE.lifeStart); onControl('golSpeed', () => {}); lifePaint();
    lifeRun(LIFE.running);
  },
};
