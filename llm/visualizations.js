/* ═══════════════════════════════════════════════════════════════
   LLM Engineering — Interactive Visualizations
   Canvas-based visual engine for every topic
   ═══════════════════════════════════════════════════════════════ */

const DPR = window.devicePixelRatio || 1;
function getCSS(v){ return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
function lerp(a,b,t){ return a+(b-a)*t; }

// The words of a text on lines no wider than max, in the current font.
function wrapText(ctx, text, max){
  const lines = [''];
  text.split(' ').forEach(word => {
    const line = lines[lines.length-1], next = line ? line+' '+word : word;
    if(line && ctx.measureText(next).width > max) lines.push(word); else lines[lines.length-1] = next;
  });
  return lines;
}
// A text cut to max, with an ellipsis.
function clipText(ctx, text, max){
  if(ctx.measureText(text).width <= max) return text;
  while(text && ctx.measureText(text+'…').width > max) text = text.slice(0,-1);
  return text.trimEnd()+'…';
}

function setupCanvas(id){
  const c = document.getElementById(id);
  if(!c) return null;
  // The height stands in the markup: the same at every width, or the lower part
  // of a drawing would be cut away on a phone.
  const { width: w, height: h } = c.getBoundingClientRect();
  if(w < 1 || h < 1) return null;
  c.width = w * DPR;
  c.height = h * DPR;
  const ctx = c.getContext('2d');
  ctx.scale(DPR, DPR);
  return { c, ctx, w, h };
}

/* ── Seeded PRNG ── */
let _seed = 42;
function srand(s){ _seed = s; }
function rand(){ _seed = (_seed * 16807 + 0) % 2147483647; return (_seed & 0x7fffffff) / 0x7fffffff; }
function randN(){ let u=0,v=0; while(!u) u=rand(); v=rand(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }

/* ── Color palette ── */
function colors(){
  return {
    bg: getCSS('--bg'), fg: getCSS('--text'), muted: getCSS('--muted'),
    accent: getCSS('--accent'), accent2: getCSS('--accent2'),
    accent3: getCSS('--accent3'), accent4: getCSS('--accent4'),
    surface: getCSS('--surface'), border: getCSS('--border')
  };
}

/* ── A small byte-level BPE, trained on the words of the page it stands on ── */
const TEXT = new TextEncoder(), UNTEXT = new TextDecoder('utf-8', { fatal: true });
// A text cut as GPT-2 does it, with the space at the front of a word, each piece as a string of bytes.
const bytePieces = text => (text.match(/ ?[\p{L}]+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+/gu) || []).map(p => String.fromCharCode(...TEXT.encode(p)));
const showBytes = t => { try { return UNTEXT.decode(Uint8Array.from(t, c => c.charCodeAt(0))).replace(/ /g, '␣'); } catch { return [...t].map(c => c.charCodeAt(0).toString(16).toUpperCase()).join(' '); } };
function joinPair(parts, a, b){
  const out = [];
  for(let i=0;i<parts.length;i++) if(parts[i] === a && parts[i+1] === b){ out.push(a+b); i++; } else out.push(parts[i]);
  return out;
}
let _bpe = null;
function pageBPE(){
  if(_bpe) return _bpe;
  const count = new Map();
  document.querySelectorAll('p, li, td, .box').forEach(el => bytePieces(' '+el.textContent.replace(/\s+/g, ' ')).forEach(p => count.set(p, (count.get(p) || 0)+1)));
  let words = [...count].map(([p,n]) => [p.split(''), n]);
  const rank = new Map(), learned = [];
  while(learned.length < 400){
    // the pair that most often stands side by side is joined
    const pairs = new Map();
    words.forEach(([w,n]) => { for(let i=0;i+1<w.length;i++){ const k = w[i]+'\u0100'+w[i+1]; pairs.set(k, (pairs.get(k) || 0)+n); } });
    let top = null, most = 1; pairs.forEach((n,k) => { if(n > most){ most = n; top = k; } });
    if(!top) break; // nothing is left that occurs twice
    const [a,b] = top.split('\u0100');
    rank.set(top, learned.length); learned.push(a+b);
    words = words.map(([w,n]) => [w.length > 1 ? joinPair(w, a, b) : w, n]);
  }
  return _bpe = { rank, learned };
}
// A new text is joined in the order the pairs were learned.
function bpeSplit(piece, rank){
  let parts = piece.split('');
  for(;;){
    let first = Infinity, at = null;
    for(let i=0;i+1<parts.length;i++){ const n = rank.get(parts[i]+'\u0100'+parts[i+1]); if(n < first){ first = n; at = i; } }
    if(at === null) return parts;
    parts = joinPair(parts, parts[at], parts[at+1]);
  }
}

/* ═══════════════════════════════════════════════════════════════
   DRAWS — one function per topic
   ═══════════════════════════════════════════════════════════════ */
const DRAWS = {

/* ── 01 Tokenization ── */
'tokenization': function(){
  const s = setupCanvas('tokenCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  const input = document.getElementById('tokenInput')?.value || 'Hello, tokenization!';
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const { rank, learned } = pageBPE();
  const tokens = bytePieces(input).flatMap(p => bpeSplit(p, rank));

  const tokenColors = [C.accent, C.accent2, C.accent3, C.accent4, '#e07020','#5090c0','#a05090','#50a070'];
  ctx.fillStyle = C.fg; ctx.font = '11px "IBM Plex Sans", sans-serif';
  ctx.fillText('Tokens (' + tokens.length + '), with their ids:', 20, 24);
  let x = 20, y = 50;
  tokens.forEach(t => {
    const id = t.length === 1 ? t.charCodeAt(0) : 256 + learned.indexOf(t);
    ctx.font = '15px "IBM Plex Mono", monospace';
    const shown = showBytes(t), tw = Math.max(28, ctx.measureText(shown).width + 16);
    if(x + tw > w - 20){ x = 20; y += 46; }
    // the same token has the same id, and the same colour
    const col = tokenColors[id % tokenColors.length];
    ctx.fillStyle = col + '22'; ctx.strokeStyle = col; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, y - 14, tw, 26, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(shown, x + tw/2, y + 4);
    ctx.fillStyle = C.muted; ctx.font = '9px "IBM Plex Mono", monospace'; ctx.fillText(id, x + tw/2, y + 23);
    ctx.textAlign = 'left';
    x += tw + 6;
  });

  const bytes = new TextEncoder().encode(input).length;
  ctx.fillStyle = C.bg; ctx.fillRect(0, h-42, w, 42);
  ctx.fillStyle = C.muted; ctx.font = '11px "IBM Plex Sans", sans-serif';
  ctx.fillText(`${bytes} bytes → ${tokens.length} tokens (${(bytes / Math.max(1, tokens.length)).toFixed(1)} bytes per token)`, 20, h - 26);
  ctx.fillText(`Learned ${learned.length} joins from the words on this page. ␣ is the space before a word`, 20, h - 10, w - 30);
},

/* ── 02 Token Embeddings ── */
'embeddings': function(){
  const s = setupCanvas('embedCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);

  srand(Date.now() & 0xFFFF);
  // Generate clusters of "tokens" in 2D
  const clusters = [
    { label:'animals', color:C.accent, cx:0.25, cy:0.3 },
    { label:'colors', color:C.accent2, cx:0.7, cy:0.25 },
    { label:'numbers', color:C.accent3, cx:0.5, cy:0.7 },
    { label:'verbs', color:C.accent4, cx:0.2, cy:0.75 },
  ];
  const words = {
    animals: ['cat','dog','fish','bird','horse','bear'],
    colors: ['red','blue','green','yellow','purple','orange'],
    numbers: ['one','two','three','four','five','six'],
    verbs: ['run','jump','eat','sleep','think','write'],
  };

  const pad = 40;
  clusters.forEach(cl => {
    const ws = words[cl.label];
    ws.forEach((word,i) => {
      const angle = (i/ws.length)*Math.PI*2;
      const r = 30 + rand()*25;
      const px = pad + cl.cx*(w-2*pad) + Math.cos(angle)*r;
      const py = pad + cl.cy*(h-2*pad) + Math.sin(angle)*r;
      // Dot
      ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI*2);
      ctx.fillStyle = cl.color; ctx.fill();
      // Label
      ctx.fillStyle = cl.color; ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(word, px, py - 8);
    });
    // The cluster's name, in its own corner of the plot
    ctx.fillStyle = cl.color; ctx.font = '12px "IBM Plex Sans", sans-serif';
    ctx.textAlign = cl.cx < .5 ? 'left' : 'right';
    ctx.fillText(cl.label, cl.cx < .5 ? 12 : w-12, cl.cy < .5 ? 20 : h-10);
  });
  ctx.textAlign = 'left';
  // Axes
  ctx.strokeStyle = C.muted; ctx.lineWidth = 0.5;
  ctx.setLineDash([3,3]);
  ctx.beginPath(); ctx.moveTo(pad,h/2); ctx.lineTo(w-pad,h/2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w/2,pad); ctx.lineTo(w/2,h-pad); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Sans", sans-serif';
  ctx.fillText('dim 1 →', w-80, h/2-6);
  ctx.fillText('dim 2 ↑', w/2+6, h-pad+4);
},

/* ── 03 Positional Encoding ── */
'positional-encoding': function(mode){
  const s = setupCanvas('posEncCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const m = mode || 'sin', sans = '"IBM Plex Sans", sans-serif';
  const title = t => { ctx.fillStyle = C.fg; ctx.font = `13px ${sans}`; ctx.textAlign = 'center'; ctx.fillText(t, w/2, 24, w-16); };
  const note = t => { ctx.fillStyle = C.muted; ctx.font = `11px ${sans}`; ctx.textAlign = 'center'; ctx.fillText(t, w/2, h-10, w-16); ctx.textAlign = 'left'; };

  if(m === 'sin'){
    title('Sinusoidal: every position gets a pattern of its own');
    const pad = 40, pw = w-pad-20, top = 40, ph = h-top-52, positions = 64, dims = 32;
    for(let p=0; p<positions; p++) for(let d=0; d<dims; d++){
      const a = p / Math.pow(10000, 2*Math.floor(d/2)/64), val = d%2 ? Math.cos(a) : Math.sin(a);
      const r = val > 0 ? 200*val : 0, b = val < 0 ? -200*val : 0, g = 40*(1-Math.abs(val));
      ctx.fillStyle = `rgb(${Math.round(r)+40},${Math.round(g)+40},${Math.round(b)+40})`;
      ctx.fillRect(pad+p*pw/positions, top+d*ph/dims, pw/positions+0.5, ph/dims+0.5);
    }
    ctx.fillStyle = C.fg; ctx.font = `11px ${sans}`; ctx.textAlign = 'center';
    ctx.fillText('Position →', pad+pw/2, h-34);
    ctx.save(); ctx.translate(20, top+ph/2); ctx.rotate(-Math.PI/2); ctx.fillText('Dimension →', 0, 0); ctx.restore();
    note('Fast waves at the top, slow ones further down');
  } else if(m === 'rope'){
    title('RoPE: every position turns the numbers a little further');
    // one row per pair of numbers, each with its own speed
    const speeds = [1, 0.4, 0.16], left = 14, n = w < 480 ? 9 : 12, cw = (w-2*left)/n, rowH = (h-108)/3, R = Math.min(cw*0.38, rowH*0.36);
    const pairs = [[1, 3, C.accent], [n-4, n-2, C.accent3]];
    pairs.forEach(([a,b,col]) => [a,b].forEach(p => { ctx.fillStyle = col+'22'; ctx.fillRect(left+p*cw+2, 38, cw-4, h-108+22); }));
    for(let p=0;p<n;p++){
      const cx = left+(p+0.5)*cw, pair = pairs.find(q => q[0] === p || q[1] === p);
      ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText(p, cx, 52);
      speeds.forEach((v,k) => {
        const cy = 60+(k+0.5)*rowH, a = p*v - Math.PI/2;
        ctx.strokeStyle = C.border; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI*2); ctx.stroke();
        ctx.strokeStyle = pair ? pair[2] : C.fg; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx+Math.cos(a)*R, cy+Math.sin(a)*R); ctx.stroke();
      });
    }
    ctx.fillStyle = C.fg; ctx.font = `11px ${sans}`; ctx.textAlign = 'center';
    ctx.fillText(`From ${pairs[0][0]} to ${pairs[0][1]} the top hand turns 115°, and just as much from ${pairs[1][0]} to ${pairs[1][1]}`, w/2, h-28, w-16);
    note('So the angle between two words tells how far apart they are, not where they stand');
  } else {
    title('ALiBi: the further back a word is, the more its score loses');
    const n = 10, sz = Math.min((w-60)/(2*n+1), (h-108)/n), gap = sz, ox = (w-(2*n+1)*sz)/2;
    [[0.5, 'Steep head, m = 1/2'], [0.0625, 'Gentle head, m = 1/16']].forEach(([slope, name], k) => {
      const x0 = ox+k*(n*sz+gap), y0 = 62;
      ctx.fillStyle = C.muted; ctx.font = `11px ${sans}`; ctx.textAlign = 'center'; ctx.fillText(name, x0+n*sz/2, y0-10, n*sz);
      for(let i=0;i<n;i++) for(let j=0;j<n;j++){
        ctx.globalAlpha = j > i ? 0.35 : 1; ctx.fillStyle = j > i ? C.surface : C.border; ctx.fillRect(x0+j*sz, y0+i*sz, sz-1, sz-1);
        // what is left of a weight after the subtraction: e^(−m·distance)
        if(j <= i){ ctx.globalAlpha = Math.exp(-slope*(i-j)); ctx.fillStyle = C.accent; ctx.fillRect(x0+j*sz, y0+i*sz, sz-1, sz-1); }
      }
      ctx.globalAlpha = 1;
    });
    ctx.fillStyle = C.fg; ctx.font = `11px ${sans}`; ctx.textAlign = 'center';
    ctx.fillText('Rows look at columns. Five words back, the steep head keeps 8% of a weight, the gentle one 73%', w/2, h-28, w-16);
    note('Shown: e to the power of −m · distance, the factor on each weight before they are made to sum to 1');
  }
},

/* ── 04 Self-Attention ── */
'self-attention': function(){
  const s = setupCanvas('selfAttnCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const temp = parseFloat(document.getElementById('attnTemp')?.value||1);

  srand(window._attnSeed); // the button draws new scores; the temperature only reshapes them
  const tokens = ['The','cat','sat','on','the','mat','.'];
  const n = tokens.length;
  const pad = 40, sz = Math.min((w-2*pad)/n, (h-pad-60)/n, 36);
  const ox = (w - n*sz)/2, oy = 50;

  // Made-up scores, somewhat higher for words close by
  const weights = tokens.map((_,i) => {
    const row = tokens.map((_,j) => (2 - Math.abs(i-j)*0.3 + (rand()-0.5)*3) / temp);
    const max = Math.max(...row), exp = row.map(v => Math.exp(v-max)), sum = exp.reduce((a,b)=>a+b);
    return exp.map(v => v/sum);
  });

  // Draw heatmap
  for(let i=0;i<n;i++){
    for(let j=0;j<n;j++){
      const v = weights[i][j];
      const r = Math.round(lerp(40,200,v));
      const g = Math.round(lerp(40,80,v));
      const b = Math.round(lerp(60,60,v));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(ox+j*sz, oy+i*sz, sz-1, sz-1);
      // Show value
      if(sz > 20){
        ctx.fillStyle = v > 0.3 ? '#fff' : '#ffffffbb'; // the cells are dark in both themes
        ctx.font = '9px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
        ctx.fillText(v.toFixed(2), ox+j*sz+sz/2, oy+i*sz+sz/2+3);
      }
    }
  }
  // Labels
  ctx.textAlign = 'center'; ctx.font = '11px "IBM Plex Mono", monospace';
  tokens.forEach((t,i) => {
    ctx.fillStyle = C.fg;
    ctx.fillText(t, ox+i*sz+sz/2, oy-6);
    ctx.save(); ctx.translate(ox-6, oy+i*sz+sz/2);
    ctx.rotate(-Math.PI/2); ctx.fillText(t, 0, 0); ctx.restore();
  });
  ctx.fillStyle = C.accent; ctx.font = '11px "IBM Plex Sans", sans-serif';
  ctx.fillText('Each row is one word’s shares of the others, and sums to 1', w/2, h-28, w-12);
  ctx.fillStyle = C.muted;
  ctx.fillText(`Temperature ${temp.toFixed(1)}. No mask here: every word may look at all of them`, w/2, h-11, w-12);
  ctx.textAlign = 'left';
},

/* ── 05 Multi-Head Attention ── */
'multi-head-attention': function(mode){
  const s = setupCanvas('mhaCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const m = mode || 'mha';

  const configs = {
    mha: { qh:8, kvh:8, label:'MHA — 8 Q heads, 8 KV heads' },
    mqa: { qh:8, kvh:1, label:'MQA — 8 Q heads, 1 KV head' },
    gqa: { qh:8, kvh:2, label:'GQA — 8 Q heads, 2 KV groups' },
  };
  const cfg = configs[m];
  const gap = w < 620 ? 5 : 12, boxH = 30, boxW = Math.min(50, (w-20-(cfg.qh-1)*gap)/cfg.qh);
  const totalW = cfg.qh * (boxW + gap) - gap;
  const startX = (w - totalW)/2;
  const qY = 70, kvY = 170;

  // Title
  ctx.fillStyle = C.fg; ctx.font = '13px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(cfg.label, w/2, 28);

  // Draw Q heads
  ctx.font = '10px "IBM Plex Mono", monospace';
  for(let i=0; i<cfg.qh; i++){
    const x = startX + i*(boxW+gap);
    ctx.fillStyle = C.accent + '33'; ctx.strokeStyle = C.accent; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, qY, boxW, boxH, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.accent; ctx.textAlign = 'center';
    ctx.fillText('Q'+i, x+boxW/2, qY+boxH/2+4);
  }
  ctx.fillStyle = C.fg; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Query heads', startX, qY-8);

  // Draw KV heads
  const kvW = m === 'mqa' ? boxW*2 : (m === 'gqa' ? (totalW - (cfg.kvh-1)*gap)/cfg.kvh : boxW);
  const kvStartX = m === 'mqa' ? w/2 - kvW/2 : startX;
  for(let i=0; i<cfg.kvh; i++){
    const x = kvStartX + i*(kvW+gap);
    ctx.fillStyle = C.accent2 + '33'; ctx.strokeStyle = C.accent2; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, kvY, kvW, boxH, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.accent2; ctx.font = '10px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText('K'+i+'/V'+i, x+kvW/2, kvY+boxH/2+4, kvW-6);
  }
  ctx.fillStyle = C.fg; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('KV heads', startX, kvY+boxH+18);

  // Draw connections
  ctx.globalAlpha = 0.4;
  for(let qi=0; qi<cfg.qh; qi++){
    const qx = startX + qi*(boxW+gap) + boxW/2;
    const kvi = m === 'mha' ? qi : (m === 'mqa' ? 0 : Math.floor(qi / (cfg.qh/cfg.kvh)));
    const kvx = kvStartX + kvi*(kvW+gap) + kvW/2;
    ctx.strokeStyle = C.accent3; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(qx, qY+boxH); ctx.lineTo(kvx, kvY); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Memory label
  const kvMem = cfg.kvh;
  ctx.fillStyle = C.muted; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`KV-cache: ${kvMem}/${cfg.qh} of MHA memory (${(kvMem/cfg.qh*100).toFixed(0)}%)`, w/2, h-20);
  ctx.textAlign = 'left';
},

/* ── 06 Feed-Forward Networks ── */
'feed-forward': function(mode){
  const s = setupCanvas('ffnCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const m = mode || 'gelu';

  const pad = 60, pw = w-2*pad, ph = h-2*pad;
  const xMin = -4, xMax = 4;
  const swish = x => x/(1+Math.exp(-x));
  const funcs = {
    relu: [[x => Math.max(0,x), C.accent]],
    gelu: [[x => 0.5*x*(1+Math.tanh(Math.sqrt(2/Math.PI)*(x+0.044715*x*x*x))), C.accent]],
    swish: [[swish, C.accent]],
    // the gate runs along the axis; each curve is one value on its way through it
    swiglu: [[x => swish(x), C.accent, 'value 1'], [x => 0.5*swish(x), C.accent2, 'value ½'], [x => -0.5*swish(x), C.accent3, 'value −½']],
  };

  // Axes
  ctx.strokeStyle = C.muted; ctx.lineWidth = 0.5;
  const zeroX = pad + (-xMin)/(xMax-xMin)*pw;
  const zeroY = pad + ph*0.6;
  ctx.beginPath(); ctx.moveTo(pad,zeroY); ctx.lineTo(w-pad,zeroY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(zeroX,pad); ctx.lineTo(zeroX,h-pad); ctx.stroke();

  // Ticks
  ctx.fillStyle = C.muted; ctx.font = '9px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
  for(let t=xMin; t<=xMax; t++){
    const x = pad+(t-xMin)/(xMax-xMin)*pw;
    ctx.fillText(t, x, zeroY+14);
  }

  // The curves, inside the frame
  (funcs[m] || funcs.gelu).forEach(([fn, col, name]) => {
    ctx.save(); ctx.beginPath(); ctx.rect(0, pad, w, h-pad); ctx.clip();
    ctx.strokeStyle = col; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for(let px=0; px<=pw; px++) ctx.lineTo(pad+px, zeroY - fn(xMin + (px/pw)*(xMax-xMin)) * (ph*0.25));
    ctx.stroke();
    ctx.restore();
    if(name){ ctx.fillStyle = col; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'right'; const top = col === C.accent, at = top ? 1.8 : 4; ctx.fillText(name, zeroX + at/8*pw, zeroY - fn(at)*ph*0.25 + (top ? -8 : 18)); }
  });

  // Label
  const titles = { relu:'ReLU(x) = max(0, x)', gelu:'GELU(x) ≈ 0.5x(1+tanh(...))', swish:'Swish(x) = x·σ(x)', swiglu:'SwiGLU: Swish(gate) × value' };
  ctx.fillStyle = C.fg; ctx.font = '13px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(titles[m], w/2, 30);
  if(m === 'swiglu'){ ctx.fillStyle = C.muted; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.fillText('Gate →  A low gate shuts the value out, a high one lets it through and turns it up', w/2, h-16, w-16); }
  ctx.textAlign = 'left';
},

/* ── 07 Transformer Block ── */
'transformer-block': function(){
  const s = setupCanvas('tfBlockCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);

  const cx = w/2, boxW = 120, boxH = 32;
  const stages = [
    { y:30, label:'Input x', color:C.muted, does:'one vector per token' },
    { y:70, label:'RMSNorm', color:C.accent4, does:'brought to an even size' },
    { y:110, label:'Self-Attention', color:C.accent, does:'tokens take from each other' },
    { y:155, label:'+ Residual', color:C.accent2, does:'the input is added back' },
    { y:195, label:'RMSNorm', color:C.accent4, does:'an even size again' },
    { y:235, label:'FFN (SwiGLU)', color:C.accent3, does:'each token on its own' },
    { y:280, label:'+ Residual', color:C.accent2, does:'added back again' },
    { y:320, label:'Output', color:C.muted, does:'on to the next block' },
  ];
  const step = stepAt['transformer-block'];

  stages.forEach((st,i) => {
    const x = cx - boxW/2;
    // Box
    const active = i === step;
    ctx.fillStyle = st.color + (active ? '55' : '22'); ctx.strokeStyle = st.color; ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.beginPath(); ctx.roundRect(x, st.y, boxW, boxH, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = st.color; ctx.font = (active ? 'bold ' : '')+'11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(st.label, cx, st.y + boxH/2 + 4);
    if(active){ // what it does, to the left of the box
      ctx.fillStyle = C.fg; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'right';
      wrapText(ctx, st.does, Math.min(170, x-20)).forEach((line, k, all) => ctx.fillText(line, x-12, st.y+boxH/2+4+(k-(all.length-1)/2)*14));
    }
    // Arrow down
    if(i < stages.length-1){
      const ny = stages[i+1].y;
      ctx.strokeStyle = C.muted; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx, st.y+boxH); ctx.lineTo(cx, ny); ctx.stroke();
      // arrowhead
      ctx.beginPath(); ctx.moveTo(cx-4, ny-4); ctx.lineTo(cx, ny); ctx.lineTo(cx+4, ny-4); ctx.stroke();
    }
  });

  // Skip connections (residual arcs)
  ctx.strokeStyle = C.accent2; ctx.lineWidth = 1.5; ctx.setLineDash([4,3]);
  // Skip 1: from Input past Attn to +Residual
  ctx.beginPath();
  ctx.moveTo(cx+boxW/2+10, stages[0].y+boxH/2);
  ctx.quadraticCurveTo(cx+boxW/2+40, stages[1].y+boxH, cx+boxW/2+10, stages[3].y+boxH/2);
  ctx.stroke();
  // Skip 2: from +Residual past FFN to +Residual
  ctx.beginPath();
  ctx.moveTo(cx+boxW/2+10, stages[3].y+boxH/2);
  ctx.quadraticCurveTo(cx+boxW/2+40, stages[4].y+boxH, cx+boxW/2+10, stages[6].y+boxH/2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Labels for skip connections
  ctx.fillStyle = C.accent2; ctx.font = '9px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('residual', Math.min(cx+boxW/2+30, w-38), stages[1].y+boxH);
  ctx.fillText('residual', Math.min(cx+boxW/2+30, w-38), stages[4].y+boxH);
  ctx.textAlign = 'left';
},

/* ── 08 Decoder-Only ── */
'decoder-only': function(){
  const s = setupCanvas('decoderCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);

  const tokens = ['The','cat','sat','on','the','mat'];
  const n = tokens.length;
  const sz = 36, pad = 80;
  const ox = (w - n*sz)/2, oy = 54;
  const step = stepAt['decoder-only'], seen = (step ?? n-1)+1; // tokens so far

  // Draw causal mask
  ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = C.fg;
  ctx.fillText('Causal Attention Mask', w/2, 22);

  for(let i=0;i<seen;i++){
    for(let j=0;j<n;j++){
      const canAttend = j <= i;
      ctx.globalAlpha = step === undefined || i === step ? 1 : .45;
      ctx.fillStyle = canAttend ? C.accent2 + '55' : C.accent + '15';
      ctx.fillRect(ox+j*sz, oy+i*sz, sz-2, sz-2);
      ctx.fillStyle = canAttend ? C.accent2 : C.muted + '44';
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.fillText(canAttend ? '✓' : '×', ox+j*sz+sz/2, oy+i*sz+sz/2+4);
    }
  }
  ctx.globalAlpha = 1;
  // Token labels
  ctx.font = '10px "IBM Plex Mono", monospace'; ctx.fillStyle = C.fg;
  tokens.slice(0, seen).forEach((t,i) => {
    ctx.fillText(t, ox+i*sz+sz/2, oy-6);
    ctx.save(); ctx.translate(ox-8, oy+i*sz+sz/2); ctx.rotate(-Math.PI/2);
    ctx.fillText(t, 0, 0); ctx.restore();
  });

  // Autoregressive arrow at bottom
  ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left';
  ctx.textAlign = 'center';
  if(step === undefined) ctx.fillText('✓ can attend to    |    × masked (future tokens)', w/2, oy+n*sz+20);
  else {
    ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif';
    ctx.fillText(`“${tokens.slice(0, seen).join(' ')}”`, w/2, oy+n*sz+20);
    ctx.fillText(tokens[seen] ? `→ the next token: “${tokens[seen]}”` : '→ and so on, one token at a time', w/2, oy+n*sz+38);
  }
  ctx.textAlign = 'left';
},

/* ── 09 KV-Cache ── */
'kv-cache': function(){
  const s = setupCanvas('kvCacheCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const layers = parseInt(document.getElementById('kvLayers')?.value||16);
  const step = window._kvStep;

  const padL = 80, padR = 20, padT = 40, padB = 30;
  const barH = Math.min(16, (h-padT-padB)/layers - 2);
  const maxTokens = 20;

  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`KV-Cache — ${layers} layers, ${step} tokens generated`, w/2, 22);

  for(let l=0; l<layers; l++){
    const y = padT + l*(barH+2);
    // Layer label
    ctx.fillStyle = C.muted; ctx.font = '9px "IBM Plex Mono", monospace'; ctx.textAlign = 'right';
    ctx.fillText('Layer '+l, padL-6, y+barH/2+3);
    // Background bar
    const barW = w - padL - padR;
    ctx.fillStyle = C.surface; ctx.strokeStyle = C.border; ctx.lineWidth = 0.5;
    ctx.fillRect(padL, y, barW, barH); ctx.strokeRect(padL, y, barW, barH);
    // Filled portion (K cache)
    const fillW = (step/maxTokens) * barW;
    ctx.fillStyle = C.accent3 + '66';
    ctx.fillRect(padL, y, fillW, barH/2);
    // V cache
    ctx.fillStyle = C.accent4 + '66';
    ctx.fillRect(padL, y+barH/2, fillW, barH/2);
  }
  // Legend
  ctx.textAlign = 'left'; ctx.font = '10px "IBM Plex Sans", sans-serif';
  ctx.fillStyle = C.accent3; ctx.fillText('■ K cache', padL, h-8);
  ctx.fillStyle = C.accent4; ctx.fillText('■ V cache', padL+68, h-8);
  const mem = (2 * layers * step * 128 * 2 / 1024).toFixed(1);
  ctx.fillStyle = C.muted; ctx.textAlign = 'right';
  ctx.fillText(`~${mem} KB`+(w < 480 ? '' : ' (d_k=128, FP16)'), w-padR, h-8);
  ctx.textAlign = 'left';
},

/* ── 10 Context Windows ── */
'context-windows': function(mode){
  const s = setupCanvas('ctxCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const m = window._ctxMode = mode || window._ctxMode || 'full'; // the slider keeps the pattern
  const n = parseInt(document.getElementById('ctxLen')?.value||32);
  const pad = 50, sz = Math.min((w-2*pad)/n, (h-80)/n, 8);
  const ox = (w-n*sz)/2, oy = 40;

  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  const titles = {full:'Full attention', sliding:'Sliding window of 8', sparse:'Sparse: the last 4, and every 8th'};
  ctx.fillText(titles[m]+`, ${n} tokens`, w/2, 24);

  let active = 0;
  for(let i=0;i<n;i++){
    for(let j=0;j<n;j++){
      const on = j<=i && (m==='full' || (m==='sliding' ? i-j<8 : i-j<4 || j%8===0));
      if(on) active++;
      ctx.fillStyle = on ? C.accent2+'88' : C.surface;
      ctx.fillRect(ox+j*sz, oy+i*sz, sz-(sz>3?0.5:0), sz-(sz>3?0.5:0));
    }
  }
  const all = n*(n+1)/2;
  ctx.fillStyle = C.muted; ctx.font = '11px "IBM Plex Sans", sans-serif';
  ctx.fillText(`${active.toLocaleString('en-US')} comparisons` + (m==='full' ? `. Twice the tokens: ${(2*n*(2*n+1)/2).toLocaleString('en-US')}` : `, ${Math.round(active/all*100)}% of full attention`), w/2, h-12);
  ctx.textAlign = 'left';
},

/* ── 11 Mixture of Experts ── */
'mixture-of-experts': function(){
  const s = setupCanvas('moeCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const nExperts = parseInt(document.getElementById('moeExperts')?.value||8);

  // Token at top
  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Token x', w/2, 30);

  // Router
  ctx.fillStyle = C.accent4+'22'; ctx.strokeStyle = C.accent4; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(w/2-50, 40, 100, 28, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.accent4; ctx.font = '11px "IBM Plex Sans", sans-serif';
  ctx.fillText('Router', w/2, 58);

  // Experts
  const ew = Math.min(60, (w-40)/nExperts-8);
  const totalW = nExperts*(ew+8)-8;
  const exStartX = (w-totalW)/2;
  const eY = 100;
  // Pick top-2 randomly
  srand(window._moeToken||42);
  const weights = Array.from({length:nExperts}, ()=>rand());
  const wSum = weights.reduce((a,b)=>a+b);
  const probs = weights.map(v=>v/wSum);
  const sorted = probs.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v);
  const active = [sorted[0].i, sorted[1].i];

  for(let e=0; e<nExperts; e++){
    const x = exStartX + e*(ew+8);
    const isActive = active.includes(e);
    ctx.fillStyle = isActive ? C.accent2+'33' : C.surface;
    ctx.strokeStyle = isActive ? C.accent2 : C.border;
    ctx.lineWidth = isActive ? 2 : 1;
    ctx.beginPath(); ctx.roundRect(x, eY, ew, 36, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = isActive ? C.accent2 : C.muted;
    ctx.font = '10px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText('E'+e, x+ew/2, eY+16);
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillText((probs[e]*100).toFixed(0)+'%', x+ew/2, eY+28);
    // Line from router
    ctx.strokeStyle = isActive ? C.accent2 : C.border+'44';
    ctx.lineWidth = isActive ? 2 : 0.5;
    ctx.beginPath(); ctx.moveTo(w/2, 68); ctx.lineTo(x+ew/2, eY); ctx.stroke();
  }

  // Output
  ctx.fillStyle = C.fg; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('→ Weighted sum of top-2 expert outputs →', w/2, eY+60);
  ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Sans", sans-serif';
  ctx.fillText(`${nExperts} experts, top-2 active → ${(2/nExperts*100).toFixed(0)}% compute used`, w/2, h-14);
  ctx.textAlign = 'left';
},

/* ── 12 Scaling Laws ── */
'scaling-laws': function(mode){
  const s = setupCanvas('scalingCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  // The fits of Kaplan et al. (2020), with the constants of the paper; loss in nats per token
  const cfg = {
    params: { x:'Weights in the model', K:8.8e13, a:0.076, from:5, to:9, what:'weights' },
    data: { x:'Tokens of text', K:5e13, a:0.095, from:7, to:10, what:'text' },
    compute: { x:'Computing, in petaflop-days', K:3.1e8, a:0.050, from:-3, to:1, what:'computing' },
  }[mode || 'params'];
  const left = 56, right = 24, top = 44, bottom = 66, pw = w-left-right, ph = h-top-bottom;
  const loss = e => Math.pow(cfg.K/Math.pow(10,e), cfg.a), hi = Math.log(6), lo = Math.log(2);
  const X = e => left+(e-cfg.from)/(cfg.to-cfg.from)*pw, Y = v => top+(hi-Math.log(v))/(hi-lo)*ph;

  ctx.font = '10px "IBM Plex Mono", monospace'; ctx.lineWidth = 0.5;
  [2,3,4,5,6].forEach(v => {
    ctx.strokeStyle = C.border; ctx.beginPath(); ctx.moveTo(left,Y(v)); ctx.lineTo(w-right,Y(v)); ctx.stroke();
    ctx.fillStyle = C.muted; ctx.textAlign = 'right'; ctx.fillText(v, left-8, Y(v)+3);
  });
  ctx.textAlign = 'center';
  const tick = e => e >= 9 ? 10**(e-9)+'B' : e >= 6 ? 10**(e-6)+'M' : e >= 3 ? 10**(e-3)+'k' : e >= 0 ? 10**e : (10**e).toFixed(-e);
  for(let e=cfg.from;e<=cfg.to;e++) ctx.fillText(tick(e), X(e), h-bottom+16);

  // Two logarithmic axes: a power law is a straight line
  ctx.strokeStyle = C.accent; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(cfg.from),Y(loss(cfg.from))); ctx.lineTo(X(cfg.to),Y(loss(cfg.to))); ctx.stroke();
  for(let e=cfg.from;e<=cfg.to;e++){
    ctx.fillStyle = C.accent; ctx.beginPath(); ctx.arc(X(e),Y(loss(e)),4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = C.fg; ctx.font = '10px "IBM Plex Mono", monospace'; ctx.fillText(loss(e).toFixed(2), Math.min(X(e)+(e === cfg.from ? 20 : 8), w-20), Y(loss(e))-10);
  }
  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif';
  ctx.fillText(`Ten times the ${cfg.what}, ${Math.round((1-Math.pow(10,-cfg.a))*100)}% lower loss, every time`, w/2, 22, w-16);
  ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.fillText(cfg.x+' →', left+pw/2, h-bottom+34);
  ctx.save(); ctx.translate(16, top+ph/2); ctx.rotate(-Math.PI/2); ctx.fillText('Loss, nats per token', 0, 0); ctx.restore();
  ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Sans", sans-serif';
  ctx.fillText('Fits by Kaplan et al. (2020). Both axes are logarithmic, so a power law is a straight line', w/2, h-10, w-16);
  ctx.textAlign = 'left';
},

/* ── 13 Pre-Training ── */
'pre-training': function(){
  const s = setupCanvas('pretrainCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const step = window._pretrainStep;
  const maxSteps = 200;

  const pad = 60, pw = w-2*pad, ph = h-2*pad;
  // Axes
  ctx.strokeStyle = C.muted; ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(pad,pad); ctx.lineTo(pad,h-pad); ctx.lineTo(w-pad,h-pad); ctx.stroke();
  ctx.fillStyle = C.fg; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Training Steps', w/2, h-10);
  ctx.fillText('Training Loss Curve', w/2, pad-10);
  ctx.save(); ctx.translate(16,h/2); ctx.rotate(-Math.PI/2);
  ctx.fillText('Loss', 0, 0); ctx.restore();

  // Loss curve
  srand(42);
  ctx.strokeStyle = C.accent; ctx.lineWidth = 2;
  ctx.beginPath();
  for(let t=0; t<=Math.min(step,maxSteps); t++){
    const x = pad + (t/maxSteps)*pw;
    const base = 4.5*Math.exp(-t*0.02) + 1.8;
    const noise = (rand()-0.5)*0.15*Math.exp(-t*0.01);
    const y = pad + (1-(base+noise-1.5)/5)*ph;
    if(t===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  ctx.stroke();

  // LR schedule (cosine) - secondary axis
  if(step > 0){
    ctx.strokeStyle = C.accent3+'88'; ctx.lineWidth = 1; ctx.setLineDash([3,3]);
    ctx.beginPath();
    for(let t=0; t<=Math.min(step,maxSteps); t++){
      const x = pad + (t/maxSteps)*pw;
      const warmup = Math.min(1, t/10);
      const cosine = 0.5*(1+Math.cos(Math.PI*t/maxSteps));
      const lr = warmup * cosine;
      const y = pad + (1-lr)*ph;
      if(t===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = C.accent3; ctx.font = '9px "IBM Plex Sans", sans-serif';
    ctx.textAlign = 'right'; ctx.fillText('LR schedule', w-pad, pad+12);
  }
  ctx.textAlign = 'left';
},

/* ── 14 Fine-Tuning ── */
'fine-tuning': function(mode){
  const s = setupCanvas('finetuneCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const m = mode || 'base';

  const pad = 118, pw = w-pad-50, barH = 18, gap = 6, startY = 44;
  // Made-up scores: what the page describes, not a measurement
  const rows = [
    ['Answers the question', 0.25, 0.9, 0.95], ['Keeps the format', 0.2, 0.85, 0.95], ['Declines bad requests', 0.1, 0.8, 0.9], ['Short and clear', 0.3, 0.75, 0.9],
    ['Facts it knows', 0.7, 0.7, 0.45], ['Code', 0.6, 0.6, 0.3], ['Maths', 0.55, 0.55, 0.25], ['Creative writing', 0.6, 0.55, 0.3] ];
  const col = { base:1, sft:2, overfit:3 }[m];
  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText({ base:'Base model: it knows a lot and behaves badly', sft:'After SFT: the behaviour is new, the knowledge the same', overfit:'Trained too hard: it behaves well and has forgotten' }[m], w/2, 24, w-16);

  rows.forEach((row, i) => {
    const y = startY + i*(barH+gap), v = row[col];
    ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(row[0], pad-8, y+barH/2+4, pad-14);
    ctx.fillStyle = C.surface; ctx.fillRect(pad, y, pw, barH);
    ctx.fillStyle = (i < 4 ? C.accent2 : C.accent)+'88'; ctx.fillRect(pad, y, pw*v, barH);
    ctx.fillStyle = C.fg; ctx.font = '10px "IBM Plex Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText((v*100).toFixed(0)+'%', pad+pw*v+6, y+barH/2+4);
    if(col > 1){ ctx.fillStyle = C.fg; ctx.fillRect(pad+pw*row[1]-1, y-2, 2, barH+4); }
  });
  ctx.fillStyle = C.muted; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Made-up scores, to show the pattern' + (col > 1 ? '. The mark is the base model' : ''), w/2, h-14, w-16);
  ctx.textAlign = 'left';
},

/* ── 15 LoRA & QLoRA ── */
'lora-qlora': function(){
  const s = setupCanvas('loraCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const rank = parseInt(document.getElementById('loraRank')?.value||8);
  const alpha = parseInt(document.getElementById('loraAlpha')?.value||16);

  // W₀ + B × A, drawn to one scale: d is S px long, the rank is r.
  const d = 64, sign = 34, thin = rank/d;
  const S = Math.min(170, h-150, (w-24-2*sign)/(2+thin)), r = Math.max(4, S*thin);
  let x = (w - (2*S+r+2*sign))/2;
  const top = 44, mid = top+S/2;
  const matrix = (mx, my, mw, mh, color, name, size) => {
    ctx.fillStyle = color+'44'; ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    ctx.fillRect(mx, my, mw, mh); ctx.strokeRect(mx, my, mw, mh);
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.font = '13px "IBM Plex Sans", sans-serif';
    ctx.fillText(name, mx+mw/2, my-10);
    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.fillText(size, mx+mw/2, my+mh+18);
  };
  const operator = (text, ox) => {
    ctx.fillStyle = C.fg; ctx.textAlign = 'center'; ctx.font = '20px "IBM Plex Sans", sans-serif';
    ctx.fillText(text, ox, mid+7);
  };
  matrix(x, top, S, S, C.muted, 'W₀ (frozen)', `${d}×${d}`); x += S;
  operator('+', x+sign/2); x += sign;
  matrix(x, top, r, S, C.accent, 'B', `${d}×${rank}`); x += r;
  operator('×', x+sign/2); x += sign;
  matrix(x, mid-r/2, S, r, C.accent3, 'A', `${rank}×${d}`);

  const full = d*d, lora = 2*d*rank;
  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`Rank r=${rank}, α=${alpha}, scale=α/r=${(alpha/rank).toFixed(1)}`, w/2, h-32);
  ctx.fillText(`Trainable: ${lora} / ${full} = ${(lora/full*100).toFixed(1)}% of full matrix`, w/2, h-14);
  ctx.textAlign = 'left';
},

/* ── 16 RLHF ── */
'rlhf': function(stage){
  const s = setupCanvas('rlhfCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const st = stage || 3; // all three, until one is chosen

  const boxes = [
    [
      { x:80, y:40, w:140, h:36, label:'Base Model', color:C.muted },
      { x:280, y:40, w:140, h:36, label:'SFT Dataset', color:C.accent3 },
      { x:480, y:40, w:140, h:36, label:'SFT Model', color:C.accent2 },
    ],
    [
      { x:40, y:134, w:120, h:36, label:'Prompt', color:C.muted },
      { x:180, y:114, w:150, h:30, label:'Response A ✓', color:C.accent2 },
      { x:180, y:154, w:150, h:30, label:'Response B ✗', color:C.accent },
      { x:380, y:134, w:140, h:36, label:'Reward Model', color:C.accent4 },
    ],
    [
      { x:40, y:234, w:120, h:36, label:'SFT Model', color:C.accent2 },
      { x:210, y:234, w:130, h:36, label:'Reward Model', color:C.accent4 },
      { x:390, y:234, w:100, h:36, label:'PPO', color:C.accent3 },
      { x:540, y:234, w:120, h:36, label:'RLHF Model', color:C.accent },
    ],
  ];

  // Laid out 700 px wide; which boxes lead to which.
  const unit = Math.min(1.1, w/700), left = (w-700*unit)/2;
  const edges = [[[0,1],[1,2]], [[0,1],[0,2],[1,3],[2,3]], [[0,1],[1,2],[2,3]]];
  boxes.flat().forEach(b => { b.x = left + b.x*unit; b.w *= unit; });

  const titles = ['Stage 1: Supervised Fine-Tuning', 'Stage 2: Reward Model Training', 'Stage 3: PPO Optimization'];

  boxes.forEach((stage_boxes, si) => {
    const isActive = si < st;
    const opacity = isActive ? 'ff' : '44';
    ctx.fillStyle = (isActive ? C.fg : C.muted); ctx.font = '10px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(titles[si], left+40*unit, Math.min(...stage_boxes.map(b => b.y)) - 9);

    stage_boxes.forEach(b => {
      ctx.fillStyle = b.color + (isActive ? '33' : '11');
      ctx.strokeStyle = b.color + opacity; ctx.lineWidth = isActive ? 1.5 : 0.5;
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = b.color + opacity; ctx.font = (w < 480 ? '9px' : '11px')+' "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(b.label, b.x+b.w/2, b.y+b.h/2+4, b.w-4);
    });
    edges[si].forEach(([a, b]) => {
      const from = stage_boxes[a], to = stage_boxes[b];
      ctx.strokeStyle = C.muted + opacity; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(from.x+from.w, from.y+from.h/2); ctx.lineTo(to.x, to.y+to.h/2); ctx.stroke();
    });
  });
  ctx.textAlign = 'left';
},

/* ── 17 DPO ── */
'dpo': function(){
  const s = setupCanvas('dpoCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const beta = parseFloat(document.getElementById('dpoBeta')?.value||0.1);
  const step = window._dpoStep || 0;

  // A model with one preferred answer, one rejected and everything else, at 10%, 12% and 78%.
  // Each step follows the gradient of the DPO loss, which only pushes on the first two.
  const start = [0.10, 0.12, 0.78], z = start.map(Math.log), sig = x => 1/(1+Math.exp(-x));
  const probs = () => { const e = z.map(Math.exp), t = e.reduce((a,b)=>a+b); return e.map(v => v/t); };
  const gap = p => Math.log(p[0]/start[0]) - Math.log(p[1]/start[1]);
  for(let i=0;i<step;i++){ const push = 6*beta*(1-sig(beta*gap(probs()))); z[0] += push; z[1] -= push; }
  const p = probs(), g = gap(p), loss = -Math.log(sig(beta*g));

  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(step ? `After ${step} step${step>1?'s':''}, β = ${beta.toFixed(2)}` : `At the start the model is its own reference, β = ${beta.toFixed(2)}`, w/2, 24, w-16);
  const pad = 24, pw = w-2*pad, barH = 22;
  [['The preferred answer', C.accent2], ['The rejected answer', C.accent], ['All other answers', C.muted]].forEach(([name, col], i) => {
    const y = 58+i*50;
    ctx.fillStyle = C.surface; ctx.fillRect(pad, y, pw, barH);
    ctx.fillStyle = col+'88'; ctx.fillRect(pad, y, pw*p[i], barH);
    ctx.fillStyle = C.fg; ctx.fillRect(pad+pw*start[i]-1, y-3, 2, barH+6);
    ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = C.fg;
    ctx.fillText(`${name}: ${(p[i]*100).toFixed(1)}%`, pad, y-7);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = C.muted; ctx.font = '11px "IBM Plex Sans", sans-serif';
  ctx.fillText('The mark is the reference. Made-up answers, real gradient steps', w/2, 204, w-16);
  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif';
  ctx.fillText(`Gap: log-ratio of the preferred less that of the rejected = ${g.toFixed(2)}`, w/2, h-46, w-16);
  ctx.fillText(`Loss = −log σ(β · gap) = ${loss.toFixed(3)}` + (step ? '' : ', which is ln 2: no opinion yet'), w/2, h-24, w-16);
  ctx.textAlign = 'left';
},

/* ── 18 Data Curation ── */
'data-curation': function(){
  const s = setupCanvas('dataCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);

  const stages = [
    { label:'Raw crawl', does:'all that the crawler found', count:'250B pages', pct:1.0, color:C.muted },
    { label:'Language filter', does:'out: pages in other languages', count:'~150B', pct:0.6, color:C.accent3 },
    { label:'Quality classifier', does:'out: spam and pages with little in them', count:'~40B', pct:0.16, color:C.accent },
    { label:'Deduplication', does:'out: copies of the same text', count:'~25B', pct:0.10, color:C.accent4 },
    { label:'Decontamination', does:'out: text that is also in the tests', count:'~24B', pct:0.096, color:C.accent2 },
    { label:'Final dataset', does:'what the model is trained on', count:'~15T tokens', pct:0.08, color:C.accent2 },
  ];
  // Names to the left, what is left to the right, the funnel between them.
  const pad = w < 480 ? 10 : 30, nameW = 104, countW = 82;
  const x0 = pad+nameW, maxW = w-2*pad-nameW-countW, barH = 28, gap = 12, startY = 44;

  ctx.fillStyle = C.fg; ctx.font = '13px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  const step = stepAt['data-curation'];
  ctx.fillText(step === undefined ? 'What is left after each step' : `${stages[step].label}: ${stages[step].does}`, w/2, 22);

  stages.forEach((st, i) => {
    ctx.globalAlpha = step === undefined || i <= step ? 1 : .15;
    const y = startY + i*(barH+gap), barW = maxW*st.pct;
    ctx.fillStyle = st.color + '55'; ctx.strokeStyle = st.color; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x0+(maxW-barW)/2, y, barW, barH, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.fg; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(st.label, pad, y+barH/2+4);
    ctx.fillStyle = C.muted; ctx.textAlign = 'right';
    ctx.fillText(st.count, w-pad, y+barH/2+4);
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
},

/* ── 19 Decoding Strategies ── */
'decoding-strategies': function(){
  const s = setupCanvas('decodingCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const beamW = parseInt(document.getElementById('beamWidth')?.value||3);
  const levels = stepOf('decoding-strategies')+1;

  // A tiny made-up language: how likely each word is after the one before it
  const next = { '': {The:0.6, A:0.4}, The: {cat:0.35, dog:0.33, old:0.32}, A: {cat:0.9, dog:0.1}, old: {cat:0.5, dog:0.5},
    cat: {sat:0.5, hid:0.3, ran:0.2}, dog: {ran:0.6, hid:0.4}, sat: {down:0.7, here:0.3}, hid: {well:0.6, away:0.4}, ran: {away:0.7, home:0.3} };
  const best = width => { let b = [{ word:'', p:1 }]; for(let l=0;l<4;l++) b = grow(b).slice(0,width); return b[0]; };
  const grow = beams => beams.flatMap((from) => Object.entries(next[from.word]).map(([word,q]) => ({ word, p:from.p*q, from }))).sort((a,b) => b.p-a.p);

  const top = 52, colW = (w-16)/4, rowH = Math.min(30, (h-top-44)/8), X = l => 8+l*colW, Y = r => top+r*rowH;
  let beams = [{ word:'', p:1 }];
  ctx.font = '10px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left';
  for(let l=0;l<levels;l++){
    const all = grow(beams); // every way to go on, the likeliest first
    all.forEach((c,r) => { c.l = l; c.r = r; c.kept = r < beamW; });
    ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Sans", sans-serif'; ctx.fillText(`Word ${l+1}`, X(l)+4, top-12);
    all.slice(0,8).forEach(c => {
      const x = X(l), y = Y(c.r), bw = colW-(w<480?12:26);
      if(l){ ctx.strokeStyle = c.kept ? C.accent2 : C.border; ctx.lineWidth = c.kept ? 1.5 : 0.7; ctx.beginPath(); ctx.moveTo(X(l-1)+bw, Y(c.from.r)+rowH*0.4); ctx.lineTo(x, y+rowH*0.4); ctx.stroke(); }
      ctx.fillStyle = c.kept ? C.accent2+'2a' : C.surface; ctx.strokeStyle = c.kept ? C.accent2 : C.border; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(x, y, bw, rowH*0.8, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.kept ? C.fg : C.muted; ctx.font = (w<480?9:11)+'px "IBM Plex Mono", monospace';
      ctx.fillText(c.word, x+5, y+rowH*0.54);
      ctx.textAlign = 'right'; ctx.fillStyle = C.muted; ctx.fillText(c.p.toFixed(3).replace(/^0/,''), x+bw-4, y+rowH*0.54); ctx.textAlign = 'left';
    });
    beams = all.slice(0,beamW);
  }
  const words = b => b.from ? words(b.from).concat(b.word) : [], greedy = best(1);
  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(beamW === 1 ? 'Beam width 1 is greedy: only the likeliest goes on' : `Beam width ${beamW}: the ${beamW} likeliest beginnings go on`, w/2, 20, w-16);
  ctx.fillText(levels < 4 ? 'The number is the probability of the whole beginning' : `Best: “${words(beams[0]).join(' ')}”, ${beams[0].p.toFixed(3)}` + (beamW > 1 ? `. Greedy ends at “${words(greedy).join(' ')}”, ${greedy.p.toFixed(3)}` : ''), w/2, h-12, w-12);
  ctx.textAlign = 'left';
},

/* ── 20 Sampling ── */
'sampling': function(){
  const s = setupCanvas('samplingCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);

  const temp = parseFloat(document.getElementById('sampTemp')?.value||1);
  const topK = parseInt(document.getElementById('sampTopK')?.value||50);
  const topP = parseFloat(document.getElementById('sampTopP')?.value||1);

  // Raw logits for ~20 tokens
  const rawLogits = [3.2, 2.8, 2.5, 2.1, 1.8, 1.5, 1.2, 0.9, 0.6, 0.4, 0.2, 0.0, -0.2, -0.5, -0.8, -1.2, -1.5, -2.0, -2.5, -3.0];
  const tokenLabels = ['the','cat','a','sat','is','dog','on','was','in','big','red','ran','and','but','at','to','my','or','so','up'];
  const n = rawLogits.length;

  // Apply temperature
  const scaled = rawLogits.map(l => l/temp);
  // Softmax
  const maxL = Math.max(...scaled);
  const exps = scaled.map(l => Math.exp(l-maxL));
  const sumExp = exps.reduce((a,b)=>a+b);
  let probs = exps.map(e => e/sumExp);

  // Apply top-K
  const sorted = probs.map((p,i)=>({p,i})).sort((a,b)=>b.p-a.p);
  const kept = Math.min(topK, n), left = sorted.slice(0, kept).reduce((a,t) => a+t.p, 0);
  for(let i=kept; i<n; i++) probs[sorted[i].i] = 0;
  // Apply top-P to what is left: as many as it takes to reach p
  let cumSum = 0;
  for(let i=0; i<kept && topP < 1; i++){
    cumSum += sorted[i].p/left;
    if(cumSum >= topP){
      for(let j=i+1; j<n; j++) probs[sorted[j].i] = 0;
      break;
    }
  }
  // Renormalize
  const probSum = probs.reduce((a,b)=>a+b);
  if(probSum > 0) probs = probs.map(p => p/probSum);

  // Draw bars
  const pad = 50, barW = (w-2*pad)/n - 2, maxBarH = h-100;
  const maxProb = Math.max(...probs, 0.01);

  probs.forEach((p, i) => {
    const x = pad + i*(barW+2);
    const barH = (p/maxProb)*maxBarH;
    const isActive = p > 0;
    ctx.fillStyle = isActive ? C.accent+'88' : C.surface;
    ctx.fillRect(x, h-50-barH, barW, barH);
    // Label
    ctx.fillStyle = isActive ? C.fg : C.muted+'66';
    ctx.font = '7px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
    ctx.save(); ctx.translate(x+barW/2, h-36); ctx.rotate(-Math.PI/4);
    ctx.fillText(tokenLabels[i], 0, 0); ctx.restore();
    // Prob value
    if(p > 0.01){
      ctx.fillStyle = C.accent; ctx.font = '7px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText((p*100).toFixed(0)+'%', x+barW/2, h-52-barH);
    }
  });

  ctx.fillStyle = C.fg; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`T=${temp.toFixed(1)}  top-K=${topK}  top-P=${topP.toFixed(2)}`, w/2, 20);
  ctx.textAlign = 'left';
},

/* ── 21 Speculative Decoding ── */
'speculative-decoding': function(){
  const s = setupCanvas('specCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const K = parseInt(document.getElementById('specK')?.value||4);

  ctx.fillStyle = C.fg; ctx.font = '13px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`Speculative Decoding — K=${K} draft tokens`, w/2, 22);

  const pad = w < 480 ? 12 : 40, gap = w < 480 ? 5 : 10, boxH = 30, inner = w-2*pad;
  const box = (x, y, bw, color, lines) => {
    ctx.fillStyle = color+'33'; ctx.strokeStyle = color; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(x, y, bw, boxH, 3); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.font = '9px "IBM Plex Mono", monospace';
    lines.forEach(([text, col], i) => { ctx.fillStyle = col; ctx.fillText(text, x+bw/2, y+boxH/2+3+(i-(lines.length-1)/2)*12); });
  };
  const heading = (text, y) => {
    ctx.fillStyle = C.muted; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(text, pad, y, w-2*pad);
  };

  // Standard autoregressive
  const stdY = 62, tokenW = (inner-5*gap)/6;
  heading('Standard: one pass of the full model per token', stdY-8);
  for(let i=0; i<6; i++) box(pad+i*(tokenW+gap), stdY, tokenW, C.accent, [[`token ${i+1}`, C.accent]]);

  // Speculative: K cheap drafts, then one pass that checks them all
  const specY = 136, draftW = (inner-K*gap)/(K+1.4);
  heading('Speculative: a small model drafts, the full one checks once', specY-8);
  if(!spec) newBatch();
  const accepted = specAccepted(K);
  for(let i=0; i<K; i++){
    const ok = i < accepted;
    box(pad+i*(draftW+gap), specY, draftW, C.accent3, [
      [draftW < 44 ? String(i+1) : `draft ${i+1}`, C.accent3],
      [(ok ? '✓' : '✗')+(draftW < 52 ? '' : ok ? ' accept' : ' reject'), ok ? C.accent2 : C.accent]]);
  }
  box(pad+K*(draftW+gap), specY, draftW*1.4, C.accent2, [[draftW*1.4 < 60 ? 'verify' : 'verify all', C.accent2]]);

  // Summary
  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`Batch ${spec.n}: ${accepted}/${K} accepted → ${accepted+1} token${accepted ? 's' : ''} from one pass`, w/2, specY+66, w-12);
  ctx.fillStyle = C.accent2;
  ctx.fillText(`On average so far: ${(spec.tokens/spec.n).toFixed(1)} tokens a pass, against 1`, w/2, specY+86, w-12);
  ctx.textAlign = 'left';
},

/* ── 22 Quantization ── */
'quantization': function(mode){
  const s = setupCanvas('quantCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const m = mode || 'fp16';
  const cfg = { fp16: { label:'FP16: 16 bits a weight', color:C.accent3, bytes:2 }, int8: { label:'INT8: 8 bits a weight', color:C.accent2, bytes:1 }, int4: { label:'INT4: 4 bits a weight', color:C.accent, bytes:0.5 } }[m];

  // A small group of made-up weights that share one scale, rounded for real
  srand(42);
  const weights = Array.from({length:64}, () => randN()*0.02), most = Math.max(...weights.map(Math.abs));
  const grid = { int8: most/127, int4: most/7 }[m];
  // fp16 keeps eleven significant bits, so its steps shrink with the number
  const round = v => { const q = grid || Math.pow(2, Math.floor(Math.log2(Math.abs(v)))-10); return Math.round(v/q)*q; };
  const kept = weights.map(round), miss = kept.map((q,i) => q-weights[i]);

  const pad = 24, pw = w-2*pad, X = i => pad+i/(weights.length-1)*pw, mid = 98, H = 58, low = 206, L = 26;
  ctx.font = '10px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left';
  if(m === 'int4') for(let g=-7;g<=7;g++){ ctx.strokeStyle = C.border; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(pad, mid-g/7*H); ctx.lineTo(w-pad, mid-g/7*H); ctx.stroke(); }
  const draw = (v, unit, y0, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); v.forEach((q,i) => ctx.lineTo(X(i), y0-q/unit)); ctx.stroke(); };
  draw(weights, most/H, mid, C.muted, 3.5);
  draw(kept, most/H, mid, cfg.color, 1.4);
  ctx.strokeStyle = C.border; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(pad, low); ctx.lineTo(w-pad, low); ctx.stroke();
  draw(miss, most/14/L, low, C.fg, 1.3); // one scale for all three: the largest miss of INT4 fills the strip
  ctx.fillStyle = C.muted; ctx.fillText('The weight', pad, 38); ctx.fillStyle = cfg.color; ctx.fillText('after rounding', pad+58, 38);
  ctx.fillStyle = C.muted; ctx.fillText('What the rounding changed, seven times larger', pad, low-L-4);

  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(cfg.label, w/2, 20);
  const share = miss.reduce((a,v) => a+Math.abs(v), 0) / weights.reduce((a,v) => a+Math.abs(v), 0)*100;
  ctx.fillText(`Average miss: ${share < 0.1 ? share.toFixed(3) : share.toFixed(1)}% of a weight. A 70B model takes ${70*cfg.bytes} GB`, w/2, h-36, w-12);
  ctx.fillStyle = C.muted; ctx.font = '11px "IBM Plex Sans", sans-serif';
  ctx.fillText({ fp16:'Fine steps for small numbers, coarser ones for large', int8:'255 levels, from the largest weight in the group to its opposite', int4:'15 levels: the lines in the drawing' }[m], w/2, h-14, w-12);
  ctx.textAlign = 'left';
},

/* ── 23 KV-Cache Optimization ── */
'kv-cache-opt': function(mode){
  const s = setupCanvas('kvOptCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const m = mode || 'paged';

  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  const titles = { contiguous:'Contiguous Allocation (naive)', paged:'PagedAttention' };
  ctx.fillText(titles[m] || 'PagedAttention', w/2, 22);

  const pad = 30, blockW = 28, blockH = 20, gap = 2;
  const cols = Math.floor((w-2*pad)/(blockW+gap));
  const rows = 8;
  const startY = 40;

  if(m === 'contiguous'){
    // 3 requests with different lengths, pre-allocated to max
    const reqs = [
      { len:5, max:12, color:C.accent },
      { len:8, max:12, color:C.accent2 },
      { len:3, max:12, color:C.accent3 },
    ];
    let row = 0;
    reqs.forEach((req, ri) => {
      for(let c=0; c<req.max && c<cols; c++){
        const x = pad + c*(blockW+gap);
        const y = startY + row*(blockH+gap+20);
        const active = c < req.len;
        ctx.fillStyle = active ? req.color+'55' : C.surface;
        ctx.strokeStyle = active ? req.color : C.border;
        ctx.lineWidth = 1;
        ctx.fillRect(x, y, blockW, blockH);
        ctx.strokeRect(x, y, blockW, blockH);
      }
      ctx.fillStyle = C.muted; ctx.font = '9px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`Req ${ri+1}: ${req.len}/${req.max} used → ${((1-req.len/req.max)*100).toFixed(0)}% wasted`, pad, startY+row*(blockH+gap+20)+blockH+14);
      row++;
    });
    ctx.fillStyle = C.accent; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('⚠ Room for the longest answer is set aside for every request', w/2, h-14, w-12);
  } else {
    // Paged: blocks allocated on-demand, interleaved
    srand(42);
    const blocks = [];
    const reqColors = [C.accent, C.accent2, C.accent3, C.accent4];
    const reqLens = [5, 8, 3, 6];
    reqLens.forEach((len, ri) => {
      for(let b=0; b<len; b++) blocks.push({ req:ri, color:reqColors[ri] });
    });
    // Shuffle to show non-contiguous
    for(let i=blocks.length-1;i>0;i--){
      const j=Math.floor(rand()*i); [blocks[i],blocks[j]]=[blocks[j],blocks[i]];
    }
    // A new request takes the next free ones, a block at a time
    [6, 9, 4, 7].slice(0, window._kvExtra).forEach((len, k) => {
      for(let b=0; b<len; b++) blocks.push({ req:4+k, color:reqColors[k] });
    });
    // Fill grid
    for(let i=0;i<rows*cols;i++){
      const col = i%cols, row = Math.floor(i/cols);
      const x = pad + col*(blockW+gap);
      const y = startY + row*(blockH+gap);
      if(i < blocks.length){
        ctx.fillStyle = blocks[i].color+'55';
        ctx.strokeStyle = blocks[i].color;
        ctx.lineWidth = 1;
        ctx.fillRect(x, y, blockW, blockH);
        ctx.strokeRect(x, y, blockW, blockH);
        ctx.fillStyle = blocks[i].color; ctx.font = '7px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
        ctx.fillText('R'+(blocks[i].req+1), x+blockW/2, y+blockH/2+3);
      } else {
        ctx.fillStyle = C.surface;
        ctx.strokeStyle = C.border; ctx.lineWidth = 0.5;
        ctx.fillRect(x, y, blockW, blockH);
        ctx.strokeRect(x, y, blockW, blockH);
      }
    }
    ctx.fillStyle = C.accent2; ctx.font = '11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('✓ Blocks are handed out as needed: only the end of a last block stands empty', w/2, h-14, w-12);
  }
  ctx.textAlign = 'left';
},

/* ── 24 Batching & Throughput ── */
'batching': function(mode){
  const s = setupCanvas('batchCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const m = mode || 'continuous';
  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(m==='static' ? 'Static: the next batch waits for the slowest' : 'Continuous: a free slot is filled at once', w/2, 22);

  // The same five requests, all waiting from the start, on a card with three slots
  const reqs = [[2,5],[3,8],[1,3],[2,4],[1,6]], cols = [C.accent, C.accent2, C.accent3, C.accent4, '#e07020'];
  const free = [0,0,0], runs = [];
  reqs.forEach(([prefill, decode], i) => {
    if(m === 'static' && i === 3) free.fill(Math.max(...free));
    const slot = m === 'static' ? i%3 : free.indexOf(Math.min(...free));
    runs.push({ i, slot, at: free[slot], prefill, decode }); free[slot] += prefill+decode;
  });
  const end = Math.max(...free), work = reqs.reduce((a,r) => a+r[0]+r[1], 0);

  const pad = 54, T = 18, unit = (w-pad-16)/T, rowH = 44, gap = 10, top = 42;
  for(let k=0;k<3;k++){
    const y = top+k*(rowH+gap);
    ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`Slot ${k+1}`, pad-8, y+rowH/2+3);
    ctx.fillStyle = C.surface; ctx.fillRect(pad, y, end*unit, rowH);
    ctx.strokeStyle = C.border; ctx.lineWidth = 1; ctx.setLineDash([3,3]); ctx.strokeRect(pad, y, end*unit, rowH); ctx.setLineDash([]);
  }
  runs.forEach(r => {
    const x = pad+r.at*unit, y = top+r.slot*(rowH+gap);
    ctx.fillStyle = cols[r.i]+'aa'; ctx.fillRect(x, y, r.prefill*unit, rowH);
    ctx.fillStyle = cols[r.i]+'44'; ctx.fillRect(x+r.prefill*unit, y, r.decode*unit, rowH);
    ctx.strokeStyle = cols[r.i]; ctx.lineWidth = 1; ctx.strokeRect(x, y, (r.prefill+r.decode)*unit, rowH);
    ctx.fillStyle = C.fg; ctx.font = '10px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`Request ${r.i+1}`, x+(r.prefill+r.decode)/2*unit, y+rowH/2+3, (r.prefill+r.decode)*unit-6);
  });
  const axis = top+3*(rowH+gap);
  ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
  for(let t=0;t<=T;t+=3) ctx.fillText(t, pad+t*unit, axis+8);
  ctx.font = '11px "IBM Plex Sans", sans-serif';
  ctx.fillText('Strong colour: reading the prompt. Light: writing the answer', w/2, h-54, w-12);
  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif';
  ctx.fillText(`All five done at ${end}. The slots did useful work ${Math.round(work/(3*end)*100)}% of the time`, w/2, h-30, w-12);
  ctx.fillStyle = C.muted; ctx.font = '11px "IBM Plex Sans", sans-serif';
  ctx.fillText(m === 'static' ? 'The empty parts are slots with nothing to do' : 'With more requests waiting, the empty ends would be filled too', w/2, h-10, w-12);
  ctx.textAlign = 'left';
},

/* ── 25 Prompt Engineering ── */
'prompt-engineering': function(mode){
  const s = setupCanvas('promptCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const m = mode || 'zero';

  const pad = w < 480 ? 10 : 30;
  const blocks = {
    zero: [
      { label:'System', text:'You are a helpful assistant.', color:C.accent4, h:40 },
      { label:'User', text:'Translate "hello" to French.', color:C.accent3, h:40 },
      { label:'Assistant', text:'Bonjour.', color:C.accent2, h:35 },
    ],
    few: [
      { label:'System', text:'Translate English to French.', color:C.accent4, h:35 },
      { label:'User', text:'hello → bonjour', color:C.muted, h:30 },
      { label:'User', text:'goodbye → au revoir', color:C.muted, h:30 },
      { label:'User', text:'thank you → ?', color:C.accent3, h:30 },
      { label:'Assistant', text:'merci', color:C.accent2, h:30 },
    ],
    cot: [
      { label:'System', text:'Think step by step.', color:C.accent4, h:35 },
      { label:'User', text:'If a train goes 120km in 1.5h, speed in m/s?', color:C.accent3, h:35 },
      { label:'Assistant', text:'Step 1: 120/1.5 = 80 km/h', color:C.accent2, h:30 },
      { label:'', text:'Step 2: 80 × 1000/3600 = 22.2 m/s', color:C.accent2, h:30 },
      { label:'', text:'Answer: 22.2 m/s', color:C.accent, h:30 },
    ],
  };
  const items = blocks[m] || blocks.zero;

  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  const titles = { zero:'Zero-Shot Prompting', few:'Few-Shot Prompting', cot:'Chain-of-Thought' };
  ctx.fillText(titles[m], w/2, 22);

  let y = 40;
  items.forEach(item => {
    // A box is as tall as its text, where that takes two lines.
    ctx.font = '11px "IBM Plex Mono", monospace';
    const lines = wrapText(ctx, item.text, w-2*pad-80);
    item.h += (lines.length-1)*15;
    ctx.fillStyle = item.color+'22'; ctx.strokeStyle = item.color; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(pad, y, w-2*pad, item.h, 6); ctx.fill(); ctx.stroke();
    if(item.label){
      ctx.fillStyle = item.color; ctx.font = 'bold 10px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(item.label, pad+10, y+16);
    }
    ctx.fillStyle = C.fg; ctx.font = '11px "IBM Plex Mono", monospace'; ctx.textAlign = 'left';
    lines.forEach((line, i) => ctx.fillText(line, pad+70, y+item.h/2+4+(i-(lines.length-1)/2)*15));
    y += item.h + 6;
  });
  ctx.textAlign = 'left';
},

/* ── 26 RAG ── */
'rag': function(){
  const s = setupCanvas('ragCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const step = stepOf('rag');

  // Spread stages across full width with padding
  // (on a phone: narrower boxes, so that the arrows still have room)
  const pad = w < 620 ? 8 : 30, boxH = 50;
  const boxW = Math.min(90, (w - 2*pad) / 6 - 12);
  const gap = (w - 2*pad - 6*boxW) / 5;
  const stages = [
    { label:'Query', icon:'?', color:C.accent3 },
    { label:'Embed', icon:'→', color:C.accent4 },
    { label:'Search', icon:'🔍', color:C.accent },
    { label:'Rerank', icon:'↕', color:C.accent2 },
    { label:'Augment', icon:'+', color:C.accent3 },
    { label:'Generate', icon:'✦', color:C.accent2 },
  ];
  stages.forEach((st,i) => { st.x = pad + i*(boxW+gap); });
  const y = 40;

  stages.forEach((st, i) => {
    const reached = i <= step;
    const active = i === step;
    ctx.fillStyle = reached ? st.color+(active?'44':'22') : C.surface;
    ctx.strokeStyle = reached ? st.color : C.border;
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.beginPath(); ctx.roundRect(st.x, y, boxW, boxH, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = reached ? st.color : C.muted+'66';
    ctx.font = active ? 'bold 20px "IBM Plex Sans", sans-serif' : '18px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(st.icon, st.x+boxW/2, y+24);
    ctx.font = (active ? 'bold ' : '') + (boxW < 56 ? 9 : 11) + 'px "IBM Plex Sans", sans-serif';
    ctx.fillText(st.label, st.x+boxW/2, y+43, boxW-5);
    // Arrow
    if(i < stages.length-1){
      const nx = stages[i+1].x;
      ctx.strokeStyle = i < step ? st.color+'88' : C.muted+'44';
      ctx.lineWidth = i < step ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(st.x+boxW+2, y+boxH/2); ctx.lineTo(nx-2, y+boxH/2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(nx-6, y+boxH/2-4); ctx.lineTo(nx-2, y+boxH/2); ctx.lineTo(nx-6, y+boxH/2+4); ctx.stroke();
    }
  });

  // Document chunks below — appear at Search stage (step >= 2)
  if(step >= 2){
    const chY = 120;
    ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Retrieved chunks:', pad, chY);
    const chunks = ['doc1 §3: "The refund policy allows returns within 30 days of purchase..."','doc2 §1: "Returns are accepted for unopened items in original packaging..."','doc4 §7: "No refunds on digital purchases, subscriptions, or gift cards..."'];
    const showReranked = step >= 3;
    chunks.forEach((ch, i) => {
      const cy = chY+18+i*32;
      ctx.fillStyle = (showReranked && i===0) ? C.accent2+'33' : C.surface;
      ctx.strokeStyle = (showReranked && i===0) ? C.accent2 : C.border; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(pad+10, cy, w-2*pad-20, 24, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = (showReranked && i===0) ? C.accent2 : C.muted;
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.fillText(clipText(ctx, ch, w-2*pad-36-(showReranked ? 74 : 0)), pad+18, cy+16);
      if(showReranked){
        ctx.fillStyle = C.muted; ctx.font = '9px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'right';
        const scores = [0.94, 0.87, 0.62];
        ctx.fillText('score: '+scores[i].toFixed(2), w-pad-18, cy+16);
        ctx.textAlign = 'left';
      }
    });
  }

  // The augmented prompt (step >= 4) and the answer (step 5), each as tall as its text
  let top = 240;
  const panel = (text, color) => {
    ctx.font = '11px "IBM Plex Mono", monospace'; ctx.textAlign = 'left';
    const lines = wrapText(ctx, text, w-2*pad-24), boxHeight = 14+lines.length*16;
    ctx.fillStyle = color+'22'; ctx.strokeStyle = color; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(pad, top, w-2*pad, boxHeight, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
    lines.forEach((line, i) => ctx.fillText(line, pad+12, top+20+i*16));
    top += boxHeight+10;
  };
  if(step >= 4) panel('Prompt: "Given context: [doc1§3, doc2§1, doc4§7] — Question: What is the refund policy?"', C.accent3);
  if(step >= 5) panel('Answer: "Returns are accepted within 30 days. Digital purchases are non-refundable."', C.accent2);

  ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`Stage ${step+1}/${stages.length}`, w/2, h-10);
  ctx.textAlign = 'left';
},

/* ── 27 Embedding Search ── */
'embedding-search': function(){
  const s = setupCanvas('searchCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const K = parseInt(document.getElementById('searchK')?.value||3);

  // Forty texts and a query as arrows from one point. Cosine similarity compares directions only
  srand(window._searchSeed);
  const docs = Array.from({length:40}, () => ({ a: (0.04+0.92*rand())*Math.PI, r: 0.35+0.65*rand() })), q = (0.25+0.5*rand())*Math.PI;
  docs.sort((a,b) => Math.abs(a.a-q)-Math.abs(b.a-q));
  const ox = w/2, oy = h-56, R = Math.min(w/2-20, oy-34), P = d => [ox+Math.cos(d.a)*d.r*R, oy-Math.sin(d.a)*d.r*R];
  const reach = Math.abs(docs[K-1].a-q);
  ctx.fillStyle = C.accent2+'1c'; ctx.beginPath(); ctx.moveTo(ox,oy); ctx.arc(ox, oy, R, -(q+reach), -(q-reach)); ctx.fill();
  ctx.strokeStyle = C.border; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ox, oy, R, Math.PI, 0); ctx.closePath(); ctx.stroke();
  docs.forEach((d,i) => {
    const [x,y] = P(d), near = i < K;
    if(near){ ctx.strokeStyle = C.accent2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ox,oy); ctx.lineTo(x,y); ctx.stroke(); }
    ctx.fillStyle = near ? C.accent2 : C.muted+'88'; ctx.beginPath(); ctx.arc(x, y, near?5:3, 0, Math.PI*2); ctx.fill();
  });
  const [qx,qy] = P({ a:q, r:0.8 });
  ctx.strokeStyle = C.accent; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ox,oy); ctx.lineTo(qx,qy); ctx.stroke();
  ctx.fillStyle = C.accent; ctx.beginPath(); ctx.arc(qx, qy, 9, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = C.bg; ctx.font = 'bold 11px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Q', qx, qy+4);
  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif';
  ctx.fillText(K > 1 ? `The ${K} nearest to Q have a cosine from ${Math.cos(docs[0].a-q).toFixed(3)} down to ${Math.cos(reach).toFixed(3)}` : `The nearest to Q has a cosine of ${Math.cos(reach).toFixed(3)}`, w/2, h-30, w-12);
  ctx.fillStyle = C.muted; ctx.font = '11px "IBM Plex Sans", sans-serif';
  ctx.fillText('Only the direction counts, not how far out a text lies. Real embeddings have hundreds of dimensions', w/2, h-10, w-12);
  ctx.textAlign = 'left';
},

/* ── 28 Function Calling ── */
'function-calling': function(){
  const s = setupCanvas('funcCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const step = stepOf('function-calling');

  const flow = [
    { label:'User: "Weather in Oslo?"', x:50, y:30, w:190, color:C.accent3, note:'' },
    { label:'LLM decides: call get_weather', x:50, y:80, w:260, color:C.accent4, note:'Model recognizes tool is needed' },
    { label:'→ {name:"get_weather", args:{loc:"Oslo"}}', x:50, y:130, w:300, color:C.accent, note:'Model outputs structured JSON' },
    { label:'⚙ Execute API → result: {temp:12°C}', x:50, y:180, w:280, color:C.muted, note:'Your code executes the function' },
    { label:'LLM: "It\'s 12°C in Oslo."', x:50, y:230, w:220, color:C.accent2, note:'Result fed back as tool message' },
  ];

  flow.forEach(st => { if(w < 480) st.x = 10; st.w = Math.min(st.w, w-2*st.x); });
  const visible = Math.min(step+1, flow.length);
  for(let i=0; i<visible; i++){
    const st = flow[i];
    const active = i === step;
    ctx.fillStyle = st.color+(active?'44':'22');
    ctx.strokeStyle = st.color;
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.beginPath(); ctx.roundRect(st.x, st.y, st.w, 34, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = st.color; ctx.font = (active?'bold ':'')+' 11px "IBM Plex Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText(st.label, st.x+10, st.y+21, st.w-20);
    // Arrow to next
    if(i < visible-1){
      ctx.strokeStyle = st.color+'88'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(st.x+20, st.y+34); ctx.lineTo(flow[i+1].x+20, flow[i+1].y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(flow[i+1].x+16, flow[i+1].y-4); ctx.lineTo(flow[i+1].x+20, flow[i+1].y); ctx.lineTo(flow[i+1].x+24, flow[i+1].y-4); ctx.stroke();
    }
    // Side note
    if(active && st.note){
      ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Sans", sans-serif';
      const beside = st.x+st.w+16+ctx.measureText('← '+st.note).width < w-8;
      if(beside) ctx.fillText('← '+st.note, st.x+st.w+16, st.y+21);
      else ctx.fillText('↑ '+st.note, st.x+10, st.y+48);
    }
  }

  ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`Step ${step+1}/${flow.length}`, w/2, h-8);
  ctx.textAlign = 'left';
},

/* ── 29 Agents & Planning ── */
'agents': function(){
  const s = setupCanvas('agentCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const step = stepOf('agents');

  const loop = [
    { label:'Thought', sub:'I need to search for...', color:C.accent4 },
    { label:'Action', sub:'search("LLM scaling laws")', color:C.accent },
    { label:'Observation', sub:'Found: Kaplan et al. 2020...', color:C.accent3 },
    { label:'Thought', sub:'I should verify with...', color:C.accent4 },
    { label:'Action', sub:'read_paper("chinchilla")', color:C.accent },
    { label:'Observation', sub:'Hoffmann et al. — 20× tokens...', color:C.accent3 },
    { label:'Final Answer', sub:'Scaling laws show...', color:C.accent2 },
  ];

  const cx = w/2, cy = h/2+4, radius = Math.min(112, h/2-56), nodeR = 27;
  const visible = Math.min(step+1, loop.length);

  // Draw circle path
  ctx.strokeStyle = C.border; ctx.lineWidth = 1; ctx.setLineDash([4,4]);
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI*2); ctx.stroke();
  ctx.setLineDash([]);

  // Draw nodes
  for(let i=0; i<visible; i++){
    const angle = -Math.PI/2 + (i/loop.length)*Math.PI*2;
    const x = cx + Math.cos(angle)*radius;
    const y = cy + Math.sin(angle)*radius;
    const item = loop[i];
    const isActive = i === step;

    ctx.fillStyle = C.bg; ctx.beginPath(); ctx.arc(x, y, nodeR, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = item.color + (isActive?'44':'22');
    ctx.strokeStyle = item.color + (isActive?'ff':'66');
    ctx.lineWidth = isActive ? 2 : 1;
    ctx.beginPath(); ctx.arc(x, y, nodeR, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = item.color; ctx.font = '9px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
    item.label.split(' ').forEach((word, k, all) => ctx.fillText(word, x, y+3+(k-(all.length-1)/2)*11));

    // The step itself, in the middle of the loop
    if(isActive){
      ctx.font = 'bold 13px "IBM Plex Sans", sans-serif';
      ctx.fillText(item.label, cx, cy-8);
      ctx.fillStyle = C.fg; ctx.font = '11px "IBM Plex Sans", sans-serif';
      wrapText(ctx, item.sub, 130).forEach((line, k) => ctx.fillText(line, cx, cy+12+k*15));
    }
  }

  ctx.fillStyle = C.fg; ctx.font = '12px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('ReAct Loop', cx, 20);
  ctx.fillStyle = C.muted; ctx.font = '10px "IBM Plex Sans", sans-serif';
  ctx.fillText(`Step ${step+1}/${loop.length}`, cx, h-10);
  ctx.textAlign = 'left';
},

/* ── 30 Evaluation & Benchmarks ── */
'evaluation': function(mode){
  const s = setupCanvas('evalCanvas'); if(!s) return;
  const {ctx,w,h} = s;
  const C = colors();
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,w,h);
  const m = mode || 'compare';

  const benchmarks = ['MMLU','HumanEval','GSM8K','HellaSwag','ARC','TruthfulQA'];
  const models = {
    a: { label:'Model A', color:C.accent, scores:[86,78,92,93,94,64] },
    b: { label:'Model B', color:C.accent2, scores:[78,91,85,84,88,58] },
    c: { label:'Model C', color:C.accent3, scores:[72,60,66,88,83,81] },
  };
  const show = m === 'compare' ? ['a','b','c'] : [m];

  const cx = w/2, cy = h/2+10, radius = Math.min(w,h)/2-60;
  const n = benchmarks.length;

  // Draw radar
  for(let ring=20; ring<=100; ring+=20){
    ctx.strokeStyle = C.border; ctx.lineWidth = 0.5;
    ctx.beginPath();
    for(let i=0;i<=n;i++){
      const angle = -Math.PI/2 + (i%n)/n*Math.PI*2;
      const r = radius*ring/100;
      const x = cx + Math.cos(angle)*r;
      const y = cy + Math.sin(angle)*r;
      if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.closePath(); ctx.stroke();
    // Ring label
    ctx.fillStyle = C.muted; ctx.font = '8px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(ring+'%', cx+4, cy-radius*ring/100-2);
  }

  // Axes
  benchmarks.forEach((b,i) => {
    const angle = -Math.PI/2 + i/n*Math.PI*2;
    const x = cx + Math.cos(angle)*radius;
    const y = cy + Math.sin(angle)*radius;
    ctx.strokeStyle = C.border; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(x,y); ctx.stroke();
    // Label
    const lx = cx + Math.cos(angle)*(radius+18);
    const ly = cy + Math.sin(angle)*(radius+18);
    ctx.fillStyle = C.fg; ctx.font = '10px "IBM Plex Sans", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(b, lx, ly+4);
  });

  // Plot each model
  show.forEach(key => {
    const mod = models[key]; if(!mod) return;
    ctx.strokeStyle = mod.color; ctx.lineWidth = 2; ctx.fillStyle = mod.color+'22';
    ctx.beginPath();
    mod.scores.forEach((score, i) => {
      const angle = -Math.PI/2 + i/n*Math.PI*2;
      const r = radius*score/100;
      const x = cx + Math.cos(angle)*r;
      const y = cy + Math.sin(angle)*r;
      if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    });
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Dots
    mod.scores.forEach((score, i) => {
      const angle = -Math.PI/2 + i/n*Math.PI*2;
      const r = radius*score/100;
      ctx.beginPath(); ctx.arc(cx+Math.cos(angle)*r, cy+Math.sin(angle)*r, 3, 0, Math.PI*2);
      ctx.fillStyle = mod.color; ctx.fill();
    });
  });

  // Legend
  ctx.textAlign = 'left'; let lx = 10, ly = h-16;
  show.forEach(key => {
    const mod = models[key];
    ctx.fillStyle = mod.color; ctx.font = '10px "IBM Plex Sans", sans-serif';
    ctx.fillText('■ '+mod.label, lx, ly);
    lx += ctx.measureText('■ '+mod.label).width + 16;
  });
  ctx.textAlign = 'left';
},

};  /* end DRAWS */


/* ═══════════════════════════════════════════════════════════════
   GLOBAL DRAW TRIGGERS — called from topic HTML controls
   ═══════════════════════════════════════════════════════════════ */

/* Pictures that build up in steps open on the finished one, so that there is
   something to see. Play runs through them from the first step; Next step goes
   one on, and from the last to the first. */
const STEPS = { rag: 6, 'function-calling': 5, agents: 7, 'decoding-strategies': 4,
  'transformer-block': 8, 'decoder-only': 6, 'data-curation': 6 };
const stepAt = {};
let stepTimer = null;
const stepOf = id => stepAt[id] ?? STEPS[id]-1;
function stepTo(id, n){ stepAt[id] = n; DRAWS[id](); }
function stepNext(id){ clearInterval(stepTimer); stepTo(id, (stepOf(id)+1) % STEPS[id]); }
function stepPlay(id){
  clearInterval(stepTimer);
  stepTo(id, 0);
  stepTimer = setInterval(() => {
    stepTo(id, stepOf(id)+1);
    if(stepOf(id) >= STEPS[id]-1) clearInterval(stepTimer);
  }, 1000);
}

/* Positional Encoding */
function drawPosEnc(m){ DRAWS['positional-encoding'](m); }

/* Self-Attention */
window._attnSeed = 11;
function drawSelfAttn(){ DRAWS['self-attention'](); }
function newAttnScores(){ window._attnSeed += 97; drawSelfAttn(); }

/* Multi-Head Attention */
function drawMHA(m){ DRAWS['multi-head-attention'](m); }

/* Feed-Forward */
function drawFFN(m){ DRAWS['feed-forward'](m); }

/* Embeddings */
function resetEmbed(){ DRAWS['embeddings'](); }

/* KV-Cache */
window._kvStep = 8;
function drawKVCache(){ DRAWS['kv-cache'](); }
function animKVCache(){ window._kvStep = Math.min(20, window._kvStep+1); drawKVCache(); }
function resetKVCache(){ window._kvStep = 0; drawKVCache(); }

/* Context Windows */
function drawCtx(m){ DRAWS['context-windows'](m); }

/* Mixture of Experts */
window._moeToken = 42;
function animMoE(){ window._moeToken = (window._moeToken||42)+7; DRAWS['mixture-of-experts'](); }
function resetMoE(){ window._moeToken = 42; DRAWS['mixture-of-experts'](); }

/* Scaling Laws */
function drawScaling(m){ DRAWS['scaling-laws'](m); }

/* Pre-Training */
window._pretrainStep = 200;
let _pretrainAnim = null;
function animPretrain(){
  window._pretrainStep = 0;
  if(_pretrainAnim) cancelAnimationFrame(_pretrainAnim);
  function step(){ window._pretrainStep+=2; DRAWS['pre-training'](); if(window._pretrainStep<200) _pretrainAnim=requestAnimationFrame(step); }
  step();
}

/* Fine-Tuning */
function drawFinetune(m){ DRAWS['fine-tuning'](m); }

/* LoRA */
function drawLoRA(){ DRAWS['lora-qlora'](); }

/* RLHF */
function drawRLHF(stage){ DRAWS['rlhf'](stage); }

/* DPO */
window._dpoStep = 0;
function animDPO(){ window._dpoStep = Math.min(8, (window._dpoStep||0)+1); DRAWS['dpo'](); }
function resetDPO(){ window._dpoStep = 0; DRAWS['dpo'](); }

/* Decoding Strategies */
function drawDecoding(){ DRAWS['decoding-strategies'](); }

/* Sampling */
function drawSampling(){ DRAWS['sampling'](); }

/* Speculative Decoding */
// The full model agrees with a draft four times in five; the first miss ends the run,
// and the full model's own token takes its place.
let spec = null; // the batch on show, and what the batches have given so far
const specAccepted = K => { const miss = spec.luck.findIndex(u => u > 0.8); return miss < 0 ? K : Math.min(miss, K); };
function newBatch(){
  spec = { luck: Array.from({ length: 12 }, Math.random), n: (spec ? spec.n : 0)+1, tokens: spec ? spec.tokens : 0 };
  spec.tokens += specAccepted(+(document.getElementById('specK')?.value||4))+1;
}
function drawSpec(){ newBatch(); DRAWS['speculative-decoding'](); }
function setSpecK(){ spec = null; DRAWS['speculative-decoding'](); }

/* Quantization */
function drawQuant(m){ DRAWS['quantization'](m); }

/* KV-Cache Optimization */
function drawKVOpt(m){ DRAWS['kv-cache-opt'](m); }
window._kvExtra = 0; // requests that have joined the first four
function animKVOpt(){ window._kvExtra = (window._kvExtra+1) % 5; drawKVOpt('paged'); }

/* Batching */
function drawBatch(m){ DRAWS['batching'](m); }

/* Prompt Engineering */
function drawPrompt(m){ DRAWS['prompt-engineering'](m); }

/* Embedding Search */
window._searchSeed = 5;
function drawSearch(){ DRAWS['embedding-search'](); }
function newSearch(){ window._searchSeed += 97; drawSearch(); }

/* Evaluation */
function drawEval(m){ DRAWS['evaluation'](m); }
