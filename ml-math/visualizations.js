/* ═══════════════════════════════════════════════════════════════
   ML Math — Visualizations Engine
   Canvas-based interactive visualizations for all 37+ topics
   ═══════════════════════════════════════════════════════════════ */

const DRAWS = {};
const DPR = window.devicePixelRatio || 1;

/* ── Helpers ── */
function setupCanvas(id) {
  const c = document.getElementById(id);
  if (!c) return null;
  // Cache the intended logical height once. Setting c.height writes back to
  // the height attribute, so re-reading getAttribute('height') on a later
  // call (e.g. after clicking a control) would return the DPR-scaled value
  // and compound it — doubling the canvas each time and pushing the drawing
  // off-buffer. Reading from the cached base height keeps redraws stable.
  if (c.dataset.baseH === undefined) c.dataset.baseH = String(parseInt(c.getAttribute('height') || 240));
  const baseH = parseInt(c.dataset.baseH);
  const rect = c.parentElement.getBoundingClientRect();
  // A hidden topic measures 0 wide, which would make w negative — a negative
  // ellipse radius throws, and the degenerate buffer plus explicit style.width
  // never recovers. Bail and let the caller retry when it is on screen.
  if (rect.width < 3) return null;
  const w = rect.width - 2;
  c.style.width = w + 'px';
  c.width = w * DPR;
  c.height = baseH * DPR;
  const ctx = c.getContext('2d');
  ctx.scale(DPR, DPR);
  return { c, ctx, w, h: baseH };
}

function getCSS(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
// A label that may lie across a line or a dot: the ground is cleared around its letters
function textOver(ctx, text, x, y) {
  ctx.save();
  ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = getCSS('--bg');
  ctx.strokeText(text, x, y);
  ctx.restore();
  ctx.fillText(text, x, y);
}
function lerp(a, b, t) { return a + (b - a) * t; }

/* ═══════════════════════════════════════════════════════════════
   01 — Vectors & Matrices
   ═══════════════════════════════════════════════════════════════ */
DRAWS['vectors'] = function() {
  const s = setupCanvas('vecCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.35;
  const aA = document.getElementById('vecA');
  const aB = document.getElementById('vecB');
  if (!aA || !aB) return;

  function draw() {
    const angA = +aA.value * Math.PI / 180;
    const angB = +aB.value * Math.PI / 180;
    document.getElementById('vecAv').textContent = aA.value + '°';
    document.getElementById('vecBv').textContent = aB.value + '°';

    ctx.clearRect(0, 0, w, h);
    // grid
    ctx.strokeStyle = getCSS('--border'); ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();

    // vectors
    const ax = cx + r * Math.cos(angA), ay = cy - r * Math.sin(angA);
    const bx = cx + r * Math.cos(angB), by = cy - r * Math.sin(angB);

    drawArrow(ctx, cx, cy, ax, ay, getCSS('--accent'), 2.5);
    drawArrow(ctx, cx, cy, bx, by, getCSS('--accent3'), 2.5);

    // labels
    ctx.font = '13px ' + getCSS('--mono');
    ctx.fillStyle = getCSS('--accent'); ctx.fillText('A', ax + 8, ay - 4);
    ctx.fillStyle = getCSS('--accent3'); ctx.fillText('B', bx + 8, by - 4);

    // dot product
    const dot = Math.cos(angA) * Math.cos(angB) + Math.sin(angA) * Math.sin(angB);
    document.getElementById('vecDot').textContent = dot.toFixed(3);

    // arc
    ctx.beginPath();
    ctx.arc(cx, cy, 30, -angB, -angA, angA > angB);
    ctx.strokeStyle = getCSS('--accent4'); ctx.lineWidth = 1.5; ctx.stroke();
  }

  aA.oninput = draw; aB.oninput = draw;
  draw();
};

function drawArrow(ctx, x1, y1, x2, y2, color, lw) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 10 * Math.cos(ang - 0.3), y2 - 10 * Math.sin(ang - 0.3));
  ctx.lineTo(x2 - 10 * Math.cos(ang + 0.3), y2 - 10 * Math.sin(ang + 0.3));
  ctx.fill();
}

/* ═══════════════════════════════════════════════════════════════
   02 — Linear Regression
   ═══════════════════════════════════════════════════════════════ */
let linData;
DRAWS['linear'] = function() {
  const s = setupCanvas('linCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  if (!linData) {
    linData = [];
    for (let i = 0; i < 20; i++) {
      const x = -2 + 4 * Math.random();
      linData.push({ x, y: 0.8 * x + 0.3 + (Math.random() - 0.5) * 1.2 });
    }
  }
  const wSlider = document.getElementById('linW');
  const bSlider = document.getElementById('linB');
  if (!wSlider || !bSlider) return;

  function toScreen(vx, vy) {
    return { sx: (vx + 3) / 6 * w, sy: h - (vy + 3) / 6 * h };
  }

  function draw() {
    const cw = +wSlider.value, cb = +bSlider.value;
    document.getElementById('linWv').textContent = cw.toFixed(2);
    document.getElementById('linBv').textContent = cb.toFixed(2);
    ctx.clearRect(0, 0, w, h);
    // axes
    ctx.strokeStyle = getCSS('--border'); ctx.lineWidth = 0.5;
    const o = toScreen(0, 0);
    ctx.beginPath(); ctx.moveTo(0, o.sy); ctx.lineTo(w, o.sy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(o.sx, 0); ctx.lineTo(o.sx, h); ctx.stroke();
    // data
    let mse = 0;
    linData.forEach(d => {
      const p = toScreen(d.x, d.y);
      const pred = cw * d.x + cb;
      const pp = toScreen(d.x, pred);
      // error line
      ctx.strokeStyle = 'rgba(42,68,184,0.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.sx, p.sy); ctx.lineTo(pp.sx, pp.sy); ctx.stroke();
      // point
      ctx.fillStyle = getCSS('--accent3');
      ctx.beginPath(); ctx.arc(p.sx, p.sy, 4, 0, Math.PI * 2); ctx.fill();
      mse += (d.y - pred) ** 2;
    });
    mse /= linData.length;
    document.getElementById('linMSE').textContent = mse.toFixed(3);
    // line
    const l1 = toScreen(-3, cw * -3 + cb), l2 = toScreen(3, cw * 3 + cb);
    ctx.strokeStyle = getCSS('--accent'); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(l1.sx, l1.sy); ctx.lineTo(l2.sx, l2.sy); ctx.stroke();
  }

  wSlider.oninput = draw; bSlider.oninput = draw;
  draw();

  // Best fit
  window.bestFit = function() {
    const n = linData.length;
    let sx = 0, sy = 0, sxy = 0, sx2 = 0;
    linData.forEach(d => { sx += d.x; sy += d.y; sxy += d.x * d.y; sx2 += d.x * d.x; });
    const bw = (n * sxy - sx * sy) / (n * sx2 - sx * sx);
    const bb = (sy - bw * sx) / n;
    wSlider.value = bw.toFixed(2); bSlider.value = bb.toFixed(2);
    draw();
  };
};

/* ═══════════════════════════════════════════════════════════════
   03 — Logistic Regression
   ═══════════════════════════════════════════════════════════════ */
DRAWS['logistic'] = function() {
  const s = setupCanvas('logCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const wSl = document.getElementById('logW');
  const bSl = document.getElementById('logBias');
  if (!wSl || !bSl) return;

  function sigmoid(x) { return 1 / (1 + Math.exp(-x)); }

  function draw() {
    const cw = +wSl.value, cb = +bSl.value;
    document.getElementById('logWv').textContent = cw.toFixed(1);
    document.getElementById('logBiasV').textContent = cb.toFixed(1);
    ctx.clearRect(0, 0, w, h);
    // axes
    ctx.strokeStyle = getCSS('--border'); ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
    // sigmoid curve
    ctx.strokeStyle = getCSS('--accent'); ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let px = 0; px <= w; px++) {
      const x = (px / w) * 12 - 6;
      const y = sigmoid(cw * x + cb);
      const py = h - y * h * 0.9 - h * 0.05;
      if (px === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    // decision boundary (where sigmoid = 0.5 → wx+b=0 → x=-b/w)
    if (Math.abs(cw) > 0.01) {
      const dbx = -cb / cw;
      const px = ((dbx + 6) / 12) * w;
      if (px > 0 && px < w) {
        ctx.strokeStyle = getCSS('--accent2'); ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '11px ' + getCSS('--mono');
        ctx.fillStyle = getCSS('--accent2');
        ctx.textAlign = px > w - 70 ? 'right' : 'left';
        textOver(ctx, 'boundary', px + (px > w - 70 ? -6 : 6), cw > 0 ? h - 16 : 20);
        ctx.textAlign = 'left';
      }
    }
    // labels
    ctx.font = '10px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
    textOver(ctx, 'P=1', 6, h * 0.05 + 16); textOver(ctx, 'P=0', 6, h * 0.95 - 10);
  }

  wSl.oninput = draw; bSl.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   04 — Gradient Descent
   ═══════════════════════════════════════════════════════════════ */
let gdAnim = null, gdAt = 0;
const gdLoss = t => (t - 0.5) ** 2 + 0.3 * Math.sin(3 * t) + 1;
const gdGrad = t => 2 * (t - 0.5) + 0.9 * Math.cos(3 * t);

// Every point on the way down from x = 3 with the learning rate that is set
function gdPath() {
  const lr = +(document.getElementById('gdLR')?.value || 0.1), path = [3];
  while (path.length <= 200 && Math.abs(gdGrad(path[path.length - 1])) >= 0.001) {
    const x = path[path.length - 1];
    path.push(Math.max(-1, Math.min(4, x - lr * gdGrad(x))));
  }
  return path;
}

DRAWS['gradient'] = function() {
  const s = setupCanvas('gdCanvas'); if (!s) return;
  const { ctx, w, h } = s, path = gdPath(), x = path[Math.min(gdAt, path.length - 1)];
  ctx.clearRect(0, 0, w, h);
  const toX = t => ((t + 1) / 5) * w, toY = t => h - (gdLoss(t) / 15) * h * 0.85 - h * 0.05;
  // loss landscape: L(x) = (x-0.5)^2 + 0.3*sin(3x) + 1
  ctx.strokeStyle = getCSS('--accent3'); ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = 0; px <= w; px++) {
    const t = (px / w) * 5 - 1;
    if (px === 0) ctx.moveTo(px, toY(t)); else ctx.lineTo(px, toY(t));
  }
  ctx.stroke();
  // the way down: one dot for each step
  ctx.strokeStyle = ctx.fillStyle = getCSS('--accent'); ctx.lineWidth = 1;
  ctx.globalAlpha = 0.45;
  ctx.beginPath(); path.forEach((t, i) => { i ? ctx.lineTo(toX(t), toY(t)) : ctx.moveTo(toX(t), toY(t)); }); ctx.stroke();
  path.forEach(t => { ctx.beginPath(); ctx.arc(toX(t), toY(t), 3, 0, Math.PI * 2); ctx.fill(); });
  ctx.globalAlpha = 1;
  // ball
  ctx.beginPath(); ctx.arc(toX(x), toY(x), 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = getCSS('--text'); ctx.font = '11px ' + getCSS('--mono');
  textOver(ctx, 'L=' + gdLoss(x).toFixed(2), toX(x) - 54, toY(x) - 10);
  ctx.fillStyle = getCSS('--muted'); ctx.textAlign = 'center';
  ctx.fillText(path.length > 200 ? 'More than 200 steps to the bottom' : `${path.length - 1} steps to the bottom`, w / 2, 18);
  ctx.textAlign = 'start';
  document.getElementById('gdSteps').textContent = Math.min(gdAt, path.length - 1);
};

window.runGD = function() {
  clearInterval(gdAnim);
  const end = gdPath().length - 1;
  gdAt = 0; DRAWS['gradient']();
  gdAnim = setInterval(() => {
    gdAt++; DRAWS['gradient']();
    if (gdAt >= end) clearInterval(gdAnim);
  }, 60);
};

window.resetGD = function() { clearInterval(gdAnim); gdAt = 0; DRAWS['gradient'](); };

/* ═══════════════════════════════════════════════════════════════
   05 — Activation Functions
   ═══════════════════════════════════════════════════════════════ */
DRAWS['activation'] = function() { showAct('relu'); };

window.showAct = function(name) {
  const s = setupCanvas('actCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const sigmoid = x => 1 / (1 + Math.exp(-x));
  const fns = {
    sigmoid: { f: sigmoid, d: x => sigmoid(x) * (1 - sigmoid(x)), range: [-6, 6], desc: 'Range (0,1). Saturates for |x|>4 → vanishing gradients.' },
    relu: { f: x => Math.max(0, x), d: x => x > 0 ? 1 : 0, range: [-4, 4], desc: 'Dead neurons for x<0, but fast and works great in practice.' },
    tanh: { f: Math.tanh, d: x => 1 - Math.tanh(x) ** 2, range: [-4, 4], desc: 'Range (-1,1). Zero-centered but still saturates.' },
    gelu: { f: x => 0.5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x ** 3))), d: null, range: [-4, 4], desc: 'Smooth ReLU variant. Default in BERT, GPT.' },
    silu: { f: x => x * sigmoid(x), d: null, range: [-4, 4], desc: 'x·σ(x). Non-monotonic. Used in LLaMA, EfficientNet.' },
  };
  const fn = fns[name]; if (!fn) return;

  ctx.clearRect(0, 0, w, h);
  const [lo, hi] = fn.range;
  const toX = v => (v - lo) / (hi - lo) * w;
  const toY = v => h / 2 - v * h * 0.25;
  // axes
  ctx.strokeStyle = getCSS('--border'); ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toX(0), 0); ctx.lineTo(toX(0), h); ctx.stroke();
  // function
  ctx.strokeStyle = getCSS('--accent'); ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let px = 0; px <= w; px++) {
    const x = lo + (px / w) * (hi - lo);
    const y = toY(fn.f(x));
    if (px === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
  }
  ctx.stroke();
  // derivative (dashed)
  if (fn.d) {
    ctx.strokeStyle = getCSS('--accent3'); ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (let px = 0; px <= w; px++) {
      const x = lo + (px / w) * (hi - lo);
      const y = toY(fn.d(x));
      if (px === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
    }
    ctx.stroke(); ctx.setLineDash([]);
  }
  // label
  ctx.font = 'bold 13px ' + getCSS('--mono');
  ctx.fillStyle = getCSS('--accent'); textOver(ctx, name.toUpperCase(), 12, 20);
  ctx.font = '11px ' + getCSS('--sans'); ctx.fillStyle = getCSS('--muted');
  textOver(ctx, fn.desc, 12, 38);
  // info box
  const info = document.getElementById('actInfo');
  if (info) info.innerHTML = `<span style="font-family:var(--mono);font-size:11px;color:var(--muted)">Solid = f(x) &nbsp;|&nbsp; Dashed = f'(x)</span>`;
};

/* ═══════════════════════════════════════════════════════════════
   06 — Bias-Variance
   ═══════════════════════════════════════════════════════════════ */
DRAWS['bias-variance'] = function() {
  const sl = document.getElementById('bvSlider');
  if (sl) drawBV(sl.value);
};

window.drawBV = function(val) {
  const s = setupCanvas('bvCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const v = +val;
  document.getElementById('bvVal').textContent = v.toFixed(1);
  ctx.clearRect(0, 0, w, h);
  const pad = 40;
  const pw = w - pad * 2, ph = h - pad * 2;
  // curves
  const n = 100;
  ctx.lineWidth = 2.5;
  for (let pass = 0; pass < 3; pass++) {
    ctx.strokeStyle = pass === 0 ? getCSS('--accent') : pass === 1 ? getCSS('--accent3') : getCSS('--accent4');
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = pad + t * pw;
      let y;
      if (pass === 0) y = 3 / (1 + t * 10); // bias²
      else if (pass === 1) y = 0.1 + t * t * 4; // variance
      else y = 3 / (1 + t * 10) + 0.1 + t * t * 4; // total
      const py = pad + ph - (y / 5) * ph;
      if (i === 0) ctx.moveTo(x, py); else ctx.lineTo(x, py);
    }
    ctx.stroke();
  }
  // marker
  const t = (v - 1) / 9;
  const mx = pad + t * pw;
  ctx.strokeStyle = getCSS('--text'); ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(mx, pad); ctx.lineTo(mx, pad + ph); ctx.stroke();
  ctx.setLineDash([]);
  // values
  const bias2 = 3 / (1 + t * 10);
  const variance = 0.1 + t * t * 4;
  document.getElementById('bvBias').textContent = bias2.toFixed(2);
  document.getElementById('bvVar').textContent = variance.toFixed(2);
  // legend
  ctx.font = '11px ' + getCSS('--mono');
  ctx.fillStyle = getCSS('--accent'); ctx.fillText('Bias²', pad, 20);
  ctx.fillStyle = getCSS('--accent3'); ctx.fillText('Variance', pad + 54, 20);
  ctx.fillStyle = getCSS('--accent4'); ctx.fillText('Total', pad + 128, 20);
  ctx.fillStyle = getCSS('--muted'); ctx.fillText('Complexity →', w / 2 - 30, h - 8);
};

/* ═══════════════════════════════════════════════════════════════
   07 — Loss Functions
   ═══════════════════════════════════════════════════════════════ */
DRAWS['loss'] = function() { drawLossCanvas(+(document.getElementById('errSlider')?.value || 1)); };

function drawLossCanvas(errVal) {
  const s = setupCanvas('lossCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const pad = 30;
  const maxX = 3, maxY = 9;
  const funcs = [
    { name: 'MSE', fn: x => x * x, color: getCSS('--accent') },
    { name: 'MAE', fn: x => Math.abs(x), color: getCSS('--accent2') },
    { name: 'Huber', fn: x => Math.abs(x) <= 1 ? 0.5 * x * x : Math.abs(x) - 0.5, color: getCSS('--accent3') },
  ];
  funcs.forEach(f => {
    ctx.strokeStyle = f.color; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let px = 0; px <= w; px++) {
      const x = (px / w) * maxX * 2 - maxX;
      const y = h - pad - (f.fn(x) / maxY) * (h - pad * 2);
      if (px === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
    }
    ctx.stroke();
  });
  // vertical indicator at current error value
  if (errVal !== undefined) {
    const ex = ((errVal + maxX) / (maxX * 2)) * w;
    ctx.strokeStyle = getCSS('--text'); ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(ex, pad); ctx.lineTo(ex, h - pad); ctx.stroke();
    ctx.setLineDash([]);
    // dots on each curve
    funcs.forEach(f => {
      const y = h - pad - (f.fn(errVal) / maxY) * (h - pad * 2);
      ctx.fillStyle = f.color;
      ctx.beginPath(); ctx.arc(ex, y, 5, 0, Math.PI * 2); ctx.fill();
    });
  }
  // legend
  ctx.font = '11px ' + getCSS('--mono');
  funcs.forEach((f, i) => {
    ctx.fillStyle = f.color;
    ctx.fillText(f.name, w / 2 - 58 + i * 42, 18);
  });
  // slider callback
  window.onErrSlider = function(val) {
    const v = +val;
    document.getElementById('errVal').textContent = v.toFixed(2);
    document.getElementById('mseP').textContent = (v * v).toFixed(3);
    document.getElementById('maeP').textContent = v.toFixed(3);
    drawLossCanvas(v);
  };
}

/* ═══════════════════════════════════════════════════════════════
   08 — Backpropagation
   ═══════════════════════════════════════════════════════════════ */
let bpAnim = null;
DRAWS['backprop'] = function() {
  const s = setupCanvas('bpCanvas'); if (!s) return;
  drawBPState(s.ctx, s.w, s.h, -1);
};

function drawBPState(ctx, w, h, phase) {
  ctx.clearRect(0, 0, w, h);
  const layers = [{ x: w * 0.1, n: 3, label: 'Input' }, { x: w * 0.35, n: 4, label: 'Hidden 1' }, { x: w * 0.6, n: 4, label: 'Hidden 2' }, { x: w * 0.85, n: 2, label: 'Output' }];
  // connections
  for (let l = 0; l < layers.length - 1; l++) {
    const a = layers[l], b = layers[l + 1];
    for (let i = 0; i < a.n; i++) {
      for (let j = 0; j < b.n; j++) {
        const y1 = 40 + (i / (a.n - 1 || 1)) * (h - 80);
        const y2 = 40 + (j / (b.n - 1 || 1)) * (h - 80);
        ctx.strokeStyle = getCSS(['--accent3', '--accent', '--accent2'][phase] || '--border');
        ctx.lineWidth = phase < 0 ? 0.5 : 1.5;
        ctx.beginPath(); ctx.moveTo(a.x, y1); ctx.lineTo(b.x, y2); ctx.stroke();
      }
    }
  }
  // nodes
  layers.forEach(l => {
    for (let i = 0; i < l.n; i++) {
      const y = 40 + (i / (l.n - 1 || 1)) * (h - 80);
      ctx.fillStyle = getCSS('--bg'); ctx.strokeStyle = getCSS('--accent3'); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(l.x, y, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.font = '10px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
    ctx.textAlign = 'center'; ctx.fillText(l.label, l.x, h - 4); ctx.textAlign = 'start';
  });
  // phase label
  const labels = ['→ Forward Pass', '← Backward Pass (gradients)', '✓ Weight Update'];
  if (phase >= 0 && phase < labels.length) {
    ctx.font = 'bold 13px ' + getCSS('--mono');
    ctx.fillStyle = getCSS(['--accent3', '--accent', '--accent2'][phase]);
    ctx.fillText(labels[phase], 10, 20);
  }
}

window.animBP = function() {
  if (bpAnim) return;
  const s = setupCanvas('bpCanvas'); if (!s) return;
  let phase = 0;
  drawBPState(s.ctx, s.w, s.h, phase);
  document.getElementById('bpMsg').textContent = 'Running...';
  bpAnim = setInterval(() => {
    phase++;
    if (phase > 2) { clearInterval(bpAnim); bpAnim = null; document.getElementById('bpMsg').textContent = 'Done'; return; }
    drawBPState(s.ctx, s.w, s.h, phase);
  }, 1200);
};

window.resetBP = function() {
  if (bpAnim) { clearInterval(bpAnim); bpAnim = null; }
  document.getElementById('bpMsg').textContent = 'Click Animate';
  DRAWS['backprop']();
};

/* ═══════════════════════════════════════════════════════════════
   09 — Optimizers
   ═══════════════════════════════════════════════════════════════ */
let optAnim = null;
// A long, narrow valley, f = ½(x² + 20y²), and the published update rule of each method
const OPTS = [
  { id: 'sgd', name: 'SGD', color: '--accent' },
  { id: 'momentum', name: 'Momentum', color: '--accent2' },
  { id: 'adam', name: 'Adam', color: '--accent3' },
];
function optPath(id, w, h) {
  const p = [w * 0.58, -h * 0.26], v = [0, 0], m = [0, 0], path = [p.slice()];
  for (let t = 1; t <= 120 && Math.hypot(...p) > 1; t++) {
    const g = [p[0], 20 * p[1]];
    for (let k = 0; k < 2; k++) {
      if (id === 'sgd') p[k] -= 0.09 * g[k];
      else if (id === 'momentum') { v[k] = 0.9 * v[k] - 0.01 * g[k]; p[k] += v[k]; }
      else {
        m[k] = 0.9 * m[k] + 0.1 * g[k]; v[k] = 0.999 * v[k] + 0.001 * g[k] * g[k];
        p[k] -= 0.03 * w * (m[k] / (1 - 0.9 ** t)) / (Math.sqrt(v[k] / (1 - 0.999 ** t)) + 1e-8);
      }
    }
    path.push(p.slice());
  }
  return path;
}
DRAWS['optimizers'] = function() { drawOpt(); };

// All three paths, or only the first steps of one of them
function drawOpt(id, steps) {
  const s = setupCanvas('optCanvas'); if (!s) return;
  const { ctx, w, h } = s, cx = w * 0.32, cy = h * 0.52;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = getCSS('--muted'); ctx.lineWidth = 0.5;
  for (let r = w * 0.12; r < w * 2.4; r *= 1.45) { ctx.beginPath(); ctx.ellipse(cx, cy, r, r / Math.sqrt(20), 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.font = '11px ' + getCSS('--mono');
  OPTS.forEach((o, i) => {
    const on = !id || o.id === id;
    ctx.globalAlpha = on ? 1 : 0.25;
    const path = optPath(o.id, w, h).slice(0, on && id ? steps + 1 : undefined);
    ctx.strokeStyle = ctx.fillStyle = getCSS(o.color); ctx.lineWidth = 2;
    ctx.beginPath(); path.forEach(([x, y]) => ctx.lineTo(cx + x, cy + y)); ctx.stroke();
    path.forEach(([x, y], k) => { ctx.beginPath(); ctx.arc(cx + x, cy + y, k === path.length - 1 ? 4 : 1.8, 0, Math.PI * 2); ctx.fill(); });
    textOver(ctx, o.name, 10 + [0, 36, 104][i], 18);
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = getCSS('--muted');
  textOver(ctx, 'start', Math.min(w - 38, cx + w * 0.58 - 14), cy - h * 0.26 - 10);
  textOver(ctx, 'minimum', cx - 24, cy + 26);
}

window.runOptAnim = function(id) {
  clearInterval(optAnim);
  const n = optPath(id, 600, 240).length;
  let i = 0;
  drawOpt(id, 0);
  optAnim = setInterval(() => { drawOpt(id, ++i); if (i >= n) clearInterval(optAnim); }, 50);
};

window.resetOpt = function() {
  if (optAnim) { clearInterval(optAnim); optAnim = null; }
  DRAWS['optimizers']();
};

/* ═══════════════════════════════════════════════════════════════
   10 — Regularization
   ═══════════════════════════════════════════════════════════════ */
let currentReg = 'l2';
DRAWS['regularization'] = function() { drawReg('l2'); updateRegPlayground(); };

// The loss is a bowl, ½(w − best)ᵀ·H·(w − best). The weights that make loss plus penalty smallest:
const REG = { best: [2.2, 0.7], H: [[1, 0.3], [0.3, 1]] };
function regWeights(type, lambda) {
  const { best, H } = REG, b = H.map(row => row[0] * best[0] + row[1] * best[1]);
  if (type === 'l2') { const p = H[0][0] + 2 * lambda, q = H[1][1] + 2 * lambda, d = p * q - H[0][1] ** 2; return [(b[0] * q - b[1] * H[0][1]) / d, (b[1] * p - b[0] * H[0][1]) / d]; }
  const w = [...best]; // one weight at a time: pull it λ closer to zero, and stop at zero
  for (let i = 0; i < 200; i++) for (const k of [0, 1]) { const g = b[k] - H[k][1 - k] * w[1 - k]; w[k] = Math.sign(g) * Math.max(0, Math.abs(g) - lambda) / H[k][k]; }
  return w;
}
window.drawReg = function(type) {
  currentReg = type;
  const s = setupCanvas('regCanvas'); if (!s) return;
  const { ctx, w, h } = s, lambda = +(document.getElementById('regLambda')?.value || 1), { best, H } = REG;
  document.getElementById('regLVal').textContent = lambda.toFixed(1);
  ctx.clearRect(0, 0, w, h);
  const unit = Math.min((h - 60) / 3.1, w / 5.4), ox = w / 2 - unit * 1.15, oy = 30 + unit * 1.75, X = v => ox + v * unit, Y = v => oy - v * unit;
  const at = regWeights(type, lambda), loss = v => { const a = v[0] - best[0], b = v[1] - best[1]; return (H[0][0] * a * a + 2 * H[0][1] * a * b + H[1][1] * b * b) / 2; };
  ctx.save(); ctx.beginPath(); ctx.rect(0, 26, w, h - 52); ctx.clip();
  ctx.strokeStyle = getCSS('--border'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(w, oy); ctx.moveTo(ox, 26); ctx.lineTo(ox, h); ctx.stroke();
  // lines of equal loss; H turned 45° has the widths 1.3 and 0.7. The strong one goes through the answer
  const ring = (l, strong) => { ctx.strokeStyle = getCSS(strong ? '--text' : '--muted'); ctx.globalAlpha = strong ? 0.8 : 0.35; ctx.lineWidth = strong ? 1.5 : 1; ctx.beginPath(); ctx.ellipse(X(best[0]), Y(best[1]), unit * Math.sqrt(2 * l / 1.3), unit * Math.sqrt(2 * l / 0.7), Math.PI * -0.25, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; };
  [0.05, 0.3, 0.8, 1.6, 2.7].forEach(l => ring(l)); if (loss(at) > 0.001) ring(loss(at), true);
  // the weights that are as cheap as the answer: a circle for L2, a diamond for L1
  const color = getCSS(type === 'l2' ? '--accent3' : '--accent2'), size = unit * (type === 'l2' ? Math.hypot(...at) : Math.abs(at[0]) + Math.abs(at[1]));
  ctx.beginPath(); if (type === 'l2') ctx.arc(ox, oy, size, 0, Math.PI * 2); else { ctx.moveTo(ox + size, oy); ctx.lineTo(ox, oy - size); ctx.lineTo(ox - size, oy); ctx.lineTo(ox, oy + size); ctx.closePath(); }
  ctx.fillStyle = color; ctx.globalAlpha = 0.14; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  // the way the answer takes from no penalty to a strong one
  ctx.setLineDash([3, 3]); ctx.strokeStyle = getCSS('--accent'); ctx.lineWidth = 1.5; ctx.beginPath(); for (let l = 0; l <= 3.001; l += 0.05) { const p = regWeights(type, l); ctx.lineTo(X(p[0]), Y(p[1])); } ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  ctx.fillStyle = getCSS('--muted'); ctx.beginPath(); ctx.arc(X(best[0]), Y(best[1]), 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.font = '10px ' + getCSS('--mono'); textOver(ctx, 'no penalty', X(best[0]) + 7, Y(best[1]) + 4);
  ctx.fillText('w₁', w - 18, oy - 5); ctx.fillText('w₂', ox + 5, 36);
  ctx.fillStyle = getCSS('--accent'); ctx.beginPath(); ctx.arc(X(at[0]), Y(at[1]), 6, 0, Math.PI * 2); ctx.fill();
  ctx.font = '12px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
  ctx.fillText(type === 'l2' ? 'L2 (ridge): a circle' : 'L1 (lasso): a diamond', 10, 17);
  const num = v => Math.abs(v) < 0.005 ? '0' : v.toFixed(2);
  ctx.fillText(`w₁ = ${num(at[0])}, w₂ = ${num(at[1])}`, 10, h - 9);
};

/* ═══════════════════════════════════════════════════════════════
   11 — Batch Normalization
   ═══════════════════════════════════════════════════════════════ */
DRAWS['batchnorm'] = function() { drawBN(true); };

window.drawBN = function(withBN) {
  const s = setupCanvas('bnCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const layers = 5;
  const colW = (w - 40) / layers;
  const midY = 28 + (h - 52) / 2;      // centre of the plotting band
  const halfH = (h - 52) / 2;          // vertical room each side of centre
  // Zero line
  ctx.strokeStyle = getCSS('--border'); ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(20, midY); ctx.lineTo(w - 20, midY); ctx.stroke(); ctx.setLineDash([]);
  for (let l = 0; l < layers; l++) {
    const cx = 20 + colW * (l + 0.5);
    // Without BN the spread grows layer by layer; with BN it stays ~1.
    const spread = withBN ? 1 : Math.pow(1.4, l);
    const mean = withBN ? 0 : l * 0.25;
    // Scale so a spread of 1 already uses ~40% of the half-height and a
    // growing spread fills the column instead of collapsing to a sliver.
    const yScale = halfH / 2.6;
    for (let i = 0; i < 34; i++) {
      const val = mean + (Math.random() - 0.5) * spread * 2;
      const py = Math.max(30, Math.min(h - 26, midY - val * yScale));
      ctx.fillStyle = val > 0 ? getCSS('--accent3') : getCSS('--accent');
      ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(cx + (Math.random() - 0.5) * colW * 0.6, py, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = '10px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
    ctx.textAlign = 'center';
    ctx.fillText('L' + (l + 1), cx, h - 6);
  }
  ctx.textAlign = 'start';
  ctx.font = '12px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
  ctx.fillText(withBN ? '✓ With Batch Norm — stable' : '✗ Without — distributions shift', 10, 20);
};

/* ═══════════════════════════════════════════════════════════════
   12 — LR Scheduling
   ═══════════════════════════════════════════════════════════════ */
DRAWS['lr-schedule'] = function() { drawLR('cosine'); };

window.drawLR = function(type) {
  const s = setupCanvas('lrCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const pad = 30, pw = w - pad * 2, ph = h - pad * 2;
  const n = 200, maxLR = 0.01;

  const schedules = {
    step: t => t < 0.33 ? maxLR : t < 0.66 ? maxLR * 0.1 : maxLR * 0.01,
    cosine: t => maxLR * 0.5 * (1 + Math.cos(Math.PI * t)),
    warmup_cosine: t => t < 0.1 ? maxLR * (t / 0.1) : maxLR * 0.5 * (1 + Math.cos(Math.PI * (t - 0.1) / 0.9)),
    cyclic: t => maxLR * 0.5 * (1 + Math.cos(Math.PI * t * 6)),
  };

  const fn = schedules[type]; if (!fn) return;
  // axes
  ctx.strokeStyle = getCSS('--border'); ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(pad, pad); ctx.lineTo(pad, pad + ph); ctx.lineTo(pad + pw, pad + ph); ctx.stroke();
  // curve
  ctx.strokeStyle = getCSS('--accent'); ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = pad + t * pw;
    const y = pad + ph - (fn(t) / maxLR) * ph;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // labels
  ctx.font = 'bold 12px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--accent');
  ctx.textAlign = 'right'; ctx.fillText(type.replace('_', '+'), pad + pw, 20); ctx.textAlign = 'left';
  ctx.font = '10px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
  ctx.fillText('Epoch →', w / 2 - 20, h - 4);
  ctx.save(); ctx.translate(12, h / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillText('Learning Rate', 0, 0); ctx.restore();
};

/* ═══════════════════════════════════════════════════════════════
   13 — Weight Initialization
   ═══════════════════════════════════════════════════════════════ */
DRAWS['weight-init'] = function() { drawInit('he'); };

window.drawInit = function(method) {
  const s = setupCanvas('initCanvas'); if (!s) return;
  const { ctx, w, h } = s, layers = 10, fanIn = 256;
  ctx.clearRect(0, 0, w, h);
  // A ReLU layer passes on half of the squared signal, so each layer multiplies the mean square by fan-in · Var(W) / 2
  const ways = { random: [1, '--accent', 'N(0,1)'], xavier: [2 / (fanIn + fanIn), '--accent3', 'Xavier'], he: [2 / fanIn, '--accent2', 'He'] };
  const size = (name, l) => Math.pow(fanIn * ways[name][0] / 2, l / 2), x0 = 46, pw = w - x0 - 62, y0 = 36, ph = h - y0 - 38, X = l => x0 + l / layers * pw, Y = v => y0 + (11 - Math.log10(v)) / 14 * ph;
  ctx.font = '9px ' + getCSS('--mono');
  [[1e10, '10¹⁰'], [1e5, '10⁵'], [1, '1'], [1e-3, '0.001']].forEach(([v, name]) => { ctx.strokeStyle = getCSS('--border'); ctx.lineWidth = v === 1 ? 1.4 : 0.7; ctx.beginPath(); ctx.moveTo(x0, Y(v)); ctx.lineTo(x0 + pw, Y(v)); ctx.stroke(); ctx.fillStyle = getCSS('--muted'); ctx.textAlign = 'right'; ctx.fillText(name, x0 - 6, Y(v) + 3); });
  ctx.textAlign = 'center'; for (let l = 0; l <= layers; l += 2) ctx.fillText(l, X(l), h - 22);
  ctx.fillText('Layers passed', X(layers / 2), h - 8);
  for (const name of Object.keys(ways).sort(n => n === method ? 1 : -1)) {
    const on = name === method, color = getCSS(ways[name][1]);
    ctx.globalAlpha = on ? 1 : 0.35; ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = on ? 2.5 : 1.5;
    ctx.beginPath(); for (let l = 0; l <= layers; l++) ctx.lineTo(X(l), Y(size(name, l))); ctx.stroke();
    if (on) for (let l = 0; l <= layers; l++) { ctx.beginPath(); ctx.arc(X(l), Y(size(name, l)), 3.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = on ? 1 : 0.7; ctx.textAlign = 'left'; ctx.font = (on ? 'bold ' : '') + '10px ' + getCSS('--mono'); ctx.fillText(ways[name][2], X(layers) + 7, Y(size(name, layers)) + (name === 'xavier' ? 9 : name === 'he' ? -3 : 4));
  }
  ctx.globalAlpha = 1; ctx.font = (w < 420 ? 10 : 12) + 'px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
  ctx.fillText({ random: 'N(0,1): 11 times as large after every layer', xavier: 'Xavier: made for tanh. ReLU halves the square', he: 'He: the same size all the way through' }[method], 10, 18);
};

/* ═══════════════════════════════════════════════════════════════
   14 — Gradient Clipping
   ═══════════════════════════════════════════════════════════════ */
let clipNorms = null;
DRAWS['grad-clip'] = function() { newClip(); };
window.newClip = function() { clipNorms = Array.from({ length: 100 }, (_, i) => Math.random() * 3 + Math.exp(i / 30) * 0.3); drawClip(); };

window.drawClip = function() {
  const s = setupCanvas('clipCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const maxNorm = +(document.getElementById('clipMax')?.value || 1);
  document.getElementById('clipMaxV').textContent = maxNorm.toFixed(1);
  ctx.clearRect(0, 0, w, h);
  const pad = 30, pw = w - pad * 2, ph = h - pad * 2;
  const norms = clipNorms;
  const maxG = Math.max(...norms);
  // unclipped
  ctx.strokeStyle = getCSS('--accent'); ctx.lineWidth = 1.5; ctx.globalAlpha = 0.5;
  ctx.beginPath();
  norms.forEach((n, i) => {
    const x = pad + (i / 99) * pw, y = pad + ph - (n / maxG) * ph;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke(); ctx.globalAlpha = 1;
  // clipped
  ctx.strokeStyle = getCSS('--accent2'); ctx.lineWidth = 2;
  ctx.beginPath();
  norms.forEach((n, i) => {
    const clipped = Math.min(n, maxNorm);
    const x = pad + (i / 99) * pw, y = pad + ph - (clipped / maxG) * ph;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  // clip line
  ctx.strokeStyle = getCSS('--accent4'); ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
  const clipY = pad + ph - (maxNorm / maxG) * ph;
  ctx.beginPath(); ctx.moveTo(pad, clipY); ctx.lineTo(pad + pw, clipY); ctx.stroke();
  ctx.setLineDash([]);
  // legend
  ctx.font = '10px ' + getCSS('--mono');
  ctx.fillStyle = getCSS('--accent'); ctx.fillText('Gradient norm', pad, 18);
  ctx.fillStyle = getCSS('--accent2'); ctx.fillText('Clipped', pad + 96, 18);
};

/* ═══════════════════════════════════════════════════════════════
   15 — Softmax
   ═══════════════════════════════════════════════════════════════ */
let smValues = [2.0, 1.0, 0.5, -1.0];
DRAWS['softmax'] = function() { initSM(); drawSM(); };

function initSM() {
  const ctrl = document.getElementById('smCtrl');
  if (!ctrl || ctrl.children.length > 0) return;
  const labels = ['Cat', 'Dog', 'Bird', 'Fish'];
  smValues.forEach((v, i) => {
    const cg = document.createElement('div'); cg.className = 'cg';
    cg.innerHTML = `<span class="cl">${labels[i]}</span><input type="range" id="sm${i}" aria-label="${labels[i]}" min="-3" max="5" step="0.1" value="${v}" oninput="onSMSlider()"><span class="vd" id="smV${i}">${v.toFixed(1)}</span>`;
    ctrl.appendChild(cg);
  });
}

window.onSMSlider = function() {
  for (let i = 0; i < 4; i++) {
    const sl = document.getElementById('sm' + i);
    if (sl) { smValues[i] = +sl.value; document.getElementById('smV' + i).textContent = (+sl.value).toFixed(1); }
  }
  drawSM();
};

function drawSM() {
  const s = setupCanvas('smCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const maxE = Math.max(...smValues);
  const exps = smValues.map(v => Math.exp(v - maxE));
  const sum = exps.reduce((a, b) => a + b, 0);
  const probs = exps.map(e => e / sum);
  const labels = ['Cat', 'Dog', 'Bird', 'Fish'];
  const colors = [getCSS('--accent'), getCSS('--accent3'), getCSS('--accent2'), getCSS('--accent4')];
  const barW = w / 6;
  probs.forEach((p, i) => {
    const x = (i + 1) * w / 5 - barW / 2;
    const barH = p * (h - 50);
    ctx.fillStyle = colors[i]; ctx.globalAlpha = 0.8;
    ctx.fillRect(x, h - 20 - barH, barW, barH);
    ctx.globalAlpha = 1;
    ctx.font = 'bold 12px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
    ctx.textAlign = 'center';
    ctx.fillText((p * 100).toFixed(1) + '%', x + barW / 2, h - 24 - barH);
    ctx.font = '11px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
    ctx.fillText(labels[i], x + barW / 2, h - 4);
  });
  ctx.textAlign = 'start';
}

/* ═══════════════════════════════════════════════════════════════
   16 — MLE & Gaussian
   ═══════════════════════════════════════════════════════════════ */
DRAWS['mle'] = function() { drawGauss(); };

window.drawGauss = function() {
  const s = setupCanvas('gaussCanvas'); if (!s) return;
  const { ctx, w, h } = s, data = [4, 5, 6, 6, 9]; // the worked example
  const mu = +(document.getElementById('gaussMu')?.value || 4), sig = +(document.getElementById('gaussSig')?.value || 1.5);
  document.getElementById('gaussMuV').textContent = mu.toFixed(1);
  document.getElementById('gaussSigV').textContent = sig.toFixed(1);
  ctx.clearRect(0, 0, w, h);
  const pdf = (x, m, d) => Math.exp(-0.5 * ((x - m) / d) ** 2) / (d * Math.sqrt(2 * Math.PI)), fit = (m, d) => data.reduce((a, x) => a + Math.log(pdf(x, m, d)), 0);
  const base = h - 46, ph = base - 36, X = x => 14 + x / 13 * (w - 28), Y = v => base - v / 0.52 * ph;
  ctx.strokeStyle = getCSS('--border'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(14, base); ctx.lineTo(w - 14, base); ctx.stroke();
  ctx.beginPath(); for (let x = 0; x <= 13.001; x += 0.05) ctx.lineTo(X(x), Y(pdf(x, mu, sig)));
  ctx.strokeStyle = getCSS('--accent'); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.lineTo(X(13), base); ctx.lineTo(X(0), base); ctx.fillStyle = 'rgba(42,68,184,0.12)'; ctx.fill();
  // how high the curve stands over each value: that is its likelihood
  data.forEach((x, i) => {
    const twin = data[i - 1] === x ? 5 : data[i + 1] === x ? -5 : 0, up = getCSS('--accent3');
    ctx.strokeStyle = up; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(x) + twin, base); ctx.lineTo(X(x) + twin, Y(pdf(x, mu, sig))); ctx.stroke();
    ctx.fillStyle = up; ctx.beginPath(); ctx.arc(X(x) + twin, base, 4.5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = getCSS('--muted'); ctx.font = '10px ' + getCSS('--mono'); ctx.textAlign = 'center'; [0, 2, 4, 6, 8, 10, 12].forEach(x => ctx.fillText(x, X(x), base + 18));
  const now = fit(mu, sig), top = fit(6, Math.sqrt(2.8)), there = top - now < 0.02;
  ctx.fillStyle = getCSS('--text'); ctx.font = '12px ' + getCSS('--mono'); ctx.textAlign = 'left'; ctx.fillText(`Log-likelihood ${now.toFixed(2).replace('-', '−')}`, 14, 18);
  ctx.fillStyle = getCSS(there ? '--accent2' : '--muted'); ctx.font = '10px ' + getCSS('--mono');
  ctx.textAlign = 'center'; ctx.fillText(there ? 'This is the best there is: mean 6.0, variance 2.8' : `Five values. The most any bell curve can reach is ${top.toFixed(2).replace('-', '−')}`, w / 2, h - 9, w - 16);
  ctx.textAlign = 'start';
};

/* ═══════════════════════════════════════════════════════════════
   17 — Entropy
   ═══════════════════════════════════════════════════════════════ */
DRAWS['entropy'] = function() { drawEntropy(); };

window.drawEntropy = function() {
  const s = setupCanvas('entropyCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const p = +(document.getElementById('entP')?.value || 0.5);
  document.getElementById('entPV').textContent = p.toFixed(2);
  const H = -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
  document.getElementById('entHV').textContent = H.toFixed(3) + ' bits';
  ctx.clearRect(0, 0, w, h);
  const pad = 30, pw = w - pad * 2, ph = h - pad * 2;
  // entropy curve
  ctx.strokeStyle = getCSS('--accent'); ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 1; i < 200; i++) {
    const t = i / 200;
    const x = pad + t * pw;
    const ent = -(t * Math.log2(t) + (1 - t) * Math.log2(1 - t));
    const y = pad + ph - ent * ph;
    if (i === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // marker
  const mx = pad + p * pw;
  const my = pad + ph - H * ph;
  ctx.fillStyle = getCSS('--accent');
  ctx.beginPath(); ctx.arc(mx, my, 6, 0, Math.PI * 2); ctx.fill();
  // axes
  ctx.strokeStyle = getCSS('--border'); ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(pad, pad); ctx.lineTo(pad, pad + ph); ctx.lineTo(pad + pw, pad + ph); ctx.stroke();
  ctx.font = '10px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
  ctx.fillText('P(heads)', w / 2 - 20, h - 4);
  ctx.fillText('0', pad - 4, h - 16);
  ctx.fillText('1', pad + pw - 4, h - 16);
};

/* ═══════════════════════════════════════════════════════════════
   18 — KL Divergence
   ═══════════════════════════════════════════════════════════════ */
DRAWS['kl-div'] = function() { drawKL(); };

window.drawKL = function() {
  const s = setupCanvas('klCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const offset = +(document.getElementById('klOffset')?.value || 1);
  document.getElementById('klOffV').textContent = offset.toFixed(1);
  ctx.clearRect(0, 0, w, h);
  const gauss = (x, mu, sig) => Math.exp(-0.5 * ((x - mu) / sig) ** 2) / (sig * Math.sqrt(2 * Math.PI));
  const muP = 0, muQ = offset, sig = 1;
  // KL between two Gaussians with same variance: (muP-muQ)^2 / (2*sig^2)
  const kl = (muP - muQ) ** 2 / (2 * sig * sig);
  document.getElementById('klVal').textContent = kl.toFixed(3);
  const baseY = h - 30;
  const yOf = (x, mu) => baseY - gauss(x, mu, sig) * (h - 60) * 2.5;
  // Baseline
  ctx.strokeStyle = getCSS('--border'); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, baseY); ctx.lineTo(w, baseY); ctx.stroke();
  // draw both — filled so they read as grounded densities, not floating outlines
  [{ mu: muP, color: getCSS('--accent3'), fill: 'rgba(104,208,247,0.13)', label: 'P' },
   { mu: muQ, color: getCSS('--accent'), fill: 'rgba(42,68,184,0.12)', label: 'Q' }].forEach(d => {
    ctx.fillStyle = d.fill;
    ctx.beginPath(); ctx.moveTo(0, baseY);
    for (let px = 0; px <= w; px++) ctx.lineTo(px, yOf((px / w) * 10 - 3, d.mu));
    ctx.lineTo(w, baseY); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = d.color; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = 0; px <= w; px++) { const y = yOf((px / w) * 10 - 3, d.mu); px === 0 ? ctx.moveTo(px, y) : ctx.lineTo(px, y); }
    ctx.stroke();
    const lx = ((d.mu + 3) / 10) * w;
    ctx.font = 'bold 12px ' + getCSS('--mono'); ctx.fillStyle = d.color;
    ctx.fillText(d.label, lx - 4, 20);
  });
};

/* ═══════════════════════════════════════════════════════════════
   19 — Bayes' Theorem
   ═══════════════════════════════════════════════════════════════ */
DRAWS['bayes'] = function() { onBayes(); };

window.onBayes = function() {
  const s = setupCanvas('bayesCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const prior = +(document.getElementById('priorS')?.value || 1) / 100, sens = +(document.getElementById('sensS')?.value || 95) / 100, fp = 0.05;
  document.getElementById('priorV').textContent = (prior * 100).toFixed(1) + '%';
  document.getElementById('sensV').textContent = (sens * 100).toFixed(0) + '%';
  const caught = Math.round(10000 * prior * sens), alarms = Math.round(10000 * (1 - prior) * fp), posterior = sens * prior / (sens * prior + fp * (1 - prior));
  document.getElementById('postV').textContent = (posterior * 100).toFixed(1) + '%';
  ctx.clearRect(0, 0, w, h);
  // 10,000 people, ten to a dot: the ill first, then the healthy that the test flags
  const cols = w < 420 ? 40 : 50, rows = 1000 / cols, y0 = 12, dx = (w - 24) / cols, dy = (h - 74) / rows, size = Math.min(dx, dy) * 0.36;
  const ill = Math.round(1000 * prior), hit = Math.round(ill * sens), wrong = Math.round((1000 - ill) * fp);
  const red = getCSS('--accent'), orange = getCSS('--accent3'), grey = getCSS('--muted');
  for (let i = 0; i < 1000; i++) {
    const c = Math.floor(i / rows), r = i % rows; // filled column by column
    ctx.beginPath(); ctx.arc(12 + (c + 0.5) * dx, y0 + (r + 0.5) * dy, size, 0, Math.PI * 2);
    if (i < hit || (i >= ill && i < ill + wrong)) { ctx.fillStyle = i < ill ? red : orange; ctx.fill(); }
    else if (i < ill) { ctx.strokeStyle = red; ctx.lineWidth = 1; ctx.stroke(); }
    else { ctx.fillStyle = grey; ctx.globalAlpha = 0.22; ctx.fill(); ctx.globalAlpha = 1; }
  }
  ctx.font = '11px ' + getCSS('--mono'); const n = v => v.toLocaleString('en-US');
  ctx.fillStyle = red; ctx.fillText(`● ${n(caught)} ill, and the test says so`, 12, h - 44, w - 24);
  ctx.fillStyle = orange; ctx.fillText(`● ${n(alarms)} healthy, but flagged (5%)`, 12, h - 28, w - 24);
  ctx.fillStyle = getCSS('--text'); ctx.fillText(`Of ${n(caught + alarms)} positives, ${n(caught)} are ill: ${(posterior * 100).toFixed(1)}%`, 12, h - 10, w - 24);
};

/* ═══════════════════════════════════════════════════════════════
   20 — Cross-Validation
   ═══════════════════════════════════════════════════════════════ */
let cvAnimTimer = null, cvFold = 0;
DRAWS['crossval'] = function() { drawCV(); };

window.drawCV = function() {
  const s = setupCanvas('cvCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const k = +(document.getElementById('cvK')?.value || 5);
  document.getElementById('cvKV').textContent = k;
  ctx.clearRect(0, 0, w, h);
  // The rows share the height above the legend; their names stand to the left.
  const pad = 12, left = 58, gap = k > 7 ? 3 : 6, bh = Math.min(30, (h - pad - 26) / k - gap);
  for (let f = 0; f < k; f++) {
    const y = pad + f * (bh + gap);
    const foldW = (w - left - pad) / k;
    for (let i = 0; i < k; i++) {
      const x = left + i * foldW;
      const isTest = i === (f % k);
      ctx.fillStyle = isTest ? getCSS('--accent') : getCSS('--accent3');
      ctx.globalAlpha = f === cvFold % k ? 1 : 0.3;
      ctx.fillRect(x + 1, y, foldW - 2, bh);
    }
    ctx.globalAlpha = 1;
    ctx.font = '10px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
    ctx.fillText('Fold ' + (f + 1), pad, y + bh / 2 + 4);
  }
  // legend
  ctx.globalAlpha = 1;
  ctx.fillStyle = getCSS('--accent3'); ctx.fillRect(left, h - 18, 12, 12);
  ctx.fillStyle = getCSS('--accent'); ctx.fillRect(left + 80, h - 18, 12, 12);
  ctx.font = '10px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
  ctx.fillText('Train', left + 16, h - 8);
  ctx.fillText('Test', left + 96, h - 8);
};

window.animCV = function() {
  if (cvAnimTimer) { clearInterval(cvAnimTimer); cvAnimTimer = null; }
  const k = +(document.getElementById('cvK')?.value || 5);
  cvFold = 0;
  cvAnimTimer = setInterval(() => {
    cvFold++;
    drawCV();
    if (cvFold >= k) { clearInterval(cvAnimTimer); cvAnimTimer = null; }
  }, 600);
};

/* ═══════════════════════════════════════════════════════════════
   21 — Eval Metrics
   ═══════════════════════════════════════════════════════════════ */
DRAWS['metrics'] = function() { drawMetrics(); };

window.drawMetrics = function() {
  const s = setupCanvas('metricsCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const tp = +(document.getElementById('mTP')?.value || 80);
  const fp = +(document.getElementById('mFP')?.value || 10);
  const fn = +(document.getElementById('mFN')?.value || 20);
  document.getElementById('mTPv').textContent = tp;
  document.getElementById('mFPv').textContent = fp;
  document.getElementById('mFNv').textContent = fn;
  const prec = tp / (tp + fp);
  const rec = tp / (tp + fn);
  const f1 = 2 * prec * rec / (prec + rec || 1);
  ctx.clearRect(0, 0, w, h);
  // confusion matrix
  const sz = w < 420 ? 50 : 60, ox = 48, oy = 40;
  const cells = [[tp, fn], [fp, 'TN']]; // the true negatives count in none of the three
  const colors = [getCSS('--accent2'), getCSS('--accent4'), getCSS('--accent'), getCSS('--border')];
  cells.forEach((row, r) => row.forEach((v, c) => {
    ctx.fillStyle = colors[r * 2 + c]; ctx.globalAlpha = 0.6;
    ctx.fillRect(ox + c * sz, oy + r * sz, sz - 2, sz - 2);
    ctx.globalAlpha = 1;
    ctx.font = 'bold 14px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
    ctx.textAlign = 'center';
    ctx.fillText(v, ox + c * sz + sz / 2, oy + r * sz + sz / 2 + 5);
  }));
  ctx.textAlign = 'start';
  ctx.font = '10px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
  ctx.fillText('Pred +', ox + sz / 2 - 14, oy - 6);
  ctx.fillText('Pred −', ox + sz + sz / 2 - 14, oy - 6);
  ctx.textAlign = 'right'; ctx.fillText('Act +', ox - 8, oy + sz / 2 + 4); ctx.fillText('Act −', ox - 8, oy + sz + sz / 2 + 4); ctx.textAlign = 'left';
  // metrics bars
  const metrics = [{ name: 'Precision', val: prec }, { name: 'Recall', val: rec }, { name: 'F1', val: f1 }];
  const bx = ox + sz * 2 + (w < 420 ? 20 : 40), bw = w - bx - 12;
  metrics.forEach((m, i) => {
    const y = oy + i * 40;
    ctx.fillStyle = getCSS('--border'); ctx.fillRect(bx, y + 16, bw, 10);
    ctx.fillStyle = i === 0 ? getCSS('--accent3') : i === 1 ? getCSS('--accent') : getCSS('--accent2');
    ctx.fillRect(bx, y + 16, bw * m.val, 10);
    ctx.font = '11px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
    ctx.fillText(m.name + ': ' + (m.val * 100).toFixed(1) + '%', bx, y + 10, bw);
  });
};

/* ═══════════════════════════════════════════════════════════════
   22 — Cosine Similarity
   ═══════════════════════════════════════════════════════════════ */
DRAWS['cosine-sim'] = function() { drawCosSim(); };

window.drawCosSim = function() {
  const s = setupCanvas('cosCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const angle = +(document.getElementById('cosAngle')?.value || 30);
  document.getElementById('cosAngleV').textContent = angle + '°';
  const sim = Math.cos(angle * Math.PI / 180);
  document.getElementById('cosSimV').textContent = sim.toFixed(3);
  ctx.clearRect(0, 0, w, h);
  const cx = w * 0.3, cy = h * 0.6, r = Math.min(w, h) * 0.4;
  // vectors
  const a1 = 0, a2 = angle * Math.PI / 180;
  drawArrow(ctx, cx, cy, cx + r * Math.cos(-a1), cy - r * Math.sin(a1), getCSS('--accent'), 2.5);
  drawArrow(ctx, cx, cy, cx + r * Math.cos(-a2), cy - r * Math.sin(a2), getCSS('--accent3'), 2.5);
  // arc
  ctx.beginPath(); ctx.arc(cx, cy, 40, -a2, 0);
  ctx.strokeStyle = getCSS('--accent4'); ctx.lineWidth = 1.5; ctx.stroke();
  // labels
  ctx.font = '12px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--accent'); ctx.fillText('A', cx + r + 8, cy + 4);
  ctx.fillStyle = getCSS('--accent3'); ctx.fillText('B', cx + r * Math.cos(-a2) + 8, cy - r * Math.sin(a2) - 4);
  ctx.fillStyle = getCSS('--accent4'); ctx.fillText(angle + '°', cx + 48, cy - 10);
  // similarity bar
  const bx = w * 0.65, by = 30, bw = w * 0.3, bh = h - 60;
  ctx.fillStyle = getCSS('--border'); ctx.fillRect(bx, by, bw, bh);
  const fill = (sim + 1) / 2; // map [-1,1] to [0,1]
  ctx.fillStyle = sim >= 0 ? getCSS('--accent2') : getCSS('--accent');
  ctx.fillRect(bx, by + bh * (1 - fill), bw, bh * fill);
  ctx.font = '10px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
  ctx.textAlign = 'right';
  ctx.fillText('+1', bx - 6, by + 8); ctx.fillText('0', bx - 6, by + bh / 2 + 4); ctx.fillText('−1', bx - 6, by + bh);
  ctx.textAlign = 'start';
};

/* ═══════════════════════════════════════════════════════════════
   23 — CNN
   ═══════════════════════════════════════════════════════════════ */
let cnnAnim = null;
DRAWS['cnn'] = function() { drawCNN(); };

const CNN_IN = ['0000000', '0111110', '0000110', '0001100', '0011000', '0011000', '0000000'].map(r => [...r].map(Number)); // a 7
// at: the window that is shown; the output is filled in up to it
window.drawCNN = function(at = -1) {
  if (at < 0) clearInterval(cnnAnim);
  const s = setupCanvas('cnnCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const k = +(document.getElementById('cnnK')?.value || 3);
  const stride = +(document.getElementById('cnnS')?.value || 1);
  document.getElementById('cnnKV').textContent = k + '×' + k;
  document.getElementById('cnnSV').textContent = stride;
  ctx.clearRect(0, 0, w, h);
  const n = CNN_IN.length, out = Math.floor((n - k) / stride) + 1;
  const last = at < 0 ? out * out - 1 : at, now = at < 0 ? (out * out - 1) >> 1 : at;
  const cell = Math.min(26, (h - 70) / n, (w - 60) / (2 * n)), gap = Math.min(120, w - 20 - 2 * n * cell);
  const ox = (w - 2 * n * cell - gap) / 2, oy = 36, ox2 = ox + n * cell + gap, oy2 = oy + (n - out) * cell / 2;
  const square = (x, y, v, color) => {
    ctx.fillStyle = getCSS(color); ctx.globalAlpha = 0.08 + 0.85 * v;
    ctx.fillRect(x, y, cell - 1, cell - 1); ctx.globalAlpha = 1;
  };
  CNN_IN.forEach((row, r) => row.forEach((v, c) => square(ox + c * cell, oy + r * cell, v, '--accent')));
  for (let i = 0; i < out * out; i++) {
    const r = Math.floor(i / out), c = i % out;
    let sum = 0;
    for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) sum += CNN_IN[r * stride + y][c * stride + x];
    square(ox2 + c * cell, oy2 + r * cell, i <= last ? sum / (k * k) : 0, '--accent3');
  }
  // the window, and the one number that comes out of it
  const r = Math.floor(now / out), c = now % out;
  ctx.strokeStyle = getCSS('--accent3'); ctx.lineWidth = 2.5;
  ctx.strokeRect(ox + c * stride * cell, oy + r * stride * cell, k * cell - 1, k * cell - 1);
  ctx.strokeRect(ox2 + c * cell, oy2 + r * cell, cell - 1, cell - 1);
  drawArrow(ctx, ox + n * cell + 6, oy + n * cell / 2, ox2 - 8, oy + n * cell / 2, getCSS('--muted'), 1.5);
  ctx.font = '11px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
  ctx.fillText('Input ' + n + '×' + n, ox, oy + n * cell + 18);
  ctx.fillText('Output ' + out + '×' + out, ox2, oy + n * cell + 18);
  ctx.font = '11px ' + getCSS('--sans');
  ctx.fillText('Each output cell: the mean of the ' + k + '×' + k + ' window', ox, 18, w - ox - 8);
};

window.animCNN = function() {
  clearInterval(cnnAnim);
  let i = 0;
  drawCNN(0);
  cnnAnim = setInterval(() => {
    const out = Math.floor((CNN_IN.length - document.getElementById('cnnK').value) / document.getElementById('cnnS').value) + 1;
    if (++i >= out * out) drawCNN(); else drawCNN(i);
  }, 160);
};

/* ═══════════════════════════════════════════════════════════════
   24 — Embeddings
   ═══════════════════════════════════════════════════════════════ */
DRAWS['embeddings'] = function() {
  const s = setupCanvas('embCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const clusters = [
    { words: ['king', 'queen', 'prince', 'royal'], cx: 0.22, cy: 0.3, color: getCSS('--accent') },
    { words: ['cat', 'dog', 'fish', 'bird'], cx: 0.7, cy: 0.55, color: getCSS('--accent3') },
    { words: ['run', 'walk', 'jump', 'swim'], cx: 0.34, cy: 0.74, color: getCSS('--accent2') },
    { words: ['happy', 'sad', 'angry', 'calm'], cx: 0.72, cy: 0.18, color: getCSS('--accent4') },
  ];
  clusters.forEach(cl => {
    cl.words.forEach((word, i) => {
      const x = cl.cx * w + [0, 20, -16, 12][i];
      const y = cl.cy * h + [-27, -9, 9, 27][i];
      ctx.fillStyle = cl.color; ctx.globalAlpha = 0.6;
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.font = '11px ' + getCSS('--mono'); ctx.fillStyle = cl.color;
      ctx.fillText(word, x + 8, y + 4);
    });
  });
  ctx.font = '10px ' + getCSS('--sans'); ctx.fillStyle = getCSS('--muted');
  ctx.fillText('Semantic clusters emerge from co-occurrence', 10, h - 8);
};

/* ═══════════════════════════════════════════════════════════════
   25 — Attention
   ═══════════════════════════════════════════════════════════════ */
let attWeights;
DRAWS['attention'] = function() { initAtt(); drawAtt(); };

function initAtt() {
  if (!attWeights) {
    attWeights = [];
    for (let i = 0; i < 5; i++) {
      attWeights[i] = [];
      for (let j = 0; j < 5; j++) attWeights[i][j] = Math.random();
    }
    // normalize rows
    attWeights.forEach(row => {
      const s = row.reduce((a, b) => a + b, 0);
      row.forEach((v, i, arr) => { arr[i] = v / s; });
    });
  }
}

function drawAtt() {
  const s = setupCanvas('attCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const tokens = ['The', 'cat', 'sat', 'on', 'mat'];
  const n = tokens.length, cellSize = Math.min(36, (Math.min(w, h) - 80) / n);
  const ox = 80, oy = 50;
  // headers
  ctx.font = '11px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
  tokens.forEach((t, i) => {
    ctx.textAlign = 'center';
    ctx.fillText(t, ox + i * cellSize + cellSize / 2, oy - 8);
    ctx.textAlign = 'right';
    ctx.fillText(t, ox - 8, oy + i * cellSize + cellSize / 2 + 4);
  });
  ctx.textAlign = 'start';
  // heatmap
  attWeights.forEach((row, r) => {
    row.forEach((v, c) => {
      const alpha = Math.min(v * 2.5, 1);
      ctx.fillStyle = `rgba(42,68,184,${alpha})`;
      ctx.fillRect(ox + c * cellSize, oy + r * cellSize, cellSize - 1, cellSize - 1);
      ctx.font = '9px ' + getCSS('--mono'); ctx.fillStyle = alpha > 0.5 ? '#fff' : getCSS('--text');
      ctx.textAlign = 'center';
      ctx.fillText(v.toFixed(2), ox + c * cellSize + cellSize / 2, oy + r * cellSize + cellSize / 2 + 3);
    });
  });
  ctx.textAlign = 'start';

  // click handler
  s.c.onclick = function(e) {
    const rect = s.c.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * DPR / DPR;
    const my = (e.clientY - rect.top) * DPR / DPR;
    const col = Math.floor((mx - ox) / cellSize);
    const row = Math.floor((my - oy) / cellSize);
    if (row >= 0 && row < n && col >= 0 && col < n) {
      attWeights[row][col] += 0.3;
      const sum = attWeights[row].reduce((a, b) => a + b, 0);
      attWeights[row].forEach((v, i, a) => { a[i] = v / sum; });
      drawAtt();
    }
  };
}

window.rndAtt = function() {
  attWeights = null;
  initAtt();
  drawAtt();
};

/* ═══════════════════════════════════════════════════════════════
   26 — Transformer
   ═══════════════════════════════════════════════════════════════ */
DRAWS['transformer'] = function() {
  const s = setupCanvas('transCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2, bw = 180, bh = 36, gap = 8;
  const blocks = [
    { label: 'Input Embeddings + PE', color: getCSS('--accent3') },
    { label: 'Multi-Head Attention', color: getCSS('--accent') },
    { label: 'Add & LayerNorm', color: getCSS('--accent4') },
    { label: 'Feed-Forward Network', color: getCSS('--accent2') },
    { label: 'Add & LayerNorm', color: getCSS('--accent4') },
    { label: 'Output (×N layers)', color: getCSS('--accent3') },
  ];
  const startY = 15;
  blocks.forEach((b, i) => {
    const y = startY + i * (bh + gap);
    ctx.fillStyle = b.color; ctx.globalAlpha = 0.15;
    ctx.fillRect(cx - bw / 2, y, bw, bh);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = b.color; ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - bw / 2, y, bw, bh);
    ctx.font = '11px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
    ctx.textAlign = 'center';
    ctx.fillText(b.label, cx, y + bh / 2 + 4);
    // arrow
    if (i < blocks.length - 1) {
      ctx.strokeStyle = getCSS('--muted'); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx, y + bh); ctx.lineTo(cx, y + bh + gap); ctx.stroke();
    }
  });
  // residual connections
  ctx.strokeStyle = getCSS('--accent4'); ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
  const resX = cx + bw / 2 + 15;
  // residual around attention
  ctx.beginPath();
  ctx.moveTo(resX, startY + bh + gap / 2);
  ctx.lineTo(resX, startY + 2 * (bh + gap) + bh / 2);
  ctx.stroke();
  // residual around FFN
  ctx.beginPath();
  ctx.moveTo(resX + 12, startY + 2 * (bh + gap) + bh + gap / 2);
  ctx.lineTo(resX + 12, startY + 4 * (bh + gap) + bh / 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '9px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--accent4');
  textOver(ctx, 'skip', resX, startY + (bh + gap) * 1.5 + 4);
  textOver(ctx, 'skip', resX + 12, startY + (bh + gap) * 3.5 + 4);
  ctx.textAlign = 'start';
};

/* ═══════════════════════════════════════════════════════════════
   27 — Normalization Variants (no dedicated canvas — table only)
   ═══════════════════════════════════════════════════════════════ */
DRAWS['normalization'] = function() {
  // No interactive canvas for this topic — it's table/code driven
};

/* ═══════════════════════════════════════════════════════════════
   28 — RNN
   ═══════════════════════════════════════════════════════════════ */
let rnnAnimTimer = null, rnnStep = -1;
DRAWS['rnn'] = function() { drawRNN(); };

window.drawRNN = function() {
  const s = setupCanvas('rnnCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const len = +(document.getElementById('rnnLen')?.value || 4);
  ctx.clearRect(0, 0, w, h);
  const pad = 40, cw = (w - pad * 2) / len, nodeR = 22;
  for (let i = 0; i < len; i++) {
    const x = pad + i * cw + cw / 2;
    const y = h / 2;
    // connection to next
    if (i < len - 1) {
      ctx.strokeStyle = i <= rnnStep ? getCSS('--accent') : getCSS('--border');
      ctx.lineWidth = i <= rnnStep ? 2.5 : 1;
      ctx.beginPath(); ctx.moveTo(x + nodeR, y); ctx.lineTo(x + cw - nodeR, y); ctx.stroke();
      drawArrow(ctx, x + nodeR, y, x + cw - nodeR, y, i <= rnnStep ? getCSS('--accent') : getCSS('--border'), 1.5);
    }
    // input arrow
    ctx.strokeStyle = getCSS('--accent3'); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, h - 20); ctx.lineTo(x, y + nodeR + 4); ctx.stroke();
    ctx.font = '11px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--accent3');
    ctx.textAlign = 'center'; ctx.fillText('x' + (i + 1), x, h - 6);
    // output arrow
    ctx.strokeStyle = getCSS('--accent2'); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y - nodeR - 4); ctx.lineTo(x, 20); ctx.stroke();
    ctx.fillStyle = getCSS('--accent2'); ctx.fillText('h' + (i + 1), x, 14);
    // node
    ctx.fillStyle = i <= rnnStep ? getCSS('--accent') : getCSS('--bg');
    ctx.strokeStyle = getCSS('--accent'); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, nodeR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = i <= rnnStep ? '#fff' : getCSS('--text');
    ctx.font = '10px ' + getCSS('--mono');
    ctx.fillText('tanh', x, y + 4);
  }
  ctx.textAlign = 'start';
};

window.animRNN = function() {
  if (rnnAnimTimer) { clearInterval(rnnAnimTimer); rnnAnimTimer = null; }
  rnnStep = -1;
  const len = +(document.getElementById('rnnLen')?.value || 4);
  document.getElementById('rnnMsg').textContent = 'Propagating...';
  rnnAnimTimer = setInterval(() => {
    rnnStep++;
    drawRNN();
    if (rnnStep >= len - 1) {
      clearInterval(rnnAnimTimer); rnnAnimTimer = null;
      document.getElementById('rnnMsg').textContent = 'Done';
    }
  }, 500);
};

window.resetRNN = function() {
  if (rnnAnimTimer) { clearInterval(rnnAnimTimer); rnnAnimTimer = null; }
  rnnStep = -1;
  document.getElementById('rnnMsg').textContent = 'Click Animate';
  drawRNN();
};

/* ═══════════════════════════════════════════════════════════════
   29 — LSTM
   ═══════════════════════════════════════════════════════════════ */
let lstmHighlight = 'all';
DRAWS['lstm'] = function() { drawLSTM(); };

window.highlightGate = function(gate) { lstmHighlight = gate; drawLSTM(); };

function drawLSTM() {
  const s = setupCanvas('lstmCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2;
  // Cell box
  ctx.strokeStyle = getCSS('--accent3'); ctx.lineWidth = 2;
  ctx.strokeRect(cx - 100, cy - 70, 200, 140);
  // Gates
  const gates = [
    { name: 'Forget', x: cx - 60, y: cy - 30, color: getCSS('--accent'), id: 'forget' },
    { name: 'Input', x: cx, y: cy - 30, color: getCSS('--accent3'), id: 'input' },
    { name: 'Output', x: cx + 60, y: cy - 30, color: getCSS('--accent2'), id: 'output' },
  ];
  gates.forEach(g => {
    const active = lstmHighlight === 'all' || lstmHighlight === g.id;
    ctx.fillStyle = g.color; ctx.globalAlpha = active ? 0.8 : 0.15;
    ctx.beginPath(); ctx.arc(g.x, g.y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.font = '9px ' + getCSS('--mono'); ctx.fillStyle = active ? '#fff' : getCSS('--muted');
    ctx.textAlign = 'center';
    ctx.fillText('σ', g.x, g.y + 3);
    ctx.fillStyle = g.color; ctx.font = '10px ' + getCSS('--mono');
    ctx.fillText(g.name, g.x, g.y - 24);
  });
  // Cell state highway
  ctx.strokeStyle = getCSS('--accent4'); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - 120, cy + 12); ctx.lineTo(cx + 120, cy + 12); ctx.stroke();
  ctx.font = '10px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--accent4');
  ctx.fillText('Cell state cₜ →', cx, cy + 28);
  // Hidden state
  ctx.strokeStyle = getCSS('--muted'); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(cx - 120, cy + 44); ctx.lineTo(cx + 120, cy + 44); ctx.stroke();
  ctx.font = '10px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
  ctx.fillText('Hidden hₜ →', cx, cy + 60);
  ctx.textAlign = 'start';
}

/* ═══════════════════════════════════════════════════════════════
   30 — GRU
   ═══════════════════════════════════════════════════════════════ */
DRAWS['gru'] = function() {
  const s = setupCanvas('gruCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const data = [
    { name: 'RNN', params: 1, color: getCSS('--accent') },
    { name: 'GRU', params: 3, color: getCSS('--accent2') },
    { name: 'LSTM', params: 4, color: getCSS('--accent3') },
  ];
  const barW = w / 5, maxH = h - 80;
  data.forEach((d, i) => {
    const x = (i + 1) * w / 4 - barW / 2;
    const barH = (d.params / 4) * maxH;
    ctx.fillStyle = d.color; ctx.globalAlpha = 0.7;
    ctx.fillRect(x, h - 30 - barH, barW, barH);
    ctx.globalAlpha = 1;
    ctx.font = 'bold 12px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
    ctx.textAlign = 'center';
    ctx.fillText(d.name, x + barW / 2, h - 10);
    ctx.fillText(d.params + '×', x + barW / 2, h - 36 - barH);
  });
  ctx.textAlign = 'start';
  ctx.font = '10px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
  ctx.fillText('Relative parameter count per hidden unit', 10, 18);
};

/* ═══════════════════════════════════════════════════════════════
   31 — PCA
   ═══════════════════════════════════════════════════════════════ */
const pcaLuck = Array.from({ length: 80 }, () => [(Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2]);
DRAWS['pca'] = function() { onPCA(document.getElementById('pcaCorr')?.value || 0.7); };

window.onPCA = function(corr) {
  const s = setupCanvas('pcaCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const c = +corr;
  document.getElementById('pcaCorrV').textContent = c.toFixed(2);
  ctx.clearRect(0, 0, w, h);
  // generate correlated 2D data
  const pts = pcaLuck.map(([x, e]) => [x, c * x + Math.sqrt(1 - c * c) * e]);
  const toSx = x => w / 2 + x * w * 0.2;
  const toSy = y => h / 2 - y * h * 0.2;
  // points
  pts.forEach(p => {
    ctx.fillStyle = getCSS('--accent3'); ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(toSx(p[0]), toSy(p[1]), 3, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
  // The directions are the eigenvectors of the covariance matrix [[a, b], [b, d]]
  const cov = (i, j) => { const m = k => pts.reduce((sum, p) => sum + p[k], 0) / pts.length; return pts.reduce((sum, p) => sum + (p[i] - m(i)) * (p[j] - m(j)), 0) / pts.length; };
  const a = cov(0, 0), b = cov(0, 1), d = cov(1, 1), angle = Math.atan2(2 * b, a - d) / 2;
  const pc1x = Math.cos(angle), pc1y = Math.sin(angle);
  ctx.strokeStyle = getCSS('--accent'); ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(toSx(-3 * pc1x), toSy(-3 * pc1y));
  ctx.lineTo(toSx(3 * pc1x), toSy(3 * pc1y));
  ctx.stroke();
  // PC2
  ctx.strokeStyle = getCSS('--accent4'); ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(toSx(2 * pc1y), toSy(-2 * pc1x));
  ctx.lineTo(toSx(-2 * pc1y), toSy(2 * pc1x));
  ctx.stroke();
  ctx.setLineDash([]);
  // labels
  ctx.font = '11px ' + getCSS('--mono');
  ctx.fillStyle = getCSS('--accent'); ctx.fillText('PC1', Math.min(toSx(3 * pc1x) + 4, w - 26), Math.min(h - 6, Math.max(12, toSy(3 * pc1y) - 4)));
  ctx.fillStyle = getCSS('--accent4'); ctx.fillText('PC2', Math.min(toSx(2 * pc1y) + 4, w - 26), Math.min(h - 6, Math.max(12, toSy(-2 * pc1x) - 4)));
  // ... and the eigenvalues say how much of the variance each one holds
  const pc1Pct = ((0.5 + Math.hypot((a - d) / 2, b) / (a + d)) * 100).toFixed(0);
  document.getElementById('pc1V').textContent = pc1Pct + '%';
  document.getElementById('pc2V').textContent = (100 - pc1Pct) + '%';
};

/* ═══════════════════════════════════════════════════════════════
   32 — SVD
   ═══════════════════════════════════════════════════════════════ */
DRAWS['svd'] = function() { drawSVD(); };

window.drawSVD = function() {
  const s = setupCanvas('svdCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const rank = +(document.getElementById('svdR')?.value || 3);
  document.getElementById('svdRV').textContent = rank;
  ctx.clearRect(0, 0, w, h);
  // simulate singular values (decaying)
  const total = 10;
  const singVals = [];
  for (let i = 0; i < total; i++) singVals.push(Math.exp(-i * 0.4));
  const totalEnergy = singVals.reduce((a, b) => a + b * b, 0);
  const keptEnergy = singVals.slice(0, rank).reduce((a, b) => a + b * b, 0);
  document.getElementById('svdEnergy').textContent = ((keptEnergy / totalEnergy) * 100).toFixed(1) + '%';
  // bar chart
  const barW = (w - 60) / total, maxH = h - 60;
  singVals.forEach((v, i) => {
    const x = 30 + i * barW;
    const barH = v * maxH;
    ctx.fillStyle = i < rank ? getCSS('--accent') : getCSS('--border');
    ctx.globalAlpha = i < rank ? 0.8 : 0.3;
    ctx.fillRect(x + 2, h - 30 - barH, barW - 4, barH);
    ctx.globalAlpha = 1;
    ctx.font = '9px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted');
    ctx.textAlign = 'center'; ctx.fillText('σ' + (i + 1), x + barW / 2, h - 14);
  });
  ctx.textAlign = 'start';
  ctx.font = '11px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--accent');
  ctx.fillText('Kept (rank ' + rank + ')', 10, 18);
};

/* ═══════════════════════════════════════════════════════════════
   33 — VAE
   ═══════════════════════════════════════════════════════════════ */
DRAWS['vae'] = function() {
  const s = setupCanvas('vaeCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  // The six parts share the width; the names stand under the boxes, which are too narrow for them on a phone.
  const pad = w < 480 ? 10 : 30, cell = (w - 2 * pad) / 6, boxW = Math.min(80, cell - 14), cy = h / 2 - 10;
  const blocks = [
    { label: 'x', name: 'input', h: 90, color: '--accent3' },
    { label: 'Enc', name: 'encoder', h: 66, color: '--accent' },
    { label: 'μ, σ²', name: 'two vectors', h: 34, color: '--accent4' },
    { label: 'z', name: 'sample', h: 34, color: '--accent2' },
    { label: 'Dec', name: 'decoder', h: 66, color: '--accent' },
    { label: 'x̂', name: 'output', h: 90, color: '--accent3' },
  ].map((b, i) => ({ ...b, color: getCSS(b.color), cx: pad + (i + .5) * cell }));
  ctx.textAlign = 'center';
  blocks.forEach((b, i) => {
    const x = b.cx - boxW / 2, y = cy - b.h / 2;
    ctx.fillStyle = b.color; ctx.globalAlpha = 0.18; ctx.fillRect(x, y, boxW, b.h);
    ctx.globalAlpha = 1; ctx.strokeStyle = b.color; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, boxW, b.h);
    ctx.font = '13px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
    ctx.fillText(b.label, b.cx, cy + 5, boxW - 4);
    ctx.font = '11px ' + getCSS('--sans'); ctx.fillStyle = getCSS('--muted');
    ctx.fillText(b.name, b.cx, cy + 66, cell - 4);
    if (i < blocks.length - 1) {
      ctx.strokeStyle = getCSS('--muted'); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + boxW, cy); ctx.lineTo(blocks[i + 1].cx - boxW / 2, cy); ctx.stroke();
    }
  });
  // The KL term pulls μ and σ² towards the standard normal.
  ctx.strokeStyle = ctx.fillStyle = getCSS('--accent4'); ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(blocks[2].cx, cy - 18); ctx.lineTo(blocks[2].cx, cy - 54); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '11px ' + getCSS('--mono');
  ctx.fillText('KL(q‖p): keep it near N(0, 1)', w / 2, cy - 62);
  ctx.textAlign = 'start';
};

/* ═══════════════════════════════════════════════════════════════
   34 — Diffusion
   ═══════════════════════════════════════════════════════════════ */
let diffAnimTimer = null;
DRAWS['diffusion'] = function() { drawDiffusion(document.getElementById('diffT')?.value || 0); };

// DDPM's schedule: 1,000 steps, with a noise that grows from 0.0001 to 0.02
const diffSignal = [1]; for (let i = 0, left = 1; i < 1000; i++) { left *= 1 - (1e-4 + (0.02 - 1e-4) * i / 999); diffSignal.push(Math.sqrt(left)); }
let diffNoise = null; // the same noise at every step, so that the slider only turns it up
window.drawDiffusion = function(t) {
  const s = setupCanvas('diffCanvas'); if (!s) return;
  const { ctx, w, h } = s, step = +t * 10, n = 24, keep = diffSignal[step], noise = Math.sqrt(1 - keep * keep);
  if (!diffNoise) diffNoise = Array.from({ length: n * n }, () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()));
  document.getElementById('diffTV').textContent = step;
  ctx.clearRect(0, 0, w, h);
  const cell = Math.floor((h - 58) / n), ox = Math.round((w - n * cell) / 2);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const x = (c - 11.5) / 9.2, y = (12.5 - r) / 9.2, heart = (x * x + y * y - 1) ** 3 - x * x * y ** 3 < 0 ? 1 : -1;
    ctx.fillStyle = getCSS('--accent'); ctx.globalAlpha = Math.max(0, Math.min(1, 0.5 + (keep * heart + noise * diffNoise[r * n + c]) * 0.36));
    ctx.fillRect(ox + c * cell, 30 + r * cell, cell, cell);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'center';
  ctx.font = '12px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text'); ctx.fillText(`Step ${step.toLocaleString('en-US')} of 1,000`, w / 2, 18);
  ctx.font = '11px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--muted'); ctx.fillText(`${keep.toFixed(keep > 0.1 ? 2 : 3)} × the picture + ${noise.toFixed(2)} × noise`, w / 2, h - 8);
  ctx.textAlign = 'start';
};

window.animDiff = function() {
  if (diffAnimTimer) { clearInterval(diffAnimTimer); diffAnimTimer = null; }
  let t = 0;
  const slider = document.getElementById('diffT');
  diffAnimTimer = setInterval(() => {
    t += 2;
    if (t > 100) { clearInterval(diffAnimTimer); diffAnimTimer = null; return; }
    if (slider) slider.value = t;
    drawDiffusion(t);
  }, 50);
};

/* ═══════════════════════════════════════════════════════════════
   35 — GAN
   ═══════════════════════════════════════════════════════════════ */
let ganAnimTimer = null;
DRAWS['gan'] = function() { drawGANState(0); };

function drawGANState(epoch) {
  const s = setupCanvas('ganCanvas'); if (!s) return;
  const { ctx, w, h } = s, pdf = (x, m) => Math.exp(-0.5 * (x - m) ** 2), at = 3 * (1 - epoch / 100); // the worked example: real data at 0, the generator starts at 3
  ctx.clearRect(0, 0, w, h);
  const base = h - 30, ph = base - 58, X = x => 40 + (x + 3) / 9 * (w - 54), Y = v => base - v * ph, line = (f, color, width, dash) => { ctx.beginPath(); for (let x = -3; x <= 6.001; x += 0.05) ctx.lineTo(X(x), Y(f(x))); ctx.setLineDash(dash || []); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); ctx.setLineDash([]); };
  ctx.font = '9px ' + getCSS('--mono'); ctx.textAlign = 'right';
  [0, 0.5, 1].forEach(v => { ctx.strokeStyle = getCSS('--border'); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(40, Y(v)); ctx.lineTo(w - 14, Y(v)); ctx.stroke(); ctx.fillStyle = getCSS('--muted'); ctx.fillText(v, 34, Y(v) + 3); });
  const real = getCSS('--accent3'), fake = getCSS('--accent'), judge = getCSS('--accent2');
  line(x => pdf(x, 0), real, 2.5); line(x => pdf(x, at), fake, 2.5, epoch >= 100 ? [6, 6] : null);
  line(x => pdf(x, 0) / (pdf(x, 0) + pdf(x, at)), judge, 1.8, [4, 3]); // the best possible discriminator
  ctx.font = '11px ' + getCSS('--mono'); ctx.textAlign = 'left';
  ctx.fillStyle = real; ctx.fillText('Real data', 10, 18); ctx.fillStyle = fake; ctx.fillText('Fakes', 90, 18);
  ctx.fillStyle = judge; ctx.fillText('- - how sure the judge is that x is real', 10, 36, w - 20);
  ctx.fillStyle = getCSS('--muted'); ctx.textAlign = 'right'; ctx.fillText(epoch + '% of the way', w - 14, 18);
  ctx.textAlign = 'center'; ctx.fillText(epoch >= 100 ? 'No difference left: the judge can only say 0.5' : 'x', w / 2, h - 9, w - 16);
  ctx.textAlign = 'start';
}

window.animGAN = function() {
  if (ganAnimTimer) { clearInterval(ganAnimTimer); ganAnimTimer = null; }
  let epoch = 0;
  document.getElementById('ganMsg').textContent = '';
  ganAnimTimer = setInterval(() => {
    epoch += 2;
    drawGANState(epoch);
    if (epoch >= 100) {
      clearInterval(ganAnimTimer); ganAnimTimer = null;
      document.getElementById('ganMsg').textContent = 'Real training rarely goes this smoothly';
    }
  }, 60);
};

window.resetGAN = function() {
  if (ganAnimTimer) { clearInterval(ganAnimTimer); ganAnimTimer = null; }
  document.getElementById('ganMsg').textContent = '';
  drawGANState(0);
};

/* ═══════════════════════════════════════════════════════════════
   36 — Tokenization (BPE)
   ═══════════════════════════════════════════════════════════════ */
let bpeState = null, bpeTimer = null;
const BPE_WORDS = [['low', 5], ['lower', 2], ['newest', 6], ['widest', 3]], BPE_JOINS = 10; // the worked example
DRAWS['tokenization'] = function() { resetBPE(); };

window.resetBPE = function() {
  clearInterval(bpeTimer); bpeTimer = null;
  bpeState = { words: BPE_WORDS.map(([word, times]) => ({ parts: [...word], times })), joins: [] };
  document.getElementById('bpeMsg').textContent = '';
  drawBPEState();
};
// The two neighbours that most often stand together; the first of them if several are equal
function bpeTop() {
  const count = new Map();
  for (const { parts, times } of bpeState.words) for (let i = 1; i < parts.length; i++) { const pair = parts[i - 1] + ' ' + parts[i]; count.set(pair, (count.get(pair) || 0) + times); }
  return [...count].reduce((a, b) => b[1] > a[1] ? b : a, ['', 0]);
}
function bpeJoin() {
  const [pair, times] = bpeTop(), [a, b] = pair.split(' ');
  for (const word of bpeState.words) for (let i = 1; i < word.parts.length; i++) if (word.parts[i - 1] === a && word.parts[i] === b) word.parts.splice(i - 1, 2, a + b);
  bpeState.joins.push([a, b, times]); drawBPEState();
}
window.animBPE = function() {
  if (!bpeState || bpeState.joins.length >= BPE_JOINS) resetBPE();
  clearInterval(bpeTimer); bpeJoin();
  bpeTimer = setInterval(() => { if (bpeState.joins.length >= BPE_JOINS) { clearInterval(bpeTimer); document.getElementById('bpeMsg').textContent = 'A real tokenizer goes on for tens of thousands'; } else bpeJoin(); }, 900);
};

function drawBPEState() {
  const s = setupCanvas('bpeCanvas'); if (!s || !bpeState) return;
  const { ctx, w, h } = s, last = bpeState.joins[bpeState.joins.length - 1], cell = Math.min(24, (w * 0.56 - 60) / 6), rowH = 34, font = px => ctx.font = px + 'px ' + getCSS('--mono');
  ctx.clearRect(0, 0, w, h);
  font(10); ctx.fillStyle = getCSS('--muted'); ctx.fillText('Seen', 10, 18); ctx.fillText('The word in pieces', 58, 18);
  bpeState.words.forEach(({ parts, times }, i) => {
    const y = 28 + i * rowH; let x = 58;
    ctx.textAlign = 'start'; font(11); ctx.fillStyle = getCSS('--text'); ctx.fillText(times + '×', 12, y + 17);
    for (const part of parts) {
      const fresh = last && part === last[0] + last[1], color = getCSS(fresh ? '--accent2' : part.length > 1 ? '--accent' : '--accent3'), width = part.length * cell;
      ctx.fillStyle = color; ctx.globalAlpha = fresh ? 0.35 : 0.16; ctx.fillRect(x + 1, y, width - 3, 25); ctx.globalAlpha = 1; ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.strokeRect(x + 1, y, width - 3, 25);
      font(12); ctx.fillStyle = getCSS('--text'); ctx.textAlign = 'center'; ctx.fillText(part, x + width / 2 - 0.5, y + 17); x += width;
    }
  });
  ctx.textAlign = 'start'; const lx = 58 + 6 * cell + 16; font(10); ctx.fillStyle = getCSS('--muted'); ctx.fillText('Joined so far', lx, 18, w - lx - 4);
  bpeState.joins.forEach(([a, b, times], i) => { ctx.fillStyle = getCSS(i === bpeState.joins.length - 1 ? '--accent2' : '--muted'); ctx.fillText(`${a}+${b} ${times}×`, lx, 38 + i * 15, w - lx - 4); });
  const [pair, times] = bpeTop(); font(11); ctx.fillStyle = getCSS('--text');
  ctx.fillText(times ? `Most common pair now: ${pair.replace(' ', '+')}, ${times} times` : 'Every word is one piece', 10, h - 12, Math.min(w - 20, lx + 40));
}

/* ═══════════════════════════════════════════════════════════════
   37 — LoRA
   ═══════════════════════════════════════════════════════════════ */
DRAWS['lora'] = function() { drawLoRA(); };

window.drawLoRA = function() {
  const s = setupCanvas('loraCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const d = +(document.getElementById('loraD')?.value || 4096);
  const r = +(document.getElementById('loraR')?.value || 16);
  document.getElementById('loraDV').textContent = d;
  document.getElementById('loraRV').textContent = r;
  const fullParams = d * d;
  const loraParams = 2 * d * r;
  const share = loraParams / fullParams * 100, savings = (100 - share).toFixed(share < 0.1 ? 2 : 1);
  document.getElementById('loraSave').textContent = savings + '% fewer params';
  ctx.clearRect(0, 0, w, h);
  // bar comparison
  const maxW = w * 0.8, barH = 35;
  // Full
  ctx.fillStyle = getCSS('--accent'); ctx.globalAlpha = 0.6;
  ctx.fillRect(40, 40, maxW, barH);
  ctx.globalAlpha = 1;
  ctx.font = '11px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
  ctx.fillText('Full: ' + (fullParams / 1e6).toFixed(1) + 'M params', 44, 62);
  // LoRA
  const loraW = Math.max((loraParams / fullParams) * maxW, 1.5);
  ctx.fillStyle = getCSS('--accent2'); ctx.globalAlpha = 0.6;
  ctx.fillRect(40, 100, loraW, barH);
  ctx.globalAlpha = 1;
  ctx.font = '11px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
  ctx.fillText('LoRA (r=' + r + '): ' + (loraParams / 1e3).toFixed(0) + 'K params', loraW < 190 ? 48 + loraW : 44, 122);
  // matrix diagrams
  const my = 160, mSize = 40;
  ctx.strokeStyle = getCSS('--accent'); ctx.lineWidth = 1.5;
  ctx.strokeRect(40, my, mSize, mSize);
  ctx.font = '9px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--accent');
  ctx.fillText('ΔW(d×d)', 40, my + mSize + 14);
  ctx.font = '14px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
  ctx.fillText('=', 95, my + mSize / 2 + 4);
  // B matrix
  ctx.strokeStyle = getCSS('--accent2'); ctx.lineWidth = 1.5;
  const bW = 12, bH = mSize;
  ctx.strokeRect(120, my, bW, bH);
  ctx.font = '9px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--accent2');
  ctx.fillText('B(d×r)', 110, my + mSize + 14);
  ctx.font = '12px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--text');
  ctx.fillText('×', 140, my + mSize / 2 + 4);
  // A matrix
  ctx.strokeRect(155, my + 10, mSize, bW);
  ctx.fillStyle = getCSS('--accent2'); ctx.font = '9px ' + getCSS('--mono');
  ctx.fillText('A(r×d)', 155, my + mSize + 14);
};

/* ═══════════════════════════════════════════════════════════════
   38 — RLHF
   ═══════════════════════════════════════════════════════════════ */
let rlhfTimer = null, rlhfStage = 3;
DRAWS['rlhf'] = function() { drawRLHFState(rlhfStage); };

function drawRLHFState(stage) {
  const s = setupCanvas('rlhfCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const stages = [
    { label: 'Stage 1: SFT', desc: 'Fine-tune on demonstrations', color: getCSS('--accent3') },
    { label: 'Stage 2: Reward Model', desc: 'Train on human preferences', color: getCSS('--accent') },
    { label: 'Stage 3: PPO', desc: 'Adjust the model to score well', color: getCSS('--accent2') },
  ];
  // Side by side, or one above the other where the canvas is narrow.
  const down = w < 600, boxW = down ? w - 40 : (w - 60) / 3, boxH = down ? (h - 60) / 3 : 80;
  stages.forEach((st, i) => {
    const x = down ? 20 : 20 + i * (boxW + 10), oy = down ? 12 + i * (boxH + 10) : h / 2 - boxH / 2;
    const active = stage >= i;
    ctx.fillStyle = st.color; ctx.globalAlpha = active ? 0.2 : 0.05;
    ctx.fillRect(x, oy, boxW, boxH);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = st.color; ctx.lineWidth = active ? 2.5 : 1;
    ctx.strokeRect(x, oy, boxW, boxH);
    ctx.font = 'bold 11px ' + getCSS('--mono'); ctx.fillStyle = active ? st.color : getCSS('--muted');
    ctx.textAlign = 'center';
    ctx.fillText(st.label, x + boxW / 2, oy + boxH / 2 - 10);
    ctx.font = '10px ' + getCSS('--sans');
    ctx.fillText(st.desc, x + boxW / 2, oy + boxH / 2 + 10);
    // arrow
    if (i < 2) {
      ctx.strokeStyle = getCSS('--muted'); ctx.lineWidth = 1;
      ctx.beginPath();
      if (down) { ctx.moveTo(w / 2, oy + boxH); ctx.lineTo(w / 2, oy + boxH + 10); }
      else { ctx.moveTo(x + boxW, h / 2); ctx.lineTo(x + boxW + 10, h / 2); }
      ctx.stroke();
    }
  });
  ctx.textAlign = 'start';
  if (stage === 3) {
    ctx.font = 'bold 13px ' + getCSS('--mono'); ctx.fillStyle = getCSS('--accent2');
    ctx.fillText(w < 600 ? 'DPO skips stage 2' : 'DPO skips stage 2 and learns from the comparisons directly', 20, h - 10);
  }
}

function rlhfTo(stage) {
  rlhfStage = stage; drawRLHFState(stage);
  document.getElementById('rlhfMsg').textContent = ['SFT training...', 'Collecting preferences...', 'PPO optimizing...', 'Done!'][stage];
}
window.playRLHF = function() {
  clearInterval(rlhfTimer);
  rlhfTo(0);
  rlhfTimer = setInterval(() => { rlhfTo(rlhfStage + 1); if (rlhfStage >= 3) clearInterval(rlhfTimer); }, 1200);
};
window.nextRLHF = function() { clearInterval(rlhfTimer); rlhfTo((rlhfStage + 1) % 4); };

/* ═══════════════════════════════════════════════════════════════
   INIT — draw active topic's visualization
   ═══════════════════════════════════════════════════════════════ */
function initVisualizations(topicId) {
  if (DRAWS[topicId]) {
    requestAnimationFrame(() => DRAWS[topicId]());
  }
}

// Expose globally
window.DRAWS = DRAWS;
window.initVisualizations = initVisualizations;

// ── Regularization Playground ──
window.updateRegPlayground = function() {
  const lambdaRaw = +document.getElementById('regExpLambda').value;
  const dropout = +document.getElementById('regExpDrop').value;
  const dataSize = +document.getElementById('regExpData').value;

  const lambdaVal = lambdaRaw === 0 ? 0 : Math.pow(10, -5 + lambdaRaw / 20);
  document.getElementById('regExpLV').textContent = lambdaRaw === 0 ? '0' : lambdaVal.toExponential(0);
  document.getElementById('regExpDV').textContent = (dropout / 100).toFixed(2);
  document.getElementById('regExpDataV').textContent = dataSize >= 1000 ? (dataSize / 1000) + 'K' : dataSize;

  const totalReg = (lambdaRaw / 100) + (dropout / 100);
  let advice = [];

  if (totalReg < 0.1 && dataSize < 500) {
    advice.push('🔴 <strong>High overfit risk</strong> — small data + minimal regularization. Add dropout ≥ 0.3 or increase λ.');
  } else if (totalReg > 1.2) {
    advice.push('🟡 <strong>Over-regularized</strong> — model may underfit. Reduce dropout or λ.');
  } else if (dataSize > 5000 && totalReg > 0.8) {
    advice.push('🟠 Large dataset often needs less regularization. Consider reducing dropout.');
  } else if (dataSize < 500 && totalReg < 0.5) {
    advice.push('🟠 <strong>Little data</strong> — a large model can still learn each example by heart. Try dropout 0.3–0.5 or a higher λ.');
  } else if (dataSize > 5000 && totalReg >= 0.2) {
    advice.push('🟢 <strong>Balanced, with room for less</strong> — more data already works as a regularizer.');
  } else {
    advice.push('🟢 <strong>Balanced setup</strong> — regularization looks reasonable for this data size.');
  }

  if (dropout > 50) advice.push('⚠️ Dropout > 0.5 is aggressive — typically 0.1–0.3 for hidden layers.');
  if (lambdaRaw > 70) advice.push('⚠️ Very strong weight decay — may prevent learning.');
  if (dataSize > 5000 && lambdaRaw === 0 && dropout === 0) advice.push('💡 With ' + (dataSize/1000) + 'K samples, you might be fine without regularization — but test it.');

  document.getElementById('regDiagnosis').innerHTML = advice.join('<br>');
};
