/* ═══════════════════════════════════════════════════════════════
   ML Lab — Activities Data & Content Builder
   Interactive ML sandbox activities
   ═══════════════════════════════════════════════════════════════ */

/* ── Formula Decoder helper ─────────────────────────────────── */
/* ── Narrator ────────────────────────────────────────────────── */
const NARRATIONS = {
  'linear-regression': [
    'Scattered points and no model yet. The goal: the straight line that fits them best.',
    'Gradient descent has to start somewhere. Here it starts with a flat line along the bottom: a terrible fit, and that is fine.',
    'It begins. At every step it measures how far off the line is at each point, then nudges slope and intercept in the direction that makes the total error smaller.',
    'The thin red lines are the residuals: the gap between each point and what the line predicts. Gradient descent shrinks them step by step.',
    'Settled. No other line has a noticeably smaller mean squared error, the average of the squared gaps. That is linear regression.',
  ],
  'k-means': [
    'We have a cloud of points with no labels. K-Means will discover natural groups without being told anything about them.',
    'K of the points are picked at random as starting centres, the numbered rings. Think of them as team captains who do not know their teams yet.',
    'First half of a step: every point joins its nearest centre. The coloured regions show which centre owns each part of the plane.',
    'Second half: each centre moves to the middle of its points. Now some points may be closer to another centre than before, so it starts over.',
    'It stops when no point wants to change teams. Where it stops depends on where it started: press Run all a few times and compare the inertia.',
  ],
  'classification-boundary': [
    'Two classes, blue circles and red squares, that overlap a little. The task: say where one ends and the other begins.',
    'KNN (K-Nearest Neighbours) answers "which class does a new point belong to?" by looking at the K closest training points and taking a majority vote.',
    'K = 1: the border bends around every single point, and the model is 100% right about its own points. That is memory, not skill. Look at the left-out points: there it does worse.',
    'K = 15: fifteen neighbours vote, so one odd point changes nothing. The border is smooth, it is wrong about some of its own points, and it usually does better on the left-out ones.',
    'The coloured background is the answer the model would give at every spot. Its mistakes sit near the border, where the classes overlap: no model can remove those.',
  ],
  'neural-network': [
    'A neural network is just a chain of simple computations. Data flows in, each layer transforms it, and a prediction comes out the other side.',
    'This is XOR: opposite corners belong together, so no single line can split the classes. The hidden layer lets the network bend its border.',
    'Training starts. In each epoch the network answers for every point, measures how wrong it was (the loss), and backpropagation moves every weight a little.',
    'The border goes from arbitrary to four clean corners, and the loss curve beside it falls.',
    'A loss near 0 means confident and right. Now try 2 neurons, then the spiral: a network that is too small cannot bend enough.',
  ],
  'feature-scaling': [
    'Two features go into the same prediction. The first runs from 0 to 6, the second only from 0 to 1.',
    'Left: the raw features. The error forms a long, narrow valley, steep one way and nearly flat the other, so gradient descent zigzags between its walls.',
    'Right: the same data after scaling. Both features have the same spread, the valley becomes a round bowl, and each step points almost straight at the best fit.',
    'Both end at the same prediction. The scaled one gets there in a fraction of the steps, which is why scaling comes before training.',
  ],
  'timeseries-forecast': [
    'Blue is a series of 80 values. Red is the forecast, made one step at a time from what came before. The simplest forecast of all says that the next value will be like the last one. Every other method has to beat that.',
    'A moving average says the next value will be the mean of the last few. That removes noise, but it lags behind: on a swinging series it does worse than the last value alone.',
    'Exponential smoothing gives recent values more weight. A high alpha follows the series closely, a low one smooths more and lags more.',
    'Holt-Winters keeps track of three things: the level, the trend, and how each part of the season differs. It knows a peak is due before it comes.',
    'All thirteen, ranked by their error on the last 20 values, which none of them learnt from. Now choose Random walk: there, almost nothing beats the last value.',
  ],
  'pca-visualizer': [
    'PCA finds the direction in which the points spread out the most. Draw an ellipse around the cloud, and it is the long axis.',
    'The purple arrow is PC1, the direction of greatest variance. Knowing where a point lies along it tells you most of what there is to know.',
    'The green arrow is PC2, at a right angle to PC1. It has the variance that is left, so the two always add up to 100%.',
    'Projected: every point is moved to the nearest place on PC1. Two numbers per point have become one, and only the spread along PC2 is lost. That is dimensionality reduction.',
  ],
  'decision-tree': [
    'A decision tree asks yes-or-no questions, such as: is x above 4.5? One question, one straight cut through the plane.',
    'It tries every possible cut and keeps the one that leaves the two sides purest. Purity is measured as Gini impurity: 0 when a side holds only one class.',
    'Depth 2: each side is cut once more. The true border here is a slant, and a tree can only climb it in steps.',
    'Depth 6: the tree now cuts out small boxes around single points. It is nearly always right about its own points, but look at the left-out ones: the extra cuts taught it noise. That is overfitting.',
    'Move the depth and watch the two accuracies part. The best depth is where the left-out one is highest, not the first one.',
  ],
  'anomaly-detection': [
    'Anomaly detection finds the odd ones out. The assumption: normal points crowd together, and anomalies lie far from the crowd.',
    'A bell curve in two dimensions is fitted to all the points: a centre, and a spread that may lean. The thin rings are one and two standard deviations out.',
    'Distance is counted in those rings, not in centimetres. That is the Mahalanobis distance: a point can be close to the centre and still odd, if it lies across the direction the cloud leans.',
    'The thick ring is the threshold: 95% of ordinary points should fall inside. Raise it and only the most extreme are flagged. Lower it and ordinary points get flagged too.',
  ],
};

const SECTIONS = [
  { id:'sec-ml-lab', title:'Machine learning lab', topics:['linear-regression','k-means','classification-boundary','neural-network','feature-scaling','timeseries-forecast','pca-visualizer','decision-tree','anomaly-detection'] },
];

const TOPICS = SECTIONS.flatMap(s => s.topics);

const TOPIC_NAMES = {
  'linear-regression':       'Linear Regression Playground',
  'k-means':                 'K-Means Clustering',
  'classification-boundary': 'Classification Boundary',
  'neural-network':          'Neural Network Builder',
  'feature-scaling':         'Feature Scaling Demo',
  'timeseries-forecast':     'Timeseries Forecasting',
  'pca-visualizer':          'PCA Visualization',
  'decision-tree':           'Decision Tree',
  'anomaly-detection':       'Anomaly Detection',
};

/* ── Full activity data for search ── */
const TOPIC_DATA = [
  { id:'linear-regression', num:'01', title:'Linear Regression Playground', category:'Machine learning lab', keywords:['regression','gradient descent','MSE','loss','slope','intercept','learning rate','fit','line','scatter'], content:'Place points and watch gradient descent fit a line. Change the learning rate and see how many steps it needs.' },
  { id:'k-means', num:'02', title:'K-Means Clustering', category:'Machine learning lab', keywords:['clustering','centroids','k-means','unsupervised','voronoi','iteration','convergence','elbow'], content:'Place points, choose K, and step through the K-Means algorithm: watch centroids move and clusters form.' },
  { id:'classification-boundary', num:'03', title:'Classification Boundary', category:'Machine learning lab', keywords:['classification','KNN','logistic regression','decision boundary','supervised','binary','classes'], content:'Place two classes of points and watch how KNN or Logistic Regression draws a decision boundary between them.' },
  { id:'neural-network', num:'04', title:'Neural Network Builder', category:'Machine learning lab', keywords:['neural network','deep learning','layers','neurons','activation','sigmoid','relu','backpropagation','XOR','spiral'], content:'Build a small neural network, pick a dataset, and watch it learn a decision boundary epoch by epoch.' },
  { id:'feature-scaling', num:'05', title:'Feature Scaling Demo', category:'Machine learning lab', keywords:['feature scaling','normalization','standardization','min-max','z-score','gradient descent','convergence'], content:'The same data on two scales. See how many more steps gradient descent needs when one feature is much larger than the other.' },
  { id:'timeseries-forecast', num:'06', title:'Timeseries Forecasting', category:'Machine learning lab', keywords:['timeseries','forecasting','moving average','exponential smoothing','holt-winters','autoregressive','seasonal naive','trend','seasonality','MAE','RMSE','MAPE','compare','projection','kalman filter','gaussian process','RNN','LSTM','neural network','deep learning'], content:'Forecast series with a trend, a season or neither, with 13 methods from the last value to an LSTM, and see which of them beat the simplest.' },
  { id:'pca-visualizer', num:'07', title:'PCA Visualization', category:'Machine learning lab', keywords:['PCA','principal component analysis','dimensionality reduction','eigenvector','eigenvalue','covariance','projection','variance'], content:'Plot 2D data, compute principal components, show eigenvectors and project data along the first principal component.' },
  { id:'decision-tree', num:'08', title:'Decision Tree', category:'Machine learning lab', keywords:['decision tree','random forest','classifier','gini impurity','split','depth','leaves','axis-aligned','regions'], content:'Build a simple decision tree classifier, visualize the splits on 2D data with colored regions.' },
  { id:'anomaly-detection', num:'09', title:'Anomaly Detection', category:'Machine learning lab', keywords:['anomaly','outlier','Gaussian','Mahalanobis','covariance','threshold','envelope','detection'], content:'Place normal and outlier points, fit a Gaussian envelope, see which points get flagged as anomalies.' },
];

/* ── Hints system ── */
const HINTS = {
  'linear-regression': [
    { id:'lr-first-point',         trigger:'pointCount<5',   message:'With so few points, one of them can turn the whole line.' },
    { id:'lr-high-lr',             trigger:'diverged',        message:'The learning rate is too high: every step overshoots by more than the last, so the line never settles. Lower it.' },
    { id:'lr-low-lr',              trigger:'learningRate<0.01',message:'A very small learning rate gets there, but it needs many steps.' },
    { id:'lr-good-fit',            trigger:'mse<0.3',        message:'The points lie close to a line: little of their variation is left unexplained.' },
    { id:'lr-after-fit',           trigger:'fitted',         message:'The line minimizes the total squared vertical distance to all points.' },
  ],
  'k-means': [
    { id:'km-high-k',              trigger:'tooManyK',       message:'There are fewer natural groups than clusters now, so one group has been cut in two. Inertia falls all the same.' },
    { id:'km-converged',           trigger:'converged',      message:'Settled: no point wants to change centre.' },
    { id:'km-rerun',               trigger:'runCount>=2',    message:'Other starting centres can end in another result. Moving K shows the best of ten starts; Run all shows a single one.' },
    { id:'km-step-explain',        trigger:'stepCount==1',   message:'Each step: 1) assign every point to its nearest centroid, 2) move centroids to the mean of their cluster.' },
  ],
  'classification-boundary': [
    { id:'cb-imbalanced',    trigger:'imbalanced',       message:'Classes are imbalanced: the boundary may be biased toward the larger class.' },
    { id:'cb-knn-high',      trigger:'k>7',              message:'A higher K gives a smoother border, but it can smooth away a real corner too.' },
    { id:'cb-knn-low',       trigger:'k==1',             message:'At K = 1 each point is its own nearest neighbour, so the model is always right about its own points. Only the left-out points show what it is worth.' },
    { id:'cb-trained',       trigger:'trained',          message:'The coloured areas show what the model would answer. Points near the border are the hardest.' },
  ],
  'neural-network': [
    { id:'nn-first-train',   trigger:'epoch>=1',         message:'Every epoch moves all the weights by backpropagation. A changed setting starts a new network.' },
    { id:'nn-slow',          trigger:'lossHigh',         message:'The loss is still high: this network is too small, stuck, or still learning. Try more neurons, or new weights.' },
    { id:'nn-xor',           trigger:'datasetXOR',       message:'XOR cannot be solved without a hidden layer: no single line separates it.' },
    { id:'nn-overfit',       trigger:'epoch>=300',       message:'More epochs always lower the loss on these points. Whether that helps on new ones is another question.' },
    { id:'nn-relu',          trigger:'activationRelu',   message:'ReLU gives straight edges and corners. A neuron can also get stuck at 0 and stop learning.' },
  ],
  'feature-scaling': [
    { id:'fs-raw',           trigger:'showRaw',          message:'Without scaling, features on larger scales dominate gradient descent.' },
    { id:'fs-minmax',        trigger:'methodMinmax',     message:'Min-Max maps a feature to 0–1, so a single extreme value squeezes all the others together.' },
    { id:'fs-zscore',        trigger:'methodZscore',     message:'Z-score gives every feature mean 0 and standard deviation 1.' },
    { id:'fs-speedup',       trigger:'bothConverged',    message:'Both reach the same best fit. Only the number of steps differs.' },
  ],
  'timeseries-forecast': [
    { id:'ts-off',           trigger:'seasonOff',        message:'The season length does not match the series. Look at the distance between two peaks, and set it to that.' },
    { id:'ts-naive',         trigger:'methodNaive',      message:'The last value is the baseline. A method that does not beat it has added nothing.' },
    { id:'ts-ma',            trigger:'methodMA',         message:'A moving average removes noise but lags behind every change.' },
    { id:'ts-es-low',        trigger:'alphaLow',         message:'A low alpha smooths a lot, so the forecast is slow to follow.' },
    { id:'ts-es-high',       trigger:'alphaHigh',        message:'With alpha near 1, exponential smoothing is nearly the same as the last value.' },
    { id:'ts-hw',            trigger:'methodHW',         message:'Holt-Winters follows the level, the trend and the season, each with its own smoothing.' },
    { id:'ts-ar',            trigger:'methodAR',         message:'AR(1) goes from the last value a little of the way back towards the mean.' },
    { id:'ts-snaive',        trigger:'methodSNaive',     message:'Seasonal naive repeats what happened one season ago. On seasonal series it is hard to beat.' },
    { id:'ts-walk',          trigger:'isWalk',           message:'Each value is the one before plus something random, so the past says nothing about the next step. The last value is the best guess there is.' },
    { id:'ts-crash',         trigger:'isCrash',          message:'Nothing before the crash says that it is coming. Compare how fast the methods recover from it.' },
    { id:'ts-kalman',        trigger:'methodKalman',     message:'The Kalman filter here is exponential smoothing that finds its own alpha, from how noisy the series is.' },
    { id:'ts-gp',            trigger:'methodGP',         message:'A Gaussian process draws a smooth curve through the past, and falls back to the mean when it looks far ahead.' },
    { id:'ts-rnn',           trigger:'methodRNN',        message:'A small recurrent network, trained in your browser on 60 values. That is very little data for it, and it shows.' },
    { id:'ts-lstm',          trigger:'methodLSTM',       message:'An LSTM decides what to keep and what to forget. With 60 values to learn from, simpler methods often beat it.' },
    { id:'ts-compare',       trigger:'comparedAll',      message:'One series and 20 values is a small test. Press New series a few times and see which methods stay near the top.' },
  ],
  'pca-visualizer': [
    { id:'pca-projected',    trigger:'showProjection',   message:'The red dots are the points moved onto PC1. How far each one moved is what is lost.' },
    { id:'pca-equal',        trigger:'pc1Pct<60',        message:'The variance is shared almost equally: the cloud is round, and which way PC1 points is mostly chance.' },
    { id:'pca-high-var',     trigger:'pc1Pct>=90',       message:'PC1 has nearly all the variance, so little is lost by dropping PC2.' },
    { id:'pca-computed',     trigger:'computed',         message:'Click to add a point far away and see how much a single one can turn the arrows.' },
  ],
  'decision-tree': [
    { id:'dt-trained',       trigger:'trained',          message:'The thick line is the first cut. Each coloured box is a leaf.' },
    { id:'dt-deep',          trigger:'depth>=5',         message:'Look for small boxes around one or two points: that is noise the tree has learnt by heart.' },
    { id:'dt-shallow',       trigger:'depth==1',         message:'A tree with one cut is called a decision stump. On its own it is weak; hundreds of them make a boosted model.' },
    { id:'dt-perfect',       trigger:'accuracy==100',    message:'Right about every one of its own points. Compare with the left-out ones before you trust it.' },
  ],
  'anomaly-detection': [
    { id:'ad-masked',        trigger:'masked',           message:'The outliers count in the fit too, so they stretch the ring that should catch them. This is called masking.' },
    { id:'ad-high-thresh',   trigger:'threshHigh',       message:'A higher threshold flags fewer points, and starts to miss some that are really odd.' },
    { id:'ad-low-thresh',    trigger:'threshLow',        message:'A lower threshold catches more, and flags ordinary points along with them.' },
    { id:'ad-detected',      trigger:'detected',         message:'Orange rings mark the flagged points. A red square without one is an outlier that was missed.' },
  ],
};

/* ── Challenges ── */
const CHALLENGES = {
  'linear-regression': [
    { id:'lr-c1', title:'Close to the line', objective:'Get the mean squared error below 0.3',               checkFn:'mse<0.3&&fitted' },
    { id:'lr-c2', title:'Fast learner',     objective:'Find a learning rate that settles in under 18 steps',  checkFn:'iterations<18&&converged' },
  ],
  'k-means': [
    { id:'km-c1', title:'Quick start',      objective:'Settle into 5 clusters in 4 steps or fewer',          checkFn:'converged&&stepCount<=4&&k==5' },
    { id:'km-c2', title:'Find the elbow',   objective:'Press New data, try at least three values of K, and stop at the one after which the inertia hardly falls',                   checkFn:'foundGroups' },
  ],
  'classification-boundary': [
    { id:'cb-c1', title:'Learnt by heart', objective:'Be 100% right about the model\'s own points, and see what that is worth on the left-out ones', checkFn:'accuracy==100&&knn' },
    { id:'cb-c2', title:'The best K',      objective:'Try at least four values of K on the same points, and stop at the one that does best on the left-out ones', checkFn:'best&&knn' },
  ],
  'neural-network': [
    { id:'nn-c1', title:'Unwind it',       objective:'Get 95% of the spiral right',                          checkFn:'right>=95&&datasetSpiral' },
    { id:'nn-c2', title:'Three is enough',  objective:'Get 95% of Circle right with only 3 hidden neurons',   checkFn:'right>=95&&neuronCount<=3&&datasetCircle' },
  ],
  'feature-scaling': [
    { id:'fs-c1', title:'Forty times',     objective:'Find data where scaling needs 40 times fewer steps', checkFn:'speedup>=40' },
    { id:'fs-c2', title:'Try them all',     objective:'Use all three scaling methods',                       checkFn:'triedAll' },
  ],
  'timeseries-forecast': [
    { id:'ts-c1', title:'Less is more',   objective:'On Noisy plateau, make the error 15% smaller than the last value\'s with exponential smoothing', checkFn:'gain>=15&&methodES' },
    { id:'ts-c2', title:'Catch the season', objective:'On a seasonal series, make the error 50% smaller than the last value\'s',      checkFn:'gain>=50&&hasSeason' },
    { id:'ts-c3', title:'All thirteen',   objective:'Compare all methods on one series',                                        checkFn:'comparedAll' },
    { id:'ts-c4', title:'Beat the walk',  objective:'Beat the last value by 5% on a random walk. If you succeed: was it skill?', checkFn:'gain>=5&&isWalk' },
  ],
  'pca-visualizer': [
    { id:'pca-c1', title:'One direction', objective:'Place at least 8 points so that PC1 has more than 95% of the variance', checkFn:'pc1Pct>95&&enough' },
    { id:'pca-c2', title:'No direction',  objective:'Place at least 8 points so that PC1 has less than 55%',               checkFn:'pc1Pct<55&&enough' },
  ],
  'decision-tree': [
    { id:'dt-c1', title:'The best depth',  objective:'Try at least four depths on the same points, and stop at the one that does best on the left-out ones', checkFn:'best&&pointCount>=20' },
    { id:'dt-c2', title:'One cut',         objective:'Clear the points and place at least 10 that a single cut gets 90% right', checkFn:'accuracy>=90&&depth==1&&pointCount>=10' },
  ],
  'anomaly-detection': [
    { id:'ad-c1', title:'Sharp eye',       objective:'Flag every outlier and no ordinary point',              checkFn:'allOutliersFound&&noFalsePos' },
    { id:'ad-c2', title:'Hide in numbers',  objective:'Place outliers until there are 8 or more and the ring misses half of them', checkFn:'masked' },
  ],
};

/* ── Build page content ── */
const BUILDERS = {
  'linear-regression':       buildLinearRegression,
  'k-means':                 buildKMeans,
  'classification-boundary': buildClassificationBoundary,
  'neural-network':          buildNeuralNetwork,
  'feature-scaling':         buildFeatureScaling,
  'timeseries-forecast':     buildTimeseriesForecast,
  'pca-visualizer':          buildPcaVisualizer,
  'decision-tree':           buildDecisionTree,
  'anomaly-detection':       buildAnomalyDetection,
};

function buildLinearRegression() {
  return `
    <p class="lab-intro">
      Gradient descent has found the line that fits these points best. Click on the chart to add a point and it finds a new one. Press <strong>Watch it learn</strong> to see the steps it took.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="lrCanvas" role="img" aria-label="Linear Regression Playground — visualization" height="400" class="is-clickable"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Learning Rate</label>
        <input aria-label="Learning Rate" type="range" id="lrRate" min="0.005" max="0.3" step="0.005" value="0.05">
        <span class="ctrl-val" id="lrRateV">0.050</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Most steps allowed</label>
        <input aria-label="Most steps allowed" type="range" id="lrIter" min="5" max="200" step="1" value="50">
        <span class="ctrl-val" id="lrIterV">50</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.fitLine()">Watch it learn</button>
        <button type="button" class="sb-btn" onclick="ENGINE.addNoise()">Add noise</button>
        <button type="button" class="sb-btn" onclick="ENGINE.newLR()">New data</button>
        <button type="button" class="sb-btn" onclick="ENGINE.resetLR()">Clear points</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachLinear()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('linear-regression')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Mean squared error</span><span class="metric-val" id="lrMSE">—</span></div>
      <div class="metric"><span class="metric-label">Slope (m)</span><span class="metric-val" id="lrSlope">—</span></div>
      <div class="metric"><span class="metric-label">Intercept (b)</span><span class="metric-val" id="lrIntercept">—</span></div>
      <div class="metric"><span class="metric-label">Steps to settle</span><span class="metric-val" id="lrIterC">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Linear Regression &amp; Gradient Descent</h3>
      <p>Linear regression fits a straight line <strong>y = mx + b</strong> through scattered data by finding the slope (m) and intercept (b) that minimise the total squared error. Gradient descent iteratively adjusts m and b in the direction that reduces error fastest: the learning rate controls step size.</p>
      <div class="exp-formula">${T('MSE','Mean Squared Error: the average of all squared prediction errors. Lower is better.')} = (${T('1/n','We divide by n to get the average, not the total.')}) ${T('Σ','Capital Sigma: add up all the values that follow.')} (${T('yᵢ','The real (actual) value for data point i.')} − ${T('ŷᵢ','y-hat: the value our line predicts for point i.')})${T('²','Squared so that negative and positive errors don\'t cancel each other out.')}</div>
      <p>When ${T('MSE','Mean Squared Error: the average of all squared prediction errors.')} stops falling, the line has converged. A low ${T('learning rate','Controls the step size: too high and the line overshoots; too low and it crawls.')} converges slowly but steadily; a high rate may overshoot and diverge.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Raise the learning rate slowly. The number of steps falls, then rises again as the line starts to swing past its goal, and in the end it never settles.</li>
        <li>Add noise: the error grows, while the slope hardly moves. The line is a compromise between all the points.</li>
        <li>Click far from the line. The gap counts squared, so one distant point pulls harder than several near ones.</li>
        <li>Slope captures the trend direction; intercept is where the line crosses y = 0.</li>
      </ul>
    </details>
  `;
}

function buildKMeans() {
  return `
    <p class="lab-intro">
      Choose how many clusters to look for. <strong>Step</strong> starts over and shows how they are found: every point joins its nearest centre, then every centre moves to the middle of its points. Click on the chart to add points.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="kmCanvas" role="img" aria-label="K-Means Clustering — visualization" height="400" class="is-clickable"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">K (clusters)</label>
        <input aria-label="K (clusters)" type="range" id="kmK" min="2" max="6" step="1" value="3">
        <span class="ctrl-val" id="kmKV">3</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.stepKM()">Step</button>
        <button type="button" class="sb-btn" onclick="ENGINE.runKM()">Run all</button>
        <button type="button" class="sb-btn" onclick="ENGINE.randomData()">New data</button>
        <button type="button" class="sb-btn" onclick="ENGINE.resetKM()">Clear points</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachKMeans()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('k-means')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Step</span><span class="metric-val" id="kmStep">0</span></div>
      <div class="metric"><span class="metric-label">Status</span><span class="metric-val" id="kmStatus">Place points</span></div>
      <div class="metric"><span class="metric-label">Inertia</span><span class="metric-val" id="kmInertia">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>K-Means Clustering</h3>
      <p>K-Means partitions data into ${T('K','The number of clusters: you decide this before running. More K = finer groups.')} groups by repeatedly (1) assigning each point to the nearest centroid and (2) moving each centroid to the mean of its assigned points. The algorithm converges when assignments stop changing.</p>
      <div class="exp-formula">${T('argmin','Find the K arrangement that minimises (makes as small as possible) the value below.')} ${T('Σ','Add up over all clusters k.')} ${T('Σ','Add up over all points i in cluster k.')} ||${T('xᵢ','A data point.')} − ${T('μₖ','The centroid (mean position) of cluster k.')}||${T('²','Squared Euclidean distance: how far the point is from its centroid.')}</div>
      <p>Choosing K is part of the art: too few clusters merge distinct groups, too many cut natural ones in two. ${T('Inertia','The sum of the squared distances from every point to its own centre.')} always falls as K grows, so the lowest is no guide. Look for the elbow: the K after which it hardly falls.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Move K from 2 to 6 and follow the inertia. It falls steeply until every natural group has a centre of its own, then only a little.</li>
        <li>Where the centres start matters. Moving K shows the best of ten random starts; <strong>Run all</strong> shows one, which can end up worse.</li>
        <li>The borders between the coloured regions are always straight: each lies halfway between two centres.</li>
      </ul>
    </details>
  `;
}

/* ── Build: Classification Boundary ── */
function buildClassificationBoundary() {
  return `
    <p class="lab-intro">
      The model colours the plane by what it would answer at each spot. Change how many neighbours it asks, and compare how it does on its own points with how it does on points it has not seen. Click on the chart to add points.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="cbCanvas" role="img" aria-label="Classification Boundary — visualization" height="400" class="is-clickable"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Algorithm</label>
        <select aria-label="Algorithm" id="cbAlgo" class="sb-select">
          <option value="knn" selected>K-Nearest Neighbors</option>
          <option value="logistic">Logistic Regression</option>
        </select>
      </div>
      <div class="ctrl-row" id="cbKRow">
        <label class="ctrl-label">K (for KNN)</label>
        <input aria-label="K (for KNN)" type="range" id="cbK" min="1" max="25" step="2" value="5">
        <span class="ctrl-val" id="cbKV">5</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.sampleCB()">New data</button>
        <button type="button" class="sb-btn" id="cbClassToggle" onclick="ENGINE.toggleCBClass()">Placing blue circles</button>
        <button type="button" class="sb-btn" onclick="ENGINE.resetCB()">Clear points</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachClassification()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('classification-boundary')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Right on its own points</span><span class="metric-val" id="cbAccuracy">—</span></div>
      <div class="metric"><span class="metric-label">Right on left-out points</span><span class="metric-val" id="cbLeftOut">—</span></div>
      <div class="metric"><span class="metric-label">Blue + red points</span><span class="metric-val" id="cbCount">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Classification &amp; Decision Boundaries</h3>
      <p>A classifier learns a boundary that separates classes in feature space. <strong>KNN</strong> assigns a point to the majority class among its ${T('K','The number of neighbours to consult. Low K = sensitive to local noise. High K = smoother boundary.')} nearest neighbours: producing flexible, locally-adaptive boundaries. <strong>Logistic regression</strong> fits a linear boundary using the sigmoid function.</p>
      <div class="exp-formula">${T('KNN','K-Nearest Neighbours — the simplest classifier there is.')}: ${T('class(x)','The predicted class label for a new input point x.')} = ${T('majority vote','Whichever class appears most often among the K nearest training points wins.')} of ${T('K','The number of neighbours whose votes are counted.')} nearest ${T('neighbours','Training points that are closest to x in feature space.')}</div>
      <p>The left-out points are found by hiding a tenth of the points, training on the rest, and asking about the hidden ones, ten times over. This is ${T('cross-validation','Testing a model on data it was not trained on, by letting each part of the data take its turn as the test.')}, and it is the number to trust.</p>
      <h3>What to look for</h3>
      <ul>
        <li>At K = 1 the model is right about all of its own points and has islands around single ones. On left-out points it usually does worst of all.</li>
        <li>Logistic regression draws one straight line. Here that is close to the truth, so it does well with far less freedom.</li>
        <li>Clear the points and place a ring of red around a group of blue: now the straight line fails and the neighbours do not.</li>
      </ul>
    </details>
  `;
}

/* ── Build: Neural Network Builder ── */
function buildNeuralNetwork() {
  return `
    <p class="lab-intro">
      A small network trained in your browser on 120 points. Change the data or the network and it is trained again from scratch; press <strong>New weights</strong> to watch it happen.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="nnCanvas" role="img" aria-label="Neural Network Builder — visualization" height="400"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Dataset</label>
        <select aria-label="Dataset" id="nnDataset" class="sb-select">
          <option value="xor">XOR</option>
          <option value="circle">Circle</option>
          <option value="spiral">Spiral</option>
          <option value="linear">Linear</option>
        </select>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Hidden Neurons</label>
        <input aria-label="Hidden Neurons" type="range" id="nnNeurons" min="1" max="12" step="1" value="6">
        <span class="ctrl-val" id="nnNeuronsV">6</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Learning Rate</label>
        <input aria-label="Learning Rate" type="range" id="nnLR" min="0.05" max="5" step="0.05" value="0.5">
        <span class="ctrl-val" id="nnLRV">0.50</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Activation</label>
        <select aria-label="Activation" id="nnActivation" class="sb-select">
          <option value="tanh">Tanh</option>
          <option value="relu">ReLU</option>
          <option value="sigmoid">Sigmoid</option>
        </select>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.resetNN()">New weights</button>
        <button type="button" class="sb-btn" onclick="ENGINE.trainNN()">Train 100 more</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachNN()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('neural-network')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Epoch</span><span class="metric-val" id="nnEpoch">0</span></div>
      <div class="metric"><span class="metric-label">Loss</span><span class="metric-val" id="nnLoss">—</span></div>
      <div class="metric"><span class="metric-label">Points it gets right</span><span class="metric-val" id="nnRight">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Neural Networks &amp; Backpropagation</h3>
      <p>A neural network chains layers of neurons, each computing <strong>a = ${T('σ','Activation function: bends its input, for instance by squashing it into 0–1. Without it, stacking layers is the same as one layer.')}(${T('W','Weight matrix: the numbers the network adjusts during training. They determine how strongly each input influences each neuron.')}x + ${T('b','Bias: a constant added to every neuron. Lets the activation shift left or right.')})</strong>. The ${T('activation function','Introduces a bend or curve into the computation. Without it, no matter how many layers you stack, the output is still a straight line.')} introduces nonlinearity, letting the network learn curved decision boundaries that a single line cannot capture.</p>
      <div class="exp-formula">${T('Loss','How wrong the network is: we want to minimise this number.')} = −(1/${T('n','Number of training examples.')}) ${T('Σ','Sum over all training examples.')} [ ${T('y','The true label (0 or 1).')} log(${T('ŷ','The network\'s predicted probability.')}) + (1−${T('y','The true label.')}) log(1−${T('ŷ','The network\'s predicted probability.')}) ]</div>
      <p>Backpropagation computes the gradient of the loss with respect to every weight, then gradient descent updates them. More hidden neurons increase capacity but risk over-fitting on small datasets.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Go from 6 neurons down to 1. Each hidden neuron adds one bend: with 1 the border is a straight line, and XOR cannot be solved.</li>
        <li>ReLU gives straight edges and corners; Sigmoid and Tanh give round ones.</li>
        <li>Press New weights a few times with 3 neurons. The same network can succeed or get stuck, depending on where it starts.</li>
        <li>At the lowest learning rate 200 epochs are not enough. At the highest, with ReLU, the loss jumps up and down and may never settle.</li>
        <li>The spiral is hard: with 12 neurons and more training the network gets most of it.</li>
      </ul>
    </details>
  `;
}

/* ── Build: Feature Scaling Demo ── */
function buildFeatureScaling() {
  return `
    <p class="lab-intro">
      The same fit twice, on raw and on scaled features. Each ring joins weights that fit equally well, and gradient descent walks inwards from the dot to the cross.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="fsCanvas" role="img" aria-label="Feature Scaling Demo — visualization" height="380"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Scaling Method</label>
        <select aria-label="Scaling Method" id="fsMethod" class="sb-select">
          <option value="minmax">Min-Max [0, 1]</option>
          <option value="zscore">Z-Score (μ=0, σ=1)</option>
          <option value="robust">Robust (IQR-based)</option>
        </select>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.newFSData()">New data</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachFeatureScaling()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('feature-scaling')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Raw: steps</span><span class="metric-val" id="fsRawIter">—</span></div>
      <div class="metric"><span class="metric-label">Scaled: steps</span><span class="metric-val" id="fsScaledIter">—</span></div>
      <div class="metric"><span class="metric-label">Speed-up</span><span class="metric-val" id="fsSpeedup">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Feature Scaling &amp; Normalisation</h3>
      <p>When features have very different ranges, gradient descent zig-zags because the loss surface is elongated. Scaling brings all features into a comparable range and rounds the contours, so the optimiser converges in far fewer steps.</p>
      <div class="exp-formula">Min-Max: ${T("x'","The feature value after scaling — now in the range [0, 1].")} = (${T('x','The original feature value.')} − ${T('min','The smallest value in the training data for this feature.')}) / (${T('max','The largest value in the training data.')} − min) &emsp;|&emsp; Z-Score: ${T("x'","The feature value after scaling — now centred at 0 with standard deviation 1.")} = (x − ${T('μ','Mu — the mean (average) of all values for this feature.')}) / ${T('σ','Sigma — the standard deviation: how spread out the values are.')}</div>
      <p><strong>Min-Max</strong> maps to [0, 1]. <strong>Z-Score</strong> centres on 0 with unit variance. <strong>Robust</strong> scaling uses the median and IQR, making it resistant to outliers.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Raw features make a long, narrow valley: the error is steep along one weight and almost flat along the other. A step small enough for the steep direction hardly moves along the flat one, so the path zigzags.</li>
        <li>Scaled features make a nearly round bowl. Every step points almost straight at the best fit.</li>
        <li>Here one feature spans six times the other. The number of steps grows with the square of that ratio, so at a ratio of a thousand it runs into the millions.</li>
        <li>Robust scaling holds up when extreme outliers are present in the data.</li>
      </ul>
    </details>
  `;
}

/* ── Build: Timeseries Forecasting ── */
function buildTimeseriesForecast() {
  return `
    <p class="lab-intro">
      Red is what a method guesses for each moment, knowing only what came before. Its errors are counted on the last 20 values, which it has not learnt from. The question is always the same: does it beat simply repeating the last value?
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="tsCanvas" role="img" aria-label="Timeseries Forecasting — visualization" height="420"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Series</label>
        <select aria-label="Series" id="tsDataType" class="sb-select">
          <option value="trend-season">Trend and season</option>
          <option value="trend-only">Trend</option>
          <option value="seasonal-only">Season</option>
          <option value="noisy-plateau">Noisy plateau</option>
          <option value="random-walk">Random walk</option>
          <option value="stock-bull">Stock: rising</option>
          <option value="stock-volatile">Stock: volatile</option>
          <option value="stock-crash">Stock: crash</option>
          <option value="stock-sideways">Stock: sideways</option>
        </select>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Method</label>
        <select aria-label="Method" id="tsMethod" class="sb-select">
          <option value="naive">Last value (the baseline)</option>
          <option value="snaive">Seasonal naive</option>
          <option value="ma">Moving average</option>
          <option value="wma">Weighted moving average</option>
          <option value="es">Exponential smoothing</option>
          <option value="holt">Holt's linear trend</option>
          <option value="hw" selected>Holt-Winters (seasonal)</option>
          <option value="linear">Straight line</option>
          <option value="ar">AR(1), autoregressive</option>
          <option value="kalman">Kalman filter</option>
          <option value="gp">Gaussian process</option>
          <option value="rnn">Simple RNN</option>
          <option value="lstm">LSTM</option>
        </select>
      </div>
      <div class="ctrl-row" id="tsWindowRow">
        <label class="ctrl-label">Window</label>
        <input aria-label="Window" type="range" id="tsWindow" min="3" max="20" step="1" value="5">
        <span class="ctrl-val" id="tsWindowV">5</span>
      </div>
      <div class="ctrl-row" id="tsAlphaRow">
        <label class="ctrl-label">Alpha (α)</label>
        <input aria-label="Alpha (α)" type="range" id="tsAlpha" min="0.05" max="0.95" step="0.05" value="0.3">
        <span class="ctrl-val" id="tsAlphaV">0.30</span>
      </div>
      <div class="ctrl-row" id="tsBetaRow">
        <label class="ctrl-label">Beta (β)</label>
        <input aria-label="Beta (β)" type="range" id="tsBeta" min="0.01" max="0.5" step="0.01" value="0.1">
        <span class="ctrl-val" id="tsBetaV">0.10</span>
      </div>
      <div class="ctrl-row" id="tsGammaRow">
        <label class="ctrl-label">Gamma (γ)</label>
        <input aria-label="Gamma (γ)" type="range" id="tsGamma" min="0.01" max="0.5" step="0.01" value="0.1">
        <span class="ctrl-val" id="tsGammaV">0.10</span>
      </div>
      <div class="ctrl-row" id="tsSeasonRow">
        <label class="ctrl-label">Season Length</label>
        <input aria-label="Season Length" type="range" id="tsSeason" min="4" max="24" step="1" value="12">
        <span class="ctrl-val" id="tsSeasonV">12</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label">Steps into the future</label>
        <input aria-label="Steps into the future" type="range" id="tsHorizon" min="0" max="30" step="1" value="12">
        <span class="ctrl-val" id="tsHorizonV">12</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" id="tsCompare" aria-expanded="false" aria-controls="tsLeaderboard" onclick="ENGINE.compareAllTS()">Compare all</button>
        <button type="button" class="sb-btn" onclick="ENGINE.newTSData()">New series</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachTimeseries()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('timeseries-forecast')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">MAE</span><span class="metric-val" id="tsMAE">—</span></div>
      <div class="metric"><span class="metric-label">RMSE</span><span class="metric-val" id="tsRMSE">—</span></div>
      <div class="metric"><span class="metric-label">MAPE</span><span class="metric-val" id="tsMAPE">—</span></div>
      <div class="metric"><span class="metric-label">Error against last value</span><span class="metric-val" id="tsGain">—</span></div>
    </div>

    <div id="tsLeaderboard" hidden>
      <h3>All thirteen, by their error on the last 20 values</h3>
      <table id="tsLeaderTable" class="lab-table">
        <thead><tr>
          <th>Rank</th>
          <th>Method</th>
          <th>MAE</th>
          <th>RMSE</th>
          <th>MAPE</th>
        </tr></thead>
        <tbody id="tsLeaderBody"></tbody>
      </table>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Forecasting a time series</h3>
      <p>A time series is a sequence of values ordered by time. Forecasting methods exploit patterns (<strong>trend</strong> (long-term direction), <strong>seasonality</strong> (repeating cycles), and <strong>noise</strong> (random variation)) to project future values.</p>
      <div class="exp-formula">${T('MAE','Mean Absolute Error: the average gap between predicted and actual, ignoring sign. Easy to interpret: "off by X units on average".')} = (1/n) ${T('Σ','Sum over all time points.')} |${T('yᵢ','The actual value at time step i.')} − ${T('ŷᵢ','The forecast at time step i.')}| &emsp;|&emsp; ${T('RMSE','Root Mean Squared Error — penalises large errors more than MAE. A single bad forecast hurts more.')} = √[(1/n) Σ (yᵢ − ŷᵢ)²]</div>
      <p>The test is only fair if the method never sees what it is asked about. Each guess is made from earlier values alone, whatever a method has to learn is learnt from the first 60 values, and the errors are counted on the last 20. Shuffling a time series before splitting it lets the future leak into the training data, and makes every method look better than it is.</p>
      <h3>What to look for</h3>
      <ul>
        <li>On a random walk, and on most of the stock series, almost nothing beats the last value. The next step is not in the data.</li>
        <li>On seasonal series Holt-Winters wins, as long as the season length is right. Move it by two and see.</li>
        <li>On a noisy plateau the averages win: there the last value is mostly noise.</li>
        <li>The two networks have many weights and 60 values to learn from. Methods with one or two settings usually beat them.</li>
        <li>The orange line far ahead shows what each method believes: a flat line, a trend that never ends, or a season that repeats.</li>
      </ul>
    </details>
  `;
}

/* ── Build: PCA Visualization ── */
function buildPcaVisualizer() {
  return `
    <p class="lab-intro">
      The arrows show the two directions in which the points vary most, and how much. Click on the chart to add points and see them turn.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="pcaCanvas" role="img" aria-label="PCA Visualization — visualization" height="400" class="is-clickable"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" id="pcaProject" aria-pressed="false" onclick="ENGINE.toggleProjection()">Project onto PC1</button>
        <button type="button" class="sb-btn" onclick="ENGINE.samplePCA()">New data</button>
        <button type="button" class="sb-btn" onclick="ENGINE.resetPCA()">Clear points</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachPCA()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('pca-visualizer')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Variance along PC1</span><span class="metric-val" id="pcaPC1">—</span></div>
      <div class="metric"><span class="metric-label">Along PC2</span><span class="metric-val" id="pcaPC2">—</span></div>
      <div class="metric"><span class="metric-label">Points</span><span class="metric-val" id="pcaCount">0</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Principal Component Analysis</h3>
      <p>PCA finds the directions (${T('eigenvectors','A special direction in the data, when you transform the data along it, it only stretches or shrinks, not rotates.')}) along which your data varies the most. The first principal component captures the most variance; the second captures the most remaining variance orthogonal to the first. Projecting data onto these axes reduces dimensionality while preserving structure.</p>
      <div class="exp-formula">${T('Cov(X)','Covariance matrix, describes how much all pairs of features vary together.')} ${T('v','An eigenvector, the direction of a principal component.')} = ${T('λ','Lambda, the eigenvalue. A bigger λ means this direction explains more variance.')} v &emsp; &emsp; ${T('λ','Eigenvalue')} = variance explained by ${T('eigenvector','The principal component direction.')} v</div>
      <p>If PC1 captures 95% of the variance, the data is essentially one-dimensional: the other dimension is mostly noise.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Each arrow is two standard deviations long, so almost all points lie within its reach.</li>
        <li>Project onto PC1: the thin lines are what is lost. In a long, narrow cloud they are short.</li>
        <li>In a round cloud PC1 has little more than half of the variance, and which way it points is mostly chance.</li>
        <li>Add one point far from the rest. Distances count squared, so a single outlier can turn PC1 towards itself.</li>
      </ul>
    </details>
  `;
}

/* ── Build: Decision Tree ── */
function buildDecisionTree() {
  return `
    <p class="lab-intro">
      The tree cuts the plane into boxes, one straight cut at a time. Let it grow deeper, and compare how it does on its own points with how it does on points it has not seen. Click on the chart to add points.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="dtCanvas" role="img" aria-label="Decision Tree — visualization" height="400" class="is-clickable"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Max Depth</label>
        <input aria-label="Max Depth" type="range" id="dtDepth" min="1" max="8" step="1" value="3">
        <span class="ctrl-val" id="dtDepthV">3</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.sampleDT()">New data</button>
        <button type="button" class="sb-btn" id="dtClassToggle" onclick="ENGINE.toggleDTClass()">Placing blue circles</button>
        <button type="button" class="sb-btn" onclick="ENGINE.resetDT()">Clear points</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachDecisionTree()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('decision-tree')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Right on its own points</span><span class="metric-val" id="dtAccuracy">—</span></div>
      <div class="metric"><span class="metric-label">Right on left-out points</span><span class="metric-val" id="dtLeftOut">—</span></div>
      <div class="metric"><span class="metric-label">Leaves</span><span class="metric-val" id="dtLeaves">—</span></div>
      <div class="metric"><span class="metric-label">Gini left in the leaves</span><span class="metric-val" id="dtGini">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Decision Trees &amp; Gini Impurity</h3>
      <p>A decision tree recursively splits the feature space with axis-aligned cuts. At each node it picks the feature and threshold that best separate the classes, measured by <strong>Gini impurity</strong>: a value of 0 means a perfectly pure node.</p>
      <div class="exp-formula">${T('Gini','Gini Impurity: measures how mixed the classes are in a group. 0 = perfectly pure (one class only). 0.5 = maximally mixed.')} = 1 − ${T('Σ','Sum over all classes in this node.')} ${T('pᵢ²','p is the proportion of class i in the node. Squaring it rewards dominant classes.')}</div>
      <p>The left-out points are found by hiding a tenth of the points, training on the rest, and asking about the hidden ones, ten times over. This is ${T('cross-validation','Testing a model on data it was not trained on, by letting each part of the data take its turn as the test.')}, and it is the number to trust.</p>
      <h3>What to look for</h3>
      <ul>
        <li>The true border is a slanted line, with some points on the wrong side of it. A tree can only cut straight along the axes, so it climbs the slant in steps.</li>
        <li>With depth, the tree gets better and better on its own points, and Gini falls towards 0. On the left-out points it gets better for a while, then stops, and often gets worse.</li>
        <li>Look for thin boxes around one or two points. Those are noise that the tree has learnt by heart.</li>
        <li>A random forest cures this by growing many deep trees on different samples and letting them vote.</li>
      </ul>
    </details>
  `;
}

/* ── Build: Anomaly Detection ── */
function buildAnomalyDetection() {
  return `
    <p class="lab-intro">
      A bell curve in two dimensions is fitted to the points, and those outside the thick ring are flagged. The red squares are the real outliers. Click on the chart to add points.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="adCanvas" role="img" aria-label="Anomaly Detection — visualization" height="400" class="is-clickable"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label">Threshold (%)</label>
        <input aria-label="Threshold (%)" type="range" id="adThresh" min="80" max="99" step="1" value="95">
        <span class="ctrl-val" id="adThreshV">95</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.sampleAD()">New data</button>
        <button type="button" class="sb-btn" id="adTypeToggle" onclick="ENGINE.toggleADType()">Placing normal points</button>
        <button type="button" class="sb-btn" onclick="ENGINE.resetAD()">Clear points</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachAnomaly()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('anomaly-detection')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Flagged</span><span class="metric-val" id="adFlagged">—</span></div>
      <div class="metric"><span class="metric-label">Outliers found</span><span class="metric-val" id="adDetPct">—</span></div>
      <div class="metric"><span class="metric-label">Flagged by mistake</span><span class="metric-val" id="adFalse">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Gaussian Anomaly Detection</h3>
      <p>This method fits a multivariate Gaussian to the data, estimating the mean (${T('μ','Mu, the centre of the normal cluster: the average x and y position.')}) and covariance (${T('Σ','Sigma (uppercase), the covariance matrix: describes the shape and orientation of the cluster.')}). Points where that curve is very low are flagged.</p>
      <div class="exp-formula">${T('p(x)','The probability that point x belongs to the normal distribution. High = normal. Low = suspicious.')} = ${T('N(x | μ, Σ)','A Gaussian (bell-curve) distribution centred at μ with spread Σ, evaluated at point x.')} &emsp;|&emsp; flag if ${T('p(x)','Probability of x under the normal model.')} &lt; ${T('ε','Epsilon, the threshold. Points below it are flagged as anomalies.')}</div>
      <p>The thick ring is where p(x) equals ε. It is drawn so that the chosen percentage of ordinary points should fall inside. The method does not know which points are outliers, so they count in the mean and the covariance as well, and stretch the ring that should catch them. Robust methods fit to the central points only.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Lower the threshold: every outlier is found, and ordinary points are flagged by mistake. Raise it: the mistakes go, and outliers start to slip through. No setting removes both.</li>
        <li>The ring leans with the cloud, so a point can be flagged although others lie further from the centre.</li>
        <li>Place more outliers on one side. The ring swells and turns towards them, until it lets them in.</li>
      </ul>
    </details>
  `;
}
