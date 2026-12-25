/* ═══════════════════════════════════════════════════════════════
   Markets Lab — Engines
   What each activity calculates and draws. The prices are made up here, day by
   day, so every claim about them can be counted: the lab says how often a
   signal is right on hundreds of charts, not only on the one on screen.
   ═══════════════════════════════════════════════════════════════ */

const ENGINE = {};

const money = v => (v < 0 ? '−$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US');
const signed = (v, digits) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(digits);
const share = (part, of) => of ? Math.round(part / of * 100) + '%' : '—';


/* ── Prices ──
   A random walk in per cent: tomorrow goes up or down by chance, whatever came
   before. Only the size of the moves has a memory, with calm and wild spells, as
   in real markets. With `trending` the walk leans one way for weeks at a time. */
function makePrices(days, trending) {
  let price = 50 + Math.random() * 50, spell = gauss(), lean = gauss();
  return Array.from({ length: days }, () => {
    spell = 0.94 * spell + 0.34 * gauss();
    lean = 0.97 * lean + 0.24 * gauss();
    const size = 0.013 * Math.exp(0.45 * spell);
    const move = size * gauss() - size * size / 2 + (trending ? 0.006 * lean : 0);
    const o = price, c = o * Math.exp(move), reach = () => Math.abs(gauss()) * size * 0.5;
    price = c;
    return {
      o, c, h: Math.max(o, c) * (1 + reach()), l: Math.min(o, c) * (1 - reach()),
      v: Math.round(1000 * Math.exp(0.3 * gauss()) * (0.5 + Math.abs(move) / 0.013)),
    };
  });
}

/* The same charts are used again when a slider moves, so that only the setting
   changes and not the luck. */
const manyCharts = {};
function charts(kind, count, days, trending) {
  if (!manyCharts[kind]) manyCharts[kind] = Array.from({ length: count }, () => makePrices(days, trending));
  return manyCharts[kind];
}


/* ── Indicators ── lists as long as the prices, with null where there are too
   few days behind. */

function sma(values, n) {
  let sum = 0;
  return values.map((v, i) => {
    sum += v - (i >= n ? values[i - n] : 0);
    return i >= n - 1 ? sum / n : null;
  });
}
/* Starts from the plain average of its first n values. */
function ema(values, n) {
  let seen = 0, sum = 0, last = null;
  return values.map(v => {
    if (v === null) return null;
    if (last === null) {
      sum += v;
      if (++seen === n) last = sum / n;
    } else last += (v - last) * 2 / (n + 1);
    return last;
  });
}
function rsi(closes, n) {
  let up = 0, down = 0;
  return closes.map((c, i) => {
    if (!i) return null;
    const move = c - closes[i - 1], gain = Math.max(move, 0), loss = Math.max(-move, 0);
    if (i <= n) { up += gain / n; down += loss / n; }
    else { up += (gain - up) / n; down += (loss - down) / n; }
    if (i < n) return null;
    return up + down === 0 ? 50 : 100 * up / (up + down);
  });
}
function bands(closes, n, width) {
  const mid = sma(closes, n);
  const spread = mid.map((m, i) => m === null ? null :
    width * Math.sqrt(closes.slice(i - n + 1, i + 1).reduce((s, c) => s + (c - m) ** 2, 0) / n));
  return {
    mid, upper: mid.map((m, i) => m === null ? null : m + spread[i]),
    lower: mid.map((m, i) => m === null ? null : m - spread[i]),
  };
}
function macd(closes) {
  const fast = ema(closes, 12), slow = ema(closes, 26);
  const line = slow.map((s, i) => s === null ? null : fast[i] - s), signal = ema(line, 9);
  return { line, signal, gap: signal.map((s, i) => s === null ? null : line[i] - s) };
}


/* ── The chart ── prices on the left, one slot per day. A rising day is an open
   box and a falling one a filled box, where there is room to see it. */
function openChart(id, bars, { slots = bars.length, values = [], right = 12, height, legend } = {}) {
  const s = setupCanvas(id);
  if (!s) return null;
  const { ctx, w, h } = s;
  const left = 46, top = legend ? 34 : 14, width = w - left - right, tall = (height || h) - top - 14;
  const all = bars.flatMap(b => [b.l, b.h]).concat(values.filter(v => v !== null));
  let lo = Math.min(...all), hi = Math.max(...all);
  const room = (hi - lo) * 0.05 || 1;
  lo -= room; hi += room;
  const X = i => left + (i + 0.5) * width / slots, Y = p => top + (hi - p) / (hi - lo) * tall;
  ctx.clearRect(0, 0, w, h);
  if (legend) drawLegend(ctx, left, 18, legend);
  ctx.font = `12px ${SANS()}`;
  ctx.textAlign = 'right';
  const at = ticks(lo, hi, Math.max(2, Math.round(tall / 55)));
  at.forEach(p => {
    ctx.strokeStyle = BORDER();
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(left, Y(p)); ctx.lineTo(left + width, Y(p)); ctx.stroke();
    ctx.fillStyle = MUTED();
    ctx.fillText(p.toFixed(at.decimals), left - 8, Y(p) + 4);
  });
  return { ctx, w, h, left, top, width, tall, slot: width / slots, X, Y, lo, hi };
}
function drawCandles(chart, bars, { color, alpha = 1 } = {}) {
  const { ctx, X, Y, slot } = chart, wide = clamp(slot * 0.64, 1.5, 34);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = slot > 14 ? 2 : 1;
  bars.forEach((b, i) => {
    const up = b.c >= b.o, x = X(i), top = Y(Math.max(b.o, b.c)), bottom = Math.max(top + 1, Y(Math.min(b.o, b.c)));
    ctx.strokeStyle = ctx.fillStyle = color || (up ? GREEN : RED);
    ctx.beginPath();
    ctx.moveTo(x, Y(b.h)); ctx.lineTo(x, top);
    ctx.moveTo(x, bottom); ctx.lineTo(x, Y(b.l));
    ctx.stroke();
    if (up && wide >= 5) ctx.strokeRect(x - wide / 2, top, wide, bottom - top);
    else ctx.fillRect(x - wide / 2, top, wide, bottom - top);
  });
  ctx.restore();
}
function drawValues(chart, values, color, width = 2, Y = chart.Y) {
  const { ctx, X } = chart;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  values.forEach((v, i) => {
    if (v === null) return;
    if (!i || values[i - 1] === null) ctx.moveTo(X(i), Y(v)); else ctx.lineTo(X(i), Y(v));
  });
  ctx.stroke();
}
function drawLevel(chart, price, color, { dash = [], from = chart.left, to = chart.left + chart.width, width = 1.5 } = {}) {
  const { ctx, Y } = chart;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(from, Y(price)); ctx.lineTo(to, Y(price)); ctx.stroke();
  ctx.setLineDash([]);
}
/* Labels to the right of the chart, moved apart where they would touch. */
function labelRight(chart, labels) {
  const { ctx, left, width, top, tall } = chart;
  const placed = labels.map(l => ({ ...l, y: chart.Y(l.price) })).sort((a, b) => a.y - b.y);
  placed.forEach((l, i) => { if (i) l.y = Math.max(l.y, placed[i - 1].y + 15); });
  let floor = top + tall + 6;
  for (let i = placed.length - 1; i >= 0; i--) { placed[i].y = Math.min(placed[i].y, floor); floor = placed[i].y - 15; }
  ctx.font = `12px ${SANS()}`;
  ctx.textAlign = 'left';
  placed.forEach(l => { ctx.fillStyle = l.color; ctx.fillText(l.text, left + width + 6, l.y + 4); });
}
function arrow(chart, i, price, up, color) {
  const { ctx, X, Y } = chart, x = X(i), y = Y(price) + (up ? 6 : -6), d = up ? 10 : -10;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + d); ctx.lineTo(x + 6, y + d); ctx.closePath(); ctx.fill();
}


/* ═══ Indicator playground ═══ */

const IP = { shown: { sma: true, ema: false, bollinger: false, rsi: false, macd: false }, day: null };
const IP_DAYS = 90, IP_BEFORE = 60; // the days before the chart only feed the indicators
const IP_BUTTON = { sma: 'btnSMA', ema: 'btnEMA', bollinger: 'btnBollinger', rsi: 'btnRSI', macd: 'btnMACD' };

function ipNew() {
  const bars = makePrices(IP_DAYS + IP_BEFORE), closes = bars.map(b => b.c), inView = values => values.slice(IP_BEFORE);
  const band = bands(closes, 20, 2), m = macd(closes);
  Object.assign(IP, {
    bars: inView(bars), day: IP_DAYS - 1,
    sma: inView(sma(closes, 20)), ema: inView(ema(closes, 12)), rsi: inView(rsi(closes, 14)),
    upper: inView(band.upper), lower: inView(band.lower),
    macd: inView(m.line), signal: inView(m.signal), gap: inView(m.gap),
  });
}

function ipPanel(chart, top, tall, name, lo, hi) {
  const { ctx, left, width } = chart, Y = v => top + (hi - v) / (hi - lo) * tall;
  ctx.strokeStyle = BORDER();
  ctx.lineWidth = 1;
  ctx.strokeRect(left, top, width, tall);
  ctx.fillStyle = MUTED();
  ctx.font = `12px ${SANS()}`;
  ctx.textAlign = 'left';
  ctx.fillText(name, left, top - 6);
  return Y;
}

function drawIP() {
  const { shown } = IP, panels = shown.rsi + shown.macd, panelTall = 72, each = panelTall + 26;
  const overlays = [
    shown.sma && ['SMA 20', BLUE], shown.ema && ['EMA 12', ORANGE], shown.bollinger && ['Bollinger 20, 2σ', PURPLE],
  ].filter(Boolean);
  const chart = openChart('ipCanvas', IP.bars, {
    values: shown.bollinger ? IP.upper.concat(IP.lower) : [], height: document.getElementById('ipCanvas').logicalHeight - panels * each || undefined, legend: overlays,
  });
  if (!chart) return;
  const { ctx, X, Y, left, width, h } = chart;

  if (shown.bollinger) {
    ctx.fillStyle = tint(PURPLE, 0.1);
    ctx.beginPath();
    IP.upper.forEach((v, i) => ctx.lineTo(X(i), Y(v)));
    for (let i = IP_DAYS - 1; i >= 0; i--) ctx.lineTo(X(i), Y(IP.lower[i]));
    ctx.fill();
    drawValues(chart, IP.upper, PURPLE, 1.5);
    drawValues(chart, IP.lower, PURPLE, 1.5);
  }
  drawCandles(chart, IP.bars);
  if (shown.sma) drawValues(chart, IP.sma, BLUE);
  if (shown.ema) drawValues(chart, IP.ema, ORANGE);

  let top = h - panels * each + 14;
  if (shown.rsi) {
    const at = ipPanel(chart, top, panelTall, 'RSI 14', 0, 100);
    ctx.fillStyle = tint(PURPLE, 0.1);
    ctx.fillRect(left, at(70), width, at(30) - at(70));
    ctx.fillStyle = MUTED();
    ctx.textAlign = 'right';
    [30, 70].forEach(v => ctx.fillText(v, left - 8, at(v) + 4));
    drawValues(chart, IP.rsi, PURPLE, 2, at);
    top += each;
  }
  if (shown.macd) {
    const most = Math.max(...IP.macd.concat(IP.signal, IP.gap).map(Math.abs)) * 1.1 || 1;
    const at = ipPanel(chart, top, panelTall, 'MACD', -most, most);
    drawLegend(ctx, left + 52, top - 6, [['line', BLUE], ['signal', ORANGE], ['gap', TEAL]]);
    ctx.fillStyle = tint(TEAL, 0.5);
    IP.gap.forEach((v, i) => ctx.fillRect(X(i) - chart.slot * 0.32, Math.min(at(0), at(v)), chart.slot * 0.64, Math.abs(at(v) - at(0))));
    drawValues(chart, IP.macd, BLUE, 1.5, at);
    drawValues(chart, IP.signal, ORANGE, 1.5, at);
  }

  // The day whose numbers stand under the chart.
  const d = IP.day, close = IP.bars[d].c;
  ctx.strokeStyle = TEXT();
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 3]);
  ctx.beginPath(); ctx.moveTo(X(d), chart.top); ctx.lineTo(X(d), h - 12); ctx.stroke();
  ctx.setLineDash([]);
  setText('ipDay', `Close on day ${d + 1}`);
  setText('ipClose', close.toFixed(2));
  setText('ipSma', signed((close / IP.sma[d] - 1) * 100, 1) + '%');
  setText('ipRsi', IP.rsi[d].toFixed(0));
  setText('ipBand', ((IP.upper[d] - IP.lower[d]) / IP.sma[d] * 100).toFixed(1) + '%');
  setText('ipMacd', signed(IP.gap[d], 2));
}

/* A chart on which "overbought" was wrong, and one with a squeeze. */
function ipCheck() {
  const { shown, bars } = IP, width = IP.upper.map((u, i) => (u - IP.lower[i]) / IP.sma[i]);
  const roseOn = IP.rsi.some((v, i) => i && v > 70 && IP.rsi[i - 1] <= 70 && bars[i + 10] && bars[i + 10].c > bars[i].c * 1.03);
  checkChallenges('indicator-playground', {
    roseOn: shown.rsi && roseOn, squeeze: shown.bollinger && Math.max(...width) > 7 * Math.min(...width),
  });
  checkHints('indicator-playground', {
    smaOn: shown.sma, emaOn: shown.ema, rsiOn: shown.rsi, bollingerOn: shown.bollinger, macdOn: shown.macd,
    indicatorCount: Object.values(shown).filter(Boolean).length,
  });
}
function ipShow(name, on) {
  IP.shown[name] = on;
  document.getElementById(IP_BUTTON[name]).setAttribute('aria-pressed', String(on));
}
ENGINE.toggleInd = function(name) {
  ipShow(name, !IP.shown[name]);
  drawIP();
  ipCheck();
};
ENGINE.newChart = function() {
  ipNew();
  drawIP();
  ipCheck();
};


/* ═══ Candlestick pattern spotter ═══
   Each pattern starts where the trend before it ended. Sizes are in units of an
   ordinary day's move. The shapes that share a form (`twin`) differ only in the
   trend that led to them, so one is always among the wrong answers. */

const between = (lo, hi) => lo + Math.random() * (hi - lo);
const candle = (o, c, above, below) => ({ o, c, h: Math.max(o, c) + above, l: Math.min(o, c) - below });
const longBelow = p => { const body = between(0.35, 0.6); return [candle(p, p + body, between(0, 0.08), body * between(2.4, 3.4))]; };
const longAbove = p => { const body = between(0.35, 0.6); return [candle(p, p - body, body * between(2.4, 3.4), between(0, 0.08))]; };

const PATTERNS = [
  { name: 'Doji', after: null, twin: null, make: p => [candle(p, p + between(-0.04, 0.04), between(1, 1.7), between(1, 1.7))],
    says: 'It closed where it opened, after going both ways: neither side won the day.' },
  { name: 'Hammer', after: 'down', twin: 'Hanging Man', make: longBelow,
    says: 'A small body with a long wick below, after a fall. Sellers pushed the price down, and buyers brought it back.' },
  { name: 'Hanging Man', after: 'up', twin: 'Hammer', make: longBelow,
    says: 'The same shape as a hammer, but after a rise. It is read as a first sign of selling.' },
  { name: 'Inverted Hammer', after: 'down', twin: 'Shooting Star', make: longAbove,
    says: 'A small body with a long wick above, after a fall. Buyers tried, and did not hold the price.' },
  { name: 'Shooting Star', after: 'up', twin: 'Inverted Hammer', make: longAbove,
    says: 'The same shape as an inverted hammer, but after a rise. The high was not held.' },
  { name: 'Bullish Engulfing', after: 'down', twin: null, make: p => {
    const small = between(0.5, 0.8), low = p - small, open = low - between(0.05, 0.15);
    return [candle(p, low, 0.15, 0.2), candle(open, p + between(0.25, 0.7), 0.15, 0.15)];
  }, says: 'After a fall, a rising day whose body covers the whole body of the falling day before it.' },
  { name: 'Bearish Engulfing', after: 'up', twin: null, make: p => {
    const small = between(0.5, 0.8), high = p + small, open = high + between(0.05, 0.15);
    return [candle(p, high, 0.2, 0.15), candle(open, p - between(0.25, 0.7), 0.15, 0.15)];
  }, says: 'After a rise, a falling day whose body covers the whole body of the rising day before it.' },
  { name: 'Morning Star', after: 'down', twin: null, make: p => {
    const big = between(1.4, 2), low = p - big, star = low - between(0.15, 0.3);
    return [candle(p, low, 0.1, 0.1), candle(star, star + between(-0.15, 0.15), 0.25, 0.25), candle(star + 0.25, p - big * between(0.1, 0.4), 0.1, 0.1)];
  }, says: 'A long fall, a small day below it, then a rise that wins back more than half of the fall.' },
  { name: 'Evening Star', after: 'up', twin: null, make: p => {
    const big = between(1.4, 2), high = p + big, star = high + between(0.15, 0.3);
    return [candle(p, high, 0.1, 0.1), candle(star, star + between(-0.15, 0.15), 0.25, 0.25), candle(star - 0.25, p + big * between(0.1, 0.4), 0.1, 0.1)];
  }, says: 'A long rise, a small day above it, then a fall that takes back more than half of the rise.' },
  { name: 'Three White Soldiers', after: 'down', twin: null, make: p => threeInARow(p, 1),
    says: 'After a fall, three long rising days. Each opens inside the body before it and closes near its high.' },
  { name: 'Three Black Crows', after: 'up', twin: null, make: p => threeInARow(p, -1),
    says: 'After a rise, three long falling days. Each opens inside the body before it and closes near its low.' },
];
function threeInARow(p, dir) {
  let open = p;
  return [0, 1, 2].map(() => {
    const body = between(1, 1.4), close = open + dir * body, bar = candle(open, close, 0.12, 0.12);
    open = close - dir * body * between(0.2, 0.45);
    return bar;
  });
}

const CS = { pattern: null, days: [], score: 0, streak: 0, attempts: 0, answered: false, rightAt: [] };
const CS_BEFORE = 9;

function csNew(name) {
  const others = PATTERNS.filter(p => p !== CS.pattern);
  CS.pattern = PATTERNS.find(p => p.name === name) || others[Math.floor(Math.random() * others.length)];
  CS.answered = false;
  // The trend: most days go its way, and it goes clearly further than any one day.
  const dir = CS.pattern.after === 'down' ? -1 : CS.pattern.after === 'up' ? 1 : Math.random() < 0.5 ? -1 : 1;
  let p = 100;
  const before = Array.from({ length: CS_BEFORE }, (_, i) => {
    const o = p;
    p += dir * (i % 4 === 2 ? -between(0.2, 0.5) : between(0.5, 1.1));
    return candle(o, p, between(0.1, 0.4), between(0.1, 0.4));
  });
  CS.days = before.concat(CS.pattern.make(p));

  const wrong = others.filter(q => q !== CS.pattern && q.name !== CS.pattern.twin).sort(() => Math.random() - 0.5).map(q => q.name);
  const names = [CS.pattern.name, CS.pattern.twin, ...wrong].filter(Boolean).slice(0, 4).sort(() => Math.random() - 0.5);
  document.getElementById('csChoices').innerHTML = names.map(n =>
    `<button type="button" class="sb-btn choice-btn" onclick="ENGINE.answerCS('${n}')">${n}</button>`).join('');
  setText('csAnswer', '');
}

function drawCS() {
  const chart = openChart('csCanvas', CS.days);
  if (!chart) return;
  const { ctx, X, slot, top, tall } = chart;
  ctx.fillStyle = tint(BLUE, 0.12);
  ctx.fillRect(X(CS_BEFORE) - slot / 2, top, slot * (CS.days.length - CS_BEFORE), tall);
  drawCandles(chart, CS.days);
}

ENGINE.answerCS = function(answer) {
  if (CS.answered) return;
  const right = answer === CS.pattern.name;
  CS.answered = true;
  CS.attempts++;
  CS.score += right;
  CS.streak = right ? CS.streak + 1 : 0;
  CS.rightAt = right ? [...CS.rightAt, Date.now()].slice(-5) : [];
  setText('csScore', `${CS.score} of ${CS.attempts}`);
  setText('csStreak', CS.streak);
  setText('csAnswer', `${CS.pattern.name}. ${CS.pattern.says}`);
  document.querySelectorAll('#csChoices .choice-btn').forEach(btn => {
    if (btn.textContent === CS.pattern.name) btn.classList.add('is-right');
    else if (btn.textContent === answer) btn.classList.add('is-wrong');
    btn.disabled = true;
  });
  checkHints('candlestick-spotter', { attempts: CS.attempts, wrongTwin: answer === CS.pattern.twin, streak: CS.streak });
  checkChallenges('candlestick-spotter', {
    streak: CS.streak, fiveInSeconds: CS.rightAt.length === 5 ? (CS.rightAt[4] - CS.rightAt[0]) / 1000 : undefined,
  });
};
ENGINE.nextPattern = function(name) {
  csNew(name);
  drawCS();
};
ENGINE.resetCS = function() {
  Object.assign(CS, { score: 0, streak: 0, attempts: 0, rightAt: [] });
  setText('csScore', '—');
  setText('csStreak', '0');
  ENGINE.nextPattern();
};


/* ═══ Paper trading ═══
   All cash goes into shares, and all shares are sold again, at the close of the
   last day on the chart. The money spent leaves the account's cash. */

const PT = { bars: [], day: 0, cash: 0, shares: 0, entry: 0, trades: [], playing: null };
const PT_START = 10000, PT_FIRST = 30, PT_DAYS = 120, PT_VIEW = 60;

const ptPrice = () => PT.bars[PT.day - 1].c;
const ptValue = () => PT.cash + PT.shares * ptPrice();
const ptHeld = () => { // bought on the first day of the game, and kept
  const first = PT.bars[PT_FIRST - 1].c, shares = Math.floor(PT_START / first);
  return PT_START + shares * (ptPrice() - first);
};

function ptNew() {
  ptPause();
  Object.assign(PT, { bars: makePrices(PT_DAYS), day: PT_FIRST, cash: PT_START, shares: 0, entry: 0, trades: [] });
}
function ptPause() {
  clearInterval(PT.playing);
  PT.playing = null;
  setText('ptPlay', 'Play');
}

function drawPT() {
  const from = Math.max(0, PT.day - PT_VIEW), seen = PT.bars.slice(from, PT.day);
  const chart = openChart('ptCanvas', seen, { slots: PT_VIEW, values: PT.shares ? [PT.entry] : [] });
  if (!chart) return;
  drawCandles(chart, seen);
  PT.trades.concat(PT.shares ? { bought: PT.boughtOn, entry: PT.entry } : []).forEach(t => {
    if (t.bought >= from) arrow(chart, t.bought - from, PT.bars[t.bought].l, true, BLUE);
    if (t.sold >= from) arrow(chart, t.sold - from, PT.bars[t.sold].h, false, ORANGE);
  });
  if (PT.shares) drawLevel(chart, PT.entry, BLUE, { dash: [6, 4] });

  const over = PT.day === PT_DAYS, open = PT.shares * (ptPrice() - PT.entry);
  setText('ptValue', money(ptValue()));
  setText('ptHeld', money(ptHeld()));
  setText('ptPosition', PT.shares ? `${PT.shares} at ${PT.entry.toFixed(2)}` : 'None');
  setText('ptOpen', PT.shares ? (open < 0 ? '' : '+') + money(open) : '—');
  setText('ptDay', `${PT.day} of ${PT_DAYS}`);
  document.getElementById('ptBuyBtn').disabled = !!PT.shares || over;
  document.getElementById('ptSellBtn').disabled = !PT.shares;
  ['ptStepBtn', 'ptPlay'].forEach(id => { document.getElementById(id).disabled = over; });
  const wins = PT.trades.filter(t => t.exit > t.entry).length;
  setText('ptNote', over
    ? `The chart has ended. You have ${money(ptValue())}. Buying on the first day and doing nothing gives ${money(ptHeld())}.`
    : PT.trades.length ? `${PT.trades.length} closed trade${PT.trades.length > 1 ? 's' : ''}, ${wins} with a profit.` : '');
}

function ptCheck(state) {
  const ended = PT.day === PT_DAYS;
  checkHints('paper-trading', { hasBought: PT.shares > 0, losing: PT.shares > 0 && ptPrice() < PT.entry * 0.95, ended, ...state });
  checkChallenges('paper-trading', { beatHolding: ended && ptValue() > ptHeld(), ended, trades: PT.trades.length, ...state });
}
ENGINE.ptStep = function() {
  if (PT.day >= PT_DAYS) return;
  PT.day++;
  if (PT.day === PT_DAYS) ptPause();
  drawPT();
  ptCheck();
};
ENGINE.ptBuy = function() {
  const shares = Math.floor(PT.cash / ptPrice());
  if (PT.shares || PT.day >= PT_DAYS || !shares) return;
  Object.assign(PT, { shares, entry: ptPrice(), boughtOn: PT.day - 1, cash: PT.cash - shares * ptPrice() });
  drawPT();
  ptCheck();
};
ENGINE.ptSell = function() {
  if (!PT.shares) return;
  const exit = ptPrice(), result = exit / PT.entry - 1;
  PT.trades.push({ entry: PT.entry, exit, bought: PT.boughtOn, sold: PT.day - 1 });
  PT.cash += PT.shares * exit;
  PT.shares = 0;
  drawPT();
  ptCheck({ hasSold: true, smallLoss: result < 0 && result > -0.03 });
};
ENGINE.ptAutoPlay = function() {
  if (PT.playing) { ptPause(); return; }
  setText('ptPlay', 'Pause');
  PT.playing = setInterval(() => currentTopic === 'paper-trading' ? ENGINE.ptStep() : ptPause(), 400);
};
ENGINE.resetPT = function() {
  ptNew();
  drawPT();
};


/* ═══ Risk calculator ═══ */

const RC = {};

/* How fast the account grows, per trade, when a share f of it is risked each
   time: a win adds b·f, a loss takes f. Kelly's f is the top of this curve. */
const growth = (f, p, b) => p * Math.log(1 + b * f) + (1 - p) * Math.log(1 - f);

ENGINE.calcRC = function() {
  const [account, risk, entry, stop, target, win] =
    ['rcAccount', 'rcRiskPct', 'rcEntry', 'rcStop', 'rcTarget', 'rcWinRate'].map(id => parseFloat(control(id)));
  const long = stop < entry;
  const problem =
    ![account, risk, entry, stop, target, win].every(v => v > 0) ? 'Every box needs a number above 0.' :
    risk >= 100 || win >= 100 ? 'The two percentages must be below 100.' :
    stop === entry ? 'The stop must differ from the entry price.' :
    target === entry || long !== (target > entry) ? `With the stop ${long ? 'below' : 'above'} the entry, the target must be ${long ? 'above' : 'below'} it.` : '';
  RC.ok = !problem;
  if (problem) {
    setText('rcNote', problem);
    ['rcSize', 'rcLoss', 'rcRatio', 'rcEven', 'rcStreak', 'rcKelly'].forEach(id => setText(id, '—'));
    drawRC();
    return;
  }
  const each = Math.abs(entry - stop), b = Math.abs(target - entry) / each, p = win / 100;
  const shares = Math.floor(account * risk / 100 / each + 1e-9), cost = shares * entry;
  const kelly = Math.max(0, p - (1 - p) / b) * 100, even = 100 / (1 + b);
  Object.assign(RC, { account, risk, entry, stop, target, p, b, shares, kelly, long, loss: shares * each, gain: shares * each * b });
  setText('rcSize', shares.toLocaleString('en-US'));
  setText('rcLoss', money(RC.loss));
  setText('rcRatio', `1 : ${b.toFixed(1)}`);
  setText('rcEven', even.toFixed(0) + '%');
  setText('rcStreak', money(account * (1 - risk / 100) ** 10));
  setText('rcKelly', kelly.toFixed(1) + '%');
  setText('rcNote', !shares ? 'One share already risks more than that. Raise the risk, or move the stop closer.' :
    `${long ? 'Buy' : 'Sell short'} ${shares.toLocaleString('en-US')} shares for ${money(cost)}` +
    (cost > account ? `, ${(cost / account).toFixed(1)} times the account: this needs borrowed money.` : `, ${(cost / account * 100).toFixed(0)}% of the account.`));
  drawRC();
  checkHints('risk-calculator', { calculated: true, noEdge: kelly === 0, shrinks: kelly > 0 && growth(risk / 100, p, b) < 0, borrowed: cost > account, evenHigh: even > 50 });
  checkChallenges('risk-calculator', { leftOfTen: (1 - risk / 100) ** 10 * 100, even, kelly, risk, win });
};

function drawRC() {
  const s = setupCanvas('rcCanvas');
  if (!s) return;
  const { ctx, w, h } = s, narrow = w < 560;
  ctx.clearRect(0, 0, w, h);
  if (!RC.ok) return;
  ctx.font = `12px ${SANS()}`;

  // The trade: from entry to stop, and from entry to target.
  const { entry, stop, target } = RC, ladder = { x: 70, w: narrow ? 60 : 90, top: 34, tall: narrow ? 150 : h - 60 };
  const lo = Math.min(stop, target), hi = Math.max(stop, target), Y = p => ladder.top + (hi - p) / (hi - lo) * ladder.tall;
  ctx.fillStyle = MUTED();
  ctx.textAlign = 'left';
  ctx.fillText('The trade', 4, 14);
  [[stop, RED, `−$${Math.round(RC.loss).toLocaleString('en-US')}`], [target, GREEN, `+$${Math.round(RC.gain).toLocaleString('en-US')}`]].forEach(([to, color, text]) => {
    const top = Math.min(Y(entry), Y(to)), tall = Math.abs(Y(entry) - Y(to));
    ctx.fillStyle = tint(color, 0.2);
    ctx.fillRect(ladder.x, top, ladder.w, tall);
    ctx.fillStyle = color;
    ctx.fillRect(ladder.x, Y(to) - 1, ladder.w, 2);
    ctx.textAlign = 'left';
    ctx.fillText(text, ladder.x + ladder.w + 8, top + tall / 2 + 4);
  });
  ctx.fillStyle = TEXT();
  ctx.fillRect(ladder.x, Y(entry) - 1, ladder.w, 2);
  ctx.textAlign = 'right';
  const labels = [['Target', target], ['Entry', entry], ['Stop', stop]].map(([t, p]) => ({ t, p, y: Y(p) + 4 })).sort((a, b) => a.y - b.y);
  labels[1].y = clamp(labels[1].y, labels[0].y + 28, labels[2].y - 28);
  labels.forEach(l => {
    ctx.fillStyle = MUTED();
    ctx.fillText(l.t, ladder.x - 8, l.y - 7);
    ctx.fillStyle = TEXT();
    ctx.fillText(l.p.toFixed(2), ladder.x - 8, l.y + 7);
  });

  // Growth against the share risked.
  const box = narrow ? { x: 46, y: 238, w: w - 58, h: h - 238 - 40 } : { x: 330, y: 34, w: w - 342, h: h - 34 - 44 };
  const most = clamp(Math.max(RC.kelly * 2.6, RC.risk * 1.25, 5), 5, 98) / 100;
  const at = Array.from({ length: 121 }, (_, i) => growth(most * i / 120, RC.p, RC.b) * 100);
  const top = Math.max(...at, 0.05) * 1.15, floor = -Math.max(top, 0.3);
  const GX = f => box.x + f / most * box.w, GY = v => box.y + (top - v) / (top - floor) * box.h;
  ctx.fillStyle = MUTED();
  ctx.textAlign = 'left';
  ctx.fillText('Growth of the account per trade', box.x - (narrow ? 42 : 0), box.y - 20);
  const lines = ticks(floor, top, 4);
  ctx.textAlign = 'right';
  lines.forEach(v => {
    ctx.strokeStyle = Math.abs(v) < 1e-9 ? MUTED() : BORDER();
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(box.x, GY(v)); ctx.lineTo(box.x + box.w, GY(v)); ctx.stroke();
    ctx.fillText(v.toFixed(lines.decimals) + '%', box.x - 6, GY(v) + 4);
  });
  ctx.textAlign = 'center';
  ticks(0, most * 100, 4).forEach(v => ctx.fillText(+v.toFixed(1) + '%', GX(v / 100), box.y + box.h + 16));
  ctx.fillText('Share of the account risked each time', box.x + box.w / 2, box.y + box.h + 34);
  ctx.save();
  ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
  ctx.strokeStyle = BLUE;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  at.forEach((v, i) => ctx.lineTo(GX(most * i / 120), GY(v)));
  ctx.stroke();
  ctx.restore();
  const mark = (f, color, text, below) => {
    const v = growth(f, RC.p, RC.b) * 100, y = clamp(GY(v), box.y, box.y + box.h);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(GX(f), y, 5, 0, Math.PI * 2); ctx.fill();
    const half = ctx.measureText(text).width / 2;
    ctx.fillText(text, clamp(GX(f), box.x + half + 4, box.x + box.w - half), y + (below ? 20 : -10));
  };
  if (RC.kelly) mark(RC.kelly / 100, PURPLE, 'Kelly');
  mark(RC.risk / 100, ORANGE, 'You', true);
}


/* ═══ Moving average crossover ═══ */

const MAC = {};
const MAC_DAYS = 200, MAC_BEFORE = 80, MAC_WAIT = 10;

/* Every crossing of the two averages, and whether the price had moved the way
   the signal said ten days later. */
function crossings(closes, fast, slow) {
  const f = sma(closes, fast), s = sma(closes, slow), out = [];
  for (let i = MAC_BEFORE; i < closes.length; i++) {
    const was = f[i - 1] > s[i - 1], up = f[i] > s[i];
    if (was === up) continue;
    const later = closes[i + MAC_WAIT];
    out.push({ i, up, right: later === undefined ? null : later > closes[i] === up });
  }
  return out;
}
const trendingKind = () => control('macKind') === 'trends';

function macShow() {
  const fast = control('macFast'), slow = control('macSlow'), closes = MAC.bars.map(b => b.c);
  const inView = values => values.slice(MAC_BEFORE);
  MAC.signals = crossings(closes, fast, slow);
  MAC.fast = inView(sma(closes, fast));
  MAC.slow = inView(sma(closes, slow));
  const judged = MAC.signals.filter(s => s.right !== null), right = judged.filter(s => s.right).length;
  const kind = control('macKind');
  const many = charts(kind, 300, MAC_DAYS + MAC_BEFORE, trendingKind()).flatMap(bars => crossings(bars.map(b => b.c), fast, slow)).filter(s => s.right !== null);
  const manyRight = many.filter(s => s.right).length / many.length;
  setText('macGolden', MAC.signals.filter(s => s.up).length);
  setText('macDeath', MAC.signals.filter(s => !s.up).length);
  setText('macWins', judged.length ? `${right} of ${judged.length}` : '—');
  setText('macMany', Math.round(manyRight * 100) + '%');
  drawMAC();
  return { golden: MAC.signals.filter(s => s.up).length, judged: judged.length, rate: right / judged.length * 100, many: manyRight * 100, walk: !trendingKind(), trends: trendingKind() };
}
function macChanged(what) {
  const state = macShow();
  checkHints('ma-crossover', { ...state, [what]: true });
  checkChallenges('ma-crossover', state);
}
ENGINE.generateMAC = function() {
  MAC.bars = makePrices(MAC_DAYS + MAC_BEFORE, trendingKind());
  macChanged('generated');
};

function drawMAC() {
  const bars = MAC.bars.slice(MAC_BEFORE);
  const chart = openChart('macCanvas', bars, { legend: [[`Fast, ${control('macFast')} days`, BLUE], [`Slow, ${control('macSlow')} days`, ORANGE]] });
  if (!chart) return;
  drawCandles(chart, bars, { color: MUTED(), alpha: 0.55 });
  drawValues(chart, MAC.fast, BLUE);
  drawValues(chart, MAC.slow, ORANGE);
  MAC.signals.forEach(s => {
    const i = s.i - MAC_BEFORE;
    arrow(chart, i, s.up ? bars[i].l : bars[i].h, s.up, s.up ? GREEN : RED);
  });
}


/* ═══ Support and resistance ═══
   Lines are drawn from the first days and tested on the ones that follow. A line
   that is judged on the days it was drawn from always looks good. */

const SR = { mine: [] };
const SR_LEARN = 80, SR_DAYS = 120;

/* Prices where the market turned, at least twice within `near` per cent. */
function findLevels(bars, near) {
  const turns = [];
  for (let i = 3; i < bars.length - 3; i++) {
    const around = bars.slice(i - 3, i + 4);
    if (around.every(b => b.h <= bars[i].h)) turns.push(bars[i].h);
    if (around.every(b => b.l >= bars[i].l)) turns.push(bars[i].l);
  }
  const groups = [];
  turns.sort((a, b) => a - b).forEach(p => {
    const g = groups[groups.length - 1];
    if (g && p <= g[0] * (1 + near / 100)) g.push(p); else groups.push([p]);
  });
  return groups.filter(g => g.length > 1).map(g => g.reduce((a, b) => a + b) / g.length);
}
/* Each time the price comes to a line: three days later, is it still, or back,
   on the side it came from? */
function meetings(price, bars, from) {
  const out = [];
  for (let i = from; i < bars.length - 3; i++) {
    const above = bars[i - 1].c > price;
    if (above ? bars[i].l > price : bars[i].h < price) continue;
    out.push({ i, held: bars[i + 3].c > price === above });
    i += 3;
  }
  return out;
}

function srShow() {
  const near = control('srNear'), learn = SR.bars.slice(0, SR_LEARN), last = learn[SR_LEARN - 1].c;
  const line = mine => price => ({ price, mine, support: price < last, tests: meetings(price, SR.bars, SR_LEARN) });
  SR.lines = findLevels(learn, near).map(line(false)).concat(SR.mine.map(line(true)));
  const tests = SR.lines.flatMap(l => l.tests), held = tests.filter(t => t.held).length;

  // The same on many charts, beside lines drawn anywhere between their high and low.
  let found = [], any = [];
  charts('sr', 500, SR_DAYS).forEach(bars => {
    const first = bars.slice(0, SR_LEARN), lo = Math.min(...first.map(b => b.l)), hi = Math.max(...first.map(b => b.h));
    const levels = findLevels(first, near);
    levels.forEach((p, i) => {
      found = found.concat(meetings(p, bars, SR_LEARN));
      any = any.concat(meetings(lo + (hi - lo) * ((i + 1) * 0.618 % 1), bars, SR_LEARN));
    });
  });
  const rate = list => share(list.filter(t => t.held).length, list.length);
  setText('srLines', `${SR.lines.filter(l => l.support).length} + ${SR.lines.filter(l => !l.support).length}`);
  setText('srHeld', tests.length ? `${held} of ${tests.length}` : 'Not met');
  setText('srMany', rate(found));
  setText('srAny', rate(any));
  drawSR();
  return {
    support: SR.lines.filter(l => l.support && !l.mine).length, resistance: SR.lines.filter(l => !l.support && !l.mine).length,
    mineHeld: SR.lines.filter(l => l.mine).flatMap(l => l.tests).filter(t => t.held).length, tested: tests.length, broke: tests.length - held,
  };
}
function srChanged(what) {
  const state = srShow();
  checkHints('support-resistance', { ...state, [what]: true });
  checkChallenges('support-resistance', state);
}

function drawSR() {
  const chart = openChart('srCanvas', SR.bars, { values: SR.mine, right: 50 });
  if (!chart) return;
  const { ctx, X, slot, left, width, top, tall } = chart;
  SR.chart = chart;
  const split = X(SR_LEARN) - slot / 2;
  ctx.fillStyle = tint(BLUE, 0.08);
  ctx.fillRect(split, top, left + width - split, tall);
  ctx.fillStyle = MUTED();
  ctx.textAlign = 'center';
  ctx.fillText('drawn from these', (left + split) / 2, chart.h - 2);
  ctx.fillText('tested here', (split + left + width) / 2, chart.h - 2);
  drawCandles(chart, SR.bars, { color: MUTED(), alpha: 0.6 });
  SR.lines.forEach(l => {
    const color = l.mine ? PURPLE : l.support ? GREEN : RED;
    drawLevel(chart, l.price, color, { dash: l.mine ? [] : [6, 4] });
    l.tests.forEach(t => {
      ctx.fillStyle = t.held ? color : SURFACE();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(X(t.i), chart.Y(l.price), 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
  });
  labelRight(chart, SR.lines.map(l => ({ price: l.price, text: l.price.toFixed(1), color: l.mine ? PURPLE : l.support ? GREEN : RED })));
}
ENGINE.newSRChart = function() {
  SR.bars = makePrices(SR_DAYS);
  SR.mine = [];
  srChanged('generated');
};
/* Tapping near a line of one's own takes it away again. */
ENGINE.addManualSR = function(px, py) {
  const { top, tall, lo, hi, Y } = SR.chart;
  if (py < top || py > top + tall) return;
  const near = SR.mine.find(p => Math.abs(Y(p) - py) < 10);
  if (near) SR.mine = SR.mine.filter(p => p !== near); else SR.mine.push(hi - (py - top) / tall * (hi - lo));
  srChanged('manualAdded');
};


/* ═══ Volume profile ═══ */

const VP = {};
const VP_DAYS = 80, VP_AFTER = 20;

/* A day's volume is spread evenly over the prices it covered. The value area
   grows from the busiest row, always towards the busier side, to 70%. */
function volumeProfile(bars, count) {
  const lo = Math.min(...bars.map(b => b.l)), hi = Math.max(...bars.map(b => b.h)), size = (hi - lo) / count;
  const rows = Array(count).fill(0);
  bars.forEach(b => {
    const each = b.v / (b.h - b.l), end = Math.min(count - 1, Math.floor((b.h - lo) / size));
    for (let i = Math.max(0, Math.floor((b.l - lo) / size)); i <= end; i++) {
      rows[i] += each * Math.max(0, Math.min(b.h, lo + (i + 1) * size) - Math.max(b.l, lo + i * size));
    }
  });
  const total = rows.reduce((a, b) => a + b), poc = rows.indexOf(Math.max(...rows));
  let from = poc, to = poc, inside = rows[poc];
  while (inside < total * 0.7) {
    const up = rows[to + 1] || 0, down = rows[from - 1] || 0;
    if (up >= down && to < count - 1) inside += rows[++to]; else inside += rows[--from];
  }
  return { rows, lo, hi, size, from, to, total, inside, pocRow: poc, poc: lo + (poc + 0.5) * size, val: lo + from * size, vah: lo + (to + 1) * size };
}
const reaches = (bars, price) => bars.some(b => b.l <= price && b.h >= price);

function vpShow() {
  const rows = control('vpRows');
  VP.p = volumeProfile(VP.bars, rows);
  let back = 0, other = 0, of = 0;
  charts('vp', 1500, VP_DAYS + VP_AFTER).forEach(bars => {
    const { poc } = volumeProfile(bars.slice(0, VP_DAYS), rows), next = bars.slice(VP_DAYS), last = bars[VP_DAYS - 1].c;
    of++;
    back += reaches(next, poc);
    other += reaches(next, last * last / poc); // as far away, on the other side
  });
  setText('vpPOC', VP.p.poc.toFixed(1));
  setText('vpArea', `${VP.p.val.toFixed(1)}–${VP.p.vah.toFixed(1)}`);
  setText('vpBack', share(back, of));
  setText('vpOther', share(other, of));
  drawVP();
  const { p } = VP, height = (p.poc - p.lo) / (p.hi - p.lo);
  return { pocHigh: height > 2 / 3, narrow: (p.vah - p.val) / (p.hi - p.lo) < 0.4, areaWide: (p.vah - p.val) / (p.hi - p.lo) > 0.65, rows };
}
function vpChanged(what) {
  const state = vpShow();
  checkHints('volume-profile', { ...state, [what]: true });
  checkChallenges('volume-profile', state);
}
ENGINE.newVPChart = function() {
  VP.bars = makePrices(VP_DAYS);
  vpChanged('generated');
};

function drawVP() {
  const { p, bars } = VP, chart = openChart('vpCanvas', bars, { slots: Math.round(VP_DAYS * 1.42), right: 34 });
  if (!chart) return;
  const { ctx, Y, X, left, width } = chart;
  ctx.fillStyle = tint(BLUE, 0.08);
  ctx.fillRect(left, Y(p.vah), width, Y(p.val) - Y(p.vah));
  drawCandles(chart, bars, { color: MUTED(), alpha: 0.7 });
  const x = X(VP_DAYS) + 6, room = left + width - x, most = p.rows[p.pocRow];
  p.rows.forEach((v, i) => {
    const y = Y(p.lo + (i + 1) * p.size), tall = Y(p.lo + i * p.size) - y;
    ctx.fillStyle = i === p.pocRow ? RED : i >= p.from && i <= p.to ? BLUE : tint(BLUE, 0.35);
    ctx.fillRect(x, y, v / most * room, Math.max(1, tall - 1));
  });
  drawLevel(chart, p.poc, RED);
  [p.vah, p.val].forEach(v => drawLevel(chart, v, BLUE, { dash: [6, 4] }));
  labelRight(chart, [{ price: p.poc, text: 'POC', color: RED }, { price: p.vah, text: 'VAH', color: BLUE }, { price: p.val, text: 'VAL', color: BLUE }]);
}


/* ── What each activity draws when it is opened ── */

const DRAWS = {
  'indicator-playground'() {
    once('ip', ipNew);
    drawIP();
    onTap('ipCanvas', px => {
      const c = document.getElementById('ipCanvas');
      IP.day = clamp(Math.floor((px - 46) / (c.clientWidth - 46 - 12) * IP_DAYS), 0, IP_DAYS - 1);
      drawIP();
    });
  },
  'candlestick-spotter'() {
    once('cs', () => csNew());
    drawCS();
  },
  'paper-trading'() {
    once('pt', ptNew);
    drawPT();
  },
  'risk-calculator'() {
    once('rc', ENGINE.calcRC);
    drawRC();
    ['rcAccount', 'rcRiskPct', 'rcEntry', 'rcStop', 'rcTarget', 'rcWinRate'].forEach(id => onControl(id, ENGINE.calcRC));
  },
  'ma-crossover'() {
    once('mac', ENGINE.generateMAC);
    drawMAC();
    onControl('macKind', ENGINE.generateMAC);
    ['macFast', 'macSlow'].forEach(id => onControl(id, () => macChanged(id)));
  },
  'support-resistance'() {
    once('sr', ENGINE.newSRChart);
    drawSR();
    onControl('srNear', () => srChanged('nearChanged'));
    onTap('srCanvas', ENGINE.addManualSR);
  },
  'volume-profile'() {
    once('vp', ENGINE.newVPChart);
    drawVP();
    onControl('vpRows', () => vpChanged('rowsChanged'));
  },
};


/* ── "Teach me" ── */

ENGINE.teachIndicators = function() {
  const only = (...names) => () => { Object.keys(IP.shown).forEach(n => ipShow(n, names.includes(n))); drawIP(); };
  tour('indicator-playground', [() => { ipNew(); only()(); }, only('sma'), only('sma', 'rsi'), only('bollinger')], 4000);
};
ENGINE.teachCandlestick = function() {
  tour('candlestick-spotter', [null, () => ENGINE.nextPattern('Doji'), () => ENGINE.nextPattern('Hammer'),
    () => ENGINE.nextPattern('Hanging Man'), () => ENGINE.nextPattern('Bullish Engulfing')], 4500);
};
ENGINE.teachPaperTrading = function() {
  const on = days => { for (let i = 0; i < days; i++) ENGINE.ptStep(); };
  tour('paper-trading', [ENGINE.resetPT, () => { on(8); ENGINE.ptBuy(); }, () => on(12), () => { ENGINE.ptSell(); on(PT_DAYS); }], 4000);
};
ENGINE.teachRiskCalculator = function() {
  const set = values => () => { Object.entries(values).forEach(([id, v]) => setControl(id, v)); ENGINE.calcRC(); };
  tour('risk-calculator', [
    set({ rcAccount: 10000, rcRiskPct: 2, rcEntry: 100, rcStop: 95, rcTarget: 110, rcWinRate: 40 }), null, null,
    set({ rcRiskPct: 2 }), set({ rcRiskPct: 25 }),
  ], 5000);
};
ENGINE.teachMaCrossover = function() {
  const set = (kind, fast, slow) => () => { setControl('macKind', kind); setControl('macFast', fast); setControl('macSlow', slow); ENGINE.generateMAC(); };
  tour('ma-crossover', [set('walk', 10, 40), null, () => { setControl('macFast', 3); macShow(); }, null, set('trends', 10, 40)], 4500);
};
ENGINE.teachSupportResistance = function() {
  tour('support-resistance', [() => { setControl('srNear', 1.5); ENGINE.newSRChart(); }, null, null, null], 4500);
};
ENGINE.teachVolumeProfile = function() {
  tour('volume-profile', [() => { setControl('vpRows', 30); ENGINE.newVPChart(); }, null, null, null], 4500);
};
