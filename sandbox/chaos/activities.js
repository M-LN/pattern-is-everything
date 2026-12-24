/* ── Chaos lab ── the activities: their order and names, the "Teach me"
   steps, and the markup of each. engines.js computes and draws them. */

const TOPICS = ['logistic-map', 'butterfly-effect', 'bifurcation', 'lorenz-attractor', 'wolfram-rules', 'game-of-life'];
const TOPIC_NAMES = {
  'logistic-map': 'The Logistic Map',
  'butterfly-effect': 'The Butterfly Effect',
  bifurcation: 'Bifurcation Diagram',
  'lorenz-attractor': 'The Lorenz Attractor',
  'wolfram-rules': 'Wolfram’s Rules',
  'game-of-life': 'Conway’s Game of Life',
};
/* For the site's search (scripts/build.mjs). */
const TOPIC_DATA = [
  { id:'logistic-map',     num:'C1', title:'The Logistic Map',      category:'Chaos Lab', keywords:['logistic map','chaos','iteration','fixed point','period doubling','cobweb','attractor','r parameter','deterministic'], content:'One small formula, used again and again. Turn up the growth rate and watch it rest, take turns between values, and then never repeat.' },
  { id:'butterfly-effect', num:'C2', title:'The Butterfly Effect',  category:'Chaos Lab', keywords:['butterfly effect','sensitivity','initial conditions','divergence','Lyapunov','chaos','exponential growth','prediction horizon'], content:'Two that start almost alike. See how many steps it takes before they have nothing in common, and how little a better measurement helps.' },
  { id:'bifurcation',      num:'C3', title:'Bifurcation Diagram',   category:'Chaos Lab', keywords:['bifurcation','period doubling','Feigenbaum','phase transition','chaos onset','attractor','self-similarity'], content:'Where the logistic map ends up, for every growth rate at once. Look closer, and the whole picture is there again in small.' },
  { id:'lorenz-attractor', num:'C4', title:'The Lorenz Attractor',  category:'Chaos Lab', keywords:['Lorenz','strange attractor','butterfly','differential equations','chaos','fractal','convection','weather'], content:'Three equations from the study of weather, and a path that never repeats. Turn it round, and follow two that start almost together.' },
  { id:'wolfram-rules',    num:'C5', title:"Wolfram's Rules",       category:'Chaos Lab', keywords:['cellular automaton','Wolfram','rule 30','rule 90','rule 110','emergence','computation','fractal','Sierpinski','Turing'], content:'A row of cells and one rule for what three neighbours become. Change the rule and see fractals, traffic jams or something that looks random.' },
  { id:'game-of-life',     num:'C6', title:"Conway's Game of Life", category:'Chaos Lab', keywords:['game of life','Conway','cellular automaton','emergence','glider','glider gun','oscillator','R-pentomino','Turing complete'], content:'Two rules for which cells live. Draw something, or start with five cells that take 1,103 generations to settle.' },
];

const NARRATIONS = {
  'logistic-map': [
    'A population of a certain size this year decides the size next year. It grows by the rate r, but the closer it is to full, the less room there is. At r = 2.8 it comes to rest.',
    'The other picture shows why. Go up from “now” to the green curve, that is the next size. Go across to the dashed line to make it the new “now”, and repeat. The path winds in to where the two lines cross.',
    'At r = 3.2 the curve is steeper where they cross, and the path is thrown past the crossing each time. It ends up jumping between two values.',
    'At 3.5 there are four. Each doubling comes sooner after the last.',
    'At 3.9 it never repeats. Nothing here is random: the same start gives the same path every time. But no value ever comes back.',
  ],
  'butterfly-effect': [
    'Two populations under the same rule. One starts at 0.300, the other at 0.301. For the first few steps you cannot tell them apart.',
    'Below is the difference between them, on a scale where each line is ten times the one below, or more. It climbs along the dashed line: at r = 3.9 a small difference grows by 64% for each step, on average.',
    'Now the start is known a thousand times better. That buys about 14 steps.',
    'A thousand times better again, and about 14 more. You multiply the effort, and only add to how far you can see. That is why weather forecasts reach days ahead, and not months.',
    'At r = 3.5 there is no chaos. The same small difference shrinks, and the two become one.',
  ],
  bifurcation: [
    'Here is the logistic map for every growth rate at once. Above each r are the values it ends up visiting. At r = 2.8 that is one.',
    'At r = 3 the line splits, and from there on it takes turns between two.',
    'Closer in: the doublings crowd together. Each stretch is about 4.67 times as short as the one before, and at r ≈ 3.57 there have been infinitely many. The number is Feigenbaum’s constant, and it is the same for every smooth curve with one hump.',
    'After that comes chaos, but not only. The light gaps are places where it goes round a few values again. In the largest it goes round three.',
    'This is the middle of that gap, enlarged about 70 times across. It is the whole diagram once more, upside down.',
  ],
  'lorenz-attractor': [
    'In 1963 Edward Lorenz reduced the motion of air heated from below to three equations. Here are two paths that start 1/100,000 apart. Follow the dots.',
    'They go round one side a few times, change to the other, and back. The number of rounds never settles into a pattern.',
    'Where the red line stands, they part. From there each is as good a guess as the other, though both follow the same three equations exactly.',
    'Turned a little, you can see that the path only seems to cross itself. It has three dimensions, and in all three it never meets itself: if it did, it would have to repeat.',
    'With ρ = 14, which means less heat, there is no chaos. Every path comes to rest.',
  ],
  'wolfram-rules': [
    'The top row has one blue cell. Each row below is made from the one above, and nothing else. This is rule 90, and the triangles go on for ever, each made of smaller ones.',
    'The rule is only this: look at the three cells above, find them in the table, and take the colour beneath. There are eight cases, so there are 2⁸ = 256 rules.',
    'Rule 30 changes a few answers. The middle looks so random that it has been used to make random numbers, and yet every row follows from the first.',
    'Rule 184 from a random row. Read blue as a car: it moves one place to the right if there is room. The stripes that go left are queues.',
    'Rule 110 has patterns that move across a quiet background and change when they meet. It has been proved that they can carry out any calculation a computer can.',
  ],
  'game-of-life': [
    'Each cell looks at its eight neighbours. A living cell with two or three stays alive. A dead one with exactly three comes alive. All others are dead in the next generation.',
    'The two at the ends have one neighbour and die. The two beside the middle have three, and come alive. So the line turns, for ever.',
    'Five cells, and the shape moves. Nothing in the rules says anything about moving.',
    'This one makes gliders. John Conway had offered 50 dollars to the first who could show whether a pattern can grow without end. Bill Gosper’s group won it with this gun in 1970.',
    'Five other cells. They keep going for 1,103 generations, and no one has a faster way to find that out than to run it.',
  ],
};

const { intro, chart, slider, choice, button, teach, controls, metrics, note, how, look } = MARKUP;

const BUILDERS = {
  'logistic-map': () => intro('One small formula, used again and again: this year’s size gives next year’s. Turn up the growth rate and watch where it ends.') +
    chart('<canvas id="lmCanvas" role="img" aria-label="The size of the population step by step, and the curve that takes one step to the next" height="340"></canvas>') +
    controls(slider('lmR', 'Growth rate (r)', 0.5, 4, 0.01, 3.2) + slider('lmX0', 'Size at the start', 0.01, 0.99, 0.01, 0.1), teach('ENGINE.teachLM()')) +
    metrics([['lmEnd', 'In the long run'], ['lmRate', 'A small difference, each step']]) + note('lmNote') + how(`
      <div class="exp-formula">${T('xₜ₊₁', 'The size at the next step, as a share of the most there can be.')} = ${T('r', 'The growth rate: what the size is multiplied by when there is plenty of room.')} · ${T('xₜ', 'The size now.')} · ${T('(1 − xₜ)', 'The room that is left. When it is nearly full, almost nothing is left to grow in.')}</div>
      <p>Where the green curve crosses the dashed line, the next size is the same as this one. Whether the path ends there depends on how steep the curve is at the crossing. If it is less steep than the dashed line, each step comes closer. If it is steeper, each step goes further away. That happens at r = 3.</p>
      <p>The second number is that steepness, averaged over the whole path. Below 1, two that start close together come closer. Above 1 they part, and that is what chaos means.</p>` +
      look(['Below r = 1 it dies out.', 'Up to r = 3 the size at the start makes no difference in the end.', 'Around r = 3.83 it goes round three values, in the middle of the chaos.', 'At r = 4 a small difference doubles at each step.'])),

  'butterfly-effect': () => intro('Two populations that follow the same rule and start almost alike. See how long you can use one to predict the other.') +
    chart('<canvas id="beCanvas" role="img" aria-label="Two paths that start almost alike, and the difference between them at each step" height="420"></canvas>') +
    controls(
      choice('beOff', 'Difference at the start', [['0.01', '1 in 100'], ['0.001', '1 in 1,000'], ['0.000001', '1 in a million'], ['0.000000001', '1 in a billion'], ['0.000000000001', '1 in a trillion']], '0.001') +
      slider('beX', 'Where they start', 0.01, 0.95, 0.01, 0.3) + slider('beR', 'Growth rate (r)', 3.4, 4, 0.01, 3.9), teach('ENGINE.teachBE()')) +
    metrics([['beApart', 'Apart after'], ['beRate', 'The difference, each step']]) + note('beNote') + how(`
      <div class="exp-formula">${T('δₜ', 'The difference after t steps.')} ≈ ${T('δ₀', 'The difference at the start.')} · e<sup>${T('λ', 'The Lyapunov exponent. e to the power of it is the number above: how much a small difference grows in one step. Above 0 there is chaos.')}t</sup></div>
      <p>Turn it round, and you get how far ahead you can see: about ln(0.1 / δ₀) / λ steps, before the two are 0.1 apart. The start is inside a logarithm. That is why a much better start helps so little.</p>` +
      look(['The difference does not grow evenly. Now and then it shrinks for a step or two.', 'Below r ≈ 3.57 it shrinks for good, and also in the gaps, as at 3.83.', 'A computer keeps about 16 digits. After some 70 steps at r = 3.9 its own rounding has grown to full size, and what it draws is no longer the exact path from that start.'])),

  bifurcation: () => intro('Where the logistic map ends up, for every growth rate at once. Click to choose an r, and look closer to find the same picture inside itself.') +
    chart('<canvas id="bifCanvas" role="img" aria-label="The values the logistic map ends up visiting, for each growth rate" height="430" class="is-clickable"></canvas>') +
    controls(
      choice('bifView', 'Show', [['whole', 'The whole diagram'], ['crowd', 'Where the doublings crowd together'], ['gap', 'The largest gap'], ['inside', 'The middle of the gap']]) +
      slider('bifR', 'Growth rate (r)', 2.5, 4, 0.005, 3.835), teach('ENGINE.teachBIF()')) +
    note('bifNote') + how(`
      <p>For each r the formula is used 1,500 times, so that it can settle. After that, up to 1,500 values are drawn. The darker a place is, the more often it is visited.</p>
      <div class="exp-formula">${T('(r₂ − r₁) / (r₃ − r₂)', 'How much shorter each stretch between two doublings is than the one before.')} → ${T('δ', 'Feigenbaum’s constant. Mitchell Feigenbaum found it in 1975 on a pocket calculator.')} = 4.669…</div>
      <p>The doublings come at r = 3, 3.44949, 3.54409, 3.56441, 3.56876 and 3.56969. The stretches between them are 4.75, 4.66, 4.67 and 4.67 times as short as the one before.</p>` +
      look(['The sharp curves that run through the chaos start at the top of the hump, x = 0.5. The path comes close to them again and again.', 'There are infinitely many gaps. Most are too narrow to see.', 'In the enlarged gap, three values become six, then twelve.'])),

  'lorenz-attractor': () => intro('Three equations from the study of weather. Two paths start almost at the same point: press Play and see how long they stay together.') +
    chart('<canvas id="lorCanvas" role="img" aria-label="The Lorenz attractor, two paths on it, and how far to the left or right each is over time" height="490"></canvas>') +
    controls(
      slider('lorTime', 'Time', 0, 50, 0.1, 50) + slider('lorTurn', 'Turn (degrees)', 0, 180, 1, 0) +
      slider('lorRho', `${T('ρ', 'Rho: how strongly the air is heated from below. Lorenz used 28.')}: heat`, 10, 60, 0.5, 28),
      button('Play', 'ENGINE.playLOR()', 'primary') + button('New start', 'ENGINE.newLOR()') + teach('ENGINE.teachLOR()')) +
    metrics([['lorApart', 'They part after']]) + note('lorNote') + how(`
      <div class="exp-formula">d${T('x', 'How fast the air turns, and which way.')}/dt = 10 (y − x) &emsp;|&emsp; d${T('y', 'The difference in temperature between the air going up and the air going down.')}/dt = x (ρ − z) − y &emsp;|&emsp; d${T('z', 'How far the temperature is from falling evenly with height. This is up in the picture.')}/dt = xy − 8/3 z</div>
      <p>Lorenz found the effect by accident. He typed a number in again with three decimals instead of six, and the weather in his computer went another way.</p>
      <p>The path stays within the two wings, but never comes back to a place it has been. In the hole of each wing is a point of rest. Above ρ = 24.74 it pushes the path away, so nothing ends there.</p>` +
      look(['The start is 1/100,000 apart. They part after about 14 units of time.', 'Between 14 and 24 the path can wander for a while before it comes to rest.', 'More heat makes the wings larger, and the two part sooner.'])),

  'wolfram-rules': () => intro('A row of cells, and one rule for the next row: look at three neighbours, and the table says what they become. Click the table to change an answer, or a cell to see what decided it.') +
    chart('<canvas id="wolCanvas" role="img" aria-label="Rows of cells, each made from the row above" height="380" class="is-clickable"></canvas>') +
    chart('<canvas id="wolTable" role="img" aria-label="The rule: what each of the eight patterns of three cells becomes" height="62" class="is-clickable"></canvas>') +
    controls(
      slider('wolRule', 'Rule', 0, 255, 1, 90) + choice('wolStart', 'First row', [['one', 'One blue cell'], ['many', 'Random']]) + `
      <div class="ctrl-buttons">${button('30: looks random', "ENGINE.wolShow(30, 'one')")}${button('90: a fractal', "ENGINE.wolShow(90, 'one')")}${button('110: can compute', "ENGINE.wolShow(110, 'many')")}${button('184: traffic', "ENGINE.wolShow(184, 'many')")}</div>`,
      button('New random row', 'ENGINE.wolNew()', 'primary') + teach('ENGINE.teachWOL()')) +
    note('wolNote') + how(`
      <p>Three cells that can each be blue or empty give eight cases. A rule gives an answer to each, so there are 2⁸ = 256 rules. Read the answers as a binary number, and you have the number of the rule. Many are the same with left and right or the colours exchanged. Without those, 88 are left.</p>
      <p>Stephen Wolfram sorted them by what they do from a random start. Some die out. Some fall into stripes. Some, such as 30, never settle. And a few, such as 110, have patterns that move and meet.</p>` +
      look(['Rule 90 says: blue if exactly one of the two outer cells is. That alone makes the triangles.', 'From a random row, rule 90 loses its large triangles. They are all there, one for each blue cell in the first row, on top of each other.', 'Rule 184 never makes or loses a blue cell. It only moves them.', 'Rule 110 was proved to be able to compute anything by Matthew Cook, who published the proof in 2004.'])),

  'game-of-life': () => intro('Cells that live or die by how many neighbours they have. Choose something to start with, or draw it yourself, and see what becomes of it.') +
    chart('<canvas id="golCanvas" role="img" aria-label="Live cells on an endless plane" height="360" class="is-clickable is-paintable"></canvas>') +
    controls(
      choice('golStart', 'Start with', [['gun', 'Glider gun'], ['glider', 'Glider'], ['blinker', 'Blinker'], ['pulsar', 'Pulsar'], ['five', 'R-pentomino'], ['random', 'Random cells'], ['empty', 'Nothing: draw it yourself']]) +
      slider('golSpeed', 'Generations a second', 1, 60, 1, 12),
      `<button type="button" class="sb-btn primary" id="golRun" onclick="ENGINE.lifeToggle()">Run</button>` + button('One step', 'ENGINE.lifeOne()') + button('Start over', 'ENGINE.lifeStart()') + teach('ENGINE.teachGOL()')) +
    metrics([['golGen', 'Generation'], ['golLive', 'Live cells']]) + note('golNote') +
    chart('<canvas id="golCount" role="img" aria-label="The number of live cells in each generation" height="150"></canvas>') + how(`
      <div class="exp-formula">alive next = ${T('3 neighbours', 'Whether it was alive before or not.')} or ( alive now and ${T('2 neighbours', 'With fewer than two it dies alone. With more than three it dies in the crowd.')} )</div>
      <p>All cells change at the same moment. The plane has no edge here: what leaves the picture is still counted.</p>
      <p>From these rules people have built counters, clocks and whole computers, with streams of gliders as wires. It follows that no general method can say in advance whether a pattern will ever stop.</p>` +
      look(['The gun’s count goes up and down as it works, and rises by five for each glider.', 'Random cells burn out quickly at first, then slowly, and leave small still shapes and blinkers.', 'Draw a cell in the way of the gliders while the gun runs.', 'The R-pentomino has 319 live cells at its largest, and ends with 116. Some of them are gliders that have left the picture.'])),
};
