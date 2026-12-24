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
  const volSlider = document.getElementById('serveVol');
  const volV = document.getElementById('serveVolV');

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const vol = +volSlider.value;
    volV.textContent = vol + 'k/day';

    const patterns = [
      { name: 'Online', lat: 20, cost: lerp(0.3, 1, vol / 100), color: BLUE },
      { name: 'Batch', lat: 80, cost: lerp(0.1, 0.4, vol / 100), color: GREEN },
      { name: 'Stream', lat: 40, cost: lerp(0.5, 0.8, vol / 100), color: ACCENT() },
      { name: 'Edge', lat: 5, cost: 0.2, color: PURPLE },
    ];

    const mx = 60, my = 30, gw = w - mx - 30, gh = h - my - 40;

    // Axes
    ctx.strokeStyle = BORDER();
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my + gh); ctx.lineTo(mx + gw, my + gh); ctx.stroke();

    ctx.font = '9px monospace'; ctx.fillStyle = MUTED(); ctx.textAlign = 'center';
    ctx.fillText('Latency (ms)', mx + gw / 2, h - 4);
    ctx.save(); ctx.translate(12, my + gh / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('Relative Cost', 0, 0); ctx.restore();

    // Dots
    patterns.forEach(p => {
      const x = mx + (p.lat / 100) * gw;
      const y = my + gh - p.cost * gh;
      ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = p.color + '66'; ctx.fill();
      ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = p.color; ctx.font = '10px monospace'; ctx.textAlign = 'center';
      ctx.fillText(p.name, x, y - 14);
    });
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
  const batchSlider = document.getElementById('latBatch');
  const batchV = document.getElementById('latBatchV');
  const p50El = document.getElementById('latP50');
  const p99El = document.getElementById('latP99');

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const batch = +batchSlider.value;
    batchV.textContent = batch;

    const mx = 50, my = 20, gw = w - mx - 20, gh = h - my - 40;
    const baseLat = 10 + batch * 1.5;
    const spread = 3 + batch * 0.5;

    // Generate latency samples
    const samples = [];
    for (let i = 0; i < 200; i++) {
      let v = baseLat + spread * (Math.random() + Math.random() + Math.random() - 1.5);
      if (Math.random() < 0.05) v += spread * 3 * Math.random(); // tail
      samples.push(Math.max(1, v));
    }
    samples.sort((a, b) => a - b);
    const p50 = samples[Math.floor(samples.length * 0.5)];
    const p99 = samples[Math.floor(samples.length * 0.99)];
    p50El.textContent = p50.toFixed(1) + 'ms';
    p99El.textContent = p99.toFixed(1) + 'ms';

    const maxLat = (10 + batchSlider.max * 1.5) + (3 + batchSlider.max * 0.5) * 3.5; // one scale for every batch size, so that the picture moves

    // Histogram
    const bins = 60;
    const binW = maxLat / bins;
    const counts = new Array(bins).fill(0);
    samples.forEach(v => { const b = Math.min(bins - 1, Math.floor(v / binW)); counts[b]++; });
    const maxC = Math.max(...counts);

    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my + gh); ctx.lineTo(mx + gw, my + gh); ctx.stroke();

    const barW = gw / bins;
    counts.forEach((c, i) => {
      const bh2 = (c / maxC) * (gh - 10);
      const x = mx + i * barW;
      ctx.fillStyle = BLUE + '55';
      ctx.fillRect(x, my + gh - bh2, barW - 1, bh2);
    });

    // p50 line
    const p50x = mx + (p50 / maxLat) * gw;
    ctx.setLineDash([4, 3]); ctx.strokeStyle = ACCENT(); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(p50x, my); ctx.lineTo(p50x, my + gh); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = ACCENT(); ctx.font = '9px monospace'; ctx.textAlign = 'right';
    ctx.fillText('p50', p50x + 2, my - 4);

    // p99 line
    const p99x = mx + (p99 / maxLat) * gw;
    ctx.setLineDash([4, 3]); ctx.strokeStyle = RED; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(p99x, my); ctx.lineTo(p99x, my + gh); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = RED; ctx.font = '9px monospace';
    ctx.textAlign = 'left'; ctx.fillText('p99', Math.min(p99x - 2, w - 20), my - 4);

    // Axis label
    ctx.fillStyle = MUTED(); ctx.font = '9px monospace'; ctx.textAlign = 'center';
    ctx.fillText('Latency, 0 to ' + Math.round(maxLat) + ' ms', mx + gw / 2, h - 8);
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
  const sizeSlider = document.getElementById('gpuSize');
  const sizeV = document.getElementById('gpuSizeV');

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const modelSize = +sizeSlider.value;
    sizeV.textContent = modelSize + 'M';

    const cpuThroughput = Math.max(1, 500 / (1 + modelSize / 50));
    const gpuThroughput = Math.max(5, 5000 / (1 + modelSize / 200));
    const maxT = Math.max(cpuThroughput, gpuThroughput) * 1.2;

    const mx = w < 480 ? 64 : 90, my = 40, gw = w - mx - 92, bh = 40;
    const labels = ['CPU', 'GPU', 'GPU+TRT'];
    const values = [cpuThroughput, gpuThroughput, gpuThroughput * 1.8];
    const colors = [MUTED(), BLUE, GREEN];

    labels.forEach((label, i) => {
      const y = my + i * (bh + 16);
      const barW = (values[i] / Math.max(...values)) * gw;

      ctx.fillStyle = colors[i] + '33';
      roundRect(ctx, mx, y, barW, bh, 3);
      ctx.fill();
      ctx.strokeStyle = colors[i]; ctx.lineWidth = 1;
      roundRect(ctx, mx, y, barW, bh, 3);
      ctx.stroke();

      ctx.fillStyle = colors[i]; ctx.font = '11px monospace'; ctx.textAlign = 'right';
      ctx.fillText(label, mx - 10, y + bh / 2 + 4);

      ctx.textAlign = 'left'; ctx.font = '10px monospace';
      ctx.fillText(Math.round(values[i]) + ' pred/s', mx + barW + 8, y + bh / 2 + 4);
    });

    ctx.font = '10px monospace'; ctx.fillStyle = MUTED(); ctx.textAlign = 'left';
    ctx.fillText('throughput at ' + modelSize + 'M parameters', mx, my - 10);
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
  const sloSlider = document.getElementById('sloTarget');
  const sloV = document.getElementById('sloTargetV');

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const slo = +sloSlider.value;
    sloV.textContent = slo.toFixed(1) + '%';

    const budget = 100 - slo;
    const minutesPerMonth = 30 * 24 * 60;
    const downtimeMinutes = budget * minutesPerMonth / 100;

    const mx = 40, my = 30, gw = w - 80, gh = h - 70;

    // Budget bar
    const barH = 30;
    roundRect(ctx, mx, my, gw, barH, 4);
    ctx.fillStyle = GREEN + '22'; ctx.fill();
    ctx.strokeStyle = GREEN; ctx.lineWidth = 1; ctx.stroke();

    // Burned portion (simulate ~60% burned)
    const burned = 0.6;
    roundRect(ctx, mx, my, gw * burned, barH, 4);
    ctx.fillStyle = burned > 0.8 ? RED + '55' : ACCENT() + '44';
    ctx.fill();

    ctx.font = '10px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = MONO();
    ctx.fillText('Error Budget: ' + budget.toFixed(2) + '%  (' + Math.round(downtimeMinutes) + ' min/month)', mx + gw / 2, my + barH / 2 + 4);

    // Burn rate chart
    const cy = my + barH + 30, ch = gh - barH - 30;
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(mx, cy); ctx.lineTo(mx, cy + ch); ctx.lineTo(mx + gw, cy + ch); ctx.stroke();

    // Ideal burn line
    ctx.setLineDash([4, 3]); ctx.strokeStyle = MUTED(); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(mx, cy + ch); ctx.lineTo(mx + gw, cy); ctx.stroke();
    ctx.setLineDash([]);

    // Actual burn (faster early, then plateau)
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      const burn = Math.min(1, t < 0.3 ? t * 2.5 : 0.75 + (t - 0.3) * 0.36);
      const x = mx + t * gw;
      const y = cy + ch - burn * ch;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.stroke();

    ctx.font = '9px monospace'; ctx.textAlign = 'left'; ctx.fillStyle = MUTED();
    ctx.fillText('budget burn rate', mx, cy - 6);
    ctx.fillStyle = RED; ctx.fillText('● actual', mx + gw - 100, cy - 6);
    ctx.fillStyle = MUTED(); ctx.fillText('● ideal', mx + gw - 50, cy - 6);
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

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const runs = [
      { name: 'Run #1', auc: 0.91, f1: 0.84, lr: '0.01', depth: 6 },
      { name: 'Run #2', auc: 0.93, f1: 0.87, lr: '0.005', depth: 8 },
      { name: 'Run #3', auc: 0.942, f1: 0.873, lr: '0.003', depth: 10 },
      { name: 'Run #4', auc: 0.935, f1: 0.86, lr: '0.001', depth: 12 },
    ];
    const colors = [MUTED(), BLUE, GREEN, ACCENT()];

    const mx = 60, my = 30, gw = w - mx - 30, gh = h - my - 40;

    // Axes
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my + gh); ctx.lineTo(mx + gw, my + gh); ctx.stroke();

    ctx.font = '9px monospace'; ctx.fillStyle = MUTED(); ctx.textAlign = 'center';
    ctx.fillText('AUC', mx + gw / 2, h - 4);

    // Bar chart
    const barW = gw / (runs.length * 2 + 1);
    runs.forEach((r, i) => {
      const x = mx + barW + i * barW * 2;
      const bh2 = ((r.auc - 0.85) / 0.15) * gh;
      ctx.fillStyle = colors[i] + '77';
      ctx.fillRect(x, my + gh - bh2, barW * 1.5, bh2);
      ctx.strokeStyle = colors[i]; ctx.lineWidth = 1;
      ctx.strokeRect(x, my + gh - bh2, barW * 1.5, bh2);

      ctx.fillStyle = colors[i]; ctx.font = '10px monospace'; ctx.textAlign = 'center';
      ctx.fillText(r.name, x + barW * 0.75, my + gh + 14);
      ctx.font = '9px monospace';
      ctx.fillText(r.auc.toFixed(3), x + barW * 0.75, my + gh - bh2 - 6);
    });

    // Best marker
    ctx.fillStyle = GREEN; ctx.font = '10px monospace'; ctx.textAlign = 'left';
    ctx.fillText('★ best: Run #3', mx + 10, my + 14);
  }

  draw();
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
  const sparSlider = document.getElementById('compSparsity');
  const sparV = document.getElementById('compSparsityV');
  const accEl = document.getElementById('compAcc');

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const sparsity = +sparSlider.value;
    sparV.textContent = sparsity + '%';

    // Accuracy model: stays flat until ~70% sparsity, then drops
    const acc = sparsity < 50 ? 0.95 - sparsity * 0.0002 : sparsity < 80 ? 0.94 - (sparsity - 50) * 0.003 : 0.85 - (sparsity - 80) * 0.01;
    accEl.textContent = (acc * 100).toFixed(1) + '%';
    accEl.style.color = acc > 0.9 ? GREEN : acc > 0.85 ? ACCENT() : RED;

    const mx = 50, my = 20, gw = w - mx - 30, gh = h - my - 40;

    // Axes
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my + gh); ctx.lineTo(mx + gw, my + gh); ctx.stroke();

    ctx.font = '9px monospace'; ctx.fillStyle = MUTED(); ctx.textAlign = 'center';
    ctx.fillText('Sparsity %', mx + gw / 2, h - 4);

    // Curve
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const a = i < 50 ? 0.95 - i * 0.0002 : i < 80 ? 0.94 - (i - 50) * 0.003 : 0.85 - (i - 80) * 0.01;
      const x = mx + (i / 100) * gw;
      const y = my + gh - ((a - 0.6) / 0.4) * gh;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.stroke();

    // Current point
    const cx2 = mx + (sparsity / 100) * gw;
    const cy2 = my + gh - ((acc - 0.6) / 0.4) * gh;
    ctx.beginPath(); ctx.arc(cx2, cy2, 5, 0, Math.PI * 2);
    ctx.fillStyle = ACCENT(); ctx.fill();
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2; ctx.stroke();

    // Compression ratio label
    const ratio = (1 / (1 - sparsity / 100)).toFixed(1);
    ctx.fillStyle = ACCENT(); ctx.font = '10px monospace'; ctx.textAlign = 'left';
    ctx.fillText(ratio + '× compression', mx + 10, my + 14);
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

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const data = [
      { label: 'FP32', speed: 1, acc: 1, mem: 1, color: MUTED() },
      { label: 'FP16', speed: 2, acc: 0.998, mem: 0.5, color: BLUE },
      { label: 'INT8 PTQ', speed: 3, acc: 0.98, mem: 0.25, color: GREEN },
      { label: 'INT8 QAT', speed: 3, acc: 0.995, mem: 0.25, color: ACCENT() },
    ];

    const mx = w < 480 ? 72 : 90, my = 30, gw = w - mx - 136, bh = 28;

    data.forEach((d, i) => {
      const y = my + i * (bh + 16);
      const barW = (d.speed / 3) * gw;

      roundRect(ctx, mx, y, barW, bh, 3);
      ctx.fillStyle = d.color + '44'; ctx.fill();
      ctx.strokeStyle = d.color; ctx.lineWidth = 1;
      roundRect(ctx, mx, y, barW, bh, 3); ctx.stroke();

      ctx.fillStyle = d.color; ctx.font = '10px monospace'; ctx.textAlign = 'right';
      ctx.fillText(d.label, mx - 8, y + bh / 2 + 4);
      ctx.textAlign = 'left';
      ctx.fillText(d.speed + '× speed  ' + (d.acc * 100).toFixed(1) + '% acc', mx + barW + 8, y + bh / 2 + 4);
    });

    ctx.font = '10px monospace'; ctx.fillStyle = MUTED(); ctx.textAlign = 'left';
    ctx.fillText('relative inference speed', mx, my - 10);
  }

  draw();
};

/* ─────────────────────────────────────────────────────────────
   18 — Caching — hit rate vs latency
   ───────────────────────────────────────────────────────────── */
DRAWS['caching-layers'] = function () {
  const s = setupCanvas('cacheCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const hitSlider = document.getElementById('cacheHit');
  const hitV = document.getElementById('cacheHitV');
  const latEl = document.getElementById('cacheLatV');

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const hitRate = +hitSlider.value;
    hitV.textContent = hitRate + '%';

    const cacheLatency = 0.5; // ms
    const modelLatency = 50; // ms
    const avgLatency = (hitRate / 100) * cacheLatency + (1 - hitRate / 100) * modelLatency;
    latEl.textContent = avgLatency.toFixed(1) + 'ms';

    const mx = 50, my = 20, gw = w - mx - 30, gh = h - my - 40;

    // Axes
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my + gh); ctx.lineTo(mx + gw, my + gh); ctx.stroke();

    ctx.font = '9px monospace'; ctx.fillStyle = MUTED(); ctx.textAlign = 'center';
    ctx.fillText('Cache Hit Rate %', mx + gw / 2, h - 4);

    // Curve
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const lat = (i / 100) * cacheLatency + (1 - i / 100) * modelLatency;
      const x = mx + (i / 100) * gw;
      const y = my + (lat / modelLatency) * gh;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.stroke();

    // Current point
    const cx2 = mx + (hitRate / 100) * gw;
    const cy2 = my + (avgLatency / modelLatency) * gh;
    ctx.beginPath(); ctx.arc(cx2, cy2, 5, 0, Math.PI * 2);
    ctx.fillStyle = ACCENT(); ctx.fill();

    // Savings label
    const savings = ((1 - avgLatency / modelLatency) * 100).toFixed(0);
    ctx.fillStyle = GREEN; ctx.font = '10px monospace'; ctx.textAlign = 'left';
    ctx.fillText(savings + '% latency reduction', mx + 10, my + 14);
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
