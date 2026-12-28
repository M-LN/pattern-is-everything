/* ═══════════════════════════════════════════════════════════════
   Technical Indicators — Interactive Visualizations
   Every line is worked out from one made-up price series
   ═══════════════════════════════════════════════════════════════ */

function setupCanvas(id) {
  const c = document.getElementById(id);
  if (!c) return null;
  const dpr = window.devicePixelRatio || 1;
  const rect = c.getBoundingClientRect();
  // A hidden topic measures 0x0. Writing that back would set the backing
  // buffer to 0, and since the canvas takes its rendered height from the
  // buffer's aspect ratio, the box would collapse to zero height and never
  // recover — leaving the visualization blank for the rest of the session.
  // Leave the canvas untouched and let the caller retry when it is on screen.
  if (rect.width < 1 || rect.height < 1) return null;
  c.width = rect.width * dpr;
  c.height = rect.height * dpr;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, rect.width, rect.height);
  return { ctx, w: rect.width, h: rect.height };
}

function getColor(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/* A label that may lie across a line: the ground is cleared around its letters,
   and it is moved in from the edge where it would run past it. */
function textOver(ctx, text, x, y) {
  const w = ctx.canvas.width / ctx.getTransform().a, tw = ctx.measureText(text).width;
  const start = { left: 0, center: tw / 2, right: tw }[ctx.textAlign] || 0;
  x = Math.max(4 + start, Math.min(x, w - 4 - tw + start));
  ctx.save();
  ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = getColor('--bg');
  ctx.strokeText(text, x, y);
  ctx.restore();
  ctx.fillText(text, x, y);
}

/* ── The data ──
   One made-up share, the same on every page and at every visit: 220 trading
   days, of which the last 120 are shown. The first 100 only feed the averages,
   so that no line has to start from nothing. It rises, goes quiet, falls hard
   and comes part of the way back. */
function seededNormal(seed) {
  const u = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
}
/* One bar from twelve small moves: open, high, low, close and volume. Volume is
   larger on bars that move far. */
function makeBar(p, drift, vol, rand, base) {
  const bar = { o: p, h: p, l: p };
  for (let k = 0; k < 12; k++) {
    p *= 1 + drift / 12 + rand() * vol / Math.sqrt(12);
    bar.h = Math.max(bar.h, p); bar.l = Math.min(bar.l, p);
  }
  bar.c = p;
  bar.v = base * Math.exp(rand() * 0.25) * (0.6 + Math.abs(p / bar.o - 1) / vol * 0.6);
  bar.tp = (bar.h + bar.l + bar.c) / 3;
  return bar;
}
const SHOWN = 120, WARM = 100;
const DAYS = (() => {
  const rand = seededNormal(1472), days = [];
  let p = 88;
  for (let i = -WARM; i < SHOWN; i++) {
    const [drift, vol] = i < 0 ? [0.0004, 0.010] : i < 42 ? [0.0050, 0.011] : i < 72 ? [0, 0.006] : i < 94 ? [-0.0095, 0.016] : [0.0040, 0.012];
    p *= 1 + rand() * vol * 0.25; // the night
    const bar = makeBar(p, drift, vol, rand, 1);
    p = bar.c; days.push(bar);
  }
  return days;
})();
/* Three trading days of 39 ten-minute bars for the VWAP, which begins again
   every morning. The first and last hour trade the most. */
const SESSION = 39;
const INTRADAY = (() => {
  const rand = seededNormal(367), bars = [];
  let p = 100;
  [0.00035, -0.0005, 0.0002].forEach((drift, day) => {
    if (day) p *= 1 + rand() * 0.006;
    for (let i = 0; i < SESSION; i++) {
      const bar = makeBar(p, drift, 0.0022, rand, 0.7 + 1.1 * ((i - 19) / 19) ** 2);
      p = bar.c; bars.push(bar);
    }
  });
  return bars;
})();

/* ── The arithmetic ── Lists as long as their input, null until there is enough of it. */
const closes = DAYS.map(d => d.c), highs = DAYS.map(d => d.h), lows = DAYS.map(d => d.l), typical = DAYS.map(d => d.tp);
const sum = a => a.reduce((x, y) => x + y, 0);
const roll = (a, n, f) => a.map((_, i) => i < n - 1 || a[i - n + 1] === null ? null : f(a.slice(i - n + 1, i + 1)));
const sma = (a, n) => roll(a, n, x => sum(x) / n);
const smooth = (a, k) => { let e = null; return a.map(v => v === null ? null : (e = e === null ? v : e + (v - e) * k)); };
const ema = (a, n) => smooth(a, 2 / (n + 1));
const wilder = (a, n) => smooth(a, 1 / n);
const stdev = (a, n) => roll(a, n, x => { const m = sum(x) / n; return Math.sqrt(sum(x.map(v => (v - m) ** 2)) / n); });
const highest = (a, n) => roll(a, n, x => Math.max(...x));
const lowest = (a, n) => roll(a, n, x => Math.min(...x));
const zip = (f, ...a) => a[0].map((_, i) => a.some(x => x[i] === null) ? null : f(...a.map(x => x[i])));
const trueRange = DAYS.map((d, i) => i ? Math.max(d.h, DAYS[i - 1].c) - Math.min(d.l, DAYS[i - 1].c) : d.h - d.l);
const running = a => { let t = 0; return a.map(v => t += v); };
const accDist = running(DAYS.map(d => ((d.c - d.l) - (d.h - d.c)) / (d.h - d.l) * d.v));

/* ── The drawing ── */
const COL = {
  get price() { return getColor('--text'); }, get muted() { return getColor('--muted'); }, get border() { return getColor('--border'); },
  get a() { return getColor('--c-blue'); }, get b() { return getColor('--c-orange'); },
  get up() { return getColor('--c-green'); }, get down() { return getColor('--c-red'); },
};
const FONT = '10px "IBM Plex Sans", sans-serif';
const lastDays = a => a.slice(-SHOWN);
const fmt = v => (v < 0 ? '−' : '') + Math.abs(v);

/* The picture: the price on top and, when asked for, the indicator under it. */
function chart(id, { below = false, bars = SHOWN, right = 10 } = {}) {
  const s = setupCanvas(id); if (!s) return null;
  const { ctx, w, h } = s, left = 36, x = i => left + (i + 0.5) / bars * (w - left - right);
  const panel = (top, bottom) => ({
    top, bottom, y: null,
    scale(lo, hi, ticks, unit = '') {
      this.y = v => bottom - (v - lo) / (hi - lo) * (bottom - top);
      ctx.font = FONT; ctx.textAlign = 'right';
      ticks.forEach(t => {
        ctx.beginPath(); ctx.moveTo(left, this.y(t)); ctx.lineTo(w - right, this.y(t));
        ctx.strokeStyle = COL.border; ctx.lineWidth = 0.5; ctx.stroke();
        ctx.fillStyle = COL.muted; ctx.fillText(fmt(t) + unit, left - 5, this.y(t) + 3);
      });
      return this;
    },
    /* room for these lists, with round numbers on the axis */
    fit(lists, unit) {
      const v = lists.flat().filter(q => q !== null), pad = (Math.max(...v) - Math.min(...v)) * 0.05, lo = Math.min(...v) - pad, hi = Math.max(...v) + pad;
      const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].find(q => (hi - lo) / q <= 5) || 200, ticks = [];
      for (let t = Math.ceil(lo / step); t * step <= hi; t++) ticks.push(+(t * step).toFixed(2));
      return this.scale(lo, hi, ticks, unit);
    },
    line(a, color, width = 1.5, dash = []) {
      ctx.beginPath(); let on = false;
      a.forEach((v, i) => { if (v === null) { on = false; return; } on ? ctx.lineTo(x(i), this.y(v)) : ctx.moveTo(x(i), this.y(v)); on = true; });
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
    },
    between(a, b, color, alpha = 0.12) {
      ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
      const at = a.map((v, i) => v === null || b[i] === null ? -1 : i).filter(i => i >= 0);
      at.forEach((i, k) => k ? ctx.lineTo(x(i), this.y(a[i])) : ctx.moveTo(x(i), this.y(a[i])));
      at.reverse().forEach(i => ctx.lineTo(x(i), this.y(b[i])));
      ctx.closePath(); ctx.fill(); ctx.restore();
    },
    /* each day from its lowest to its highest price */
    ranges(days) {
      ctx.strokeStyle = COL.muted; ctx.lineWidth = 1; ctx.save(); ctx.globalAlpha = 0.55;
      days.forEach((d, i) => { ctx.beginPath(); ctx.moveTo(x(i), this.y(d.h)); ctx.lineTo(x(i), this.y(d.l)); ctx.stroke(); });
      ctx.restore();
    },
    dot(i, v, color, r = 3) { ctx.beginPath(); ctx.arc(x(i), this.y(v), r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); },
    level(v, color) { ctx.beginPath(); ctx.moveTo(left, this.y(v)); ctx.lineTo(w - right, this.y(v)); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.setLineDash([4, 3]); ctx.stroke(); ctx.setLineDash([]); },
    bars(a, color) {
      const bw = Math.max(1, (x(1) - x(0)) * 0.6);
      a.forEach((v, i) => { if (v === null) return; ctx.fillStyle = color(v, i); const y0 = this.y(0), y1 = this.y(v); ctx.fillRect(x(i) - bw / 2, Math.min(y0, y1), bw, Math.abs(y1 - y0)); });
    },
    /* names in the colour of their line, over the panel */
    names(...list) {
      ctx.font = FONT; ctx.textAlign = 'left'; let at = left;
      list.forEach(([text, color]) => { ctx.fillStyle = color; textOver(ctx, text, at, top - 7); at += ctx.measureText(text).width + 14; });
    },
  });
  const foot = h - 25, mid = below ? 20 + (foot - 20) * 0.46 : foot;
  const note = text => { ctx.font = FONT; ctx.fillStyle = COL.muted; ctx.textAlign = 'left'; ctx.fillText(text, left, h - 6, w - left - 4); };
  return { ctx, w, h, x, left, right, note, price: panel(20, mid), under: below ? panel(mid + 24, foot) : null };
}
/* price on top, one indicator below */
function withPrice(id, days = false) {
  const c = chart(id, { below: true });
  if (!c) return null;
  const d = DAYS.slice(-SHOWN);
  c.price.fit(days ? [lastDays(highs), lastDays(lows)] : [lastDays(closes)]);
  if (days) c.price.ranges(d);
  c.price.line(lastDays(closes), COL.price, 1.5);
  c.price.names(['Closing price', COL.price]);
  return c;
}
/* two averages over the price */
function averages(id, first, second) {
  const c = chart(id); if (!c) return;
  const [a, b] = [first, second].map(q => lastDays(q[1]));
  c.price.fit([lastDays(closes), a, b]);
  c.price.line(lastDays(closes), COL.muted, 1);
  c.price.line(b, COL.b, 2); c.price.line(a, COL.a, 2);
  c.price.names(['Closing price', COL.muted], [first[0], COL.a], [second[0], COL.b]);
}
/* an indicator with a high and a low zone */
function zoned(c, a, lo, hi, [min, max], name, color = COL.a) {
  const { ctx } = c, p = c.under.scale(min, max, [min, lo, hi, max]);
  ctx.save(); ctx.globalAlpha = 0.1;
  ctx.fillStyle = COL.down; ctx.fillRect(c.left, p.y(max), c.w - c.left - c.right, p.y(hi) - p.y(max));
  ctx.fillStyle = COL.up; ctx.fillRect(c.left, p.y(lo), c.w - c.left - c.right, p.y(min) - p.y(lo));
  ctx.restore();
  p.level(hi, COL.down); p.level(lo, COL.up);
  p.line(a, color, 1.8); p.names([name, color]);
  return [a.filter(v => v > hi).length, a.filter(v => v < lo).length];
}

const DRAWS = {
'sma'() {
  averages('smaCanvas', ['SMA 20', sma(closes, 20)], ['SMA 50', sma(closes, 50)]);
},
'ema'() { averages('emaCanvas', ['EMA 20', ema(closes, 20)], ['SMA 20', sma(closes, 20)]); },
'wma'() {
  averages('wmaCanvas', ['WMA 20', roll(closes, 20, x => sum(x.map((v, i) => v * (i + 1))) / 210)], ['SMA 20', sma(closes, 20)]);
},
'dema'() {
  const e = ema(closes, 20);
  averages('demaCanvas', ['DEMA 20', zip((a, b) => 2 * a - b, e, ema(e, 20))], ['EMA 20', e]);
},
'rsi'() {
  const c = withPrice('rsiCanvas'); if (!c) return;
  const move = closes.map((v, i) => i ? v - closes[i - 1] : 0);
  const gain = wilder(move.map(v => Math.max(v, 0)), 14), loss = wilder(move.map(v => Math.max(-v, 0)), 14);
  const [over, under] = zoned(c, lastDays(zip((g, l) => 100 - 100 / (1 + g / l), gain, loss)), 30, 70, [0, 100], 'RSI 14');
  c.note(`Above 70 on ${over} days, below 30 on ${under}`);
},
'stochastic'() {
  const c = withPrice('stochasticCanvas', true); if (!c) return;
  const k = zip((v, lo, hi) => (v - lo) / (hi - lo) * 100, closes, lowest(lows, 14), highest(highs, 14)), d = sma(k, 3);
  const [over, under] = zoned(c, lastDays(k), 20, 80, [0, 100], '%K 14');
  c.under.line(lastDays(d), COL.b, 1.5);
  c.under.names(['%K 14', COL.a], ['%D, its 3-day average', COL.b]);
  c.note(`%K above 80 on ${over} days, below 20 on ${under}`);
},
'cci'() {
  const c = withPrice('cciCanvas'); if (!c) return;
  const v = lastDays(roll(typical, 20, x => { const m = sum(x) / 20; return (x[19] - m) / (0.015 * sum(x.map(q => Math.abs(q - m))) / 20); }));
  const top = Math.max(200, Math.ceil(Math.max(...v.map(Math.abs)) / 100) * 100);
  zoned(c, v, -100, 100, [-top, top], 'CCI 20');
  c.note(`Between −100 and +100 on ${v.filter(q => Math.abs(q) <= 100).length} of ${SHOWN} days. Lambert aimed for 70 to 80%`);
},
'williams-r'() {
  const c = withPrice('williamsRCanvas', true); if (!c) return;
  const r = zip((v, lo, hi) => (hi - v) / (hi - lo) * -100, closes, lowest(lows, 14), highest(highs, 14));
  const [over, under] = zoned(c, lastDays(r), -80, -20, [-100, 0], '%R 14');
  c.note(`Above −20 on ${over} days, below −80 on ${under}`);
},
'roc'() {
  const c = withPrice('rocCanvas'); if (!c) return;
  const v = lastDays(closes.map((q, i) => i < 12 ? null : (q / closes[i - 12] - 1) * 100));
  c.under.fit([v], '%'); c.under.level(0, COL.muted); c.under.line(v, COL.a, 1.8); c.under.names(['ROC 12: change since 12 days before', COL.a]);
},
'macd'() {
  const c = withPrice('macdCanvas'); if (!c) return;
  const m = zip((a, b) => a - b, ema(closes, 12), ema(closes, 26)), sig = ema(m, 9), hist = lastDays(zip((a, b) => a - b, m, sig));
  c.under.fit([lastDays(m), lastDays(sig), hist]);
  c.under.bars(hist, v => v >= 0 ? COL.up : COL.down);
  c.under.level(0, COL.muted); c.under.line(lastDays(m), COL.a, 1.8); c.under.line(lastDays(sig), COL.b, 1.5);
  c.under.names(['MACD 12, 26', COL.a], ['Signal 9', COL.b], ['Histogram', COL.up]);
},
'adx'() {
  const c = withPrice('adxCanvas', true); if (!c) return;
  const up = DAYS.map((d, i) => { if (!i) return 0; const u = d.h - DAYS[i - 1].h, v = DAYS[i - 1].l - d.l; return u > v && u > 0 ? u : 0; });
  const dn = DAYS.map((d, i) => { if (!i) return 0; const u = d.h - DAYS[i - 1].h, v = DAYS[i - 1].l - d.l; return v > u && v > 0 ? v : 0; });
  const atr = wilder(trueRange, 14), di = a => zip((q, t) => q / t * 100, wilder(a, 14), atr), plus = di(up), minus = di(dn);
  const adx = lastDays(wilder(zip((p, m) => Math.abs(p - m) / (p + m || 1) * 100, plus, minus), 14));
  c.under.scale(0, 60, [0, 25, 50]); c.under.level(25, COL.muted);
  c.under.line(lastDays(plus), COL.up, 1); c.under.line(lastDays(minus), COL.down, 1); c.under.line(adx, COL.a, 2.2);
  c.under.names(['ADX 14', COL.a], ['+DI', COL.up], ['−DI', COL.down]);
  c.note(`ADX above 25 on ${adx.filter(v => v > 25).length} of ${SHOWN} days`);
},
'parabolic-sar'() {
  const c = chart('parabolicSarCanvas'); if (!c) return;
  let long = true, af = 0.02, ep = highs[0], sar = lows[0];
  const dots = DAYS.map((d, i) => {
    if (!i) return { v: sar, long };
    sar += af * (ep - sar);
    // never inside the range of the two days before
    const a = DAYS[i - 1], b = DAYS[Math.max(0, i - 2)];
    sar = long ? Math.min(sar, a.l, b.l) : Math.max(sar, a.h, b.h);
    if (long ? d.l < sar : d.h > sar) { long = !long; sar = ep; ep = long ? d.h : d.l; af = 0.02; }
    else if (long ? d.h > ep : d.l < ep) { ep = long ? d.h : d.l; af = Math.min(0.2, af + 0.02); }
    return { v: sar, long };
  }).slice(-SHOWN);
  c.price.fit([lastDays(highs), lastDays(lows), dots.map(d => d.v)]);
  c.price.ranges(DAYS.slice(-SHOWN)); c.price.line(lastDays(closes), COL.price, 1);
  dots.forEach((d, i) => c.price.dot(i, d.v, d.long ? COL.up : COL.down, c.w < 480 ? 1.3 : 2));
  c.price.names(['Closing price', COL.price], ['SAR under: long', COL.up], ['SAR over: short', COL.down]);
  c.note(`The dots change sides ${dots.filter((d, i) => i && d.long !== dots[i - 1].long).length} times in ${SHOWN} days`);
},
'ichimoku'() {
  const AHEAD = 26, c = chart('ichimokuCanvas', { bars: SHOWN }); if (!c) return;
  const back = SHOWN - AHEAD, mid = n => zip((a, b) => (a + b) / 2, highest(highs, n), lowest(lows, n));
  const ten = mid(9), kij = mid(26), a = zip((p, q) => (p + q) / 2, ten, kij), b = mid(52);
  const now = l => l.slice(-back).concat(Array(AHEAD).fill(null)), cloud = l => l.slice(-SHOWN); // the cloud lies 26 days ahead
  c.price.fit([highs.slice(-back), lows.slice(-back), cloud(a), cloud(b)]);
  const A = cloud(a), B = cloud(b);
  for (let i = 1; i < SHOWN; i++) c.price.between(A.map((v, k) => k === i || k === i - 1 ? v : null), B, A[i] >= B[i] ? COL.up : COL.down, 0.22);
  c.price.line(A, COL.up, 1); c.price.line(B, COL.down, 1);
  c.price.line(now(closes), COL.price, 1.5); c.price.line(now(ten), COL.a, 1.5); c.price.line(now(kij), COL.b, 1.5);
  c.price.line(closes.slice(-back + AHEAD).concat(Array(2 * AHEAD).fill(null)), COL.muted, 1, [2, 3]);
  const { ctx } = c, x = (c.x(back - 1) + c.x(back)) / 2;
  ctx.beginPath(); ctx.moveTo(x, c.price.top); ctx.lineTo(x, c.price.bottom); ctx.strokeStyle = COL.muted; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
  ctx.textAlign = 'right'; ctx.fillStyle = COL.muted; ctx.font = FONT; textOver(ctx, 'today', x - 4, c.price.bottom - 4);
  c.price.names(['Close', COL.price], ['Tenkan 9', COL.a], ['Kijun 26', COL.b], ['Cloud (A over B)', COL.up], ['(B over A)', COL.down]);
  c.note('Right of today the cloud is old prices moved 26 days on. Dotted: the close moved 26 days back');
},
'aroon'() {
  const c = withPrice('aroonCanvas', true); if (!c) return;
  const since = (a, best) => a.map((_, i) => { if (i < 25) return null; const x = a.slice(i - 25, i + 1); return x.lastIndexOf(best(...x)) / 25 * 100; });
  const up = lastDays(since(highs, Math.max)), dn = lastDays(since(lows, Math.min));
  c.under.scale(0, 100, [0, 30, 70, 100]); c.under.level(70, COL.muted); c.under.level(30, COL.muted);
  c.under.line(up, COL.up, 1.8); c.under.line(dn, COL.down, 1.8);
  c.under.names(['Aroon Up 25', COL.up], ['Aroon Down 25', COL.down]);
},
'bollinger-bands'() {
  const c = chart('bollingerBandsCanvas'); if (!c) return;
  const m = sma(closes, 20), sd = stdev(closes, 20), hi = lastDays(zip((a, b) => a + 2 * b, m, sd)), lo = lastDays(zip((a, b) => a - 2 * b, m, sd)), p = lastDays(closes);
  c.price.fit([p, hi, lo]); c.price.between(hi, lo, COL.a);
  c.price.line(hi, COL.a, 1); c.price.line(lo, COL.a, 1); c.price.line(lastDays(m), COL.b, 1.5, [4, 3]); c.price.line(p, COL.price, 1.5);
  let inside = 0; p.forEach((v, i) => { if (v <= hi[i] && v >= lo[i]) inside++; else c.price.dot(i, v, COL.down, 2.5); });
  c.price.names(['Closing price', COL.price], ['SMA 20', COL.b], ['± 2 standard deviations', COL.a]);
  c.note(`${inside} of ${SHOWN} closes inside the bands (${Math.round(inside / SHOWN * 100)}%), the others marked`);
},
'atr'() {
  const c = withPrice('atrCanvas', true); if (!c) return;
  const a = lastDays(wilder(trueRange, 14)), tr = lastDays(trueRange);
  c.under.scale(0, Math.max(...tr) * 1.05, [0, 2, 4, 6, 8].filter(t => t < Math.max(...tr)));
  c.under.bars(tr, () => COL.border); c.under.line(a, COL.a, 2);
  c.under.names(['ATR 14', COL.a], ['True range of each day', COL.muted]);
  c.note(`On the last day the ATR is ${a[SHOWN - 1].toFixed(2)}, or ${(a[SHOWN - 1] / closes[closes.length - 1] * 100).toFixed(1)}% of the price`);
},
'keltner-channels'() {
  const c = chart('keltnerChannelsCanvas'); if (!c) return;
  const e = ema(closes, 20), atr = wilder(trueRange, 10), m = sma(closes, 20), sd = stdev(closes, 20);
  const band = (a, b, k) => lastDays(zip((p, q) => p + k * q, a, b)), kh = band(e, atr, 2), kl = band(e, atr, -2), bh = band(m, sd, 2), bl = band(m, sd, -2);
  c.price.fit([lastDays(closes), kh, kl, bh, bl]);
  const { ctx } = c; let calm = 0;
  kh.forEach((v, i) => { if (bh[i] < v && bl[i] > kl[i]) { calm++; ctx.save(); ctx.globalAlpha = 0.13; ctx.fillStyle = COL.b; ctx.fillRect(c.x(i - 0.5), c.price.top, c.x(1) - c.x(0) + 0.5, c.price.bottom - c.price.top); ctx.restore(); } });
  c.price.between(kh, kl, COL.a);
  c.price.line(bh, COL.b, 1, [3, 3]); c.price.line(bl, COL.b, 1, [3, 3]);
  c.price.line(kh, COL.a, 1.2); c.price.line(kl, COL.a, 1.2); c.price.line(lastDays(closes), COL.price, 1.5);
  c.price.names(['Close', COL.price], ['Keltner: EMA 20 ± 2 ATR', COL.a], ['Bollinger', COL.b]);
  c.note(`Coloured: the ${calm} days when the Bollinger bands lie inside the Keltner lines`);
},
'donchian-channels'() {
  const c = chart('donchianChannelsCanvas'); if (!c) return;
  const hi = highest(highs, 20), lo = lowest(lows, 20), H = lastDays(hi), L = lastDays(lo), p = lastDays(closes);
  c.price.fit([H, L]); c.price.between(H, L, COL.a); c.price.ranges(DAYS.slice(-SHOWN));
  c.price.line(H, COL.a, 1.2); c.price.line(L, COL.a, 1.2); c.price.line(p, COL.price, 1.2);
  // a breakout closes beyond the channel of the day before
  let up = 0, down = 0;
  p.forEach((v, i) => { const k = WARM + i - 1; if (v > hi[k]) { up++; c.price.dot(i, v, COL.up); } else if (v < lo[k]) { down++; c.price.dot(i, v, COL.down); } });
  c.price.names(['Closing price', COL.price], ['Highest and lowest of 20 days', COL.a]);
  c.note(`Dots: closes beyond the 20 days before, ${up} up and ${down} down`);
},
'standard-deviation'() {
  const c = withPrice('standardDeviationCanvas'); if (!c) return;
  const r = closes.map((v, i) => i ? (v / closes[i - 1] - 1) * 100 : 0), sd = lastDays(stdev(r, 20));
  c.under.scale(0, Math.max(...sd) * 1.1, [0, 0.5, 1, 1.5, 2, 2.5].filter(t => t < Math.max(...sd) * 1.1), '%');
  c.under.line(sd, COL.a, 2); c.under.names(['Standard deviation of the last 20 daily returns', COL.a]);
  c.note(`From ${Math.min(...sd).toFixed(1)}% to ${Math.max(...sd).toFixed(1)}% a day: the size of the moves, not their direction`);
},
'obv'() {
  const c = withPrice('obvCanvas'); if (!c) return;
  const v = lastDays(running(DAYS.map((d, i) => i ? Math.sign(d.c - DAYS[i - 1].c) * d.v : 0)));
  volumeLine(c, v, 'OBV');
},
'accumulation-distribution'() {
  const c = withPrice('accumulationDistributionCanvas', true); if (!c) return;
  volumeLine(c, lastDays(accDist), 'A/D line');
},
'mfi'() {
  const c = withPrice('mfiCanvas'); if (!c) return;
  const flow = DAYS.map((d, i) => i ? Math.sign(d.tp - DAYS[i - 1].tp) * d.tp * d.v : 0);
  const [over, under] = zoned(c, lastDays(roll(flow, 14, x => { const up = sum(x.filter(v => v > 0)), dn = -sum(x.filter(v => v < 0)); return 100 * up / (up + dn); })), 20, 80, [0, 100], 'MFI 14');
  c.note(`Above 80 on ${over} days, below 20 on ${under}`);
},
'chaikin-oscillator'() {
  const c = withPrice('chaikinOscillatorCanvas', true); if (!c) return;
  const v = lastDays(zip((a, b) => a - b, ema(accDist, 3), ema(accDist, 10)));
  c.under.fit([v]); c.under.bars(v, q => q >= 0 ? COL.up : COL.down); c.under.level(0, COL.muted);
  c.under.names(['EMA 3 less EMA 10 of the A/D line', COL.a]); c.under.line(v, COL.a, 1.2);
},
'vwap'() { sessions('vwapCanvas', 0); },
'vwap-bands'() { sessions('vwapBandsCanvas', 3); },
};

/* A running total has no zero that means anything, so it gets no numbers. */
function volumeLine(c, v, name) {
  const p = c.under, lo = Math.min(...v), hi = Math.max(...v);
  p.scale(lo - (hi - lo) * 0.05, hi + (hi - lo) * 0.05, []);
  p.line(v, COL.a, 1.8); p.names([name, COL.a]);
  c.note('Read the slope. The height only depends on the day the count began');
}
/* The VWAP over three trading days, with bands up to n standard deviations away. */
function sessions(id, n) {
  const c = chart(id, { bars: INTRADAY.length }); if (!c) return;
  let v = 0, pv = 0, ppv = 0;
  const line = INTRADAY.map((b, i) => {
    if (i % SESSION === 0) v = pv = ppv = 0;
    v += b.v; pv += b.tp * b.v; ppv += b.tp * b.tp * b.v;
    return { m: pv / v, s: Math.sqrt(Math.max(0, ppv / v - (pv / v) ** 2)) };
  });
  const p = INTRADAY.map(b => b.c), { ctx } = c;
  c.price.fit([p, line.map(q => q.m + n * q.s), line.map(q => q.m - n * q.s)]);
  let inside = 0;
  for (let day = 0; day < 3; day++) {
    const only = f => line.map((q, i) => Math.floor(i / SESSION) === day ? f(q) : null);
    for (let k = n; k >= 1; k--) { const hi = only(q => q.m + k * q.s), lo = only(q => q.m - k * q.s); c.price.between(hi, lo, COL.b, 0.1); if (k === 2) { c.price.line(hi, COL.b, 0.8, [3, 3]); c.price.line(lo, COL.b, 0.8, [3, 3]); } }
    c.price.line(only(q => q.m), COL.b, 2);
    c.price.line(p.map((q, i) => Math.floor(i / SESSION) === day ? q : null), COL.price, 1.3);
    const x = c.x(day * SESSION - 0.5);
    if (day) { ctx.beginPath(); ctx.moveTo(x, c.price.top); ctx.lineTo(x, c.price.bottom); ctx.strokeStyle = COL.muted; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]); }
    ctx.font = FONT; ctx.fillStyle = COL.muted; ctx.textAlign = 'left'; textOver(ctx, 'Day ' + (day + 1), x + 5, c.price.bottom - 4);
  }
  line.forEach((q, i) => { if (Math.abs(p[i] - q.m) <= 2 * q.s) inside++; });
  c.price.names(['Price', COL.price], ['VWAP', COL.b], ...(n ? [['± 1, 2 and 3σ', COL.b]] : []));
  c.note(n ? `${Math.round(inside / p.length * 100)}% of the closes lie within 2σ. The bands begin again every morning` : 'The count begins again every morning, and the line moves less the later it gets');
}
