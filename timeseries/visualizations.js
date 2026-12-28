/* ═══════════════════════════════════════════════════════════════
   Timeseries Engineering — Canvas Visualizations
   25 interactive drawings, one per topic
   ═══════════════════════════════════════════════════════════════ */

const DPR = window.devicePixelRatio || 1;
function getCSS(v){ return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
// A label that may lie across a line or a dot: the ground is cleared around its letters
function textOver(ctx, text, x, y) {
  ctx.save();
  ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = getCSS('--bg');
  ctx.strokeText(text, x, y);
  ctx.restore();
  ctx.fillText(text, x, y);
}
function lerp(a,b,t){ return a + (b - a) * t; }

function setupCanvas(id){
  const c = document.getElementById(id); if(!c) return null;
  // Cache the base logical height once — c.height *= DPR writes back to the
  // height attribute, so a later redraw would re-read the scaled value and
  // compound it, doubling the canvas each time. Reading the cached value
  // keeps redraws stable.
  if (c.dataset.baseH === undefined) c.dataset.baseH = String(parseInt(c.getAttribute('height')) || c.height || 240);
  const baseH = parseInt(c.dataset.baseH);
  const r = c.parentElement.getBoundingClientRect();
  // A hidden topic measures 0 wide; writing that back pins style.width to 0px,
  // which the canvas never recovers from. Bail and let the caller retry.
  if (r.width < 1) return null;
  c.width = r.width * DPR; c.height = baseH * DPR;
  c.style.width = r.width + 'px';
  const ctx = c.getContext('2d');
  ctx.scale(DPR, DPR);
  return { c, ctx, w: r.width, h: baseH };
}

/* Seeded PRNG for reproducible randomness */
let _seed = 42;
function srand(s){ _seed = s; }
function rand(){ _seed = (_seed * 16807 + 0) % 2147483647; return (_seed & 0x7fffffff) / 0x7fffffff; }
function randN(){ return (rand() + rand() + rand() - 1.5) * 2; } // approx normal

function colors(){
  return {
    fg: getCSS('--text') || '#eeeeee',
    mt: getCSS('--muted') || '#888888',
    ac: getCSS('--accent') || '#4fc3f7',
    ac2: getCSS('--accent2') || '#81c784',
    bg: getCSS('--bg') || '#111111',
    br: getCSS('--border') || '#333333',
  };
}

/* Draw axes helper */
function drawAxes(ctx, w, h, pad, col) {
  ctx.strokeStyle = col.br; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(pad, pad); ctx.lineTo(pad, h - pad); ctx.lineTo(w - pad, h - pad); ctx.stroke();
}

function line(ctx, pts, color, width = 1.5, dash = []) {
  ctx.beginPath(); pts.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
}
/* Names in the colour of what they name, in a row */
function legend(ctx, x, y, items) {
  ctx.font = '10px monospace'; ctx.textAlign = 'left';
  // on a phone the letters shrink until the row fits
  const room = ctx.canvas.width / DPR - x - 6, wide = items.reduce((a, [text]) => a + ctx.measureText(text).width + 16, -16);
  if(wide > room) ctx.font = Math.max(7.5, 10 * room / wide) + 'px monospace';
  items.forEach(([text, color]) => { ctx.fillStyle = color; ctx.fillText(text, x, y); x += ctx.measureText(text).width + 16; });
}
/* AR and MA side by side: the series a model makes from random shocks, and
   what one single shock of 10 leaves behind in the steps after it. */
function seriesAndShock(ctx, w, h, seed, model, title, ending) {
  const col = colors(), pad = 30, n = 200, split = h*0.6;
  ctx.clearRect(0, 0, w, h);
  srand(seed);
  const y = model(Array.from({length: n}, () => randN()*10)), top = Math.max(30, ...y.map(Math.abs)), mid = (pad + split)/2;
  line(ctx, [[pad, mid], [w - pad, mid]], col.br, 1);
  line(ctx, y.map((v,i) => [pad + i*(w - 2*pad)/n, mid - v/top*(split - pad)/2]), col.ac, 1.5);
  const STEPS = 12, after = model([10, ...Array(STEPS).fill(0)]), down = after.some(v => v < -0.05), zero = split + (h - split)*(down ? 0.47 : 0.68), unit = (h - split)*(down ? 0.025 : 0.045), step = (w - 2*pad)/(STEPS + 1);
  line(ctx, [[pad, zero], [w - pad, zero]], col.br, 1);
  ctx.textAlign = 'center'; ctx.font = (step < 26 ? 8 : 10) + 'px monospace';
  after.forEach((v,i) => {
    const x = pad + (i + 0.5)*step;
    ctx.fillStyle = i ? col.ac : getCSS('--c-orange'); ctx.fillRect(x - step*0.3, Math.min(zero, zero - v*unit), step*0.6, Math.max(Math.abs(v*unit), 0.5));
    if(Math.abs(v) >= 0.05){ ctx.fillStyle = col.mt; ctx.fillText((v < 0 ? '−' : '') + Math.abs(v).toFixed(1).replace('.0', ''), x, v < 0 ? zero - v*unit + 11 : zero - v*unit - 4); }
  });
  ctx.textAlign = 'left'; ctx.fillStyle = col.mt; ctx.font = '11px monospace';
  ctx.fillText(title, pad, pad - 10);
  ctx.font = '10px monospace'; ctx.fillText('A single shock of 10: ' + ending, pad, h - 6, w - 2*pad);
}

/* ── DRAWS object ── */
const DRAWS = {

/* 01 — Stationarity */
'stationarity': function(){
  const s = setupCanvas('stationCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const slider = document.getElementById('stationTrend');
  const disp = document.getElementById('stationTrendV');
  function draw(){
    const trend = (slider ? +slider.value : 0) / 100;
    if(disp) disp.textContent = slider.value;
    ctx.clearRect(0,0,w,h);
    drawAxes(ctx, w, h, pad, col);
    srand(7);
    const n = 200, dx = (w - 2*pad) / n, noise = Array.from({length: n}, randN);
    // the level climbs from the bottom of the picture to the top at full strength
    const level = i => h/2 - trend * (i/n - 0.5) * (h - 2*pad) * 0.75, y = i => level(i) - noise[i] * 17;
    line(ctx, noise.map((_,i) => [pad + i*dx, y(i)]), col.ac, 1.5);
    line(ctx, [[pad, level(0)], [w - pad, level(n)]], col.mt, 1, [4,4]);
    // the average of each half: the same in a stationary series
    const half = [0,1].map(k => { const v = noise.slice(k*100, k*100+100).map((_,i) => y(k*100+i)); return v.reduce((a,b) => a+b, 0) / 100; });
    half.forEach((m,k) => line(ctx, [[pad + k*100*dx + 4, m], [pad + (k+1)*100*dx - 4, m]], getCSS('--c-orange'), 2.5));
    ctx.fillStyle = col.mt; ctx.font = '11px monospace';
    ctx.fillText('t', w - pad + 6, h - pad + 4);
    ctx.fillText(trend > 0 ? 'Not stationary: the level climbs' : 'Stationary', pad + 4, pad - 8);
    ctx.fillStyle = getCSS('--c-orange'); ctx.fillText('Average of each half', pad + 4, h - 10);
  }
  draw();
  if(slider) slider.oninput = draw;
},

/* 02 — Autocorrelation (ACF/PACF) */
'autocorrelation': function(){
  const s = setupCanvas('acfCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const pSlider = document.getElementById('acfP'), qSlider = document.getElementById('acfQ');
  const pDisp = document.getElementById('acfPV'), qDisp = document.getElementById('acfQV');
  function draw(){
    const p = pSlider ? +pSlider.value : 1, q = qSlider ? +qSlider.value : 0;
    if(pDisp) pDisp.textContent = p;
    if(qDisp) qDisp.textContent = q;
    ctx.clearRect(0,0,w,h);
    // AR weights built from partial autocorrelations (Durbin–Levinson), so the series is always stationary
    let phi = [];
    [0.7, 0.35, -0.4, 0.35, 0.3].slice(0, p).forEach(r => { phi = phi.map((f,i) => f - r * phi[phi.length-1-i]).concat(r); });
    const theta = [0.6, 0.5, 0.45, 0.4, 0.4].slice(0, q);
    // weights of past shocks, and from them the exact autocorrelation
    const psi = [1], maxLag = 15;
    for(let j=1;j<600;j++) psi.push((theta[j-1] || 0) + phi.reduce((a,f,k) => a + f * (psi[j-1-k] || 0), 0));
    const cov = k => { let a = 0; for(let j=0;j+k<600;j++) a += psi[j]*psi[j+k]; return a; };
    const acf = Array.from({length: maxLag+1}, (_,k) => cov(k) / cov(0));
    // partial autocorrelation: what lag k adds when the nearer lags are known
    const pacf = [1]; let a = [];
    for(let k=1;k<=maxLag;k++){
      const top = acf[k] - a.reduce((s,f,i) => s + f*acf[k-1-i], 0), bot = 1 - a.reduce((s,f,i) => s + f*acf[i+1], 0), r = top / bot;
      a = a.map((f,i) => f - r * a[a.length-1-i]).concat(r); pacf.push(r);
    }
    const mid = h/2 + 4, H = mid - pad - 8, band = 1.96 / Math.sqrt(200);
    [[pad, acf, col.ac, 'ACF', q && !p ? q : 0], [w/2 + pad*0.5, pacf, col.ac2, 'PACF', p && !q ? p : 0]].forEach(([x0, vals, color, name, cut]) => {
      const W = w/2 - pad*1.5, step = W / maxLag, bw = Math.min(12, step*0.6);
      ctx.fillStyle = col.br; ctx.globalAlpha = 0.45; ctx.fillRect(x0, mid - band*H, W, 2*band*H); ctx.globalAlpha = 1;
      line(ctx, [[x0, mid], [x0 + W, mid]], col.mt, 1);
      ctx.fillStyle = color;
      for(let k=1;k<=maxLag;k++) ctx.fillRect(x0 + (k-0.5)*step - bw/2, Math.min(mid, mid - vals[k]*H), bw, Math.max(0.5, Math.abs(vals[k]*H)));
      ctx.fillStyle = col.mt; ctx.font = '11px monospace'; ctx.textAlign = 'left';
      ctx.fillText(name + (cut ? `: stops after lag ${cut}` : ''), x0, pad - 8, W);
      ctx.font = '9px monospace'; ctx.textAlign = 'center';
      [1,5,10,15].forEach(k => ctx.fillText(k, x0 + (k-0.5)*step, h - 22));
    });
    ctx.textAlign = 'left'; ctx.font = '10px monospace'; ctx.fillStyle = col.mt;
    ctx.fillText(p || q ? `ARMA(${p},${q}). Grey: the noise band for 200 points` : 'Pure noise: nothing at any lag', pad, h - 6, w - 2*pad);
  }
  draw();
  if(pSlider) pSlider.oninput = draw;
  if(qSlider) qSlider.oninput = draw;
},

/* 03 — Decomposition */
'decomposition': function(){
  const s = setupCanvas('decompCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 20;
  const pSlider = document.getElementById('decompPeriod');
  const tSlider = document.getElementById('decompTrend');
  const pDisp = document.getElementById('decompPeriodV');
  const tDisp = document.getElementById('decompTrendV');
  function draw(){
    const period = pSlider ? +pSlider.value : 12;
    const trend = (tSlider ? +tSlider.value : 50) / 100;
    if(pDisp) pDisp.textContent = period;
    if(tDisp) tDisp.textContent = tSlider ? tSlider.value : 50;
    ctx.clearRect(0,0,w,h);
    srand(42);
    const n = 200, dx = (w - 2*pad) / n;
    const rows = 4, rh = (h - pad) / rows;
    const labels = ['Original','Trend','Seasonal','Residual'];
    const clrs = [col.fg, col.ac, col.ac2, col.mt];
    for(let r=0;r<rows;r++){
      const cy = pad + r*rh + rh/2;
      ctx.strokeStyle = col.br; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(pad, cy); ctx.lineTo(w-pad, cy); ctx.stroke();
      ctx.strokeStyle = clrs[r]; ctx.lineWidth = 1.2;
      ctx.beginPath();
      srand(42);
      for(let i=0;i<n;i++){
        const x = pad + i*dx;
        const t_val = trend * (i/n) * rh * 0.4;
        const s_val = Math.sin(2*Math.PI*i/period) * rh * 0.25;
        const noise = randN() * rh * 0.08;
        let y;
        if(r===0) y = cy - t_val - s_val - noise;
        else if(r===1) y = cy - t_val;
        else if(r===2) y = cy - s_val;
        else y = cy - noise;
        i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
      }
      ctx.stroke();
      ctx.fillStyle = col.mt; ctx.font = '10px monospace';
      textOver(ctx, labels[r], pad, cy - rh/2 + 8);
    }
  }
  draw();
  if(pSlider) pSlider.oninput = draw;
  if(tSlider) tSlider.oninput = draw;
},

/* 04 — Differencing */
'differencing': function(){
  const s = setupCanvas('diffCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const slider = document.getElementById('diffD');
  const disp = document.getElementById('diffDV');
  function draw(){
    const d = slider ? +slider.value : 0;
    if(disp) disp.textContent = d;
    ctx.clearRect(0,0,w,h);
    drawAxes(ctx, w, h, pad, col);
    srand(11);
    const n = 150, dx = (w - 2*pad) / n;
    // Generate original with trend
    const orig = [];
    let val = 0;
    for(let i=0;i<n;i++){
      val += 0.3 + randN()*2;
      orig.push(val);
    }
    // Apply differencing
    let data = [...orig];
    for(let dd=0;dd<d;dd++){
      const next = [];
      for(let i=1;i<data.length;i++) next.push(data[i] - data[i-1]);
      data = next;
    }
    // Normalize and draw
    const mn = Math.min(...data), mx = Math.max(...data);
    const range = mx - mn || 1;
    ctx.beginPath(); ctx.strokeStyle = d===0 ? col.ac : col.ac2; ctx.lineWidth = 1.5;
    for(let i=0;i<data.length;i++){
      const x = pad + i * (w - 2*pad) / data.length;
      const y = h - pad - ((data[i] - mn) / range) * (h - 2*pad);
      i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
    }
    ctx.stroke();
    ctx.fillStyle = col.mt; ctx.font = '11px monospace';
    ctx.fillText(d===0 ? 'Original (trending)' : d===1 ? 'First difference (≈ stationary)' : 'Second difference', pad+4, pad-6);
  }
  draw();
  if(slider) slider.oninput = draw;
},

/* 05 — Resampling & Frequency */
'resampling': function(){
  const s = setupCanvas('resampleCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const slider = document.getElementById('resampleFreq');
  const disp = document.getElementById('resampleFreqV');
  const freqLabels = ['1x (raw)','2x down','4x down','8x down','16x down'];
  function draw(){
    const level = slider ? +slider.value : 1;
    if(disp) disp.textContent = freqLabels[level-1] || level+'x';
    ctx.clearRect(0,0,w,h);
    drawAxes(ctx, w, h, pad, col);
    srand(99);
    const n = 200;
    const orig = [];
    for(let i=0;i<n;i++) orig.push(Math.sin(i*0.15)*40 + randN()*15);
    const step = Math.pow(2, level - 1);
    // Draw original faintly
    ctx.strokeStyle = col.br; ctx.lineWidth = 1;
    ctx.beginPath();
    const dx = (w - 2*pad) / n;
    for(let i=0;i<n;i++){
      const x = pad + i*dx, y = h/2 - orig[i];
      i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
    }
    ctx.stroke();
    // Draw resampled
    ctx.strokeStyle = col.ac; ctx.lineWidth = 2;
    ctx.beginPath();
    for(let i=0;i<n;i+=step){
      let avg = 0, cnt = 0;
      for(let j=i;j<Math.min(i+step,n);j++){ avg += orig[j]; cnt++; }
      avg /= cnt;
      const x = pad + (i + step/2) * dx, y = h/2 - avg;
      i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
      ctx.fillStyle = col.ac; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI*2); ctx.fill();
    }
    ctx.stroke();
  }
  draw();
  if(slider) slider.oninput = draw;
},

/* 06 — AR Models */
'ar-models': function(){
  const s = setupCanvas('arCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const phiSlider = document.getElementById('arPhi1'), ordSlider = document.getElementById('arOrder');
  const phiDisp = document.getElementById('arPhi1V'), ordDisp = document.getElementById('arOrderV');
  function draw(){
    const phi1 = (phiSlider ? +phiSlider.value : 70) / 100, order = ordSlider ? +ordSlider.value : 1;
    if(phiDisp) phiDisp.textContent = phi1.toFixed(2);
    if(ordDisp) ordDisp.textContent = order;
    // φ₂ and φ₃ are small enough to keep the series stationary wherever φ₁ stands
    const phi = [phi1, -0.3, 0.2].slice(0, order), names = ['φ₁','φ₂','φ₃'];
    seriesAndShock(ctx, w, h, 3, shocks => { const y = []; shocks.forEach((e,i) => y.push(e + phi.reduce((a,f,k) => a + f*(y[i-1-k] || 0), 0))); return y; },
      `AR(${order}): ` + phi.map((f,i) => names[i] + '=' + f.toFixed(2)).join(' '), 'it fades and never quite stops');
  }
  draw();
  if(phiSlider) phiSlider.oninput = draw;
  if(ordSlider) ordSlider.oninput = draw;
},

/* 07 — MA Models */
'ma-models': function(){
  const s = setupCanvas('maCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const thetaSlider = document.getElementById('maTheta1'), ordSlider = document.getElementById('maOrder');
  const thetaDisp = document.getElementById('maTheta1V'), ordDisp = document.getElementById('maOrderV');
  function draw(){
    const theta1 = (thetaSlider ? +thetaSlider.value : 60) / 100, order = ordSlider ? +ordSlider.value : 1;
    if(thetaDisp) thetaDisp.textContent = theta1.toFixed(2);
    if(ordDisp) ordDisp.textContent = order;
    const theta = [theta1, 0.4, 0.3].slice(0, order), names = ['θ₁','θ₂','θ₃'];
    seriesAndShock(ctx, w, h, 5, shocks => shocks.map((e,i) => e + theta.reduce((a,t,k) => a + t*(shocks[i-1-k] || 0), 0)),
      `MA(${order}): ` + theta.map((t,i) => names[i] + '=' + t.toFixed(2)).join(' '), `gone after ${order} step${order > 1 ? 's' : ''}`);
  }
  draw();
  if(thetaSlider) thetaSlider.oninput = draw;
  if(ordSlider) ordSlider.oninput = draw;
},

/* 08 — ARIMA */
'arima': function(){
  const s = setupCanvas('arimaCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const pS = document.getElementById('arimaP'), dS = document.getElementById('arimaD'), qS = document.getElementById('arimaQ');
  const pD = document.getElementById('arimaPV'), dD = document.getElementById('arimaDV'), qD = document.getElementById('arimaQV');
  function draw(){
    const p = pS ? +pS.value : 1, d = dS ? +dS.value : 1, q = qS ? +qS.value : 1;
    if(pD) pD.textContent = p; if(dD) dD.textContent = d; if(qD) qD.textContent = q;
    ctx.clearRect(0,0,w,h);
    drawAxes(ctx, w, h, pad, col);
    srand(17);
    const n = 160, fh = 30;
    // A series from this very model: AR and MA terms on the noise, then d rounds of summing up
    const phi = [0.5, 0.2, -0.15, 0.1].slice(0, p), theta = [0.4, 0.3, 0.2, 0.1].slice(0, q);
    const N = n + fh, e = Array.from({length: N}, (_, i) => { const r = randN(); return i < n ? r : 0; }); // the noise to come: 0 is the best guess
    let vals = [];
    for(let i=0;i<N;i++) vals.push(e[i] + phi.reduce((a,f,k) => a + f*(vals[i-1-k] || 0), 0) + theta.reduce((a,t,k) => a + t*(e[i-1-k] || 0), 0));
    // Forecast variance: the sum of the squared weights that a past shock has in the series
    let psi = [];
    for(let i=0;i<fh;i++) psi.push(i === 0 ? 1 : (theta[i-1] || 0) + phi.reduce((a,f,k) => a + f*(psi[i-1-k] || 0), 0));
    for(let k=0;k<d;k++){ let a = 0, b = 0; vals = vals.map(x => a += x); psi = psi.map(x => b += x); }
    const sd = Math.sqrt(e.reduce((a,x) => a + x*x, 0) / n);
    let sum = 0; const half = psi.map(x => 1.96 * sd * Math.sqrt(sum += x*x));
    const lo = Math.min(...vals, ...half.map((s,i) => vals[n+i] - s)), hi = Math.max(...vals, ...half.map((s,i) => vals[n+i] + s));
    const dx = (w - 2*pad) / N, X = i => pad + i*dx, Y = v => h - pad - (v - lo) / (hi - lo) * (h - 2*pad);
    const line = (from, to, color) => { ctx.beginPath(); ctx.strokeStyle = color; for(let i=from;i<to;i++) ctx.lineTo(X(i), Y(vals[i])); ctx.stroke(); };
    // 95% interval
    ctx.fillStyle = col.ac + '33'; ctx.beginPath(); ctx.moveTo(X(n-1), Y(vals[n-1]));
    half.forEach((s,i) => ctx.lineTo(X(n+i), Y(vals[n+i] + s)));
    half.map((s,i) => [X(n+i), Y(vals[n+i] - s)]).reverse().forEach(pt => ctx.lineTo(...pt));
    ctx.fill();
    ctx.lineWidth = 1.5; line(0, n, col.fg); ctx.lineWidth = 2; line(n-1, N, col.ac);
    ctx.fillStyle = col.mt; ctx.font = '11px monospace';
    ctx.fillText(`ARIMA(${p},${d},${q})`, pad+4, pad-6);
    ctx.textAlign = 'right'; ctx.fillText('Forecast, 95% interval', w - pad, pad - 6); ctx.textAlign = 'left';
  }
  draw();
  [pS,dS,qS].forEach(s => { if(s) s.oninput = draw; });
},

/* 09 — SARIMA */
'sarima': function(){
  const s = setupCanvas('sarimaCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const mS = document.getElementById('sarimaM');
  const sS = document.getElementById('sarimaS');
  const mD = document.getElementById('sarimaMV');
  const sD = document.getElementById('sarimaSV');
  function draw(){
    const m = mS ? +mS.value : 12;
    const str = (sS ? +sS.value : 60) / 100;
    if(mD) mD.textContent = m; if(sD) sD.textContent = sS ? sS.value : 60;
    ctx.clearRect(0,0,w,h);
    drawAxes(ctx, w, h, pad, col);
    srand(21);
    const n = 200, dx = (w - 2*pad) / n;
    ctx.beginPath(); ctx.strokeStyle = col.ac; ctx.lineWidth = 1.5;
    let v = 0;
    for(let i=0;i<n;i++){
      const seasonal = Math.sin(2*Math.PI*i/m) * str * 40;
      const trend = i * 0.1;
      const noise = randN() * 8;
      v = trend + seasonal + noise;
      const x = pad + i*dx, y = h/2 - v;
      i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
    }
    ctx.stroke();
    ctx.fillStyle = col.mt; ctx.font = '11px monospace';
    ctx.fillText(`Period m=${m}, seasonal strength=${(str*100).toFixed(0)}%`, pad+4, pad-6);
  }
  draw();
  if(mS) mS.oninput = draw;
  if(sS) sS.oninput = draw;
},

/* 10 — Exponential Smoothing */
'exponential-smoothing': function(){
  const s = setupCanvas('etsCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const slider = document.getElementById('etsAlpha');
  const disp = document.getElementById('etsAlphaV');
  function draw(){
    const alpha = (slider ? +slider.value : 30) / 100;
    if(disp) disp.textContent = alpha.toFixed(2);
    ctx.clearRect(0,0,w,h);
    drawAxes(ctx, w, h, pad, col);
    srand(33);
    const n = 150, dx = (w - 2*pad) / n;
    const orig = [];
    for(let i=0;i<n;i++) orig.push(Math.sin(i*0.1)*30 + randN()*20);
    // Draw original
    ctx.beginPath(); ctx.strokeStyle = col.fg + '44'; ctx.lineWidth = 1;
    for(let i=0;i<n;i++){ const x=pad+i*dx, y=h/2-orig[i]; i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }
    ctx.stroke();
    // Smoothed
    ctx.beginPath(); ctx.strokeStyle = col.ac; ctx.lineWidth = 2;
    let sm = orig[0];
    for(let i=0;i<n;i++){
      sm = alpha * orig[i] + (1 - alpha) * sm;
      const x = pad + i*dx, y = h/2 - sm;
      i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
    }
    ctx.stroke();
    ctx.fillStyle = col.mt; ctx.font = '11px monospace';
    ctx.fillText(`α = ${alpha.toFixed(2)}`, pad + 4, pad - 6);
  }
  draw();
  if(slider) slider.oninput = draw;
},

/* 11 — Prophet */
'prophet': function(){
  const s = setupCanvas('prophetCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 20;
  srand(55);
  const n = 200, dx = (w - 2*pad) / n;
  const rows = 3, rh = (h - pad) / rows;
  const labels = ['Trend + Changepoints','Weekly Seasonality','Combined Forecast'];
  const clrs = [col.ac, col.ac2, col.fg];
  // changepoint at 100
  for(let r=0;r<rows;r++){
    const cy = pad + r*rh + rh/2;
    ctx.fillStyle = col.mt; ctx.font = '9px monospace';
    ctx.fillText(labels[r], pad, cy - rh/2 + 10);
    ctx.strokeStyle = col.br; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(pad, cy); ctx.lineTo(w-pad, cy); ctx.stroke();
    ctx.strokeStyle = clrs[r]; ctx.lineWidth = 1.3;
    ctx.beginPath();
    srand(55);
    for(let i=0;i<n;i++){
      const x = pad + i*dx;
      const trend = i < 100 ? i*0.15 : 15 + (i-100)*0.05;
      const season = Math.sin(2*Math.PI*i/7)*rh*0.15;
      const noise = randN() * rh * 0.05;
      let y;
      if(r===0) y = cy - trend * rh * 0.012;
      else if(r===1) y = cy - season;
      else y = cy - trend * rh * 0.012 - season - noise;
      i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  // mark changepoint
  ctx.setLineDash([4,4]); ctx.strokeStyle = getCSS('--c-red'); ctx.lineWidth = 1;
  const cpX = pad + 100*dx;
  ctx.beginPath(); ctx.moveTo(cpX, pad); ctx.lineTo(cpX, h - pad); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = getCSS('--c-red'); ctx.font = '9px monospace'; ctx.fillText('changepoint', cpX + 4, pad + 12);
},

/* 12 — State-Space / Kalman */
'state-space': function(){
  const s = setupCanvas('kalmanCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const qSlider = document.getElementById('kalmanQ'), rSlider = document.getElementById('kalmanR');
  const qDisp = document.getElementById('kalmanQV'), rDisp = document.getElementById('kalmanRV');
  function draw(){
    const q = qSlider ? +qSlider.value : 20, r = rSlider ? +rSlider.value : 50;
    if(qDisp) qDisp.textContent = q;
    if(rDisp) rDisp.textContent = r;
    ctx.clearRect(0,0,w,h);
    drawAxes(ctx, w, h, pad, col);
    // Local level: the hidden state takes a random step of size q, each reading misses it by about r
    srand(13);
    const n = 150, dx = (w - 2*pad) / n, truth = []; let state = 0;
    for(let i=0;i<n;i++) truth.push(state += randN()*q);
    srand(77);
    const obs = truth.map(v => v + randN()*r);
    // The Kalman filter, told those same two variances
    let x = obs[0], P = r*r, K = 0;
    const filtered = obs.map((y,i) => { if(i){ P += q*q; K = P / (P + r*r); x += K*(y - x); P *= 1 - K; } return x; });
    const all = [...obs, ...truth], mn = Math.min(...all), mx = Math.max(...all);
    const X = i => pad + i*dx, Y = v => pad + 6 + (1 - (v-mn)/(mx-mn)) * (h - 2*pad - 10);
    ctx.fillStyle = col.mt; ctx.globalAlpha = 0.6;
    obs.forEach((v,i) => { ctx.beginPath(); ctx.arc(X(i), Y(v), 2, 0, Math.PI*2); ctx.fill(); });
    ctx.globalAlpha = 1;
    line(ctx, truth.map((v,i) => [X(i), Y(v)]), getCSS('--c-orange'), 1.5, [4,3]);
    line(ctx, filtered.map((v,i) => [X(i), Y(v)]), col.ac, 2);
    const miss = a => Math.sqrt(a.reduce((t,v,i) => t + (v - truth[i])**2, 0) / n).toFixed(0);
    legend(ctx, pad, pad - 10, [['Readings', col.mt], ['True state', getCSS('--c-orange')], ['Filter', col.ac]]);
    ctx.fillStyle = col.mt; ctx.font = '10px monospace';
    ctx.fillText(w < 480 ? `Error: readings ${miss(obs)}, filter ${miss(filtered)}` : `Moves ${Math.round(K*100)}% of the way to each reading. Typical error: readings ${miss(obs)}, filter ${miss(filtered)}`, pad, h - 10, w - 2*pad);
  }
  draw();
  if(qSlider) qSlider.oninput = draw;
  if(rSlider) rSlider.oninput = draw;
},

/* 13 — GARCH */
'garch': function(){
  const s = setupCanvas('garchCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const aSlider = document.getElementById('garchA'), bSlider = document.getElementById('garchB');
  const aDisp = document.getElementById('garchAV'), bDisp = document.getElementById('garchBV');
  function draw(){
    const alpha = (aSlider ? +aSlider.value : 10) / 100, beta = (bSlider ? +bSlider.value : 85) / 100, sum = alpha + beta;
    if(aDisp) aDisp.textContent = alpha.toFixed(2);
    if(bDisp) bDisp.textContent = beta.toFixed(2);
    ctx.clearRect(0,0,w,h);
    srand(7);
    const n = 300, dx = (w - 2*pad) / n;
    // ω is set so that the long-run variance is 1. With α + β at 1 or more there is no long-run level to return to
    const settles = sum < 0.9999, omega = settles ? 1 - sum : 0.01;
    let v = 1; const returns = [], vols = [];
    for(let i=0;i<n;i++){ const e = randN() * Math.sqrt(v); returns.push(e); vols.push(Math.sqrt(v)); v = omega + alpha*e*e + beta*v; }
    const top = Math.max(3.5, ...returns.map(Math.abs)) * 1.05, mid = h/2, Y = r => mid - r / top * (h/2 - pad);
    ctx.save(); ctx.beginPath(); ctx.rect(pad, pad, w - 2*pad, h - 2*pad); ctx.clip();
    line(ctx, [[pad, mid], [w - pad, mid]], col.br, 0.5);
    ctx.strokeStyle = col.mt; ctx.lineWidth = 1;
    returns.forEach((r,i) => { ctx.beginPath(); ctx.moveTo(pad+i*dx, mid); ctx.lineTo(pad+i*dx, Y(r)); ctx.stroke(); });
    [1,-1].forEach(k => line(ctx, vols.map((q,i) => [pad+i*dx, Y(2*k*q)]), col.ac, 1.5));
    ctx.restore();
    legend(ctx, pad, pad - 10, [['Daily move', col.mt], ['±2σ expected that morning', col.ac]]);
    ctx.fillStyle = col.mt; ctx.font = '10px monospace';
    ctx.fillText(settles ? `α + β = ${sum.toFixed(2)}: half of a shock is gone after ${(Math.log(0.5)/Math.log(sum)).toFixed(1)} days` : `α + β = ${sum.toFixed(2)}: no long-run level to return to (scale: ±${Math.round(top).toLocaleString('en-US')})`, pad, h - 10, w - 2*pad);
  }
  draw();
  if(aSlider) aSlider.oninput = draw;
  if(bSlider) bSlider.oninput = draw;
},

/* 14 — VAR Models */
'var-models': function(){
  const s = setupCanvas('varCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30, STEPS = 12;
  // A made-up VAR(1): oil follows its own past, petrol its own and that of oil
  const next = ([oil, petrol]) => [0.7*oil, 0.4*oil + 0.4*petrol];
  const colors2 = [col.ac, getCSS('--c-orange')];
  [['Oil jumps by 10', [10,0]], ['Petrol jumps by 10', [0,10]]].forEach(([title, start], k) => {
    const x0 = k*w/2 + pad, W = w/2 - pad*1.4, X = i => x0 + i/STEPS*W, Y = v => h - 46 - v/10*(h - 46 - 44);
    const path = [start]; for(let i=0;i<STEPS;i++) path.push(next(path[i]));
    ctx.font = '9px monospace'; ctx.fillStyle = col.mt; ctx.textAlign = 'right';
    [0,5,10].forEach(v => { line(ctx, [[x0, Y(v)], [x0+W, Y(v)]], col.br, v ? 0.5 : 1); ctx.fillText(v, x0 - 5, Y(v) + 3); });
    ctx.textAlign = 'center'; [0,4,8,12].forEach(i => ctx.fillText(i, X(i), h - 32));
    [0,1].forEach(j => {
      line(ctx, path.map((p,i) => [X(i), Y(p[j])]), colors2[j], 1.8);
      ctx.fillStyle = colors2[j]; path.forEach((p,i) => { ctx.beginPath(); ctx.arc(X(i), Y(p[j]), 2.2, 0, Math.PI*2); ctx.fill(); });
    });
    ctx.fillStyle = col.fg; ctx.font = '11px monospace'; ctx.textAlign = 'left'; ctx.fillText(title, x0, 18);
  });
  legend(ctx, pad, h - 10, [['Oil', colors2[0]], ['Petrol', colors2[1]]]);
  ctx.fillStyle = col.mt; ctx.font = '10px monospace'; ctx.textAlign = 'right'; ctx.fillText('weeks after the jump', w - pad*0.4, h - 10); ctx.textAlign = 'left';
},

/* 15 — Changepoint Detection */
'changepoint-detection': function(){
  const s = setupCanvas('cpCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const slider = document.getElementById('cpSens'), disp = document.getElementById('cpSensV');
  srand(31);
  const n = 200, real = [60, 120, 160], means = [0, 25, -10, 30];
  const vals = Array.from({length: n}, (_,i) => means[real.filter(c => i >= c).length] + randN()*12);
  // squared error of one average over i … j−1, from running sums
  const S = [0], Q = [0]; vals.forEach((v,i) => { S.push(S[i] + v); Q.push(Q[i] + v*v); });
  const cost = (i,j) => Q[j] - Q[i] - (S[j] - S[i])**2 / (j - i);
  const diffs = vals.slice(1).map((v,i) => Math.abs(v - vals[i])).sort((a,b) => a-b), noise = (diffs[diffs.length >> 1] / 0.954)**2; // variance, from the day-to-day changes
  // the best set of cuts for this penalty: try every place for the last cut before each day
  function segment(penalty){
    const best = [-penalty], from = [0];
    for(let j=1;j<=n;j++){ best[j] = Infinity; for(let i=0;i<j;i++){ const c = best[i] + cost(i,j) + penalty; if(c < best[j]){ best[j] = c; from[j] = i; } } }
    const cuts = []; for(let j=n;j>0;j=from[j]) if(from[j]) cuts.unshift(from[j]);
    return cuts;
  }
  function draw(){
    const sens = slider ? +slider.value : 50, times = 400 * Math.pow(400, -(sens-1)/99);
    if(disp) disp.textContent = sens;
    ctx.clearRect(0,0,w,h);
    drawAxes(ctx, w, h, pad, col);
    const cuts = segment(times * noise), dx = (w - 2*pad) / n, mn = Math.min(...vals), mx = Math.max(...vals);
    const X = i => pad + i*dx, Y = v => pad + 4 + (1 - (v-mn)/(mx-mn)) * (h - 2*pad - 8), red = getCSS('--c-red');
    line(ctx, vals.map((v,i) => [X(i), Y(v)]), col.mt, 1);
    cuts.forEach(c => line(ctx, [[X(c), pad], [X(c), h - pad]], red, 1.5, [4,3]));
    [0, ...cuts].forEach((a,k) => { const b = cuts[k] || n, m = (S[b] - S[a]) / (b - a); line(ctx, [[X(a), Y(m)], [X(b), Y(m)]], col.ac, 2.5); });
    ctx.fillStyle = getCSS('--c-orange'); real.forEach(c => { ctx.beginPath(); ctx.moveTo(X(c), h - pad + 2); ctx.lineTo(X(c) - 4, h - pad + 9); ctx.lineTo(X(c) + 4, h - pad + 9); ctx.fill(); });
    legend(ctx, pad, pad - 10, [[`${cuts.length} change${cuts.length === 1 ? '' : 's'} found`, red], ['▲ the 3 real ones', getCSS('--c-orange')]]);
    ctx.fillStyle = col.mt; ctx.font = '10px monospace';
    ctx.fillText(`A cut must remove ${times < 10 ? times.toFixed(1) : Math.round(times)} × the noise variance to count`, pad, h - 6, w - 2*pad);
  }
  draw();
  if(slider) slider.oninput = draw;
},

/* 16 — RNNs for Time Series */
'rnn-for-ts': function(){
  const s = setupCanvas('rnnCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const steps = 6, gap = (w - 2*pad) / (steps + 1), r = 18;
  const y1 = h * 0.7, y2 = h * 0.3;
  for(let i=0;i<steps;i++){
    const x = pad + (i+1)*gap;
    // input
    ctx.fillStyle = col.ac + '44'; ctx.beginPath(); ctx.arc(x, y1, r, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = col.ac; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y1, r, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = col.fg; ctx.font = '10px monospace'; ctx.textAlign = 'center';
    ctx.fillText(`x${i+1}`, x, y1 + 4);
    // hidden
    ctx.fillStyle = col.ac2 + '44'; ctx.beginPath(); ctx.arc(x, y2, r, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = col.ac2; ctx.beginPath(); ctx.arc(x, y2, r, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = col.fg; ctx.fillText(`h${i+1}`, x, y2 + 4);
    // input → hidden arrow
    ctx.strokeStyle = col.mt; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y1 - r); ctx.lineTo(x, y2 + r); ctx.stroke();
    // recurrent arrow
    if(i < steps - 1){
      const nx = pad + (i+2)*gap;
      ctx.strokeStyle = col.ac2; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x + r, y2); ctx.lineTo(nx - r, y2); ctx.stroke();
      // arrowhead
      ctx.beginPath(); ctx.moveTo(nx-r-6, y2-4); ctx.lineTo(nx-r, y2); ctx.lineTo(nx-r-6, y2+4); ctx.stroke();
    }
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = col.mt; ctx.font = '10px monospace';
  ctx.fillText('Unrolled RNN', pad, pad - 6);
},

/* 17 — LSTM & GRU */
'lstm-for-ts': function(){
  const s = setupCanvas('lstmCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 20;
  // Draw simplified LSTM cell
  const cx = w/2, cy = h/2, bw = 160, bh = 80;
  ctx.strokeStyle = col.ac; ctx.lineWidth = 2;
  ctx.strokeRect(cx - bw/2, cy - bh/2, bw, bh);
  ctx.fillStyle = col.ac + '11'; ctx.fillRect(cx - bw/2, cy - bh/2, bw, bh);
  // Gates
  const gates = [
    { label: 'f', x: cx - 50, desc: 'forget' },
    { label: 'i', x: cx, desc: 'input' },
    { label: 'o', x: cx + 50, desc: 'output' },
  ];
  gates.forEach(g => {
    ctx.fillStyle = col.ac2 + '44'; ctx.beginPath(); ctx.arc(g.x, cy, 14, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = col.ac2; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(g.x, cy, 14, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = col.fg; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
    ctx.fillText(g.label, g.x, cy + 4);
    ctx.fillStyle = col.mt; ctx.font = '9px monospace';
    ctx.fillText(g.desc, g.x, cy + 29);
  });
  // Cell state line
  ctx.strokeStyle = col.ac; ctx.lineWidth = 2; ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(cx - bw/2 - 30, cy - bh/2 + 12); ctx.lineTo(cx + bw/2 + 30, cy - bh/2 + 12); ctx.stroke();
  ctx.fillStyle = col.ac; ctx.font = '10px monospace'; ctx.textAlign = 'center';
  ctx.fillText('cell state →', cx, cy - bh/2 - 8); ctx.textAlign = 'left';
  // h input/output
  ctx.setLineDash([4,3]); ctx.strokeStyle = col.ac2;
  ctx.beginPath(); ctx.moveTo(cx - bw/2 - 30, cy); ctx.lineTo(cx - bw/2, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + bw/2, cy); ctx.lineTo(cx + bw/2 + 30, cy); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = col.ac2; ctx.textAlign = 'right'; ctx.fillText('h(t−1)', cx - bw/2 - 34, cy + 4); ctx.textAlign = 'left';
  ctx.fillText('h(t) →', cx + bw/2 + 34, cy + 4);
  // x input
  ctx.strokeStyle = col.mt; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx, cy + bh/2); ctx.lineTo(cx, cy + bh/2 + 30); ctx.stroke();
  ctx.fillStyle = col.mt; ctx.textAlign = 'center'; ctx.fillText('x(t)', cx, cy + bh/2 + 44);
  ctx.textAlign = 'left';
  ctx.fillStyle = col.mt; ctx.font = '10px monospace';
  ctx.fillText('LSTM Cell', pad, pad);
},

/* 18 — Temporal CNN (TCN) */
'temporal-cnn': function(){
  const s = setupCanvas('tcnCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const lSlider = document.getElementById('tcnLayers'), kSlider = document.getElementById('tcnKernel');
  const lDisp = document.getElementById('tcnLayersV'), kDisp = document.getElementById('tcnKernelV');
  function draw(){
    const layers = lSlider ? +lSlider.value : 4, kernel = kSlider ? +kSlider.value : 3;
    if(lDisp) lDisp.textContent = layers;
    if(kDisp) kDisp.textContent = kernel;
    ctx.clearRect(0,0,w,h);
    const N = w < 480 ? 16 : 24, left = 40, nodeW = (w - left - 14) / N, layerH = (h - 2*pad - 6) / layers, R = Math.min(5, nodeW*0.32);
    const X = i => left + (i + 0.5)*nodeW, Y = l => h - pad - 4 - l*layerH;
    // layer l reads the layer below at steps of 2^(l−1); lit is what the newest output can see
    const lit = Array.from({length: layers+1}, () => new Set()); lit[layers].add(N-1);
    const edges = [];
    for(let l=layers;l>0;l--) for(let i=0;i<N;i++) for(let k=0;k<kernel;k++){
      const j = i - k * 2**(l-1); if(j < 0) continue;
      const on = lit[l].has(i); if(on) lit[l-1].add(j);
      edges.push([l, i, j, on]);
    }
    edges.sort((a,b) => a[3] - b[3]).forEach(([l,i,j,on]) => { ctx.globalAlpha = on ? 0.9 : 0.12; line(ctx, [[X(j), Y(l-1)], [X(i), Y(l)]], on ? col.ac : col.mt, on ? 1.3 : 0.8); });
    ctx.globalAlpha = 1;
    for(let l=0;l<=layers;l++){
      for(let i=0;i<N;i++){ ctx.beginPath(); ctx.arc(X(i), Y(l), R, 0, Math.PI*2); ctx.fillStyle = lit[l].has(i) ? (l === layers ? getCSS('--c-orange') : col.ac) : col.br; ctx.fill(); }
      ctx.fillStyle = col.mt; ctx.font = '9px monospace'; ctx.textAlign = 'left';
      ctx.fillText(l ? 'd=' + 2**(l-1) : 'input', 4, Y(l) + 3);
    }
    const field = 1 + (kernel-1) * (2**layers - 1);
    ctx.font = '11px monospace'; ctx.fillText(`The newest output sees the last ${field} steps` + (field > N ? `, more than the ${N} drawn` : ''), left, pad - 12, w - left - 8);
    ctx.font = '9px monospace'; ctx.textAlign = 'right'; ctx.fillText('now', X(N-1) + R, h - 8); ctx.textAlign = 'left'; ctx.fillText('← earlier', left, h - 8);
  }
  draw();
  if(lSlider) lSlider.oninput = draw;
  if(kSlider) kSlider.oninput = draw;
},

/* 19 — Transformers for Time Series */
'transformers-for-ts': function(){
  const s = setupCanvas('tsfmCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  // Show patches being attended
  const nPatches = 8, patchW = (w - 2*pad) / nPatches, patchH = 30;
  const patchY = h - pad - patchH;
  // Draw patches
  for(let i=0;i<nPatches;i++){
    const x = pad + i * patchW;
    ctx.fillStyle = col.ac + '33'; ctx.fillRect(x+2, patchY, patchW-4, patchH);
    ctx.strokeStyle = col.ac; ctx.lineWidth = 1; ctx.strokeRect(x+2, patchY, patchW-4, patchH);
    ctx.fillStyle = col.fg; ctx.font = '9px monospace'; ctx.textAlign = 'center';
    ctx.fillText(`P${i+1}`, x + patchW/2, patchY + patchH/2 + 3);
  }
  // Attention matrix (upper area)
  const matSize = Math.min(120, (h - 80) * 0.6);
  const matX = (w - matSize) / 2, matY = pad;
  srand(42);
  for(let i=0;i<nPatches;i++){
    for(let j=0;j<nPatches;j++){
      const val = Math.max(0, 1 - Math.abs(i-j)*0.15 - rand()*0.3);
      const cellW = matSize/nPatches, cellH = matSize/nPatches;
      ctx.fillStyle = `rgba(79,195,247,${val * 0.8})`;
      ctx.fillRect(matX + j*cellW, matY + i*cellH, cellW-1, cellH-1);
    }
  }
  ctx.fillStyle = col.mt; ctx.font = '9px monospace'; ctx.textAlign = 'center';
  ctx.fillText('Self-Attention Matrix', w/2, matY + matSize + 14);
  // Arrows from patches to matrix
  ctx.strokeStyle = col.mt + '44'; ctx.lineWidth = 0.8;
  for(let i=0;i<nPatches;i++){
    const px = pad + i*patchW + patchW/2;
    const my = matY + matSize;
    ctx.beginPath(); ctx.moveTo(px, patchY); ctx.lineTo(matX + i*matSize/nPatches + matSize/nPatches/2, my + 20); ctx.stroke();
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = col.mt; ctx.font = '10px monospace';
  ctx.fillText('PatchTST-style temporal attention', pad, pad - 6);
},

/* 20 — N-BEATS & N-HiTS */
'nbeats': function(){
  const s = setupCanvas('nbeatsCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  // Draw block architecture
  const nBlocks = 4, blockH = 50, gap = (w - 24) / nBlocks, blockW = Math.min(110, gap * 0.72);
  const startX = 12 + (gap - blockW) / 2;
  const midY = h / 2;
  for(let i=0;i<nBlocks;i++){
    const x = startX + i * gap;
    // Block box
    ctx.fillStyle = i < 2 ? col.ac + '22' : col.ac2 + '22';
    ctx.fillRect(x, midY - blockH/2, blockW, blockH);
    ctx.strokeStyle = i < 2 ? col.ac : col.ac2;
    ctx.lineWidth = 1.5; ctx.strokeRect(x, midY - blockH/2, blockW, blockH);
    ctx.fillStyle = col.fg; ctx.font = '10px monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Block ${i+1}`, x + blockW/2, midY - 3);
    ctx.fillStyle = col.mt; ctx.font = '9px monospace';
    ctx.fillText(i < 2 ? 'Trend' : 'Seasonal', x + blockW/2, midY + 12);
    // Backward arrow (up)
    ctx.strokeStyle = col.ac + '88'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + blockW*0.3, midY - blockH/2); ctx.lineTo(x + blockW*0.3, midY - blockH/2 - 20); ctx.stroke();
    ctx.fillStyle = col.mt; if(i===0) ctx.fillText('backcast', x + blockW*0.3, midY - blockH/2 - 26);
    // Forward arrow (down)
    ctx.strokeStyle = col.ac2 + '88';
    ctx.beginPath(); ctx.moveTo(x + blockW*0.7, midY + blockH/2); ctx.lineTo(x + blockW*0.7, midY + blockH/2 + 20); ctx.stroke();
    if(i===0){ ctx.fillText('forecast', x + blockW*0.7, midY + blockH/2 + 32); }
    // Residual connection to next
    if(i < nBlocks - 1){
      const nx = startX + (i+1)*gap;
      ctx.strokeStyle = col.fg + '44'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x + blockW, midY); ctx.lineTo(nx, midY); ctx.stroke();
      ctx.fillStyle = col.mt;
      if(i===0) ctx.fillText('residual', (x+blockW+nx)/2 + 4, midY - blockH/2 - 8);
    }
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = col.mt; ctx.font = '10px monospace';
  ctx.fillText('N-BEATS Stack', pad, pad - 6);
},

/* 21 — Feature Engineering */
'feature-engineering': function(){
  const s = setupCanvas('feCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  drawAxes(ctx, w, h, pad, col);
  srand(41);
  const n = 100, dx = (w - 2*pad) / n, y = Array.from({length: n}, (_,i) => Math.sin(i*0.15)*25 + randN()*8 + i*0.1);
  // the seven days before each day, today left out: only what was known when the forecast is made
  const before = i => y.slice(i-7, i), mean = a => a.reduce((p,q) => p+q, 0) / a.length, sd = a => Math.sqrt(mean(a.map(v => (v - mean(a))**2)));
  const X = i => pad + i*dx, days = [...y.keys()].filter(i => i >= 7), Y = v => h*0.42 - v*(h/240);
  line(ctx, y.map((v,i) => [X(i), Y(v)]), col.mt, 1);
  line(ctx, days.map(i => [X(i), Y(mean(before(i)))]), col.ac, 2);
  line(ctx, days.map(i => [X(i), h - pad - sd(before(i))*2.4]), col.ac2, 1.5, [4,3]);
  legend(ctx, pad, pad - 10, [['Series', col.mt], ['Mean of the 7 days before', col.ac], ['Their spread', col.ac2]]);
  ctx.fillStyle = col.mt; ctx.font = '10px monospace'; ctx.fillText('Each becomes a column in the table', pad, h - 10);
},

/* 22 — Cross-Validation for TS */
'cross-validation-ts': function(){
  const s = setupCanvas('tscvCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const fSlider = document.getElementById('tscvFolds'), mSlider = document.getElementById('tscvMode');
  const fDisp = document.getElementById('tscvFoldsV'), mDisp = document.getElementById('tscvModeV');
  function draw(){
    const folds = fSlider ? +fSlider.value : 5, expanding = !mSlider || +mSlider.value === 1;
    if(fDisp) fDisp.textContent = folds;
    if(mDisp) mDisp.textContent = expanding ? 'Expanding' : 'Sliding';
    ctx.clearRect(0,0,w,h);
    // the series in equal blocks: two to begin with, and one to test on in each fold
    const START = 2, blocks = folds + START, left = 58, W = w - left - 12, bw = W / blocks, rowH = (h - 2*pad) / folds, barH = Math.min(24, rowH*0.65);
    for(let f=0;f<folds;f++){
      const y = pad + f*rowH + (rowH - barH)/2;
      for(let b=0;b<blocks;b++){
        const test = b === f + START, train = b < f + START && (expanding || b >= f);
        ctx.fillStyle = test ? getCSS('--c-orange') : train ? col.ac : col.br;
        ctx.globalAlpha = test || train ? 0.75 : 0.35;
        ctx.fillRect(left + b*bw, y, bw - 2, barH);
      }
      ctx.globalAlpha = 1; ctx.fillStyle = col.mt; ctx.font = '10px monospace'; ctx.fillText(`Fold ${f+1}`, 8, y + barH/2 + 3);
    }
    legend(ctx, left, pad - 12, [['Train', col.ac], ['Test', getCSS('--c-orange')], ['Not used', col.mt]]);
    ctx.fillStyle = col.mt; ctx.font = '10px monospace'; ctx.fillText('Time →', left, h - 10);
  }
  draw();
  if(fSlider) fSlider.oninput = draw;
  if(mSlider) mSlider.oninput = draw;
},

/* 23 — Backtesting Forecasts */
'backtesting-forecasts': function(){
  const s = setupCanvas('btCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  // seven years of made-up monthly sales: growth, a season and noise
  srand(77);
  const n = 84, y = Array.from({length: n}, (_,i) => 60 + i*0.5 + 12*Math.sin(i/12*2*Math.PI) + randN()*4), avg = a => a.reduce((p,q) => p+q, 0) / a.length;
  const X = i => pad + i/(n-1)*(w - 2*pad), mn = Math.min(...y) - 4, mx = Math.max(...y) + 4, Y = v => 28 + (1 - (v-mn)/(mx-mn))*(h - 28 - 58);
  line(ctx, y.map((v,i) => [X(i), Y(v)]), col.mt, 1.3);
  const miss = [];
  // stand at four year ends, know only what came before, and forecast the next twelve months:
  // the same month last year plus the growth over the year
  [36,48,60,72].forEach((t,k) => {
    const grow = avg(y.slice(t-12, t)) - avg(y.slice(t-24, t-12)), f = y.slice(t-12, t).map(v => v + grow), e = f.map((v,i) => v - y[t+i]);
    miss.push(...e.map((v,i) => [v, y[t+i]]));
    line(ctx, [[X(t-0.5), 26], [X(t-0.5), h - 46]], col.br, 1, [3,3]);
    line(ctx, f.map((v,i) => [X(t+i), Y(v)]), k % 2 ? getCSS('--c-orange') : col.ac, 2);
    ctx.fillStyle = col.mt; ctx.font = '10px monospace'; ctx.textAlign = 'center';
    ctx.fillText((w < 480 ? '' : 'MAE ') + avg(e.map(Math.abs)).toFixed(1), X(t+5.5), h - 34);
  });
  ctx.textAlign = 'left'; if(w >= 480) ctx.fillText('Miss, year by year:', pad, h - 34); else ctx.fillText('MAE:', pad, h - 34);
  legend(ctx, pad, 14, [['Sales', col.mt], [w < 480 ? 'Forecasts, each made at a dashed line' : 'Forecasts, each from what was known at the dashed line', col.ac]]);
  ctx.fillStyle = col.fg; ctx.font = '11px monospace';
  ctx.fillText(`All 48 months: MAE ${avg(miss.map(m => Math.abs(m[0]))).toFixed(1)}   RMSE ${Math.sqrt(avg(miss.map(m => m[0]**2))).toFixed(1)}   MAPE ${(100*avg(miss.map(m => Math.abs(m[0]/m[1])))).toFixed(1)}%`, pad, h - 12, w - 2*pad);
},

/* 24 — Anomaly Detection */
'anomaly-detection': function(){
  const s = setupCanvas('anomCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30;
  const slider = document.getElementById('anomThresh');
  const disp = document.getElementById('anomThreshV');
  function draw(){
    const thresh = slider ? +slider.value : 2;
    if(disp) disp.textContent = parseFloat(thresh).toFixed(1);
    ctx.clearRect(0,0,w,h);
    drawAxes(ctx, w, h, pad, col);
    srand(53);
    const n = 150, dx = (w - 2*pad) / n;
    const vals = [];
    for(let i=0;i<n;i++){
      let v = Math.sin(i*0.1)*20 + randN()*8;
      if(i===40) v += 50;
      if(i===90) v -= 45;
      if(i===120) v += 35;
      vals.push(v);
    }
    // rolling mean/std
    const win = 20;
    ctx.beginPath(); ctx.strokeStyle = col.fg + '88'; ctx.lineWidth = 1;
    vals.forEach((v,i) => { const x=pad+i*dx, y=h/2-v; i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); });
    ctx.stroke();
    // threshold bands & anomalies
    for(let i=win;i<n;i++){
      let sum=0, sum2=0;
      for(let j=i-win;j<i;j++){ sum+=vals[j]; sum2+=vals[j]*vals[j]; }
      const mean = sum/win, std = Math.sqrt(sum2/win - mean*mean);
      const x = pad+i*dx;
      const z = Math.abs(vals[i] - mean) / (std || 1);
      if(z > thresh){
        ctx.fillStyle = getCSS('--c-red') + '88';
        ctx.beginPath(); ctx.arc(x, h/2 - vals[i], 6, 0, Math.PI*2); ctx.fill();
      }
    }
    ctx.fillStyle = col.mt; ctx.font = '11px monospace';
    ctx.fillText(`Threshold: ${parseFloat(thresh).toFixed(1)}σ`, pad+4, pad-6);
  }
  draw();
  if(slider) slider.oninput = draw;
},

/* 25 — Forecast Ensembles */
'forecast-ensembles': function(){
  const s = setupCanvas('ensembleCanvas'); if(!s) return;
  const {ctx,w,h} = s, col = colors(), pad = 30, H = 12;
  srand(99);
  const y = []; let level = 100, wave = 0;
  for(let i=0;i<170;i++){ level += 0.25 + randN()*0.8; wave = 0.6*wave + randN()*2.2; y.push(level + wave); }
  // three simple forecasts of the next twelve steps, from what is known at t
  const steps = [...Array(H).keys()], K = 30;
  const trend = t => { const v = y.slice(t-K, t), mid = (K-1)/2, m = v.reduce((a,b) => a+b, 0)/K, b = v.reduce((a,q,i) => a + (i-mid)*(q-m), 0) / v.reduce((a,_,i) => a + (i-mid)**2, 0); return steps.map(k => m + b*(K + k - mid)); };
  const smooth = t => { let l = y[0]; for(let i=1;i<t;i++) l += 0.3*(y[i] - l); return steps.map(() => l); };
  const models = [['Last value', t => steps.map(() => y[t-1]), getCSS('--c-red')], ['Trend line', trend, getCSS('--c-green')], ['Smoothing', smooth, getCSS('--c-purple')]];
  models.push(['Average of the three', t => { const f = models.slice(0,3).map(m => m[1](t)); return steps.map(k => (f[0][k] + f[1][k] + f[2][k]) / 3); }, col.ac]);
  // the average miss of each, from every starting point there is room for
  const starts = []; for(let t=60;t+H<=y.length;t++) starts.push(t);
  const mae = models.map(m => starts.reduce((a,t) => a + m[1](t).reduce((p,v,k) => p + Math.abs(v - y[t+k]), 0) / H, 0) / starts.length);
  const T = 120, from = T - 60, right = w < 480 ? 150 : 210, X = i => pad*0.5 + (i - from)/(60 + H - 1)*(w - pad*0.5 - right), shown = y.slice(from, T + H);
  const all = [...shown, ...models.flatMap(m => m[1](T))], mn = Math.min(...all), mx = Math.max(...all), Y = v => 22 + (1 - (v-mn)/(mx-mn))*(h - 22 - 34);
  line(ctx, shown.map((v,i) => [X(from+i), Y(v)]), col.mt, 1.2);
  line(ctx, [[X(T-0.5), 16], [X(T-0.5), h - 28]], col.br, 1, [3,3]);
  models.forEach(([name, f, color], k) => {
    line(ctx, f(T).map((v,i) => [X(T+i), Y(v)]), color, k === 3 ? 3 : 1.5);
    ctx.fillStyle = color; ctx.font = (k === 3 ? 'bold ' : '') + '10px monospace'; ctx.textAlign = 'left';
    ctx.fillText(name, w - right + 12, 46 + k*30); ctx.fillText('misses by ' + mae[k].toFixed(2), w - right + 12, 58 + k*30);
  });
  ctx.fillStyle = col.mt; ctx.font = '10px monospace'; ctx.fillText(`One forecast drawn; the misses are averages from ${starts.length} starting points`, pad*0.5, h - 10, w - pad);
},

}; /* end DRAWS */
