/* ═══════════════════════════════════════════════════════════════
   MLOps & Production ML — Canvas 2D Visualizations
   25 interactive drawings, one per topic
   ═══════════════════════════════════════════════════════════════ */

const DRAWS = {};
const DPR = window.devicePixelRatio || 1;

/* ── helpers ── */
function setupCanvas(id) {
  const c = document.getElementById(id);
  if (!c) return null;
  const r = c.getBoundingClientRect();
  // A hidden topic measures 0x0. Writing that back would set the backing
  // buffer to 0, and since the canvas takes its rendered height from the
  // buffer's aspect ratio, the box would collapse to zero height and never
  // recover — leaving the visualization blank for the rest of the session.
  // Leave the canvas untouched and let the caller retry when it is on screen.
  if (r.width < 1 || r.height < 1) return null;
  c.width = r.width * DPR;
  c.height = r.height * DPR;
  const ctx = c.getContext('2d');
  ctx.scale(DPR, DPR);
  return { c, ctx, w: r.width, h: r.height };
}
function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }

/* A label that may lie across a line: the ground is cleared around its letters,
   and it is moved in from the edge where it would run past it. */
function textOver(ctx, text, x, y) {
  const w = ctx.canvas.width / ctx.getTransform().a, tw = ctx.measureText(text).width;
  const start = { left: 0, center: tw / 2, right: tw }[ctx.textAlign] || 0;
  x = Math.max(4 + start, Math.min(x, w - 4 - tw + start));
  ctx.save();
  ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = css('--bg');
  ctx.strokeText(text, x, y);
  ctx.restore();
  ctx.fillText(text, x, y);
}
function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

const ACCENT = () => css('--accent') || '#fbbf24';
/* Series colours, read when they are drawn so they follow the theme
   (--c-* in css/main.css). */
for (const n of ['BLUE', 'GREEN', 'RED', 'PURPLE', 'ORANGE'])
  Object.defineProperty(window, n, { get: () => css('--c-' + n.toLowerCase()) });
const MUTED = () => css('--muted') || '#888';
const BORDER = () => css('--border') || '#333';
const MONO = () => css('--text') || '#e5e5e5';

function drawArrow(ctx, x1, y1, x2, y2, color, size) {
  size = size || 6;
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(a - 0.4), y2 - size * Math.sin(a - 0.4));
  ctx.lineTo(x2 - size * Math.cos(a + 0.4), y2 - size * Math.sin(a + 0.4));
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBox(ctx, x, y, w, h, fill, label, textColor, type = 11) {
  roundRect(ctx, x, y, w, h, 4);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = BORDER();
  ctx.lineWidth = 1;
  ctx.stroke();
  if (label) {
    ctx.fillStyle = textColor || MONO();
    ctx.font = type + 'px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let size = type - 1; size > 7 && ctx.measureText(label).width > w - 6; size--) ctx.font = size + 'px monospace';
    ctx.fillText(label, x + w / 2, y + h / 2);
  }
}

/* A pipeline or a graph of boxes. `at` is a node's place along the flow and
   `lane` its place across it; without a lane it sits in the middle, and without
   edges each node leads to the next. The flow runs from left to right, and from
   top to bottom on a narrow canvas, so that the boxes always have room.
   An edge is [from, to] or [from, to, { label, color, back }]. */
function flow({ ctx, w, h }, { nodes, edges, lanes = 1, note, down = w < 620 }) {
  ctx.clearRect(0, 0, w, h);
  const top = 8, height = h - top - (note ? 26 : 8);
  const steps = 1 + Math.max(...nodes.map((n, i) => n.at ?? i));
  const along = (down ? height : w) / steps, across = (down ? w : height) / lanes;
  const big = w >= 620, type = big ? 14 : 11; // a full column has room for larger type
  const bh = Math.min(big ? 50 : 36, (down ? along : across) - 16);
  const box = nodes.map((n, i) => {
    const a = ((n.at ?? i) + .5) * along, l = ((n.lane ?? (lanes - 1) / 2) + .5) * across;
    const cx = down ? l : a, cy = top + (down ? a : l);
    const bw = Math.min(big ? 150 : 120, down ? across * (n.span || 1) - 10 : along - 26);
    return { ...n, cx, cy, bw, x: cx - bw / 2, y: cy - bh / 2 };
  });
  const text = (t, x, y, align, color) => {
    ctx.font = type - 1 + 'px monospace'; ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || MUTED(); textOver(ctx, t, x, y);
  };
  for (const b of box) {
    drawBox(ctx, b.x, b.y, b.bw, bh, b.color + '2e', b.label, b.color, type);
    if (b.sub) down ? text(b.sub, b.x + b.bw + 10, b.cy, 'left') : text(b.sub, b.cx, b.y + bh + 16, 'center');
    if (b.fail) down ? text(b.fail, b.x - 10, b.cy, 'right', RED) : text(b.fail, b.cx, b.y + bh + 36, 'center', RED);
  }
  for (const [i, j, o = {}] of edges || box.slice(1).map((_, i) => [i, i + 1])) {
    const a = box[i], b = box[j], color = o.color || a.color;
    if (o.back) { // around the side of the boxes, dashed
      ctx.setLineDash([3, 3]); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.beginPath();
      if (down) { ctx.moveTo(a.x, a.cy); ctx.quadraticCurveTo(a.x - 40, (a.cy + b.cy) / 2, b.x, b.cy); }
      else { ctx.moveTo(a.cx, a.y); ctx.quadraticCurveTo((a.cx + b.cx) / 2, a.y - 44, b.cx, b.y); }
      ctx.stroke(); ctx.setLineDash([]);
      down ? text(o.label, a.x - 28, (a.cy + b.cy) / 2, 'right', color) : text(o.label, (a.cx + b.cx) / 2, a.y - 34, 'center', color);
      continue;
    }
    const [x1, y1, x2, y2] = down ? [a.cx, a.y + bh + 2, b.cx, b.y - 2] : [a.x + a.bw + 2, a.cy, b.x - 2, b.cy];
    drawArrow(ctx, x1, y1, x2, y2, color);
    if (o.label) text(o.label, (x1 + x2) / 2 + (x2 < x1 ? -8 : 8), (y1 + y2) / 2, x2 < x1 ? 'right' : 'left');
  }
  if (note) text(note[0], w / 2, h - 12, 'center', note[1]);
}

/* ─────────────────────────────────────────────────────────────
   01 — Model Packaging — pipeline flow
   ───────────────────────────────────────────────────────────── */
DRAWS['model-packaging'] = function () {
  const s = setupCanvas('packCanvas'); if (!s) return;
  flow(s, { nodes: [
    { label: 'Train', color: BLUE, sub: 'model.py' },
    { label: 'Export', color: GREEN, sub: 'model.onnx' },
    { label: 'Package', color: ACCENT(), sub: 'Dockerfile' },
    { label: 'Test', color: PURPLE, sub: 'smoke test' },
    { label: 'Push', color: RED, sub: 'registry' },
  ] });
};

/* ─────────────────────────────────────────────────────────────
   02 — Serving Patterns — comparison chart
   ───────────────────────────────────────────────────────────── */
DRAWS['serving-patterns'] = function () {
  const s = setupCanvas('serveCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const volSlider = document.getElementById('serveVol'), volV = document.getElementById('serveVolV');

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const asked = +volSlider.value * 1000;
    volV.textContent = +volSlider.value + 'k/day';
    // How old an answer is when it is used, on a logarithmic axis: seconds from 0.1 ms to a day
    const left = w < 480 ? 76 : 96, right = 20, lo = -4, hi = Math.log10(86400), X = t => left + (Math.log10(t) - lo) / (hi - lo) * (w - left - right);
    ctx.font = '11px monospace'; ctx.fillStyle = MONO(); ctx.textAlign = 'left';
    ctx.fillText('How long from question to answer', 12, 18, w - 24);
    const rows = [['Embedded', 1e-4, 1e-3, PURPLE], ['Online', 5e-3, 0.1, BLUE], ['Streaming', 1, 30, ACCENT()], ['Batch', 600, 86400, GREEN]], top = 32, rowH = 24;
    ctx.font = '9px monospace'; ctx.textAlign = 'center';
    [[1e-3, '1 ms'], [0.1, w < 480 ? '' : '0.1 s'], [1, '1 s'], [60, '1 min'], [3600, '1 h'], [86400, '1 day']].forEach(([t, name]) => {
      ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(X(t), top); ctx.lineTo(X(t), top + 4 * rowH); ctx.stroke();
      ctx.fillStyle = MUTED(); ctx.fillText(name, Math.min(X(t), w - 18), top + 4 * rowH + 13);
    });
    rows.forEach(([name, a, b, color], i) => {
      const y = top + i * rowH + 5;
      roundRect(ctx, X(a), y, X(b) - X(a), rowH - 10, 4); ctx.fillStyle = color + '66'; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = color; ctx.font = '11px monospace'; ctx.textAlign = 'right'; ctx.fillText(name, left - 8, y + 11);
    });
    // What it costs in predictions, for the worked example's million customers
    const y0 = top + 4 * rowH + (h < 260 ? 36 : 42), bw = w - left - right - 74;
    ctx.font = '11px monospace'; ctx.fillStyle = MONO(); ctx.textAlign = 'left';
    ctx.fillText('Predictions a day, for a million customers', 12, y0, w - 24);
    [['Batch', 1e6, GREEN], ['Online', asked, BLUE]].forEach(([name, n, color], i) => {
      const y = y0 + 8 + i * (h < 260 ? 20 : 24);
      ctx.fillStyle = color + '66'; ctx.fillRect(left, y, Math.max(1, bw * n / 1e6), 15); ctx.strokeStyle = color; ctx.strokeRect(left, y, Math.max(1, bw * n / 1e6), 15);
      ctx.fillStyle = color; ctx.textAlign = 'right'; ctx.fillText(name, left - 8, y + 11);
      ctx.textAlign = 'left'; ctx.fillText(n.toLocaleString('en-US'), left + bw * n / 1e6 + 6, y + 11);
    });
    ctx.fillStyle = MUTED(); ctx.font = '10px monospace'; ctx.textAlign = 'left';
    ctx.fillText(`${+((1 - asked / 1e6) * 100).toFixed(1)}% of the batch work is never read`, 12, h - 8, w - 24);
  }

  draw();
  volSlider.addEventListener('input', draw);
};

/* ─────────────────────────────────────────────────────────────
   03 — A/B & Canary — traffic split bar
   ───────────────────────────────────────────────────────────── */
DRAWS['ab-rollout'] = function () {
  const s = setupCanvas('canaryCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const pctSlider = document.getElementById('canaryPct');
  const pctV = document.getElementById('canaryPctV');

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const pct = +pctSlider.value;
    pctV.textContent = pct + '%';

    const mx = 40, bh = 50, by = h / 2 - bh / 2 - 10, bw = w - 2 * mx;
    const stableW = bw * (100 - pct) / 100;
    const canaryW = bw * pct / 100;

    // Stable
    roundRect(ctx, mx, by, stableW, bh, 4);
    ctx.fillStyle = BLUE + '44'; ctx.fill();
    ctx.strokeStyle = BLUE; ctx.lineWidth = 1; ctx.stroke();

    // Canary
    if (canaryW > 1) {
      roundRect(ctx, mx + stableW, by, canaryW, bh, 4);
      ctx.fillStyle = ACCENT() + '44'; ctx.fill();
      ctx.strokeStyle = ACCENT(); ctx.lineWidth = 1; ctx.stroke();
    }

    // Labels
    ctx.font = '11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (stableW > 60) { ctx.fillStyle = BLUE; ctx.fillText('Stable ' + (100 - pct) + '%', mx + stableW / 2, by + bh / 2); }
    if (canaryW > 50) { ctx.fillStyle = ACCENT(); ctx.fillText('Canary ' + pct + '%', mx + stableW + canaryW / 2, by + bh / 2); }

    // Risk indicator
    ctx.font = '10px monospace'; ctx.textAlign = 'left'; ctx.fillStyle = MUTED();
    const risk = pct <= 5 ? 'LOW RISK' : pct <= 20 ? 'MODERATE' : pct <= 50 ? 'ELEVATED' : 'HIGH RISK';
    const rColor = pct <= 5 ? GREEN : pct <= 20 ? ACCENT() : pct <= 50 ? ORANGE : RED;
    ctx.fillStyle = rColor;
    ctx.fillText('Risk: ' + risk, mx, by + bh + 24);

    // Rollback indicator
    if (pct > 0) {
      ctx.fillStyle = MUTED(); ctx.font = '9px monospace';
      w < 480 ? ctx.fillText('→ auto-rollback if error > 1%', mx, by + bh + 42) : ctx.fillText('→ auto-rollback if error > 1%', mx + 160, by + bh + 24);
    }
  }

  draw();
  pctSlider.addEventListener('input', draw);
};

/* ─────────────────────────────────────────────────────────────
   04 — Latency & Throughput — distribution view
   ───────────────────────────────────────────────────────────── */
DRAWS['latency-throughput'] = function () {
  const s = setupCanvas('latencyCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const batchSlider = document.getElementById('latBatch'), batchV = document.getElementById('latBatchV');
  // A made-up model: 10 ms to start a run and 1.5 ms for each input in it. Every run
  // varies a little, and one in twenty is held up; the same runs at every batch size.
  let seed = 7;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const luck = Array.from({ length: 4000 }, () => 1 + (rand() + rand() + rand() - 1.5) * 0.2 + (rand() < 0.05 ? rand() : 0)).sort((a, b) => a - b);
  const run = b => 10 + 1.5 * b, p50 = b => run(b) * luck[2000], p99 = b => run(b) * luck[3960], perSecond = b => b / run(b) * 1000;

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const batch = +batchSlider.value, most = +batchSlider.max;
    batchV.textContent = batch;
    document.getElementById('latP50').textContent = p50(batch).toFixed(0) + ' ms';
    document.getElementById('latP99').textContent = p99(batch).toFixed(0) + ' ms';
    const mx = 44, gw = w - mx - 56, ph = (h - 88) / 2, X = b => mx + b / most * gw;
    [['Answers a second', [[perSecond, GREEN, '']], 700, [0, 300, 600], 30], ['Milliseconds one request takes', [[p50, BLUE, 'p50'], [p99, RED, 'p99']], 200, [0, 100, 200], 30 + ph + 30]].forEach(([title, curves, top, ticks, y0]) => {
      const Y = v => y0 + ph - v / top * ph;
      ctx.font = '9px monospace'; ctx.textAlign = 'right';
      ticks.forEach(t => { ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(mx, Y(t)); ctx.lineTo(mx + gw, Y(t)); ctx.stroke(); ctx.fillStyle = MUTED(); ctx.fillText(t, mx - 6, Y(t) + 3); });
      ctx.setLineDash([4, 3]); ctx.strokeStyle = MUTED(); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(batch), y0); ctx.lineTo(X(batch), y0 + ph); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = MONO(); ctx.font = '10px monospace'; ctx.textAlign = 'left'; ctx.fillText(title, mx, y0 - 9);
      curves.forEach(([f, color, name]) => {
        ctx.beginPath(); for (let b = 1; b <= most; b++) ctx.lineTo(X(b), Y(f(b)));
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(X(batch), Y(f(batch)), 4.5, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
        ctx.font = '10px monospace';
        if (name) ctx.fillText(name, mx + gw + 6, Y(f(most)) + 4);
        else { const far = batch > most * 0.7; ctx.textAlign = far ? 'right' : 'left'; textOver(ctx, Math.round(f(batch)) + ' a second', X(batch) + (far ? -8 : 8), Y(f(batch)) + 16); }
      });
    });
    ctx.fillStyle = MUTED(); ctx.font = '10px monospace'; ctx.textAlign = 'center';
    ctx.fillText(w < 480 ? 'Batch size →' : 'Batch size → (a made-up model: 10 ms to start, 1.5 ms per input)', w / 2, h - 8, w - 16);
  }

  draw();
  batchSlider.addEventListener('input', draw);
};

/* ─────────────────────────────────────────────────────────────
   05 — GPU Inference — CPU vs GPU comparison
   ───────────────────────────────────────────────────────────── */
DRAWS['gpu-inference'] = function () {
  const s = setupCanvas('gpuCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const sizeSlider = document.getElementById('gpuSize'), sizeV = document.getElementById('gpuSizeV');

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const size = +sizeSlider.value;
    sizeV.textContent = size + 'M';
    // The ceiling of the worked example: every weight, two bytes, is fetched once a run.
    // A run also has to be started, which takes longest on the card.
    const time = (start, bandwidth) => start + size * 2e6 / bandwidth, cpu = time(5e-6, 1e11), gpu = time(1e-4, 2e12);
    const rows = [['CPU', 1 / cpu, MUTED()], ['GPU', 1 / gpu, BLUE], ['GPU, 16 at once', 16 / gpu, GREEN]];
    const left = 20, right = 20, X = v => left + (Math.log10(v) - 1) / 5 * (w - left - right), top = 40, rowH = 48;
    ctx.font = '9px monospace'; ctx.textAlign = 'center';
    [[10, '10'], [100, '100'], [1e3, '1,000'], [1e4, '10,000'], [1e5, '100,000'], [1e6, '1M']].forEach(([v, name], i) => {
      ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(X(v), top - 14); ctx.lineTo(X(v), top + 3 * rowH - 8); ctx.stroke();
      ctx.fillStyle = MUTED(); ctx.textAlign = i === 0 ? 'left' : i === 5 ? 'right' : 'center'; ctx.fillText(name, X(v), top + 3 * rowH + 6);
    });
    ctx.fillStyle = MONO(); ctx.font = '11px monospace'; ctx.textAlign = 'left';
    ctx.fillText(`Predictions a second at most, ${size}M weights`, left, 16, w - 40);
    rows.forEach(([name, v, color], i) => {
      const y = top + i * rowH + 18;
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(X(v), y); ctx.stroke();
      ctx.beginPath(); ctx.arc(X(v), y, 5, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
      ctx.font = '11px monospace'; ctx.textAlign = 'left'; textOver(ctx, `${name}: ${(+v.toPrecision(2)).toLocaleString('en-US')}`, left, y - 9);
    });
    ctx.fillStyle = MONO(); ctx.font = '10px monospace'; ctx.textAlign = 'center';
    ctx.fillText(gpu > cpu ? w < 480 ? 'One at a time, the CPU is ahead' : 'One at a time, the CPU is ahead: starting the card takes longer than the work' : `One at a time, the GPU does ${(cpu / gpu).toFixed(cpu / gpu < 10 ? 1 : 0)} times as many`, w / 2, h - 26, w - 16);
    ctx.fillStyle = MUTED();
    ctx.fillText(w < 480 ? 'Memory 2 and 0.1 TB/s, start 0.1 and 0.005 ms' : 'Assumes 2 TB/s and 0.1 ms to start on the GPU, 0.1 TB/s and 0.005 ms on the CPU', w / 2, h - 9, w - 16);
  }

  draw();
  sizeSlider.addEventListener('input', draw);
};

/* ─────────────────────────────────────────────────────────────
   06 — Drift Detection — two distributions
   ───────────────────────────────────────────────────────────── */
DRAWS['drift-detection'] = function () {
  const s = setupCanvas('driftCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const driftSlider = document.getElementById('driftAmt');
  const driftV = document.getElementById('driftAmtV');
  const psiEl = document.getElementById('driftPSI');

  function gauss(x, mu, sig) { return Math.exp(-0.5 * ((x - mu) / sig) ** 2) / (sig * Math.sqrt(2 * Math.PI)); }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const driftAmt = +driftSlider.value / 100;
    driftV.textContent = driftAmt.toFixed(2);

    const mx = 40, my = 20, gw = w - mx - 20, gh = h - my - 40;
    const mu1 = 0, sig1 = 1;
    const mu2 = mu1 + driftAmt * 3, sig2 = sig1 + driftAmt * 0.5;

    // PSI calculation
    const nbins = 20;
    let psi = 0;
    for (let i = 0; i < nbins; i++) {
      const x = -4 + (8 * (i + 0.5)) / nbins;
      const p = Math.max(0.001, gauss(x, mu1, sig1));
      const q = Math.max(0.001, gauss(x, mu2, sig2));
      psi += (p - q) * Math.log(p / q);
    }
    psi = Math.abs(psi) * (8 / nbins);
    const psiColor = psi < 0.1 ? GREEN : psi < 0.2 ? ACCENT() : RED;
    psiEl.textContent = psi.toFixed(3);
    psiEl.style.color = psiColor;

    // Axes
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(mx, my + gh); ctx.lineTo(mx + gw, my + gh); ctx.stroke();

    // Draw distributions
    const npts = 200;
    function drawDist(mu, sig, color) {
      ctx.beginPath();
      ctx.moveTo(mx, my + gh);
      for (let i = 0; i <= npts; i++) {
        const x = -4 + 8 * (i / npts);
        const y = gauss(x, mu, sig);
        const px = mx + (i / npts) * gw;
        const py = my + gh - y * gh * 2.2;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
      // Fill
      ctx.lineTo(mx + gw, my + gh);
      ctx.lineTo(mx, my + gh);
      ctx.fillStyle = color + '22'; ctx.fill();
    }

    drawDist(mu1, sig1, BLUE);
    drawDist(mu2, sig2, RED);

    // Legend
    ctx.font = '10px monospace'; ctx.textAlign = 'left';
    ctx.fillStyle = BLUE; ctx.fillText('● Reference', mx + 10, my + 14);
    ctx.fillStyle = RED; ctx.fillText('● Production', mx + 110, my + 14);
  }

  draw();
  driftSlider.addEventListener('input', draw);
};

/* ─────────────────────────────────────────────────────────────
   07 — Model Monitoring — dashboard simulation
   ───────────────────────────────────────────────────────────── */
DRAWS['model-monitoring'] = function () {
  const s = setupCanvas('monitorCanvas'); if (!s) return;
  const { ctx, w, h } = s;

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const panels = [
      { label: 'Latency p99', value: '142ms', status: 'ok', color: GREEN },
      { label: 'Error Rate', value: '0.3%', status: 'ok', color: GREEN },
      { label: 'Drift (PSI)', value: '0.08', status: 'ok', color: GREEN },
      { label: 'Throughput', value: '1.2k/s', status: 'ok', color: BLUE },
    ];

    const pw = (w - 60) / 4, ph = 50, py = 20;

    panels.forEach((p, i) => {
      const px = 20 + i * (pw + 10);
      drawBox(ctx, px, py, pw, ph, p.color + '11');
      ctx.font = '9px monospace'; ctx.fillStyle = MUTED(); ctx.textAlign = 'center';
      ctx.fillText(p.label, px + pw / 2, py + 16);
      ctx.font = '14px monospace'; ctx.fillStyle = p.color;
      ctx.fillText(p.value, px + pw / 2, py + 38);
    });

    // Time-series below
    const mx = 30, my = 90, gw = w - 60, gh = h - my - 20;
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(mx, my + gh); ctx.lineTo(mx + gw, my + gh); ctx.stroke();

    // Simulated accuracy over time
    ctx.beginPath();
    let seed = 42;
    for (let i = 0; i <= 100; i++) {
      seed = (seed * 16807) % 2147483647;
      const noise = (seed / 2147483647 - 0.5) * 0.02;
      const decay = i > 70 ? (i - 70) * 0.002 : 0;
      const acc = 0.95 + noise - decay;
      const x = mx + (i / 100) * gw;
      const y = my + gh - ((acc - 0.85) / 0.15) * gh;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 1.5; ctx.stroke();

    // Threshold line
    ctx.setLineDash([4, 3]); ctx.strokeStyle = RED + '88'; ctx.lineWidth = 1;
    const threshY = my + gh - ((0.92 - 0.85) / 0.15) * gh;
    ctx.beginPath(); ctx.moveTo(mx, threshY); ctx.lineTo(mx + gw, threshY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = RED; ctx.font = '9px monospace'; ctx.textAlign = 'right';
    textOver(ctx, 'SLO: 92%', mx + gw, threshY - 4);

    ctx.fillStyle = MUTED(); ctx.font = '9px monospace'; ctx.textAlign = 'left';
    ctx.fillText('accuracy over time →', mx, my - 4);
  }

  draw();
};

/* ─────────────────────────────────────────────────────────────
   08 — Alerting & SLOs — error budget burn
   ───────────────────────────────────────────────────────────── */
DRAWS['alerting-slos'] = function () {
  const s = setupCanvas('sloCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const sloSlider = document.getElementById('sloTarget'), sloV = document.getElementById('sloTargetV');

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const slo = +sloSlider.value, budget = 100 - slo;
    sloV.textContent = slo.toFixed(1) + '%';
    // One made-up month, the same whatever the target: 0.2% of the requests fail every day,
    // and 5% on one bad day. The budget is a share of the month's requests.
    const DAYS = 30, bad = 11, failed = [0];
    for (let d = 0; d < DAYS; d++) failed.push(failed[d] + (d === bad ? 5 : 0.2));
    const used = failed.map(f => budget > 0.001 ? f / (budget * DAYS) : f ? 9 : 0), gone = used.findIndex(u => u >= 1);

    const mx = 44, my = 48, gw = w - mx - 16, gh = h - my - 58, X = d => mx + d / DAYS * gw, Y = u => my + gh - Math.min(u, 1.15) / 1.15 * gh;
    ctx.font = (w < 480 ? 10 : 11) + 'px monospace'; ctx.fillStyle = MONO(); ctx.textAlign = 'left';
    const mins = budget * 432; // 30 days are 43,200 minutes
    ctx.fillText(`Budget: ${budget.toFixed(1)}% of requests, or ${mins >= 600 ? (mins / 60).toFixed(0) + ' hours' : mins >= 60 ? (mins / 60).toFixed(1) + ' hours' : Math.round(mins) + ' minutes'} down`, 12, 18, w - 24);
    ctx.font = '10px monospace';
    [0, 0.5, 1].forEach(u => { ctx.strokeStyle = u === 1 ? RED : BORDER(); ctx.lineWidth = u === 1 ? 1.2 : 0.6; ctx.beginPath(); ctx.moveTo(mx, Y(u)); ctx.lineTo(mx + gw, Y(u)); ctx.stroke(); ctx.fillStyle = MUTED(); ctx.textAlign = 'right'; ctx.fillText(u * 100 + '%', mx - 6, Y(u) + 3); });
    ctx.textAlign = 'center'; ctx.font = '9px monospace'; [0, 10, 20, 30].forEach(d => ctx.fillText(d, X(d), my + gh + 13));
    ctx.setLineDash([4, 3]); ctx.strokeStyle = MUTED(); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(DAYS), Y(1)); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.beginPath(); ctx.rect(mx, my, gw, gh); ctx.clip();
    ctx.beginPath(); used.forEach((u, d) => ctx.lineTo(X(d), my + gh - u / 1.15 * gh)); ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
    ctx.font = '10px monospace'; ctx.textAlign = 'left'; ctx.fillStyle = ACCENT(); ctx.fillText('Budget used', mx, my - 10);
    ctx.fillStyle = MUTED(); ctx.fillText('- - even pace', mx + 84, my - 10);
    ctx.textAlign = 'center'; ctx.fillText('Day of the month', mx + gw / 2, my + gh + 27);
    ctx.fillStyle = MONO();
    ctx.fillText(gone < 0 ? `${Math.round(used[DAYS] * 100)}% used by the end of the month` : budget < 0.001 ? 'A target of 100% leaves no room for a single error' : `The budget is gone on day ${gone}`, w / 2, h - 8, w - 16);
  }

  draw();
  sloSlider.addEventListener('input', draw);
};

/* ─────────────────────────────────────────────────────────────
   09 — Shadow Scoring — champion vs challenger
   ───────────────────────────────────────────────────────────── */
DRAWS['shadow-scoring'] = function () {
  const s = setupCanvas('shadowCanvas'); if (!s) return;
  flow(s, { lanes: 2, nodes: [
    { at: 0, label: 'Request', color: MUTED() },
    { at: 1, label: 'Router', color: BLUE },
    { at: 2, lane: 0, label: 'Champion', color: GREEN },
    { at: 2, lane: 1, label: 'Challenger', color: ACCENT() },
    { at: 3, lane: 0, label: 'Serve ✓', color: GREEN },
    { at: 3, lane: 1, label: 'Log only', color: MUTED() },
    { at: 4, label: 'Compare', color: PURPLE },
  ], edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 6]] });
};

/* ─────────────────────────────────────────────────────────────
   10 — Data Quality Gates — pipeline with gates
   ───────────────────────────────────────────────────────────── */
DRAWS['data-quality'] = function () {
  const s = setupCanvas('dqCanvas'); if (!s) return;
  const gate = label => ({ label, color: GREEN, sub: 'gate' });
  flow(s, { nodes: [
    { label: 'Ingest', color: MUTED() },
    gate('Schema ✓'), gate('Range ✓'), gate('Fresh ✓'), gate('Complete ✓'),
    { label: 'Feature Eng.', color: BLUE },
  ], note: ['✕ a failed gate blocks the pipeline', RED] });
};

/* ─────────────────────────────────────────────────────────────
   11 — ML Pipelines — DAG
   ───────────────────────────────────────────────────────────── */
DRAWS['ml-pipelines'] = function () {
  const s = setupCanvas('pipeCanvas'); if (!s) return;
  flow(s, { lanes: 2, nodes: [
    { at: 0, label: 'Data', color: MUTED() },
    { at: 1, lane: 0, label: 'Validate', color: GREEN },
    { at: 1, lane: 1, label: 'Features', color: BLUE },
    { at: 2, label: 'Train', color: ACCENT() },
    { at: 3, label: 'Evaluate', color: PURPLE },
    { at: 4, label: 'Deploy', color: RED },
  ], edges: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [4, 5]] });
};

/* ─────────────────────────────────────────────────────────────
   12 — Feature Stores — architecture diagram
   ───────────────────────────────────────────────────────────── */
DRAWS['feature-stores'] = function () {
  const s = setupCanvas('featCanvas'); if (!s) return;
  flow(s, { lanes: 2, nodes: [
    { at: 0, label: 'Data Sources', color: MUTED() },
    { at: 1, label: 'Feature Store', color: ACCENT() },
    { at: 2, lane: 0, label: 'Offline Store', color: BLUE },
    { at: 2, lane: 1, label: 'Online Store', color: GREEN },
    { at: 3, lane: 0, label: 'Training', color: BLUE },
    { at: 3, lane: 1, label: 'Serving', color: GREEN },
  ], edges: [[0, 1], [1, 2, { color: BLUE }], [1, 3, { color: GREEN }], [2, 4], [3, 5]],
    note: ['same features, two stores'] });
};

/* ─────────────────────────────────────────────────────────────
   13 — Experiment Tracking — run comparison
   ───────────────────────────────────────────────────────────── */
DRAWS['experiment-tracking'] = function () {
  const s = setupCanvas('expCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  // the ten made-up runs of the worked example
  const runs = [['Config A', [0.842, 0.851, 0.838, 0.847, 0.845], BLUE], ['Config B', [0.849, 0.836, 0.853, 0.841, 0.846], ACCENT()]];
  const left = 74, right = 24, X = v => left + (v - 0.834) / 0.022 * (w - left - right), top = 46, rowH = (h - top - 74) / 2;
  ctx.font = '9px monospace'; ctx.textAlign = 'center';
  [0.835, 0.84, 0.845, 0.85, 0.855].forEach(v => { ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(X(v), top - 6); ctx.lineTo(X(v), top + 2 * rowH); ctx.stroke(); ctx.fillStyle = MUTED(); ctx.fillText(v.toFixed(3), X(v), top + 2 * rowH + 13); });
  const best = Math.max(...runs.flatMap(r => r[1]));
  runs.forEach(([name, auc, color], i) => {
    const y = top + (i + 0.5) * rowH, mean = auc.reduce((a, b) => a + b) / auc.length, sd = Math.sqrt(auc.reduce((a, v) => a + (v - mean) ** 2, 0) / (auc.length - 1));
    ctx.fillStyle = color + '22'; ctx.fillRect(X(mean - sd), y - 14, X(mean + sd) - X(mean - sd), 28);
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(mean), y - 17); ctx.lineTo(X(mean), y + 17); ctx.stroke();
    auc.forEach(v => { ctx.beginPath(); ctx.arc(X(v), y, 5, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); });
    ctx.font = '11px monospace'; ctx.textAlign = 'right'; ctx.fillStyle = color; ctx.fillText(name, left - 8, y + 4);
    ctx.font = '10px monospace'; ctx.textAlign = 'center'; textOver(ctx, 'mean ' + mean.toFixed(4), X(mean), y + 29);
    if (auc.includes(best)) { ctx.fillStyle = MONO(); textOver(ctx, 'the best run', X(best), y - 12); }
  });
  ctx.fillStyle = MONO(); ctx.font = '11px monospace'; ctx.textAlign = 'left'; ctx.fillText('AUC of ten runs, five seeds for each setting', 12, 18, w - 24);
  ctx.fillStyle = MUTED(); ctx.font = '10px monospace'; ctx.textAlign = 'center';
  ctx.fillText('Shaded: one standard deviation to each side', w / 2, h - 10, w - 16);
};

/* ─────────────────────────────────────────────────────────────
   14 — CI/CD for ML — pipeline stages
   ───────────────────────────────────────────────────────────── */
DRAWS['ci-cd-ml'] = function () {
  const s = setupCanvas('cicdCanvas'); if (!s) return;
  flow(s, { nodes: [
    { label: 'Push', color: MUTED(), sub: 'git push' },
    { label: 'Data Test', color: GREEN, sub: 'schema ✓' },
    { label: 'Train', color: BLUE, sub: 'retrain' },
    { label: 'Eval Gate', color: ACCENT(), sub: 'AUC ≥ 0.93', fail: '✕ notify' },
    { label: 'Deploy', color: PURPLE, sub: 'canary 5%' },
  ] });
};

/* ─────────────────────────────────────────────────────────────
   15 — Orchestration — DAG dependency graph
   ───────────────────────────────────────────────────────────── */
DRAWS['orchestration'] = function () {
  const s = setupCanvas('orchCanvas'); if (!s) return;
  flow(s, { lanes: 3, nodes: [
    { at: 0, label: 'Schedule', color: MUTED(), sub: 'daily 02:00' },
    { at: 1, lane: 0, label: 'Ingest A', color: BLUE },
    { at: 1, lane: 1, label: 'Ingest B', color: BLUE },
    { at: 1, lane: 2, label: 'Ingest C', color: BLUE },
    { at: 2, label: 'Transform', color: GREEN },
    { at: 3, lane: .4, label: 'Train', color: ACCENT() },
    { at: 3, lane: 1.6, label: 'Report', color: PURPLE },
  ], edges: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4], [4, 5], [4, 6]] });
};

/* ─────────────────────────────────────────────────────────────
   16 — Model Compression — pruning vs accuracy
   ───────────────────────────────────────────────────────────── */
DRAWS['model-compression'] = function () {
  const s = setupCanvas('compressCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const sparSlider = document.getElementById('compSparsity'), sparV = document.getElementById('compSparsityV'), errEl = document.getElementById('compAcc');
  // Two layers of 2,000 weights: a bell curve, and one with a few large weights and most near zero.
  // Remove the smallest first. The error of the output is the share of the squared weight that is gone, to the power of ½
  const N = 2000, step = 8 / 4000, bell = [];
  let sum = 0; for (let z = 0, next = 0.5; z < 5 && bell.length < N; z += step) { sum += 2 * Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * step; while (bell.length < N && sum * N >= next) { bell.push(z); next++; } }
  const errorOf = sizes => { const all = sizes.reduce((a, v) => a + v * v, 0); let gone = 0; return [0, ...sizes.map(v => Math.sqrt((gone += v * v) / all))]; };
  const curves = [['Weights of similar size', errorOf(bell), RED], ['A few large, most near zero', errorOf(bell.map(z => z ** 3.5)), GREEN]];

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const cut = +sparSlider.value, at = e => e[Math.round(cut / 100 * (e.length - 1))];
    sparV.textContent = cut + '%';
    errEl.textContent = curves.map(c => (at(c[1]) * 100).toFixed(0) + '%').join(' or ');
    const mx = 44, my = 50, gw = w - mx - 20, gh = h - my - 46, X = p => mx + p / 100 * gw, Y = e => my + gh - e * gh;
    ctx.font = '9px monospace';
    [0, 0.5, 1].forEach(e => { ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(mx, Y(e)); ctx.lineTo(mx + gw, Y(e)); ctx.stroke(); ctx.fillStyle = MUTED(); ctx.textAlign = 'right'; ctx.fillText(e * 100 + '%', mx - 6, Y(e) + 3); });
    ctx.textAlign = 'center'; [0, 25, 50, 75, 100].forEach(p => ctx.fillText(p + '%', X(p), my + gh + 13));
    ctx.setLineDash([4, 3]); ctx.strokeStyle = MUTED(); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(cut), my); ctx.lineTo(X(cut), my + gh); ctx.stroke(); ctx.setLineDash([]);
    curves.forEach(([name, e, color], i) => {
      ctx.beginPath(); e.forEach((v, k) => { if (k % 10 === 0) ctx.lineTo(X(k / (e.length - 1) * 100), Y(v)); }); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(X(cut), Y(at(e)), 5, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
      ctx.font = '10px monospace'; ctx.textAlign = 'left'; ctx.fillText(name, mx + 8, my + 14 + i * 15);
    });
    ctx.fillStyle = MONO(); ctx.font = '11px monospace'; ctx.textAlign = 'left'; ctx.fillText('How much the output of the layer changes', 12, 18, w - 24);
    ctx.fillStyle = MUTED(); ctx.font = '10px monospace'; ctx.fillText(`${cut}% removed, the smallest first: ${(100 / (100 - cut)).toFixed(cut > 90 ? 0 : 1)}× fewer weights`, 12, 34, w - 24);
    ctx.textAlign = 'center'; ctx.fillText('Weights removed →', mx + gw / 2, h - 8);
  }

  draw();
  sparSlider.addEventListener('input', draw);
};

/* ─────────────────────────────────────────────────────────────
   17 — Quantization — precision vs speed bars
   ───────────────────────────────────────────────────────────── */
DRAWS['quantization'] = function () {
  const s = setupCanvas('quantCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  // The worked example: 10,000 weights from a bell curve, rounded to INT8 with one scale
  let seed = 10;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const weights = Array.from({ length: 10000 }, () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand()));
  const bins = new Array(48).fill(0); weights.forEach(v => { const b = Math.floor((v + 4) / 8 * 48); if (bins[b] !== undefined) bins[b]++; });
  const most = Math.max(...bins), size = weights.reduce((a, v) => a + Math.abs(v), 0), left = 20, X = v => left + (v + 4) / 8 * (w - 40), ph = (h - 82) / 2;
  [['One scale for all the weights', Math.max(...weights.map(Math.abs)), GREEN], ['The same, plus one outlier 50 sd out', 50, RED]].forEach(([title, top, color], i) => {
    const y0 = 30 + i * (ph + 32), step = top / 127, miss = weights.reduce((a, v) => a + Math.abs(Math.round(v / step) * step - v), 0) / size * 100;
    ctx.fillStyle = MONO(); ctx.font = '11px monospace'; ctx.textAlign = 'left'; ctx.fillText(title, left, y0 - 12, w - 40);
    bins.forEach((n, b) => { ctx.fillStyle = MUTED() + '55'; const bh = n / most * (ph - 34); ctx.fillRect(X(-4 + b / 6), y0 + ph - 26 - bh, (w - 40) / 48 - 0.5, bh); });
    // the levels a weight can be rounded to
    ctx.strokeStyle = color; ctx.lineWidth = Math.min(1.5, (w - 40) / 8 * step * 0.35); ctx.beginPath();
    for (let k = -Math.floor(4 / step); k * step <= 4; k++) { ctx.moveTo(X(k * step), y0 + ph - 24); ctx.lineTo(X(k * step), y0 + ph - 14); }
    ctx.stroke();
    ctx.fillStyle = color; ctx.font = '10px monospace'; ctx.fillText(`${2 * Math.floor(4 / step) + 1} levels here, average miss ${miss.toFixed(miss < 10 ? 1 : 0)}%`, left, y0 + ph, w - 40);
  });
  ctx.fillStyle = MUTED(); ctx.font = '10px monospace'; ctx.textAlign = 'center'; ctx.fillText('The marks are the numbers 8 bits can write', w / 2, h - 8, w - 16);
};

/* ─────────────────────────────────────────────────────────────
   18 — Caching — hit rate vs latency
   ───────────────────────────────────────────────────────────── */
DRAWS['caching-layers'] = function () {
  const s = setupCanvas('cacheCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const hitSlider = document.getElementById('cacheHit'), hitV = document.getElementById('cacheHitV'), latEl = document.getElementById('cacheLatV');
  // the worked example: 1 ms from the cache, 50 ms from the model
  const CACHE = 1, MODEL = 50, wait = p => p / 100 * CACHE + (1 - p / 100) * MODEL;

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const hit = +hitSlider.value, avg = wait(hit);
    hitV.textContent = hit + '%';
    latEl.textContent = avg.toFixed(1) + ' ms';
    const mx = 44, my = 40, gw = w - mx - 20, gh = h - my - 62, X = p => mx + p / 100 * gw, Y = v => my + gh - v / MODEL * gh;
    ctx.font = '9px monospace';
    [0, 25, 50].forEach(v => { ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(mx, Y(v)); ctx.lineTo(mx + gw, Y(v)); ctx.stroke(); ctx.fillStyle = MUTED(); ctx.textAlign = 'right'; ctx.fillText(v, mx - 6, Y(v) + 3); });
    ctx.textAlign = 'center'; [0, 25, 50, 75, 100].forEach(p => ctx.fillText(p + '%', X(p), my + gh + 13));
    ctx.beginPath(); ctx.moveTo(X(0), Y(MODEL)); ctx.lineTo(X(100), Y(CACHE)); ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.stroke();
    ctx.setLineDash([4, 3]); ctx.strokeStyle = MUTED(); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(hit), Y(0)); ctx.lineTo(X(hit), Y(avg)); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(X(hit), Y(avg), 5.5, 0, Math.PI * 2); ctx.fillStyle = ACCENT(); ctx.fill();
    ctx.font = '11px monospace'; ctx.textAlign = hit > 85 ? 'right' : 'left'; textOver(ctx, `${avg.toFixed(1)} ms`, X(hit) + (hit > 85 ? 4 : 10), Y(avg) - (hit > 85 ? 18 : 8));
    ctx.textAlign = 'left'; ctx.fillStyle = MONO(); ctx.fillText('Average wait in milliseconds', 12, 18, w - 24);
    ctx.font = '10px monospace'; ctx.fillStyle = MUTED(); ctx.textAlign = 'center'; ctx.fillText('Answers found in the cache →', mx + gw / 2, my + gh + 28);
    ctx.fillStyle = MONO(); ctx.fillText(hit === 100 ? 'Nobody waits for the model' : `${100 - hit} in 100 still wait the full ${MODEL} ms`, w / 2, h - 10, w - 16);
  }

  draw();
  hitSlider.addEventListener('input', draw);
};

/* ─────────────────────────────────────────────────────────────
   19 — Auto-Scaling — replica count vs traffic
   ───────────────────────────────────────────────────────────── */
DRAWS['auto-scaling'] = function () {
  const s = setupCanvas('scaleCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const loadSlider = document.getElementById('scaleLoad');
  const loadV = document.getElementById('scaleLoadV');
  const repsEl = document.getElementById('scaleReps');

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const load = +loadSlider.value;
    loadV.textContent = load + '%';

    const replicas = load === 0 ? 0 : Math.max(1, Math.ceil(load / 20));
    repsEl.textContent = replicas;

    const mx = 40, my = 20, gw = w - mx - 20, gh = h - my - 40;

    // Draw replica boxes
    const maxRep = 6;
    const boxW = Math.min(60, (gw - 20) / maxRep);
    const boxH = 40;
    const startX = mx + (gw - maxRep * (boxW + 8)) / 2;

    for (let i = 0; i < maxRep; i++) {
      const x = startX + i * (boxW + 8);
      const y = h / 2 - boxH / 2;
      const active = i < replicas;
      drawBox(ctx, x, y, boxW, boxH, active ? GREEN + '33' : BORDER() + '22', active ? 'Pod ' + (i + 1) : '—', active ? GREEN : MUTED());
    }

    // Scale indicator
    ctx.font = '10px monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = load === 0 ? MUTED() : replicas >= 5 ? RED : GREEN;
    const state = load === 0 ? 'SCALED TO ZERO' : replicas >= 5 ? 'HIGH LOAD' : 'HEALTHY';
    ctx.fillText(state, w / 2, my + 10);

    ctx.fillStyle = MUTED(); ctx.font = '9px monospace';
    ctx.fillText('HPA target: 80% CPU per pod', w / 2, h - 10);
  }

  draw();
  loadSlider.addEventListener('input', draw);
};

/* ─────────────────────────────────────────────────────────────
   20 — Cost Governance — breakdown pie/bar
   ───────────────────────────────────────────────────────────── */
DRAWS['cost-governance'] = function () {
  const s = setupCanvas('costCanvas'); if (!s) return;
  const { ctx, w, h } = s;

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const items = [
      { label: 'GPU Training', pct: 35, color: RED },
      { label: 'GPU Inference', pct: 25, color: ACCENT() },
      { label: 'Storage', pct: 15, color: BLUE },
      { label: 'Compute (CPU)', pct: 15, color: GREEN },
      { label: 'Networking', pct: 10, color: PURPLE },
    ];

    // Horizontal stacked bar
    const mx = 30, bh = 40, by = 30, bw = w - 60;
    let cx = mx;
    items.forEach(it => {
      const iw = bw * it.pct / 100;
      ctx.fillStyle = it.color + '55';
      ctx.fillRect(cx, by, iw, bh);
      ctx.strokeStyle = it.color; ctx.lineWidth = 1;
      ctx.strokeRect(cx, by, iw, bh);
      if (iw > 40) {
        ctx.fillStyle = it.color; ctx.font = '9px monospace'; ctx.textAlign = 'center';
        ctx.fillText(it.pct + '%', cx + iw / 2, by + bh / 2 + 4);
      }
      cx += iw;
    });

    // Legend
    const ly = by + bh + 20;
    items.forEach((it, i) => {
      const per = w < 480 ? 2 : 3, lx = mx + (i % per) * ((w - 60) / per);
      const row = Math.floor(i / per);
      ctx.fillStyle = it.color;
      ctx.fillRect(lx, ly + row * 20, 10, 10);
      ctx.font = '9px monospace'; ctx.textAlign = 'left'; ctx.fillStyle = MONO();
      ctx.fillText(it.label, lx + 16, ly + row * 20 + 9);
    });

    // Total
    ctx.font = '10px monospace'; ctx.fillStyle = MUTED(); ctx.textAlign = 'center';
    ctx.fillText('monthly ML infrastructure cost breakdown', w / 2, h - 10);
  }

  draw();
};

/* ─────────────────────────────────────────────────────────────
   21 — Model Registry — lifecycle states
   ───────────────────────────────────────────────────────────── */
DRAWS['model-registry'] = function () {
  const s = setupCanvas('regCanvas'); if (!s) return;
  flow(s, { nodes: [
    { label: 'Development', color: MUTED(), sub: 'v4.0' },
    { label: 'Staging', color: BLUE, sub: 'v3.0' },
    { label: 'Production', color: GREEN, sub: 'v2.0' },
    { label: 'Archived', color: PURPLE, sub: 'v1.0' },
  ], edges: [[0, 1], [1, 2], [2, 3], [2, 1, { label: 'rollback', color: RED, back: true }]] });
};

/* ─────────────────────────────────────────────────────────────
   22 — Lineage Tracking — lineage graph
   ───────────────────────────────────────────────────────────── */
DRAWS['lineage-tracking'] = function () {
  const s = setupCanvas('lineageCanvas'); if (!s) return;
  flow(s, { lanes: 3, nodes: [
    { at: 0, lane: 0, label: 'Raw Data', color: MUTED() },
    { at: 0, lane: 1, label: 'Code v3.2', color: MUTED() },
    { at: 0, lane: 2, label: 'Config', color: MUTED() },
    { at: 1, lane: .5, label: 'Features', color: BLUE },
    { at: 1, lane: 2, label: 'Params', color: BLUE },
    { at: 2, label: 'Model v7', color: GREEN },
    { at: 3, label: 'Prediction', color: ACCENT() },
  ], edges: [[0, 3], [1, 3], [2, 4], [3, 5], [4, 5], [5, 6]],
    note: ['full provenance chain → audit trail'] });
};

/* ─────────────────────────────────────────────────────────────
   23 — Fairness Audits — group comparison
   ───────────────────────────────────────────────────────────── */
DRAWS['fairness-audits'] = function () {
  const s = setupCanvas('fairCanvas'); if (!s) return;
  const { ctx, w, h } = s;

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const groups = [
      { name: 'Group A', posRate: 0.72, fpr: 0.08, fnr: 0.12 },
      { name: 'Group B', posRate: 0.58, fpr: 0.15, fnr: 0.20 },
    ];
    const metrics = ['Pos Rate', 'FPR', 'FNR'];
    const colors = [BLUE, GREEN, ACCENT()];

    const mx = w < 480 ? 24 : 80, my = 30, gw = w - mx - (w < 480 ? 12 : 40), gh = h - my - 50;
    const barW = 30, gap = 20;
    const groupW = metrics.length * barW + (metrics.length - 1) * 6;
    const totalW = groups.length * groupW + gap;
    const startX = mx + (gw - totalW) / 2;

    // Axes
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my + gh); ctx.lineTo(mx + gw, my + gh); ctx.stroke();

    groups.forEach((g, gi) => {
      const vals = [g.posRate, g.fpr, g.fnr];
      const gx = startX + gi * (groupW + gap);

      vals.forEach((v, vi) => {
        const x = gx + vi * (barW + 6);
        const bh2 = v * gh;
        ctx.fillStyle = colors[vi] + '55';
        ctx.fillRect(x, my + gh - bh2, barW, bh2);
        ctx.strokeStyle = colors[vi]; ctx.lineWidth = 1;
        ctx.strokeRect(x, my + gh - bh2, barW, bh2);

        ctx.fillStyle = colors[vi]; ctx.font = '8px monospace'; ctx.textAlign = 'center';
        ctx.fillText((v * 100).toFixed(0) + '%', x + barW / 2, my + gh - bh2 - 4);
      });

      ctx.fillStyle = MONO(); ctx.font = '10px monospace'; ctx.textAlign = 'center';
      ctx.fillText(g.name, gx + groupW / 2, my + gh + 16);
    });

    // 4/5 rule line
    const ratio = groups[1].posRate / groups[0].posRate;
    const ruleColor = ratio >= 0.8 ? GREEN : RED;
    ctx.fillStyle = ruleColor; ctx.font = '10px monospace'; ctx.textAlign = 'center';
    ctx.fillText('Disparate Impact: ' + ratio.toFixed(2) + (ratio >= 0.8 ? ' ✓' : ' ✕ (<0.8)'), w / 2, h - 8);

    // Legend
    metrics.forEach((m, i) => {
      ctx.fillStyle = colors[i]; ctx.font = '9px monospace'; ctx.textAlign = 'left';
      ctx.fillRect(mx + i * 70, my - 14, 8, 8);
      ctx.fillStyle = MONO();
      ctx.fillText(m, mx + i * 70 + 12, my - 6);
    });
  }

  draw();
};

/* ─────────────────────────────────────────────────────────────
   24 — Reproducibility — checklist visualization
   ───────────────────────────────────────────────────────────── */
DRAWS['reproducibility'] = function () {
  const s = setupCanvas('reproCanvas'); if (!s) return;
  const { ctx, w, h } = s;

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const items = [
      { label: 'Random Seed Fixed', done: true },
      { label: 'Dependencies Pinned', done: true },
      { label: 'Data Versioned (DVC)', done: true },
      { label: 'Environment Containerized', done: false },
      { label: 'Hardware Specs Recorded', done: false },
      { label: 'Config Committed', done: true },
    ];

    const mx = 40, my = 16, rowH = 34;
    const done = items.filter(i => i.done).length;
    const pct = Math.round(done / items.length * 100);

    // Progress bar
    const barW = w - 2 * mx, barH = 14;
    roundRect(ctx, mx, my, barW, barH, 3);
    ctx.fillStyle = BORDER() + '44'; ctx.fill();
    roundRect(ctx, mx, my, barW * done / items.length, barH, 3);
    ctx.fillStyle = GREEN + '55'; ctx.fill();
    ctx.font = '9px monospace'; ctx.fillStyle = GREEN; ctx.textAlign = 'center';
    ctx.fillText(pct + '% reproducible', mx + barW / 2, my + 11);

    // Checklist
    items.forEach((it, i) => {
      const y = my + barH + 10 + i * rowH;
      const icon = it.done ? '✓' : '✕';
      const color = it.done ? GREEN : RED;
      ctx.font = '13px monospace'; ctx.fillStyle = color; ctx.textAlign = 'left';
      ctx.fillText(icon, mx, y + 14);
      ctx.font = '11px monospace'; ctx.fillStyle = it.done ? MONO() : MUTED();
      ctx.fillText(it.label, mx + 22, y + 14);
    });
  }

  draw();
};

/* ─────────────────────────────────────────────────────────────
   25 — Incident Response — decision tree
   ───────────────────────────────────────────────────────────── */
DRAWS['incident-response'] = function () {
  const s = setupCanvas('incidentCanvas'); if (!s) return;
  flow(s, { down: true, lanes: 4, nodes: [
    { at: 0, span: 2, label: 'Alert Fires', color: RED },
    { at: 1, lane: .5, span: 2, label: 'Serving Error?', color: ACCENT() },
    { at: 1, lane: 2.5, span: 2, label: 'Accuracy Drop?', color: ACCENT() },
    { at: 2, lane: 0, label: 'Rollback!', color: RED },
    { at: 2, lane: 1, label: 'Fix + Hotfix', color: BLUE },
    { at: 2, lane: 2, label: 'Retrain', color: GREEN },
    { at: 2, lane: 3, label: 'Monitor', color: MUTED() },
  ], edges: [[0, 1], [0, 2],
    [1, 3, { label: 'critical', color: RED }], [1, 4, { label: 'fixable', color: BLUE }],
    [2, 5, { label: 'drift', color: GREEN }], [2, 6, { label: 'minor', color: MUTED() }]],
    note: ['→ blameless postmortem after every P0/P1'] });
};
