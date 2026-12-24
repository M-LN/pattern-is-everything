/* ── Statistics lab ── what each activity computes and draws.
   ENGINE holds what the page calls, DRAWS draws an activity when it opens.
   Every activity opens with a result, and every control acts as it moves.

   The luck is kept: an activity rolls its random numbers once, and a slider only
   changes what is made of them. So what moves on screen is the setting, not a new
   roll of the dice. The "New …" buttons roll again. */

const ENGINE = {};
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
const percent = (share, digits = 0) => (share * 100).toFixed(digits) + '%';
const number = (v, digits = 2) => v.toFixed(digits).replace('-', '−');
const pText = p => p < 0.0001 ? '< 0.0001' : p.toFixed(p < 0.01 ? 4 : 3);
const uniforms = n => Float64Array.from({ length: n }, Math.random);
const normals = n => Float64Array.from({ length: n }, gauss);


/* ── Probabilities ── */

/* The logarithm of the gamma function (Lanczos). */
function lnGamma(z) {
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  const t = z + 6.5;
  const sum = c.slice(1).reduce((s, v, i) => s + v / (z + i), c[0]);
  return 0.5 * Math.log(2 * Math.PI) + (z - 0.5) * Math.log(t) - t + Math.log(sum);
}
/* A continued fraction (Lentz): term(k) gives its k-th pair of numbers. */
function fraction(first, term) {
  const tiny = 1e-300;
  let f = first || tiny, c = f, d = 0;
  for (let k = 1; k < 5000; k++) {
    const [a, b] = term(k);
    d = 1 / (b + a * d || tiny);
    c = b + a / c || tiny;
    f *= c * d;
    if (Math.abs(c * d - 1) < 1e-14) break;
  }
  return f;
}
/* The upper tail of the gamma distribution. Half a chi-square is one of these. */
function gammaTail(a, x) {
  if (x <= 0) return 1;
  const front = Math.exp(a * Math.log(x) - x - lnGamma(a));
  if (x > a + 1) return front / fraction(x + 1 - a, k => [k * (a - k), x + 2 * k + 1 - a]);
  let term = 1 / a, sum = term;
  for (let k = 1; term > sum * 1e-16; k++) { term *= x / (a + k); sum += term; }
  return 1 - front * sum;
}
/* The share of a Beta(a, b) distribution below x. */
function betaBelow(x, a, b) {
  if (x <= 0 || x >= 1) return x <= 0 ? 0 : 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - betaBelow(1 - x, b, a);
  const front = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x)) / a;
  return front / fraction(1, k => {
    const m = k >> 1;
    return [k % 2 ? -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1)) : m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)), 1];
  });
}
const chiTail = (x, df) => gammaTail(df / 2, x / 2);
const fTail = (f, df1, df2) => betaBelow(df2 / (df2 + df1 * f), df2 / 2, df1 / 2);
const normalBelow = z => z < 0 ? gammaTail(0.5, z * z / 2) / 2 : 1 - gammaTail(0.5, z * z / 2) / 2;
const twoSided = z => gammaTail(0.5, z * z / 2); // as far from 0 as z, on either side

const normalShape = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
const betaShape = (x, a, b) => Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) + lnGamma(a + b) - lnGamma(a) - lnGamma(b));
const chiShape = (x, df) => Math.exp((df / 2 - 1) * Math.log(x) - x / 2 - df / 2 * Math.LN2 - lnGamma(df / 2));
const fShape = (x, df1, df2) => Math.exp(0.5 * (df1 * Math.log(df1 * x) + df2 * Math.log(df2) - (df1 + df2) * Math.log(df1 * x + df2)) -
  Math.log(x) + lnGamma((df1 + df2) / 2) - lnGamma(df1 / 2) - lnGamma(df2 / 2));

/* The value a rising function reaches at p, by halving. */
function solve(f, p, lo, hi) {
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (f(mid) < p) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
/* The z with a share p of the normal curve below it (Acklam, one step polished). */
function normalAt(p) {
  if (p > 0.5) return -normalAt(1 - p);
  let z;
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    z = (((((-7.784894002430293e-3 * q - 0.3223964580411365) * q - 2.400758277161838) * q - 2.549732539343734) * q + 4.374664141464968) * q + 2.938163982698783) /
      ((((7.784695709041462e-3 * q + 0.3224671290700398) * q + 2.445134137142996) * q + 3.754408661907416) * q + 1);
  } else {
    const q = p - 0.5, r = q * q;
    z = (((((-39.69683028665376 * r + 220.9460984245205) * r - 275.9285104469687) * r + 138.3577518672690) * r - 30.66479806614716) * r + 2.506628277459239) * q /
      (((((-54.47609879822406 * r + 161.5858368580409) * r - 155.6989798598866) * r + 66.80131188771972) * r - 13.28068155288572) * r + 1);
  }
  return z - (normalBelow(z) - p) / normalShape(z, 0, 1);
}


/* ── Charts ── */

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
function pointer(ctx, x, y, color) { // a small triangle standing on (x, y)
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y - 11); ctx.lineTo(x + 6, y - 11); ctx.closePath(); ctx.fill();
}
/* Bars as high as each bin's share of the values, divided by the bin's width,
   so that they can be compared with a density curve. */
function shares(values, lo, step, bins) {
  const out = new Array(bins).fill(0);
  values.forEach(v => { const i = Math.floor((v - lo) / step + 1e-9); if (i >= 0 && i < bins) out[i] += 1 / values.length / step; });
  return out;
}
function drawBars(p, heights, lo, step, color) {
  p.ctx.fillStyle = color;
  heights.forEach((v, i) => {
    const left = p.X(lo + i * step), right = p.X(lo + (i + 1) * step), gap = right - left > 5 ? 1 : 0;
    if (v) p.ctx.fillRect(left, p.Y(v), right - left - gap, p.bottom - p.Y(v));
  });
}
/* What a test statistic would be by chance alone, what it was, and the share of
   chance results at least as large: the p-value. */
function drawTail(ctx, box, { shape, tail, value, name, title }) {
  const limit = solve(x => 1 - tail(x), 0.95, 0, 1000), hi = limit * 2;
  const top = Math.max(...Array.from({ length: 200 }, (_, i) => shape((i + 1) / 200 * hi)).filter((v, i) => i > 5));
  const p = panel(ctx, box, [0, hi], [0, top * 1.12], { title, xName: name });
  const f = x => Math.min(shape(Math.max(x, hi / 1000)), top * 1.12);
  area(p, f, tint(PURPLE, 0.35), value);
  curve(p, f, MUTED());
  upright(p, limit, RED);
  write(ctx, '5% beyond', p.X(limit) + 5, p.top + 10, RED);
  const x = Math.min(p.X(value), p.left + p.width);
  strokeLine(ctx, [[x, p.bottom], [x, p.top + 24]], PURPLE, 2.5);
  // Away from the red line, where there is room
  const before = value < limit ? x - p.left > 80 : p.left + p.width - x < 80;
  write(ctx, `${name} = ${number(value)}${value > hi ? ' →' : ''}`, x + (before ? -7 : 7), p.top + 34, PURPLE, before ? 'right' : 'left', 600);
}


/* ═══ Distribution explorer ═══ */

const DE = { u: [], seen: new Set() };
/* first and second: name, lowest, highest, step and start of each parameter.
   at(u) turns an even random number into a draw; facts: mean, spread, skewness. */
const DISTS = {
  normal: {
    first: ['Mean (μ)', -5, 5, 0.1, 0], second: ['Standard deviation (σ)', 0.2, 3, 0.1, 1], range: [-10, 10],
    shape: normalShape, below: (x, m, s) => normalBelow((x - m) / s), at: (u, m, s) => m + s * normalAt(u), facts: (m, s) => [m, s, 0],
  },
  uniform: {
    first: ['Lowest value (a)', -5, 5, 0.5, 0], second: ['Width (b − a)', 1, 10, 0.5, 5], range: [-6, 16],
    shape: (x, a, w) => x >= a && x <= a + w ? 1 / w : 0, below: (x, a, w) => clamp((x - a) / w, 0, 1), at: (u, a, w) => a + u * w, facts: (a, w) => [a + w / 2, w / Math.sqrt(12), 0],
  },
  exponential: {
    first: ['Rate (λ)', 0.2, 3, 0.1, 1], range: [0, 12],
    shape: (x, rate) => rate * Math.exp(-rate * x), below: (x, rate) => 1 - Math.exp(-rate * x), at: (u, rate) => -Math.log(1 - u) / rate, facts: rate => [1 / rate, 1 / rate, 2],
  },
  poisson: {
    first: ['Average count (λ)', 0.5, 20, 0.5, 3], range: [-0.5, 35.5], whole: true,
    shape: (k, rate) => Math.exp(k * Math.log(rate) - rate - lnGamma(k + 1)), below: (k, rate) => k < 0 ? 0 : gammaTail(Math.floor(k) + 1, rate),
    at: (u, rate) => { let k = 0, p = Math.exp(-rate), sum = p; while (sum < u && k < 100) { p *= rate / ++k; sum += p; } return k; },
    facts: rate => [rate, Math.sqrt(rate), 1 / Math.sqrt(rate)],
  },
};

function deSetUp() { // the sliders of the chosen distribution
  const dist = DISTS[control('deDist')];
  [dist.first, dist.second].forEach((spec, i) => {
    document.getElementById(`deRow${i + 1}`).hidden = !spec;
    if (!spec) return;
    const el = document.getElementById(`deParam${i + 1}`), [name, min, max, step, start] = spec;
    Object.assign(el, { min, max, step });
    el.setAttribute('aria-label', name);
    setText(`deName${i + 1}`, name);
    setControl(el.id, start);
  });
}
function drawDE() {
  const s = setupCanvas('deCanvas');
  if (!s) return;
  const { ctx, w, h } = s;
  const kind = control('deDist'), dist = DISTS[kind], [lo, hi] = dist.range, summed = control('deShow') === 'below';
  const set = [control('deParam1'), control('deParam2')];
  const drawn = Array.from(DE.u.subarray(0, control('deSamples')), u => dist.at(u, ...set));
  const [m, sd, skew] = dist.facts(...set);
  const box = { left: 44, top: 44, width: w - 56, tall: h - 44 - 30 };
  drawLegend(ctx, box.left, 18, [[`${drawn.length.toLocaleString('en-US')} draws`, BLUE], ['Exact', ORANGE]]);

  let p;
  if (summed) {
    p = panel(ctx, box, [lo, hi], [0, 1.04], { yTicks: v => percent(v) });
    const sorted = drawn.sort((a, b) => a - b).filter(v => v >= lo && v <= hi), steps = [[p.X(lo), p.Y(0)]];
    sorted.forEach((v, i) => steps.push([p.X(v), p.Y(i / drawn.length)], [p.X(v), p.Y((i + 1) / drawn.length)]));
    steps.push([p.X(hi), p.Y(sorted.length / drawn.length)]);
    strokeLine(ctx, steps, tint(BLUE, 0.55), 5);
  } else {
    const step = dist.whole ? 1 : (hi - lo) / 80, bars = shares(drawn, lo, step, Math.round((hi - lo) / step));
    const top = Math.max(...bars, ...bars.map((_, i) => dist.shape(lo + (i + 0.5) * step, ...set)));
    p = panel(ctx, box, [lo, hi], [0, top * 1.08], { yTicks: true });
    drawBars(p, bars, lo, step, tint(BLUE, 0.45));
  }
  const exact = x => (summed ? dist.below : dist.shape)(x, ...set);
  if (dist.whole) {
    for (let k = 0; k <= hi; k++) {
      if (summed) strokeLine(ctx, [[p.X(k), p.Y(exact(k))], [p.X(Math.min(k + 1, hi)), p.Y(exact(k))]], ORANGE);
      else dot(ctx, p.X(k), p.Y(exact(k)), ORANGE, 3.5);
    }
  } else curve(p, exact, ORANGE);
  upright(p, m, RED);
  write(ctx, 'mean', p.X(m), p.top - 5, RED, 'center');

  const dm = mean(drawn), ds = Math.sqrt(mean(drawn.map(v => (v - dm) ** 2)));
  setText('deMean', number(dm)); setText('deMeanX', number(m));
  setText('deSD', number(ds)); setText('deSDX', number(sd));
  setText('deVar', number(ds * ds)); setText('deVarX', number(sd * sd));
  setText('deSkew', number(mean(drawn.map(v => ((v - dm) / ds) ** 3)))); setText('deSkewX', number(skew));

  DE.seen.add(kind);
  checkHints('distribution-explorer', { [kind]: true, summed, fewDraws: drawn.length <= 200 });
  checkChallenges('distribution-explorer', { seen: DE.seen.size, waits: kind === 'exponential', sd: +sd.toFixed(2) });
}
ENGINE.newDE = function() { DE.u = uniforms(5000); drawDE(); };


/* ═══ Hypothesis testing ═══
   A hundred samples of n people, each person's value normal with spread 1. The
   average of such a sample is exactly normal with spread 1/√n, so one normal
   number per sample is enough. */

const HT = { z: [] };

function drawHT() {
  const s = setupCanvas('htCanvas');
  if (!s) return;
  const { ctx, w, h } = s;
  const effect = control('htEffect'), n = control('htN'), alpha = control('htAlpha');
  const se = 1 / Math.sqrt(n), limit = normalAt(1 - alpha / 2) * se;
  const averages = Array.from(HT.z, z => effect + z * se), sure = averages.map(a => Math.abs(a) > limit), found = sure.filter(Boolean).length;
  const power = 1 - normalBelow((limit - effect) / se) + normalBelow((-limit - effect) / se);
  const range = [-1.6, 3.4], hit = effect ? GREEN : RED;

  const box = { left: 12, top: 46, width: w - 24, tall: (h - 46) * 0.42 };
  drawLegend(ctx, 12, 18, [['No effect', BLUE], ['The effect you set', PURPLE]]);
  const peak = normalShape(0, 0, se), p = panel(ctx, box, range, [0, peak * 1.08], { xTicks: false });
  const none = x => normalShape(x, 0, se), real = x => normalShape(x, effect, se);
  [[range[0], -limit], [limit, range[1]]].forEach(([from, to]) => {
    area(p, real, tint(hit, 0.3), from, to);
    if (effect) area(p, none, tint(RED, 0.5), from, to);
  });
  curve(p, none, BLUE);
  curve(p, real, PURPLE, { dash: effect ? [] : [6, 5] });

  const below = panel(ctx, { ...box, top: box.top + box.tall + 34, tall: h - box.top - box.tall - 34 - 42 }, range, [0, 1],
    { title: `100 samples: ${found} find an effect`, xName: 'Average of the sample' });
  [-limit, limit].forEach(x => { upright(p, x, RED); upright(below, x, RED); });
  // One dot per sample, piled up where they are close together
  const wide = 7, piles = {}, places = averages.map(a => { const slot = Math.floor(below.X(a) / wide); return [slot, piles[slot] = (piles[slot] || 0) + 1]; });
  const step = Math.min(wide, (below.tall - 8) / Math.max(...Object.values(piles)));
  places.forEach(([slot, at], i) => {
    const x = (slot + 0.5) * wide, y = below.bottom - 5 - (at - 1) * step;
    if (x < 4 || x > w - 4) return;
    dot(ctx, x, y, sure[i] ? hit : MUTED(), sure[i] ? 3.2 : 2.5, !sure[i]);
    if (!i) { ctx.strokeStyle = TEXT(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.stroke(); }
  });

  setText('htPowerL', effect ? 'Chance of finding it (power)' : 'Chance of a false alarm');
  setText('htPower', percent(power));
  setText('htFound', `${found} of 100`);
  setText('htPVal', pText(twoSided(averages[0] / se)));
  setText('htLimit', '±' + number(limit));

  checkHints('hypothesis-testing', { noEffect: !effect, ringed: sure[0], missed: !sure[0], small: n < 15, strong: power > 0.9 });
  checkChallenges('hypothesis-testing', { power, n, effect });
}
ENGINE.newHT = function() { HT.z = normals(100); drawHT(); };


/* ═══ Correlation playground ═══ */

const CP = { points: [], kind: 'up', added: 0 };
const CP_KINDS = {
  up: { n: 30, at: t => [16 * t - 8 + gauss() * 1.5, 16 * t - 8 + gauss() * 1.5] },
  down: { n: 30, at: t => [16 * t - 8 + gauss() * 1.5, 8 - 16 * t + gauss() * 1.5] },
  cloud: { n: 15, at: () => [gauss() * 3, gauss() * 3] },
  circle: { n: 30, at: (t, i) => [Math.cos(i / 30 * 2 * Math.PI) * 6 + gauss() * 0.5, Math.sin(i / 30 * 2 * Math.PI) * 6 + gauss() * 0.5] },
  bend: { n: 30, at: t => [16 * t - 8, 0.2 * (16 * t - 8) ** 2 - 6 + gauss()] },
  far: { n: 13, at: (t, i) => i ? [-5 + gauss() * 1.3, -5 + gauss() * 1.3] : [8, 8] },
};

function line(points) { // Pearson's r and the least-squares line
  const mx = mean(points.map(p => p.x)), my = mean(points.map(p => p.y));
  let xx = 0, yy = 0, xy = 0;
  points.forEach(p => { xx += (p.x - mx) ** 2; yy += (p.y - my) ** 2; xy += (p.x - mx) * (p.y - my); });
  return { r: xx && yy ? xy / Math.sqrt(xx * yy) : NaN, slope: xx ? xy / xx : NaN, base: my - (xx ? xy / xx : NaN) * mx };
}
function drawCP() {
  const s = setupCanvas('cpCanvas');
  if (!s) return;
  const { ctx, w, h } = s;
  const p = CP.plot = panel(ctx, { left: 36, top: 14, width: w - 48, tall: h - 44 }, [-10, 10], [-10, 10], { yTicks: true });
  const { points } = CP, n = points.length, all = line(points);
  if (Number.isFinite(all.slope)) {
    ctx.save();
    ctx.beginPath(); ctx.rect(p.left, p.top, p.width, p.tall); ctx.clip();
    curve(p, x => all.base + all.slope * x, RED, { width: 2.5 });
    ctx.restore();
  }
  // The point that r depends on most: take each one out in turn
  let without = null, key = null;
  if (n >= 4) points.forEach(pt => {
    const { r } = line(points.filter(q => q !== pt));
    if (Number.isFinite(r) && (without === null || Math.abs(r - all.r) > Math.abs(without - all.r))) { without = r; key = pt; }
  });
  points.forEach(pt => {
    dot(ctx, p.X(pt.x), p.Y(pt.y), BLUE, 5);
    if (pt === key) { ctx.strokeStyle = ORANGE; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.X(pt.x), p.Y(pt.y), 9, 0, Math.PI * 2); ctx.stroke(); }
  });
  if (n < 2) write(ctx, 'Click to place at least two points', p.left + p.width / 2, p.top + p.tall / 2 - 12, MUTED(), 'center');

  const known = Number.isFinite(all.r);
  setText('cpR', known ? number(all.r) : '—');
  setText('cpR2', known ? percent(all.r ** 2) : '—');
  setText('cpCount', n);
  setText('cpWithout', without === null ? '—' : number(without));

  const size = Math.abs(all.r);
  checkHints('correlation-playground', {
    leansOnOne: without !== null && Math.abs(without - all.r) > 0.25, patternNoLine: ['circle', 'bend'].includes(CP.kind) && size < 0.2,
    strong: size > 0.8 && n >= 5, negative: all.r < -0.3 && n >= 5, few: n >= 2 && n < 6,
  });
  checkChallenges('correlation-playground', { n, size, own: CP.kind === 'own', pulled: CP.kind === 'cloud' && CP.added === 1 && Math.abs(CP.before) < 0.2 && size >= 0.3 });
}
ENGINE.newCP = function() {
  CP.kind = control('cpPreset');
  const { n, at } = CP_KINDS[CP.kind];
  CP.points = Array.from({ length: n }, (_, i) => at(i / (n - 1), i)).map(([x, y]) => ({ x: clamp(x, -9.8, 9.8), y: clamp(y, -9.8, 9.8) }));
  CP.added = 0;
  CP.before = line(CP.points).r;
  drawCP();
};
ENGINE.clearCP = function() { CP.points = []; CP.kind = 'own'; drawCP(); };
function cpTap(px, py) {
  const { X, Y, left, top, width, tall } = CP.plot;
  const hit = CP.points.findIndex(pt => Math.hypot(X(pt.x) - px, Y(pt.y) - py) < 10);
  if (hit >= 0) CP.points.splice(hit, 1);
  else if (px >= left && px <= left + width && py >= top && py <= top + tall) {
    CP.points.push({ x: (px - left) / width * 20 - 10, y: 10 - (py - top) / tall * 20 });
    CP.added++;
  } else return;
  drawCP();
}


/* ═══ Central limit theorem ═══
   Two thousand samples of up to a hundred values. Their running sums are kept,
   so the slider for the sample size only has to look up an average. */

const CLT = { samples: 2000, most: 100, u: null, sums: null, shown: 0, own: null };
const HUMP = 0.7;
const POPS = {
  uniform: { mean: 5, sd: 10 / Math.sqrt(12), at: u => 10 * u, below: x => x / 10 },
  skewed: { mean: 2, sd: 2, at: u => -2 * Math.log(1 - u), below: x => 1 - Math.exp(-x / 2) },
  humps: {
    mean: 5, sd: Math.sqrt(9 + HUMP * HUMP), at: u => u < 0.5 ? 2 + HUMP * normalAt(2 * u || 1e-12) : 8 + HUMP * normalAt(2 * u - 1 || 1e-12),
    below: x => (normalBelow((x - 2) / HUMP) + normalBelow((x - 8) / HUMP)) / 2,
  },
};
function ownPop(weights) { // twenty columns, each half a unit wide
  const total = weights.reduce((a, b) => a + b, 0), share = weights.map(v => v / total), ends = [];
  share.reduce((sum, v, i) => ends[i] = sum + v, 0);
  const m = share.reduce((sum, v, i) => sum + v * (i / 2 + 0.25), 0);
  const before = i => i ? ends[i - 1] : 0;
  return {
    mean: m, sd: Math.sqrt(share.reduce((sum, v, i) => sum + v * ((i / 2 + 0.25 - m) ** 2 + 0.25 / 12), 0)),
    at: u => { let i = 0; while (i < 19 && ends[i] < u) i++; return i / 2 + (u - before(i)) / share[i] / 2; },
    below: x => { const i = Math.min(19, Math.floor(x * 2)); return before(i) + share[i] * (x * 2 - i); },
  };
}
function cltSum() {
  const kind = control('cltPop');
  if (kind === 'own' && !CLT.own) CLT.own = Array.from({ length: 20 }, (_, i) => i < 5 ? 8 : i > 15 ? 3 : 1);
  const { samples, most, u } = CLT, pop = CLT.pop = kind === 'own' ? ownPop(CLT.own) : POPS[kind];
  CLT.sums = new Float64Array(samples * most);
  for (let k = 0; k < samples; k++) {
    let sum = 0;
    for (let i = k * most; i < (k + 1) * most; i++) CLT.sums[i] = sum += pop.at(u[i]);
  }
}
function drawCLT() {
  const s = setupCanvas('cltCanvas');
  if (!s) return;
  const { ctx, w, h, c } = s;
  const { samples, most, sums, u, pop, shown } = CLT, n = control('cltN'), kind = control('cltPop');
  const averages = Array.from({ length: samples }, (_, k) => sums[k * most + n - 1] / n), se = pop.sd / Math.sqrt(n);
  c.style.touchAction = kind === 'own' ? 'pan-y' : '';
  c.classList.toggle('is-clickable', kind === 'own');

  const box = { left: 12, top: 30, width: w - 24, tall: (h - 30) * 0.36 };
  const mass = Array.from({ length: 40 }, (_, i) => (pop.below((i + 1) / 4) - pop.below(i / 4)) * 4);
  const top = CLT.top = panel(ctx, box, [0, 10], [0, Math.max(...mass) * 1.15], { title: kind === 'own' ? 'The population: draw it here' : 'The population' });
  drawBars(top, mass, 0, 0.25, tint(BLUE, 0.45));
  const sample = Array.from({ length: n }, (_, i) => pop.at(u[shown * most + i]));
  sample.forEach(v => { if (v <= 10) dot(ctx, top.X(v), top.bottom - 6, BLUE, 3.5); });

  const below = panel(ctx, { ...box, top: top.bottom + 70, tall: h - top.bottom - 70 - 28 }, [0, 10], [0, 1], { title: `The averages of ${samples.toLocaleString('en-US')} samples` });
  const step = se < 0.4 ? 0.05 : 0.1, bars = shares(averages, 0, step, Math.round(10 / step)), peak = Math.max(...bars, normalShape(0, 0, se)) * 1.12;
  const scaled = { ...below, Y: v => below.bottom - v / peak * below.tall };
  drawBars(scaled, bars, 0, step, tint(PURPLE, 0.5));
  curve(scaled, x => normalShape(x, pop.mean, se), ORANGE);
  const x = below.X(clamp(averages[shown], 0, 10));
  strokeLine(ctx, [[x, top.bottom - 6], [x, below.bottom - 11]], tint(RED, 0.6), 1.5, [3, 3]);
  pointer(ctx, x, below.bottom, RED);
  const edge = x > w / 2;
  write(ctx, `this sample's average: ${number(averages[shown])}`, x + (edge ? -10 : 10), top.bottom + 36, RED, edge ? 'right' : 'left');

  const m = mean(averages), spread = Math.sqrt(mean(averages.map(a => (a - m) ** 2)));
  const inside = averages.filter(a => Math.abs(a - pop.mean) < se).length / samples;
  setText('cltMean', `${number(m)} (${number(pop.mean)})`);
  setText('cltSpread', number(spread));
  setText('cltSE', number(se));
  setText('cltInside', percent(inside));

  checkHints('central-limit-theorem', { one: n === 1, few: n >= 2 && n < 8 && kind === 'skewed', many: n >= 30, own: kind === 'own' });
  checkChallenges('central-limit-theorem', { bell: CLT.drawn && kind === 'own' && Math.abs(inside - 0.683) < 0.03, n, humps: kind === 'humps', se: spread });
}
function cltPaint(e) {
  if (control('cltPop') !== 'own' || (e.type === 'pointermove' && !e.buttons)) return;
  const box = e.currentTarget.getBoundingClientRect(), { left, width, top, bottom, tall } = CLT.top;
  const col = Math.floor((e.clientX - box.left - left) / width * 20), y = e.clientY - box.top;
  if (col < 0 || col > 19 || y < top - 10 || y > bottom + 4) return;
  CLT.own[col] = clamp((bottom - y) / tall, 0.02, 1) * 10;
  CLT.drawn = true;
  cltSum();
  drawCLT();
}
ENGINE.nextCLT = function() { CLT.shown = (CLT.shown + 1) % CLT.samples; drawCLT(); };


/* ═══ Bayesian updater ═══ */

const BAY = { u: [], flips: 20 };

function drawBayes() {
  const s = setupCanvas('bayCanvas');
  if (!s) return;
  const { ctx, w, h } = s;
  const a0 = control('bayAlpha'), b0 = control('bayBeta'), real = control('bayProb'), { flips } = BAY;
  const heads = [0];
  for (let i = 0; i < flips; i++) heads.push(heads[i] + (BAY.u[i] < real));
  const after = n => [a0 + heads[n], b0 + n - heads[n]], [a, b] = after(flips);
  const range = ([x, y]) => [0.025, 0.975].map(p => solve(v => betaBelow(v, x, y), p, 0, 1));

  drawLegend(ctx, 12, 18, [['Before', BLUE], ['After the flips', PURPLE], ['The coin', GREEN]]);
  const box = { left: 40, top: 32, width: w - 56, tall: (h - 32) * 0.48 };
  const prior = x => betaShape(x, a0, b0), now = x => betaShape(x, a, b);
  const peak = Math.max(...Array.from({ length: 99 }, (_, i) => Math.max(prior((i + 1) / 100), now((i + 1) / 100)))) * 1.1;
  const p = panel(ctx, box, [0, 1], [0, peak], { xName: 'Chance of heads' });
  const inside = f => x => Math.min(f(clamp(x, 0.002, 0.998)), peak);
  area(p, inside(now), tint(PURPLE, 0.2));
  curve(p, inside(prior), BLUE, { dash: [6, 4] });
  curve(p, inside(now), PURPLE, { width: 2.5 });
  upright(p, real, GREEN);

  const q = panel(ctx, { ...box, top: p.bottom + 62, tall: h - p.bottom - 62 - 42 }, [0, Math.max(flips, 10)], [0, 1],
    { title: 'How the belief narrowed', xName: 'Flips', yTicks: true });
  const at = [...new Set(Array.from({ length: 61 }, (_, i) => Math.round(i / 60 * flips)))], limits = at.map(n => range(after(n)));
  if (flips) {
    ctx.fillStyle = tint(PURPLE, 0.2);
    ctx.beginPath();
    at.forEach((n, i) => ctx.lineTo(q.X(n), q.Y(limits[i][1])));
    [...at].reverse().forEach((n, i) => ctx.lineTo(q.X(n), q.Y(limits[at.length - 1 - i][0])));
    ctx.fill();
    strokeLine(ctx, at.map(n => { const [x, y] = after(n); return [q.X(n), q.Y(x / (x + y))]; }), PURPLE);
  }
  strokeLine(ctx, [[q.left, q.Y(real)], [q.left + q.width, q.Y(real)]], GREEN, 1.5, [4, 4]);

  const guess = a / (a + b), [low, high] = range([a, b]), off = Math.abs(guess - real);
  setText('bayFlips', flips);
  setText('bayHeads', heads[flips]);
  setText('bayMean', number(guess));
  setText('bayRange', `${number(low)}–${number(high)}`);
  checkHints('bayesian-updater', { strong: a0 >= 5 || b0 >= 5, close: flips >= 100 && off < 0.05, flat: a0 === 1 && b0 === 1, few: flips > 0 && flips < 10 });
  checkChallenges('bayesian-updater', { flips, off, stubborn: a0 >= 10 && b0 <= 1 && real <= 0.3 });
}
ENGINE.flipBayes = function(n) { BAY.flips = Math.min(1000, BAY.flips + n); drawBayes(); };
ENGINE.newBayes = function() { BAY.u = uniforms(1000); BAY.flips = 0; drawBayes(); };


/* ═══ Regression diagnostics ═══ */

const RD = { z: [], u: [] };
const RD_KINDS = {
  line: { note: 'Nothing is wrong here, and this is what that looks like: no shape in the misses, points along the Q-Q line, no link between a miss and the one before.' },
  bend: { base: x => 0.1 * x * x, note: 'The second chart bends: at both ends the points lie above the line, and in the middle below it. The line lacks a curved term, however high R² is.' },
  fan: { miss: (z, x) => z * (0.2 + 0.2 * x), note: 'The misses in the second chart fan out: predictions far to the right are much less certain than one error size for all of them would suggest.' },
  wild: { miss: (z, x, u) => 0.7 * z / Math.sqrt(-Math.log(u)), note: 'The Q-Q plot leaves its line at the ends: a few misses are far larger than a bell curve allows, and each of them drags the fitted line towards it.' },
  linked: { linked: 0.85, note: 'The last chart slopes: a miss tends to be followed by a similar one. The data hold less news than their number suggests, so the line looks more certain than it is.' },
};

function drawRD() {
  const s = setupCanvas('rdCanvas');
  if (!s) return;
  const { ctx, w, h } = s;
  const n = control('rdN'), noise = control('rdNoise'), kind = control('rdRel'), { base = x => 1 + 0.8 * x, miss = z => z, linked = 0, note } = RD_KINDS[kind];
  let last = RD.z[0];
  const points = Array.from({ length: n }, (_, i) => {
    const x = 10 * i / (n - 1);
    if (i) last = linked * last + Math.sqrt(1 - linked * linked) * RD.z[i];
    return { x, y: base(x) + noise * miss(linked ? last : RD.z[i], x, RD.u[i]) };
  });
  const { slope, base: start } = line(points), fitted = points.map(p => start + slope * p.x), misses = points.map((p, i) => p.y - fitted[i]);
  const sum = misses.reduce((t, e) => t + e * e, 0), my = mean(points.map(p => p.y));
  const r2 = 1 - sum / points.reduce((t, p) => t + (p.y - my) ** 2, 0), sd = Math.sqrt(sum / (n - 2));
  const steps = misses.slice(1).reduce((t, e, i) => t + (e - misses[i]) ** 2, 0) / sum;

  const narrow = w < 520, cell = { width: (w - (narrow ? 62 : 104)) / 2, tall: (h - 124) / 2 };
  const place = (col, row) => ({ left: (narrow ? 26 : 40) + col * (cell.width + (narrow ? 30 : 52)), top: 28 + row * (cell.tall + 74), ...cell });
  const span = (list, room = 0.06) => { const lo = Math.min(...list), hi = Math.max(...list), r = (hi - lo) * room || 1; return [lo - r, hi + r]; };
  const chart = (col, row, title, xName, xs, ys, also) => {
    const p = panel(ctx, place(col, row), span(xs), span(ys.concat(also || [])), { title, xName, yTicks: true });
    ctx.save();
    ctx.beginPath(); ctx.rect(p.left, p.top, p.width, p.tall); ctx.clip();
    return { p, done: color => { xs.forEach((x, i) => dot(ctx, p.X(x), p.Y(ys[i]), tint(color, 0.8), n > 100 ? 2.5 : 3)); ctx.restore(); } };
  };
  const one = chart(0, 0, narrow ? 'Data and line' : 'The data and the fitted line', 'x', points.map(p => p.x), points.map(p => p.y));
  curve(one.p, x => start + slope * x, RED, { width: 2.5 });
  one.done(BLUE);
  const two = chart(1, 0, narrow ? 'Misses' : 'How far each point is from the line', 'Predicted', fitted, misses);
  curve(two.p, () => 0, RED, { dash: [4, 4] });
  two.done(PURPLE);
  const sorted = [...misses].sort((a, b) => a - b), expected = sorted.map((_, i) => normalAt((i + 0.5) / n));
  const three = chart(0, 1, narrow ? 'Q-Q plot' : 'Q-Q plot: are the misses a bell curve?', 'Bell curve', expected, sorted);
  curve(three.p, z => z * sd, RED, { dash: [4, 4] });
  three.done(GREEN);
  const four = chart(1, 1, narrow ? 'Miss, then next' : 'Each miss and the one before it', 'The one before', misses.slice(0, -1), misses.slice(1));
  four.done(ORANGE);

  setText('rdR2', percent(r2));
  setText('rdAdj', percent(1 - (1 - r2) * (n - 1) / (n - 2)));
  setText('rdRMSE', number(sd));
  setText('rdDW', number(steps));
  setText('rdNote', note);
  checkHints('regression-diagnostics', { highButWrong: r2 > 0.9 && kind === 'bend', low: r2 < 0.5 && kind === 'line', linked: steps < 1.2, few: n < 25 });
  checkChallenges('regression-diagnostics', { r2, bend: kind === 'bend', line: kind === 'line', dw: steps, linked: kind === 'linked' });
}
ENGINE.newRD = function() { RD.z = normals(200); RD.u = uniforms(200); drawRD(); };


/* ═══ Probability calculator ═══ */

function drawPC() {
  const s = setupCanvas('pcCanvas');
  if (!s) return;
  const { ctx, w, h } = s;
  const ill = control('pcPA'), pA = ill / 1000, finds = control('pcPBA') / 100, alarm = control('pcPBNA') / 100;
  const pB = pA * finds + (1 - pA) * alarm, pAB = pA * finds / pB;
  const caught = Math.round(ill * finds), wrong = Math.round((1000 - ill) * alarm), positive = caught + wrong;

  // A thousand people, one square each, filled in column by column
  const cols = w < 520 ? 36 : 50, rows = Math.ceil(1000 / cols), size = Math.min((w - 2) / cols, (h - 134) / rows), left = (w - cols * size) / 2;
  const groups = [[caught, PURPLE, 'Ill, test positive'], [ill - caught, PURPLE, 'Ill, missed'], [wrong, ORANGE, 'Healthy, test positive'], [1000 - ill - wrong, BORDER(), 'Healthy, test negative']];
  let i = 0;
  groups.forEach(([count, color], g) => {
    for (let k = 0; k < count; k++, i++) {
      const x = left + Math.floor(i / rows) * size, y = 4 + i % rows * size;
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      if (g === 1) ctx.strokeRect(x + 1.75, y + 1.75, size - 3.5, size - 3.5); else ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
    }
  });
  let y = 4 + rows * size + 20;
  groups.forEach(([, color, name], g) => {
    const x = left + (g % 2) * Math.min(w / 2, 210), at = y + (g >> 1) * 19;
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    if (g === 1) ctx.strokeRect(x + 0.75, at - 9.25, 9.5, 9.5); else ctx.fillRect(x, at - 10, 11, 11);
    write(ctx, name, x + 17, at, MUTED());
  });
  // Only those who tested positive
  y += 48;
  write(ctx, `The ${positive} who test positive: ${caught} ${caught === 1 ? 'is' : 'are'} ill`, left, y, TEXT(), 'left', 600);
  const width = cols * size, part = width * pAB;
  ctx.fillStyle = PURPLE; ctx.fillRect(left, y + 10, part, 22);
  ctx.fillStyle = ORANGE; ctx.fillRect(left + part, y + 10, width - part, 22);
  strokeLine(ctx, [[left + part, y + 10], [left + part, y + 32]], BG(), 2);

  setText('pcPAB', percent(pAB, pAB < 0.1 ? 1 : 0));
  setText('pcPB', percent(pB, 1));
  setText('pcMiss', percent(pA * (1 - finds) / (1 - pB), 2));
  setText('pcLR', '× ' + (finds / alarm).toFixed(finds / alarm < 10 ? 1 : 0));
  checkHints('probability-calculator', { trap: finds >= 0.9 && pAB < 0.5, strong: finds / alarm >= 20, common: ill >= 200, useless: finds <= alarm });
  checkChallenges('probability-calculator', { trap: ill <= 10 && finds >= 0.99 && pAB < 0.2, ill, pAB });
}


/* ═══ ANOVA ═══ */

const AN = { z: [] };

function drawAnova() {
  const s = setupCanvas('anovaCanvas');
  if (!s) return;
  const { ctx, w, h } = s;
  const k = control('anovaGroups'), n = control('anovaN'), spread = control('anovaSpread'), apart = control('anovaEffect');
  const groups = Array.from({ length: k }, (_, g) => Array.from({ length: n }, (_, i) => 10 + (g - (k - 1) / 2) * apart + spread * AN.z[g * 60 + i]));
  const means = groups.map(mean), all = mean(means), df1 = k - 1, df2 = k * (n - 1);
  const between = n * means.reduce((t, m) => t + (m - all) ** 2, 0) / df1;
  const within = groups.reduce((t, g, i) => t + g.reduce((u, v) => u + (v - means[i]) ** 2, 0), 0) / df2;
  const F = between / within, p = fTail(F, df1, df2);

  const wide = w >= 620, box = { left: 40, top: 26, width: wide ? w * 0.56 - 40 : w - 52, tall: wide ? h - 62 : h * 0.52 };
  const values = groups.flat(), lo = Math.min(...values), hi = Math.max(...values), room = (hi - lo) * 0.05;
  const c = panel(ctx, box, [0, k], [lo - room, hi + room], { title: 'The groups', yTicks: true, xTicks: false });
  strokeLine(ctx, [[c.left, c.Y(all)], [c.left + c.width, c.Y(all)]], MUTED(), 1.5, [5, 4]);
  groups.forEach((g, i) => {
    g.forEach((v, j) => dot(ctx, c.X(i + 0.5 + ((j * 0.618034) % 1 - 0.5) * 0.55), c.Y(v), tint(COLORS[i], 0.55), 3.5));
    strokeLine(ctx, [[c.X(i + 0.18), c.Y(means[i])], [c.X(i + 0.82), c.Y(means[i])]], COLORS[i], 3.5);
    write(ctx, 'ABCDE'[i], c.X(i + 0.5), c.bottom + 18, TEXT(), 'center', 600);
  });
  drawTail(ctx, wide ? { left: w * 0.56 + 34, top: 26, width: w * 0.44 - 46, tall: h - 62 } : { left: 12, top: c.bottom + 56, width: w - 24, tall: h - c.bottom - 56 - 40 },
    { shape: x => fShape(x, df1, df2), tail: x => fTail(x, df1, df2), value: F, name: 'F', title: 'F if the groups were alike' });

  setText('anovaBetween', number(between));
  setText('anovaWithin', number(within));
  setText('anovaF', number(F));
  setText('anovaP', pText(p));
  checkHints('anova-visualizer', { missed: apart > 0 && p >= 0.05, fluke: apart === 0 && p < 0.05, tight: spread < 0.5, two: k === 2, clear: p < 0.001 });
  checkChallenges('anova-visualizer', { p, apart, alike: apart === 0, five: k === 5 });
}
ENGINE.newAnova = function() { AN.z = normals(300); drawAnova(); };


/* ═══ Confidence intervals ═══
   The spread of the values is known here, so the interval is the average ± z·σ/√n
   exactly. (With the spread guessed from each sample it takes Student's t.) */

const CI = { z: [] };

function drawCI() {
  const s = setupCanvas('ciCanvas');
  if (!s) return;
  const { ctx, w, h } = s;
  const level = Number(control('ciConf')), z = normalAt(1 - (1 - level) / 2), se = control('ciSD') / Math.sqrt(control('ciN'));
  const caught = CI.z.filter(v => Math.abs(v) <= z).length, total = CI.z.length;
  const p = panel(ctx, { left: 12, top: 30, width: w - 24, tall: h - 30 - 46 }, [-3.2, 3.2], [0, 1],
    { title: total > 100 ? 'The last 100 samples' : '100 samples', xName: 'Distance from the real mean' });
  ctx.save();
  ctx.beginPath(); ctx.rect(p.left, 0, p.width, h); ctx.clip();
  CI.z.slice(-100).forEach((v, i) => {
    const y = p.top + 4 + (i + 0.5) * (p.tall - 8) / 100, miss = Math.abs(v) > z, color = miss ? RED : BLUE;
    strokeLine(ctx, [[p.X((v - z) * se), y], [p.X((v + z) * se), y]], miss ? color : tint(color, 0.5), miss ? 2.5 : 1.5);
    dot(ctx, p.X(v * se), y, color, miss ? 2.8 : 1.6);
  });
  ctx.restore();
  strokeLine(ctx, [[p.X(0), p.top - 4], [p.X(0), p.bottom]], TEXT(), 1.5);

  setText('ciCaught', `${caught.toLocaleString('en-US')} of ${total.toLocaleString('en-US')}`);
  setText('ciShare', percent(caught / total, 1));
  setText('ciLevel', percent(level));
  setText('ciWidth', number(2 * z * se));
  checkHints('confidence-intervals', { wide: level === 0.99, large: control('ciN') >= 100, many: total >= 500, small: control('ciN') <= 10 });
  checkChallenges('confidence-intervals', { total, width: 2 * z * se, level });
}
ENGINE.newCI = function() { CI.z = Array.from(normals(100)); drawCI(); };
ENGINE.moreCI = function() { CI.z.push(...normals(100)); drawCI(); };


/* ═══ Chi-square test ═══ */

const CHI = { u: [], v: [] };

function drawChi() {
  const s = setupCanvas('chiCanvas');
  if (!s) return;
  const { ctx, w, h } = s;
  const faces = control('chiCats'), n = control('chiTotal'), loaded = control('chiSkew') / 100, expected = n / faces;
  const seen = new Array(faces).fill(0);
  for (let i = 0; i < n; i++) seen[CHI.v[i] < loaded ? faces - 1 : Math.floor(CHI.u[i] * faces)]++;
  const chi = seen.reduce((t, o) => t + (o - expected) ** 2 / expected, 0), df = faces - 1, p = chiTail(chi, df);
  const off = seen.map(o => (o - expected) / Math.sqrt(expected * (1 - 1 / faces)));

  const wide = w >= 620, box = { left: 36, top: 26, width: wide ? w * 0.56 - 36 : w - 48, tall: wide ? h - 86 : h * 0.44 };
  const c = panel(ctx, box, [0, faces], [0, Math.max(...seen, expected * 1.3) * 1.12], { title: 'How often each face came up', yTicks: true, xTicks: false });
  seen.forEach((o, i) => {
    const color = Math.abs(off[i]) > 2 ? RED : BLUE;
    ctx.fillStyle = tint(color, 0.5);
    ctx.fillRect(c.X(i + 0.18), c.Y(o), c.X(i + 0.82) - c.X(i + 0.18), c.bottom - c.Y(o));
    write(ctx, o, c.X(i + 0.5), c.bottom - 8, TEXT(), 'center', 600);
    write(ctx, i + 1, c.X(i + 0.5), c.bottom + 18, TEXT(), 'center', 600);
    write(ctx, (off[i] > 0 ? '+' : '') + number(off[i], 1), c.X(i + 0.5), c.bottom + 36, Math.abs(off[i]) > 2 ? RED : MUTED(), 'center');
  });
  strokeLine(ctx, [[c.left, c.Y(expected)], [c.left + c.width, c.Y(expected)]], ORANGE, 2, [6, 4]);
  write(ctx, 'Orange: a fair die. Under each face: how unusual', c.left, c.bottom + 54, MUTED());
  drawTail(ctx, wide ? { left: w * 0.56 + 34, top: 26, width: w * 0.44 - 46, tall: h - 86 } : { left: 12, top: c.bottom + 96, width: w - 24, tall: h - c.bottom - 96 - 40 },
    { shape: x => chiShape(x, df), tail: x => chiTail(x, df), value: chi, name: 'χ²', title: 'χ² if the die were fair' });

  setText('chiSq', number(chi));
  setText('chiP', pText(p));
  setText('chiDF', df);
  setText('chiVerdict', p < 0.05 ? 'Looks loaded' : 'Could be fair');
  checkHints('chi-square-test', { fluke: !loaded && p < 0.05, missed: loaded > 0 && p >= 0.05, face: off.some(v => Math.abs(v) > 2), small: expected < 10, large: n >= 500 });
  checkChallenges('chi-square-test', { p, fair: !loaded, slightly: loaded > 0 && loaded <= 0.05 });
}
ENGINE.newChi = function() { CHI.u = uniforms(600); CHI.v = uniforms(600); drawChi(); };


/* ═══ Survival curves ═══ */

const SV = { event: [], leave: [] };
const SV_MONTHS = 50;

/* Drops at every event by 1/(those still followed); a patient who leaves only
   makes that number smaller. */
function kaplanMeier(patients) {
  let left = patients.length, share = 1;
  return patients.map(p => { if (p.event) share *= 1 - 1 / left; left--; return { ...p, share }; });
}
/* The log-rank test: at each event, was it more often in one group than its share
   of the patients still followed? */
function logRank(a, b) {
  let na = a.length, nb = b.length, seen = 0, expected = 0, variance = 0;
  [...a.map(p => ({ ...p, first: true })), ...b].sort((x, y) => x.time - y.time).forEach(p => {
    const n = na + nb;
    if (p.event) { seen += p.first ? 1 : 0; expected += na / n; variance += na * nb / (n * n); }
    if (p.first) na--; else nb--;
  });
  return variance ? chiTail((seen - expected) ** 2 / variance, 1) : 1;
}
function drawSurv() {
  const s = setupCanvas('survCanvas');
  if (!s) return;
  const { ctx, w, h } = s;
  const half = control('survN') / 2, rates = [control('survHA'), control('survHB')];
  const groups = rates.map((rate, g) => kaplanMeier(Array.from({ length: half }, (_, i) => {
    const event = -Math.log(1 - SV.event[2 * i + g]) / rate, leave = SV_MONTHS * SV.leave[2 * i + g];
    return { time: Math.min(event, leave), event: event <= leave };
  }).sort((x, y) => x.time - y.time)));

  drawLegend(ctx, 44, 18, [['Group A', BLUE], ['Group B', RED]]);
  const p = panel(ctx, { left: 44, top: 36, width: w - 60, tall: h - 36 - 44 }, [0, SV_MONTHS], [0, 1], { xName: 'Months', yTicks: v => percent(v) });
  strokeLine(ctx, [[p.left, p.Y(0.5)], [p.left + p.width, p.Y(0.5)]], MUTED(), 1, [2, 4]);
  groups.forEach((g, i) => {
    const color = [BLUE, RED][i], steps = [[p.X(0), p.Y(1)]];
    let share = 1;
    curve(p, t => Math.exp(-rates[i] * t), tint(color, 0.6), { width: 1.5, dash: [5, 4] });
    g.forEach(pt => { steps.push([p.X(pt.time), p.Y(share)], [p.X(pt.time), p.Y(pt.share)]); share = pt.share; });
    strokeLine(ctx, steps, color, 2.5);
    g.filter(pt => !pt.event).forEach(pt => strokeLine(ctx, [[p.X(pt.time), p.Y(pt.share) - 5], [p.X(pt.time), p.Y(pt.share) + 5]], color, 1.5));
  });

  const p2 = logRank(...groups), events = groups.map(g => g.filter(pt => pt.event).length);
  ['A', 'B'].forEach((name, i) => {
    const half = groups[i].find(pt => pt.share <= 0.5);
    setText('survMedian' + name, `${half ? number(half.time, 0) : 'not reached'} (${number(Math.LN2 / rates[i], 0)})`);
  });
  setText('survEvents', `${events[0]} and ${events[1]} of ${half}`);
  setText('survP', pText(p2));
  const same = rates[0] === rates[1];
  checkHints('survival-curves', { fluke: same && p2 < 0.05, missed: !same && p2 >= 0.05, rare: rates[0] <= 0.015 || rates[1] <= 0.015, many: half >= 50, clear: p2 < 0.001 });
  checkChallenges('survival-curves', { p: p2, patients: 2 * half, same });
}
ENGINE.newSurv = function() { SV.event = uniforms(200); SV.leave = uniforms(200); drawSurv(); };


/* ═══ Bootstrap ═══ */

const BT = { u: null, picks: null, shown: 0, rounds: 2000, caught: {} };
const BT_POPS = {
  normal: { at: u => 5 + 2 * normalAt(u), mean: 5, median: 5 },
  skewed: { at: u => -3 * Math.log(1 - u), mean: 3, median: 3 * Math.LN2 },
  humps: { at: u => u < 0.5 ? 2 + 0.5 * normalAt(2 * u || 1e-12) : 7 + 0.5 * normalAt(2 * u - 1 || 1e-12), mean: 4.5, median: 4.5 },
  uniform: { at: u => 10 * u, mean: 5, median: 5 },
};
/* The average or the median of a sorted sample drawn again with replacement.
   times[i] is how often value i was picked. */
function btValue(sample, times, stat) {
  const n = sample.length;
  if (stat === 'mean') return sample.reduce((sum, v, i) => sum + v * times[i], 0) / n;
  let seen = 0, lower = null;
  for (let i = 0; i < n; i++) {
    seen += times[i];
    if (lower === null && seen >= n / 2) { if (seen > n / 2) return sample[i]; lower = sample[i]; }
    else if (lower !== null && times[i]) return (lower + sample[i]) / 2;
  }
  return lower;
}
function btTimes(n, next) {
  const times = new Array(n).fill(0);
  for (let i = 0; i < n; i++) times[Math.floor(next(i) * n)]++;
  return times;
}
/* How often do such intervals catch the real value? Take 500 fresh samples and
   see where the real value falls among each one's own resamples. Counted a few
   samples at a time, so the page stays responsive, and once for each setting. */
function btCount(key, kind, stat, n) {
  clearTimeout(BT.timer);
  if (BT.caught[key]) return;
  const real = BT_POPS[kind][stat], places = [];
  const some = () => {
    for (let k = 0; k < 25; k++) {
      const sample = Float64Array.from({ length: n }, () => BT_POPS[kind].at(Math.random())).sort();
      let below = 0;
      for (let b = 0; b < 400; b++) below += btValue(sample, btTimes(n, Math.random), stat) < real ? 1 : 0;
      places.push(below / 400);
    }
    if (places.length < 500) BT.timer = setTimeout(some);
    else { BT.caught[key] = places; btShare(key); }
  };
  BT.timer = setTimeout(some, 150);
}
function btShare(key) {
  const places = BT.caught[key], miss = (1 - Number(control('bootConf'))) / 2;
  if (!places) { setText('bootCatch', 'counting…'); return; }
  const share = places.filter(v => v > miss && v < 1 - miss).length / places.length;
  setText('bootCatch', percent(share));
  checkHints('bootstrap-resampler', { tooSure: share < 1 - 2 * miss - 0.04 });
  checkChallenges('bootstrap-resampler', { tooSure: share < 0.9 && miss < 0.03 && miss > 0.02 });
}
function drawBoot() {
  const s = setupCanvas('bootCanvas');
  if (!s) return;
  const { ctx, w, h } = s;
  const kind = control('bootPop'), n = control('bootSampleN'), stat = control('bootStat'), level = Number(control('bootConf')), pop = BT_POPS[kind];
  const sample = Float64Array.from(BT.u.subarray(0, n), pop.at).sort();
  const timesIn = b => btTimes(n, i => BT.picks[b * 100 + i]);
  const values = Array.from({ length: BT.rounds }, (_, b) => btValue(sample, timesIn(b), stat)), sorted = [...values].sort((a, b) => a - b);
  const quantile = q => { const at = q * (sorted.length - 1), i = Math.floor(at); return lerp(sorted[i], sorted[Math.min(i + 1, sorted.length - 1)], at - i); };
  const low = quantile((1 - level) / 2), high = quantile((1 + level) / 2), own = btValue(sample, new Array(n).fill(1), stat), real = pop[stat];
  const range = kind === 'normal' ? [-1, 11] : kind === 'humps' ? [0, 9] : [0, kind === 'skewed' ? 12 : 10];

  const box = { left: 12, top: 28, width: w - 24, tall: (h - 28) * 0.24 };
  const top = panel(ctx, box, range, [0, 1], { title: 'The sample, and what this resample picked', xTicks: false });
  timesIn(BT.shown).forEach((count, i) => {
    const x = top.X(clamp(sample[i], ...range));
    dot(ctx, x, top.bottom - 9, count ? BLUE : MUTED(), 3.2, !count);
    for (let k = 1; k < count; k++) dot(ctx, x, top.bottom - 9 - k * 9, BLUE, 3.2);
  });
  const below = panel(ctx, { ...box, top: top.bottom + 58, tall: h - top.bottom - 58 - 28 }, range, [0, 1],
    { title: `${stat === 'mean' ? 'Averages' : 'Medians'} of ${BT.rounds.toLocaleString('en-US')} resamples` });
  const step = (range[1] - range[0]) / 120, bars = shares(values, range[0], step, 120), peak = Math.max(...bars) * 1.15;
  const scaled = { ...below, Y: v => below.bottom - v / peak * below.tall };
  ctx.fillStyle = tint(GREEN, 0.14);
  ctx.fillRect(below.X(low), below.top, below.X(high) - below.X(low), below.tall);
  drawBars(scaled, bars, range[0], step, tint(PURPLE, 0.6));
  [low, high].forEach(v => upright(below, v, GREEN, []));
  upright(below, real, ORANGE, [5, 4], 2);
  const shown = below.X(clamp(values[BT.shown], ...range));
  strokeLine(ctx, [[shown, top.bottom], [shown, below.bottom - 11]], tint(RED, 0.6), 1.5, [3, 3]);
  pointer(ctx, shown, below.bottom, RED);
  const right = shown > w * 0.5;
  write(ctx, `this resample: ${number(values[BT.shown])}`, shown + (right ? -10 : 10), top.bottom + 24, RED, right ? 'right' : 'left');

  setText('bootOwn', number(own));
  setText('bootRange', `${number(low)}–${number(high)}`);
  setText('bootReal', number(real));
  setText('bootCatchL', `Such intervals catch it (${percent(level)} promised)`);
  const key = `${kind} ${stat} ${n}`;
  btCount(key, kind, stat, n);
  btShare(key);
  checkHints('bootstrap-resampler', { missedIt: real < low || real > high, median: stat === 'median', large: n >= 80 });
  checkChallenges('bootstrap-resampler', { width: high - low, sure: level >= 0.95 });
}
ENGINE.newBoot = function() { BT.u = uniforms(100); BT.picks = uniforms(BT.rounds * 100); BT.shown = 0; drawBoot(); };
ENGINE.nextBoot = function() { BT.shown = (BT.shown + 1) % BT.rounds; drawBoot(); };


/* ── Opening an activity ── */

const live = (draw, ...ids) => ids.forEach(id => onControl(id, draw));
const DRAWS = {
  'distribution-explorer'() {
    once('de', () => { DE.u = uniforms(5000); deSetUp(); });
    once('deDraw', drawDE);
    drawDE();
    onControl('deDist', () => { deSetUp(); drawDE(); });
    live(drawDE, 'deParam1', 'deParam2', 'deSamples', 'deShow');
  },
  'hypothesis-testing'() { once('ht', ENGINE.newHT); drawHT(); live(drawHT, 'htEffect', 'htN', 'htAlpha'); },
  'correlation-playground'() { once('cp', ENGINE.newCP); drawCP(); onControl('cpPreset', ENGINE.newCP); onTap('cpCanvas', cpTap); },
  'central-limit-theorem'() {
    once('clt', () => { CLT.u = uniforms(CLT.samples * CLT.most); cltSum(); drawCLT(); });
    drawCLT();
    onControl('cltPop', () => { cltSum(); drawCLT(); });
    live(drawCLT, 'cltN');
    const c = document.getElementById('cltCanvas');
    c.onpointerdown = c.onpointermove = cltPaint;
  },
  'bayesian-updater'() { once('bay', () => { BAY.u = uniforms(1000); drawBayes(); }); drawBayes(); live(drawBayes, 'bayAlpha', 'bayBeta', 'bayProb'); },
  'regression-diagnostics'() { once('rd', ENGINE.newRD); drawRD(); live(drawRD, 'rdN', 'rdNoise', 'rdRel'); },
  'probability-calculator'() { once('pc', drawPC); drawPC(); live(drawPC, 'pcPA', 'pcPBA', 'pcPBNA'); },
  'anova-visualizer'() { once('anova', ENGINE.newAnova); drawAnova(); live(drawAnova, 'anovaGroups', 'anovaN', 'anovaSpread', 'anovaEffect'); },
  'confidence-intervals'() { once('ci', ENGINE.newCI); drawCI(); live(drawCI, 'ciSD', 'ciN', 'ciConf'); },
  'chi-square-test'() { once('chi', ENGINE.newChi); drawChi(); live(drawChi, 'chiCats', 'chiTotal', 'chiSkew'); },
  'survival-curves'() { once('surv', ENGINE.newSurv); drawSurv(); live(drawSurv, 'survN', 'survHA', 'survHB'); },
  'bootstrap-resampler'() { once('boot', ENGINE.newBoot); drawBoot(); live(drawBoot, 'bootPop', 'bootStat', 'bootSampleN', 'bootConf'); },
};


/* ── "Teach me" ── */

const put = (values, draw) => () => { Object.entries(values).forEach(([id, v]) => setControl(id, v)); draw(); };

ENGINE.teachDistribution = function() {
  const show = (kind, how) => () => { setControl('deDist', kind); setControl('deShow', how); deSetUp(); drawDE(); };
  tour('distribution-explorer', [show('normal', 'shape'), put({ deParam2: 2.5 }, drawDE), show('exponential', 'shape'), show('poisson', 'shape'), show('normal', 'below')], 4500);
};
ENGINE.teachHypothesis = function() {
  tour('hypothesis-testing', [put({ htEffect: 0, htN: 30, htAlpha: 0.05 }, drawHT), null, put({ htEffect: 0.5 }, drawHT), put({ htN: 100 }, drawHT), put({ htEffect: 0.1, htN: 200 }, drawHT)], 5500);
};
ENGINE.teachCorrelation = function() {
  const show = kind => put({ cpPreset: kind }, ENGINE.newCP);
  tour('correlation-playground', [show('up'), show('cloud'), show('bend'), show('far'), null], 4500);
};
ENGINE.teachCLT = function() {
  const show = (kind, n) => put({ cltPop: kind, cltN: n }, () => { cltSum(); drawCLT(); });
  tour('central-limit-theorem', [show('skewed', 1), show('skewed', 5), show('skewed', 30), show('humps', 30), null], 5000);
};
ENGINE.teachBayes = function() {
  const flips = n => () => { BAY.flips = n; drawBayes(); };
  tour('bayesian-updater', [put({ bayAlpha: 1, bayBeta: 1, bayProb: 0.7 }, ENGINE.newBayes), flips(5), flips(100), put({ bayAlpha: 10, bayBeta: 10 }, flips(20)), flips(500)], 4500);
};
ENGINE.teachRegDiag = function() {
  const show = kind => put({ rdN: 80, rdNoise: 1, rdRel: kind }, drawRD);
  tour('regression-diagnostics', [show('line'), show('bend'), show('fan'), show('wild'), show('linked')], 6000);
};
ENGINE.teachBayesTheorem = function() {
  tour('probability-calculator', [put({ pcPA: 10, pcPBA: 90, pcPBNA: 9 }, drawPC), null, put({ pcPBA: 99, pcPBNA: 5 }, drawPC), put({ pcPA: 1 }, drawPC), put({ pcPA: 200 }, drawPC)], 5500);
};
ENGINE.teachAnova = function() {
  tour('anova-visualizer', [put({ anovaGroups: 3, anovaN: 20, anovaSpread: 1, anovaEffect: 0 }, drawAnova), put({ anovaEffect: 1 }, drawAnova), put({ anovaSpread: 3 }, drawAnova), put({ anovaN: 60 }, drawAnova), null], 5000);
};
ENGINE.teachCI = function() {
  tour('confidence-intervals', [put({ ciSD: 2, ciN: 25, ciConf: '0.95' }, ENGINE.newCI), null, put({ ciN: 100 }, drawCI), put({ ciN: 25, ciConf: '0.99' }, drawCI), () => { setControl('ciConf', '0.95'); CI.z.push(...normals(900)); drawCI(); }], 5000);
};
ENGINE.teachChiSquare = function() {
  tour('chi-square-test', [put({ chiCats: 6, chiTotal: 120, chiSkew: 0 }, drawChi), null, put({ chiSkew: 10 }, drawChi), put({ chiTotal: 600 }, drawChi), null], 5000);
};
ENGINE.teachSurvival = function() {
  tour('survival-curves', [put({ survN: 60, survHA: 0.03, survHB: 0.06 }, drawSurv), null, null, put({ survHB: 0.03 }, drawSurv), put({ survN: 200, survHB: 0.06 }, drawSurv)], 5000);
};
ENGINE.teachBootstrap = function() {
  tour('bootstrap-resampler', [put({ bootPop: 'normal', bootStat: 'mean', bootSampleN: 30, bootConf: '0.95' }, drawBoot), ENGINE.nextBoot, null, null, put({ bootPop: 'skewed', bootSampleN: 10 }, drawBoot)], 5500);
};
