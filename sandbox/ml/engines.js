/* ── Machine learning lab ── what each activity computes and draws.
   ENGINE holds what the page calls, DRAWS draws an activity when it opens.
   Every activity opens with a result, and every control acts as it moves. */

const ENGINE = {};
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
const percent = share => Math.round(share * 100) + '%';

/* ── The plane ──
   Six activities put points on the same plane, 0–10 both ways. Where distance
   or a right angle matters, the plane is drawn to the same scale both ways, so
   that near looks near: it then reaches past 0 and 10 on a wide screen. */
const planes = {}; // by canvas: from a place on the chart to a point

function openPlane(id, colorAt, toScale) {
  const s = setupCanvas(id);
  if (!s) return null;
  const { ctx, w, h } = s;
  const [left, top] = toScale ? [0, 0] : [34, 16];
  const width = toScale ? w : w - left - 16, height = toScale ? h : h - top - 32;
  const unit = Math.min(width, height) / 10;
  const [ux, uy] = toScale ? [unit, unit] : [width / 10, height / 10];
  const X = v => left + width / 2 + (v - 5) * ux, Y = v => top + height / 2 - (v - 5) * uy;
  planes[id] = (px, py) => ({ x: 5 + (px - left - width / 2) / ux, y: 5 - (py - top - height / 2) / uy, inside: px > left && px < left + width && py > top && py < top + height });
  ctx.clearRect(0, 0, w, h);
  if (colorAt) paintField(ctx, left, top, width, height, (u, v) => colorAt(5 + (u - 0.5) * width / ux, 5 - (v - 0.5) * height / uy));

  ctx.lineWidth = 0.5;
  ctx.strokeStyle = BORDER();
  ctx.fillStyle = MUTED();
  ctx.font = `12px ${SANS()}`;
  ctx.setLineDash([4, 4]);
  const past = toScale ? 2 * Math.ceil(Math.max(width, height) / unit / 4) : 0;
  for (let at = -past; at <= 10 + past; at += 2) {
    ctx.beginPath(); ctx.moveTo(X(at), top); ctx.lineTo(X(at), top + height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(left, Y(at)); ctx.lineTo(left + width, Y(at)); ctx.stroke();
    if (toScale) continue;
    ctx.textAlign = 'center'; ctx.fillText(at, X(at), top + height + 18);
    ctx.textAlign = 'right'; ctx.fillText(at, left - 8, Y(at) + 4);
  }
  ctx.setLineDash([]);
  if (toScale) return { ctx, w, h, X, Y, left, top, width, height };
  ctx.strokeStyle = MUTED();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left, top); ctx.lineTo(left, top + height); ctx.lineTo(left + width, top + height);
  ctx.stroke();
  return { ctx, w, h, X, Y, left, top, width, height };
}

/* Points are circles; the second of two classes is squares, so that the
   classes differ in more than colour. */
function drawPoint(p, pt, color, square) {
  const { ctx } = p, x = p.X(pt.x), y = p.Y(pt.y);
  ctx.beginPath();
  if (square) ctx.rect(x - 5, y - 5, 10, 10); else ctx.arc(x, y, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = SURFACE();
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function planeNote(p, text) {
  p.ctx.fillStyle = MUTED();
  p.ctx.font = `15px ${SANS()}`;
  p.ctx.textAlign = 'center';
  p.ctx.fillText(text, p.left + p.width / 2, p.top + p.height / 2);
}

function insidePlane(p, draw) {
  p.ctx.save();
  p.ctx.beginPath();
  p.ctx.rect(p.left, p.top, p.width, p.height);
  p.ctx.clip();
  draw();
  p.ctx.restore();
}

/* A click or tap on the plane, as a point on it. */
function onPlaneTap(id, add) {
  onTap(id, (px, py, e) => {
    const { x, y, inside } = planes[id](px, py);
    if (inside) add({ x, y }, e);
  });
}
const inPlane = v => clamp(v, 0.3, 9.7);

/* How often a model is right about points it was not trained on: hide a tenth
   of the points, train on the rest, ask about the hidden ones; ten times over.
   train(points) gives back a function from a point to a class. */
function leftOutAccuracy(points, train, labelOf) {
  const folds = Math.min(10, points.length);
  let right = 0;
  for (let f = 0; f < folds; f++) {
    const model = train(points.filter((_, i) => i % folds !== f));
    points.forEach((pt, i) => { if (i % folds === f && model(pt.x, pt.y) === labelOf(pt)) right++; });
  }
  return right / points.length;
}


/* ── Linear regression ── */

const LR = { points: [], m: 0, b: 0, mse: 0, iteration: 0, fitted: false, animating: false };
window.LR = LR; // js/sandbox-build-mode.js saves the points with a run

function drawLR() {
  const p = openPlane('lrCanvas');
  if (!p) return;
  const { ctx, X, Y } = p;
  if (LR.fitted || LR.animating) insidePlane(p, () => {
    ctx.strokeStyle = tint(RED, 0.45);
    ctx.lineWidth = 1.5;
    LR.points.forEach(pt => {
      ctx.beginPath(); ctx.moveTo(X(pt.x), Y(pt.y)); ctx.lineTo(X(pt.x), Y(LR.m * pt.x + LR.b)); ctx.stroke();
    });
    ctx.strokeStyle = RED;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(X(0), Y(LR.b)); ctx.lineTo(X(10), Y(LR.m * 10 + LR.b)); ctx.stroke();
  });
  LR.points.forEach(pt => drawPoint(p, pt, BLUE));
  if (LR.points.length < 2) planeNote(p, 'Click to place at least two points');
}

/* Gradient descent on the points; the function it gives back takes one step.
   The line is moved as "height above the points' middle" and slope: with the
   middle taken out, a step in one does not undo a step in the other, so the
   default rate settles within the default number of steps. Settled is an error
   within 1% of the smallest any line can reach. */
function lrStepper(rate) {
  const n = LR.points.length;
  const midX = mean(LR.points.map(p => p.x)), midY = mean(LR.points.map(p => p.y));
  const varX = LR.points.reduce((sum, p) => sum + (p.x - midX) ** 2, 0) / n;
  const covXY = LR.points.reduce((sum, p) => sum + (p.x - midX) * (p.y - midY), 0) / n;
  const errorOf = (m, height) => LR.points.reduce((sum, p) => sum + (p.y - height - m * (p.x - midX)) ** 2, 0) / n;
  const best = errorOf(varX ? covXY / varX : 0, midY);
  Object.assign(LR, { m: 0, b: 0, iteration: 0, fitted: false });
  let height = 0;
  return () => {
    LR.m -= rate * 2 * (LR.m * varX - covXY);
    height -= rate * 2 * (height - midY);
    LR.b = height - LR.m * midX;
    LR.mse = errorOf(LR.m, height);
    LR.iteration++;
    return { converged: LR.mse <= best * 1.01 + 0.001, diverged: LR.mse > 1e4 };
  };
}

function lrShow({ converged, diverged }) {
  setText('lrMSE', diverged ? 'too large' : LR.mse.toFixed(3));
  setText('lrSlope', diverged ? '—' : LR.m.toFixed(2));
  setText('lrIntercept', diverged ? '—' : LR.b.toFixed(2));
  setText('lrIterC', converged ? LR.iteration : diverged ? 'never settles' : LR.animating ? LR.iteration : `more than ${LR.iteration}`);
  drawLR();
}

function lrDone(end) {
  LR.animating = false;
  LR.fitted = true;
  lrShow(end);
  const rate = control('lrRate');
  checkHints('linear-regression', { pointCount: LR.points.length, mse: LR.mse, learningRate: rate, fitted: true, diverged: end.diverged });
  checkChallenges('linear-regression', { mse: LR.mse, fitted: true, iterations: LR.iteration, converged: end.converged });
}

/* The whole descent at once: what the controls and a new point ask for. */
function lrSolve() {
  LR.run = null;
  if (LR.points.length < 2) { ENGINE.showNoLine(); return; }
  const step = lrStepper(control('lrRate')), most = control('lrIter');
  let end;
  do end = step(); while (!end.converged && !end.diverged && LR.iteration < most);
  lrDone(end);
}

/* The same descent, one drawn step at a time. */
function lrDescend(rate, most, delay, onStep, onDone) {
  const step = lrStepper(rate), run = LR.run = {}; // anything else that happens puts an end to it
  LR.animating = true;
  const next = () => {
    if (LR.run !== run) return;
    const end = step();
    if (onStep) onStep(LR.iteration);
    if (end.converged || end.diverged || LR.iteration >= most) { lrDone(end); if (onDone) onDone(); return; }
    lrShow(end);
    setTimeout(next, delay);
  };
  next();
}

ENGINE.showNoLine = function() {
  LR.run = null;
  Object.assign(LR, { fitted: false, animating: false });
  ['lrMSE', 'lrSlope', 'lrIntercept', 'lrIterC'].forEach(id => setText(id, '—'));
  drawLR();
};
ENGINE.fitLine = function() {
  if (LR.points.length > 1) lrDescend(control('lrRate'), control('lrIter'), 60);
};
ENGINE.newLR = function() {
  const slope = 0.4 + Math.random() * 0.6;
  LR.points = Array.from({ length: 15 }, () => {
    const x = 0.6 + Math.random() * 8.8;
    return { x, y: inPlane(5 + slope * (x - 5) + gauss() * 0.8) };
  });
  lrSolve();
};
ENGINE.addNoise = function() {
  LR.points.forEach(pt => { pt.y = inPlane(pt.y + gauss() * 0.8); });
  lrSolve();
};
ENGINE.resetLR = function() {
  LR.points = [];
  ENGINE.showNoLine();
};


/* ── K-means ── */

const KM = { points: [], centroids: [], groups: 3, step: 0, converged: false, runs: 0, triedK: new Set() };

function drawKM() {
  const { centroids } = KM;
  const fills = COLORS.map(c => tint(c, 0.12));
  const p = openPlane('kmCanvas', KM.step ? (x, y) => fills[kmNearest({ x, y }, centroids)] : null, true);
  if (!p) return;
  const { ctx, X, Y } = p;
  KM.points.forEach(pt => drawPoint(p, pt, pt.cluster >= 0 ? COLORS[pt.cluster] : MUTED()));
  centroids.forEach((c, i) => {
    ctx.beginPath(); ctx.arc(X(c.x), Y(c.y), 13, 0, Math.PI * 2);
    ctx.fillStyle = SURFACE(); ctx.fill();
    ctx.strokeStyle = COLORS[i]; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = COLORS[i];
    ctx.font = `bold 13px ${SANS()}`; ctx.textAlign = 'center';
    ctx.fillText(i + 1, X(c.x), Y(c.y) + 4.5);
  });
  if (!KM.points.length) planeNote(p, 'Click to place points');
}

const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
function kmNearest(pt, centroids) {
  let at = 0;
  centroids.forEach((c, i) => { if (distance2(pt, c) < distance2(pt, centroids[at])) at = i; });
  return at;
}
/* The starting centres are k of the points themselves, picked at random. */
function kmStart(k) {
  const pool = KM.points.slice();
  const centroids = Array.from({ length: k }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return { centroids: centroids.map(({ x, y }) => ({ x, y })), of: KM.points.map(() => -1), step: 0, converged: false };
}
/* One round: points join the nearest centre, centres move to their points' middle. */
function kmRound(state) {
  const of = KM.points.map(pt => kmNearest(pt, state.centroids));
  state.converged = of.every((c, i) => c === state.of[i]);
  state.of = of;
  state.centroids = state.centroids.map((c, i) => {
    const own = KM.points.filter((_, j) => of[j] === i);
    return own.length ? { x: mean(own.map(q => q.x)), y: mean(own.map(q => q.y)) } : c;
  });
  state.step++;
  state.inertia = KM.points.reduce((sum, pt, i) => sum + distance2(pt, state.centroids[of[i]]), 0);
}

function kmShow(state) {
  KM.state = state;
  Object.assign(KM, { centroids: state.centroids, step: state.step, converged: state.converged });
  KM.points.forEach((pt, i) => { pt.cluster = state.of[i]; });
  setText('kmStep', state.step);
  setText('kmStatus', state.converged ? 'Settled' : state.step ? 'Still moving' : 'Starting centres');
  setText('kmInertia', state.step ? state.inertia.toFixed(1) : '—');
  drawKM();
  if (!state.step) return;
  const k = state.centroids.length;
  checkHints('k-means', { converged: state.converged, stepCount: state.step, runCount: KM.runs, tooManyK: k > KM.groups });
  if (state.converged) checkChallenges('k-means', {
    converged: true, stepCount: state.step, k, foundGroups: KM.groups > 0 && k === KM.groups && KM.triedK.size >= 3,
  });
}

/* What the slider and a new point show: the best of ten random starts. */
function kmSolve() {
  KM.run = null;
  const k = control('kmK');
  if (KM.points.length < k) { kmShow({ centroids: [], of: KM.points.map(() => -1), step: 0 }); setText('kmStatus', 'Place points'); return; }
  let best = null;
  for (let i = 0; i < 10; i++) {
    const s = kmStart(k);
    while (!s.converged && s.step < 100) kmRound(s);
    if (!best || s.inertia < best.inertia) best = s;
  }
  KM.triedK.add(k);
  kmShow(best);
}

ENGINE.stepKM = function() {
  KM.run = null;
  if (KM.points.length < control('kmK')) return;
  if (!KM.state || KM.state.converged || !KM.state.centroids.length) { KM.runs++; kmShow(kmStart(control('kmK'))); return; }
  kmRound(KM.state);
  kmShow(KM.state);
};
ENGINE.runKM = function() {
  if (KM.points.length < control('kmK')) return;
  const run = KM.run = {};
  KM.runs++;
  kmShow(kmStart(control('kmK')));
  const next = () => {
    if (KM.run !== run) return;
    kmRound(KM.state);
    kmShow(KM.state);
    if (!KM.converged) setTimeout(next, 500);
  };
  setTimeout(next, 700);
};
/* Groups well apart, so that there is a right number of them to find. */
function kmScatter(groups) {
  const centres = [];
  while (centres.length < groups) {
    const c = { x: 1.6 + Math.random() * 6.8, y: 1.6 + Math.random() * 6.8 };
    if (centres.every(o => distance2(o, c) > 11)) centres.push(c);
    else if (Math.random() < 0.01) centres.length = 0;
  }
  KM.groups = groups;
  KM.triedK.clear();
  KM.points = centres.flatMap(c => Array.from({ length: 12 }, () =>
    ({ x: inPlane(c.x + gauss() * 0.65), y: inPlane(c.y + gauss() * 0.65), cluster: -1 })));
}
ENGINE.randomData = function() {
  kmScatter(2 + Math.floor(Math.random() * 4));
  kmSolve();
};
ENGINE.resetKM = function() {
  KM.points = [];
  KM.groups = 0;
  kmSolve();
};


/* ── Where a classifier draws the line ── */

const CB = { points: [], currentClass: 0, model: null };

function drawCB() {
  const fills = [tint(BLUE, 0.16), tint(RED, 0.16)];
  const p = openPlane('cbCanvas', CB.model ? (x, y) => fills[CB.model(x, y)] : null, true);
  if (!p) return;
  CB.points.forEach(pt => drawPoint(p, pt, pt.label ? RED : BLUE, pt.label));
  if (!CB.points.length) planeNote(p, 'Click to place points of both classes');
}

const knn = k => points => (x, y) => {
  const near = points.map(p => ({ far: distance2(p, { x, y }), label: p.label })).sort((a, b) => a.far - b.far).slice(0, k);
  return near.filter(q => q.label).length * 2 > near.length ? 1 : 0;
};
/* Logistic regression, on coordinates moved to the middle of the plane. */
function logistic(points) {
  const w = [0, 0, 0];
  for (let step = 0; step < 400; step++) {
    const g = [0, 0, 0];
    points.forEach(p => {
      const a = (p.x - 5) / 3, b = (p.y - 5) / 3;
      const miss = 1 / (1 + Math.exp(-(w[0] + w[1] * a + w[2] * b))) - p.label;
      g[0] += miss; g[1] += miss * a; g[2] += miss * b;
    });
    for (let i = 0; i < 3; i++) w[i] -= g[i] / points.length;
  }
  return (x, y) => (w[0] + w[1] * (x - 5) / 3 + w[2] * (y - 5) / 3 > 0 ? 1 : 0);
}

/* Has the best setting been found? Yes, when at least four were tried on the
   same points and none did better on the left-out ones than this. */
function bestOfTried(lab, setting, score) {
  if (lab.triedOn !== lab.points || lab.triedCount !== lab.points.length) {
    lab.tried = {};
    lab.triedOn = lab.points;
    lab.triedCount = lab.points.length;
  }
  lab.tried[setting] = score;
  const scores = Object.values(lab.tried);
  return scores.length >= 4 && score === Math.max(...scores) && score > Math.min(...scores);
}

ENGINE.trainCB = function() {
  const a = CB.points.filter(p => !p.label).length, b = CB.points.length - a;
  const byNeighbours = control('cbAlgo') === 'knn', k = control('cbK');
  document.getElementById('cbKRow').hidden = !byNeighbours;
  setText('cbCount', `${a} + ${b}`);
  if (!a || !b) {
    CB.model = null;
    setText('cbAccuracy', '—');
    setText('cbLeftOut', '—');
    drawCB();
    return;
  }
  const train = byNeighbours ? knn(k) : logistic;
  CB.model = train(CB.points);
  const own = CB.points.filter(p => CB.model(p.x, p.y) === p.label).length / CB.points.length;
  const unseen = leftOutAccuracy(CB.points, train, p => p.label);
  setText('cbAccuracy', percent(own));
  setText('cbLeftOut', percent(unseen));
  const best = byNeighbours && bestOfTried(CB, k, unseen);
  drawCB();
  checkHints('classification-boundary', {
    trained: true, k: byNeighbours ? k : undefined, imbalanced: a > b * 3 || b > a * 3,
  });
  checkChallenges('classification-boundary', {
    accuracy: Math.round(own * 100), best, knn: byNeighbours,
  });
};
/* Two clouds that overlap a little: without that, every K gives the same line. */
ENGINE.sampleCB = function() {
  CB.points = Array.from({ length: 60 }, (_, i) => {
    const label = i % 2, at = label ? [6.3, 3.7] : [3.7, 6.3];
    return { x: inPlane(at[0] + gauss() * 1.4), y: inPlane(at[1] + gauss() * 1.4), label };
  }).sort(() => Math.random() - 0.5);
  ENGINE.trainCB();
};
ENGINE.toggleCBClass = function() {
  CB.currentClass = 1 - CB.currentClass;
  setText('cbClassToggle', CB.currentClass ? 'Placing red squares' : 'Placing blue circles');
};
ENGINE.resetCB = function() {
  CB.points = [];
  ENGINE.trainCB();
};


/* ── A small neural network ── two inputs, one hidden layer, one output. */

const NN = { data: [], net: null, epoch: 0, losses: [], dataset: null };

const NN_LABELS = {
  xor: (x, y) => (x > 0) !== (y > 0),
  circle: (x, y) => x * x + y * y < 0.5,
  linear: (x, y) => y > 0.3 * x + 0.1,
};
function nnData(type) {
  if (type !== 'spiral') return Array.from({ length: 120 }, () => {
    const x = Math.random() * 2 - 1, y = Math.random() * 2 - 1;
    return { x, y, label: NN_LABELS[type](x, y) ? 1 : 0 };
  });
  return Array.from({ length: 120 }, (_, i) => {
    const far = 0.1 + 0.85 * (i >> 1) / 60, turn = far * 1.5 * 2 * Math.PI + (i % 2) * Math.PI;
    return { x: far * Math.cos(turn) + gauss() * 0.02, y: far * Math.sin(turn) + gauss() * 0.02, label: i % 2 };
  });
}

const SQUASH = {
  relu: { f: z => Math.max(0, z), slope: a => (a > 0 ? 1 : 0) },
  sigmoid: { f: z => 1 / (1 + Math.exp(-z)), slope: a => a * (1 - a) },
  tanh: { f: Math.tanh, slope: a => 1 - a * a },
};
function nnStart() {
  const n = control('nnNeurons'), kind = control('nnActivation');
  NN.net = {
    ...SQUASH[kind], n,
    w1: Array.from({ length: n }, () => [gauss() * 1.5, gauss() * 1.5, gauss() * 0.7]), // two weights and a bias
    w2: Array.from({ length: n + 1 }, (_, i) => (i < n ? gauss() : 0)),
  };
  NN.net.moment = NN.net.w1.map(() => [0, 0, 0]).concat([NN.net.w2.map(() => 0)]);
  NN.epoch = 0;
  NN.losses = [];
}
function nnForward(net, x, y) {
  const hidden = net.w1.map(w => net.f(w[0] * x + w[1] * y + w[2]));
  let z = net.w2[net.n];
  for (let j = 0; j < net.n; j++) z += net.w2[j] * hidden[j];
  return { hidden, out: 1 / (1 + Math.exp(-z)) };
}
/* One epoch: every point once, twelve at a time, by gradient descent with
   momentum on the cross-entropy loss. */
function nnEpoch() {
  const { net, data } = NN, rate = control('nnLR'), batch = 12;
  let loss = 0;
  for (let from = 0; from < data.length; from += batch) {
    const g1 = net.w1.map(() => [0, 0, 0]), g2 = net.w2.map(() => 0);
    const part = data.slice(from, from + batch);
    part.forEach(({ x, y, label }) => {
      const { hidden, out } = nnForward(net, x, y), miss = out - label;
      loss -= Math.log(Math.max(1e-9, label ? out : 1 - out));
      g2[net.n] += miss;
      hidden.forEach((a, j) => {
        const back = miss * net.w2[j] * net.slope(a);
        g2[j] += miss * a;
        g1[j][0] += back * x; g1[j][1] += back * y; g1[j][2] += back;
      });
    });
    const move = (weights, slopes, moment) => slopes.forEach((g, i) => {
      moment[i] = 0.8 * moment[i] + g / part.length;
      weights[i] -= rate * 0.2 * moment[i];
    });
    g1.forEach((g, j) => move(net.w1[j], g, net.moment[j]));
    move(net.w2, g2, net.moment[net.n]);
  }
  NN.epoch++;
  NN.losses.push(loss / data.length);
}

function drawNN() {
  const s = setupCanvas('nnCanvas');
  if (!s || !NN.net) return;
  const { ctx, w, h } = s, top = 30, narrow = w < 520; // on a phone the loss goes under
  const size = narrow ? Math.min(w - 20, h - 140) : Math.min(h - top - 14, w * 0.6);
  ctx.clearRect(0, 0, w, h);
  const shade = share => tint(mix(BLUE, RED, Math.round(share * 20) / 20), 0.28);
  paintField(ctx, 10, top, size, size, (u, v) => shade(nnForward(NN.net, u * 2 - 1, 1 - v * 2).out), 5);
  ctx.strokeStyle = BORDER(); ctx.lineWidth = 1;
  ctx.strokeRect(10, top, size, size);
  const p = { ctx, X: v => 10 + (v + 1) / 2 * size, Y: v => top + (1 - v) / 2 * size };
  NN.data.forEach(({ x, y, label }) => {
    ctx.beginPath();
    if (label) ctx.rect(p.X(x) - 3, p.Y(y) - 3, 6, 6); else ctx.arc(p.X(x), p.Y(y), 3.4, 0, Math.PI * 2);
    ctx.fillStyle = label ? RED : BLUE;
    ctx.fill();
  });

  const left = narrow ? 38 : size + 64, width = w - left - 12;
  const lossTop = narrow ? top + size + 32 : top, height = narrow ? h - lossTop - 12 : Math.min(size, 240);
  const most = Math.max(...NN.losses, 0.7);
  const LX = i => left + i / Math.max(1, NN.losses.length - 1) * width, LY = v => lossTop + (1 - v / most) * height;
  ctx.font = `13px ${SANS()}`; ctx.fillStyle = MUTED();
  ctx.textAlign = 'left';
  ctx.fillText('What it answers', 10, top - 11);
  ctx.fillText('Loss', left, lossTop - 11);
  ctx.textAlign = 'right';
  ctx.fillText(most.toFixed(1), left - 6, lossTop + 10);
  ctx.fillText('0', left - 6, lossTop + height);
  ctx.strokeRect(left, lossTop, width, height);
  ctx.strokeStyle = PURPLE; ctx.lineWidth = 2;
  ctx.beginPath();
  NN.losses.forEach((v, i) => ctx.lineTo(LX(i), LY(v)));
  ctx.stroke();
}

function nnShow() {
  const loss = NN.losses.length ? NN.losses[NN.losses.length - 1] : null;
  const right = NN.data.filter(d => (nnForward(NN.net, d.x, d.y).out > 0.5 ? 1 : 0) === d.label).length / NN.data.length;
  setText('nnEpoch', NN.epoch);
  setText('nnLoss', loss === null ? '—' : loss.toFixed(3));
  setText('nnRight', NN.epoch ? percent(right) : '—');
  drawNN();
  if (!NN.epoch) return;
  const state = {
    epoch: NN.epoch, loss, lossHigh: NN.epoch >= 100 && loss > 0.4, right: Math.round(right * 100),
    datasetXOR: NN.dataset === 'xor', datasetCircle: NN.dataset === 'circle', datasetSpiral: NN.dataset === 'spiral',
    activationRelu: control('nnActivation') === 'relu', neuronCount: NN.net.n,
  };
  checkHints('neural-network', state);
  checkChallenges('neural-network', state);
}
/* A changed setting starts a new network and trains it at once. */
function nnRetrain(epochs = 200) {
  NN.run = null;
  const dataset = control('nnDataset');
  if (dataset !== NN.dataset) { NN.dataset = dataset; NN.data = nnData(dataset); }
  nnStart();
  for (let i = 0; i < epochs; i++) nnEpoch();
  nnShow();
}
function nnWatch(epochs) {
  const run = NN.run = {}, last = NN.epoch + epochs;
  const next = () => {
    if (NN.run !== run) return;
    nnEpoch();
    if (NN.epoch < last) { setText('nnEpoch', NN.epoch); setText('nnLoss', NN.losses[NN.losses.length - 1].toFixed(3)); drawNN(); requestAnimationFrame(next); }
    else nnShow();
  };
  requestAnimationFrame(next);
}
ENGINE.trainNN = () => nnWatch(100);
ENGINE.resetNN = function() { nnStart(); nnShow(); nnWatch(200); };


/* ── Feature scaling ── */

const FS = { rawData: [], tried: new Set() };

/* The first feature spans six times as much as the second. */
function fsGenerateData() {
  FS.rawData = Array.from({ length: 30 }, () => {
    const f1 = Math.random() * 6, f2 = Math.random();
    return { f1, f2, y: 0.5 * f1 + 3 * f2 + gauss() * 0.3 };
  });
}

/* Move each feature by its middle and divide it by its spread; the methods
   differ in what they call middle and spread. */
function fsScale(data, method) {
  const [f1, f2] = ['f1', 'f2'].map(key => {
    const list = data.map(d => d[key]), sorted = list.slice().sort((a, b) => a - b);
    const at = share => sorted[Math.floor(sorted.length * share)];
    const m = mean(list);
    const [middle, spread] = method === 'minmax' ? [sorted[0], sorted[sorted.length - 1] - sorted[0]] :
      method === 'zscore' ? [m, Math.sqrt(mean(list.map(v => (v - m) ** 2)))] :
      [at(0.5), at(0.75) - at(0.25)];
    return list.map(v => (v - middle) / (spread || 1));
  });
  return data.map((d, i) => ({ f1: f1[i], f2: f2[i], y: d.y }));
}

/* Fit y = w1·f1 + w2·f2 + b by gradient descent. With b set to its best value
   at every step, the error is a bowl over the two weights: as steep in each
   direction as the features' variances and covariance make it. Every run takes
   the fixed step that suits its own bowl best, 2 / (steepest + flattest), so a
   difference in steps comes from the scaling and from nothing else. */
function fsDescend(data) {
  const n = data.length;
  const middle = key => mean(data.map(d => d[key]));
  const m = { f1: middle('f1'), f2: middle('f2'), y: middle('y') };
  const cov = (a, b) => data.reduce((sum, d) => sum + (d[a] - m[a]) * (d[b] - m[b]), 0) / n;
  const a = cov('f1', 'f1'), b = cov('f1', 'f2'), c = cov('f2', 'f2');
  const g1 = cov('f1', 'y'), g2 = cov('f2', 'y');

  const det = a * c - b * b;
  const best = { w1: (c * g1 - b * g2) / det, w2: (a * g2 - b * g1) / det };
  const mid = (a + c) / 2, half = Math.hypot((a - c) / 2, b);
  const steepest = mid + half, flattest = mid - half;
  const angle = Math.atan2(2 * b, a - c) / 2; // of the steepest direction

  const excess = w => {
    const u = w.w1 - best.w1, v = w.w2 - best.w2;
    return a * u * u + 2 * b * u * v + c * v * v;
  };
  const rate = 2 / (steepest + flattest);
  const path = [{ w1: 0, w2: 0 }];
  const start = excess(path[0]);
  while (path.length <= 5000) {
    const at = path[path.length - 1];
    if (excess(at) <= start / 10000) break;
    path.push({
      w1: at.w1 - rate * (a * at.w1 + b * at.w2 - g1),
      w2: at.w2 - rate * (b * at.w1 + c * at.w2 - g2),
    });
  }
  return { best, steepest, flattest, angle, start, path, steps: path.length - 1 };
}

function drawFS() {
  const s = setupCanvas('fsCanvas');
  if (!s) return;
  const { ctx, w, h } = s;
  const method = control('fsMethod'), raw = fsDescend(FS.rawData), scaled = fsDescend(fsScale(FS.rawData, method));
  ctx.clearRect(0, 0, w, h);
  const panelW = (w - 36) / 2, panelH = h - 70;
  drawFSPanel(ctx, 12, 34, panelW, panelH, 'Raw features', raw, ORANGE);
  drawFSPanel(ctx, 24 + panelW, 34, panelW, panelH, 'Scaled features', scaled, BLUE);
  setText('fsRawIter', raw.steps);
  setText('fsScaledIter', scaled.steps);
  setText('fsSpeedup', (raw.steps / scaled.steps).toFixed(0) + '×');
  return { method, speedup: raw.steps / scaled.steps };
}

/* One bowl seen from above. Both weights are drawn to the same scale, so the
   rings show its true shape. */
function drawFSPanel(ctx, ox, oy, pw, ph, label, run, color) {
  const w1s = run.path.map(p => p.w1).concat(run.best.w1), w2s = run.path.map(p => p.w2).concat(run.best.w2);
  const lo1 = Math.min(...w1s), hi1 = Math.max(...w1s), lo2 = Math.min(...w2s), hi2 = Math.max(...w2s);
  const scale = Math.min(pw / ((hi1 - lo1) * 1.5), ph / ((hi2 - lo2) * 1.25));
  const X = v => ox + pw / 2 + (v - (lo1 + hi1) / 2) * scale;
  const Y = v => oy + ph / 2 - (v - (lo2 + hi2) / 2) * scale;

  ctx.font = `12px ${SANS()}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED();
  ctx.fillText(label, ox + pw / 2, oy - 12);

  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, pw, ph);
  ctx.clip();
  ctx.strokeStyle = MUTED() + '66';
  ctx.lineWidth = 1;
  [1.6, 1, 0.5, 0.2, 0.05].forEach(level => {
    ctx.beginPath();
    ctx.ellipse(X(run.best.w1), Y(run.best.w2),
      Math.sqrt(run.start * level / run.steepest) * scale,
      Math.sqrt(run.start * level / run.flattest) * scale, -run.angle, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  run.path.forEach(p => ctx.lineTo(X(p.w1), Y(p.w2)));
  ctx.stroke();
  run.path.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(X(p.w1), Y(p.w2), i ? 2 : 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = TEXT();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(X(run.best.w1) - 6, Y(run.best.w2)); ctx.lineTo(X(run.best.w1) + 6, Y(run.best.w2));
  ctx.moveTo(X(run.best.w1), Y(run.best.w2) - 6); ctx.lineTo(X(run.best.w1), Y(run.best.w2) + 6);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = BORDER();
  ctx.lineWidth = 1;
  ctx.strokeRect(ox, oy, pw, ph);
  ctx.fillStyle = color;
  ctx.font = `bold 13px ${SANS()}`;
  ctx.fillText(run.steps + ' steps', ox + pw / 2, oy + ph + 20);
}

ENGINE.runFS = function() {
  const { method, speedup } = drawFS();
  FS.tried.add(method);
  checkHints('feature-scaling', {
    showRaw: true, methodMinmax: method === 'minmax', methodZscore: method === 'zscore', bothConverged: true,
  });
  checkChallenges('feature-scaling', { speedup, triedAll: FS.tried.size === 3 });
};
ENGINE.newFSData = function() {
  fsGenerateData();
  ENGINE.runFS();
};


/* ── Forecasting ──
   Every method answers the same question at every moment: what comes next,
   given only what has happened so far? Its settings are learnt from the first
   60 values and its errors counted on the last 20, which it has not seen.
   A method returns fitted (its guess for each moment) and ahead(h), its guess
   h steps past the end of the series. */

const TS = { data: [], train: 60, period: 12, comparing: false };

const TS_METHODS = {
  naive: ['Last value', []],
  snaive: ['Seasonal naive', ['Season']],
  ma: ['Moving average', ['Window']],
  wma: ['Weighted average', ['Window']],
  es: ['Exponential smoothing', ['Alpha']],
  holt: ["Holt's trend", ['Alpha', 'Beta']],
  hw: ['Holt-Winters', ['Alpha', 'Beta', 'Gamma', 'Season']],
  linear: ['Straight line', []],
  ar: ['AR(1)', []],
  kalman: ['Kalman filter', []],
  gp: ['Gaussian process', []],
  rnn: ['Simple RNN', []],
  lstm: ['LSTM', []],
};

/* The series. A seasonal one tells its period, so that the slider starts there. */
function tsSeries(kind) {
  const n = 80, at = f => Array.from({ length: n }, (_, i) => Math.max(1, f(i)));
  const walk = (start, step) => { let v = start; return at(i => { if (i) v = step(v, i); return v; }); };
  const seasonal = kind === 'trend-season' || kind === 'seasonal-only';
  TS.period = seasonal ? 8 + Math.floor(Math.random() * 9) : 12;
  const wave = i => Math.sin(2 * Math.PI * i / TS.period);
  const base = 40 + Math.random() * 30, start = 100 + Math.random() * 50, day = Math.sqrt(1 / 252);
  switch (kind) {
    case 'trend-season': { const up = 0.25 + Math.random() * 0.4, amp = 8 + Math.random() * 10; return at(i => base + up * i + amp * wave(i) + gauss() * 2.5); }
    case 'seasonal-only': { const amp = 10 + Math.random() * 10; return at(i => base + amp * wave(i) + gauss() * 2); }
    case 'trend-only': { const up = 0.3 + Math.random() * 0.5; return at(i => base + up * i + gauss() * 2.5); }
    case 'noisy-plateau': return at(() => base + gauss() * 4);
    case 'random-walk': return walk(base + 20, v => v + gauss() * 2.5);
    case 'stock-bull': return walk(start, v => v * Math.exp(0.0032 + 0.17 * day * gauss()));
    case 'stock-volatile': { let vol = 0.4; return walk(start, v => { vol = clamp(vol * Math.exp(0.25 * gauss()), 0.15, 0.9); return v * Math.exp(vol * day * gauss()); }); }
    case 'stock-crash': { const crash = 40 + Math.floor(Math.random() * 22); return walk(start, (v, i) => v * Math.exp(i >= crash && i < crash + 6 ? -0.045 + 0.02 * gauss() : 0.0015 + 0.16 * day * gauss())); }
    default: { const mid = start; return walk(start, v => v + 0.18 * (mid - v) + gauss() * 2); } // sideways: pulled back to the middle
  }
}

const tsForecast = {
  naive: d => ({ fitted: d.map((_, t) => (t ? d[t - 1] : null)), ahead: () => d[d.length - 1] }),

  snaive(d, { season }) {
    return { fitted: d.map((_, t) => (t >= season ? d[t - season] : null)), ahead: h => d[d.length - season + (h - 1) % season] };
  },

  ma(d, { win }, weigh = () => 1) {
    const next = list => {
      let sum = 0, weights = 0;
      for (let j = 1; j <= win; j++) { const w = weigh(win - j + 1); sum += w * list[list.length - j]; weights += w; }
      return sum / weights;
    };
    const longer = d.slice(); // past the end, its own guesses stand in for what it has not seen
    return {
      fitted: d.map((_, t) => (t >= win ? next(d.slice(0, t)) : null)),
      ahead(h) { while (longer.length < d.length + h) longer.push(next(longer)); return longer[d.length + h - 1]; },
    };
  },
  wma: (d, p) => tsForecast.ma(d, p, j => j),

  es(d, { alpha }) {
    let level = d[0];
    const fitted = d.map((v, t) => { const guess = t ? level : null; level += alpha * (v - level); return guess; });
    return { fitted, ahead: () => level };
  },

  holt(d, { alpha, beta }) {
    let level = d[1], trend = d[1] - d[0];
    const fitted = d.map((v, t) => {
      if (t < 2) return null;
      const guess = level + trend, before = level;
      level = guess + alpha * (v - guess);
      trend += beta * (level - before - trend);
      return guess;
    });
    return { fitted, ahead: h => level + h * trend };
  },

  /* Additive Holt-Winters. The first two seasons give the starting values. */
  hw(d, { alpha, beta, gamma, season }) {
    const one = mean(d.slice(0, season)), two = mean(d.slice(season, 2 * season));
    let trend = (two - one) / season, level = two + trend * (season - 1) / 2;
    const swing = Array.from({ length: season }, (_, i) => {
      const off = j => d[j * season + i] - ([one, two][j] + trend * (i - (season - 1) / 2));
      return (off(0) + off(1)) / 2;
    });
    const fitted = d.map((v, t) => {
      if (t < 2 * season) return null;
      const s = swing[t % season], guess = level + trend + s, before = level;
      level = alpha * (v - s) + (1 - alpha) * (level + trend);
      trend += beta * (level - before - trend);
      swing[t % season] = gamma * (v - level) + (1 - gamma) * s;
      return guess;
    });
    return { fitted, ahead: h => level + h * trend + swing[(d.length + h - 1) % season] };
  },

  /* A line through everything so far, fitted again at every moment. */
  linear(d) {
    const lineThrough = list => {
      const n = list.length, midT = (n - 1) / 2, midV = mean(list);
      let up = 0, wide = 0;
      list.forEach((v, t) => { up += (t - midT) * (v - midV); wide += (t - midT) ** 2; });
      return t => midV + up / wide * (t - midT);
    };
    const line = lineThrough(d);
    return { fitted: d.map((_, t) => (t < 5 ? null : lineThrough(d.slice(0, t))(t))), ahead: h => line(d.length - 1 + h) };
  },

  ar(d, { train }) {
    const from = d.slice(0, train - 1), to = d.slice(1, train), mf = mean(from), mt = mean(to);
    let both = 0, own = 0;
    from.forEach((v, i) => { both += (v - mf) * (to[i] - mt); own += (v - mf) ** 2; });
    const phi = both / (own || 1), next = v => mt + phi * (v - mf);
    return { fitted: d.map((_, t) => (t ? next(d[t - 1]) : null)), ahead: h => { let v = d[d.length - 1]; while (h--) v = next(v); return v; } };
  },

  /* A level that drifts and is seen through noise. How much of each it is gets
     picked by how likely each split makes the first 60 values. */
  kalman(d, { train }) {
    const run = (ratio, upTo) => {
      let x = d[0], P = 1, squares = 0, logs = 0;
      const fitted = [null];
      for (let t = 1; t < upTo; t++) {
        const spread = P + ratio, S = spread + 1, K = spread / S;
        fitted.push(x);
        squares += (d[t] - x) ** 2 / S;
        logs += Math.log(S);
        x += K * (d[t] - x);
        P = (1 - K) * spread;
      }
      return { fitted, x, cost: (upTo - 1) * Math.log(squares / (upTo - 1)) + logs };
    };
    let best = 0.01;
    for (let e = -3; e <= 2; e += 0.25) if (run(10 ** e, train).cost < run(best, train).cost) best = 10 ** e;
    const { fitted, x } = run(best, d.length);
    return { fitted, ahead: () => x };
  },

  /* A smooth curve with a bell-shaped kernel. Row t of the Cholesky factor
     holds just what is needed to guess value t from the values before it. */
  gp(d, { train }) {
    const mid = mean(d.slice(0, train)), power = mean(d.slice(0, train).map(v => (v - mid) ** 2)) || 1;
    const solve = (n, wide, noise) => {
      const kernel = far => Math.exp(-far * far / (2 * wide * wide)), L = [], z = [];
      const row = (t, upTo) => {
        const r = [];
        for (let j = 0; j < upTo; j++) {
          let v = kernel(t - j);
          for (let k = 0; k < j; k++) v -= r[k] * L[j][k];
          r.push(v / L[j][j]);
        }
        return r;
      };
      let cost = 0;
      for (let t = 0; t < n; t++) {
        const r = row(t, t);
        const rest = Math.sqrt(Math.max(1e-9, 1 + noise - r.reduce((a, v) => a + v * v, 0)));
        L.push(r.concat(rest));
        z.push(((d[t] - mid) - r.reduce((a, v, j) => a + v * z[j], 0)) / rest);
        cost += z[t] ** 2 / power / 2 + Math.log(rest);
      }
      const guess = r => mid + r.reduce((a, v, j) => a + v * z[j], 0);
      return { cost, fitted: () => L.map((r, t) => (t < 3 ? null : guess(r.slice(0, t)))), ahead: h => guess(row(n - 1 + h, n)) };
    };
    let best = null;
    [2, 3, 4, 6, 9, 14].forEach(wide => [0.02, 0.06, 0.2, 0.6].forEach(noise => {
      const { cost } = solve(train, wide, noise);
      if (!best || cost < best.cost) best = { cost, wide, noise };
    }));
    const all = solve(d.length, best.wide, best.noise);
    return { fitted: all.fitted(), ahead: all.ahead };
  },

  rnn: (d, p) => tsNetwork(d, p.train, tsRnnCell(8)),
  lstm: (d, p) => tsNetwork(d, p.train, tsLstmCell(6)),
};

/* ── Two networks with a memory ──
   A cell keeps its weights in one flat list. step(w, x, state) reads a value;
   back(w, seen, slope, grad) sends the error of one step back through it. */

function tsRnnCell(n) {
  const row = n + 2; // from the input, from the bias, from each unit
  return {
    n, size: n * row, start: () => new Float64Array(n),
    step(w, x, state) {
      const next = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        let z = w[i * row] * x + w[i * row + 1];
        for (let j = 0; j < n; j++) z += w[i * row + 2 + j] * state[j];
        next[i] = Math.tanh(z);
      }
      return { x, from: state, state: next, out: next };
    },
    back(w, seen, slope, grad) {
      const before = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const g = slope[i] * (1 - seen.state[i] ** 2);
        grad[i * row] += g * seen.x;
        grad[i * row + 1] += g;
        for (let j = 0; j < n; j++) { grad[i * row + 2 + j] += g * seen.from[j]; before[j] += g * w[i * row + 2 + j]; }
      }
      return before;
    },
  };
}

/* Its state is what it says (the first n numbers) and what it keeps (the rest).
   Four rows of weights a unit: forget, let in, let out, and the new content. */
function tsLstmCell(n) {
  const row = n + 2, sigmoid = z => 1 / (1 + Math.exp(-z));
  return {
    n, size: 4 * n * row, start: () => new Float64Array(2 * n),
    step(w, x, state) {
      const gates = [0, 1, 2, 3].map(g => Array.from({ length: n }, (_, i) => {
        const at = (g * n + i) * row;
        let z = w[at] * x + w[at + 1] + (g === 0 ? 1 : 0); // it starts out remembering
        for (let j = 0; j < n; j++) z += w[at + 2 + j] * state[j];
        return g === 3 ? Math.tanh(z) : sigmoid(z);
      }));
      const [f, a, o, c] = gates, next = new Float64Array(2 * n);
      for (let i = 0; i < n; i++) {
        next[n + i] = f[i] * state[n + i] + a[i] * c[i];
        next[i] = o[i] * Math.tanh(next[n + i]);
      }
      return { x, from: state, state: next, out: next, gates };
    },
    back(w, seen, slope, grad) {
      const before = new Float64Array(2 * n), [f, a, o, c] = seen.gates;
      for (let i = 0; i < n; i++) {
        const said = Math.tanh(seen.state[n + i]);
        const keep = slope[n + i] + slope[i] * o[i] * (1 - said * said);
        before[n + i] += keep * f[i];
        const into = [
          keep * seen.from[n + i] * f[i] * (1 - f[i]), keep * c[i] * a[i] * (1 - a[i]),
          slope[i] * said * o[i] * (1 - o[i]), keep * a[i] * (1 - c[i] * c[i]),
        ];
        into.forEach((g, k) => {
          const at = (k * n + i) * row;
          grad[at] += g * seen.x;
          grad[at + 1] += g;
          for (let j = 0; j < n; j++) { grad[at + 2 + j] += g * seen.from[j]; before[j] += g * w[at + 2 + j]; }
        });
      }
      return before;
    },
  };
}

/* Train a cell to guess the next value of the first `train` ones: through the
   whole stretch and all the way back again, 150 times, with Adam. */
function tsNetwork(d, train, cell) {
  const mid = mean(d.slice(0, train)), spread = Math.sqrt(mean(d.slice(0, train).map(v => (v - mid) ** 2))) || 1;
  const x = d.map(v => (v - mid) / spread), n = cell.n, size = cell.size + n + 1;
  const w = Float64Array.from({ length: size }, (_, i) => (i === size - 1 ? 0 : gauss() * 0.3));
  const answer = out => { let y = w[size - 1]; for (let i = 0; i < n; i++) y += w[cell.size + i] * out[i]; return y; };
  const m = new Float64Array(size), v = new Float64Array(size);
  for (let round = 1; round <= 150; round++) {
    const grad = new Float64Array(size), seen = [];
    let state = cell.start();
    for (let t = 0; t < train - 1; t++) { seen.push(cell.step(w, x[t], state)); state = seen[t].state; }
    let slope = cell.start();
    for (let t = train - 2; t >= 0; t--) {
      const miss = (answer(seen[t].out) - x[t + 1]) / (train - 1);
      for (let i = 0; i < n; i++) { grad[cell.size + i] += miss * seen[t].out[i]; slope[i] += miss * w[cell.size + i]; }
      grad[size - 1] += miss;
      slope = cell.back(w, seen[t], slope, grad);
    }
    const length = Math.sqrt(grad.reduce((a, g) => a + g * g, 0)), shorten = Math.min(1, 1 / (length || 1));
    for (let i = 0; i < size; i++) {
      const g = grad[i] * shorten;
      m[i] = 0.9 * m[i] + 0.1 * g;
      v[i] = 0.99 * v[i] + 0.01 * g * g;
      w[i] -= 0.02 * (m[i] / (1 - 0.9 ** round)) / (Math.sqrt(v[i] / (1 - 0.99 ** round)) + 1e-8);
    }
  }
  const fitted = [null];
  let state = cell.start(), next = 0;
  x.forEach(value => {
    const seen = cell.step(w, value, state);
    state = seen.state;
    next = answer(seen.out);
    fitted.push(next * spread + mid);
  });
  fitted.pop();
  const ahead = [next]; // past the end it reads its own guesses
  let on = state;
  return {
    fitted,
    ahead(h) {
      while (ahead.length < h) { const seen = cell.step(w, ahead[ahead.length - 1], on); on = seen.state; ahead.push(answer(seen.out)); }
      return ahead[h - 1] * spread + mid;
    },
  };
}

/* The errors of the last 20 guesses. */
function tsErrors(d, fitted) {
  const miss = d.slice(TS.train).map((v, i) => v - fitted[TS.train + i]);
  return {
    mae: mean(miss.map(Math.abs)),
    rmse: Math.sqrt(mean(miss.map(e => e * e))),
    mape: 100 * mean(miss.map((e, i) => Math.abs(e / d[TS.train + i]))),
  };
}
/* A method's run on the series. The networks take a moment to train and do not
   depend on any slider, so their run is kept until the series changes. */
function tsRun(method) {
  if (TS.trained[method]) return TS.trained[method];
  const run = tsForecast[method](TS.data, {
    train: TS.train, win: control('tsWindow'), season: control('tsSeason'),
    alpha: control('tsAlpha'), beta: control('tsBeta'), gamma: control('tsGamma'),
  });
  Object.assign(run, tsErrors(TS.data, run.fitted));
  if (method === 'rnn' || method === 'lstm') TS.trained[method] = run;
  return run;
}

function drawTS(run, horizon) {
  const s = setupCanvas('tsCanvas');
  if (!s) return;
  const { ctx, w, h } = s, d = TS.data, n = d.length;
  const future = Array.from({ length: horizon }, (_, i) => run.ahead(i + 1));
  const left = 40, right = 12, top = 34, bottom = 44, width = w - left - right, height = h - top - bottom;
  const seen = d.concat(future, run.fitted.filter(v => v !== null));
  const lo = Math.min(...seen), hi = Math.max(...seen), pad = (hi - lo) * 0.06 || 1;
  const X = t => left + t / (n - 1 + horizon) * width, Y = v => top + (1 - (v - lo + pad) / (hi - lo + 2 * pad)) * height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = tint(GREEN, 0.1);
  ctx.fillRect(X(TS.train - 0.5), top, X(n - 0.5 + (horizon ? 0 : -0.5)) - X(TS.train - 0.5), height);
  ctx.font = `12px ${SANS()}`;
  ctx.lineWidth = 0.5; ctx.strokeStyle = BORDER(); ctx.fillStyle = MUTED(); ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const v = lo + (hi - lo) * i / 4;
    ctx.beginPath(); ctx.moveTo(left, Y(v)); ctx.lineTo(left + width, Y(v)); ctx.stroke();
    ctx.fillText(v.toFixed(0), left - 6, Y(v) + 4);
  }
  ctx.textAlign = 'center';
  const under = top + height + 18;
  ctx.fillText('learns from these', X((TS.train - 1) / 2), under);
  ctx.fillText('scored', X((TS.train + n - 1) / 2), under);
  if (horizon > 5) ctx.fillText('future', X(n - 1 + horizon / 2), under);

  const line = (values, from, color, width_, dash) => {
    ctx.strokeStyle = color; ctx.lineWidth = width_; ctx.setLineDash(dash || []);
    ctx.beginPath();
    values.forEach((v, i) => { if (v !== null) ctx.lineTo(X(from + i), Y(v)); });
    ctx.stroke();
    ctx.setLineDash([]);
  };
  line(d, 0, BLUE, 1.5);
  line(run.fitted, 0, RED, 2);
  if (horizon) line([d[n - 1], ...future], n - 1, ORANGE, 2.5, [6, 4]);

  let at = left;
  ctx.textAlign = 'left';
  [[BLUE, 'Series'], [RED, 'Guess, one step ahead'], ...(horizon ? [[ORANGE, 'Future']] : [])].forEach(([color, name]) => {
    ctx.fillStyle = color; ctx.fillRect(at, 14, 14, 4);
    ctx.fillStyle = MUTED(); ctx.fillText(name, at + 19, 20);
    at += ctx.measureText(name).width + 36;
  });
}

ENGINE.forecastTS = function() {
  const method = control('tsMethod'), horizon = control('tsHorizon'), kind = control('tsDataType');
  const uses = TS_METHODS[method][1];
  ['Window', 'Alpha', 'Beta', 'Gamma', 'Season'].forEach(name => { document.getElementById('ts' + name + 'Row').hidden = !uses.includes(name); });
  const run = tsRun(method), base = tsRun('naive');
  const gain = 100 * (1 - run.mae / base.mae);
  drawTS(run, horizon);
  setText('tsMAE', run.mae.toFixed(2));
  setText('tsRMSE', run.rmse.toFixed(2));
  setText('tsMAPE', run.mape.toFixed(1) + '%');
  setText('tsGain', method === 'naive' ? 'the baseline' : Math.abs(gain) < 0.5 ? 'the same' : `${Math.abs(gain).toFixed(0)}% ${gain > 0 ? 'smaller' : 'larger'}`);
  if (TS.comparing) tsLeaderboard(method);

  const isStock = kind.startsWith('stock-'), alpha = control('tsAlpha');
  const hasSeason = kind === 'trend-season' || kind === 'seasonal-only';
  checkHints('timeseries-forecast', {
    methodNaive: method === 'naive', methodMA: method === 'ma' || method === 'wma',
    alphaLow: method === 'es' && alpha < 0.15, alphaHigh: method === 'es' && alpha > 0.8,
    seasonOff: uses.includes('Season') && hasSeason && control('tsSeason') !== TS.period,
    methodHW: method === 'hw', methodAR: method === 'ar', methodSNaive: method === 'snaive',
    isCrash: kind === 'stock-crash', isWalk: isStock || kind === 'random-walk',
    methodKalman: method === 'kalman', methodGP: method === 'gp', methodRNN: method === 'rnn', methodLSTM: method === 'lstm',
    comparedAll: TS.comparing,
  });
  checkChallenges('timeseries-forecast', {
    gain, methodES: method === 'es', hasSeason, isWalk: kind === 'random-walk', comparedAll: TS.comparing,
    isTrend: kind === 'trend-only',
  });
};

function tsLeaderboard(chosen) {
  const runs = Object.keys(TS_METHODS).map(id => ({ id, ...tsRun(id) })).sort((a, b) => a.mae - b.mae);
  document.getElementById('tsLeaderBody').innerHTML = runs.map((r, i) => `
    <tr class="${i ? '' : 'is-best'}${r.id === chosen ? ' is-chosen' : ''}">
      <td>${i + 1}</td><td>${TS_METHODS[r.id][0]}</td>
      <td>${r.mae.toFixed(2)}</td><td>${r.rmse.toFixed(2)}</td><td>${r.mape.toFixed(1)}%</td>
    </tr>`).join('');
}
ENGINE.compareAllTS = function(open = !TS.comparing) {
  TS.comparing = open;
  document.getElementById('tsLeaderboard').hidden = !open;
  const button = document.getElementById('tsCompare');
  button.textContent = open ? 'Hide the comparison' : 'Compare all';
  button.setAttribute('aria-expanded', String(open));
  ENGINE.forecastTS();
};
ENGINE.newTSData = function() {
  TS.data = tsSeries(control('tsDataType'));
  TS.trained = {};
  setControl('tsSeason', TS.period);
  ENGINE.forecastTS();
};


/* ── Principal components ── */

const PCA = { points: [], fit: null, projecting: false };

/* The middle of some points, and the two directions they vary in: how much
   (variance) and which way (a unit vector), the largest first. */
function principalAxes(points) {
  const n = points.length, mx = mean(points.map(p => p.x)), my = mean(points.map(p => p.y));
  let xx = 0, xy = 0, yy = 0;
  points.forEach(p => { xx += (p.x - mx) ** 2; xy += (p.x - mx) * (p.y - my); yy += (p.y - my) ** 2; });
  xx /= n - 1; xy /= n - 1; yy /= n - 1;
  const half = Math.hypot((xx - yy) / 2, xy), turn = Math.atan2(2 * xy, xx - yy) / 2;
  const u = [Math.cos(turn), Math.sin(turn)];
  return {
    x: mx, y: my,
    axes: [{ variance: (xx + yy) / 2 + half, u }, { variance: Math.max(0, (xx + yy) / 2 - half), u: [-u[1], u[0]] }],
  };
}

function drawPCA() {
  const p = openPlane('pcaCanvas', null, true);
  if (!p) return;
  const { ctx, X, Y } = p, fit = PCA.fit;
  if (fit && PCA.projecting) insidePlane(p, () => {
    const [ux, uy] = fit.axes[0].u;
    ctx.strokeStyle = tint(RED, 0.4); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(X(fit.x - 15 * ux), Y(fit.y - 15 * uy)); ctx.lineTo(X(fit.x + 15 * ux), Y(fit.y + 15 * uy)); ctx.stroke();
    ctx.lineWidth = 1;
    const onLine = PCA.points.map(pt => {
      const along = (pt.x - fit.x) * ux + (pt.y - fit.y) * uy;
      return { x: fit.x + along * ux, y: fit.y + along * uy };
    });
    onLine.forEach((q, i) => {
      ctx.beginPath(); ctx.moveTo(X(PCA.points[i].x), Y(PCA.points[i].y)); ctx.lineTo(X(q.x), Y(q.y)); ctx.stroke();
    });
    PCA.points.forEach(pt => drawPoint(p, pt, tint(BLUE, 0.3)));
    onLine.forEach(q => drawPoint(p, q, RED));
  });
  else PCA.points.forEach(pt => drawPoint(p, pt, BLUE));
  if (fit) fit.axes.forEach(({ variance, u }, i) => {
    const reach = Math.max(0.5, 2 * Math.sqrt(variance)), color = i ? GREEN : PURPLE;
    const x0 = X(fit.x), y0 = Y(fit.y), x1 = X(fit.x + reach * u[0]), y1 = Y(fit.y + reach * u[1]);
    const turn = Math.atan2(y1 - y0, x1 - x0);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1 + 8 * Math.cos(turn), y1 + 8 * Math.sin(turn));
    ctx.lineTo(x1 - 8 * Math.cos(turn - 0.7), y1 - 8 * Math.sin(turn - 0.7));
    ctx.lineTo(x1 - 8 * Math.cos(turn + 0.7), y1 - 8 * Math.sin(turn + 0.7));
    ctx.fill();
    ctx.font = `bold 14px ${SANS()}`; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = SURFACE();
    const tx = x1 + 26 * Math.cos(turn), ty = y1 + 22 * Math.sin(turn) + 5;
    ctx.strokeText('PC' + (i + 1), tx, ty); ctx.fillText('PC' + (i + 1), tx, ty);
  });
  if (PCA.points.length < 3) planeNote(p, 'Click to place at least three points');
}

ENGINE.computePCA = function() {
  const enough = PCA.points.length > 2;
  PCA.fit = enough ? principalAxes(PCA.points) : null;
  const total = enough ? PCA.fit.axes[0].variance + PCA.fit.axes[1].variance : 0;
  const share = total ? Math.round(PCA.fit.axes[0].variance / total * 100) : 0;
  setText('pcaPC1', enough ? share + '%' : '—');
  setText('pcaPC2', enough ? 100 - share + '%' : '—');
  setText('pcaCount', PCA.points.length);
  const button = document.getElementById('pcaProject');
  button.textContent = PCA.projecting ? 'Hide the projection' : 'Project onto PC1';
  button.setAttribute('aria-pressed', String(PCA.projecting));
  drawPCA();
  if (!enough) return;
  checkHints('pca-visualizer', { computed: true, pc1Pct: share, showProjection: PCA.projecting });
  checkChallenges('pca-visualizer', { computed: true, pc1Pct: share, enough: PCA.points.length >= 8 });
};
ENGINE.toggleProjection = function() {
  PCA.projecting = !PCA.projecting;
  ENGINE.computePCA();
};
/* A cloud at an angle, sometimes narrow and sometimes nearly round. */
ENGINE.samplePCA = function(thin = 0.3 + Math.random() * 1.2) {
  const turn = (0.15 + Math.random() * 0.7) * Math.PI / 2 * (Math.random() < 0.3 ? -1 : 1);
  PCA.points = Array.from({ length: 30 }, () => {
    const along = gauss() * 1.9, across = gauss() * thin;
    return { x: inPlane(5 + along * Math.cos(turn) - across * Math.sin(turn)), y: inPlane(5 + along * Math.sin(turn) + across * Math.cos(turn)) };
  });
  ENGINE.computePCA();
};
ENGINE.resetPCA = function() {
  PCA.points = [];
  ENGINE.computePCA();
};


/* ── Decision tree ── */

const DT = { points: [], tree: null, currentClass: 0 };

function dtGini(points) {
  if (!points.length) return 0;
  const p = points.filter(q => q.cls).length / points.length;
  return 1 - p * p - (1 - p) * (1 - p);
}
/* Try every place between two neighbouring points, on both axes, and keep the
   cut that leaves the two sides purest. */
function dtGrow(points, levels) {
  const ones = points.filter(p => p.cls).length;
  const leaf = { leaf: true, label: ones * 2 > points.length ? 1 : 0, count: points.length, gini: dtGini(points) };
  if (!levels || !leaf.gini) return leaf;
  let best = { gini: leaf.gini - 1e-9 };
  ['x', 'y'].forEach(axis => {
    const sorted = points.slice().sort((a, b) => a[axis] - b[axis]);
    let before = 0;
    for (let i = 1; i < sorted.length; i++) {
      before += sorted[i - 1].cls;
      if (sorted[i][axis] === sorted[i - 1][axis]) continue;
      const part = (count, of) => 2 * count * (1 - count / of); // Gini times the number of points
      const gini = (part(before, i) + part(ones - before, sorted.length - i)) / sorted.length;
      if (gini < best.gini) best = { gini, axis, at: (sorted[i][axis] + sorted[i - 1][axis]) / 2 };
    }
  });
  if (!best.axis) return leaf;
  return {
    axis: best.axis, at: best.at,
    low: dtGrow(points.filter(p => p[best.axis] <= best.at), levels - 1),
    high: dtGrow(points.filter(p => p[best.axis] > best.at), levels - 1),
  };
}
function dtPredict(tree, x, y) {
  while (!tree.leaf) tree = (tree.axis === 'x' ? x : y) <= tree.at ? tree.low : tree.high;
  return tree.label;
}
const dtLeaves = tree => (tree.leaf ? [tree] : dtLeaves(tree.low).concat(dtLeaves(tree.high)));
const dtDepth = tree => (tree.leaf ? 0 : 1 + Math.max(dtDepth(tree.low), dtDepth(tree.high)));
/* Each cut, and the box it runs through. */
function dtCuts(tree, box = { x: [0, 10], y: [0, 10] }) {
  if (tree.leaf) return [];
  const [from, to] = box[tree.axis];
  return [{ axis: tree.axis, at: tree.at, box },
    ...dtCuts(tree.low, { ...box, [tree.axis]: [from, tree.at] }), ...dtCuts(tree.high, { ...box, [tree.axis]: [tree.at, to] })];
}

function drawDT() {
  const fills = [tint(BLUE, 0.16), tint(RED, 0.16)];
  const p = openPlane('dtCanvas', DT.tree ? (x, y) => fills[dtPredict(DT.tree, x, y)] : null);
  if (!p) return;
  const { ctx, X, Y } = p;
  ctx.strokeStyle = TEXT();
  if (DT.tree) dtCuts(DT.tree).forEach(({ axis, at, box }, i) => {
    ctx.lineWidth = i ? 1.2 : 2.5; // the first cut is the thick one
    ctx.beginPath();
    if (axis === 'x') { ctx.moveTo(X(at), Y(box.y[0])); ctx.lineTo(X(at), Y(box.y[1])); }
    else { ctx.moveTo(X(box.x[0]), Y(at)); ctx.lineTo(X(box.x[1]), Y(at)); }
    ctx.stroke();
  });
  DT.points.forEach(pt => drawPoint(p, pt, pt.cls ? RED : BLUE, pt.cls));
  if (!DT.points.length) planeNote(p, 'Click to place points of both classes');
}

ENGINE.trainDT = function() {
  const n = DT.points.length, ones = DT.points.filter(p => p.cls).length, most = control('dtDepth');
  if (!ones || ones === n) {
    DT.tree = null;
    ['dtLeaves', 'dtAccuracy', 'dtLeftOut', 'dtGini'].forEach(id => setText(id, '—'));
    drawDT();
    return;
  }
  DT.tree = dtGrow(DT.points, most);
  const leaves = dtLeaves(DT.tree), depth = dtDepth(DT.tree);
  const own = DT.points.filter(p => dtPredict(DT.tree, p.x, p.y) === p.cls).length / n;
  const unseen = leftOutAccuracy(DT.points, points => { const t = dtGrow(points, most); return (x, y) => dtPredict(t, x, y); }, p => p.cls);
  setText('dtLeaves', leaves.length);
  setText('dtAccuracy', percent(own));
  setText('dtLeftOut', percent(unseen));
  setText('dtGini', (leaves.reduce((sum, l) => sum + l.gini * l.count, 0) / n).toFixed(2));
  const best = bestOfTried(DT, most, unseen);
  drawDT();
  checkHints('decision-tree', { trained: true, depth, accuracy: Math.round(own * 100) });
  checkChallenges('decision-tree', { accuracy: Math.round(own * 100), best, depth, pointCount: n });
};
/* The true border is a slant, which a tree can only climb in steps, and near it
   some points fall on the wrong side. */
ENGINE.sampleDT = function() {
  const slope = 0.7 + Math.random() * 0.6;
  DT.points = Array.from({ length: 100 }, () => {
    const x = 0.4 + Math.random() * 9.2, y = 0.4 + Math.random() * 9.2;
    return { x, y, cls: y - 5 < slope * (x - 5) + gauss() * 1.9 ? 1 : 0 };
  });
  ENGINE.trainDT();
};
ENGINE.toggleDTClass = function() {
  DT.currentClass = 1 - DT.currentClass;
  setText('dtClassToggle', DT.currentClass ? 'Placing red squares' : 'Placing blue circles');
};
ENGINE.resetDT = function() {
  DT.points = [];
  ENGINE.trainDT();
};


/* ── Anomaly detection ── a bell curve in two dimensions over all the points. */

const AD = { points: [], fit: null, reach: 0, placeOutlier: false };

function drawAD() {
  const p = openPlane('adCanvas', null, true);
  if (!p) return;
  const { ctx, X, Y } = p, fit = AD.fit;
  if (fit) insidePlane(p, () => {
    const [one, two] = fit.axes.map(a => Math.sqrt(a.variance)), [ux, uy] = fit.axes[0].u;
    const ring = reach => {
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const a = i / 80 * 2 * Math.PI, along = reach * one * Math.cos(a), across = reach * two * Math.sin(a);
        ctx.lineTo(X(fit.x + along * ux - across * uy), Y(fit.y + along * uy + across * ux));
      }
    };
    ctx.strokeStyle = tint(BLUE, 0.35); ctx.lineWidth = 1;
    [1, 2].forEach(r => { ring(r); ctx.stroke(); });
    ring(AD.reach);
    ctx.fillStyle = tint(BLUE, 0.08); ctx.fill();
    ctx.strokeStyle = BLUE; ctx.lineWidth = 2.5; ctx.stroke();
  });
  AD.points.forEach(pt => {
    drawPoint(p, pt, pt.outlier ? RED : BLUE, pt.outlier);
    if (!pt.flagged) return;
    ctx.beginPath(); ctx.arc(X(pt.x), Y(pt.y), 11, 0, Math.PI * 2);
    ctx.strokeStyle = ORANGE; ctx.lineWidth = 3; ctx.stroke();
  });
  if (AD.points.length < 3) planeNote(p, 'Click to place at least three points');
}

ENGINE.detectAD = function() {
  const limit = control('adThresh');
  AD.fit = AD.points.length > 2 ? principalAxes(AD.points) : null;
  if (AD.fit) AD.fit.axes.forEach(a => { a.variance += 0.01; }); // so that points on a line still have a width
  // Of points drawn from a bell curve in two dimensions, this share lies within reach.
  AD.reach = Math.sqrt(-2 * Math.log(1 - limit / 100));
  AD.points.forEach(pt => {
    if (!AD.fit) { pt.flagged = false; return; }
    const dx = pt.x - AD.fit.x, dy = pt.y - AD.fit.y;
    pt.flagged = AD.fit.axes.reduce((sum, { variance, u }) => sum + (dx * u[0] + dy * u[1]) ** 2 / variance, 0) > AD.reach ** 2;
  });
  const outliers = AD.points.filter(p => p.outlier), found = outliers.filter(p => p.flagged).length;
  const wrong = AD.points.filter(p => p.flagged && !p.outlier).length;
  setText('adFlagged', AD.fit ? found + wrong : '—');
  setText('adDetPct', AD.fit && outliers.length ? `${found} of ${outliers.length}` : '—');
  setText('adFalse', AD.fit ? wrong : '—');
  drawAD();
  if (!AD.fit) return;
  checkHints('anomaly-detection', { detected: true, threshHigh: limit >= 98, threshLow: limit <= 91, masked: outliers.length > 0 && found < outliers.length });
  checkChallenges('anomaly-detection', {
    allOutliersFound: outliers.length > 0 && found === outliers.length, noFalsePos: !wrong,
    masked: outliers.length >= 8 && found * 2 <= outliers.length,
  });
};
/* A leaning cloud, and four points well outside it. */
ENGINE.sampleAD = function() {
  const turn = Math.random() * Math.PI, at = (along, across, outlier) => ({
    x: inPlane(5 + along * Math.cos(turn) - across * Math.sin(turn)),
    y: inPlane(5 + along * Math.sin(turn) + across * Math.cos(turn)), outlier, flagged: false,
  });
  AD.points = Array.from({ length: 60 }, () => at(gauss() * 1.2, gauss() * 0.7, false));
  const from = Math.random() * 2 * Math.PI;
  for (let i = 0; i < 4; i++) {
    const a = from + (i + Math.random() * 0.6) * Math.PI / 2, far = 3.7 + Math.random() * 0.8;
    AD.points.push(at(far * 1.2 * Math.cos(a), far * 0.7 * Math.sin(a), true));
  }
  ENGINE.detectAD();
};
ENGINE.toggleADType = function() {
  AD.placeOutlier = !AD.placeOutlier;
  setText('adTypeToggle', AD.placeOutlier ? 'Placing outliers' : 'Placing normal points');
};
ENGINE.resetAD = function() {
  AD.points = [];
  ENGINE.detectAD();
};


/* ── What each activity does when it opens ── */

const DRAWS = {
  'linear-regression'() {
    once('lr', ENGINE.newLR);
    drawLR();
    onPlaneTap('lrCanvas', pt => { LR.points.push(pt); lrSolve(); });
    ['lrRate', 'lrIter'].forEach(id => onControl(id, lrSolve));
  },
  'k-means'() {
    once('km', () => { kmScatter(3); kmSolve(); });
    drawKM();
    onPlaneTap('kmCanvas', pt => { KM.points.push({ ...pt, cluster: -1 }); KM.groups = 0; kmSolve(); });
    onControl('kmK', kmSolve);
  },
  'classification-boundary'() {
    once('cb', ENGINE.sampleCB);
    drawCB();
    onPlaneTap('cbCanvas', (pt, e) => {
      CB.points.push({ ...pt, label: e.shiftKey ? 1 - CB.currentClass : CB.currentClass });
      ENGINE.trainCB();
    });
    ['cbAlgo', 'cbK'].forEach(id => onControl(id, ENGINE.trainCB));
  },
  'neural-network'() {
    once('nn', () => nnRetrain());
    drawNN();
    ['nnDataset', 'nnNeurons', 'nnLR', 'nnActivation'].forEach(id => onControl(id, () => nnRetrain()));
  },
  'feature-scaling'() {
    once('fs', ENGINE.newFSData);
    drawFS();
    onControl('fsMethod', ENGINE.runFS);
  },
  'timeseries-forecast'() {
    once('ts', ENGINE.newTSData);
    drawTS(tsRun(control('tsMethod')), control('tsHorizon'));
    onControl('tsDataType', ENGINE.newTSData);
    ['tsMethod', 'tsWindow', 'tsAlpha', 'tsBeta', 'tsGamma', 'tsSeason', 'tsHorizon'].forEach(id => onControl(id, ENGINE.forecastTS));
  },
  'pca-visualizer'() {
    once('pca', () => ENGINE.samplePCA(0.6));
    drawPCA();
    onPlaneTap('pcaCanvas', pt => { PCA.points.push(pt); ENGINE.computePCA(); });
  },
  'decision-tree'() {
    once('dt', ENGINE.sampleDT);
    drawDT();
    onPlaneTap('dtCanvas', (pt, e) => {
      DT.points.push({ ...pt, cls: e.shiftKey ? 1 - DT.currentClass : DT.currentClass });
      ENGINE.trainDT();
    });
    onControl('dtDepth', ENGINE.trainDT);
  },
  'anomaly-detection'() {
    once('ad', ENGINE.sampleAD);
    drawAD();
    onPlaneTap('adCanvas', (pt, e) => {
      AD.points.push({ ...pt, outlier: e.shiftKey ? !AD.placeOutlier : AD.placeOutlier, flagged: false });
      ENGINE.detectAD();
    });
    onControl('adThresh', ENGINE.detectAD);
  },
};


/* ── "Teach me" ── the demonstration that runs beside the steps in NARRATIONS. */

ENGINE.teachLinear = function() {
  ENGINE.newLR();
  ENGINE.showNoLine();
  showNarration('linear-regression', 0);
  setTimeout(() => showNarration('linear-regression', 1), 2500);
  setTimeout(() => {
    showNarration('linear-regression', 2);
    lrDescend(0.03, 100, 90, step => { if (step === 12) showNarration('linear-regression', 3); },
      () => showNarration('linear-regression', 4));
  }, 5000);
};

ENGINE.teachKMeans = function() {
  setControl('kmK', 3);
  kmScatter(3);
  kmShow({ centroids: [], of: KM.points.map(() => -1), step: 0 });
  showNarration('k-means', 0);
  setTimeout(() => { KM.runs++; kmShow(kmStart(3)); showNarration('k-means', 1); }, 2500);
  let round = 0;
  const next = () => {
    if (KM.converged) { showNarration('k-means', 4); return; }
    ENGINE.stepKM();
    showNarration('k-means', Math.min(2 + round++, 3));
    setTimeout(next, 2500);
  };
  setTimeout(next, 5000);
};

ENGINE.teachClassification = function() {
  const show = k => () => { setControl('cbAlgo', 'knn'); setControl('cbK', k); ENGINE.trainCB(); };
  tour('classification-boundary', [() => { show(5)(); ENGINE.sampleCB(); }, null, show(1), show(15), null]);
};

ENGINE.teachNN = function() {
  setControl('nnDataset', 'xor');
  setControl('nnNeurons', 6);
  setControl('nnActivation', 'tanh');
  nnRetrain(0);
  showNarration('neural-network', 0);
  setTimeout(() => showNarration('neural-network', 1), 3000);
  setTimeout(() => { showNarration('neural-network', 2); nnWatch(300); }, 6500);
  setTimeout(() => showNarration('neural-network', 3), 9500);
  setTimeout(() => showNarration('neural-network', 4), 13000);
};

ENGINE.teachFeatureScaling = function() {
  tour('feature-scaling', [ENGINE.newFSData, null, null, null]);
};

ENGINE.teachTimeseries = function() {
  const show = method => () => { setControl('tsMethod', method); ENGINE.forecastTS(); };
  tour('timeseries-forecast', [
    () => { setControl('tsDataType', 'trend-season'); setControl('tsMethod', 'naive'); ENGINE.newTSData(); },
    show('ma'), show('es'), show('hw'), () => ENGINE.compareAllTS(true),
  ]);
};

ENGINE.teachPCA = function() {
  tour('pca-visualizer', [
    () => { PCA.projecting = false; ENGINE.samplePCA(0.5); }, null, null,
    () => { if (!PCA.projecting) ENGINE.toggleProjection(); },
  ]);
};

ENGINE.teachDecisionTree = function() {
  const show = depth => () => { setControl('dtDepth', depth); ENGINE.trainDT(); };
  tour('decision-tree', [() => { setControl('dtDepth', 1); ENGINE.sampleDT(); }, null, show(2), show(6), null]);
};

ENGINE.teachAnomaly = function() {
  tour('anomaly-detection', [() => { setControl('adThresh', 95); ENGINE.sampleAD(); }, null, null, null]);
};
