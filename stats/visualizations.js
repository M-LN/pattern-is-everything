/* ═══════════════════════════════════════════════════════════════
   The Toolkit — Visualizations Engine
   Canvas-based interactive visualizations for 39 topics
   ═══════════════════════════════════════════════════════════════ */

const DRAWS = {};
const DPR = window.devicePixelRatio || 1;

/* ── Helpers ── */
function setupCanvas(id) {
  const c = document.getElementById(id);
  if (!c) return null;
  // Cache the intended logical height once. Setting c.height writes back to
  // the height attribute, so re-reading getAttribute('height') on a later
  // redraw (e.g. after a slider/button) would return the DPR-scaled value and
  // compound it — doubling the canvas each time and pushing the drawing
  // off-buffer. Reading the cached base height keeps redraws stable.
  if (c.dataset.baseH === undefined) c.dataset.baseH = String(parseInt(c.getAttribute('height') || 240));
  const baseH = parseInt(c.dataset.baseH);
  const rect = c.parentElement.getBoundingClientRect();
  // A hidden topic measures 0 wide, which would make w negative and leave a
  // degenerate buffer plus an explicit style.width the element never recovers
  // from. Bail and let the caller retry when the topic is on screen.
  if (rect.width < 3) return null;
  const w = rect.width - 2;
  c.style.width = w + 'px';
  c.width = w * DPR;
  c.height = baseH * DPR;
  const ctx = c.getContext('2d');
  ctx.scale(DPR, DPR);
  return { c, ctx, w, h: baseH };
}

function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
// Luck that is the same on every visit: u is even between 0 and 1, g is a bell curve
function seeded(a) {
  const u = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return { u, g: () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()) };
}
function gaussPdf(x, mu, sig) { return Math.exp(-0.5 * ((x - mu) / sig) ** 2) / (sig * Math.sqrt(2 * Math.PI)); }
// The standard normal distribution: the share below x, and the x that a share q (½ or more) lies below
function normalCdf(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x / 2);
  return x < 0 ? (1 - y) / 2 : (1 + y) / 2;
}
function quantile(q) {
  let lo = 0, hi = 6;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (normalCdf(m) < q) lo = m; else hi = m; }
  return lo;
}
// A label that may lie across a line or a dot: the ground is cleared around its letters
function textOver(ctx, text, x, y) {
  ctx.save();
  ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = css('--bg');
  ctx.strokeText(text, x, y);
  ctx.restore();
  ctx.fillText(text, x, y);
}
function betaPdf(x, a, b) {
  if (x <= 0 || x >= 1) return 0;
  const lnB = lnGamma(a) + lnGamma(b) - lnGamma(a + b);
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - lnB);
}
function lnGamma(z) {
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
  z -= 1;
  const g = 7; const c = [0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
  let x = c[0]; for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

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

const ACCENT = () => css('--accent') || '#c8a96e';
/* Series colours, read when they are drawn so they follow the theme
   (--c-* in css/main.css). */
for (const n of ['BLUE', 'GREEN', 'RED', 'ORANGE'])
  Object.defineProperty(window, n, { get: () => css('--c-' + n.toLowerCase()) });
const tint = (color, a) => color + Math.round(Math.min(1, a) * 255).toString(16).padStart(2, '0');
const MUTED = () => css('--muted') || '#666';
const BORDER = () => css('--border') || '#222';
const MONO = () => css('--mono') || 'Space Mono, monospace';

/* ═══════════════════════════════════════════════════════════════
   01 — Confusion Matrix
   ═══════════════════════════════════════════════════════════════ */
let cmData, missData, imbData;
DRAWS['confusion-matrix'] = function() {
  const s = setupCanvas('cmCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const thresh = document.getElementById('cmThresh');
  if (!thresh) return;

  // Generate synthetic scores once
  if (!cmData) {
    cmData = { pos: [], neg: [] };
    for (let i = 0; i < 100; i++) cmData.pos.push(clamp(0.6 + gauss() * 0.2, 0, 1));
    for (let i = 0; i < 100; i++) cmData.neg.push(clamp(0.35 + gauss() * 0.2, 0, 1));
    cmData.up = Array.from({ length: 200 }, () => Math.random() - 0.5); // where a dot sits in its band
  }

  function draw() {
    const t = +thresh.value / 100;
    document.getElementById('cmThreshV').textContent = t.toFixed(2);
    ctx.clearRect(0, 0, w, h);

    let tp = 0, fp = 0, tn = 0, fn = 0;
    cmData.pos.forEach(v => { if (v >= t) tp++; else fn++; });
    cmData.neg.forEach(v => { if (v >= t) fp++; else tn++; });

    const prec = tp + fp > 0 ? tp / (tp + fp) : 0;
    const rec = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = prec + rec > 0 ? 2 * prec * rec / (prec + rec) : 0;

    document.getElementById('cmPrec').textContent = prec.toFixed(3);
    document.getElementById('cmRec').textContent = rec.toFixed(3);
    document.getElementById('cmF1').textContent = f1.toFixed(3);

    // Draw confusion matrix grid
    const mx = 20, my = 20, mw = Math.min(200, w * 0.35), mh = h - 40;
    const cw = mw / 2, ch = mh / 2;
    const cells = [[tp, 'TP', GREEN], [fn, 'FN', ORANGE], [fp, 'FP', RED], [tn, 'TN', BLUE]];
    const maxCell = Math.max(tp, fp, tn, fn, 1);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const idx = r * 2 + c;
        const x = mx + c * cw, y = my + r * ch;
        const alpha = 0.12 + 0.3 * (cells[idx][0] / maxCell);
        ctx.fillStyle = cells[idx][2]; ctx.globalAlpha = alpha;
        ctx.fillRect(x, y, cw - 2, ch - 2);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cw - 2, ch - 2);
        ctx.fillStyle = css('--text'); ctx.font = `bold 18px ${MONO()}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(cells[idx][0], x + cw / 2, y + ch / 2 - 10);
        ctx.font = `11px ${MONO()}`;
        ctx.fillText(cells[idx][1], x + cw / 2, y + ch / 2 + 14);
      }
    }
    // Labels
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText('Pred +', mx + cw / 2, my - 6);
    ctx.fillText('Pred −', mx + cw + cw / 2, my - 6);

    // Score distributions on the right
    const dx = mx + mw + 40, dw = w - dx - 20, dh = h - 40;
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.strokeRect(dx, my, dw, dh);
    // Threshold line
    const tx = dx + t * dw;
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(tx, my); ctx.lineTo(tx, my + dh); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = ACCENT(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText('threshold', Math.min(tx, w - 32), my + dh + 14);

    // Plot scores as dots
    const dotR = 3;
    cmData.pos.forEach((v, i) => {
      const x = dx + v * dw, y = my + dh * 0.25 + cmData.up[i] * dh * 0.3;
      ctx.fillStyle = v >= t ? GREEN : ORANGE;
      ctx.beginPath(); ctx.arc(x, y, dotR, 0, Math.PI * 2); ctx.fill();
    });
    cmData.neg.forEach((v, i) => {
      const x = dx + v * dw, y = my + dh * 0.75 + cmData.up[100 + i] * dh * 0.3;
      ctx.fillStyle = v >= t ? RED : BLUE;
      ctx.beginPath(); ctx.arc(x, y, dotR, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left';
    textOver(ctx, 'Actual +', dx + 4, my + dh * 0.12);
    textOver(ctx, 'Actual −', dx + 4, my + dh * 0.62);
  }

  thresh.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   02 — ROC & AUC
   ═══════════════════════════════════════════════════════════════ */
DRAWS['roc-auc'] = function() {
  const s = setupCanvas('rocCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const sep = document.getElementById('rocSep');
  if (!sep) return;

  function draw() {
    // The scores are two bells of the same width, d standard deviations apart
    const d = +sep.value / 10, auc = normalCdf(d / Math.SQRT2);
    document.getElementById('rocSepV').textContent = d.toFixed(1) + ' sd';
    document.getElementById('rocAuc').textContent = auc.toFixed(3);
    ctx.clearRect(0, 0, w, h);
    const x0 = 34, y0 = 12, pw = w - x0 - 14, ph = h - y0 - 32, X = v => x0 + v * pw, Y = v => y0 + ph - v * ph;
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1; ctx.strokeRect(x0, y0, pw, ph);
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText('False alarms (FPR)', X(0.5), h - 6);
    ctx.save(); ctx.translate(12, Y(0.5)); ctx.rotate(-Math.PI / 2); ctx.fillText('Cases caught (TPR)', 0, 0); ctx.restore();
    ctx.setLineDash([4, 4]); ctx.strokeStyle = MUTED(); ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(1), Y(1)); ctx.stroke(); ctx.setLineDash([]);
    // One point for every place the line could be, from all alarms to none
    const curve = () => { ctx.beginPath(); ctx.moveTo(X(1), Y(1)); for (let t = -4; t <= d + 4; t += 0.05) ctx.lineTo(X(1 - normalCdf(t)), Y(1 - normalCdf(t - d))); ctx.lineTo(X(0), Y(0)); };
    curve(); ctx.closePath(); ctx.fillStyle = tint(ACCENT(), 0.15); ctx.fill();
    curve(); ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2.5; ctx.stroke();
    // The two bells, small, in the empty corner
    const bx = X(0.54), bw = pw * 0.43, by = Y(0.09), bh = ph * 0.24, BX = v => bx + (v + 3) / 9 * bw;
    [[0, BLUE, 'others', 'right', -1.2], [d, ORANGE, 'real cases', 'left', d + 1.2]].forEach(([mu, color, name, align, at]) => {
      ctx.beginPath(); for (let v = -3; v <= 6; v += 0.1) ctx.lineTo(BX(v), by - gaussPdf(v, mu, 1) / 0.4 * bh); ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = color; ctx.font = `10px ${MONO()}`; ctx.textAlign = align;
      ctx.fillText(name, Math.max(X(0.54) + (align === 'right' ? 34 : 0), Math.min(BX(at), X(0.98) - (align === 'left' ? 62 : 0))), by + 14);
    });
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.stroke();
  }

  sep.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   03 — Regression Metrics
   ═══════════════════════════════════════════════════════════════ */
let regPts, regLuck;
DRAWS['regression-metrics'] = function() {
  const s = setupCanvas('regCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const noise = document.getElementById('regNoise');
  if (!noise) return;

  function genData(n) {
    if (!regLuck) regLuck = Array.from({ length: n }, gauss);
    regPts = regLuck.map((g, i) => ({ x: i / (n - 1), y: 0.2 + 0.6 * i / (n - 1) + g * noise.value / 100 * 0.3 }));
  }

  function draw() {
    const nl = +noise.value / 100;
    document.getElementById('regNoiseV').textContent = nl.toFixed(2);
    if (!regPts) genData(25);
    ctx.clearRect(0, 0, w, h);
    const pad = 40, pw = w - pad * 2, ph = h - pad - 20;

    // Fit line (least squares)
    let sx = 0, sy = 0, sxy = 0, sx2 = 0, n = regPts.length;
    regPts.forEach(p => { sx += p.x; sy += p.y; sxy += p.x * p.y; sx2 += p.x * p.x; });
    const bw = (n * sxy - sx * sy) / (n * sx2 - sx * sx);
    const bb = (sy - bw * sx) / n;
    const yMean = sy / n;

    let ssTot = 0, ssRes = 0, mae = 0, mse = 0;
    regPts.forEach(p => {
      const pred = bw * p.x + bb;
      ssRes += (p.y - pred) ** 2;
      ssTot += (p.y - yMean) ** 2;
      mae += Math.abs(p.y - pred);
      mse += (p.y - pred) ** 2;
    });
    mae /= n; mse /= n;
    const r2 = 1 - ssRes / (ssTot || 1);

    document.getElementById('regMAE').textContent = mae.toFixed(3);
    document.getElementById('regRMSE').textContent = Math.sqrt(mse).toFixed(3);
    document.getElementById('regR2').textContent = r2.toFixed(3);

    ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.5;
    ctx.strokeRect(pad, 10, pw, ph);

    function toX(v) { return pad + v * pw; }
    function toY(v) { return 10 + ph - (v + 0.4) / 1.8 * ph; }

    // Residual lines
    regPts.forEach(p => {
      const pred = bw * p.x + bb;
      ctx.strokeStyle = tint(RED, 0.3); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(toX(p.x), toY(p.y)); ctx.lineTo(toX(p.x), toY(pred)); ctx.stroke();
    });

    // Fit line
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(toX(0), toY(bb)); ctx.lineTo(toX(1), toY(bw + bb)); ctx.stroke();

    // Points
    regPts.forEach(p => {
      ctx.fillStyle = BLUE;
      ctx.beginPath(); ctx.arc(toX(p.x), toY(p.y), 4, 0, Math.PI * 2); ctx.fill();
    });
  }

  noise.oninput = () => { regPts = null; draw(); };
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   04 — Cross-Validation
   ═══════════════════════════════════════════════════════════════ */
let cvMode = 'kfold';
window.toggleCVMode = function() {
  cvMode = cvMode === 'kfold' ? 'timeseries' : 'kfold';
  document.getElementById('cvMode').textContent = cvMode === 'kfold' ? 'K-Fold' : 'Time-Series';
  if (DRAWS['cross-validation']) DRAWS['cross-validation']();
};
DRAWS['cross-validation'] = function() {
  const s = setupCanvas('cvCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const kSlider = document.getElementById('cvK');
  if (!kSlider) return;

  function draw() {
    const k = +kSlider.value;
    document.getElementById('cvKv').textContent = k;
    ctx.clearRect(0, 0, w, h);
    const pad = 20, barH = Math.min(28, (h - pad * 2) / k - 4);

    for (let fold = 0; fold < k; fold++) {
      const y = pad + fold * (barH + 4);
      ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(`Fold ${fold + 1}`, pad + 40, y + barH / 2);

      const bx = pad + 48, bw = w - bx - pad;
      for (let seg = 0; seg < k; seg++) {
        const sx = bx + (seg / k) * bw;
        const sw = bw / k - 2;

        if (cvMode === 'kfold') {
          ctx.fillStyle = seg === fold ? ACCENT() : BLUE;
          ctx.globalAlpha = seg === fold ? 0.8 : 0.25;
        } else {
          // Time series: train = 0..fold, test = fold+1
          if (seg <= fold) { ctx.fillStyle = BLUE; ctx.globalAlpha = 0.25; }
          else if (seg === fold + 1) { ctx.fillStyle = ACCENT(); ctx.globalAlpha = 0.8; }
          else { ctx.fillStyle = MUTED(); ctx.globalAlpha = 0.08; }
        }
        ctx.fillRect(sx, y, sw, barH);
        ctx.globalAlpha = 1;
      }
    }
    // Legend
    ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left';
    ctx.fillStyle = BLUE; ctx.fillRect(pad + 48, h - 16, 12, 10);
    ctx.fillStyle = MUTED(); ctx.fillText('Train', pad + 64, h - 9);
    ctx.fillStyle = ACCENT(); ctx.fillRect(pad + 110, h - 16, 12, 10);
    ctx.fillStyle = MUTED(); ctx.fillText('Test', pad + 126, h - 9);
  }

  kSlider.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   05 — Comparing Model Runs
   ═══════════════════════════════════════════════════════════════ */
DRAWS['comparing-runs'] = function() {
  const s = setupCanvas('compCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const sA = document.getElementById('compA');
  const sB = document.getElementById('compB');
  if (!sA || !sB) return;
  const luck = Array.from({ length: 10 }, () => [gauss(), gauss()]); // the same ten folds wherever the sliders stand

  function draw() {
    const muA = +sA.value / 100, muB = +sB.value / 100;
    document.getElementById('compAv').textContent = muA.toFixed(2);
    document.getElementById('compBv').textContent = muB.toFixed(2);
    ctx.clearRect(0, 0, w, h);
    const pad = 30, pw = w - pad * 2, ph = h - 76; // room below for the scores and their label
    const sigA = 0.03, sigB = 0.03;

    // Generate 10-fold scores
    const scoresA = [], scoresB = [];
    luck.forEach(([a, b]) => { scoresA.push(muA + a * sigA); scoresB.push(muB + b * sigB); });

    // Paired t-test
    const diffs = scoresA.map((a, i) => a - scoresB[i]);
    const meanD = diffs.reduce((s, v) => s + v, 0) / diffs.length;
    const stdD = Math.sqrt(diffs.reduce((s, v) => s + (v - meanD) ** 2, 0) / (diffs.length - 1));
    const tStat = meanD / (stdD / Math.sqrt(diffs.length));
    // Two-tailed p-value of the t-distribution with 9 degrees of freedom
    const th = Math.atan(Math.abs(tStat) / 3), co = Math.cos(th), c2 = co * co;
    const pVal = Math.max(0, 1 - 2 / Math.PI * (th + Math.sin(th) * co * (1 + c2 * (2 / 3 + c2 * (8 / 15 + c2 * 16 / 35)))));
    document.getElementById('compP').textContent = pVal < 0.001 ? '<0.001' : pVal.toFixed(3);

    // Draw distributions
    const xMin = 0.6, xMax = 1.0;
    function toX(v) { return pad + (v - xMin) / (xMax - xMin) * pw; }
    function toY(v) { return pad + ph - v * ph; }

    // Baseline
    const baseY = toY(0);
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, baseY); ctx.lineTo(pad + pw, baseY); ctx.stroke();

    // Density curves — filled so they read as grounded distributions
    [{ mu: muA, sig: sigA, col: BLUE, fill: tint(BLUE, 0.13), label: 'A' },
     { mu: muB, sig: sigB, col: GREEN, fill: tint(GREEN, 0.13), label: 'B' }].forEach(m => {
      let maxPdf = 0;
      for (let x = xMin; x <= xMax; x += 0.002) maxPdf = Math.max(maxPdf, gaussPdf(x, m.mu, m.sig));
      const pt = x => toY(gaussPdf(x, m.mu, m.sig) / maxPdf * 0.9);
      ctx.fillStyle = m.fill;
      ctx.beginPath(); ctx.moveTo(toX(xMin), baseY);
      for (let x = xMin; x <= xMax; x += 0.002) ctx.lineTo(toX(x), pt(x));
      ctx.lineTo(toX(xMax), baseY); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = m.col; ctx.lineWidth = 2; ctx.beginPath();
      for (let x = xMin; x <= xMax; x += 0.002) x === xMin ? ctx.moveTo(toX(x), pt(x)) : ctx.lineTo(toX(x), pt(x));
      ctx.stroke();
    });

    // Score dots
    scoresA.forEach(v => { ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(toX(v), pad + ph + 10, 3, 0, Math.PI * 2); ctx.fill(); });
    scoresB.forEach(v => { ctx.fillStyle = GREEN; ctx.beginPath(); ctx.arc(toX(v), pad + ph + 20, 3, 0, Math.PI * 2); ctx.fill(); });

    // Labels
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText('Score', pad + pw / 2, h - 2);
    ctx.fillStyle = BLUE; ctx.fillText('Model A', pad + 30, pad - 8);
    ctx.fillStyle = GREEN; ctx.fillText('Model B', pad + pw - 30, pad - 8);
  }

  sA.oninput = draw; sB.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   06 — Learning Curves
   ═══════════════════════════════════════════════════════════════ */
// The worked example: a polynomial fitted to a noisy sine wave. The usual squared error on the
// n points it learned from, and on new ones, the middle one of many draws of the data
const polyCache = {};
function polyErrors(degree, n, noise) {
  const key = [degree, n, noise].join();
  if (polyCache[key]) return polyCache[key];
  const luck = seeded(degree * 1000 + n), k = degree + 1, wave = x => Math.sin(3 * x);
  const terms = x => { const p = [1, x]; for (let i = 2; i < k; i++) p.push(((2 * i - 1) * x * p[i - 1] - (i - 1) * p[i - 2]) / i); return p; }; // Legendre, for steady sums
  const grid = Array.from({ length: 60 }, (_, i) => (i + 0.5) / 30 - 1).map(x => [terms(x), wave(x)]), own = [], fresh = [];
  const runs = n < 60 ? 101 : 25;
  for (let run = 0; run < runs; run++) {
    const data = Array.from({ length: n }, () => { const x = luck.u() * 2 - 1; return [terms(x), wave(x) + luck.g() * noise]; });
    const m = Array.from({ length: k }, () => new Array(k + 1).fill(0));
    for (const [p, y] of data) for (let i = 0; i < k; i++) { for (let j = 0; j < k; j++) m[i][j] += p[i] * p[j]; m[i][k] += p[i] * y; }
    for (let c = 0; c < k; c++) for (let i = 0; i < k; i++) if (i !== c) { const q = m[i][c] / m[c][c]; for (let j = c; j <= k; j++) m[i][j] -= q * m[c][j]; }
    const guess = p => { let y = 0; for (let i = 0; i < k; i++) y += p[i] * m[i][k] / m[i][i]; return y; };
    own.push(data.reduce((a, [p, y]) => a + (guess(p) - y) ** 2, 0) / n);
    fresh.push(grid.reduce((a, [p, y]) => a + (guess(p) - y) ** 2, 0) / 60 + noise * noise);
  }
  return polyCache[key] = [own, fresh].map(e => e.sort((a, b) => a - b)[runs >> 1]);
}
DRAWS['learning-curves'] = function() {
  updateLCPlayground();
  const s = setupCanvas('lcCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const comp = document.getElementById('lcComp');
  if (!comp) return;
  const sizes = []; for (let n = 10; n <= 320; n += n < 40 ? 3 : n < 100 ? 10 : 20) sizes.push(n);

  function draw() {
    const degree = +comp.value, noise = 0.09, top = 0.4;
    document.getElementById('lcCompV').textContent = degree;
    const pts = sizes.filter(n => n > degree + 2).map(n => [n, ...polyErrors(degree, n, 0.3)]), last = pts[pts.length - 1];
    const met = pts.find(p => p[2] - p[1] < 0.03);
    document.getElementById('lcDiag').textContent = last[1] > noise * 1.3 ? 'Underfitting' : `Overfits below ${met[0]} points`;
    ctx.clearRect(0, 0, w, h);
    const x0 = 36, y0 = 30, pw = w - x0 - 16, ph = h - y0 - 34, X = n => x0 + n / 320 * pw, Y = e => y0 + ph - e / top * ph;
    ctx.font = `10px ${MONO()}`;
    [0, 0.1, 0.2, 0.3, 0.4].forEach(e => { ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x0, Y(e)); ctx.lineTo(x0 + pw, Y(e)); ctx.stroke(); ctx.fillStyle = MUTED(); ctx.textAlign = 'right'; ctx.fillText(e.toFixed(1), x0 - 6, Y(e) + 3); });
    ctx.textAlign = 'center'; [20, 80, 160, 240, 320].forEach(n => ctx.fillText(n, Math.min(X(n), w - 14), y0 + ph + 14));
    ctx.fillText('Points to learn from', x0 + pw / 2, h - 5);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = MUTED(); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, Y(noise)); ctx.lineTo(x0 + pw, Y(noise)); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, pw, ph); ctx.clip();
    ctx.beginPath(); pts.forEach(p => ctx.lineTo(X(p[0]), Y(p[2]))); [...pts].reverse().forEach(p => ctx.lineTo(X(p[0]), Y(p[1]))); ctx.fillStyle = tint(RED, 0.1); ctx.fill();
    [[1, ACCENT()], [2, BLUE]].forEach(([k, color]) => { ctx.beginPath(); pts.forEach(p => ctx.lineTo(X(p[0]), Y(p[k]))); ctx.strokeStyle = color; ctx.lineWidth = 2.2; ctx.stroke(); });
    ctx.restore();
    ctx.textAlign = 'left'; ctx.fillStyle = BLUE; ctx.fillText('Error on new data', x0, 16);
    ctx.fillStyle = ACCENT(); ctx.fillText('on its own data', x0 + 116, 16);
    ctx.fillStyle = MUTED(); ctx.textAlign = 'right'; textOver(ctx, 'the noise: the floor for new data', x0 + pw - 4, Y(noise) + 16);
  }

  comp.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   07 — SHAP Values
   ═══════════════════════════════════════════════════════════════ */
let shapData;
window.reshapSHAP = function() { shapData = null; if (DRAWS['shap-values']) DRAWS['shap-values'](); };
DRAWS['shap-values'] = function() {
  const s = setupCanvas('shapCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const nSlider = document.getElementById('shapN');
  if (!nSlider) return;

  function draw() {
    const n = +nSlider.value, names = ['income', 'late pay.', 'debt', 'savings', 'age', 'job years', 'loans', 'moves', 'cards', 'enquiries'], base = 620;
    document.getElementById('shapNv').textContent = n;
    if (!shapData || shapData.length !== n) shapData = names.slice(0, n).map(name => ({ name, val: Math.round(gauss() * 24) || 3 })).sort((a, b) => Math.abs(b.val) - Math.abs(a.val));
    ctx.clearRect(0, 0, w, h);
    // Each bar begins where the last one ended, from the average answer to this one
    let at = base; const steps = shapData.map(d => ({ ...d, from: at, to: at += d.val }));
    const all = [base, ...steps.map(d => d.to)], lo = Math.min(...all), hi = Math.max(...all), left = 84, X = v => left + 34 + (v - lo) / (hi - lo) * (w - left - 82);
    const top = 34, rowH = Math.min(26, (h - top - 32) / n);
    ctx.textBaseline = 'middle';
    ctx.setLineDash([3, 3]); ctx.strokeStyle = MUTED(); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(base), top - 8); ctx.lineTo(X(base), top + 4); ctx.moveTo(X(at), top + n * rowH - 4); ctx.lineTo(X(at), top + n * rowH + 6); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = X(base) > w / 2 ? 'right' : 'left';
    ctx.fillText(`average answer ${base}`, X(base), 16);
    steps.forEach((d, i) => {
      const y = top + i * rowH, up = d.val > 0, color = up ? RED : BLUE;
      ctx.fillStyle = tint(color, 0.75); ctx.fillRect(X(Math.min(d.from, d.to)), y + 2, Math.max(1, Math.abs(X(d.to) - X(d.from))), rowH - 4);
      if (i < n - 1) { ctx.strokeStyle = MUTED(); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(X(d.to), y + 2); ctx.lineTo(X(d.to), y + rowH + 2); ctx.stroke(); }
      ctx.fillStyle = MUTED(); ctx.textAlign = 'right'; ctx.fillText(d.name, left - 8, y + rowH / 2);
      ctx.fillStyle = color; ctx.textAlign = up ? 'left' : 'right'; ctx.fillText((up ? '+' : '−') + Math.abs(d.val), X(d.to) + (up ? 5 : -5), y + rowH / 2);
    });
    ctx.fillStyle = css('--text'); ctx.font = `bold 11px ${MONO()}`; ctx.textAlign = X(at) > w / 2 ? 'right' : 'left';
    ctx.fillText(`this answer ${at}`, X(at), Math.min(h - 10, top + n * rowH + 16));
    ctx.textBaseline = 'alphabetic';
  }

  nSlider.oninput = () => { shapData = null; draw(); };
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   08 — Permutation Importance
   ═══════════════════════════════════════════════════════════════ */
let piData;
window.reshufflePerm = function() { piData = null; if (DRAWS['permutation-importance']) DRAWS['permutation-importance'](); };
DRAWS['permutation-importance'] = function() {
  const s = setupCanvas('piCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const nSlider = document.getElementById('piN');
  if (!nSlider) return;

  function draw() {
    const n = +nSlider.value;
    document.getElementById('piNv').textContent = n;
    if (!piData || piData.length !== n) {
      piData = [];
      const names = ['feature_A', 'feature_B', 'feature_C', 'feature_D', 'feature_E', 'feature_F', 'feature_G', 'feature_H'];
      for (let i = 0; i < n; i++) piData.push({ name: names[i], imp: Math.max(0, 0.3 - i * 0.04 + gauss() * 0.04) });
      piData.sort((a, b) => b.imp - a.imp);
    }
    ctx.clearRect(0, 0, w, h);
    const pad = 90, barH = Math.min(26, (h - 20) / n - 4);
    const maxImp = Math.max(...piData.map(d => d.imp), 0.01);

    piData.forEach((d, i) => {
      const y = 10 + i * (barH + 4);
      const bw = (d.imp / maxImp) * (w - pad - 50);
      ctx.fillStyle = ACCENT(); ctx.globalAlpha = 0.4 + 0.6 * (d.imp / maxImp);
      ctx.fillRect(pad, y, bw, barH);
      ctx.globalAlpha = 1;
      ctx.fillStyle = MUTED(); ctx.font = `11px ${MONO()}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(d.name, pad - 6, y + barH / 2);
      ctx.textAlign = 'left';
      ctx.fillText(d.imp.toFixed(3), pad + bw + 5, y + barH / 2);
    });
  }

  nSlider.oninput = () => { piData = null; draw(); };
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   09 — PDP & ICE
   ═══════════════════════════════════════════════════════════════ */
let iceMode = true, iceSet = null;
window.toggleICE = function() {
  iceMode = !iceMode;
  const btn = document.getElementById('pdpIce');
  if (btn) btn.textContent = iceMode ? 'ICE on' : 'ICE off';
  if (DRAWS['pdp-ice']) DRAWS['pdp-ice']();
};
DRAWS['pdp-ice'] = function() {
  const s = setupCanvas('pdpCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const nSlider = document.getElementById('pdpN');
  if (!nSlider) return;
  iceSet = iceSet || Array.from({ length: +nSlider.max }, (_, i) => ({ i, offset: gauss() * 0.15, slope: 0.3 + gauss() * 0.15 }));
  const ice = (o, x) => clamp(0.3 + o.slope * x + o.offset + 0.05 * Math.sin(x * 6 + o.i), 0, 1);

  function draw() {
    const nInst = +nSlider.value, shown = iceSet.slice(0, nInst);
    document.getElementById('pdpNv').textContent = nInst;
    ctx.clearRect(0, 0, w, h);
    const pad = 40, pw = w - pad * 2, ph = h - pad - 20;

    ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.5;
    ctx.strokeRect(pad, 10, pw, ph);

    function toX(v) { return pad + v * pw; }
    function toY(v) { return 10 + ph * (1 - v); }

    // ICE curves (individual instances)
    if (iceMode) {
      for (const o of shown) {
        ctx.strokeStyle = tint(BLUE, 0.15); ctx.lineWidth = 1; ctx.beginPath();
        for (let x = 0; x <= 1; x += 0.02) {
          const y = ice(o, x);
          x === 0 ? ctx.moveTo(toX(x), toY(y)) : ctx.lineTo(toX(x), toY(y));
        }
        ctx.stroke();
      }
    }

    // PDP: the average of the curves
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 3; ctx.beginPath();
    for (let x = 0; x <= 1; x += 0.02) {
      const y = shown.reduce((sum, o) => sum + ice(o, x), 0) / nInst;
      x === 0 ? ctx.moveTo(toX(x), toY(y)) : ctx.lineTo(toX(x), toY(y));
    }
    ctx.stroke();

    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText('Feature value →', pad + pw / 2, h - 4);
    ctx.fillStyle = ACCENT(); ctx.fillText('— PDP', pad + 30, 24);
    if (iceMode) { ctx.fillStyle = BLUE; ctx.fillText('— ICE', pad + 90, 24); }
  }

  nSlider.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   10 — Feature Correlation
   ═══════════════════════════════════════════════════════════════ */
let corrData;
window.regenCorr = function() { corrData = null; if (DRAWS['feature-correlation']) DRAWS['feature-correlation'](); };
DRAWS['feature-correlation'] = function() {
  const s = setupCanvas('corrCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const nSlider = document.getElementById('corrN');
  if (!nSlider) return;

  function draw() {
    const n = +nSlider.value;
    document.getElementById('corrNv').textContent = n;
    // 200 rows. Every feature is a mix of three hidden causes and some noise of its own,
    // so that the table is one that real data can give
    if (!corrData) {
      const mix = Array.from({ length: 8 }, () => [gauss(), gauss(), gauss()]);
      const rows = Array.from({ length: 200 }, () => { const c = [gauss(), gauss(), gauss()]; return mix.map(m => m[0] * c[0] + m[1] * c[1] + m[2] * c[2] + gauss() * 0.6); });
      const mean = mix.map((_, j) => rows.reduce((a, r) => a + r[j], 0) / 200), cov = (i, j) => rows.reduce((a, r) => a + (r[i] - mean[i]) * (r[j] - mean[j]), 0);
      corrData = mix.map((_, i) => mix.map((_, j) => cov(i, j) / Math.sqrt(cov(i, i) * cov(j, j))));
    }
    // The variance inflation factors stand on the diagonal of the inverse of the table
    const m = corrData.slice(0, n).map((r, i) => [...r.slice(0, n), ...Array.from({ length: n }, (_, j) => +(i === j))]);
    for (let c = 0; c < n; c++) { const p = m[c][c]; for (let k = 0; k < 2 * n; k++) m[c][k] /= p; for (let r = 0; r < n; r++) if (r !== c) { const f = m[r][c]; for (let k = 0; k < 2 * n; k++) m[r][k] -= f * m[c][k]; } }

    ctx.clearRect(0, 0, w, h);
    const left = 30, cell = Math.min(46, (w - left - 60) / n), high = Math.min(34, (h - 42) / n), name = i => 'X' + '₁₂₃₄₅₆₇₈'[i];
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    for (let i = 0; i < n; i++) {
      const y = 24 + i * high;
      for (let j = 0; j < n; j++) {
        const v = corrData[i][j], x = left + j * cell;
        ctx.fillStyle = tint(v >= 0 ? RED : BLUE, Math.abs(v) * 0.6); ctx.fillRect(x, y, cell - 1, high - 1);
        ctx.fillStyle = css('--text'); ctx.font = `10px ${MONO()}`; ctx.fillText(v.toFixed(1).replace('-', '−').replace('−0.0', '0.0'), x + cell / 2, y + high / 2);
      }
      const vif = m[i][n + i];
      ctx.fillStyle = MUTED(); ctx.fillText(name(i), left - 14, y + high / 2); ctx.fillText(name(i), left + (i + 0.5) * cell, 24 + n * high + 9);
      ctx.fillStyle = vif > 10 ? RED : vif > 5 ? ORANGE : css('--text'); ctx.font = `${vif > 5 ? 'bold ' : ''}11px ${MONO()}`; ctx.fillText(vif.toFixed(1), left + n * cell + 28, y + high / 2);
    }
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.fillText('VIF', left + n * cell + 28, 12);
    ctx.textAlign = 'left'; ctx.fillText('Correlation', left, 12);
    ctx.textBaseline = 'alphabetic';
  }

  nSlider.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   11 — Information Gain
   ═══════════════════════════════════════════════════════════════ */
let miRelation = 0;
const MI_TYPES = ['Linear', 'Quadratic', 'Sine', 'Random'];
window.cycleRelation = function() {
  miRelation = (miRelation + 1) % MI_TYPES.length;
  document.getElementById('miType').textContent = MI_TYPES[miRelation];
  if (DRAWS['information-gain']) DRAWS['information-gain']();
};
// Kraskov's nearest-neighbour estimate (k = 3), the one that scikit-learn uses:
// how many points lie as near in x alone, and in y alone, as the third nearest in both
function mutualInfo(pts) {
  const n = pts.length, k = 3, sd = f => { const m = pts.reduce((a, p) => a + f(p), 0) / n; return Math.sqrt(pts.reduce((a, p) => a + (f(p) - m) ** 2, 0) / n); };
  const sx = sd(p => p.x), sy = sd(p => p.y), psi = [0, -0.5772156649]; // digamma of whole numbers
  for (let i = 1; i <= n; i++) psi.push(psi[i] + 1 / i);
  let sum = 0;
  for (const p of pts) {
    const dx = pts.map(q => Math.abs(q.x - p.x) / sx), dy = pts.map(q => Math.abs(q.y - p.y) / sy);
    const far = dx.map((d, i) => Math.max(d, dy[i])).sort((a, b) => a - b)[k]; // [0] is the point itself
    sum += psi[dx.filter(d => d < far).length] + psi[dy.filter(d => d < far).length];
  }
  return Math.max(0, psi[n] + psi[k] - sum / n) / Math.LN2;
}
DRAWS['information-gain'] = function() {
  const s = setupCanvas('miCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const pad = 40, pw = w - pad * 2, ph = h - pad - 20;
  ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.5;
  ctx.strokeRect(pad, 10, pw, ph);

  const pts = [];
  for (let i = 0; i < 200; i++) {
    const x = Math.random() * 2 - 1;
    let y;
    switch (miRelation) {
      case 0: y = x + gauss() * 0.3; break; // linear
      case 1: y = x * x + gauss() * 0.2; break; // quadratic
      case 2: y = Math.sin(x * 3) + gauss() * 0.2; break; // sine
      case 3: y = gauss(); break; // random
    }
    pts.push({ x, y });
  }

  // Compute Pearson correlation
  let sx = 0, sy = 0, sxy = 0, sx2 = 0, sy2 = 0, n = pts.length;
  pts.forEach(p => { sx += p.x; sy += p.y; sxy += p.x * p.y; sx2 += p.x * p.x; sy2 += p.y * p.y; });
  const corr = (n * sxy - sx * sy) / Math.sqrt((n * sx2 - sx * sx) * (n * sy2 - sy * sy) || 1);

  document.getElementById('miVal').textContent = mutualInfo(pts).toFixed(2) + ' bits';
  document.getElementById('miCorr').textContent = corr.toFixed(3);

  const xMin = -1.5, xMax = 1.5, yMin = -1.5, yMax = 1.5;
  function toX(v) { return pad + (v - xMin) / (xMax - xMin) * pw; }
  function toY(v) { return 10 + ph - (v - yMin) / (yMax - yMin) * ph; }

  pts.forEach(p => {
    ctx.fillStyle = BLUE; ctx.globalAlpha = 0.4;
    ctx.beginPath(); ctx.arc(toX(p.x), toY(p.y), 3, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;

  ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
  ctx.fillText('X', pad + pw / 2, h - 4);
};

/* ═══════════════════════════════════════════════════════════════
   12 — Distribution Shape
   ═══════════════════════════════════════════════════════════════ */
DRAWS['distribution-shape'] = function() {
  const s = setupCanvas('distCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const skewS = document.getElementById('distSkew'), kurtS = document.getElementById('distKurt');
  if (!skewS || !kurtS) return;

  function draw() {
    // The sinh-arcsinh family (Jones and Pewsey): a bell curve that is leaned by e and stretched by d
    const e = +skewS.value / 30, d = 2 ** (1 - kurtS.value / 50);
    document.getElementById('distSkewV').textContent = e > 0 ? 'to the right' : e < 0 ? 'to the left' : 'none';
    document.getElementById('distKurtV').textContent = d < 0.98 ? 'heavy' : d > 1.02 ? 'light' : 'as a bell curve';
    let m = [0, 0, 0, 0, 0]; const from = z => Math.sinh((Math.asinh(z) + e) / d), over = f => { let a = 0; for (let z = -8; z <= 8; z += 0.01) a += f(from(z)) * gaussPdf(z, 0, 1) * 0.01; return a; };
    const mean = over(x => x), sd = Math.sqrt(over(x => (x - mean) ** 2));
    m = [3, 4].map(k => over(x => ((x - mean) / sd) ** k));
    const pdf = u => { const x = mean + sd * u, t = d * Math.asinh(x) - e; return sd * gaussPdf(Math.sinh(t), 0, 1) * d * Math.cosh(t) / Math.sqrt(1 + x * x); };
    ctx.clearRect(0, 0, w, h);
    const x0 = 20, pw = w - 40, base = h - 24, ph = h - 82, X = v => x0 + (v + 4) / 8 * pw;
    let top = 0.4; for (let u = -4; u <= 4; u += 0.05) top = Math.max(top, pdf(u));
    const Y = v => base - v / top * ph, line = f => { ctx.beginPath(); for (let u = -4; u <= 4.001; u += 0.04) ctx.lineTo(X(u), Y(f(u))); };
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, base); ctx.lineTo(x0 + pw, base); ctx.stroke();
    line(pdf); ctx.lineTo(X(4), base); ctx.lineTo(X(-4), base); ctx.fillStyle = tint(ACCENT(), 0.15); ctx.fill();
    ctx.setLineDash([4, 4]); line(u => gaussPdf(u, 0, 1)); ctx.strokeStyle = MUTED(); ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]);
    line(pdf); ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2.2; ctx.stroke();
    const median = (from(0) - mean) / sd;
    [['mean', 0, BLUE, median <= 0], ['median', median, GREEN, median > 0]].forEach(([name, at, color, right]) => {
      ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(X(at), base); ctx.lineTo(X(at), base - ph - 6); ctx.stroke();
      ctx.fillStyle = color; ctx.font = `10px ${MONO()}`; ctx.textAlign = right ? 'left' : 'right'; ctx.fillText(name, X(at) + (right ? 4 : -4), base - ph - 6);
    });
    ctx.fillStyle = css('--text'); ctx.font = `11px ${MONO()}`; ctx.textAlign = 'left';
    const num = v => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1).replace('-', '−');
    ctx.fillText(`Skewness ${num(m[0])}`, x0, 16); ctx.textAlign = 'right'; ctx.fillText(`Excess kurtosis ${num(m[1] - 3)}`, x0 + pw, 16);
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center'; ctx.fillText('Standard deviations from the mean. Dashed: a bell curve', w / 2, h - 7, w - 16);
  }

  skewS.oninput = draw; kurtS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   13 — Outlier Detection
   ═══════════════════════════════════════════════════════════════ */
let outMethod = 0;
const OUT_METHODS = ['IQR', 'Z-Score', 'Isolation'];
window.cycleOutlier = function() {
  outMethod = (outMethod + 1) % OUT_METHODS.length;
  document.getElementById('outMethod').textContent = OUT_METHODS[outMethod];
  if (DRAWS['outlier-detection']) DRAWS['outlier-detection']();
};
// An isolation forest in one dimension: cut a random 64 of the points at random places until each
// stands alone. A point that needs few cuts is an outlier: its score is near 1, an ordinary one's near ½
function isolationScores(vals, u) {
  const c = n => n < 2 ? 0 : 2 * (Math.log(n - 1) + 0.5772) - 2 * (n - 1) / n;
  const grow = (v, depth) => {
    const lo = Math.min(...v), hi = Math.max(...v);
    if (v.length < 2 || depth === 6 || lo === hi) return { depth: depth + c(v.length) };
    const cut = lo + u() * (hi - lo); return { cut, a: grow(v.filter(x => x < cut), depth + 1), b: grow(v.filter(x => x >= cut), depth + 1) };
  };
  const trees = Array.from({ length: 200 }, () => { const pool = [...vals]; return grow(Array.from({ length: 64 }, () => pool.splice(Math.floor(u() * pool.length), 1)[0]), 0); });
  return x => 2 ** (-trees.reduce((a, t) => { while (t.a) t = x < t.cut ? t.a : t.b; return a + t.depth; }, 0) / 200 / c(64));
}
let outData;
DRAWS['outlier-detection'] = function() {
  const s = setupCanvas('outCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  if (!outData) {
    const luck = seeded(3); outData = Array.from({ length: 80 }, luck.g).concat(4.2, -3.8, 3.5, -4.1, 5.0).map(v => ({ v, y: luck.u() - 0.5 }));
    outData.score = isolationScores(outData.map(p => p.v), luck.u);
  }
  const vals = outData.map(p => p.v), sorted = [...vals].sort((a, b) => a - b), n = vals.length, q1 = sorted[Math.floor(n * 0.25)], q3 = sorted[Math.floor(n * 0.75)];
  const mean = vals.reduce((a, v) => a + v, 0) / n, std = Math.sqrt(vals.reduce((a, v) => a + (v - mean) ** 2, 0) / n);
  let lo, hi, rule;
  if (outMethod === 0) { lo = q1 - 1.5 * (q3 - q1); hi = q3 + 1.5 * (q3 - q1); rule = 'Outside the box by 1.5 times its width'; }
  else if (outMethod === 1) { lo = mean - 3 * std; hi = mean + 3 * std; rule = `3 sd from the mean. The outliers stretch the sd to ${std.toFixed(1)}`; }
  else { lo = hi = sorted[n >> 1]; while (outData.score(lo - 0.02) < 0.65 && lo > -6) lo -= 0.02; while (outData.score(hi + 0.02) < 0.65 && hi < 6) hi += 0.02; rule = 'Random cuts soon leave these points alone'; }
  const out = v => v < lo || v > hi;
  document.getElementById('outCount').textContent = vals.filter(out).length;

  ctx.clearRect(0, 0, w, h);
  const pad = 20, pw = w - pad * 2, ph = h - 62, mid = 12 + ph / 2, X = v => pad + (v + 6) / 12 * pw;
  ctx.fillStyle = tint(BLUE, 0.08); ctx.fillRect(X(lo), 12, X(hi) - X(lo), ph);
  ctx.strokeStyle = BLUE; ctx.lineWidth = 1; ctx.setLineDash([4, 3]); [lo, hi].forEach(v => { ctx.beginPath(); ctx.moveTo(X(v), 12); ctx.lineTo(X(v), 12 + ph); ctx.stroke(); }); ctx.setLineDash([]);
  if (outMethod === 0) { ctx.strokeStyle = MUTED(); ctx.strokeRect(X(q1), mid - ph * 0.42, X(q3) - X(q1), ph * 0.84); }
  if (outMethod === 1) { ctx.strokeStyle = MUTED(); ctx.beginPath(); ctx.moveTo(X(mean), 12); ctx.lineTo(X(mean), 12 + ph); ctx.stroke(); }
  outData.forEach(p => {
    ctx.fillStyle = out(p.v) ? RED : GREEN; ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.arc(X(p.v), mid + p.y * ph * 0.6, out(p.v) ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
  [-6, -4, -2, 0, 2, 4, 6].forEach(v => ctx.fillText(String(v).replace('-', '−'), X(v), 12 + ph + 14));
  ctx.fillStyle = css('--text'); ctx.fillText(rule, w / 2, h - 10, w - 16);
};

/* ═══════════════════════════════════════════════════════════════
   14 — Missing Data
   ═══════════════════════════════════════════════════════════════ */
let missStrat = 0;
const MISS_STRATS = ['Mean', 'Median', 'KNN', 'Drop'];
window.cycleImpute = function() {
  missStrat = (missStrat + 1) % MISS_STRATS.length;
  document.getElementById('missStrat').textContent = MISS_STRATS[missStrat];
  if (DRAWS['missing-data']) DRAWS['missing-data']();
};
DRAWS['missing-data'] = function() {
  const s = setupCanvas('missCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const pctS = document.getElementById('missPct');
  if (!pctS) return;
  const cols = 8, rows = 10;
  // The columns go up and down together, so that a similar row can say something about a gap
  if (!missData) {
    const luck = seeded(14), lean = Array.from({ length: cols }, () => 1 + luck.u() * 1.2), mid = Array.from({ length: cols }, () => 3.5 + luck.u() * 3);
    missData = Array.from({ length: rows }, () => { const g = luck.g(); return mid.map((m, c) => ({ v: clamp(m + g * lean[c] + luck.g() * 0.5, 0, 9.9), luck: luck.u() })); });
  }

  function draw() {
    const pct = +pctS.value;
    document.getElementById('missPctV').textContent = pct + '%';
    ctx.clearRect(0, 0, w, h);
    // the same gaps for every method; a higher share only adds more
    const order = missData.flat().map(d => d.luck).sort((a, b) => a - b), cut = order[Math.round(pct / 100 * order.length)], gone = d => d.luck < cut;
    const fill = (r, c) => {
      const there = missData.filter(row => !gone(row[c])).map(row => row[c].v).sort((a, b) => a - b), n = there.length, mean = there.reduce((a, v) => a + v, 0) / n;
      if (missStrat === 0) return mean;
      if (missStrat === 1) return (there[(n - 1) >> 1] + there[n >> 1]) / 2;
      const near = missData.map((row, i) => { const both = row.map((d, k) => k).filter(k => !gone(row[k]) && !gone(missData[r][k])); return { v: row[c].v, ok: i !== r && !gone(row[c]) && both.length, far: both.reduce((a, k) => a + (row[k].v - missData[r][k].v) ** 2, 0) / both.length }; }).filter(o => o.ok).sort((a, b) => a.far - b.far).slice(0, 3);
      return near.length ? near.reduce((a, o) => a + o.v, 0) / near.length : mean;
    };
    const left = 16, cw = (w - left * 2) / cols, ch = (h - 48) / rows;
    let kept = 0;
    missData.forEach((row, r) => {
      const drop = missStrat === 3 && row.some(gone); if (!drop) kept++;
      row.forEach((d, c) => {
        const x = left + c * cw, y = 8 + r * ch, hole = gone(d), color = drop ? RED : hole ? GREEN : BLUE;
        ctx.fillStyle = tint(color, hole ? 0.32 : drop ? 0.08 : 0.13); ctx.fillRect(x, y, cw - 2, ch - 2);
        ctx.fillStyle = drop ? MUTED() : color; ctx.font = `${hole && !drop ? 'bold ' : ''}10px ${MONO()}`; ctx.textAlign = 'center';
        ctx.fillText(drop && hole ? '' : (hole ? fill(r, c) : d.v).toFixed(1), x + cw / 2 - 1, y + ch / 2 + 3);
      });
    });
    ctx.fillStyle = missStrat === 3 ? RED : GREEN; ctx.font = `11px ${MONO()}`; ctx.textAlign = 'left';
    ctx.fillText(['Filled with the mean of the column', 'Filled with the median of the column', 'Filled from the three rows most alike', `${kept} of 10 rows left: one gap costs the whole row`][missStrat], left, h - 14, w - left * 2);
  }

  pctS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   15 — Data Drift
   ═══════════════════════════════════════════════════════════════ */
DRAWS['data-drift'] = function() {
  const s = setupCanvas('driftCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const amt = document.getElementById('driftAmt');
  if (!amt) return;

  function draw() {
    const d = +amt.value / 100 * 2, sd = 1 + d * 0.2;
    document.getElementById('driftAmtV').textContent = (d / 2).toFixed(2);
    ctx.clearRect(0, 0, w, h);
    const x0 = 16, pw = w - 32, base = h - 34, ph = h - 74, lo = -4, hi = 6, X = v => x0 + (v - lo) / (hi - lo) * pw, Y = v => base - v / 0.42 * ph;
    // PSI over ten bins that each hold a tenth of the reference
    const edges = Array.from({ length: 11 }, (_, i) => i === 0 ? -Infinity : i === 10 ? Infinity : i < 5 ? -quantile(1 - i / 10) : quantile(i / 10));
    const cdf = v => v === Infinity ? 1 : v === -Infinity ? 0 : normalCdf((v - d) / sd);
    let psi = 0; const share = edges.slice(1).map((b, i) => cdf(b) - cdf(edges[i])); share.forEach(q => psi += (q - 0.1) * Math.log(q / 0.1));
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.7; edges.slice(1, 10).forEach(v => { ctx.beginPath(); ctx.moveTo(X(v), base); ctx.lineTo(X(v), base - ph); ctx.stroke(); });
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, base); ctx.lineTo(x0 + pw, base); ctx.stroke();
    [[0, 1, BLUE], [d, sd, RED]].forEach(([mu, sig, color]) => {
      ctx.beginPath(); for (let v = lo; v <= hi + 0.001; v += 0.05) ctx.lineTo(X(v), Y(gaussPdf(v, mu, sig)));
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
      ctx.lineTo(X(hi), base); ctx.lineTo(X(lo), base); ctx.fillStyle = tint(color, 0.12); ctx.fill();
    });
    document.getElementById('driftPSI').textContent = psi.toFixed(3);
    ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left'; ctx.fillStyle = BLUE; ctx.fillText('— Reference', x0, 16); ctx.fillStyle = RED; ctx.fillText('— New data', x0 + 90, 16);
    ctx.fillStyle = css('--text'); ctx.textAlign = 'right'; ctx.fillText(psi < 0.1 ? 'no drift to speak of' : psi < 0.25 ? 'moderate drift' : 'significant drift', x0 + pw, 16);
    ctx.fillStyle = MUTED(); ctx.textAlign = 'center'; ctx.fillText('Each strip holds 10% of the reference', w / 2, h - 18, w - 16);
    ctx.fillText(`New data: ${(share[0] * 100).toFixed(0)}% in the first strip, ${(share[9] * 100).toFixed(0)}% in the last`, w / 2, h - 5, w - 16);
  }

  amt.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   16 — Class Imbalance
   ═══════════════════════════════════════════════════════════════ */
let imbStrat = 0;
const IMB_STRATS = ['None', 'SMOTE', 'Undersample', 'Weights'];
window.cycleImbalance = function() {
  imbStrat = (imbStrat + 1) % IMB_STRATS.length;
  document.getElementById('imbStrat').textContent = IMB_STRATS[imbStrat];
  if (DRAWS['class-imbalance']) DRAWS['class-imbalance']();
};
DRAWS['class-imbalance'] = function() {
  const s = setupCanvas('imbCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const ratio = document.getElementById('imbRatio');
  if (!ratio) return;
  if (!imbData) {
    const luck = seeded(21), cloud = (n, x, y, sd) => Array.from({ length: n }, () => ({ x: clamp(x + luck.g() * sd, 0.02, 0.98), y: clamp(y + luck.g() * sd, 0.02, 0.98) }));
    imbData = { many: cloud(100, 0.58, 0.55, 0.17), few: cloud(100, 0.27, 0.3, 0.11), luck: Array.from({ length: 200 }, luck.u) };
  }

  function draw() {
    const r = +ratio.value, few = imbData.few.slice(0, Math.max(2, Math.round(100 / r))), many = imbData.many;
    document.getElementById('imbRatioV').textContent = `1:${r}`;
    ctx.clearRect(0, 0, w, h);
    const x0 = 16, pw = w - 32, ph = h - 54, X = p => x0 + p.x * pw, Y = p => 10 + (1 - p.y) * ph, dot = (p, size, color, alpha) => { ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(X(p), Y(p), size, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; };
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.5; ctx.strokeRect(x0, 10, pw, ph);
    const keep = imbStrat === 2 ? few.length : many.length;
    many.forEach((p, i) => dot(p, 3.5, BLUE, i < keep ? 0.6 : 0.1));
    let made = 0;
    if (imbStrat === 1) for (; few.length + made < many.length; made++) {
      // SMOTE: a point somewhere on the line from a minority point to one of its five nearest
      const p = few[made % few.length], near = few.filter(q => q !== p).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 5);
      const q = near[Math.floor(imbData.luck[made] * near.length)], t = imbData.luck[100 + made], c = { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) };
      ctx.strokeStyle = tint(RED, 0.15); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(p), Y(p)); ctx.lineTo(X(q), Y(q)); ctx.stroke();
      ctx.strokeStyle = RED; ctx.beginPath(); ctx.arc(X(c), Y(c), 2.6, 0, Math.PI * 2); ctx.stroke();
    }
    few.forEach(p => dot(p, imbStrat === 3 ? 3.5 * Math.min(3, Math.sqrt(many.length / few.length)) : 4, RED, imbStrat === 3 ? 0.5 : 0.85));
    ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left'; ctx.fillStyle = BLUE; ctx.fillText(`● Many: ${keep}`, x0, h - 28);
    ctx.fillStyle = RED; ctx.fillText(`● Few: ${few.length}${made ? ` real, ${made} made` : ''}`, x0 + 90, h - 28);
    ctx.fillStyle = MUTED();
    ctx.fillText(['The data as they are', 'New points on the lines between neighbours', 'Most of the many are thrown away', `Every rare case counts as ${+(many.length / few.length).toFixed(1)}`][imbStrat], x0, h - 10, w - 32);
  }

  ratio.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   17 — Sharpe Ratio
   ═══════════════════════════════════════════════════════════════ */
DRAWS['sharpe-ratio'] = function() {
  const s = setupCanvas('sharpeCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const retS = document.getElementById('sharpeRet');
  const volS = document.getElementById('sharpeVol');
  if (!retS || !volS) return;

  function draw() {
    const ret = +retS.value, vol = +volS.value;
    document.getElementById('sharpeRetV').textContent = ret + '%';
    document.getElementById('sharpeVolV').textContent = vol + '%';
    const rf = 5; // risk-free rate
    const sharpe = (ret - rf) / (vol || 1);
    document.getElementById('sharpeSR').textContent = sharpe.toFixed(2);
    ctx.clearRect(0, 0, w, h);

    const pad = 50, pw = w - pad * 2, ph = h - pad - 20;
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.5;
    ctx.strokeRect(pad, 10, pw, ph);

    // Axes labels
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText('Volatility %', pad + pw / 2, h - 4);
    ctx.save(); ctx.translate(12, 10 + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('Return %', 0, 0); ctx.restore();

    // Axis max adapts to the current values so the chart fills the box
    // instead of squeezing everything into the lower-left of a fixed 0-50 grid.
    const axMax = Math.max(25, ret * 1.35, vol * 1.35);
    function toX(v) { return pad + v / axMax * pw; }
    function toY(v) { return 10 + ph - v / axMax * ph; }

    // Capital market line (Sharpe line from rf), clipped to the axis box
    const lineX = sharpe > 0 ? Math.min(axMax, (axMax - rf) / sharpe) : axMax;
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2; ctx.setLineDash([6, 3]);
    ctx.beginPath(); ctx.moveTo(toX(0), toY(rf)); ctx.lineTo(toX(lineX), toY(rf + sharpe * lineX)); ctx.stroke();
    ctx.setLineDash([]);

    // Portfolio dot
    ctx.fillStyle = ACCENT();
    ctx.beginPath(); ctx.arc(toX(vol), toY(ret), 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `bold 10px ${MONO()}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('P', toX(vol), toY(ret));

    // Rf dot
    ctx.fillStyle = GREEN;
    ctx.beginPath(); ctx.arc(toX(0), toY(rf), 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = MUTED(); ctx.font = `9px ${MONO()}`; ctx.textAlign = 'left';
    ctx.fillText('Rf', toX(0) + 8, toY(rf));

    // Sharpe label
    ctx.fillStyle = ACCENT(); ctx.font = `11px ${MONO()}`; ctx.textAlign = 'left';
    ctx.fillText(`Sharpe = ${sharpe.toFixed(2)}`, pad + 8, 26);
  }

  retS.oninput = draw; volS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   18 — Maximum Drawdown
   ═══════════════════════════════════════════════════════════════ */
let ddPath;
window.regenDD = function() { ddPath = null; if (DRAWS['max-drawdown']) DRAWS['max-drawdown'](); };
DRAWS['max-drawdown'] = function() {
  const s = setupCanvas('ddCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const volS = document.getElementById('ddVol');
  if (!volS) return;

  function draw() {
    const vol = +volS.value / 100;
    document.getElementById('ddVolV').textContent = (vol * 100).toFixed(0) + '%';
    if (!ddPath) {
      ddPath = [1];
      for (let i = 1; i < 200; i++) {
        const ret = gauss() * vol / Math.sqrt(252) + 0.0003;
        ddPath.push(ddPath[i - 1] * (1 + ret));
      }
    }
    ctx.clearRect(0, 0, w, h);
    const pad = 40, pw = w - pad * 2, ph = h - pad - 10;

    const maxVal = Math.max(...ddPath), minVal = Math.min(...ddPath);
    function toX(i) { return pad + i / (ddPath.length - 1) * pw; }
    function toY(v) { return 10 + ph - (v - minVal) / (maxVal - minVal || 1) * ph; }

    // Running max
    const running = [];
    let rm = 0;
    ddPath.forEach(v => { rm = Math.max(rm, v); running.push(rm); });

    // Find max drawdown
    let maxDD = 0, ddStart = 0, ddEnd = 0;
    for (let i = 0; i < ddPath.length; i++) {
      const dd = (running[i] - ddPath[i]) / running[i];
      if (dd > maxDD) { maxDD = dd; ddEnd = i; }
    }
    // Find peak before maxDD end
    for (let i = ddEnd; i >= 0; i--) {
      if (ddPath[i] >= running[ddEnd]) { ddStart = i; break; }
    }

    document.getElementById('ddMax').textContent = (-maxDD * 100).toFixed(1) + '%';

    // Drawdown shading
    ctx.fillStyle = tint(RED, 0.15);
    ctx.beginPath(); ctx.moveTo(toX(ddStart), toY(ddPath[ddStart]));
    for (let i = ddStart; i <= ddEnd; i++) ctx.lineTo(toX(i), toY(ddPath[i]));
    ctx.lineTo(toX(ddEnd), toY(running[ddEnd]));
    ctx.lineTo(toX(ddStart), toY(running[ddStart])); ctx.fill();

    // Equity curve
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2; ctx.beginPath();
    ddPath.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
    ctx.stroke();

    // Running max line
    ctx.strokeStyle = MUTED(); ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath();
    running.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
    ctx.stroke(); ctx.setLineDash([]);
  }

  volS.oninput = () => { ddPath = null; draw(); };
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   19 — Walk-Forward Validation
   ═══════════════════════════════════════════════════════════════ */
let wfMode = 'rolling';
window.toggleWFMode = function() {
  wfMode = wfMode === 'rolling' ? 'anchored' : 'rolling';
  document.getElementById('wfMode').textContent = wfMode === 'rolling' ? 'Rolling' : 'Anchored';
  if (DRAWS['walk-forward']) DRAWS['walk-forward']();
};
DRAWS['walk-forward'] = function() {
  const s = setupCanvas('wfCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const winS = document.getElementById('wfWin');
  if (!winS) return;

  function draw() {
    const win = +winS.value;
    document.getElementById('wfWinV').textContent = win;
    ctx.clearRect(0, 0, w, h);
    const pad = 20, totalPeriods = 20, step = 2;
    const barH = 18, gapY = 4;
    const bx = pad + 10, bw = w - bx - pad;

    let fold = 0;
    for (let start = 0; start + win + step <= totalPeriods; start += step) {
      const trainStart = wfMode === 'rolling' ? start : 0;
      const trainEnd = start + win;
      const testEnd = Math.min(trainEnd + step, totalPeriods);
      const y = pad + fold * (barH + gapY);
      if (y + barH > h - 10) break;

      for (let seg = 0; seg < totalPeriods; seg++) {
        const sx = bx + (seg / totalPeriods) * bw;
        const sw = bw / totalPeriods - 1;
        if (seg >= trainStart && seg < trainEnd) {
          ctx.fillStyle = BLUE; ctx.globalAlpha = 0.3;
        } else if (seg >= trainEnd && seg < testEnd) {
          ctx.fillStyle = ACCENT(); ctx.globalAlpha = 0.8;
        } else {
          ctx.fillStyle = MUTED(); ctx.globalAlpha = 0.05;
        }
        ctx.fillRect(sx, y, sw, barH);
      }
      ctx.globalAlpha = 1;
      fold++;
    }

    // Time arrow
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText('Time →', bx + bw / 2, h - 4);
    // Legend
    ctx.fillStyle = BLUE; ctx.fillRect(bx, h - 16, 12, 10);
    ctx.fillStyle = MUTED(); ctx.textAlign = 'left'; ctx.fillText('Train', bx + 16, h - 8);
    ctx.fillStyle = ACCENT(); ctx.fillRect(bx + 60, h - 16, 12, 10);
    ctx.fillStyle = MUTED(); ctx.fillText('Test', bx + 76, h - 8);
  }

  winS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   20 — Monte Carlo Simulation
   ═══════════════════════════════════════════════════════════════ */
let mcAll;
window.regenMC = function() { mcAll = null; if (DRAWS['monte-carlo']) DRAWS['monte-carlo'](); };
DRAWS['monte-carlo'] = function() {
  const s = setupCanvas('mcCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const nS = document.getElementById('mcPaths');
  if (!nS) return;

  function draw() {
    const nPaths = +nS.value;
    document.getElementById('mcPathsV').textContent = nPaths;
    if (!mcAll) mcAll = [];
    if (mcAll.length < nPaths) {
      for (let p = mcAll.length; p < nPaths; p++) {
        const path = [1];
        for (let d = 1; d < 100; d++) {
          path.push(path[d - 1] * (1 + gauss() * 0.015 + 0.0004));
        }
        mcAll.push(path);
      }
    }
    const mcPaths = mcAll.slice(0, nPaths);
    ctx.clearRect(0, 0, w, h);
    const pad = 40, pw = w - pad * 2, ph = h - pad - 10;

    // Find bounds
    let allMin = Infinity, allMax = -Infinity;
    mcPaths.forEach(path => path.forEach(v => { allMin = Math.min(allMin, v); allMax = Math.max(allMax, v); }));

    function toX(i) { return pad + i / 99 * pw; }
    function toY(v) { return 10 + ph - (v - allMin) / (allMax - allMin || 1) * ph; }

    // Draw each path
    mcPaths.forEach(path => {
      ctx.strokeStyle = tint(ACCENT(), Math.min(0.3, 5 / nPaths));
      ctx.lineWidth = 1; ctx.beginPath();
      path.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
      ctx.stroke();
    });

    // Percentile bands
    const p5 = [], p50 = [], p95 = [];
    for (let d = 0; d < 100; d++) {
      const vals = mcPaths.map(p => p[d]).sort((a, b) => a - b);
      p5.push(vals[Math.floor(nPaths * 0.05)] || vals[0]);
      p50.push(vals[Math.floor(nPaths * 0.5)] || vals[0]);
      p95.push(vals[Math.floor(nPaths * 0.95)] || vals[vals.length - 1]);
    }

    // P5 / P95 fill
    ctx.fillStyle = tint(BLUE, 0.1); ctx.beginPath();
    p5.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
    for (let i = 99; i >= 0; i--) ctx.lineTo(toX(i), toY(p95[i]));
    ctx.fill();

    // Median
    ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.beginPath();
    p50.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
    ctx.stroke();

    document.getElementById('mc5').textContent = ((p5[99] - 1) * 100).toFixed(1) + '%';
  }

  nS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   21 — Survivorship Bias
   ═══════════════════════════════════════════════════════════════ */
DRAWS['survivorship-bias'] = function() {
  const s = setupCanvas('survCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const delS = document.getElementById('survDel');
  if (!delS) return;

  // 50 stocks over 20 periods, the same ones wherever the slider stands
  const nStocks = 50, periods = 20;
  const all = Array.from({ length: nStocks }, () => {
    const path = [1], drift = gauss() * 0.02;
    for (let t = 1; t < periods; t++) path.push(path[t - 1] * (1 + drift + gauss() * 0.08));
    return path;
  });
  const byLow = all.map((p, i) => i).sort((a, b) => Math.min(...all[a]) - Math.min(...all[b]));

  function draw() {
    const delPct = +delS.value;
    document.getElementById('survDelV').textContent = delPct + '%';
    ctx.clearRect(0, 0, w, h);
    const pad = 40, pw = w - pad * 2, ph = h - pad - 20;

    // The delisted are the ones that fell the furthest; they stop at their lowest point
    const gone = new Set(byLow.slice(0, Math.round(nStocks * delPct / 100)));
    const paths = all.map((p, i) => gone.has(i) ? p.slice(0, p.indexOf(Math.min(...p)) + 1) : p);
    const mean = ps => ps.reduce((sum, p) => sum + p[p.length - 1], 0) / ps.length;
    const biasedReturn = mean(paths.filter((p, i) => !gone.has(i))), realReturn = mean(paths);

    document.getElementById('survBias').textContent = ((biasedReturn - 1) * 100).toFixed(1) + '%';
    document.getElementById('survReal').textContent = ((realReturn - 1) * 100).toFixed(1) + '%';

    let allMax = 0;
    all.forEach(p => { allMax = Math.max(allMax, ...p); });

    function toX(t) { return pad + t / (periods - 1) * pw; }
    function toY(v) { return 10 + ph - v / (allMax || 2) * ph; }

    // Draw all paths
    paths.forEach((p, i) => {
      ctx.strokeStyle = gone.has(i) ? tint(RED, 0.6) : tint(ACCENT(), 0.3);
      ctx.lineWidth = 1; ctx.beginPath();
      p.forEach((v, t) => { t === 0 ? ctx.moveTo(toX(t), toY(v)) : ctx.lineTo(toX(t), toY(v)); });
      ctx.stroke();
      if (gone.has(i)) {
        ctx.fillStyle = RED; ctx.font = `bold 12px ${MONO()}`; ctx.textAlign = 'center';
        ctx.fillText('×', toX(p.length - 1), toY(p[p.length - 1]) + 4);
      }
    });

    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText('Time →', pad + pw / 2, h - 4);
  }

  delS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   22 — Confidence Intervals
   ═══════════════════════════════════════════════════════════════ */
DRAWS['confidence-intervals'] = function() {
  const s = setupCanvas('ciCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const nS = document.getElementById('ciN');
  const confS = document.getElementById('ciConf');
  if (!nS || !confS) return;
  const nCIs = 20, luck = Array.from({ length: nCIs }, gauss); // the same samples, so that only the width changes

  function draw() {
    const n = +nS.value, conf = +confS.value;
    document.getElementById('ciNv').textContent = n;
    document.getElementById('ciConfV').textContent = conf + '%';
    ctx.clearRect(0, 0, w, h);

    const z = quantile(0.5 + conf / 200);
    const trueMean = 50, trueSigma = 10;

    // Draw 20 CIs from different samples
    const pad = 40, barH = Math.min(10, (h - 32) / nCIs - 3);
    const toX = v => pad + (v - 34) / 32 * (w - pad * 2);
    let hits = 0;

    for (let i = 0; i < nCIs; i++) {
      // Sample mean
      const sampleMean = trueMean + luck[i] * trueSigma / Math.sqrt(n);
      const me = z * trueSigma / Math.sqrt(n);
      const lo = sampleMean - me, hi = sampleMean + me;
      const contains = lo <= trueMean && hi >= trueMean;
      if (contains) hits++;

      const y = 10 + i * (barH + 3);

      ctx.strokeStyle = contains ? BLUE : RED; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(toX(lo), y + barH / 2); ctx.lineTo(toX(hi), y + barH / 2); ctx.stroke();
      ctx.fillStyle = contains ? BLUE : RED;
      ctx.beginPath(); ctx.arc(toX(sampleMean), y + barH / 2, 3, 0, Math.PI * 2); ctx.fill();
    }

    // True mean line
    const tmX = toX(trueMean);
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(tmX, 5); ctx.lineTo(tmX, h - 20); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = ACCENT(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText('True μ', tmX, h - 6);

    const width = 2 * z * trueSigma / Math.sqrt(n);
    document.getElementById('ciWidth').textContent = width.toFixed(2);
  }

  nS.oninput = draw; confS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   23 — Bootstrap Methods
   ═══════════════════════════════════════════════════════════════ */
let bootData;
let bootSeed = 8;
window.regenBoot = function() { bootSeed++; bootData = null; if (DRAWS['bootstrap-methods']) DRAWS['bootstrap-methods'](); };
DRAWS['bootstrap-methods'] = function() {
  const s = setupCanvas('bootCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const bS = document.getElementById('bootB');
  if (!bS) return;
  // One sample of 50, and 5,000 draws of 50 from that sample; the slider shows the first of them
  if (!bootData) {
    const luck = seeded(bootSeed), sample = Array.from({ length: 50 }, () => 50 + luck.g() * 12);
    bootData = { sample, means: Array.from({ length: 5000 }, () => { let sum = 0; for (let i = 0; i < 50; i++) sum += sample[Math.floor(luck.u() * 50)]; return sum / 50; }) };
  }

  function draw() {
    const B = +bS.value, { sample } = bootData, means = bootData.means.slice(0, B), avg = a => a.reduce((x, y) => x + y, 0) / a.length, mean = avg(sample);
    document.getElementById('bootBv').textContent = B;
    const m = avg(means), se = Math.sqrt(avg(means.map(v => (v - m) ** 2)));
    document.getElementById('bootSE').textContent = se.toFixed(2);
    ctx.clearRect(0, 0, w, h);
    const x0 = 16, pw = w - 32, lo = mean - 40, X = v => x0 + (v - lo) / 80 * pw;
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left'; ctx.fillText('The sample: 50 customers', x0, 16);
    sample.forEach(v => { ctx.fillStyle = tint(ORANGE, 0.7); ctx.beginPath(); ctx.arc(X(v), 32, 3.5, 0, Math.PI * 2); ctx.fill(); });
    // the means lie close together, so they are shown on a wider scale below
    const near = 7, bins = 35, counts = new Array(bins).fill(0), y0 = 66, base = h - 38, Z = v => x0 + (v - mean + near) / (2 * near) * pw;
    means.forEach(v => { const b = Math.floor((v - mean + near) / (2 * near) * bins); if (b >= 0 && b < bins) counts[b]++; });
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1; [-1, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(X(mean + k * near), 40); ctx.lineTo(Z(mean + k * near), y0); ctx.stroke(); });
    ctx.fillStyle = MUTED(); ctx.fillText(`The mean of each of ${B} new draws`, x0 + 8, y0 + 12);
    const most = Math.max(...counts); counts.forEach((c, i) => { ctx.fillStyle = tint(BLUE, 0.6); const bh = c / most * (base - y0 - 18); ctx.fillRect(x0 + i / bins * pw, base - bh, pw / bins - 1, bh); });
    ctx.strokeStyle = BORDER(); ctx.beginPath(); ctx.moveTo(x0, base); ctx.lineTo(x0 + pw, base); ctx.stroke();
    const sorted = [...means].sort((a, b) => a - b), a = sorted[Math.floor(B * 0.025)], b = sorted[Math.min(B - 1, Math.floor(B * 0.975))];
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(Z(a), base + 5); ctx.lineTo(Z(b), base + 5); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = ACCENT(); ctx.fillText(`95% of them from ${a.toFixed(1)} to ${b.toFixed(1)}`, Z(mean), base + 20);
    const formula = Math.sqrt(sample.reduce((x, v) => x + (v - mean) ** 2, 0) / 49 / 50);
    ctx.fillStyle = MUTED(); ctx.fillText(`They spread by ${se.toFixed(2)}. The formula says ${formula.toFixed(2)}`, w / 2, h - 5, w - 16);
  }

  bS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   24 — Bayesian A/B Testing
   ═══════════════════════════════════════════════════════════════ */
DRAWS['bayesian-ab'] = function() {
  const s = setupCanvas('abCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const aS = document.getElementById('abA');
  const bSl = document.getElementById('abB');
  if (!aS || !bSl) return;

  function draw() {
    const convA = +aS.value, convB = +bSl.value;
    const totalA = 1000, totalB = 1000;
    document.getElementById('abAv').textContent = convA;
    document.getElementById('abBv').textContent = convB;

    const alphaA = convA + 1, betaA = totalA - convA + 1;
    const alphaB = convB + 1, betaB = totalB - convB + 1;

    ctx.clearRect(0, 0, w, h);
    const pad = 40, pw = w - pad * 2, ph = h - pad - 20;

    // Plot range
    const lo = Math.max(0, Math.min(convA, convB) / totalA - 0.05);
    const hi = Math.min(1, Math.max(convA, convB) / totalA + 0.05);

    function toX(v) { return pad + (v - lo) / (hi - lo) * pw; }

    // Find max pdf for scaling
    let maxPdf = 0;
    for (let x = lo; x <= hi; x += 0.001) {
      maxPdf = Math.max(maxPdf, betaPdf(x, alphaA, betaA), betaPdf(x, alphaB, betaB));
    }
    function toY(v) { return 10 + ph - (v / maxPdf) * ph * 0.9; }

    // Posterior A
    ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = lo; x <= hi; x += 0.0005) {
      const y = betaPdf(x, alphaA, betaA);
      x === lo ? ctx.moveTo(toX(x), toY(y)) : ctx.lineTo(toX(x), toY(y));
    }
    ctx.stroke();

    // Posterior B
    ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = lo; x <= hi; x += 0.0005) {
      const y = betaPdf(x, alphaB, betaB);
      x === lo ? ctx.moveTo(toX(x), toY(y)) : ctx.lineTo(toX(x), toY(y));
    }
    ctx.stroke();

    // P(B > A) via simulation
    let bWins = 0;
    const nSim = 5000;
    for (let i = 0; i < nSim; i++) {
      // Sample from Beta using gamma sampling
      const sA = sampleBeta(alphaA, betaA);
      const sB = sampleBeta(alphaB, betaB);
      if (sB > sA) bWins++;
    }
    document.getElementById('abProb').textContent = (bWins / nSim).toFixed(3);

    // Labels
    ctx.fillStyle = BLUE; ctx.font = `11px ${MONO()}`; ctx.textAlign = 'left';
    ctx.fillText('A', pad + 4, 22);
    ctx.fillStyle = GREEN; ctx.fillText('B', pad + 30, 22);
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText('Conversion rate', pad + pw / 2, h - 4);
  }

  function sampleBeta(a, b) {
    // Simple beta sampling via gamma
    const ga = sampleGamma(a), gb = sampleGamma(b);
    return ga / (ga + gb);
  }
  function sampleGamma(shape) {
    if (shape < 1) return sampleGamma(shape + 1) * Math.pow(Math.random(), 1 / shape);
    const d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d);
    while (true) {
      let x, v;
      do { x = gauss(); v = 1 + c * x; } while (v <= 0);
      v = v * v * v;
      const u = Math.random();
      if (u < 1 - 0.0331 * (x * x) * (x * x)) return d * v;
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  }

  aS.oninput = draw; bSl.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   25 — Effect Size
   ═══════════════════════════════════════════════════════════════ */
DRAWS['effect-size'] = function() {
  const s = setupCanvas('esCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const diffS = document.getElementById('esDiff');
  if (!diffS) return;

  function draw() {
    const diff = +diffS.value / 100;
    document.getElementById('esDiffV').textContent = diff.toFixed(2);
    const d = diff; // Cohen's d (sigma = 1)
    document.getElementById('esD').textContent = d.toFixed(2);

    // Overlap (approximate using OVL formula for normal distributions)
    const ovl = 2 * (1 - normalCdf(Math.abs(d) / 2));
    document.getElementById('esOverlap').textContent = (ovl * 100).toFixed(1) + '%';

    ctx.clearRect(0, 0, w, h);
    const pad = 30, pw = w - pad * 2, ph = h - pad - 10;
    const xMin = -4, xMax = 4 + diff;

    function toX(v) { return pad + (v - xMin) / (xMax - xMin) * pw; }
    let maxPdf = 0;
    for (let x = xMin; x <= xMax; x += 0.1) maxPdf = Math.max(maxPdf, gaussPdf(x, 0, 1), gaussPdf(x, diff, 1));
    function toY(v) { return 10 + ph - (v / maxPdf) * ph * 0.85; }

    // Group A
    ctx.fillStyle = tint(BLUE, 0.15); ctx.beginPath();
    ctx.moveTo(toX(xMin), toY(0));
    for (let x = xMin; x <= xMax; x += 0.05) ctx.lineTo(toX(x), toY(gaussPdf(x, 0, 1)));
    ctx.lineTo(toX(xMax), toY(0)); ctx.fill();
    ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = xMin; x <= xMax; x += 0.05) {
      x === xMin ? ctx.moveTo(toX(x), toY(gaussPdf(x, 0, 1))) : ctx.lineTo(toX(x), toY(gaussPdf(x, 0, 1)));
    }
    ctx.stroke();

    // Group B
    ctx.fillStyle = tint(GREEN, 0.15); ctx.beginPath();
    ctx.moveTo(toX(xMin), toY(0));
    for (let x = xMin; x <= xMax; x += 0.05) ctx.lineTo(toX(x), toY(gaussPdf(x, diff, 1)));
    ctx.lineTo(toX(xMax), toY(0)); ctx.fill();
    ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = xMin; x <= xMax; x += 0.05) {
      x === xMin ? ctx.moveTo(toX(x), toY(gaussPdf(x, diff, 1))) : ctx.lineTo(toX(x), toY(gaussPdf(x, diff, 1)));
    }
    ctx.stroke();

    ctx.fillStyle = BLUE; ctx.font = `11px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText('A', toX(0), 22);
    ctx.fillStyle = GREEN; ctx.fillText('B', toX(diff), 22);
  }

  diffS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   26 — Power Analysis
   ═══════════════════════════════════════════════════════════════ */
DRAWS['power-analysis'] = function() {
  const s = setupCanvas('powCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const dS = document.getElementById('powD');
  const alphaS = document.getElementById('powAlpha');
  if (!dS || !alphaS) return;

  function draw() {
    const d = +dS.value / 100;
    const alpha = +alphaS.value / 100;
    document.getElementById('powDv').textContent = d.toFixed(2);
    document.getElementById('powAlphaV').textContent = alpha.toFixed(2);
    ctx.clearRect(0, 0, w, h);
    const pad = 50, pw = w - pad * 2, ph = h - pad - 20;

    ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.5;
    ctx.strokeRect(pad, 10, pw, ph);

    function toX(n) { return pad + n / 300 * pw; }
    function toY(p) { return 10 + ph * (1 - p); }

    // Power of a two-sided t-test: the normal curve, with the z²/4 that the t costs
    const z = quantile(1 - alpha / 2);
    const nNeeded = Math.ceil(2 * ((z + quantile(0.8)) / d) ** 2 + z * z / 4);
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2.5; ctx.beginPath();
    for (let n = 5; n <= 300; n += 2) {
      const shift = d * Math.sqrt((n - z * z / 4) / 2);
      const power = normalCdf(shift - z) + normalCdf(-shift - z); // beyond either limit
      if (n === 5) ctx.moveTo(toX(n), toY(power)); else ctx.lineTo(toX(n), toY(power));
    }
    ctx.stroke();

    // 80% power line
    ctx.strokeStyle = MUTED(); ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(pad, toY(0.8)); ctx.lineTo(pad + pw, toY(0.8)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'right';
    ctx.fillText('80%', pad - 4, toY(0.8) + 4);

    if (nNeeded <= 300) {
      ctx.strokeStyle = GREEN; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(toX(nNeeded), toY(0.8)); ctx.lineTo(toX(nNeeded), 10 + ph); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = GREEN; ctx.textAlign = 'center';
      ctx.fillText(`n=${nNeeded}`, toX(nNeeded), 10 + ph + 14);
    }

    document.getElementById('powN').textContent = nNeeded + '/group';

    ctx.fillStyle = MUTED(); ctx.textAlign = 'center';
    ctx.fillText('Sample size per group', pad + pw / 2, h - 4);
  }

  dS.oninput = draw; alphaS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   27 — scikit-learn Evaluation Suite (workflow diagram)
   ═══════════════════════════════════════════════════════════════ */
DRAWS['sklearn-eval'] = function() {
  const s = setupCanvas('skCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);

  const steps = ['Data', 'Pipeline', 'CV Score', 'Report', 'Inspect', 'Tune'];
  const icons = ['📊', '🔗', '✂️', '📋', '🔍', '⚙️'];
  const n = steps.length;
  const boxW = Math.min(90, (w - 40) / n - 10), boxH = 50;
  const startX = (w - n * (boxW + 10) + 10) / 2;

  steps.forEach((step, i) => {
    const x = startX + i * (boxW + 10), y = h / 2 - boxH / 2;
    ctx.fillStyle = tint(ACCENT(), 0.1 + 0.1 * i); 
    ctx.fillRect(x, y, boxW, boxH);
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 1;
    ctx.strokeRect(x, y, boxW, boxH);
    ctx.fillStyle = '#fff'; ctx.font = `18px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(icons[i], x + boxW / 2, y + 22);
    ctx.font = `10px ${MONO()}`; ctx.fillStyle = MUTED();
    ctx.fillText(step, x + boxW / 2, y + boxH + 14);
    // Arrow
    if (i < n - 1) {
      drawArrow(ctx, x + boxW + 2, h / 2, x + boxW + 8, h / 2, ACCENT(), 1.5);
    }
  });
};

/* ═══════════════════════════════════════════════════════════════
   28 — SHAP Library (explainer comparison)
   ═══════════════════════════════════════════════════════════════ */
DRAWS['shap-library'] = function() {
  const s = setupCanvas('shapLibCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);

  const plots = ['waterfall', 'beeswarm', 'bar', 'scatter', 'force'];
  const n = plots.length;
  const boxW = Math.min(100, (w - 40) / n - 8), boxH = 60;
  const startX = (w - n * (boxW + 8) + 8) / 2;

  plots.forEach((name, i) => {
    const x = startX + i * (boxW + 8), y = h / 2 - boxH / 2;
    ctx.fillStyle = tint(BLUE, 0.1 + 0.08 * i);
    ctx.fillRect(x, y, boxW, boxH);
    ctx.strokeStyle = BLUE; ctx.lineWidth = 1;
    ctx.strokeRect(x, y, boxW, boxH);

    // Mini graph icon
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 1.5;
    const cx = x + boxW / 2, cy = y + boxH / 2 - 6;
    if (i === 0) { // waterfall bars
      for (let b = 0; b < 4; b++) { ctx.fillStyle = b % 2 === 0 ? RED : BLUE; ctx.fillRect(cx - 18 + b * 10, cy - b * 4, 8, 6 + b * 2); }
    } else if (i === 1) { // beeswarm dots
      for (let d = 0; d < 12; d++) { ctx.fillStyle = d < 6 ? BLUE : RED; ctx.beginPath(); ctx.arc(cx + (Math.random() - 0.5) * 30, cy + (Math.random() - 0.5) * 16, 2, 0, Math.PI * 2); ctx.fill(); }
    } else if (i === 2) { // bar chart
      for (let b = 0; b < 4; b++) { ctx.fillStyle = ACCENT(); ctx.globalAlpha = 0.4 + 0.15 * b; ctx.fillRect(cx - 18 + b * 10, cy + 8 - (3 - b) * 5, 8, (3 - b) * 5 + 4); }
      ctx.globalAlpha = 1;
    } else if (i === 3) { // scatter
      for (let d = 0; d < 10; d++) { ctx.fillStyle = GREEN; ctx.beginPath(); ctx.arc(cx - 15 + d * 3.5, cy + 4 - d * 1.5 + Math.random() * 6, 2, 0, Math.PI * 2); ctx.fill(); }
    } else { // force
      ctx.beginPath(); ctx.moveTo(cx - 20, cy); ctx.lineTo(cx + 20, cy); ctx.strokeStyle = ACCENT(); ctx.stroke();
      ctx.fillStyle = RED; ctx.fillRect(cx, cy - 5, 15, 4);
      ctx.fillStyle = BLUE; ctx.fillRect(cx - 15, cy + 1, 12, 4);
    }

    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText(name, x + boxW / 2, y + boxH + 14);
  });
};

/* ═══════════════════════════════════════════════════════════════
   29 — Optuna (search space exploration)
   ═══════════════════════════════════════════════════════════════ */
DRAWS['optuna'] = function() {
  const s = setupCanvas('optunaCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  // A made-up model that does best at a learning rate near 0.03 and a depth near 7
  const score = (x, y) => 0.92 - 0.55 * (x - 0.62) ** 2 - 0.22 * (y - 0.5) ** 2 - 0.3 * (x - 0.62) * (y - 0.5);
  const luck = seeded(5), trials = [], bell = (v, at, sd) => Math.exp(-0.5 * ((v - at) / sd) ** 2) / sd;
  for (let t = 0; t < 40; t++) {
    let p = [luck.u(), luck.u()];
    if (t >= 10) {
      // TPE: model where the best trials lie and where the rest lie, one setting at a time,
      // and take the candidate that looks most like the first and least like the second
      const ranked = [...trials].sort((a, b) => b.v - a.v), good = ranked.slice(0, Math.ceil(t * 0.1)), rest = ranked.slice(good.length);
      const spread = (set, k) => { // each trial gets a bell as wide as the gap to its neighbours, and one wide bell stands for the unknown
        const at = [0, ...set.map(q => q.p[k]).sort((a, b) => a - b), 1];
        return [[0.5, 1], ...at.slice(1, -1).map((v, i) => [v, clamp(Math.max(v - at[i], at[i + 2] - v), 1 / (set.length + 2), 1)])];
      };
      p = [0, 1].map(k => {
        const l = spread(good, k), g = spread(rest, k), like = (v, set) => set.reduce((a, [at, sd]) => a + bell(v, at, sd), 0) / set.length;
        const from = Array.from({ length: 24 }, () => { let v = -1; while (v < 0 || v > 1) { const [at, sd] = l[Math.floor(luck.u() * l.length)]; v = at + luck.g() * sd; } return v; });
        return from.sort((a, b) => like(b, l) / like(b, g) - like(a, l) / like(a, g))[0];
      });
    }
    trials.push({ p, v: score(...p) + luck.g() * 0.004 });
  }
  ctx.clearRect(0, 0, w, h);
  const x0 = 34, y0 = 26, pw = w - x0 - 14, ph = h - y0 - 48, X = v => x0 + v * pw, Y = v => y0 + ph - v * ph;
  for (let i = 0; i < 48; i++) for (let j = 0; j < 20; j++) { ctx.fillStyle = tint(GREEN, Math.max(0, Math.floor((score((i + 0.5) / 48, (j + 0.5) / 20) - 0.72) * 40) / 40 * 1.6)); const x = Math.round(X(i / 48)), y = Math.round(Y((j + 1) / 20)); ctx.fillRect(x, y, Math.round(X((i + 1) / 48)) - x, Math.round(Y(j / 20)) - y); }
  ctx.strokeStyle = BORDER(); ctx.lineWidth = 1; ctx.strokeRect(x0, y0, pw, ph);
  const best = trials.reduce((a, b) => b.v > a.v ? b : a);
  trials.forEach((t, i) => { ctx.beginPath(); ctx.arc(X(t.p[0]), Y(t.p[1]), 4, 0, Math.PI * 2); if (i < 10) { ctx.strokeStyle = ORANGE; ctx.lineWidth = 1.8; ctx.stroke(); } else { ctx.fillStyle = BLUE; ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1; } });
  ctx.strokeStyle = css('--text'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(X(best.p[0]), Y(best.p[1]), 8, 0, Math.PI * 2); ctx.stroke();
  ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left'; ctx.fillStyle = ORANGE; ctx.fillText('○ first 10, at random', x0, 16); ctx.fillStyle = BLUE; ctx.textAlign = 'right'; ctx.fillText('● next 30, chosen', x0 + pw, 16);
  ctx.fillStyle = MUTED(); ctx.textAlign = 'center'; ['0.0001', '0.001', '0.01', '0.1', '1'].forEach((t, i) => ctx.fillText(t, clamp(X(i / 4), x0 + 14, w - 16), y0 + ph + 13));
  ctx.fillText('Learning rate', x0 + pw / 2, y0 + ph + 26); ctx.save(); ctx.translate(14, y0 + ph / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('Depth', 0, 0); ctx.restore();
  ctx.fillStyle = css('--text'); ctx.fillText(`Best score: ${Math.max(...trials.slice(0, 10).map(t => t.v)).toFixed(3)} after 10, ${best.v.toFixed(3)} after 40`, w / 2, h - 6, w - 16);
};

/* ═══════════════════════════════════════════════════════════════
   30 — pandas-ta & yfinance (price chart with indicators)
   ═══════════════════════════════════════════════════════════════ */
DRAWS['pandas-ta'] = function() {
  const s = setupCanvas('ptaCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const pad = 40, pw = w - pad * 2, ph = h - pad - 10;

  // Simulate price data
  const nBars = 60;
  let price = 100;
  const prices = [];
  for (let i = 0; i < nBars; i++) {
    price *= 1 + gauss() * 0.02;
    prices.push(price);
  }

  // SMA 10
  const sma = [];
  for (let i = 0; i < nBars; i++) {
    if (i < 9) { sma.push(null); continue; }
    let sum = 0;
    for (let j = i - 9; j <= i; j++) sum += prices[j];
    sma.push(sum / 10);
  }

  // Bollinger bands
  const bbUp = [], bbLo = [];
  for (let i = 0; i < nBars; i++) {
    if (i < 19) { bbUp.push(null); bbLo.push(null); continue; }
    let sum = 0;
    for (let j = i - 19; j <= i; j++) sum += prices[j];
    const mean = sum / 20;
    let variance = 0;
    for (let j = i - 19; j <= i; j++) variance += (prices[j] - mean) ** 2;
    const std = Math.sqrt(variance / 20);
    bbUp.push(mean + 2 * std);
    bbLo.push(mean - 2 * std);
  }

  const allVals = [...prices, ...bbUp.filter(v => v !== null), ...bbLo.filter(v => v !== null)];
  const pMin = Math.min(...allVals) * 0.99, pMax = Math.max(...allVals) * 1.01;

  function toX(i) { return pad + (i / (nBars - 1)) * pw; }
  function toY(v) { return 10 + ph - (v - pMin) / (pMax - pMin) * ph; }

  ctx.strokeStyle = BORDER(); ctx.lineWidth = 0.5;
  ctx.strokeRect(pad, 10, pw, ph);

  // BB fill
  ctx.fillStyle = tint(BLUE, 0.08); ctx.beginPath();
  let started = false;
  for (let i = 0; i < nBars; i++) {
    if (bbUp[i] === null) continue;
    if (!started) { ctx.moveTo(toX(i), toY(bbUp[i])); started = true; }
    else ctx.lineTo(toX(i), toY(bbUp[i]));
  }
  for (let i = nBars - 1; i >= 0; i--) {
    if (bbLo[i] === null) continue;
    ctx.lineTo(toX(i), toY(bbLo[i]));
  }
  ctx.fill();

  // Price
  ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2; ctx.beginPath();
  prices.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
  ctx.stroke();

  // SMA
  ctx.strokeStyle = GREEN; ctx.lineWidth = 1.5; ctx.beginPath();
  sma.forEach((v, i) => { if (v === null) return; if (i === 10) ctx.moveTo(toX(i), toY(v)); else ctx.lineTo(toX(i), toY(v)); });
  ctx.stroke();

  // Labels
  ctx.fillStyle = ACCENT(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left';
  ctx.fillText('Price', pad + 4, 22);
  ctx.fillStyle = GREEN; ctx.fillText('SMA(10)', pad + 50, 22);
  ctx.fillStyle = BLUE; ctx.fillText('BB(20,2)', pad + 110, 22);
};

/* ═══════════════════════════════════════════════════════════════
   31 — scipy.stats & statsmodels (tests overview)
   ═══════════════════════════════════════════════════════════════ */
DRAWS['scipy-statsmodels'] = function() {
  const s = setupCanvas('ssCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);

  const categories = [
    { name: 'scipy.stats', items: ['ttest_ind', 'shapiro', 'ks_2samp', 'spearmanr'], col: BLUE },
    { name: 'statsmodels', items: ['OLS', 'ARIMA', 'adfuller', 'acf'], col: GREEN },
  ];

  const colW = Math.min(200, w / 2 - 30);
  const startX = (w - 2 * colW - 20) / 2;

  categories.forEach((cat, ci) => {
    const x = startX + ci * (colW + 20);
    // Header
    ctx.fillStyle = cat.col; ctx.globalAlpha = 0.15;
    ctx.fillRect(x, 10, colW, 30);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = cat.col; ctx.lineWidth = 1;
    ctx.strokeRect(x, 10, colW, 30);
    ctx.fillStyle = cat.col; ctx.font = `bold 12px ${MONO()}`; ctx.textAlign = 'center';
    ctx.fillText(cat.name, x + colW / 2, 30);

    // Items
    cat.items.forEach((item, i) => {
      const y = 50 + i * 36;
      ctx.fillStyle = tint(cat.col, 0.08);
      ctx.fillRect(x + 10, y, colW - 20, 28);
      ctx.strokeStyle = cat.col; ctx.lineWidth = 0.5;
      ctx.strokeRect(x + 10, y, colW - 20, 28);
      ctx.fillStyle = MUTED(); ctx.font = `11px ${MONO()}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(item, x + colW / 2, y + 14);
    });
  });
};

/* ── Learning Curve Playground ── */
window.updateLCPlayground = function() {
  const complexity = +document.getElementById('lcComplexity').value;
  const size = +document.getElementById('lcSize').value;
  const noise = +document.getElementById('lcNoise').value;
  document.getElementById('lcComplexV').textContent = complexity;
  document.getElementById('lcSizeV').textContent = size;
  document.getElementById('lcNoiseV').textContent = noise;

  // The same polynomials as in the drawing. A score of 1 is perfect; the noise sets the most that anyone can reach
  const sd = noise / 10, spread = 0.523 + sd * sd, [own, fresh] = polyErrors(complexity, size, sd).map(e => 1 - e / spread), most = 0.523 / spread;
  const say = own - fresh > 0.08 ? '🔴 <strong>Overfitting</strong>: it does ' + (own - fresh).toFixed(2) + ' better on the points it has seen. More data or a simpler curve will help.'
    : most - fresh > 0.08 ? '🟡 <strong>Underfitting</strong>: both scores are well below what is possible. More data will not help, a less simple curve will.'
    : '🟢 <strong>Good fit</strong>: close to the most that is possible with this much noise.';
  document.getElementById('lcDiagnosis').innerHTML = '→ Train: ' + own.toFixed(2) + ' | New data: ' + fresh.toFixed(2) + ' | Possible: ' + most.toFixed(2) + '<br>' + say;
};

/* ═══════════════════════════════════════════════════════════════
   27 — Hypothesis Testing & p-values
   ═══════════════════════════════════════════════════════════════ */
DRAWS['hypothesis-testing'] = function() {
  const s = setupCanvas('hypCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const zS = document.getElementById('hypZ'), aS = document.getElementById('hypAlpha');
  if (!zS || !aS) return;

  function draw() {
    const z = +zS.value / 100;
    const alpha = +aS.value / 100;
    document.getElementById('hypZV').textContent = z.toFixed(2);
    document.getElementById('hypAlphaV').textContent = alpha.toFixed(2);
    const p = 2 * (1 - normalCdf(Math.abs(z)));
    const reject = p < alpha;
    document.getElementById('hypP').textContent = p < 0.0001 ? '<0.0001' : p.toFixed(4);
    const dec = document.getElementById('hypDecision');
    dec.textContent = reject ? 'Reject H₀' : 'Fail to reject';
    dec.style.color = reject ? RED : GREEN;

    ctx.clearRect(0, 0, w, h);
    const px = 30, pw = w - 60, py = 20, ph = h - 60;
    const xToPx = x => px + (x + 4) / 8 * pw;
    const zc = quantile(1 - alpha / 2);
    const peak = gaussPdf(0, 0, 1);

    // Rejection regions (shaded tails)
    ctx.fillStyle = tint(RED, 0.18);
    [[-4, -zc], [zc, 4]].forEach(([a, b]) => {
      ctx.beginPath();
      ctx.moveTo(xToPx(a), py + ph);
      for (let x = a; x <= b + 0.001; x += 0.02) ctx.lineTo(xToPx(x), py + ph - gaussPdf(x, 0, 1) / peak * ph);
      ctx.lineTo(xToPx(b), py + ph);
      ctx.closePath(); ctx.fill();
    });

    // Null distribution curve
    ctx.strokeStyle = BLUE; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = -4; x <= 4; x += 0.02) {
      const cx = xToPx(x), cy = py + ph - gaussPdf(x, 0, 1) / peak * ph;
      x === -4 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    // Axis
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px, py + ph); ctx.lineTo(px + pw, py + ph); ctx.stroke();
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    [-3, -2, -1, 0, 1, 2, 3].forEach(t => ctx.fillText(t, xToPx(t), py + ph + 14));

    // Observed statistic
    const ox = xToPx(clamp(z, -4, 4));
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(ox, py); ctx.lineTo(ox, py + ph); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = ACCENT(); ctx.textAlign = 'center';
    textOver(ctx, 'observed z', ox, py + 26);

    // Critical value markers
    ctx.fillStyle = RED; ctx.font = `10px ${MONO()}`;
    textOver(ctx, '−z₍crit₎ ' + (-zc).toFixed(2), xToPx(-zc), py + 10);
    textOver(ctx, '+z₍crit₎ ' + zc.toFixed(2), xToPx(zc), py + 10);

    ctx.fillStyle = MUTED(); ctx.textAlign = 'left';
    ctx.fillText('H₀ distribution — red tails = rejection region (α)', px + 4, h - 4, w - px - 12);
  }
  zS.oninput = draw; aS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   28 — Choosing the Right Statistical Test
   ═══════════════════════════════════════════════════════════════ */
DRAWS['stat-tests'] = function() {
  const s = setupCanvas('testCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const gS = document.getElementById('testGroups'), pS = document.getElementById('testPaired'), nS = document.getElementById('testNormal');
  if (!gS || !pS || !nS) return;

  function draw() {
    const groups = +gS.value, paired = +pS.value === 1, normal = +nS.value === 1;
    document.getElementById('testGroupsV').textContent = groups === 2 ? '2' : '3+';
    document.getElementById('testPairedV').textContent = paired ? 'Yes' : 'No';
    document.getElementById('testNormalV').textContent = normal ? 'Yes' : 'No';

    let rec;
    if (groups >= 3 && paired) rec = normal ? 'Repeated-measures ANOVA' : 'Friedman';
    else if (groups >= 3) rec = normal ? 'One-way ANOVA' : 'Kruskal-Wallis';
    else if (paired) rec = normal ? 'Paired t-test' : 'Wilcoxon signed-rank';
    else rec = normal ? 'Welch t-test' : 'Mann-Whitney U';
    document.getElementById('testRec').textContent = rec;

    ctx.clearRect(0, 0, w, h);
    const cells = [
      { name: 'Welch t-test',        sub: '2 groups · independent · normal' },
      { name: 'Mann-Whitney U',      sub: '2 groups · independent · any shape' },
      { name: 'Paired t-test',       sub: '2 groups · paired · normal' },
      { name: 'Wilcoxon signed-rank',sub: '2 groups · paired · any shape' },
      { name: 'One-way ANOVA',       sub: '3+ groups · independent · normal' },
      { name: 'Kruskal-Wallis',      sub: '3+ groups · independent · any shape' },
      { name: 'Repeated-measures ANOVA', sub: '3+ groups · paired · normal' },
      { name: 'Friedman',            sub: '3+ groups · paired · any shape' },
    ];
    const cols = 2, rows = 4;
    const gx = 20, gy = 34, gw = w - 40, gh = h - 54;
    const cw = gw / cols, chh = gh / rows;

    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left';
    ctx.fillText('// decision map — your situation highlights the test to reach for', gx, 18, w - gx - 8);

    cells.forEach((cell, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      const x = gx + c * cw + 4, y = gy + r * chh + 4, bw = cw - 8, bh = chh - 8;
      const hot = cell.name === rec;
      ctx.fillStyle = hot ? tint(ACCENT(), 0.16) : 'rgba(128,128,128,0.05)';
      ctx.fillRect(x, y, bw, bh);
      ctx.strokeStyle = hot ? ACCENT() : BORDER(); ctx.lineWidth = hot ? 2 : 1;
      ctx.strokeRect(x, y, bw, bh);
      ctx.fillStyle = hot ? ACCENT() : MUTED();
      ctx.font = `${hot ? 'bold ' : ''}12px ${MONO()}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(cell.name, x + bw / 2, y + bh / 2 - 8, bw - 10);
      ctx.font = `9px ${MONO()}`; ctx.fillStyle = MUTED();
      ctx.fillText(cell.sub, x + bw / 2, y + bh / 2 + 10, bw - 10);
      ctx.textBaseline = 'alphabetic';
    });
  }
  gS.oninput = draw; pS.oninput = draw; nS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   29 — Central Limit Theorem & Sampling
   ═══════════════════════════════════════════════════════════════ */
DRAWS['clt-sampling'] = function() {
  const s = setupCanvas('cltCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const skS = document.getElementById('cltSkew'), nS = document.getElementById('cltN');
  if (!skS || !nS) return;

  function popSample(skew) {
    // Mix of normal and exponential controlled by skew ∈ [0,1]
    const g = 0.5 + gauss() * 0.12;
    const e = -Math.log(1 - Math.random()) * 0.22;
    return clamp((1 - skew) * g + skew * e, 0, 1);
  }

  function draw() {
    const skew = +skS.value / 100, n = +nS.value;
    document.getElementById('cltSkewV').textContent = skew.toFixed(2);
    document.getElementById('cltNV').textContent = n;

    // Simulate
    const POP = 4000, TRIALS = 3000;
    const popBins = new Array(40).fill(0);
    for (let i = 0; i < POP; i++) popBins[clamp(Math.floor(popSample(skew) * 40), 0, 39)]++;
    const meanBins = new Array(40).fill(0);
    const means = [];
    for (let t = 0; t < TRIALS; t++) {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += popSample(skew);
      const m = sum / n;
      means.push(m);
      meanBins[clamp(Math.floor(m * 40), 0, 39)]++;
    }
    const mMean = means.reduce((a, b) => a + b, 0) / means.length;
    const mSd = Math.sqrt(means.reduce((a, b) => a + (b - mMean) ** 2, 0) / means.length);
    document.getElementById('cltSE').textContent = mSd.toFixed(3);

    ctx.clearRect(0, 0, w, h);
    const px = 30, pw = w - 60;
    const panel = (bins, py, ph, color, label) => {
      const maxB = Math.max(...bins, 1);
      const bw = pw / bins.length;
      ctx.fillStyle = color;
      bins.forEach((b, i) => {
        const bh = b / maxB * (ph - 16);
        ctx.globalAlpha = 0.75;
        ctx.fillRect(px + i * bw, py + ph - bh, bw - 1, bh);
        ctx.globalAlpha = 1;
      });
      ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, py + ph); ctx.lineTo(px + pw, py + ph); ctx.stroke();
      ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left';
      ctx.fillText(label, px, py + 10);
    };
    const half = (h - 30) / 2;
    panel(popBins, 8, half, BLUE, '// population (one draw at a time)');
    panel(meanBins, half + 22, half, ACCENT(), '// distribution of sample means (n=' + n + ')');

    // Normal overlay on bottom panel
    const maxB = Math.max(...meanBins, 1);
    const py2 = half + 22, ph2 = half;
    ctx.strokeStyle = GREEN; ctx.lineWidth = 1.6;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < 200; i++) {
      const x = i / 199;
      const pdf = gaussPdf(x, mMean, Math.max(mSd, 0.004));
      const binApprox = pdf / 40 * TRIALS; // expected count per bin width
      const yy = py2 + ph2 - clamp(binApprox / maxB, 0, 1) * (ph2 - 16);
      const cx = px + x * pw;
      started ? ctx.lineTo(cx, yy) : ctx.moveTo(cx, yy); started = true;
    }
    ctx.stroke();
    ctx.fillStyle = GREEN; ctx.font = `10px ${MONO()}`; ctx.textAlign = 'right';
    ctx.fillText('normal fit', px + pw, py2 + 10);
  }
  skS.oninput = draw; nS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   30 — Correlation, Causation & Simpson's Paradox
   ═══════════════════════════════════════════════════════════════ */
let causBase;
DRAWS['correlation-causation'] = function() {
  const s = setupCanvas('causCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const cS = document.getElementById('causConf');
  if (!cS) return;

  if (!causBase) {
    causBase = [];
    for (let g = 0; g < 3; g++)
      for (let i = 0; i < 26; i++)
        causBase.push({ g, u: Math.random(), e: gauss() * 0.05 });
  }

  function pearson(pts) {
    const n = pts.length;
    const mx = pts.reduce((a, p) => a + p.x, 0) / n, my = pts.reduce((a, p) => a + p.y, 0) / n;
    let sxy = 0, sxx = 0, syy = 0;
    pts.forEach(p => { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) ** 2; syy += (p.y - my) ** 2; });
    return sxy / Math.sqrt(sxx * syy || 1);
  }
  function fitLine(pts) {
    const n = pts.length;
    const mx = pts.reduce((a, p) => a + p.x, 0) / n, my = pts.reduce((a, p) => a + p.y, 0) / n;
    let sxy = 0, sxx = 0;
    pts.forEach(p => { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) ** 2; });
    const b = sxy / (sxx || 1);
    return { b, a: my - b * mx };
  }

  function draw() {
    const conf = +cS.value / 100;
    document.getElementById('causConfV').textContent = conf.toFixed(2);

    // Within each group, x-y slope is positive; confounder shifts groups so pooled slope turns negative
    const pts = causBase.map(p => {
      const gx = p.g * 0.30 * conf;            // group offset on x
      const gy = -p.g * 0.34 * conf;           // opposite offset on y
      const x = 0.08 + gx + p.u * 0.32;
      const y = 0.22 + gy + p.u * 0.28 + p.e + conf * 0.34;
      return { x: clamp(x, 0, 1), y: clamp(y, 0.02, 0.98), g: p.g };
    });

    const rPooled = pearson(pts);
    const rWithin = [0, 1, 2].map(g => pearson(pts.filter(p => p.g === g)));
    const rW = rWithin.reduce((a, b) => a + b, 0) / 3;
    const pool = document.getElementById('causPooled');
    pool.textContent = rPooled.toFixed(2);
    pool.style.color = rPooled < 0 ? RED : GREEN;
    document.getElementById('causWithin').textContent = rW.toFixed(2);

    ctx.clearRect(0, 0, w, h);
    const px = 34, pw = w - 60, py = 16, ph = h - 50;
    const X = v => px + v * pw, Y = v => py + (1 - v) * ph;
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.strokeRect(px, py, pw, ph);

    const gcols = [BLUE, GREEN, ORANGE];
    // Group points + group fit lines
    [0, 1, 2].forEach(g => {
      const gp = pts.filter(p => p.g === g);
      ctx.fillStyle = gcols[g];
      gp.forEach(p => { ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 3, 0, Math.PI * 2); ctx.fill(); });
      const f = fitLine(gp);
      const x0 = Math.min(...gp.map(p => p.x)), x1 = Math.max(...gp.map(p => p.x));
      ctx.strokeStyle = gcols[g]; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(X(x0), Y(clamp(f.a + f.b * x0, 0, 1))); ctx.lineTo(X(x1), Y(clamp(f.a + f.b * x1, 0, 1))); ctx.stroke();
    });

    // Pooled fit line (dashed red)
    const f = fitLine(pts);
    ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(X(0.02), Y(clamp(f.a + f.b * 0.02, 0, 1))); ctx.lineTo(X(0.98), Y(clamp(f.a + f.b * 0.98, 0, 1))); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left';
    ctx.fillText('colored = subgroups (each trends up) · dashed = pooled trend', px, h - 8, w - px - 8);
  }
  cS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   31 — Exploratory Data Analysis (EDA)
   ═══════════════════════════════════════════════════════════════ */
let edaBase;
DRAWS['eda-workflow'] = function() {
  const s = setupCanvas('edaCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const skS = document.getElementById('edaSkew'), oS = document.getElementById('edaOut');
  if (!skS || !oS) return;

  if (!edaBase) edaBase = Array.from({ length: 600 }, () => ({ g: gauss(), e: -Math.log(1 - Math.random()), u: Math.random() }));

  function draw() {
    const skew = +skS.value / 100, outPct = +oS.value;
    document.getElementById('edaSkewV').textContent = skew.toFixed(2);
    document.getElementById('edaOutV').textContent = outPct + '%';

    const data = edaBase.map((p, i) => {
      let v = (1 - skew) * (0.45 + p.g * 0.1) + skew * (0.15 + p.e * 0.14);
      if (p.u < outPct / 100) v = 0.85 + (p.g * 0.05 + 0.08); // injected outliers
      return clamp(v, 0, 1);
    });
    const sorted = [...data].sort((a, b) => a - b);
    const mean = data.reduce((a, b) => a + b, 0) / data.length;
    const median = sorted[Math.floor(sorted.length / 2)];
    const q1 = sorted[Math.floor(sorted.length * 0.25)], q3 = sorted[Math.floor(sorted.length * 0.75)];
    const iqr = q3 - q1;
    document.getElementById('edaMean').textContent = mean.toFixed(3);
    document.getElementById('edaMedian').textContent = median.toFixed(3);

    ctx.clearRect(0, 0, w, h);
    const px = 30, pw = w - 60;

    // Histogram (top)
    const hy = 14, hh = h - 110;
    const bins = new Array(44).fill(0);
    data.forEach(v => bins[clamp(Math.floor(v * 44), 0, 43)]++);
    const maxB = Math.max(...bins, 1), bw = pw / bins.length;
    ctx.fillStyle = BLUE;
    bins.forEach((b, i) => {
      const bh = b / maxB * (hh - 10);
      ctx.globalAlpha = 0.7; ctx.fillRect(px + i * bw, hy + hh - bh, bw - 1, bh); ctx.globalAlpha = 1;
    });
    ctx.strokeStyle = BORDER(); ctx.beginPath(); ctx.moveTo(px, hy + hh); ctx.lineTo(px + pw, hy + hh); ctx.stroke();

    // Mean / median markers
    const mx = px + mean * pw, mdx = px + median * pw;
    ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(mx, hy); ctx.lineTo(mx, hy + hh); ctx.stroke();
    ctx.strokeStyle = GREEN;
    ctx.beginPath(); ctx.moveTo(mdx, hy); ctx.lineTo(mdx, hy + hh); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    const side = mx < mdx ? -1 : 1; // each name on its own side
    ctx.fillStyle = RED; ctx.textAlign = side < 0 ? 'right' : 'left'; textOver(ctx, 'mean', mx + side * 6, hy + 10);
    ctx.fillStyle = GREEN; ctx.textAlign = side < 0 ? 'left' : 'right'; textOver(ctx, 'median', mdx - side * 6, hy + 10);
    ctx.textAlign = 'center';

    // Box plot (bottom)
    const by = hy + hh + 26, bh2 = 34;
    const lo = Math.max(sorted[0], q1 - 1.5 * iqr), hi = Math.min(sorted[sorted.length - 1], q3 + 1.5 * iqr);
    ctx.strokeStyle = ACCENT(); ctx.lineWidth = 1.5;
    // whiskers
    ctx.beginPath();
    ctx.moveTo(px + lo * pw, by + bh2 / 2); ctx.lineTo(px + q1 * pw, by + bh2 / 2);
    ctx.moveTo(px + q3 * pw, by + bh2 / 2); ctx.lineTo(px + hi * pw, by + bh2 / 2);
    ctx.stroke();
    // box
    ctx.fillStyle = tint(ACCENT(), 0.15);
    ctx.fillRect(px + q1 * pw, by, (q3 - q1) * pw, bh2);
    ctx.strokeRect(px + q1 * pw, by, (q3 - q1) * pw, bh2);
    // median line
    ctx.strokeStyle = GREEN; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + median * pw, by); ctx.lineTo(px + median * pw, by + bh2); ctx.stroke();
    // outlier dots
    ctx.fillStyle = RED;
    sorted.filter(v => v < lo || v > hi).forEach(v => {
      ctx.beginPath(); ctx.arc(px + v * pw, by + bh2 / 2, 2.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left';
    ctx.fillText('// box plot — IQR box, whiskers, outliers beyond 1.5×IQR in red', px, by + bh2 + 14, w - px - 8);
  }
  skS.oninput = draw; oS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   32 — GroupBy, Pivot & Aggregation
   ═══════════════════════════════════════════════════════════════ */
let gbData;
DRAWS['groupby-aggregation'] = function() {
  const s = setupCanvas('gbCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const aS = document.getElementById('gbAgg');
  if (!aS) return;

  if (!gbData) {
    gbData = [];
    const sizes = [7, 5, 9];
    sizes.forEach((n, g) => { for (let i = 0; i < n; i++) gbData.push({ g, v: 0.25 + Math.random() * 0.65 + g * 0.05 }); });
  }
  const AGGS = ['count', 'sum', 'mean', 'max'];

  function draw() {
    const aggIdx = +aS.value;
    const aggName = AGGS[aggIdx];
    document.getElementById('gbAggV').textContent = aggName;

    ctx.clearRect(0, 0, w, h);
    const gcols = [BLUE, GREEN, ORANGE];
    const midX = w * 0.52;
    const py = 30, ph = h - 60;

    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left';
    ctx.fillText('// raw rows (grouped by color)', 20, 18, midX - 4);
    ctx.fillText('// one bar per group — ' + aggName, midX + 30, 18, w - midX - 38);

    // Raw rows as small bars, left panel
    const rows = gbData.length;
    const rowH = Math.min(10, ph / rows - 2);
    let yy = py;
    gbData.forEach(p => {
      ctx.fillStyle = gcols[p.g]; ctx.globalAlpha = 0.8;
      ctx.fillRect(30, yy, p.v * (midX - 80), rowH);
      ctx.globalAlpha = 1;
      yy += rowH + 2;
    });

    // Arrow
    drawArrow(ctx, midX - 24, h / 2, midX + 16, h / 2, MUTED(), 1.5);

    // Aggregated values
    const groups = [0, 1, 2].map(g => {
      const vals = gbData.filter(p => p.g === g).map(p => p.v);
      let out;
      if (aggName === 'count') out = vals.length;
      else if (aggName === 'sum') out = vals.reduce((a, b) => a + b, 0);
      else if (aggName === 'mean') out = vals.reduce((a, b) => a + b, 0) / vals.length;
      else out = Math.max(...vals);
      return out;
    });
    const maxOut = Math.max(...groups, 0.001);
    const barW = (w - midX - 80) / 3;
    groups.forEach((v, g) => {
      const bh = v / maxOut * (ph - 20);
      const x = midX + 40 + g * (barW + 12);
      ctx.fillStyle = gcols[g]; ctx.globalAlpha = 0.85;
      ctx.fillRect(x, py + ph - bh, barW, bh);
      ctx.globalAlpha = 1;
      ctx.fillStyle = gcols[g]; ctx.font = `bold 11px ${MONO()}`; ctx.textAlign = 'center';
      ctx.fillText(aggName === 'count' ? v : v.toFixed(2), x + barW / 2, py + ph - bh - 6);
      ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`;
      ctx.fillText('G' + (g + 1), x + barW / 2, py + ph + 14);
    });
    ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(midX + 30, py + ph); ctx.lineTo(w - 20, py + ph); ctx.stroke();
  }
  aS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   33 — Cohort & Retention Analysis
   ═══════════════════════════════════════════════════════════════ */
DRAWS['cohort-retention'] = function() {
  const s = setupCanvas('cohortCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const cS = document.getElementById('cohChurn'), iS = document.getElementById('cohImprove');
  if (!cS || !iS) return;

  function draw() {
    const churn = +cS.value / 100, improve = +iS.value / 100;
    document.getElementById('cohChurnV').textContent = Math.round(churn * 100) + '%';
    document.getElementById('cohImproveV').textContent = Math.round(improve * 100) + '%';

    const COHORTS = 6, MONTHS = 8;
    // Older cohorts have higher churn; newest is (1 - improve*...) better
    const grid = [];
    for (let c = 0; c < COHORTS; c++) {
      const cohChurnRate = churn * (1 - improve * c / (COHORTS - 1));
      const row = [];
      const visible = MONTHS - c; // triangle: newer cohorts observed fewer months
      for (let m = 0; m < visible; m++) row.push(Math.pow(1 - cohChurnRate, m));
      grid.push(row);
    }
    const latest = grid[COHORTS - 1];
    const m3 = Math.pow(1 - churn * (1 - improve), 3);
    document.getElementById('cohM3').textContent = Math.round(m3 * 100) + '%';

    ctx.clearRect(0, 0, w, h);
    const lx = 86, ty = 34;
    const cw = Math.min(62, (w - lx - 20) / MONTHS), chh = (h - ty - 16) / COHORTS;

    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center';
    for (let m = 0; m < MONTHS; m++) ctx.fillText('M' + m, lx + m * cw + cw / 2, ty - 8);
    ctx.textAlign = 'right';
    for (let c = 0; c < COHORTS; c++) ctx.fillText('Cohort ' + (c + 1), lx - 8, ty + c * chh + chh / 2 + 3);

    grid.forEach((row, c) => {
      row.forEach((v, m) => {
        const x = lx + m * cw, y = ty + c * chh;
        // gold → dark gradient by retention
        ctx.fillStyle = ACCENT();
        ctx.globalAlpha = 0.08 + v * 0.8;
        ctx.fillRect(x, y, cw - 2, chh - 2);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cw - 2, chh - 2);
        ctx.fillStyle = v > 0.45 ? '#1a150e' : MUTED();
        ctx.font = `10px ${MONO()}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(Math.round(v * 100) + '%', x + cw / 2 - 1, y + chh / 2);
        ctx.textBaseline = 'alphabetic';
      });
    });
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left';
    ctx.fillText('// rows = signup cohorts · columns = months since signup', 10, h - 4, w - 18);
  }
  cS.oninput = draw; iS.oninput = draw;
  draw();
};

/* ═══════════════════════════════════════════════════════════════
   34 — Funnel & Conversion Analysis
   ═══════════════════════════════════════════════════════════════ */
DRAWS['funnel-analysis'] = function() {
  const s = setupCanvas('funnelCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const mS = document.getElementById('funMid'), cS = document.getElementById('funCheckout');
  if (!mS || !cS) return;

  function draw() {
    const midRate = +mS.value / 100, coRate = +cS.value / 100;
    document.getElementById('funMidV').textContent = Math.round(midRate * 100) + '%';
    document.getElementById('funCheckoutV').textContent = Math.round(coRate * 100) + '%';

    const stages = [
      { name: 'Visit',        rate: 1 },
      { name: 'View product', rate: 0.55 },
      { name: 'Add to cart',  rate: midRate },
      { name: 'Checkout',     rate: 0.70 },
      { name: 'Purchase',     rate: coRate },
    ];
    let users = 10000;
    const counts = stages.map((st, i) => { users = i === 0 ? users : users * st.rate; return Math.round(users); });
    const overall = counts[counts.length - 1] / counts[0];
    document.getElementById('funOverall').textContent = (overall * 100).toFixed(2) + '%';

    // Biggest leak (lowest stage conversion, ignoring stage 0)
    let worst = 1, worstIdx = 1;
    stages.forEach((st, i) => { if (i > 0 && st.rate < worst) { worst = st.rate; worstIdx = i; } });

    ctx.clearRect(0, 0, w, h);
    const ty = 20, bh = h - 50, n = stages.length;
    const rowH = bh / n;
    const maxW = w - 220;

    counts.forEach((cnt, i) => {
      const frac = cnt / counts[0];
      const bw = Math.max(frac * maxW, 4);
      const x = (w - 160 - bw) / 2 + 30, y = ty + i * rowH;
      const hot = i === worstIdx;
      ctx.fillStyle = hot ? RED : ACCENT();
      ctx.globalAlpha = hot ? 0.75 : 0.55 + 0.35 * frac;
      ctx.fillRect(x, y + 4, bw, rowH - 14);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = hot ? RED : BORDER(); ctx.lineWidth = 1;
      ctx.strokeRect(x, y + 4, bw, rowH - 14);

      ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'right';
      ctx.fillText(stages[i].name, x - 8, y + rowH / 2 + 1);
      ctx.textAlign = 'left';
      ctx.fillStyle = hot ? RED : MUTED();
      const pct = i === 0 ? '100%' : Math.round(stages[i].rate * 100) + '%';
      ctx.fillText(cnt.toLocaleString() + '  (' + pct + (hot ? ' ← biggest leak' : '') + ')', x + bw + 8, y + rowH / 2 + 1);
    });
    ctx.fillStyle = MUTED(); ctx.font = `10px ${MONO()}`; ctx.textAlign = 'left';
    ctx.fillText('// bar width = share of initial visitors still in the funnel', 30, h - 8, w - 38);
  }
  mS.oninput = draw; cS.oninput = draw;
  draw();
};
