/* ── Deep learning lab ── the activities: their order and names, the "Teach me"
   steps, and the markup of each. engines.js computes and draws them. */

const TOPICS = ['cnn-filter', 'self-attention', 'autoencoder', 'vae', 'unet', 'seq2seq', 'gan', 'diffusion', 'residual', 'embeddings', 'kalman', 'mlp-deep'];
const TOPIC_NAMES = {
  'cnn-filter': 'CNN Filter Explorer',
  'self-attention': 'Self-Attention',
  autoencoder: 'Autoencoder',
  vae: 'Variational Autoencoder',
  unet: 'U-Net',
  seq2seq: 'Seq2Seq + Attention',
  gan: 'GAN Training',
  diffusion: 'Diffusion Process',
  residual: 'Residual Networks',
  embeddings: 'Embedding Space',
  kalman: 'Discrete Kalman Filter',
  'mlp-deep': 'Neural Network: Deep Dive',
};
/* For the site's search (scripts/build.mjs). */
const TOPIC_DATA = [
  { id:'cnn-filter',    num:'D1',  title:'CNN Filter Explorer',        category:'Deep Learning Lab', keywords:['CNN','convolution','filter','kernel','feature map','ReLU','pooling','edge detection'], content:'Paint a picture and see what one filter finds in it, and which nine pixels each answer comes from.' },
  { id:'self-attention',num:'D2',  title:'Self-Attention',             category:'Deep Learning Lab', keywords:['attention','transformer','query','key','value','softmax','dot product','multi-head','BERT','GPT'], content:'See how the word bank comes to mean a river bank: it listens to the words around it.' },
  { id:'autoencoder',   num:'D3',  title:'Autoencoder',                category:'Deep Learning Lab', keywords:['autoencoder','encoder','decoder','bottleneck','latent','reconstruction','compression','unsupervised','PCA'], content:'Draw a digit, squeeze it into a few numbers, and see what comes back.' },
  { id:'vae',           num:'D4',  title:'Variational Autoencoder',    category:'Deep Learning Lab', keywords:['VAE','variational','latent space','Gaussian','KL divergence','reparameterization','generative','sampling'], content:'A model trained on handwritten digits. Move a point on its map and watch one digit turn into another.' },
  { id:'unet',          num:'D5',  title:'U-Net',                      category:'Deep Learning Lab', keywords:['U-Net','skip connections','encoder decoder','segmentation','upsampling','feature maps','diffusion backbone'], content:'Shrink a picture and enlarge it again, with and without the skip connections that carry the detail across.' },
  { id:'seq2seq',       num:'D6',  title:'Seq2Seq + Attention',        category:'Deep Learning Lab', keywords:['seq2seq','encoder decoder','attention','alignment','context vector','translation','RNN','GRU','Bahdanau'], content:'Type some digits. A trained network reverses, sorts or copies them, and shows where it looks for each one.' },
  { id:'gan',           num:'D7',  title:'GAN Training',               category:'Deep Learning Lab', keywords:['GAN','generator','discriminator','adversarial','Nash equilibrium','mode collapse','distribution matching'], content:'Two small networks trained against each other in your browser: one makes numbers up, the other tries to catch it.' },
  { id:'diffusion',     num:'D8',  title:'Diffusion Process',          category:'Deep Learning Lab', keywords:['diffusion','denoising','DDPM','score matching','noise schedule','forward process','reverse process','DALL-E','Stable Diffusion'], content:'Add noise to a shape until nothing is left, and watch the shape come out of pure noise again.' },
  { id:'residual',      num:'D9',  title:'Residual Networks',          category:'Deep Learning Lab', keywords:['ResNet','skip connection','residual','vanishing gradient','exploding gradient','deep network','identity mapping','He initialization'], content:'Send a gradient back through up to 60 layers, with and without skip connections, and see how much of it arrives.' },
  { id:'embeddings',    num:'D10', title:'Embedding Space',            category:'Deep Learning Lab', keywords:['embeddings','word2vec','semantic space','nearest neighbours','PPMI','representation learning','cosine similarity','t-SNE'], content:'A map of words learned from the text of this site alone. Choose a word to see its nearest neighbours.' },
  { id:'kalman',        num:'D11', title:'Discrete Kalman Filter',     category:'Deep Learning Lab', keywords:['Kalman filter','DKF','predict update','Kalman gain','state estimation','covariance','process noise','measurement noise','sensor fusion','recursive estimation','filtering','Riccati'], content:'Follow something that moves through a noisy sensor, and decide how far to trust the sensor.' },
  { id:'mlp-deep',      num:'D12', title:'Neural Network: Deep Dive',   category:'Deep Learning Lab', keywords:['neural network','MLP','multilayer perceptron','neuron','perceptron','forward pass','backpropagation','gradient descent','weights','bias','activation function','tanh','sigmoid','ReLU','decision boundary','training','hidden layer','classification','XOR'], content:'Train a small network, then open one neuron and follow a single point through it, number by number.' },
];

const NARRATIONS = {
  'cnn-filter': [
    'The filter is nine weights. It lies over nine pixels, multiplies each by its weight, and adds up. This one answers strongly to upright lines, such as the walls of the house.',
    'Every place the filter can lie gives one cell in the map. The red squares show which nine pixels the marked cell comes from.',
    'Other weights look for something else: this filter finds lying lines. The floor and the top of the door light up, and the walls give nothing.',
    'ReLU sets everything below 0 to 0. What is left says only where the pattern was found.',
    'Max pooling keeps the largest of every four cells. The map becomes a quarter of the size and still says roughly where. In a real network the weights are not chosen by hand: they are learned, often hundreds of filters in each layer.',
  ],
  'self-attention': [
    '“Bank” can mean two things. On its own the word is half water and half money. Attention lets it look at the rest of the sentence.',
    'Each word is compared with every other by multiplying their numbers and adding up. “River” and “boat” share the water side with “bank”, so they count more. Softmax turns the comparisons into shares that add up to 100%.',
    'The same word, another sentence. Now “interest” and “rate” pull it towards money.',
    'A high temperature evens the shares out. The word then listens to everything at once and learns little from any of it.',
    'It is the same for “mouse”. In a transformer the comparisons are made with learned numbers, hundreds for each word, in many layers. But the step is this one.',
  ],
  autoencoder: [
    'The digit on the left is 196 pixels. The encoder turns it into 16 numbers, the bars in the middle.',
    'The decoder never sees the digit. It has only the 16 numbers, and draws the picture on the right from them.',
    'With 3 numbers most of the shape is lost. What is left is a blur that several digits share.',
    'With 32 it is close. That is still only a sixth of the numbers we started with.',
    'Here is something that is not a digit. The patterns were learned from digits, so the code has no good way to describe it. That is how autoencoders are used to spot what is unusual.',
  ],
  vae: [
    'Every place on the map is two numbers, and the decoder turns any two numbers into a picture. The small pictures show what it makes of 121 places.',
    'Now the point walks across. There is no jump: one digit turns into the next, through shapes that are a little of both.',
    'That is what the training is for. A digit is encoded not as a point but as a small cloud, and the decoder has to be right for the whole cloud. So places next to each other must give pictures that look alike.',
    'With a wide cloud the draws differ much. You get variety, but not always the digit you started from.',
    'With a narrow one they are nearly the same. The clouds this model learned are about 0.12 wide on average.',
  ],
  unet: [
    'The picture on the left is halved three times. At the bottom 16 numbers are left of 1,024, and the right side has to build the picture up from those.',
    'It cannot. The bottom knows roughly what is where, but the thin walls of the cells were averaged away on the way down.',
    'One skip, at the top. It hands over exactly what the first halving lost, and the walls are back. What is still missing is the broad shading.',
    'With a skip at every level nothing is lost. Each carries the detail of its own size.',
    'This one only has to give the picture back. A real U-Net has learned weights at each step, and changes the picture on the way: it marks a tumour, or removes noise. The skips are there for the same reason.',
  ],
  seq2seq: [
    'The network read the digits from left to right, and now writes them in reverse. Each row is one digit it writes, and the blue cell shows where it looks: first at the last digit, then one step back at a time.',
    'Asked to copy, it looks along the other diagonal. Nobody told it where to look. It found out in training.',
    'Asked to sort, it jumps to the smallest digit, then the next. The pattern in the grid is the method it uses.',
    'Without attention everything the network has read must fit into 24 numbers. For short sequences that is enough. With ten digits it nearly always gets some of them wrong.',
    'The chart shows it: 2,000 new sequences of each length. Both networks are the same size and had the same training. The only difference is that one may look back.',
  ],
  gan: [
    'The generator turns random numbers into made-up ones, the purple bars. It starts out far from the real ones, in green, and the discriminator tells them apart almost every time.',
    'The dashed line is the discriminator: how sure it is that a number is real. The generator learns from it, and moves its numbers to where the line is high.',
    'So the discriminator has to change its mind, and the two chase each other. When the numbers fall in the same places, it is right only half the time, as if it tossed a coin.',
    'Now the real numbers form two hills. The generator usually finds one first. Watch whether it finds the other.',
    'Sometimes it never does: no made-up number lands there, so nothing tells the generator that it could go there. That is mode collapse. Start over a few times, and it will not end the same way each time.',
  ],
  diffusion: [
    'At step 0 the data are as they were. The picture beside it has come all the way from noise, and has landed on the same shape.',
    'Each step mixes in a little noise and turns the picture down a little. After 5 the shape is blurred, and after 15 the eye has lost it.',
    'At step 60 nothing is left of it. The two pictures are now the same kind of noise, and one of them never was anything else.',
    'Now backwards. At each step every purple point asks: which data points could I have come from? It moves a little towards the average of the answers.',
    'With 300 known points the answer can be calculated, and that is done here. For photographs it cannot, so a network is trained to guess it. The rest is the same.',
  ],
  residual: [
    'A network learns by sending a slope back from the output. Here is how large it still is at each of 30 layers. Each line on the scale is ten times the one below, or more.',
    'Twice as many layers. Without skips the slope gets a little smaller in each, and that multiplies: the first layers learn nothing. With skips it can also go straight past, and arrives.',
    'Skips are not the only cure. With ReLU and weights of about 1.4 the plain network keeps much of its slope. That is He initialisation, and it holds only as long as the weights stay that size.',
    'But now the network with skips has a slope that is far too large. Each layer adds its own to what passes by, and that multiplies too. This is why residual networks also normalise each layer.',
    'With small weights each layer adds only a little, and the slope arrives almost as it was. So some networks start their layers close to zero, and let them grow in training.',
  ],
  embeddings: [
    'Nobody has placed these words. Each has 50 numbers, found by counting which words stand within six words of it on this site. “Volatility” has ended up near “clusters”, “risk” and “returns”.',
    '“Attention” is near “layer” and “transformer”. The colour shows where on the site the word is used most. The model never saw that, and still the colours gather.',
    'The words of hypothesis testing lie close together because they are used in the same sentences, not because they mean the same.',
    '“Prior” stands beside “posterior”. But it is also used in the chart lessons, of a prior trend, and has some neighbours from there: one place for two meanings.',
    'On this site “clusters” is mostly about volatility, which comes in clusters. An embedding knows only the text it was made from.',
  ],
  kalman: [
    'The green line is the truth, and the orange dots are what a noisy sensor says. The filter sees only the dots. At each step it predicts, and then moves part of the way to the new dot.',
    'If the filter believes the sensor is very noisy (large R), it hardly moves for each dot. The line gets smooth, but it lags behind.',
    'If it expects the truth to move much (large Q), it follows every dot, and the noise with it.',
    'In between it misses by about half as much as the sensor. The gain settles after a few steps: it depends on Q and R, not on what is measured.',
    'Here is one step alone. A gain of 0.2 moves the estimate a fifth of the way from the prediction to the measurement.',
    'With two temperatures the gain is a table. When heat flows between them, what the sensor says about the core also corrects the surface, and the other way round.',
  ],
  'mlp-deep': [
    'A real network with four hidden neurons, starting from random weights. Watch the border between orange and blue close around the points as it trains.',
    'Each hidden neuron can only draw one straight, soft border. The output adds four of them up, and together they can go all the way round.',
    'Here is one neuron from the inside. It multiplies each value by its weight, adds them up with its bias, and bends the sum. The number it sends on is the only thing the next layer sees.',
    'The red point is what goes in. Move it, and every number changes, but no weight does: weights change only in training.',
    'This is training again, now with the slopes shown: how much the loss would change if a weight did. Each weight takes a step against its slope, round after round, and as the loss falls the slopes shrink.',
  ],
};

/* ── Markup ── */
const intro = text => `<p class="lab-intro">${text}</p>`;
const chart = html => `<div class="sandbox-canvas-wrap">${html}</div>`;
const slider = (id, name, min, max, step, value) => `
  <div class="ctrl-row">
    <label class="ctrl-label" for="${id}">${name}</label>
    <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}">
    <span class="ctrl-val">${value.toFixed((String(step).split('.')[1] || '').length)}</span>
  </div>`;
const choice = (id, name, options) => `
  <div class="ctrl-row">
    <label class="ctrl-label" for="${id}">${name}</label>
    <select id="${id}" class="sb-select">${options.map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}</select>
  </div>`;
const button = (text, act, kind = '') => `<button type="button" class="sb-btn ${kind}" onclick="${act}">${text}</button>`;
const teach = act => button('Teach me', act, 'quiet teach-btn');
const controls = (rows, buttons) => `<div class="sandbox-controls">${rows}<div class="ctrl-buttons">${buttons}</div></div>`;
const metrics = list => `<div class="sandbox-metrics">${list.map(([id, name]) =>
  `<div class="metric"><span class="metric-label">${name}</span><span class="metric-val" id="${id}">—</span></div>`).join('')}</div>`;
const note = id => `<p class="lab-note" id="${id}" role="status"></p>`;
const part = (title, text) => `<div class="lab-part"><h3>${title}</h3><p>${text}</p></div>`;
const how = html => `<details class="sandbox-explainer"><summary>How it works</summary>${html}</details>`;
const look = items => `<h3>What to look for</h3><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>`;

const BUILDERS = {
  'cnn-filter': () => intro('Draw on the left. A filter of nine weights slides over the picture, and the map shows how strongly it answers in each place. Click the map to see where an answer comes from.') + `
    <div class="lab-split three">
      <div><div class="lab-cap">Draw here</div><canvas id="cnnInput" role="img" aria-label="The picture, 16 by 16 pixels" data-ratio="1" class="is-clickable is-paintable"></canvas></div>
      <div class="lab-between"><div class="lab-cap">Filter</div><canvas id="cnnFilterPic" role="img" aria-label="The nine weights of the filter" data-width="84" width="84" height="84"></canvas></div>
      <div><div class="lab-cap">Feature map</div><canvas id="cnnOutput" role="img" aria-label="How strongly the filter answers in each place" data-ratio="1" class="is-clickable"></canvas></div>
    </div>` +
    controls(
      choice('cnnFilter', 'Filter', [['edge-v', 'Upright lines'], ['edge-h', 'Lying lines'], ['corner', 'Upper left corners'], ['sharpen', 'Sharpen'], ['blur', 'Blur']]) +
      choice('cnnThen', 'Then', [['all', 'Keep every answer'], ['relu', 'ReLU: drop what is below 0'], ['pool', 'ReLU and max pooling']]),
      button('House', 'ENGINE.cnnHouse()', 'primary') + button('Clear', 'ENGINE.cnnClear()') + teach('ENGINE.teachCNN()')) +
    note('cnnNote') + how(`
      <h3>Convolution</h3>
      <div class="exp-formula">${T('map[i,j]', 'One cell in the feature map.')} = Σ ${T('w[m,n]', 'One of the nine weights. Learned in a real network, chosen by hand here.')} · ${T('x[i+m, j+n]', 'The pixel under that weight.')}</div>
      <p>The same nine weights are used everywhere in the picture. So a line is found wherever it is, and nine numbers do what would take 50,000 if each cell of the map had its own weight for each pixel.</p>` +
      look(['Blue is a positive answer and orange a negative one. No colour is 0.', 'The map is 14 × 14, not 16 × 16: the filter cannot hang over the edge.', 'Blur answers the same to any line. The two line filters do not.', 'Draw a slanted line. Neither line filter answers as strongly to it.'])),

  'self-attention': () => intro('What does “bank” mean? That depends on the words around it. Click a word to see which words it listens to, and what that does to its meaning.') +
    chart('<canvas id="attCanvas" role="img" aria-label="How much the chosen word takes from each word in the sentence, and its meaning before and after" height="462" class="is-clickable"></canvas>') +
    controls(
      choice('attSentence', 'Sentence', [[0, 'The boat reached the river bank'], [1, 'The bank raised the interest rate'], [2, 'The cat chased the mouse'], [3, 'Click the left mouse button']]) +
      slider('attHeat', 'Temperature', 0.1, 2, 0.05, 0.3),
      teach('ENGINE.teachATT()')) +
    note('attNote') + how(`
      <h3>Scaled dot-product attention</h3>
      <div class="exp-formula">softmax( ${T('Q', 'Queries: what each word is looking for.')}${T('Kᵀ', 'Keys: what each word offers to be found by.')} / ${T('√d', 'The square root of how many numbers each word has. It keeps the scores from growing with that. The temperature plays its part here.')} ) · ${T('V', 'Values: what a word passes on to those that listen to it.')}</div>
      <p>Here a word has five numbers, written by hand so that you can read them, and they serve as query, key and value alike. In a transformer there are hundreds, and learned weights make a separate query, key and value from them. The calculation is the same.</p>` +
      look(['Two words listen to each other when they share a side, such as water.', 'A word takes most from itself: nothing is more like it.', 'The order of the words plays no part. Transformers have to add the position to each word.', 'Small words such as “the” have no meaning here, and give nothing.'])),

  autoencoder: () => intro('Draw a digit. The encoder squeezes its 196 pixels into a few numbers, and the decoder draws it again from those alone. See how few it can do with.') + `
    <div class="lab-split three">
      <div><div class="lab-cap">Draw here</div><canvas id="aeInput" role="img" aria-label="The digit, 14 by 14 pixels" data-ratio="1" class="is-clickable is-paintable"></canvas></div>
      <div class="lab-between"><div class="lab-cap">Code</div><canvas id="aeCode" role="img" aria-label="The numbers in the code, as bars" data-width="60" width="60" height="150"></canvas></div>
      <div><div class="lab-cap">Drawn from the code</div><canvas id="aeOutput" role="img" aria-label="The digit as the decoder draws it" data-ratio="1"></canvas></div>
    </div>` +
    controls(
      slider('aeSize', 'Numbers in the code', 1, 32, 1, 16),
      button('Next digit', 'ENGINE.aeNext()', 'primary') + button('Clear', 'ENGINE.aeClear()') + teach('ENGINE.teachAE()')) +
    metrics([['aeRatio', 'Numbers in → in the code'], ['aeKept', 'Of the picture kept']]) + how(`
      <h3>Encode, decode, compare</h3>
      <div class="exp-formula">loss = ‖ ${T('x', 'The picture: 196 numbers.')} − ${T('D(E(x))', 'Encoded, then decoded.')} ‖²</div>
      <p>Training makes the loss small over 60,000 handwritten digits. No labels are needed: the picture is its own answer. This autoencoder has no bends in it, and then the best weights can be calculated directly. They are the ${T('principal components', 'The directions in which the digits differ most. See PCA in the machine learning lab.')}. Deep autoencoders bend, and need fewer numbers for the same quality.</p>
      <p>The digits are from the MNIST database by Yann LeCun, Corinna Cortes and Christopher Burges (CC BY-SA 3.0), here made half as large.</p>` +
      look(['The first numbers carry most. Going from 1 to 8 does more than going from 24 to 32.', 'The code is the same length whatever you draw.', 'Draw something that is not a digit, such as a frame round the edge. It comes back badly.'])),

  vae: () => intro('This model has learned to write digits from two numbers. The map shows what it makes of them. Move the red point and watch one digit turn into another.') +
    chart('<canvas id="vaeCanvas" role="img" aria-label="A map of digits, and the digit the model draws at the chosen point" height="430" class="is-clickable is-paintable"></canvas>') +
    controls(
      slider('vaeSigma', 'Spread of the draws (σ)', 0, 1.5, 0.05, 0.25),
      button('New draws', 'ENGINE.vaeDraw()', 'primary') + teach('ENGINE.teachVAE()')) + how(`
      <h3>A cloud instead of a point</h3>
      <div class="exp-formula">loss = ${T('miss', 'How far the decoded picture is from the one that went in.')} + ${T('KL( N(μ, σ²) ‖ N(0, 1) )', 'How far the cloud is from a standard bell curve around the middle. It keeps the clouds close together, so that no part of the map is left empty.')}</div>
      <p>The encoder turns a digit into a middle μ and a width σ. A point is drawn from that cloud, and the decoder must still get the digit right. The second part of the loss pulls all clouds towards the middle. Together they give a map without holes, where any point gives something that looks like a digit.</p>
      <p>The decoder here was trained on 60,000 handwritten digits, and has about 15,000 weights.</p>
      <p>The digits are from the MNIST database by Yann LeCun, Corinna Cortes and Christopher Burges (CC BY-SA 3.0), here made half as large.</p>` +
      look(['Neighbours on the map look alike. That holds everywhere.', 'Between two digits there are shapes that are neither.', 'Two numbers are few. Digits that look alike, such as 4 and 9, share a corner of the map.'])),

  unet: () => intro('A picture is made smaller step by step, and larger again. The fine detail is lost on the way, unless skip connections carry it across. Click an arrow to cut it.') +
    chart('<canvas id="unetCanvas" role="img" aria-label="The picture at each size on the way down and on the way up, with skip connections between" height="500" class="is-clickable"></canvas>') +
    controls(
      choice('unetPicture', 'Picture', [['cells', 'Cells'], ['lines', 'Thin lines'], ['blocks', 'Large blocks']]) +
      slider('unetDepth', 'Times halved', 1, 4, 1, 3) + `
      <div class="ctrl-row"><label class="ctrl-check"><input type="checkbox" id="unetSkips" checked onchange="ENGINE.unetSkips(this.checked)"> Skip connections</label></div>`,
      teach('ENGINE.teachUN()')) +
    metrics([['unetKept', 'Of the picture kept'], ['unetSmall', 'Numbers at the bottom']]) + how(`
      <h3>Down, across and up</h3>
      <div class="exp-formula">up[l] = ${T('enlarge(up[l+1])', 'What comes from the level below, at twice the size.')} + ${T('skip[l]', 'What the way down lost when it halved level l.')}</div>
      <p>Going down, each cell comes to see more of the picture, and so more of what is where. Coming up, that has to be placed exactly, and the exact places were lost. The skips hand them over.</p>
      <p>Here down is an average of four cells, up is a smooth enlargement, and a skip is added. A real U-Net has learned filters at each step, more channels the smaller the picture, and puts the skip beside what comes from below for the next filters to choose from.</p>` +
      look(['Cut the top skip and thin lines go. Large blocks hardly notice.', 'Each skip carries detail of one size.', 'Without skips, halving more often makes it worse. With them, it costs nothing.'])),

  seq2seq: () => intro('Type some digits. A small network reads them one by one, then writes them reversed, sorted or copied. The grid shows where it looks while it writes.') +
    chart('<canvas id="seqCanvas" role="img" aria-label="Which digit the network looks at for each digit it writes, and how often its whole answer is right" height="620"></canvas>') +
    controls(
      choice('seqTask', 'Task', [['reverse', 'Reverse'], ['sort', 'Sort'], ['copy', 'Copy']]) + `
      <div class="ctrl-row"><label class="ctrl-label" for="seqDigits">Digits, 10 at most</label><input type="text" inputmode="numeric" autocomplete="off" id="seqDigits" class="sb-input sb-wide" value="5 2 8 1 9 3 7" maxlength="24"></div>`,
      button('New digits', 'ENGINE.newSeq()', 'primary') + teach('ENGINE.teachSQ()')) +
    metrics([['seqWith', 'With attention'], ['seqWithout', 'Without attention']]) + how(`
      <h3>An encoder, a decoder, and a look back</h3>
      <div class="exp-formula">${T('α', 'How much the decoder looks at each digit it has read. The rows of the grid.')} = softmax( ${T('h', 'What the encoder remembers from each digit: 24 numbers for each.')} · ${T('s', 'Where the decoder is now: 24 numbers.')} ) &emsp;|&emsp; ${T('context', 'What the decoder takes with it to its next digit.')} = Σ α h</div>
      <p>The encoder reads a digit at a time and keeps 24 numbers as its memory. Without attention the decoder gets only the last of these memories, and it must hold everything. With attention it can look back at the memory from every digit.</p>
      <p>Two networks were trained in the same way, on 5 million sequences of 2 to 10 digits, and run in your browser. This idea came before transformers, which kept the attention and dropped the reading one by one.</p>` +
      look(['Reverse and copy give the two diagonals. Sorting gives neither.', 'Type the same digit twice and sort: the look is shared between the two places.', 'Without attention the first digits it writes are mostly right. The mistakes come later, as its memory runs out.'])),

  gan: () => intro('One network makes numbers up. The other sees them mixed with real ones, and tries to tell which is which. They are trained against each other here, while you watch.') +
    chart('<canvas id="ganCanvas" role="img" aria-label="Made-up and real numbers, what the discriminator thinks of them, and how often it has been right" height="440"></canvas>') +
    controls(
      choice('ganReal', 'The real numbers', [['one', 'One hill'], ['two', 'Two hills'], ['flat', 'Spread evenly']]),
      button('Start over', 'ENGINE.newGan()', 'primary') + teach('ENGINE.teachGAN()')) +
    metrics([['ganRounds', 'Rounds'], ['ganRight', 'Discriminator is right']]) + note('ganNote') + how(`
      <h3>Two losses that pull against each other</h3>
      <div class="exp-formula">min<sub>G</sub> max<sub>D</sub> &nbsp; 𝔼[ log ${T('D(x)', 'How sure the discriminator is that a real number is real.')} ] + 𝔼[ log(1 − ${T('D(G(z))', 'How sure it is that a made-up number is real. The generator wants this high, the discriminator wants it low.')}) ]</div>
      <p>Each round the discriminator learns from 64 real and 64 made-up numbers. Then the generator changes its own in the direction the discriminator finds more real. Both have two layers of 12 neurons. No one ever tells the generator what the real numbers look like.</p>` +
      look(['50% means the discriminator is guessing. That is the goal, not a failure.', 'It does not fall smoothly there. Each keeps answering what the other just did.', 'With two hills it can stop near 75%: every number from the hill the generator missed is recognised, and half of the rest.', 'Start over. The same settings can end differently.'])),

  diffusion: () => intro('On one side noise is added to a shape, step by step, until nothing is left. On the other, points that start as pure noise have it removed again. Move the step and compare.') +
    chart('<canvas id="diffCanvas" role="img" aria-label="Data with noise added, and noise turning into data, at the same step" height="440"></canvas>') +
    controls(
      slider('diffT', 'Noise step (t)', 0, 60, 1, 5) +
      choice('diffShape', 'Shape', [['moons', 'Two moons'], ['spiral', 'Spiral'], ['grid', 'Nine heaps'], ['ring', 'Ring']]),
      button('Play from noise', 'ENGINE.playDiff()', 'primary') + button('New noise', 'ENGINE.newDiff()') + teach('ENGINE.teachDF()')) +
    metrics([['diffKept', 'Left of the shape'], ['diffNoise', 'Noise']]) + how(`
      <h3>There and back</h3>
      <div class="exp-formula">${T('xₜ', 'A point after t steps.')} = √${T('ᾱₜ', 'The share of the shape that is left, from 100% at step 0 to almost 0.')} · x₀ + √(1 − ᾱₜ) · ${T('ε', 'Noise from a bell curve.')}</div>
      <p>To go back you need a guess at x₀ from xₜ. A network such as a U-Net is trained to give it. With 300 points the best guess can be calculated instead: the average of all the points, each weighted by how likely it is to have become xₜ. That is what moves the purple points.</p>` +
      look(['The shape appears in the last 10 to 15 steps. Before that it still looks like noise.', 'The purple points land on the same shape, but they are not the blue points: they are new draws.', 'With nine heaps every point has to choose one. The choice is made while it all still looks like noise.', 'The perfect answer can only lead back to the points it was given. A network answers a little wrong, and that is what lets it make something new.'])),

  residual: () => intro('A deep network learns from a slope that is sent back through every layer. See how much of it is left at the first layer, with and without skip connections.') +
    chart('<canvas id="resCanvas" role="img" aria-label="The size of the gradient at each layer, with and without skip connections" height="360"></canvas>') +
    controls(
      slider('resDepth', 'Layers', 2, 60, 1, 30) + slider('resGain', 'Size of the weights', 0.1, 2.5, 0.1, 0.7) +
      choice('resBend', 'Activation', [['tanh', 'tanh'], ['relu', 'ReLU']]),
      button('New weights', 'ENGINE.newRes()', 'primary') + teach('ENGINE.teachRN()')) +
    metrics([['resPlain', 'At the first layer, without skips'], ['resSkip', 'With skips']]) + how(`
      <h3>Add instead of replace</h3>
      <div class="exp-formula">${T('y = F(x) + x', 'The layer adds a correction to what it was given, instead of replacing it.')} &emsp;|&emsp; ∂L/∂x = ∂L/∂y · ( ${T('F′(x)', 'The slope through the layer itself. Often small.')} + ${T('1', 'The slope through the skip. It is always there.')} )</div>
      <p>Backpropagation multiplies by one layer after another. If each makes the slope a little smaller, 60 of them leave almost nothing. With a skip there is always a 1 to multiply by.</p>
      <p>These are real slopes through a network of random weights, 24 units in each layer, before any training. The scale is logarithmic: each step up is a multiplication.</p>` +
      look(['Without skips the line is straight: the same factor in each layer.', 'With ReLU the balance is at weights of about 1.4 (√2). A little more and it explodes, a little less and it vanishes.', 'With skips it never vanishes, but it can explode. Real residual networks need normalisation as well.'])),

  embeddings: () => intro('Every word here has 50 numbers, learned only from which words stand near each other on this site. Words used in the same way end up close together. Click one.') +
    chart('<canvas id="embCanvas" role="img" aria-label="Words placed by how they are used, with lines to the nearest neighbours of the chosen word" height="500" class="is-clickable"></canvas>') +
    note('embNote') +
    controls(slider('embK', 'Neighbours', 1, 8, 1, 4), teach('ENGINE.teachEM()')) + how(`
      <h3>Meaning from company</h3>
      <div class="exp-formula">similarity = ${T('a · b', 'The numbers of the two words multiplied one by one and added up.')} / ( ‖a‖ ‖b‖ ) &emsp; 1: the same direction, 0: nothing in common</div>
      <p>The text is every topic, essay, guide and case on this site, about 118,000 words. For each word it was counted which words stand within six words of it, and how much more often than by chance. Those 2,000 counts were pressed down to 50 numbers. Word2vec and the first layer of a language model do much the same, from far more text.</p>
      <p>The map flattens 50 dimensions to two with t-SNE, which tries to keep neighbours together. The lines and the numbers use all 50, so a near neighbour can lie far away on the map.</p>` +
      look(['The colours are where a word is used most. The model was not told.', 'Near means used alike, not the same: “support” and “resistance” are opposites, and closest of all.', 'Distances across the map mean little. Only who is near whom does.'])),

  kalman: () => intro('Something moves, and all you have is a noisy sensor. The filter predicts, looks at the sensor, and moves part of the way. How far depends on what you tell it about the noise.') +
    chart('<canvas id="kalTrack" role="img" aria-label="The truth, the sensor and the estimate of the filter, with its gain and uncertainty" height="520"></canvas>') +
    controls(
      slider('kalQ', `${T('Q', 'Process noise: how much the truth is expected to move between two steps, as a variance.')}: expected movement`, 0.01, 4, 0.01, 0.3) +
      slider('kalR', `${T('R', 'Measurement noise: how noisy the sensor is taken to be, as a variance. The sensor here really has 4.')}: sensor noise`, 0.1, 30, 0.1, 4),
      button('New measurements', 'ENGINE.newKal()', 'primary') + teach('ENGINE.teachKF()')) +
    metrics([['kalSensor', 'Sensor misses by'], ['kalFilter', 'Filter misses by'], ['kalGain', 'Gain settles at']]) +
    part('One step', 'The gain K says how far to go from the prediction towards the measurement.') +
    chart('<canvas id="kalGainPic" role="img" aria-label="The prediction, the measurement and the estimate between them" height="136"></canvas>') +
    `<div class="sandbox-controls">${slider('kalK', 'Gain (K)', 0, 1, 0.01, 0.3)}</div>` +
    part('Two things at once', 'A core and a surface exchange heat. The gain becomes a table: how much each sensor corrects each estimate, once the filter has settled.') +
    chart('<canvas id="kalTwo" role="img" aria-label="The transition matrix and the settled gain matrix" height="216"></canvas>') +
    `<div class="sandbox-controls">${slider('kalCouple', 'Heat exchanged each step', 0, 0.5, 0.01, 0.15)}${slider('kalQ2', 'Q: expected movement', 0.001, 0.2, 0.001, 0.02)}${slider('kalR2', 'R: sensor noise', 0.01, 1, 0.01, 0.2)}</div>` + how(`
      <h3>Predict, then update</h3>
      <div class="exp-formula">${T('x̂⁻', 'The prediction, before the sensor is read.')} = A x̂ &emsp;|&emsp; ${T('P⁻', 'How uncertain the prediction is.')} = A P Aᵀ + Q</div>
      <div class="exp-formula">${T('K', 'The gain: large when the prediction is uncertain, small when the sensor is.')} = P⁻ (P⁻ + R)⁻¹ &emsp;|&emsp; x̂ = x̂⁻ + K (z − x̂⁻) &emsp;|&emsp; P = (1 − K) P⁻</div>
      <p>Predicting makes the filter less sure, and measuring makes it more so. After a few steps the two balance, and K stands still. In the chart above A is 1: the truth is expected to stay where it is, give or take Q. For two temperatures A is the table on the left.</p>` +
      look(['Multiply Q and R by the same number: K and the line stay as they are. Only their ratio decides.', 'Set R to 0.1, and the filter nearly repeats the sensor.', 'The truth jumps at step 80. A smooth filter takes longest to catch up.'])),

  'mlp-deep': () => intro('A small network that trains in your browser. Click a neuron to see exactly what it calculates, and click the map to send another point through.') + `
    <div class="lab-split">
      <div class="sandbox-canvas-wrap"><canvas id="nnNet" role="img" aria-label="The network, with the value of each neuron for the chosen point" height="360" class="is-clickable"></canvas></div>
      <div class="sandbox-canvas-wrap"><canvas id="nnMap" role="img" aria-label="What the network answers for every point, and the points it was trained on" height="360" class="is-clickable"></canvas></div>
    </div>` +
    controls(
      choice('nnData', 'Points', [['circle', 'Circle'], ['xor', 'XOR'], ['spiral', 'Spiral'], ['linear', 'Straight line']]) +
      choice('nnBend', 'Activation', [['tanh', 'tanh'], ['sigmoid', 'Sigmoid'], ['relu', 'ReLU']]) +
      slider('nnHidden', 'Hidden neurons', 1, 6, 1, 4) + slider('nnRate', 'Learning rate (η)', 0.1, 5, 0.1, 1) + `
      <div class="ctrl-row"><label class="ctrl-check"><input type="checkbox" id="nnSlopes" onchange="drawNN()"> Show the slopes instead of the weights</label></div>`,
      button('Watch it learn', 'ENGINE.watchNN()', 'primary') + button('Train 1,000 more', 'ENGINE.moreNN()') + button('New weights and points', 'ENGINE.newNN()') + teach('ENGINE.teachNN()')) +
    metrics([['nnEpochs', 'Epochs'], ['nnLoss', 'Loss'], ['nnRight', 'Points right']]) +
    `<div class="lab-part"><h3 id="nnTitle">Hidden neuron 1</h3><p>What it calculates for the red point.</p></div><div id="nnInspector"></div>
    <p class="lab-note" id="nnSends"></p>` +
    chart('<canvas id="nnCurve" role="img" aria-label="The activation function, and where on it this neuron is" height="180"></canvas>') + how(`
      <h3>What a neuron does</h3>
      <div class="exp-formula">${T('z', 'The sum, before it is bent.')} = Σ ${T('w', 'A learned weight. Its sign says in which direction a value pushes, and its size how hard.')} · x + ${T('b', 'The bias: moves the place where the neuron switches.')} &emsp;|&emsp; ${T('a', 'What the neuron sends on.')} = ${T('f(z)', 'The activation function. Without it any number of layers would do no more than one.')}</div>
      <h3>How it learns</h3>
      <div class="exp-formula">w ← w − ${T('η', 'The learning rate: how large a step.')} · ${T('∂L/∂w', 'The slope: how much the loss changes if this weight does. Backpropagation finds it for every weight in one sweep from the output.')}</div>` +
      look(['One hidden neuron gives one straight border. Try it on the circle.', 'Three can close a ring. More make it rounder.', 'The spiral is too much for six neurons, however long you train.', 'With ReLU the borders are made of straight pieces. With tanh they bend.'])),
};
