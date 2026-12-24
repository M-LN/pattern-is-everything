/* ═══════════════════════════════════════════════════════════════
   Chart Patterns — Interactive Visualizations
   25 canvas-based DRAWS + helper utilities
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

/* Candlesticks: one scale for body and wicks, so they always belong together.
   A candle is [open, close, high, low] on a price scale from 0 to 1; without
   high and low it gets short wicks. `c.at(price)` is the y of a price. */
function candles(ctx, { top, bottom, body }) {
  const at = p => bottom - p * (bottom - top);
  const up = getColor('--c-green'), down = getColor('--c-red');
  const draw = (x, [o, cl, hi, lo], color) => {
    const t = Math.max(o, cl), b = Math.min(o, cl);
    ctx.fillStyle = ctx.strokeStyle = color || (cl >= o ? up : down);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, at(hi === undefined ? t + .03 : hi)); ctx.lineTo(x, at(t));
    ctx.moveTo(x, at(b)); ctx.lineTo(x, at(lo === undefined ? b - .03 : lo));
    ctx.stroke();
    ctx.fillRect(x - body / 2, at(t), body, Math.max(2, at(b) - at(t)));
  };
  return { at, up, down, draw };
}
function caption(ctx, text, x, y, color, size) {
  ctx.fillStyle = color; ctx.font = (size || 11) + 'px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

const DRAWS = {
/* ─────────── 01 Head & Shoulders ─────────── */
'head-and-shoulders'(canvas) {
  const s = setupCanvas('headAndShouldersCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const green = getColor('--accent2') || '#2a7d5f';
  const red = getColor('--accent') || '#2a44b8';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  const pts = [
    [w*0.05,h*0.7],[w*0.15,h*0.4],[w*0.25,h*0.6],[w*0.38,h*0.15],[w*0.5,h*0.55],
    [w*0.62,h*0.35],[w*0.72,h*0.6],[w*0.85,h*0.9]
  ];
  // Price line
  ctx.beginPath(); pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.stroke();
  // Neckline
  ctx.setLineDash([5,4]);
  ctx.beginPath(); ctx.moveTo(w*0.25,h*0.6); ctx.lineTo(w*0.72,h*0.6);
  ctx.strokeStyle = red; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.setLineDash([]);
  // Labels
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Left Shoulder', w*0.15, h*0.33);
  ctx.fillText('Head', w*0.38, h*0.08);
  ctx.fillText('Right Shoulder', w*0.62, h*0.28);
  ctx.fillStyle = red; textOver(ctx, 'Neckline', w*0.48, h*0.6+16);
  ctx.fillStyle = muted; ctx.textAlign = 'right'; textOver(ctx, '↓ Breakdown target', w*0.78, h*0.85);
},

/* ─────────── 02 Inverse H&S ─────────── */
'inverse-head-and-shoulders'(canvas) {
  const s = setupCanvas('inverseHeadAndShouldersCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const green = getColor('--accent2') || '#2a7d5f';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  const pts = [
    [w*0.05,h*0.3],[w*0.15,h*0.6],[w*0.25,h*0.4],[w*0.38,h*0.85],[w*0.5,h*0.45],
    [w*0.62,h*0.65],[w*0.72,h*0.4],[w*0.85,h*0.1]
  ];
  ctx.beginPath(); pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.stroke();
  // Neckline
  ctx.setLineDash([5,4]);
  ctx.beginPath(); ctx.moveTo(w*0.25,h*0.4); ctx.lineTo(w*0.72,h*0.4);
  ctx.strokeStyle = green; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('L Shoulder', w*0.15, h*0.68);
  ctx.fillText('Head', w*0.38, h*0.93);
  ctx.fillText('R Shoulder', w*0.62, h*0.73);
  ctx.fillStyle = green; ctx.fillText('Neckline', w*0.48, h*0.37);
  ctx.fillStyle = muted; textOver(ctx, '↑ Breakout target', w*0.85, h*0.08);
},

/* ─────────── 03 Double Top ─────────── */
'double-top'(canvas) {
  const s = setupCanvas('doubleTopCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const red = getColor('--accent') || '#2a44b8';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  const pts = [
    [w*0.05,h*0.7],[w*0.2,h*0.15],[w*0.4,h*0.55],[w*0.6,h*0.15],[w*0.75,h*0.55],[w*0.9,h*0.9]
  ];
  ctx.beginPath(); pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.stroke();
  // Resistance
  ctx.setLineDash([4,4]); ctx.beginPath(); ctx.moveTo(w*0.15,h*0.15); ctx.lineTo(w*0.65,h*0.15);
  ctx.strokeStyle = red; ctx.lineWidth = 1; ctx.stroke();
  // Neckline
  ctx.beginPath(); ctx.moveTo(w*0.35,h*0.55); ctx.lineTo(w*0.8,h*0.55);
  ctx.strokeStyle = red+'90'; ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Peak 1', w*0.2, h*0.08);
  ctx.fillText('Peak 2', w*0.6, h*0.08);
  ctx.fillStyle = red; ctx.fillText('"M" formation', w*0.5, h*0.92);
},

/* ─────────── 04 Double Bottom ─────────── */
'double-bottom'(canvas) {
  const s = setupCanvas('doubleBottomCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const green = getColor('--accent2') || '#2a7d5f';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  const pts = [
    [w*0.05,h*0.3],[w*0.2,h*0.85],[w*0.4,h*0.45],[w*0.6,h*0.85],[w*0.75,h*0.45],[w*0.9,h*0.1]
  ];
  ctx.beginPath(); pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.stroke();
  // Support
  ctx.setLineDash([4,4]); ctx.beginPath(); ctx.moveTo(w*0.15,h*0.85); ctx.lineTo(w*0.65,h*0.85);
  ctx.strokeStyle = green; ctx.lineWidth = 1; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w*0.35,h*0.45); ctx.lineTo(w*0.8,h*0.45);
  ctx.strokeStyle = green+'90'; ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Trough 1', w*0.2, h*0.93);
  ctx.fillText('Trough 2', w*0.6, h*0.93);
  ctx.fillStyle = green; ctx.fillText('"W" formation', w*0.5, h*0.08);
},

/* ─────────── 05 Rounding Bottom ─────────── */
'rounding-bottom'(canvas) {
  const s = setupCanvas('roundingBottomCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const green = getColor('--accent2') || '#2a7d5f';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  // U-shape curve
  ctx.beginPath();
  ctx.moveTo(w*0.08, h*0.2);
  ctx.bezierCurveTo(w*0.15, h*0.5, w*0.25, h*0.85, w*0.5, h*0.85);
  ctx.bezierCurveTo(w*0.75, h*0.85, w*0.85, h*0.5, w*0.92, h*0.15);
  ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.stroke();
  // Neckline
  ctx.setLineDash([4,4]); ctx.beginPath(); ctx.moveTo(w*0.05,h*0.2); ctx.lineTo(w*0.95,h*0.2);
  ctx.strokeStyle = green; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Selling fades', w*0.36, h*0.45);
  ctx.fillText('Buying builds', w*0.65, h*0.45);
  ctx.fillStyle = green; ctx.fillText('Neckline / Breakout', w*0.5, h*0.15);
},

/* ─────────── 06 Bull Flag ─────────── */
'bull-flag'(canvas) {
  const s = setupCanvas('bullFlagCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const green = getColor('--accent2') || '#2a7d5f';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  // Pole
  ctx.beginPath(); ctx.moveTo(w*0.08,h*0.85); ctx.lineTo(w*0.25,h*0.15);
  ctx.strokeStyle = green; ctx.lineWidth = 3; ctx.stroke();
  // Flag channel (downward sloping)
  ctx.beginPath(); ctx.moveTo(w*0.25,h*0.15); ctx.lineTo(w*0.55,h*0.35);
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w*0.25,h*0.32); ctx.lineTo(w*0.55,h*0.52);
  ctx.strokeStyle = fg; ctx.stroke();
  // Price zigzag inside flag
  const flagPts = [[w*0.25,h*0.15],[w*0.32,h*0.34],[w*0.38,h*0.22],[w*0.44,h*0.42],[w*0.5,h*0.30],[w*0.55,h*0.48]];
  ctx.beginPath(); flagPts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle = fg+'80'; ctx.lineWidth = 1; ctx.stroke();
  // Breakout
  ctx.beginPath(); ctx.moveTo(w*0.55,h*0.35); ctx.lineTo(w*0.85,h*0.05);
  ctx.strokeStyle = green; ctx.lineWidth = 2; ctx.setLineDash([4,3]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  textOver(ctx, 'Pole', w*0.09, h*0.45);
  ctx.fillText('Flag', w*0.4, h*0.58);
  ctx.fillStyle = green; ctx.fillText('Breakout ↑', w*0.72, h*0.08);
},

/* ─────────── 07 Bear Flag ─────────── */
'bear-flag'(canvas) {
  const s = setupCanvas('bearFlagCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const red = getColor('--accent') || '#2a44b8';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  // Pole down
  ctx.beginPath(); ctx.moveTo(w*0.08,h*0.15); ctx.lineTo(w*0.25,h*0.85);
  ctx.strokeStyle = red; ctx.lineWidth = 3; ctx.stroke();
  // Flag channel (upward sloping)
  ctx.beginPath(); ctx.moveTo(w*0.25,h*0.85); ctx.lineTo(w*0.55,h*0.65);
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w*0.25,h*0.68); ctx.lineTo(w*0.55,h*0.48);
  ctx.stroke();
  // Breakdown
  ctx.beginPath(); ctx.moveTo(w*0.55,h*0.65); ctx.lineTo(w*0.85,h*0.95);
  ctx.strokeStyle = red; ctx.lineWidth = 2; ctx.setLineDash([4,3]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  textOver(ctx, 'Pole', w*0.09, h*0.6);
  ctx.fillText('Flag', w*0.4, h*0.42);
  ctx.fillStyle = red; ctx.textAlign = 'right'; textOver(ctx, 'Breakdown ↓', w*0.74, h*0.92);
},

/* ─────────── 08 Pennant ─────────── */
pennant(canvas) {
  const s = setupCanvas('pennantCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const green = getColor('--accent2') || '#2a7d5f';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  // Pole
  ctx.beginPath(); ctx.moveTo(w*0.05,h*0.85); ctx.lineTo(w*0.22,h*0.15);
  ctx.strokeStyle = green; ctx.lineWidth = 3; ctx.stroke();
  // Converging lines (small triangle)
  ctx.beginPath(); ctx.moveTo(w*0.22,h*0.15); ctx.lineTo(w*0.52,h*0.38);
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w*0.22,h*0.42); ctx.lineTo(w*0.52,h*0.38);
  ctx.stroke();
  // Breakout
  ctx.beginPath(); ctx.moveTo(w*0.52,h*0.38); ctx.lineTo(w*0.85,h*0.05);
  ctx.strokeStyle = green; ctx.lineWidth = 2; ctx.setLineDash([4,3]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  textOver(ctx, 'Pole', w*0.07, h*0.4);
  ctx.fillText('Pennant', w*0.37, h*0.52);
  ctx.fillStyle = green; textOver(ctx, 'Breakout', w*0.72, h*0.08);
  ctx.fillStyle = muted; ctx.fillText('(converging lines — unlike flag\'s parallel)', w*0.5, h*0.95);
},

/* ─────────── 09 Ascending Triangle ─────────── */
'ascending-triangle'(canvas) {
  const s = setupCanvas('ascendingTriangleCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const green = getColor('--accent2') || '#2a7d5f';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  // Flat resistance
  ctx.beginPath(); ctx.moveTo(w*0.1,h*0.2); ctx.lineTo(w*0.75,h*0.2);
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  // Rising support
  ctx.beginPath(); ctx.moveTo(w*0.1,h*0.8); ctx.lineTo(w*0.75,h*0.2);
  ctx.strokeStyle = green; ctx.lineWidth = 1.5; ctx.stroke();
  // Price zigzag
  const zz = [[w*0.1,h*0.78],[w*0.18,h*0.22],[w*0.28,h*0.62],[w*0.38,h*0.22],[w*0.5,h*0.42],[w*0.6,h*0.22],[w*0.68,h*0.28]];
  ctx.beginPath(); zz.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle = fg+'80'; ctx.lineWidth = 1; ctx.stroke();
  // Breakout arrow
  ctx.beginPath(); ctx.moveTo(w*0.75,h*0.2); ctx.lineTo(w*0.9,h*0.05);
  ctx.strokeStyle = green; ctx.lineWidth = 2; ctx.setLineDash([3,3]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Flat resistance', w*0.45, h*0.14);
  ctx.fillText('Rising lows', w*0.3, h*0.85);
},

/* ─────────── 10 Descending Triangle ─────────── */
'descending-triangle'(canvas) {
  const s = setupCanvas('descendingTriangleCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const red = getColor('--accent') || '#2a44b8';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  // Flat support
  ctx.beginPath(); ctx.moveTo(w*0.1,h*0.8); ctx.lineTo(w*0.75,h*0.8);
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  // Falling resistance
  ctx.beginPath(); ctx.moveTo(w*0.1,h*0.2); ctx.lineTo(w*0.75,h*0.8);
  ctx.strokeStyle = red; ctx.lineWidth = 1.5; ctx.stroke();
  // Breakdown
  ctx.beginPath(); ctx.moveTo(w*0.75,h*0.8); ctx.lineTo(w*0.9,h*0.95);
  ctx.strokeStyle = red; ctx.lineWidth = 2; ctx.setLineDash([3,3]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Falling highs', w*0.3, h*0.15);
  ctx.fillText('Flat support', w*0.45, h*0.88);
},

/* ─────────── 11 Symmetric Triangle ─────────── */
'symmetric-triangle'(canvas) {
  const s = setupCanvas('symmetricTriangleCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const accent = getColor('--accent3') || '#8a5a00';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  // Upper line (falling)
  ctx.beginPath(); ctx.moveTo(w*0.08,h*0.15); ctx.lineTo(w*0.7,h*0.48);
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  // Lower line (rising)
  ctx.beginPath(); ctx.moveTo(w*0.08,h*0.85); ctx.lineTo(w*0.7,h*0.48);
  ctx.strokeStyle = fg; ctx.stroke();
  // Apex label
  ctx.beginPath(); ctx.arc(w*0.7,h*0.48,3,0,Math.PI*2);
  ctx.fillStyle = accent; ctx.fill();
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Apex', w*0.7, h*0.42);
  ctx.fillText('Lower highs', w*0.3, h*0.12);
  ctx.fillText('Higher lows', w*0.3, h*0.92);
  // Breakout both ways
  ctx.setLineDash([3,3]);
  ctx.beginPath(); ctx.moveTo(w*0.58,h*0.38); ctx.lineTo(w*0.9,h*0.1);
  ctx.strokeStyle = getColor('--accent2')||'#2a7d5f'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w*0.58,h*0.58); ctx.lineTo(w*0.9,h*0.88);
  ctx.strokeStyle = getColor('--accent')||'#2a44b8'; ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = muted; ctx.font = '9px \"IBM Plex Sans\", sans-serif';
  ctx.textAlign = 'left'; ctx.fillText('can break', w*0.7+10, h*0.47); ctx.fillText('either way', w*0.7+10, h*0.47+13);
},

/* ─────────── 12 Rising Wedge ─────────── */
'rising-wedge'(canvas) {
  const s = setupCanvas('risingWedgeCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const red = getColor('--accent') || '#2a44b8';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  // Both lines slope up, converging
  ctx.beginPath(); ctx.moveTo(w*0.08,h*0.8); ctx.lineTo(w*0.7,h*0.2);
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w*0.08,h*0.55); ctx.lineTo(w*0.7,h*0.15);
  ctx.strokeStyle = fg; ctx.stroke();
  // Breakdown
  ctx.beginPath(); ctx.moveTo(w*0.6,h*0.35); ctx.lineTo(w*0.9,h*0.85);
  ctx.strokeStyle = red; ctx.lineWidth = 2; ctx.setLineDash([4,3]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = red; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.textAlign = 'right'; textOver(ctx, 'Bearish breakdown', w*0.78, h*0.78); ctx.textAlign = 'center';
  ctx.fillStyle = muted;
  ctx.fillText('Both lines slope up', w*0.35, h*0.92);
  ctx.fillText('but range narrows', w*0.35, h*0.98);
},

/* ─────────── 13 Falling Wedge ─────────── */
'falling-wedge'(canvas) {
  const s = setupCanvas('fallingWedgeCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const green = getColor('--accent2') || '#2a7d5f';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  ctx.beginPath(); ctx.moveTo(w*0.08,h*0.2); ctx.lineTo(w*0.7,h*0.8);
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w*0.08,h*0.45); ctx.lineTo(w*0.7,h*0.85);
  ctx.strokeStyle = fg; ctx.stroke();
  // Breakout
  ctx.beginPath(); ctx.moveTo(w*0.6,h*0.68); ctx.lineTo(w*0.9,h*0.15);
  ctx.strokeStyle = green; ctx.lineWidth = 2; ctx.setLineDash([4,3]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = green; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  textOver(ctx, 'Bullish breakout', w*0.82, h*0.18);
  ctx.fillStyle = muted;
  ctx.fillText('Both lines slope down', w*0.35, h*0.08);
},

/* ─────────── 14 Broadening Formation ─────────── */
'broadening-formation'(canvas) {
  const s = setupCanvas('broadeningFormationCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  const accent = getColor('--accent3') || '#8a5a00';
  // Diverging lines
  ctx.beginPath(); ctx.moveTo(w*0.3,h*0.45); ctx.lineTo(w*0.92,h*0.05);
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w*0.3,h*0.55); ctx.lineTo(w*0.92,h*0.95);
  ctx.strokeStyle = fg; ctx.stroke();
  // Price zigzag (expanding)
  const zz = [[w*0.3,h*0.5],[w*0.42,h*0.3],[w*0.5,h*0.62],[w*0.6,h*0.2],[w*0.72,h*0.75],[w*0.82,h*0.1],[w*0.9,h*0.88]];
  ctx.beginPath(); zz.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle = accent; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Higher highs', w*0.6, h*0.08);
  ctx.fillText('Lower lows', w*0.6, h*0.95);
  ctx.textAlign = 'left'; ctx.fillText('Swings', 8, h*0.47); ctx.fillText('that widen', 8, h*0.53);
},

/* ─────────── 15 Rectangle ─────────── */
rectangle(canvas) {
  const s = setupCanvas('rectangleCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const fg = getColor('--text') || '#c9c9c9';
  const green = getColor('--accent2') || '#2a7d5f';
  const muted = getColor('--muted') || '#666';
  // Support and resistance
  ctx.beginPath(); ctx.moveTo(w*0.08,h*0.25); ctx.lineTo(w*0.72,h*0.25);
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w*0.08,h*0.75); ctx.lineTo(w*0.72,h*0.75);
  ctx.strokeStyle = fg; ctx.stroke();
  // Fill range
  ctx.fillStyle = fg+'08';
  ctx.fillRect(w*0.08,h*0.25,w*0.64,h*0.5);
  // Price bouncing
  const zz = [[w*0.1,h*0.5],[w*0.18,h*0.27],[w*0.28,h*0.73],[w*0.38,h*0.27],[w*0.48,h*0.73],[w*0.58,h*0.27],[w*0.68,h*0.5]];
  ctx.beginPath(); zz.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle = green; ctx.lineWidth = 1.5; ctx.stroke();
  // Breakout
  ctx.beginPath(); ctx.moveTo(w*0.72,h*0.25); ctx.lineTo(w*0.92,h*0.05);
  ctx.strokeStyle = green; ctx.lineWidth = 2; ctx.setLineDash([3,3]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Resistance', w*0.4, h*0.2);
  ctx.fillText('Support', w*0.4, h*0.83);
},

/* ─────────── 16 Doji ─────────── */
doji(canvas) {
  const s = setupCanvas('dojiCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const fg = getColor('--text'), muted = getColor('--muted');
  const c = candles(ctx, { top: 34, bottom: h - 34, body: Math.min(34, w * .07) });
  [['Standard', .72, .28], ['Long-legged', .95, .05], ['Dragonfly', .5, .08], ['Gravestone', .92, .5]].forEach(([name, hi, lo], i) => {
    const x = w * (.14 + i * .24);
    c.draw(x, [.5, .5, hi, lo], fg);
    caption(ctx, name, x, h - 12, muted);
  });
  caption(ctx, 'Open ≈ close: neither side won', w * .5, 18, fg, 12);
},

/* ─────────── 17 Hammer ─────────── */
hammer(canvas) {
  const s = setupCanvas('hammerCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const fg = getColor('--text'), muted = getColor('--muted');
  const step = Math.min(44, w * .07);
  const c = candles(ctx, { top: 60, bottom: h - 40, body: step * .6 });
  // The same candle, after a fall and after a rise.
  const panel = (mid, name, note, before, last) => {
    const x0 = mid - step * before.length / 2;
    before.forEach((k, i) => c.draw(x0 + i * step, k, muted + '88'));
    c.draw(x0 + before.length * step, last, fg);
    caption(ctx, name, mid, 42, fg, 13);
    caption(ctx, note, mid, h - 14, muted);
  };
  panel(w * .26, 'Hammer', 'after a fall: bullish',
    [[.97, .84], [.86, .72], [.74, .58], [.6, .44]], [.38, .43, .44, .1]);
  panel(w * .74, 'Hanging Man', 'after a rise: bearish',
    [[.12, .27], [.25, .41], [.39, .56], [.54, .71]], [.8, .85, .86, .5]);
  caption(ctx, 'Same shape, different context', w * .5, 16, muted);
},

/* ─────────── 18 Engulfing ─────────── */
engulfing(canvas) {
  const s = setupCanvas('engulfingCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const fg = getColor('--text'), muted = getColor('--muted');
  const step = Math.min(56, w * .09);
  const c = candles(ctx, { top: 46, bottom: h - 34, body: step * .62 });
  const panel = (mid, name, before, pair) => {
    const x0 = mid - step * 1.5;
    before.forEach((k, i) => c.draw(x0 + i * step, k, muted + '88'));
    pair.forEach((k, i) => c.draw(x0 + (i + 2) * step, k));
    caption(ctx, name, mid, 28, fg, 13);
  };
  panel(w * .26, 'Bullish Engulfing', [[.92, .76], [.77, .6]], [[.5, .34], [.24, .66]]);
  panel(w * .74, 'Bearish Engulfing', [[.1, .26], [.25, .42]], [[.52, .68], [.78, .36]]);
  caption(ctx, 'The second body covers the first', w * .5, h - 12, muted);
},

/* ─────────── 19 Morning Star ─────────── */
'morning-star'(canvas) {
  const s = setupCanvas('morningStarCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const fg = getColor('--text'), muted = getColor('--muted');
  const step = Math.min(96, w * .19);
  const c = candles(ctx, { top: 28, bottom: h - 44, body: step * .42 });
  const x = i => w * .5 + (i - 1) * step;
  c.draw(x(0), [.92, .42, .97, .37]); c.draw(x(1), [.24, .28, .34, .14], fg); c.draw(x(2), [.36, .84, .9, .31]);
  caption(ctx, 'Long red', x(0), c.at(.37) + 18, muted, 12);
  caption(ctx, 'Star', x(1), c.at(.14) + 16, fg, 12);
  caption(ctx, 'Long green', x(2), c.at(.31) + 18, muted, 12);
  caption(ctx, '↑ Bullish reversal', w * .5, h - 12, muted);
},

/* ─────────── 20 Evening Star ─────────── */
'evening-star'(canvas) {
  const s = setupCanvas('eveningStarCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const fg = getColor('--text'), muted = getColor('--muted');
  const step = Math.min(96, w * .19);
  const c = candles(ctx, { top: 28, bottom: h - 44, body: step * .42 });
  const x = i => w * .5 + (i - 1) * step;
  c.draw(x(0), [.14, .64, .69, .09]); c.draw(x(1), [.78, .82, .92, .72], fg); c.draw(x(2), [.7, .22, .75, .16]);
  caption(ctx, 'Long green', x(0), c.at(.69) - 8, muted, 12);
  caption(ctx, 'Star', x(1), c.at(.92) - 8, fg, 12);
  caption(ctx, 'Long red', x(2), c.at(.75) - 8, muted, 12);
  caption(ctx, '↓ Bearish reversal', w * .5, h - 12, muted);
},

/* ─────────── 21 Support & Resistance ─────────── */
'support-resistance'(canvas) {
  const s = setupCanvas('supportResistanceCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const green = getColor('--accent2') || '#2a7d5f';
  const red = getColor('--accent') || '#2a44b8';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  // Resistance zone
  ctx.fillStyle = red+'15'; ctx.fillRect(0,h*0.15,w,h*0.12);
  ctx.setLineDash([5,4]); ctx.beginPath(); ctx.moveTo(0,h*0.21); ctx.lineTo(w,h*0.21);
  ctx.strokeStyle = red; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
  // Support zone
  ctx.fillStyle = green+'15'; ctx.fillRect(0,h*0.68,w,h*0.12);
  ctx.setLineDash([5,4]); ctx.beginPath(); ctx.moveTo(0,h*0.74); ctx.lineTo(w,h*0.74);
  ctx.strokeStyle = green; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
  // Price bouncing
  const pts = [[w*0.05,h*0.5],[w*0.12,h*0.22],[w*0.22,h*0.72],[w*0.32,h*0.22],[w*0.42,h*0.72],[w*0.52,h*0.23],[w*0.62,h*0.72],[w*0.72,h*0.23],[w*0.82,h*0.72],[w*0.92,h*0.4]];
  ctx.beginPath(); pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = red; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Resistance (ceiling)', 5, h*0.12);
  ctx.fillStyle = green; ctx.fillText('Support (floor)', 5, h*0.85);
},

/* ─────────── 22 Trendlines ─────────── */
trendlines(canvas) {
  const s = setupCanvas('trendlinesCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const green = getColor('--accent2') || '#2a7d5f';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  // Uptrend — connecting swing lows
  const lows = [[w*0.08,h*0.78],[w*0.3,h*0.58],[w*0.55,h*0.38],[w*0.78,h*0.18]];
  const highs = [[w*0.18,h*0.55],[w*0.42,h*0.35],[w*0.65,h*0.15]];
  // Price zigzag
  const pts = [lows[0],[w*0.18,h*0.55],lows[1],[w*0.42,h*0.35],lows[2],[w*0.65,h*0.15],lows[3]];
  ctx.beginPath(); pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  // Trendline through lows
  ctx.beginPath(); ctx.moveTo(lows[0][0],lows[0][1]); ctx.lineTo(w*0.9,h*0.08);
  ctx.strokeStyle = green; ctx.lineWidth = 2; ctx.stroke();
  // Touch points
  lows.forEach(([x,y]) => {
    ctx.beginPath(); ctx.arc(x,y,4,0,Math.PI*2);
    ctx.fillStyle = green; ctx.fill();
  });
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Trendline connects 3+ swing lows', w*0.5, h-8);
  ctx.fillStyle = green; textOver(ctx, 'Touch points', w*0.85, h*0.3);
},

/* ─────────── 23 Channels ─────────── */
channels(canvas) {
  const s = setupCanvas('channelsCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const green = getColor('--accent2') || '#2a7d5f';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  // Ascending channel
  const offsetY = h*0.25;
  ctx.beginPath(); ctx.moveTo(w*0.05,h*0.85); ctx.lineTo(w*0.95,h*0.25);
  ctx.strokeStyle = green; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w*0.05,h*0.85-offsetY); ctx.lineTo(w*0.95,h*0.25-offsetY);
  ctx.strokeStyle = green; ctx.stroke();
  // Fill channel
  ctx.fillStyle = green+'10';
  ctx.beginPath();
  ctx.moveTo(w*0.05,h*0.85); ctx.lineTo(w*0.95,h*0.25);
  ctx.lineTo(w*0.95,h*0.25-offsetY); ctx.lineTo(w*0.05,h*0.85-offsetY);
  ctx.closePath(); ctx.fill();
  // Price bouncing inside
  const pts = [[w*0.1,h*0.8],[w*0.22,h*0.56],[w*0.32,h*0.72],[w*0.45,h*0.42],[w*0.55,h*0.58],[w*0.68,h*0.32],[w*0.78,h*0.48],[w*0.88,h*0.22]];
  ctx.beginPath(); pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Ascending channel — parallel trendlines', w*0.5, h-6);
},

/* ─────────── 24 Gaps ─────────── */
gaps(canvas) {
  const s = setupCanvas('gapsCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const fg = getColor('--text'), muted = getColor('--muted'), mark = getColor('--c-orange');
  const wide = w * .25, step = wide / 7;
  const c = candles(ctx, { top: 38, bottom: h - 46, body: step * .62 });
  // Three candles, the gap, three candles: where it falls gives it its name.
  [['Common', 'soon filled', [[.42, .5], [.5, .43], [.43, .5]], [[.66, .6], [.6, .5], [.51, .42]]],
   ['Breakaway', 'starts a move', [[.22, .28], [.28, .21], [.21, .28]], [[.42, .54], [.53, .66], [.65, .78]]],
   ['Runaway', 'mid-move', [[.06, .18], [.17, .29], [.28, .4]], [[.54, .66], [.65, .77], [.76, .88]]],
   ['Exhaustion', 'the last push', [[.22, .36], [.35, .49], [.48, .62]], [[.76, .84], [.84, .66], [.66, .44]]]
  ].forEach(([name, note, before, after], i) => {
    const x0 = i * wide + step, at = k => x0 + k * step;
    const low = Math.max(...before[2]) + .03, high = Math.min(...after[0]) - .03;
    ctx.fillStyle = mark + '44';
    ctx.fillRect(at(1.6), c.at(high), step * 1.8, c.at(low) - c.at(high));
    before.concat(after).forEach((k, j) => c.draw(at(j), k));
    caption(ctx, name, at(2.5), h - 28, fg, w < 420 ? 11 : 12);
    caption(ctx, note, at(2.5), h - 12, muted, w < 420 ? 10 : 11);
  });
  caption(ctx, 'Four gaps: where each one falls gives it its name', w * .5, 18, muted, w < 420 ? 10 : 11);
},

/* ─────────── 25 Cup & Handle ─────────── */
'cup-and-handle'(canvas) {
  const s = setupCanvas('cupAndHandleCanvas'); if (!s) return;
  const { ctx, w, h } = s;
  const green = getColor('--accent2') || '#2a7d5f';
  const fg = getColor('--text') || '#c9c9c9';
  const muted = getColor('--muted') || '#666';
  // Cup (U-shape)
  ctx.beginPath();
  ctx.moveTo(w*0.05, h*0.2);
  ctx.bezierCurveTo(w*0.12, h*0.5, w*0.2, h*0.82, w*0.4, h*0.82);
  ctx.bezierCurveTo(w*0.6, h*0.82, w*0.68, h*0.5, w*0.72, h*0.22);
  ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.stroke();
  // Handle (small dip)
  ctx.beginPath();
  ctx.moveTo(w*0.72, h*0.22);
  ctx.bezierCurveTo(w*0.76, h*0.35, w*0.8, h*0.38, w*0.83, h*0.28);
  ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.stroke();
  // Breakout
  ctx.beginPath(); ctx.moveTo(w*0.83, h*0.28); ctx.lineTo(w*0.95, h*0.05);
  ctx.strokeStyle = green; ctx.lineWidth = 2; ctx.setLineDash([4,3]); ctx.stroke(); ctx.setLineDash([]);
  // Neckline
  ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(w*0.02,h*0.2); ctx.lineTo(w*0.88,h*0.2);
  ctx.strokeStyle = muted; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
  // Cup depth arrow
  ctx.beginPath(); ctx.moveTo(w*0.4,h*0.2); ctx.lineTo(w*0.4,h*0.82);
  ctx.strokeStyle = green+'60'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = muted; ctx.font = '10px \"IBM Plex Sans\", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Cup', w*0.35, h*0.55);
  ctx.fillText('Handle', w*0.78, h*0.45);
  ctx.fillStyle = green; ctx.textAlign = 'right'; textOver(ctx, 'Breakout ↑', w*0.88, h*0.09); ctx.textAlign = 'center';
  ctx.fillStyle = muted; ctx.font = '9px \"IBM Plex Sans\", sans-serif';
  ctx.fillText('Target = breakout + cup depth', w*0.5, h-6);
},
};
