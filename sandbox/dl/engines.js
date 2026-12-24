/* ── Deep learning lab ── what each activity computes and draws.
   ENGINE holds what the page calls, DRAWS draws an activity when it opens.
   Every activity opens with a result, and every control acts as it moves.

   Nothing here is a drawing of a result: each picture is computed from what is
   on screen. The digits, the sequences and the words come from small models
   trained in advance (models.js, made by scripts/train-lab-models.py). */

const ENGINE = {};
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
const dotted = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const softmax = scores => {
  const top = Math.max(...scores), e = scores.map(s => Math.exp(s - top)), sum = e.reduce((a, b) => a + b, 0);
  return e.map(v => v / sum);
};
const squash = z => 1 / (1 + Math.exp(-z));
/* Blue above zero, orange below; v runs from −1 to 1. */
const signColor = v => v >= 0 ? tint(BLUE, v) : tint(ORANGE, -v);

/* ── The trained models ── one byte a number, unpacked at first use. */
function unpack(a) {
  if (!a.values) a.values = Float32Array.from(atob(a.bytes), c => (c.charCodeAt(0) << 24 >> 24) / 127 * a.top);
  return a.values;
}
/* One layer of a network: weights times inputs, plus a bias. */
function layer([w, b], x) {
  const W = unpack(w), n = x.length;
  return unpack(b).map((bias, i) => { let s = bias; for (let j = 0; j < n; j++) s += W[i * n + j] * x[j]; return s; });
}

/* ── Pictures ── a square one, n cells across. */
const INK = v => tint(TEXT(), v);
function picture(ctx, cells, x, y, size, color = INK) {
  const n = Math.round(Math.sqrt(cells.length));
  paintField(ctx, x, y, size, size, (u, v) => color(cells[Math.floor(v * n) * n + Math.floor(u * n)]), size / n);
}
function frame(ctx, x, y, w, h = w, color = BORDER(), width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.strokeRect(x, y, w, h);
}
/* A picture to draw on. A stroke that starts on ink erases. With a brush of 0
   one cell is filled at a time; else the ink fades at the edge, as a pen's does. */
function paintable(id, cells, brush, changed) {
  const c = document.getElementById(id), n = Math.round(Math.sqrt(cells.length));
  if (c.bound) return;
  c.bound = true;
  let last = null, erase = false;
  const at = e => { const box = c.getBoundingClientRect(); return [(e.clientX - box.left) / box.width * n, (e.clientY - box.top) / box.height * n]; };
  const cellAt = ([x, y]) => clamp(Math.floor(y), 0, n - 1) * n + clamp(Math.floor(x), 0, n - 1);
  const ink = (i, v) => { cells[i] = erase ? Math.min(cells[i], 1 - v) : Math.max(cells[i], v); };
  const stroke = to => {
    const from = last || to, steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) * 3) || 1;
    for (let s = 0; s <= steps; s++) {
      const x = lerp(from[0], to[0], s / steps), y = lerp(from[1], to[1], s / steps);
      if (!brush) ink(cellAt([x, y]), 1);
      else for (let i = 0; i < n * n; i++) ink(i, clamp(brush + 0.5 - Math.hypot(i % n + 0.5 - x, Math.floor(i / n) + 0.5 - y), 0, 1));
    }
    last = to;
    changed();
  };
  c.addEventListener('pointerdown', e => {
    c.setPointerCapture(e.pointerId);
    const p = at(e);
    erase = cells[cellAt(p)] > 0.5;
    stroke(p);
  });
  c.addEventListener('pointermove', e => { if (last) stroke(at(e)); });
  ['pointerup', 'pointercancel'].forEach(name => c.addEventListener(name, () => { last = null; }));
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


/* ═══ CNN filter ═══ */

const CNN = { cells: new Float32Array(256), mark: [6, 1] };
const FILTERS = {
  'edge-h': [-1, -1, -1, 2, 2, 2, -1, -1, -1],
  'edge-v': [-1, 2, -1, -1, 2, -1, -1, 2, -1],
  corner: [2, 2, 2, 2, -3, -3, 2, -3, -1],
  blur: new Array(9).fill(1 / 9),
  sharpen: [0, -1, 0, -1, 5, -1, 0, -1, 0],
};

function cnnHouse() {
  const ink = (row, col) => { CNN.cells[row * 16 + col] = 1; };
  CNN.cells.fill(0);
  for (let i = 0; i < 6; i++) { ink(1 + i, 7 - i); ink(1 + i, 8 + i); }
  for (let row = 7; row < 14; row++) { ink(row, 2); ink(row, 13); }
  for (let col = 2; col < 14; col++) ink(14, col);
  for (let row = 10; row < 14; row++) { ink(row, 6); ink(row, 9); }
  for (let col = 6; col < 10; col++) ink(10, col);
}
function drawCNN() {
  const filter = FILTERS[control('cnnFilter')], then = control('cnnThen'), { cells } = CNN;
  const out = Float32Array.from({ length: 196 }, (_, i) => {
    let s = 0;
    filter.forEach((w, k) => { s += w * cells[(Math.floor(i / 14) + Math.floor(k / 3)) * 16 + i % 14 + k % 3]; });
    return s;
  });
  const four = (r, c) => [0, 1, 14, 15].map(d => Math.max(0, out[r * 28 + c * 2 + d]));
  const map = then === 'all' ? out : then === 'relu' ? out.map(v => Math.max(0, v))
    : Float32Array.from({ length: 49 }, (_, i) => Math.max(...four(Math.floor(i / 7), i % 7)));
  const n = Math.sqrt(map.length), pooled = n === 7;
  const [r, c] = CNN.mark = CNN.mark.map(v => clamp(v, 0, n - 1));
  // The strongest this filter can answer, so that colours mean the same for every picture
  const most = Math.max(...[1, -1].map(sign => filter.reduce((s, w) => s + Math.max(0, w * sign), 0)));

  const a = setupCanvas('cnnInput');
  if (!a) return;
  picture(a.ctx, cells, 0, 0, a.w);
  const cell = a.w / 16;
  a.ctx.globalAlpha = 0.6;
  for (let i = 1; i < 16; i++) [[[i * cell, 0], [i * cell, a.h]], [[0, i * cell], [a.w, i * cell]]].forEach(l => strokeLine(a.ctx, l, BORDER(), 1));
  a.ctx.globalAlpha = 1;
  frame(a.ctx, c * (pooled ? 2 : 1) * cell, r * (pooled ? 2 : 1) * cell, (pooled ? 4 : 3) * cell, undefined, RED, 2.5);

  const b = setupCanvas('cnnFilterPic'), side = b.w / 3;
  filter.forEach((w, k) => {
    const x = k % 3 * side, y = Math.floor(k / 3) * side;
    b.ctx.fillStyle = signColor(w / Math.max(...filter.map(Math.abs)) * 0.45);
    b.ctx.fillRect(x, y, side, side);
    frame(b.ctx, x + 0.5, y + 0.5, side - 1);
    write(b.ctx, Number.isInteger(w) ? number(w, 0) : '1/9', x + side / 2, y + side / 2 + 4, TEXT(), 'center', 600);
  });

  const o = setupCanvas('cnnOutput');
  picture(o.ctx, map, 0, 0, o.w, v => signColor(v / most));
  frame(o.ctx, c * o.w / n, r * o.w / n, o.w / n, undefined, RED, 2.5);

  const value = map[r * n + c], raw = out[r * 14 + c], digits = filter.every(Number.isInteger) ? 0 : 2;
  const under = filter.filter((w, k) => cells[(r + Math.floor(k / 3)) * 16 + c + k % 3] && w);
  setText('cnnNote', pooled
    ? `The marked cell is ${number(value, digits)}, the largest of its four: ${four(r, c).map(v => number(v, digits)).join(', ')}. The map is now 7 × 7.`
    : `The marked cell is ${number(value, digits)}. ` + (under.length
      ? `The weights that lie over ink: ${under.map((w, i) => (w < 0 ? '−' : i ? '+' : '') + ' ' + number(Math.abs(w), digits)).join(' ').trim()} = ${number(raw, digits)}.${raw !== value ? ' ReLU turns it into 0.' : ''}`
      : 'There is no ink under the filter.'));
  onTap('cnnOutput', (x, y) => {
    const size = o.w / Math.sqrt(control('cnnThen') === 'pool' ? 49 : 196);
    CNN.mark = [Math.floor(y / size), Math.floor(x / size)];
    drawCNN();
  });
}
ENGINE.cnnHouse = () => { cnnHouse(); drawCNN(); };
ENGINE.cnnClear = () => { CNN.cells.fill(0); drawCNN(); };


/* ═══ Self-attention ═══ */

/* Each word's meaning as six numbers, written by hand so that they can be read. */
const SIDES = ['water', 'money', 'animal', 'computer', 'action'];
const MEANINGS = {
  boat: { water: 0.8 }, river: { water: 1 }, bank: { water: 0.7, money: 0.7 }, reached: { action: 0.9 },
  raised: { action: 0.8, money: 0.2 }, interest: { money: 0.9 }, rate: { money: 0.8 },
  cat: { animal: 1 }, chased: { action: 0.8, animal: 0.4 }, mouse: { animal: 0.7, computer: 0.7 },
  click: { computer: 0.7, action: 0.6 }, button: { computer: 0.9 },
};
const SENTENCES = ['The boat reached the river bank', 'The bank raised the interest rate', 'The cat chased the mouse', 'Click the left mouse button'];
const ATT = { chosen: 5 };

function attend(words, heat) {
  const x = words.map(w => SIDES.map(s => (MEANINGS[w.toLowerCase()] || {})[s] || 0));
  const weights = x.map(q => softmax(x.map(k => dotted(q, k) / heat)));
  return { x, weights, out: weights.map(row => SIDES.map((_, s) => row.reduce((t, w, j) => t + w * x[j][s], 0))) };
}
function drawATT() {
  const s = setupCanvas('attCanvas');
  if (!s) return;
  const { ctx, w } = s, words = SENTENCES[control('attSentence')].split(' '), i = ATT.chosen;
  const { x, weights, out } = attend(words, control('attHeat'));
  const X = j => (j + 0.5) * w / words.length, row = weights[i], base = 118;
  row.forEach((share, j) => {
    if (j === i) return;
    ctx.strokeStyle = tint(BLUE, 0.2 + 0.8 * share);
    ctx.lineWidth = 1 + share * 26;
    ctx.beginPath();
    ctx.ellipse((X(i) + X(j)) / 2, base, Math.abs(X(j) - X(i)) / 2, 24 + 70 * Math.abs(j - i) / words.length, 0, Math.PI, 0);
    ctx.stroke();
  });
  words.forEach((word, j) => {
    write(ctx, word, X(j), base + 20, j === i ? BLUE : TEXT(), 'center', j === i ? 700 : 500);
    ctx.fillStyle = tint(BLUE, 0.7);
    ctx.fillRect(X(j) - 14, base + 32, 28, row[j] * 60);
    write(ctx, percent(row[j]), X(j), base + 46 + row[j] * 60, MUTED(), 'center');
  });
  const top = 262, wide = w - 110 - 60;
  write(ctx, `What “${words[i]}” means`, 12, top - 12, TEXT(), 'left', 600);
  SIDES.forEach((name, k) => {
    const y = top + k * 34;
    write(ctx, name, 12, y + 18, MUTED());
    [[x[i][k], tint(MUTED(), 0.45), 4], [out[i][k], BLUE, 15]].forEach(([v, color, dy]) => { ctx.fillStyle = color; ctx.fillRect(90, y + dy, v * wide, 9); });
    if (x[i][k] || out[i][k] > 0.005) write(ctx, `${number(x[i][k])} → ${number(out[i][k])}`, 98 + Math.max(x[i][k], out[i][k]) * wide, y + 18, MUTED());
  });
  drawLegend(ctx, 12, top + 5 * 34 + 14, [['before', tint(MUTED(), 0.45)], ['after attention', BLUE]]);

  const word = words[i], sum = v => v.reduce((a, b) => a + b, 0), most = row.map((v, j) => j === i ? 0 : v), to = most.indexOf(Math.max(...most));
  const share = (v, k) => sum(v) ? v[k] / sum(v) : 0;
  const gain = SIDES.map((_, k) => share(out[i], k) - share(x[i], k)), up = gain.indexOf(Math.max(...gain));
  setText('attNote', sum(x[i])
    ? `“${word}” takes ${percent(row[i])} from itself and most of the rest from “${words[to]}”. ` + (x[i][up]
      ? `Its ${SIDES[up]} side grows from ${percent(share(x[i], up))} to ${percent(share(out[i], up))} of its meaning.`
      : `It picks up some ${SIDES[up]}, which it did not have.`)
    : `“${word}” carries no meaning of its own here, so it listens to every word alike.`);
  onTap('attCanvas', (px, py) => { if (py < 230) { ATT.chosen = clamp(Math.floor(px / w * SENTENCES[control('attSentence')].split(' ').length), 0, 5); drawATT(); } });
}
function attSentence() { // open each sentence at the word with two meanings
  ATT.chosen = SENTENCES[control('attSentence')].toLowerCase().split(' ').findIndex(w => w === 'bank' || w === 'mouse');
  drawATT();
}


/* ═══ Autoencoder ═══ */

const AE = { cells: new Float32Array(196), next: 0 };
function aeExample() {
  AE.cells.set(unpack(MODELS.pca.examples).subarray(AE.next * 196, AE.next * 196 + 196).map(v => Math.max(0, v)));
  AE.next = (AE.next + 1) % 20;
}
/* The code is n numbers: how much of each of the n best patterns the picture
   holds. The decoder adds the patterns up again. */
function aeThrough(cells, n) {
  const middle = unpack(MODELS.pca.mean), patterns = unpack(MODELS.pca.basis);
  const code = Array.from({ length: n }, (_, k) => cells.reduce((s, v, i) => s + (v - middle[i]) * patterns[k * 196 + i], 0));
  return { code, back: middle.map((m, i) => code.reduce((s, c, k) => s + c * patterns[k * 196 + i], m)) };
}
function drawAE() {
  const n = control('aeSize'), { code, back } = aeThrough(AE.cells, n);
  const a = setupCanvas('aeInput');
  if (!a) return;
  picture(a.ctx, AE.cells, 0, 0, a.w);
  const c = setupCanvas('aeCode'), tall = Math.min(14, c.h / n);
  code.forEach((v, k) => {
    const long = clamp(v / MODELS.pca.spread[k] / 2.5, -1, 1) * c.w / 2, y = (c.h - tall * n) / 2 + k * tall;
    c.ctx.fillStyle = v < 0 ? ORANGE : BLUE;
    c.ctx.fillRect(c.w / 2 + Math.min(0, long), y, Math.abs(long), tall - 1);
  });
  strokeLine(c.ctx, [[c.w / 2, 0], [c.w / 2, c.h]], MUTED(), 1);
  const o = setupCanvas('aeOutput');
  picture(o.ctx, back, 0, 0, o.w);
  const miss = AE.cells.reduce((s, v, i) => s + (v - clamp(back[i], 0, 1)) ** 2, 0);
  const all = AE.cells.reduce((s, v) => s + v * v, 0);
  setText('aeKept', all ? percent(clamp(1 - miss / all, 0, 1)) : '—');
  setText('aeRatio', `196 → ${n}`);
  paintable('aeInput', AE.cells, 0.75, drawAE);
}
ENGINE.aeNext = () => { aeExample(); drawAE(); };
ENGINE.aeClear = () => { AE.cells.fill(0); drawAE(); };


/* ═══ Variational autoencoder ═══ */

const VAE = { z: [0.2, -0.6], luck: Array.from({ length: 4 }, () => [gauss(), gauss()]), reach: 2.2 };
const vaeDecode = z => {
  const [a, b, c] = MODELS.vae.layers;
  return layer(c, layer(b, layer(a, z).map(Math.tanh)).map(Math.tanh)).map(squash);
};
function drawVAE() {
  // The map, and beside it (below it on a phone) what the chosen point becomes
  const c = document.getElementById('vaeCanvas'), narrow = c.parentElement.clientWidth < 560;
  c.logicalHeight = narrow ? c.parentElement.clientWidth + 140 : 430;
  const s = setupCanvas('vaeCanvas');
  if (!s) return;
  const { ctx, w, h } = s, side = narrow ? w - 2 : h - 34, n = 11, one = side / n;
  const map = VAE.map = { x: 1, y: narrow ? 1 : 24, side };
  VAE.pictures ||= Array.from({ length: n * n }, (_, i) => vaeDecode([lerp(-1, 1, (i % n + 0.5) / n) * VAE.reach, lerp(1, -1, (Math.floor(i / n) + 0.5) / n) * VAE.reach]));
  VAE.pictures.forEach((p, i) => picture(ctx, p, map.x + i % n * one, map.y + Math.floor(i / n) * one, one));
  const at = z => [map.x + clamp((z[0] / VAE.reach + 1) / 2, 0, 1) * side, map.y + clamp((1 - z[1] / VAE.reach) / 2, 0, 1) * side];
  const draws = VAE.luck.map(e => VAE.z.map((v, i) => v + e[i] * control('vaeSigma')));
  draws.forEach(z => dot(ctx, ...at(z), ORANGE, 5));
  dot(ctx, ...at(VAE.z), RED, 7);
  frame(ctx, map.x, map.y, side);
  const big = narrow ? 104 : Math.min(230, w - side - 40), x = narrow ? 1 : side + 40, y = narrow ? side + 26 : 24;
  if (!narrow) write(ctx, 'Two numbers in, a digit out', 1, 14, TEXT(), 'left', 600);
  write(ctx, narrow ? 'Red point' : 'The red point', x, y - 10, RED, 'left', 600);
  picture(ctx, vaeDecode(VAE.z), x, y, big);
  frame(ctx, x, y, big);
  const small = narrow ? Math.min(62, (w - big - 24) / 4 - 6) : (big - 18) / 4, left = narrow ? big + 16 : x, down = narrow ? y : y + big + 40;
  write(ctx, 'Draws around it', left, down - 10, ORANGE, 'left', 600);
  draws.forEach((z, i) => { picture(ctx, vaeDecode(z), left + i * (small + 6), down, small); frame(ctx, left + i * (small + 6), down, small); });
  if (c.bound) return;
  c.bound = true;
  const move = e => {
    const box = c.getBoundingClientRect(), m = VAE.map, u = (e.clientX - box.left - m.x) / m.side, v = (e.clientY - box.top - m.y) / m.side;
    if (e.type === 'pointerdown') { VAE.held = u <= 1 && v <= 1 && v >= 0; if (VAE.held) c.setPointerCapture(e.pointerId); }
    if (!VAE.held) return;
    VAE.z = [clamp(u * 2 - 1, -1, 1) * VAE.reach, clamp(1 - v * 2, -1, 1) * VAE.reach];
    drawVAE();
  };
  ['pointerdown', 'pointermove'].forEach(name => c.addEventListener(name, move));
  ['pointerup', 'pointercancel'].forEach(name => c.addEventListener(name, () => { VAE.held = false; }));
}
ENGINE.vaeDraw = () => { VAE.luck = VAE.luck.map(() => [gauss(), gauss()]); drawVAE(); };
function vaeWalk(from, to) { // the point walks across the map, and the digit changes on the way
  let t = 0;
  run('vae', () => { t = Math.min(1, t + (still() ? 1 : 0.012)); VAE.z = [lerp(from[0], to[0], t), lerp(from[1], to[1], t)]; drawVAE(); return t < 1; });
}


/* ═══ U-Net ═══ */

/* The picture is halved a number of times by averaging, and enlarged again. A
   skip hands over what the averaging lost, and the enlarged picture gets it back. */
const UN = { cut: new Set() };
const UN_PICTURES = {
  cells: (x, y) => { // round cells with a thin wall and a kernel
    const near = [[0.3, 0.32, 0.24], [0.74, 0.27, 0.17], [0.66, 0.72, 0.25], [0.2, 0.78, 0.15]];
    return Math.max(...near.map(([cx, cy, r]) => { const d = Math.hypot(x - cx, y - cy); return Math.abs(d - r) < 0.022 ? 1 : d < r * 0.3 ? 0.8 : d < r ? 0.25 : 0; }));
  },
  lines: (x, y) => [Math.abs(x - y), Math.abs(x + y - 1), Math.abs(Math.hypot(x - 0.5, y - 0.5) - 0.36), Math.abs(x - 0.5)].some(d => d < 0.02) ? 1 : 0,
  blocks: (x, y) => x > 0.12 && x < 0.55 && y > 0.12 && y < 0.62 ? 0.9 : x > 0.45 && x < 0.88 && y > 0.5 && y < 0.88 ? 0.5 : 0,
};
const halved = p => { const n = Math.sqrt(p.length), m = n / 2; return Float32Array.from({ length: m * m }, (_, i) => { const at = Math.floor(i / m) * 2 * n + i % m * 2; return (p[at] + p[at + 1] + p[at + n] + p[at + n + 1]) / 4; }); };
const doubled = p => { // smoothly, between the four nearest cells
  const n = Math.sqrt(p.length), at = (r, c) => p[clamp(r, 0, n - 1) * n + clamp(c, 0, n - 1)];
  return Float32Array.from({ length: 4 * n * n }, (_, i) => {
    const y = (Math.floor(i / 2 / n) + 0.5) / 2 - 0.5, x = (i % (2 * n) + 0.5) / 2 - 0.5, r = Math.floor(y), c = Math.floor(x);
    return lerp(lerp(at(r, c), at(r, c + 1), x - c), lerp(at(r + 1, c), at(r + 1, c + 1), x - c), y - r);
  });
};
function drawUN() {
  const c = document.getElementById('unetCanvas'), deep = control('unetDepth'), f = UN_PICTURES[control('unetPicture')], room = 30;
  const first = clamp(c.parentElement.clientWidth * 0.3, 96, 122), size = l => first * 0.74 ** l;
  c.logicalHeight = 30;
  for (let l = 0; l <= deep; l++) c.logicalHeight += size(l) + room;
  const { ctx, w } = setupCanvas('unetCanvas');
  const down = [Float32Array.from({ length: 1024 }, (_, i) => f((i % 32 + 0.5) / 32, (Math.floor(i / 32) + 0.5) / 32))];
  for (let l = 0; l < deep; l++) down.push(halved(down[l]));
  const up = [];
  up[deep] = down[deep];
  for (let l = deep - 1; l >= 0; l--) {
    const blurred = doubled(down[l + 1]), skip = !UN.cut.has(l);
    up[l] = doubled(up[l + 1]).map((v, i) => clamp(v + (skip ? down[l][i] - blurred[i] : 0), 0, 1));
  }
  const left = 12 + first / 2, right = w - 12 - first / 2;
  let y = 30;
  UN.rows = [];
  write(ctx, 'In', left, 18, TEXT(), 'center', 600);
  write(ctx, 'Out', right, 18, TEXT(), 'center', 600);
  const arrow = (points, color, dash) => {
    strokeLine(ctx, points, color, 2, dash);
    const [[ax, ay], [bx, by]] = points.slice(-2), a = Math.atan2(by - ay, bx - ax);
    strokeLine(ctx, [[bx - 8 * Math.cos(a - 0.5), by - 8 * Math.sin(a - 0.5)], [bx, by], [bx - 8 * Math.cos(a + 0.5), by - 8 * Math.sin(a + 0.5)]], color);
  };
  for (let l = 0; l <= deep; l++) {
    const d = size(l), n = 32 / 2 ** l, last = l === deep, mid = y + d / 2;
    if (last) {
      picture(ctx, down[l], w / 2 - d / 2, y, d);
      frame(ctx, w / 2 - d / 2, y, d);
      write(ctx, `${n} × ${n}`, w / 2, y + d + 16, MUTED(), 'center');
      const from = UN.rows[l - 1].bottom + 4;
      arrow([[left, from], [left, mid], [w / 2 - d / 2 - 6, mid]], MUTED());
      arrow([[w / 2 + d / 2 + 6, mid], [right, mid], [right, from + 16]], MUTED());
    } else {
      [[left, down[l]], [right, up[l]]].forEach(([x, p]) => { picture(ctx, p, x - d / 2, y, d); frame(ctx, x - d / 2, y, d); });
      const on = !UN.cut.has(l), color = on ? GREEN : MUTED(), a = left + d / 2 + 6, b = right - d / 2 - 6;
      arrow([[a, mid], [b, mid]], color, on ? [] : [4, 5]);
      write(ctx, on ? 'skip' : 'cut', (a + b) / 2, mid - 8, color, 'center', 600);
      write(ctx, `${n} × ${n}`, (a + b) / 2, mid + 18, MUTED(), 'center');
      if (l) { // from the level above, and back up to it
        const above = UN.rows[l - 1].bottom + 4;
        arrow([[left, above], [left, y - 4]], MUTED());
        arrow([[right, y - 4], [right, above]], MUTED());
      }
      UN.rows.push({ l, top: y, bottom: y + d });
    }
    y += d + room;
  }
  const flat = mean([...down[0]]), miss = down[0].reduce((t, v, i) => t + (v - up[0][i]) ** 2, 0), all = down[0].reduce((t, v) => t + (v - flat) ** 2, 0);
  setText('unetKept', percent(clamp(1 - miss / all, 0, 1)));
  setText('unetSmall', `${4 ** (5 - deep)} of 1,024`);
  document.getElementById('unetSkips').checked = !Array.from({ length: deep }, (_, l) => UN.cut.has(l)).some(Boolean);
  onTap('unetCanvas', (px, py) => {
    const row = UN.rows.find(r => py > r.top && py < r.bottom);
    if (!row) return;
    if (!UN.cut.delete(row.l)) UN.cut.add(row.l);
    drawUN();
  });
}
ENGINE.unetSkips = on => { UN.cut = new Set(on ? [] : [0, 1, 2, 3]); drawUN(); };


/* ═══ Sequence to sequence ═══ */

const SQ = { digits: [5, 2, 8, 1, 9, 3, 7] };
const hot = i => Float32Array.from({ length: 14 }, (_, k) => k === i ? 1 : 0); // 0–9, the end mark, a start mark for each task
const joined = (a, b) => Float32Array.of(...a, ...b);
/* One step of the recurrent network: two gates decide what to keep and what to take in. */
function recur(w, state, input) {
  const a = layer(w, joined(input, state)), n = state.length;
  return state.map((v, i) => { const z = squash(a[i]); return (1 - z) * v + z * Math.tanh(a[2 * n + i] * squash(a[n + i])); });
}
function translate(net, digits, task) {
  const size = MODELS.seq.hidden, states = [];
  let state = new Float32Array(size), context = new Float32Array(size), last = 11 + task;
  digits.forEach(d => states.push(state = recur(net.enc, state, hot(d))));
  const keys = net.look && states.map(s => layer(net.look, s)), said = [], looks = [];
  while (said.length <= MODELS.seq.longest) {
    state = recur(net.dec, state, joined(hot(last), context));
    if (keys) {
      const weights = softmax(keys.map(k => dotted(k, state)));
      context = context.map((_, i) => weights.reduce((s, v, j) => s + v * states[j][i], 0));
      looks.push(weights);
    }
    const out = layer(net.out, joined(state, context));
    last = out.indexOf(Math.max(...out));
    if (last === 10) break;
    said.push(last);
  }
  return { said, looks };
}
function drawSQ() {
  const c = document.getElementById('seqCanvas');
  c.logicalHeight = c.parentElement.clientWidth < 620 ? 590 : 410;
  const { ctx, w, h } = setupCanvas('seqCanvas'), task = control('seqTask'), { digits } = SQ, which = MODELS.seq.tasks.indexOf(task);
  const right = task === 'reverse' ? [...digits].reverse() : task === 'sort' ? [...digits].sort((a, b) => a - b) : digits;
  const { said, looks } = translate(MODELS.seq.with, digits, which), without = translate(MODELS.seq.without, digits, which).said;
  const wide = w >= 620, box = wide ? w * 0.5 : w, n = Math.max(1, digits.length), one = Math.min(34, (box - 70) / n), left = 56, top = 52;
  write(ctx, 'Where it looks for each digit it writes', 12, 16, TEXT(), 'left', 600);
  write(ctx, 'reads', left - 10, top - 10, MUTED(), 'right');
  digits.forEach((d, j) => write(ctx, d, left + (j + 0.5) * one, top - 10, TEXT(), 'center', 700));
  if (said.length) write(ctx, 'writes', 2, top + 0.5 * one + 4, MUTED());
  said.forEach((d, i) => {
    write(ctx, d, left - 6, top + (i + 0.5) * one + 4, d === right[i] ? GREEN : RED, 'right', 700);
    digits.forEach((_, j) => { ctx.fillStyle = tint(BLUE, 0.05 + 0.95 * looks[i][j]); ctx.fillRect(left + j * one, top + i * one, one - 2, one - 2); });
  });
  const chart = wide ? { left: w * 0.5 + 44, top: 52, width: w * 0.5 - 60, tall: 300 } : { left: 44, top: h - 178, width: w - 60, tall: 130 };
  const p = panel(ctx, chart, [2, MODELS.seq.longest], [0, 1], { title: 'Whole answer right', yTicks: v => percent(v), xName: 'Digits in the sequence' });
  const lines = [['with', BLUE], ['without', ORANGE]];
  lines.forEach(([name, color]) => strokeLine(ctx, MODELS.seq.right[name][which].map((v, i) => [p.X(i + 2), p.Y(v)]), color, 2.5));
  drawLegend(ctx, chart.left + chart.width - 142, chart.top - 12, [['attention', BLUE], ['none', ORANGE]]);
  const mark = said => said.join(' ') + (said.join() === right.join() ? ' ✓' : ' ✗');
  setText('seqWith', mark(said));
  setText('seqWithout', mark(without));
}
function sqRead() { // the digits typed, ten at most
  const typed = control('seqDigits').replace(/\D/g, '').slice(0, 10);
  if (!typed) return;
  SQ.digits = [...typed].map(Number);
  drawSQ();
}
function sqShow(digits, task) {
  SQ.digits = digits;
  setControl('seqDigits', digits.join(' '));
  if (task) setControl('seqTask', task);
  drawSQ();
}
ENGINE.newSeq = () => sqShow(Array.from({ length: 5 + Math.floor(Math.random() * 6) }, () => Math.floor(Math.random() * 10)));


/* ═══ GAN ═══ */

/* Two small networks with one number in and one out, trained against each other. */
const GAN = { rounds: 0, most: 1600 };
const REAL = {
  one: { draw: () => 1.2 + 0.5 * gauss(), shape: x => Math.exp(-0.5 * ((x - 1.2) / 0.5) ** 2) / 1.2533 },
  two: { draw: () => (Math.random() < 0.5 ? -1.5 : 1.5) + 0.4 * gauss(), shape: x => (Math.exp(-0.5 * ((x + 1.5) / 0.4) ** 2) + Math.exp(-0.5 * ((x - 1.5) / 0.4) ** 2)) / 2.0053 },
  flat: { draw: () => -2 + 4 * Math.random(), shape: x => Math.abs(x) <= 2 ? 0.25 : 0 },
};
/* Layers of tanh units and a plain one at the end; each weight keeps its slope
   and the two running averages that Adam steers by. */
function smallNet(...sizes) {
  return { steps: 0, layers: sizes.slice(1).map((n, l) => {
    const m = sizes[l] + 1, w = Float64Array.from({ length: n * m }, (_, i) => gauss() * (i % m === m - 1 ? 1 : 1.2 / Math.sqrt(m - 1)));
    return { n, m, w, slope: new Float64Array(n * m), drift: new Float64Array(n * m), size: new Float64Array(n * m) };
  }) };
}
function forward(net, x) {
  return net.layers.reduce((seen, { n, m, w }, l) => {
    const a = seen[l], out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let s = w[i * m + m - 1];
      for (let j = 0; j < m - 1; j++) s += w[i * m + j] * a[j];
      out[i] = l < net.layers.length - 1 ? Math.tanh(s) : s;
    }
    seen.push(out);
    return seen;
  }, [[x]]);
}
const answer = (net, x) => forward(net, x)[net.layers.length][0];
/* Back through the net from the slope at its output; gives the slope at its input. */
function backward(net, seen, slope, learn = true) {
  let d = [slope];
  for (let l = net.layers.length - 1; l >= 0; l--) {
    const { n, m, w, slope: total } = net.layers[l], a = seen[l], out = seen[l + 1], before = new Float64Array(m - 1);
    for (let i = 0; i < n; i++) {
      const di = l < net.layers.length - 1 ? d[i] * (1 - out[i] * out[i]) : d[i];
      for (let j = 0; j < m - 1; j++) { before[j] += di * w[i * m + j]; if (learn) total[i * m + j] += di * a[j]; }
      if (learn) total[i * m + m - 1] += di;
    }
    d = before;
  }
  return d[0];
}
function adamStep(net, rate, batch) {
  net.steps++;
  const a = 1 - 0.5 ** net.steps, b = 1 - 0.99 ** net.steps;
  net.layers.forEach(({ w, slope, drift, size }) => {
    for (let i = 0; i < w.length; i++) {
      const g = slope[i] / batch;
      slope[i] = 0;
      drift[i] = 0.5 * drift[i] + 0.5 * g;
      size[i] = 0.99 * size[i] + 0.01 * g * g;
      w[i] -= rate * drift[i] / a / (Math.sqrt(size[i] / b) + 1e-8);
    }
  });
}
/* One round: the discriminator learns from 64 real and 64 made-up numbers, then
   the generator from what the discriminator says of 64 more. Both see a little
   blur at first, and both slow down in the second half, or they never settle. */
function ganRound() {
  const { maker, judge } = GAN, real = REAL[control('ganReal')].draw, batch = 64, part = Math.min(1, ++GAN.rounds / GAN.most);
  const blur = 0.4 * (1 - part), pace = Math.min(1, 1 - 0.9 * (2 * part - 1));
  for (let i = 0; i < batch; i++) {
    [[real(), 1], [answer(maker, gauss()), 0]].forEach(([x, truth]) => {
      const seen = forward(judge, x + blur * gauss());
      backward(judge, seen, squash(seen[3][0]) - truth);
    });
  }
  adamStep(judge, 0.005 * pace, 2 * batch);
  for (let i = 0; i < batch; i++) {
    const made = forward(maker, gauss()), seen = forward(judge, made[3][0] + blur * gauss());
    backward(maker, made, backward(judge, seen, squash(seen[3][0]) - 1, false));
  }
  adamStep(maker, 0.0015 * pace, batch);
}
function ganMeasure() {
  const { maker, judge } = GAN, real = REAL[control('ganReal')].draw, n = 1500;
  GAN.made = Array.from({ length: n }, () => answer(maker, gauss()));
  GAN.right = (GAN.made.filter(x => answer(judge, x) < 0).length + Array.from({ length: n }, real).filter(x => answer(judge, x) > 0).length) / (2 * n);
  GAN.past.push([GAN.rounds, GAN.right]);
}
ENGINE.newGan = () => {
  GAN.maker = smallNet(1, 12, 12, 1);
  GAN.judge = smallNet(1, 12, 12, 1);
  const last = GAN.maker.layers[2]; // starts far from the real numbers, in a narrow heap
  last.w.forEach((v, i) => { last.w[i] = i === last.m - 1 ? -3 : v * 0.3; });
  Object.assign(GAN, { rounds: 0, past: [] });
  ganMeasure();
  drawGAN();
  ganTrain();
};
function ganTrain() {
  const go = n => { for (let i = 0; i < n && GAN.rounds < GAN.most; i++) ganRound(); ganMeasure(); drawGAN(); return GAN.rounds < GAN.most; };
  if (still()) go(GAN.most); else run('gan', () => go(8));
}
function drawGAN() {
  const s = setupCanvas('ganCanvas');
  if (!s) return;
  const { ctx, w, h } = s, real = REAL[control('ganReal')], lo = -4, hi = 4, bins = 64, step = (hi - lo) / bins, tall = h - 236;
  const heap = new Array(bins).fill(0);
  GAN.made.forEach(x => { const i = Math.floor((x - lo) / step); if (i >= 0 && i < bins) heap[i] += 1 / GAN.made.length / step; });
  const p = panel(ctx, { left: 12, top: 40, width: w - 24, tall }, [lo, hi], [0, 1.05]);
  drawLegend(ctx, 12, 18, [['made up', PURPLE], ['real', GREEN], ['called real', ORANGE]]);
  ctx.fillStyle = tint(PURPLE, 0.55);
  heap.forEach((v, i) => { const y = p.Y(Math.min(v, 1.05)); ctx.fillRect(p.X(lo + i * step), y, p.X(lo + step) - p.left - 1, p.bottom - y); });
  curve(p, real.shape, GREEN, { width: 2.5 });
  curve(p, x => squash(answer(GAN.judge, x)), ORANGE, { dash: [5, 4] });
  const q = panel(ctx, { left: 46, top: h - 130, width: w - 62, tall: 84 }, [0, GAN.most], [0.4, 1], { title: 'How often the discriminator is right', yTicks: v => percent(v), xName: 'Rounds' });
  strokeLine(ctx, [[q.left, q.Y(0.5)], [q.left + q.width, q.Y(0.5)]], RED, 1.5, [4, 4]);
  strokeLine(ctx, GAN.past.map(([r, v]) => [q.X(r), q.Y(Math.max(v, 0.4))]), ORANGE, 2);
  setText('ganRounds', GAN.rounds.toLocaleString('en-US'));
  setText('ganRight', percent(GAN.right));
  const left = GAN.made.filter(x => x < 0).length / GAN.made.length, done = GAN.rounds >= GAN.most;
  setText('ganNote', control('ganReal') === 'two' && done && Math.min(left, 1 - left) < 0.05
    ? 'The generator has settled on one of the two hills and left the other out. That is called mode collapse. The discriminator knows the empty hill, so it is still right about three times in four.'
    : done && GAN.right < 0.6 ? 'The made-up numbers now fall where the real ones do, and the discriminator does little better than a coin toss.' : '');
}


/* ═══ Diffusion ═══ */

/* The data are 300 points, so the best possible answer to "where did this noisy
   point come from?" can be written down: an average of the points, each counted
   by how likely it is. No network has to learn it. */
const DF = { steps: 60, points: 300, playing: false };
const DF_SHAPES = {
  moons: u => { const a = Math.PI * u * 2; return u < 0.5 ? [Math.cos(a) - 0.5, Math.sin(a) - 0.25] : [0.5 - Math.cos(a - Math.PI), 0.25 - Math.sin(a - Math.PI)]; },
  spiral: u => { const a = 1 + 10 * Math.sqrt(u); return [a / 9 * Math.cos(a), a / 9 * Math.sin(a)]; },
  grid: u => { const k = Math.floor(u * 9); return [k % 3 - 1, Math.floor(k / 3) - 1]; },
  ring: u => [1.1 * Math.cos(2 * Math.PI * u), 1.1 * Math.sin(2 * Math.PI * u)],
};
const dfKept = t => Math.cos(t / DF.steps * Math.PI / 2 * 0.985) ** 2; // the share of the picture left at step t
ENGINE.newDiff = () => {
  const width = 0.05;
  DF.data = Array.from({ length: DF.points }, (_, i) => DF_SHAPES[control('diffShape')]((i + 0.5) / DF.points).map(v => v + width * gauss()));
  DF.noise = DF.data.map(() => [gauss(), gauss()]);
  let now = DF.data.map(() => [gauss(), gauss()]);
  DF.back = [];
  for (let t = DF.steps; t >= 0; t--) { // from pure noise, one step at a time
    DF.back[t] = now;
    if (!t) break;
    const kept = dfKept(t), next = dfKept(t - 1), a = Math.sqrt(kept), spread = kept * width ** 2 + 1 - kept, pull = a * width ** 2 / spread;
    now = now.map(([x, y]) => {
      let sum = 0, gx = 0, gy = 0, near = Infinity;
      const far = DF.data.map(([dx, dy]) => { const d = (x - a * dx) ** 2 + (y - a * dy) ** 2; near = Math.min(near, d); return d; });
      far.forEach((d, i) => {
        const v = Math.exp(-(d - near) / 2 / spread), [dx, dy] = DF.data[i];
        sum += v; gx += v * (dx + pull * (x - a * dx)); gy += v * (dy + pull * (y - a * dy));
      });
      return [[x, gx / sum], [y, gy / sum]].map(([v, guess]) => Math.sqrt(next) * guess + Math.sqrt(1 - next) * (v - a * guess) / Math.sqrt(1 - kept));
    });
  }
  drawDF();
};
function drawDF() {
  const c = document.getElementById('diffCanvas'), room = c.parentElement.clientWidth, wide = room >= 560;
  const side = wide ? Math.min(380, (room - 20) / 2) : 210;
  c.logicalHeight = wide ? side + 26 : side * 2 + 60;
  const { ctx, w } = setupCanvas('diffCanvas'), t = control('diffT'), kept = dfKept(t);
  const scatter = (points, x, y, title, color) => {
    write(ctx, title, x + 10, y - 10, TEXT(), 'left', 600);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, wide ? (w - 20) / 2 : w - 2, side); ctx.clip();
    const cx = x + (wide ? (w - 20) / 4 : w / 2), one = side / 5.4;
    points.forEach(([a, b]) => dot(ctx, cx + a * one, y + side / 2 - b * one, tint(color, 0.75), 3));
    ctx.restore();
    frame(ctx, x, y, wide ? (w - 20) / 2 : w - 2, side);
  };
  scatter(DF.data.map((d, i) => d.map((v, k) => Math.sqrt(kept) * v + Math.sqrt(1 - kept) * DF.noise[i][k])), 1, 24, 'Data, with noise added', BLUE);
  scatter(DF.back[t], wide ? w / 2 + 9 : 1, wide ? 24 : side + 54, 'Pure noise, with noise removed', PURPLE);
  setText('diffKept', percent(kept));
  setText('diffNoise', percent(1 - kept));
}
ENGINE.playDiff = () => {
  let t = DF.steps;
  run('diffusion', () => { setControl('diffT', Math.round(t)); drawDF(); t -= still() ? DF.steps : 0.4; return t > -0.4; });
};


/* ═══ Residual networks ═══ */

/* A network of random weights, as before training: 24 units in each layer. The
   slope of the output is sent back through it, with and without skips. */
const RN = { size: 24, most: 60 };
ENGINE.newRes = () => {
  const n = RN.size;
  RN.weights = Array.from({ length: RN.most }, () => Float64Array.from({ length: n * n }, () => gauss() / Math.sqrt(n)));
  RN.inputs = Array.from({ length: 6 }, () => Float64Array.from({ length: n }, gauss));
  RN.end = RN.inputs.map(() => { const g = Float64Array.from({ length: n }, gauss), size = Math.hypot(...g); return g.map(v => v / size); });
  drawRN();
};
function resSlopes(deep, gain, bend, skip) { // how large the slope still is at each layer, on average
  const n = RN.size, f = bend === 'relu' ? v => Math.max(0, v) : Math.tanh, slopeOf = bend === 'relu' ? a => a > 0 ? 1 : 0 : a => 1 - a * a;
  const sizes = new Array(deep + 1).fill(0);
  RN.inputs.forEach((input, k) => {
    let h = input;
    const outs = [];
    for (let l = 0; l < deep; l++) {
      const W = RN.weights[l], a = new Float64Array(n);
      for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += W[i * n + j] * h[j]; a[i] = f(s * gain); }
      outs.push(a);
      h = skip ? a.map((v, i) => v + h[i]) : a;
    }
    let g = RN.end[k];
    sizes[deep] += 1 / RN.inputs.length;
    for (let l = deep - 1; l >= 0; l--) {
      const W = RN.weights[l], back = new Float64Array(n);
      for (let i = 0; i < n; i++) { const d = g[i] * slopeOf(outs[l][i]) * gain; if (d) for (let j = 0; j < n; j++) back[j] += d * W[i * n + j]; }
      g = skip ? back.map((v, i) => v + g[i]) : back;
      sizes[l] += Math.hypot(...g) / RN.inputs.length;
    }
  });
  return sizes;
}
const raised = n => `10${n < 0 ? '⁻' : ''}${[...String(Math.abs(n))].map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')}`;
const times = v => v >= 1e6 || v <= 1e-6 ? `about ${raised(Math.round(Math.log10(v)))}` : v >= 0.095 ? v.toLocaleString('en-US', { maximumFractionDigits: v < 10 ? 1 : 0 }) : `1/${Math.round(1 / v).toLocaleString('en-US')}`;
function drawRN() {
  const s = setupCanvas('resCanvas');
  if (!s) return;
  const { ctx, w, h } = s, deep = control('resDepth'), gain = control('resGain'), bend = control('resBend');
  const plain = resSlopes(deep, gain, bend, false), skip = resSlopes(deep, gain, bend, true);
  const logs = [...plain, ...skip].map(v => Math.log10(Math.max(v, 1e-90))), lo = Math.min(-2, Math.floor(Math.min(...logs))), hi = Math.max(2, Math.ceil(Math.max(...logs)));
  const name = v => !Number.isInteger(v) ? '' : Math.abs(v) > 3 ? raised(v) : v >= 0 ? (10 ** v).toLocaleString('en-US') : `1/${(10 ** -v).toLocaleString('en-US')}`;
  const p = panel(ctx, { left: 58, top: 44, width: w - 76, tall: h - 100 }, [0, deep], [lo, hi], { yTicks: name, xName: 'Layer: input on the left, output on the right' });
  drawLegend(ctx, 58, 20, [['with skips', GREEN], ['without', RED]]);
  [[plain, RED], [skip, GREEN]].forEach(([v, color]) => strokeLine(ctx, v.map((g, l) => [p.X(l), p.Y(Math.log10(Math.max(g, 1e-90)))]), color, 2.5));
  setText('resPlain', times(plain[0]));
  setText('resSkip', times(skip[0]));
}


/* ═══ Embeddings ═══ */

const EM = { chosen: 'volatility' };
const PARTS = ['Machine learning', 'Language models', 'Statistics', 'Markets', 'Time series', 'MLOps'];
function emNear() { // how alike two words' numbers are: the cosine of the angle between them
  if (EM.near) return EM.near;
  const n = MODELS.words.words.length, list = unpack(MODELS.words.near), near = Array.from({ length: n }, () => new Array(n).fill(1));
  let k = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) near[i][j] = near[j][i] = list[k++];
  return EM.near = near;
}
function drawEM() {
  const s = setupCanvas('embCanvas');
  if (!s) return;
  const { ctx, w, h } = s, { words, at, home } = MODELS.words, i = words.indexOf(EM.chosen), row = emNear()[i], short = w < 560;
  const spot = EM.spot = at.map(([x, y]) => [34 + x * (w - 68), 26 + y * (h - (short ? 96 : 70))]);
  const near = row.map((v, j) => [v, j]).filter(([, j]) => j !== i).sort((a, b) => b[0] - a[0]).slice(0, control('embK'));
  near.forEach(([v, j]) => strokeLine(ctx, [spot[i], spot[j]], tint(TEXT(), 0.25 + v / 2), 1 + 3 * v));
  spot.forEach(([x, y], j) => dot(ctx, x, y, COLORS[home[j]], j === i ? 7 : 4.5));
  // Names where there is room: the chosen word and its neighbours first
  const taken = [], order = [i, ...near.map(q => q[1]), ...words.keys()];
  new Set(order).forEach(j => {
    const [x, y] = spot[j], first = j === i || near.some(q => q[1] === j);
    ctx.font = `${first ? 700 : 400} 12px ${SANS()}`;
    const wide = ctx.measureText(words[j]).width, box = [clamp(x - wide / 2, 2, w - wide - 2), y - 21, wide, 14];
    const below = [box[0], y + 7, wide, 14], free = b => !taken.some(o => b[0] < o[0] + o[2] + 4 && o[0] < b[0] + b[2] + 4 && b[1] < o[1] + o[3] && o[1] < b[1] + b[3]);
    const place = [box, below].find(b => free(b) && (first || !spot.some(([a, c]) => a > b[0] - 4 && a < b[0] + b[2] + 4 && c > b[1] - 1 && c < b[1] + b[3] + 1)));
    if (!place) return;
    taken.push(place);
    write(ctx, words[j], place[0], place[1] + 11, first ? TEXT() : MUTED(), 'left', first ? 700 : 400);
  });
  let x = 4, y = h - (short ? 26 : 10);
  PARTS.forEach((name, k) => {
    ctx.font = `12px ${SANS()}`;
    const wide = ctx.measureText(name).width + 30;
    if (x + wide > w) { x = 4; y += 17; }
    dot(ctx, x + 5, y - 4, COLORS[k], 4.5);
    write(ctx, name, x + 14, y, MUTED());
    x += wide;
  });
  setText('embNote', `Nearest to “${words[i]}”: ${near.map(([v, j]) => `${words[j]} ${number(v)}`).join(', ')}.`);
  onTap('embCanvas', (px, py) => {
    const far = EM.spot.map(([a, b]) => Math.hypot(a - px, b - py)), best = Math.min(...far);
    if (best < 40) { EM.chosen = words[far.indexOf(best)]; drawEM(); }
  });
}
const emPick = (word, k) => () => { EM.chosen = word; if (k) setControl('embK', k); drawEM(); };


/* ═══ Kalman filter ═══ */

const KF = { days: 140 };
KF.truth = Array.from({ length: KF.days }, (_, t) => 4 * Math.sin(t / 22) + (t > 80 ? 3 : 0) + 0.5 * Math.sin(t / 5));
KF.sensor = 2; // the sensor's real spread: its variance is 4
ENGINE.newKal = () => { KF.luck = KF.truth.map(gauss); drawKF(); };
function kalmanTrack(measured, Q, R) { // the state is expected to stay where it is, give or take Q
  let x = measured[0], P = R;
  return measured.map(z => {
    P += Q;
    const K = P / (P + R);
    x += K * (z - x);
    P *= 1 - K;
    return { x, K, P };
  });
}
const offBy = (a, b) => Math.sqrt(mean(a.map((v, i) => (v - b[i]) ** 2)));
function drawKF() {
  const s = setupCanvas('kalTrack');
  if (!s) return;
  const { ctx, w, h } = s, measured = KF.truth.map((v, i) => v + KF.sensor * KF.luck[i]);
  const run = kalmanTrack(measured, control('kalQ'), control('kalR')), xs = run.map(r => r.x);
  const p = panel(ctx, { left: 34, top: 40, width: w - 46, tall: h - 230 }, [0, KF.days], [Math.min(...measured) - 0.5, Math.max(...measured) + 0.5], { yTicks: true, xName: 'Step' });
  drawLegend(ctx, 34, 18, [['truth', GREEN], ['sensor', ORANGE], ['filter', BLUE]]);
  measured.forEach((v, i) => dot(ctx, p.X(i), p.Y(v), tint(ORANGE, 0.75), 2.2));
  strokeLine(ctx, KF.truth.map((v, i) => [p.X(i), p.Y(v)]), GREEN, 2);
  strokeLine(ctx, xs.map((v, i) => [p.X(i), p.Y(v)]), BLUE, 2.5);
  const half = (w - 24) / 2, first = 30;
  [['K', 'Gain (K)', 1, BLUE, 0], ['P', 'Uncertainty (P)', Math.max(...run.map(r => r.P)) * 1.1, PURPLE, half]].forEach(([key, title, most, color, dx]) => {
    const q = panel(ctx, { left: 42 + dx, top: h - 116, width: half - 42, tall: 84 }, [0, first], [0, most], { title, yTicks: true });
    strokeLine(ctx, run.slice(0, first + 1).map((r, i) => [q.X(i), q.Y(r[key])]), color, 2.5);
  });
  setText('kalSensor', number(offBy(measured, KF.truth)));
  setText('kalFilter', number(offBy(xs, KF.truth)));
  setText('kalGain', number(run.at(-1).K));
}
function drawKG() {
  const s = setupCanvas('kalGainPic');
  if (!s) return;
  const { ctx, w } = s, K = control('kalK'), guess = 4.2, z = 9.4, x = guess + K * (z - guess), y = 74;
  const p = panel(ctx, { left: 24, top: y, width: w - 48, tall: 1 }, [2, 12], [0, 1]);
  strokeLine(ctx, [[p.X(guess), y], [p.X(z), y]], tint(BLUE, 0.35), 6);
  [[guess, 'predicted', PURPLE], [z, 'measured', ORANGE]].forEach(([v, name, color]) => {
    strokeLine(ctx, [[p.X(v), y], [p.X(v), y - 26]], color);
    dot(ctx, p.X(v), y, color, 5);
    write(ctx, `${name} ${number(v, 1)}`, p.X(v), y - 34, color, 'center', 600);
  });
  dot(ctx, p.X(x), y, BLUE, 8);
  write(ctx, `new estimate ${number(x, 1)}`, p.X(x), y + 44, BLUE, 'center', 600);
}
function drawKM2() { // two temperatures that pull at each other: the gain once it has settled
  const s = setupCanvas('kalTwo');
  if (!s) return;
  const { ctx, w } = s, c = control('kalCouple'), q = control('kalQ2'), r = control('kalR2');
  const times2 = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]];
  const A = [1 - c, c, c, 1 - c]; // its own mirror image, so A P Aᵀ = A P A
  let P = [1, 0, 0, 1], K = P;
  for (let i = 0; i < 400; i++) {
    const M = times2(times2(A, P), A).map((v, k) => v + (k % 3 ? 0 : q)), S = M.map((v, k) => v + (k % 3 ? 0 : r)), det = S[0] * S[3] - S[1] * S[2];
    K = times2(M, [S[3] / det, -S[1] / det, -S[2] / det, S[0] / det]);
    P = times2([1 - K[0], -K[1], -K[2], 1 - K[3]], M);
  }
  const side = Math.min(74, (w / 2 - 84) / 2), names = ['core', 'surface'];
  [[A, 'A: next from now', 0], [K, 'K: estimate from sensor', w / 2]].forEach(([m, title, x]) => {
    write(ctx, title, x + 2, 16, TEXT(), 'left', 600);
    names.forEach((name, i) => {
      write(ctx, name, x + 62 + (i + 0.5) * side, 42, MUTED(), 'center');
      write(ctx, name, x + 54, 50 + (i + 0.5) * side + 4, MUTED(), 'right');
    });
    m.forEach((v, k) => {
      const left = x + 62 + k % 2 * side, top = 50 + Math.floor(k / 2) * side;
      ctx.fillStyle = tint(BLUE, 0.05 + 0.45 * v);
      ctx.fillRect(left, top, side - 2, side - 2);
      write(ctx, number(v), left + side / 2 - 1, top + side / 2 + 4, TEXT(), 'center', 600);
    });
  });
}


/* ═══ Neural network, neuron by neuron ═══ */

const NN = { probe: [0.45, 0.45], chosen: 0, epochs: 0 }; // chosen: a hidden neuron, or −1 for the output
const BENDS = {
  tanh: { f: Math.tanh, slope: a => 1 - a * a, name: 'tanh' },
  sigmoid: { f: squash, slope: a => a * (1 - a), name: 'σ' },
  relu: { f: z => Math.max(0, z), slope: a => a > 0 ? 1 : 0, name: 'ReLU' },
};
const NN_DATA = {
  circle: (x, y) => x * x + y * y < 0.5,
  xor: (x, y) => x * y > 0,
  spiral: (x, y) => Math.sin(3.2 * Math.PI * Math.hypot(x, y) + Math.atan2(y, x)) > 0,
  linear: (x, y) => 0.8 * x + y > 0,
};
function nnStart() { // the points and the first weights: kept while the sliders move
  const places = NN.places ||= Array.from({ length: 160 }, () => [Math.random() * 2 - 1, Math.random() * 2 - 1]);
  NN.luck ||= Array.from({ length: 6 }, () => Array.from({ length: 4 }, () => Math.random() * 2 - 1));
  NN.data = places.map(x => ({ x, y: NN_DATA[control('nnData')](...x) ? 1 : 0 }));
  NN.hidden = NN.luck.slice(0, control('nnHidden')).map(([a, b, bias, out]) => ({ w: [1.4 * a, 1.4 * b], b: 0.4 * bias, out: 1.4 * out }));
  Object.assign(NN, { bias: 0, epochs: 0, chosen: Math.min(NN.chosen, NN.hidden.length - 1) });
  nnSlopes();
}
function nnThrough(x) {
  const { f } = BENDS[control('nnBend')];
  let z = NN.bias;
  const units = NN.hidden.map(u => { const sum = u.w[0] * x[0] + u.w[1] * x[1] + u.b, a = f(sum); z += u.out * a; return { z: sum, a }; });
  return { units, z, p: squash(z) };
}
function nnSlopes() { // the slope of the loss for every weight, and the loss itself
  const { f, slope } = BENDS[control('nnBend')], units = NN.hidden, count = NN.data.length, sent = new Float64Array(units.length);
  const g = units.map(() => ({ w: [0, 0], b: 0, out: 0 }));
  let bias = 0, loss = 0, right = 0;
  for (const { x, y } of NN.data) {
    let z = NN.bias;
    for (let i = 0; i < units.length; i++) { const u = units[i]; sent[i] = f(u.w[0] * x[0] + u.w[1] * x[1] + u.b); z += u.out * sent[i]; }
    const p = squash(z), d = (p - y) / count;
    loss -= Math.log(clamp(y ? p : 1 - p, 1e-9, 1)) / count;
    if ((p > 0.5) === !!y) right++;
    bias += d;
    for (let i = 0; i < units.length; i++) {
      const back = d * units[i].out * slope(sent[i]);
      g[i].out += d * sent[i]; g[i].b += back; g[i].w[0] += back * x[0]; g[i].w[1] += back * x[1];
    }
  }
  Object.assign(NN, { slopes: g, slopeBias: bias, loss, right: right / count });
}
function nnTrain(epochs) {
  const rate = control('nnRate');
  for (let e = 0; e < epochs; e++) {
    NN.hidden.forEach((u, i) => { const g = NN.slopes[i]; u.w[0] -= rate * g.w[0]; u.w[1] -= rate * g.w[1]; u.b -= rate * g.b; u.out -= rate * g.out; });
    NN.bias -= rate * NN.slopeBias;
    NN.epochs++;
    nnSlopes();
  }
}
function nnAgain() { nnStart(); nnTrain(1000); drawNN(); }
function drawNN() {
  drawNNNet();
  drawNNMap();
  nnInspect();
  setText('nnEpochs', NN.epochs.toLocaleString('en-US'));
  setText('nnLoss', number(NN.loss, 3));
  setText('nnRight', percent(NN.right));
}
function drawNNNet() {
  const s = setupCanvas('nnNet');
  if (!s) return;
  const { ctx, w, h } = s, seen = nnThrough(NN.probe), r = 18, showSlopes = document.getElementById('nnSlopes').checked;
  const X = [40, w / 2, w - 44], n = NN.hidden.length, Y = (i, of) => 66 + (h - 110) * (of === 1 ? 0.5 : i / (of - 1));
  const steepest = Math.max(1e-12, ...NN.slopes.flatMap(g => [...g.w, g.out]).map(Math.abs));
  const link = (x0, y0, x1, y1, weight, slope) => {
    if (showSlopes) strokeLine(ctx, [[x0, y0], [x1, y1]], tint(PURPLE, 0.15 + 0.85 * Math.abs(slope) / steepest), 0.5 + 6 * Math.abs(slope) / steepest, [5, 4]);
    else strokeLine(ctx, [[x0, y0], [x1, y1]], signColor(Math.sign(weight) * clamp(0.25 + Math.abs(weight) / 4, 0, 1)), clamp(Math.abs(weight) * 1.2, 0.5, 7));
  };
  NN.hidden.forEach((u, i) => {
    [0, 1].forEach(k => link(X[0], Y(k, 2), X[1], Y(i, n), u.w[k], NN.slopes[i].w[k]));
    link(X[1], Y(i, n), X[2], Y(0, 1), u.out, NN.slopes[i].out);
  });
  const node = (x, y, value, name, on) => {
    dot(ctx, x, y, SURFACE(), r);
    dot(ctx, x, y, signColor(clamp(value, -1, 1) * 0.4), r);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.strokeStyle = on ? RED : MUTED(); ctx.lineWidth = on ? 3 : 1; ctx.stroke();
    write(ctx, number(value), x, y + 4, TEXT(), 'center', 600);
    if (name) write(ctx, name, x, y - r - 6, MUTED(), 'center');
  };
  [0, 1].forEach(k => node(X[0], Y(k, 2), NN.probe[k], `x${'₁₂'[k]}`));
  seen.units.forEach((u, i) => node(X[1], Y(i, n), u.a, '', i === NN.chosen));
  node(X[2], Y(0, 1), seen.p, 'output', NN.chosen === -1);
  write(ctx, showSlopes ? 'Purple: the slope of each weight' : 'Blue: positive weight. Orange: negative.', w / 2, 16, MUTED(), 'center');
  onTap('nnNet', (px, py) => {
    const m = NN.hidden.length, i = NN.hidden.findIndex((_, k) => Math.hypot(px - X[1], py - Y(k, m)) < r + 6);
    if (i < 0 && Math.hypot(px - (w - 44), py - Y(0, 1)) > r + 8) return;
    NN.chosen = i;
    drawNN();
  });
}
function drawNNMap() {
  const s = setupCanvas('nnMap');
  if (!s) return;
  const { ctx, w, h } = s, X = v => (v + 1) / 2 * w, Y = v => (1 - v) / 2 * h;
  paintField(ctx, 0, 0, w, h, (u, v) => tint(mix(ORANGE, BLUE, nnThrough([u * 2 - 1, 1 - v * 2]).p), 0.38), 7);
  NN.data.forEach(({ x, y }) => { dot(ctx, X(x[0]), Y(x[1]), SURFACE(), 4.5); dot(ctx, X(x[0]), Y(x[1]), y ? BLUE : ORANGE, 3.5); });
  dot(ctx, X(NN.probe[0]), Y(NN.probe[1]), SURFACE(), 9);
  dot(ctx, X(NN.probe[0]), Y(NN.probe[1]), RED, 7);
  onTap('nnMap', (px, py) => { const box = document.getElementById('nnMap').getBoundingClientRect(); NN.probe = [px / box.width * 2 - 1, 1 - py / box.height * 2]; drawNN(); });
}
function nnInspect() {
  const seen = nnThrough(NN.probe), i = NN.chosen, out = i < 0, u = NN.hidden[i], bend = BENDS[control('nnBend')];
  const rows = out ? seen.units.map((q, k) => [`hidden ${k + 1}`, q.a, NN.hidden[k].out]) : NN.probe.map((v, k) => [`x${'₁₂'[k]}`, v, u.w[k]]);
  const z = out ? seen.z : seen.units[i].z, a = out ? seen.p : seen.units[i].a, bias = out ? NN.bias : u.b;
  document.getElementById('nnInspector').innerHTML = `<table class="lab-table"><thead><tr><th>From</th><th>Value</th><th>Weight</th><th>Value × weight</th></tr></thead><tbody>` +
    rows.map(([name, v, weight]) => `<tr><td>${name}</td><td>${number(v)}</td><td>${number(weight)}</td><td>${number(v * weight)}</td></tr>`).join('') +
    `<tr><td>bias</td><td></td><td></td><td>${number(bias)}</td></tr><tr class="is-chosen"><td>Sum (z)</td><td></td><td></td><td><strong>${number(z)}</strong></td></tr></tbody></table>`;
  setText('nnTitle', out ? 'The output neuron' : `Hidden neuron ${i + 1}`);
  setText('nnSends', out
    ? `σ squeezes ${number(z)} into ${number(a)}: the network says “blue” with ${percent(a)}.`
    : `${bend.name} turns ${number(z)} into ${number(a)}. That is all this neuron sends on.`);
  const s = setupCanvas('nnCurve');
  if (!s) return;
  const f = out ? squash : bend.f, most = f(0) === 0 && f(4) === 4 ? 4 : 1.15;
  const p = panel(s.ctx, { left: 34, top: 14, width: s.w - 46, tall: s.h - 54 }, [-4, 4], [f(-9) < -0.5 ? -1.15 : -0.1, most], { yTicks: true, xName: 'Sum (z)' });
  curve(p, f, MUTED(), { width: 2.5 });
  const x = clamp(z, -4, 4);
  strokeLine(s.ctx, [[p.X(x), p.bottom], [p.X(x), p.Y(f(x))]], RED, 1.5, [4, 4]);
  dot(s.ctx, p.X(x), p.Y(f(x)), RED, 6);
}
ENGINE.newNN = () => { NN.luck = null; NN.places = null; nnAgain(); };
ENGINE.watchNN = () => {
  nnStart();
  if (still()) nnTrain(1000);
  else run('mlp-deep', () => { nnTrain(NN.epochs < 60 ? 1 : 5); drawNN(); return NN.epochs < 1000; });
  drawNN();
};
ENGINE.moreNN = () => { nnTrain(1000); drawNN(); };


/* ── Opening an activity ── */
const DRAWS = {
  'cnn-filter'() { once('cnn', cnnHouse); drawCNN(); live(drawCNN, 'cnnFilter', 'cnnThen'); paintable('cnnInput', CNN.cells, 0, drawCNN); },
  'self-attention'() { drawATT(); onControl('attSentence', attSentence); live(drawATT, 'attHeat'); },
  autoencoder() { once('ae', aeExample); drawAE(); live(drawAE, 'aeSize'); },
  vae() { drawVAE(); live(drawVAE, 'vaeSigma'); },
  unet() { drawUN(); live(drawUN, 'unetPicture', 'unetDepth'); },
  seq2seq() { drawSQ(); live(drawSQ, 'seqTask'); onControl('seqDigits', sqRead); },
  gan() { once('gan', ENGINE.newGan); drawGAN(); if (GAN.rounds < GAN.most) ganTrain(); onControl('ganReal', ENGINE.newGan); },
  diffusion() { once('diff', ENGINE.newDiff); drawDF(); live(drawDF, 'diffT'); onControl('diffShape', ENGINE.newDiff); },
  residual() { once('res', ENGINE.newRes); drawRN(); live(drawRN, 'resDepth', 'resGain', 'resBend'); },
  embeddings() { drawEM(); live(drawEM, 'embK'); },
  kalman() {
    once('kal', ENGINE.newKal);
    drawKF(); drawKG(); drawKM2();
    live(drawKF, 'kalQ', 'kalR'); live(drawKG, 'kalK'); live(drawKM2, 'kalCouple', 'kalQ2', 'kalR2');
  },
  'mlp-deep'() { once('nn', nnAgain); drawNN(); live(nnAgain, 'nnData', 'nnBend', 'nnHidden', 'nnRate'); },
};

/* ── "Teach me" ── one act for each step in NARRATIONS. */
ENGINE.teachCNN = () => tour('cnn-filter', [
  () => { cnnHouse(); CNN.mark = [6, 1]; put({ cnnFilter: 'edge-v', cnnThen: 'all' }, drawCNN)(); },
  () => { CNN.mark = [8, 6]; drawCNN(); },
  put({ cnnFilter: 'edge-h' }, drawCNN),
  put({ cnnThen: 'relu' }, drawCNN),
  () => { CNN.mark = [4, 3]; put({ cnnThen: 'pool' }, drawCNN)(); },
]);
ENGINE.teachATT = () => tour('self-attention', [
  put({ attSentence: '0', attHeat: 0.3 }, attSentence), null,
  put({ attSentence: '1' }, attSentence),
  put({ attHeat: 2 }, attSentence),
  put({ attSentence: '2', attHeat: 0.3 }, attSentence),
]);
ENGINE.teachAE = () => tour('autoencoder', [
  () => { AE.next = 13; aeExample(); put({ aeSize: 16 }, drawAE)(); }, null,
  put({ aeSize: 3 }, drawAE), put({ aeSize: 32 }, drawAE),
  () => { AE.cells.fill(0); [2, 11].forEach(k => { for (let i = 2; i < 12; i++) AE.cells[k * 14 + i] = AE.cells[i * 14 + k] = 1; }); drawAE(); },
]);
ENGINE.teachVAE = () => tour('vae', [
  put({ vaeSigma: 0.1 }, drawVAE), () => vaeWalk([-1.6, 1.4], [1.6, -1.2]), null,
  put({ vaeSigma: 0.8 }, drawVAE), put({ vaeSigma: 0.1 }, drawVAE),
], 4500);
ENGINE.teachUN = () => tour('unet', [
  () => { UN.cut = new Set([0, 1, 2, 3]); put({ unetPicture: 'cells', unetDepth: 3 }, drawUN)(); }, null,
  () => { UN.cut.delete(0); drawUN(); }, () => { UN.cut.clear(); drawUN(); }, null,
]);
ENGINE.teachSQ = () => tour('seq2seq', [
  () => sqShow([5, 2, 8, 1, 9, 3, 7], 'reverse'), () => sqShow([5, 2, 8, 1, 9, 3, 7], 'copy'),
  () => sqShow([5, 2, 8, 1, 9, 3, 7], 'sort'), () => sqShow([4, 7, 1, 1, 8, 0, 3, 6, 2, 9], 'reverse'), null,
]);
ENGINE.teachGAN = () => tour('gan', [put({ ganReal: 'one' }, ENGINE.newGan), null, null, put({ ganReal: 'two' }, ENGINE.newGan), null], 5000);
ENGINE.teachDF = () => tour('diffusion', [
  put({ diffShape: 'moons', diffT: 0 }, ENGINE.newDiff), put({ diffT: 5 }, drawDF), put({ diffT: 60 }, drawDF), ENGINE.playDiff, null,
], 4500);
ENGINE.teachRN = () => tour('residual', [
  put({ resDepth: 30, resGain: 0.7, resBend: 'tanh' }, drawRN), put({ resDepth: 60 }, drawRN),
  put({ resDepth: 30, resGain: 1.4, resBend: 'relu' }, drawRN), null, put({ resGain: 0.2 }, drawRN),
]);
ENGINE.teachEM = () => tour('embeddings', [emPick('volatility', 3), emPick('attention'), emPick('p-value'), emPick('prior', 5), emPick('clusters')]);
ENGINE.teachKF = () => tour('kalman', [
  put({ kalQ: 0.3, kalR: 4 }, drawKF), put({ kalR: 30 }, drawKF), put({ kalQ: 4, kalR: 1 }, drawKF), put({ kalQ: 0.3, kalR: 4 }, drawKF),
  put({ kalK: 0.2 }, drawKG), put({ kalCouple: 0.4 }, drawKM2),
]);
ENGINE.teachNN = () => tour('mlp-deep', [
  () => { setControl('nnData', 'circle'); setControl('nnHidden', 4); document.getElementById('nnSlopes').checked = false; ENGINE.watchNN(); },
  null, () => { NN.chosen = 1; drawNN(); }, () => { NN.probe = [-0.8, 0.8]; drawNN(); },
  () => { document.getElementById('nnSlopes').checked = true; ENGINE.watchNN(); },
], 5000);
