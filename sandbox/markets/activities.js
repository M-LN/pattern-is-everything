/* ═══════════════════════════════════════════════════════════════
   Markets Lab — Activities Data & Content Builder
   Interactive Markets sandbox activities
   ═══════════════════════════════════════════════════════════════ */

/* ── Formula Decoder helper ─────────────────────────────────── */
/* ── Narrator ────────────────────────────────────────────────── */
const NARRATIONS = {
  'indicator-playground': [
    'Ninety days of prices. An open green box is a day that closed higher than it opened, a filled red one a day that closed lower. The thin lines show how far the price went in between.',
    'The 20-day average: the mean of the last twenty closes. It is smoother than the price, and always late, because it still remembers days that no longer matter.',
    'RSI compares the size of recent rises with that of recent falls. At 50 they are equal. Above 70 the market has mostly risen lately. That describes the past, and says nothing certain about tomorrow.',
    'Bollinger Bands sit two standard deviations above and below the average. They are narrow when the days are calm and wide when they are wild. A calm spell ends sooner or later, but the band does not say which way.',
  ],
  'candlestick-spotter': [
    'Every candle holds four prices: where the day opened and closed, which is the box, and the highest and lowest it reached, which are the thin lines, the wicks.',
    'A Doji: open and close are almost the same, so there is hardly any box. The price went both ways and ended where it began.',
    'A Hammer: a small box on top of a long lower wick, after a fall. Sellers pushed the price down, and buyers brought it back the same day.',
    'The same shape after a rise has another name: a Hanging Man. So always look at the days before the pattern as well.',
    'An Engulfing pattern takes two days: the box of the second covers the whole box of the first, and goes the other way.',
  ],
  'paper-trading': [
    'You have $10,000 and thirty days of prices. Each step shows one more day. All you know is what you have already seen, as in real trading.',
    'We buy: all the cash becomes shares. The dashed line is the price we paid. From now on the account follows the price.',
    'Twelve days on. Many people hold on to a loss hoping it will turn, and take a gain too soon. The habit is common enough to have a name, the disposition effect.',
    'We sell, and let the rest of the days pass. Look at the last line under the chart: it says what buying on the first day and doing nothing would have given. That is the one to beat.',
  ],
  'risk-calculator': [
    'Start with what a wrong trade may cost, not with what a right one could bring. Here that is 2% of $10,000, so $200.',
    'The stop is $5 below the entry, so each share can lose $5. $200 divided by $5 is 40 shares. A closer stop means more shares for the same risk.',
    'The target is $10 above. A win brings twice what a loss takes, so the trade breaks even if one in three wins.',
    'The curve shows how fast the account grows, on average, for each share of it that is risked. At its top is Kelly: 10% here. It is only right if the 40% is right, which nobody knows for certain.',
    'Now 25% is risked each time. Every single trade is as good as before, and still the account shrinks, because one large loss takes more than one large gain to win back. That is why most people risk far less than Kelly.',
  ],
  'ma-crossover': [
    'Blue is the average of the last 10 days, orange of the last 40. When blue crosses above orange, prices have lately been higher than before. It is called a golden cross. The opposite is a death cross.',
    'Each arrow is a signal. It counts as right if the price had moved its way ten days later. One chart has only a handful of them, so its score is mostly luck.',
    'With a faster average there are many more signals. The number to look at is the last one: the same rule on 300 other charts.',
    'It stays near 50%, like a coin. These prices are a random walk, so what happened before says nothing about what comes next, and no pair of averages can change that.',
    'Now prices with trends that last for weeks. The same rule is right clearly more often than not. So the question is never whether crossovers work, but whether the market you look at has lasting trends.',
  ],
  'support-resistance': [
    'The dashed lines are prices where the market turned at least twice in the first 80 days. Below the last price such a line is called support, above it resistance.',
    'The blue part is the test: 40 days that the lines were not drawn from. A circle marks each time the price came to a line. It is filled if the line held, meaning that the price was back on the side it came from three days later.',
    'A line judged by the days it was drawn from always looks good: it was put where the price turned. Only later days can say whether it means anything.',
    'Compare the two last numbers. On 500 charts the lines held about as often as lines drawn anywhere. These prices have no memory. In a real market a level can matter if enough people act on it, and that has to be tested in the same way.',
  ],
  'volume-profile': [
    'The bars on the right show how much was traded at each price over the 80 days. They answer another question than the usual volume bars: not when, but where.',
    'The red row is the point of control: the price with the most trading. It mostly shows where the price has spent the most time.',
    'The dark rows are the value area. It grows from the red row towards the busier side until it holds 70% of the volume. Its two ends are called VAH and VAL.',
    'It is often said that prices are drawn back to the point of control. The last two numbers test it: how often was that price reached within 20 days, and how often a price just as far away on the other side? Here the two are about the same.',
  ],
};

const SECTIONS = [
  { id:'sec-markets-lab', title:'Markets Lab', topics:['indicator-playground','candlestick-spotter','paper-trading','risk-calculator','ma-crossover','support-resistance','volume-profile'] },
];

const TOPICS = SECTIONS.flatMap(s => s.topics);

const TOPIC_NAMES = {
  'indicator-playground': 'Indicator Playground',
  'candlestick-spotter':  'Candlestick Pattern Spotter',
  'paper-trading':        'Paper Trading Sim',
  'risk-calculator':      'Risk Calculator',
  'ma-crossover':         'Moving Average Crossover',
  'support-resistance':   'Support & Resistance',
  'volume-profile':       'Volume Profile',
};

/* ── Full activity data for search ── */
const TOPIC_DATA = [
  { id:'indicator-playground', num:'01', title:'Indicator Playground', category:'Markets Lab', keywords:['SMA','EMA','RSI','bollinger','MACD','moving average','indicator','technical analysis','candlestick','OHLC'], content:'Put SMA, EMA, RSI, Bollinger Bands and MACD on a price chart, and see what each of them makes of the same prices.' },
  { id:'candlestick-spotter', num:'02', title:'Candlestick Pattern Spotter', category:'Markets Lab', keywords:['doji','hammer','engulfing','morning star','evening star','pattern','candle','quiz','recognition'], content:'Test your pattern-recognition skills: identify candlestick formations in randomly generated charts and build your score.' },
  { id:'paper-trading', num:'03', title:'Paper Trading Sim', category:'Markets Lab', keywords:['paper trade','buy','sell','P&L','position','portfolio','simulation','chart','trading'], content:'Step through a price chart bar-by-bar, buy and sell with virtual cash, and track your profit & loss in real time.' },
  { id:'risk-calculator', num:'04', title:'Risk Calculator', category:'Markets Lab', keywords:['position size','risk','reward','stop loss','kelly','risk management','R:R','percentage risk'], content:'Calculate optimal position sizes, stop-loss placement, and risk/reward ratios. Visualise the Kelly criterion for bankroll growth.' },
  { id:'ma-crossover', num:'05', title:'Moving Average Crossover', category:'Markets Lab', keywords:['SMA','moving average','crossover','golden cross','death cross','signal','trend','fast','slow'], content:'Two moving averages on a price chart. See where they cross, and count how often the crosses were right on 300 charts.' },
  { id:'support-resistance', num:'06', title:'Support & Resistance', category:'Markets Lab', keywords:['support','resistance','level','pivot','swing high','swing low','bounce','break','S/R'], content:'Lines where the price has turned before. See whether they hold on this chart and on 500 others, and draw your own to compare.' },
  { id:'volume-profile', num:'07', title:'Volume Profile', category:'Markets Lab', keywords:['volume profile','POC','point of control','value area','VAH','VAL','market profile','histogram','volume'], content:'View a horizontal volume histogram overlaid on price action. Identify the Point of Control, Value Area High and Low for context on where the market traded most.' },
];

/* ── Hints system ── */
const HINTS = {
  'indicator-playground': [
    { id:'ip-multi',      trigger:'indicatorCount>=4', message:'All of these are worked out from the same closing prices. Five of them agreeing is still one source, not five.' },
    { id:'ip-macd-on',    trigger:'macdOn',      message:'MACD is the distance between a 12-day and a 26-day average. When it crosses its signal line, the distance has begun to change.' },
    { id:'ip-boll-on',    trigger:'bollingerOn', message:'About nine closes in ten fall between the bands. Touching one is not a signal in itself.' },
    { id:'ip-rsi-on',     trigger:'rsiOn',       message:'Tap a day where RSI is above 70, and look at what the price did next. It often goes on rising.' },
    { id:'ip-ema-on',     trigger:'emaOn',       message:'The EMA gives recent days more weight, so it turns sooner than the plain average.' },
    { id:'ip-sma-on',     trigger:'smaOn',       message:'Tap a day in the chart to read the indicators on that day.' },
  ],
  'candlestick-spotter': [
    { id:'cs-twin',       trigger:'wrongTwin',   message:'Right shape, wrong trend. These two look the same, and only the days before tell them apart.' },
    { id:'cs-first',      trigger:'attempts>=2', message:'Three questions settle most of them: how many days are marked, how long are the wicks, and did the price rise or fall before?' },
    { id:'cs-streak',     trigger:'streak>=5',   message:'Five in a row. Knowing the name is the easy part. Whether the pattern says anything about tomorrow is another matter, and must be tested.' },
  ],
  'paper-trading': [
    { id:'pt-end',        trigger:'ended',       message:'One game says little: play ten, and count how often you beat doing nothing.' },
    { id:'pt-losing',     trigger:'losing',      message:'You are down more than 5%. Did you decide beforehand when to get out? It is harder to decide now.' },
    { id:'pt-first-sell', trigger:'hasSold',     message:'Sold. While you are out, the account stands still, also on the days when the price rises.' },
    { id:'pt-first-buy',  trigger:'hasBought',   message:'Before you go on: at what price would you admit that this was a mistake?' },
  ],
  'risk-calculator': [
    { id:'rc-over',       trigger:'shrinks',     message:'At this risk the curve is below zero. The account shrinks in the long run, although every trade is a good bet.' },
    { id:'rc-no-edge',    trigger:'noEdge',      message:'Kelly is 0: at this win rate the trade loses money on average, and no size can mend that.' },
    { id:'rc-borrowed',   trigger:'borrowed',    message:'With a very close stop the position gets larger than the account. If the price jumps past the stop overnight, the loss is far larger than planned.' },
    { id:'rc-even',       trigger:'evenHigh',    message:'The loss is larger than the gain here, so you must win more than half of the time just to break even.' },
    { id:'rc-first',      trigger:'calculated',  message:'Shares = account × risk ÷ distance from entry to stop. The target plays no part in it.' },
  ],
  'ma-crossover': [
    { id:'mac-trends',    trigger:'trends',      message:'Here trends last for weeks, so the rule has something to follow. Real markets lie somewhere between the two, and move about.' },
    { id:'mac-lucky',     trigger:'rate>=80',    message:'A very good score on this chart. Look at the 300 others before you believe in it.' },
    { id:'mac-fast',      trigger:'macFast',     message:'A shorter average reacts sooner and gives more signals. On a random walk they are not better ones.' },
    { id:'mac-slow',      trigger:'macSlow',     message:'A longer average gives fewer signals, and each comes later.' },
  ],
  'support-resistance': [
    { id:'sr-manual',     trigger:'manualAdded', message:'Your own lines are purple, and tested like the others. Tap one again to remove it. Drawing it with the test days in view is cheating, of course.' },
    { id:'sr-near',       trigger:'nearChanged', message:'A wider zone puts more turns into one line. You get to choose, and that is part of the problem: with enough choices something always fits.' },
    { id:'sr-break',      trigger:'broke>=2',    message:'It is said that broken support becomes resistance. It can be tested in the same way as here.' },
  ],
  'volume-profile': [
    { id:'vp-rows',       trigger:'rowsChanged', message:'The point of control can jump when the rows change size. A price that depends on how you cut the chart is not a very firm one.' },
    { id:'vp-high',       trigger:'pocHigh',     message:'Most of the trading took place in the upper third, because the price stayed there longest.' },
    { id:'vp-wide',       trigger:'areaWide',    message:'A wide value area: the price wandered, and spent about as long in many places.' },
  ],
};

/* ── Challenges ── */
const CHALLENGES = {
  'indicator-playground': [
    { id:'ip-c1', title:'Overbought, and rising', objective:'With RSI on, find a chart where the price was at least 3% higher ten days after RSI passed 70', checkFn:'roseOn' },
    { id:'ip-c2', title:'Calm and storm',         objective:'With Bollinger on, find a chart where the band is seven times wider in one place than in another', checkFn:'squeeze' },
  ],
  'candlestick-spotter': [
    { id:'cs-c1', title:'Quick eyes',         objective:'Name five patterns in a row within a minute', checkFn:'fiveInSeconds<=60' },
    { id:'cs-c2', title:'Ten in a row',       objective:'Name ten in a row without a mistake',         checkFn:'streak>=10' },
  ],
  'paper-trading': [
    { id:'pt-c1', title:'Beat doing nothing', objective:'End the chart with more than buying on the first day would have given', checkFn:'beatHolding' },
    { id:'pt-c2', title:'A small loss',       objective:'Sell with a loss of less than 3%. It is the hardest button to press', checkFn:'smallLoss' },
  ],
  'risk-calculator': [
    { id:'rc-c1', title:'Ten in a row',       objective:'Choose a risk that leaves at least 90% of the account after ten losses in a row', checkFn:'leftOfTen>=90' },
    { id:'rc-c2', title:'Wrong most of the time', objective:'Set up a trade that makes money although only 30% of them win', checkFn:'even<30&&kelly>0&&win<=30' },
  ],
  'ma-crossover': [
    { id:'mac-c1', title:'The lucky chart',   objective:'On a random walk, find a chart with at least five signals and 80% of them right. Then look at the 300 others', checkFn:'rate>=80&&judged>=5&&walk' },
    { id:'mac-c2', title:'A real edge',       objective:'Find the prices and the averages that make the rule right in 66% of cases on 300 charts', checkFn:'many>=66' },
  ],
  'support-resistance': [
    { id:'sr-c1', title:'Both sides',         objective:'Find a chart with at least two support and two resistance lines', checkFn:'support>=2&&resistance>=2' },
    { id:'sr-c2', title:'Your own line',      objective:'Draw lines that hold at least three times in the test days', checkFn:'mineHeld>=3' },
  ],
  'volume-profile': [
    { id:'vp-c1', title:'Traded at the top',  objective:'Find a chart with the point of control in the top third', checkFn:'pocHigh' },
    { id:'vp-c2', title:'One busy place',     objective:'Find a chart whose value area covers less than 40% of the range', checkFn:'narrow' },
  ],
};

/* ── Build page content ── */
const BUILDERS = {
  'indicator-playground': buildIndicatorPlayground,
  'candlestick-spotter':  buildCandlestickSpotter,
  'paper-trading':        buildPaperTrading,
  'risk-calculator':      buildRiskCalculator,
  'ma-crossover':         buildMaCrossover,
  'support-resistance':   buildSupportResistance,
  'volume-profile':       buildVolumeProfile,
};

function buildIndicatorPlayground() {
  return `
    <p class="lab-intro">
      Ninety days of made-up prices. Turn an indicator on to see what it takes from them, and tap a day to read the numbers for that day.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="ipCanvas" role="img" aria-label="Price chart with the chosen indicators" height="440" class="is-clickable"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn" aria-pressed="true" id="btnSMA" onclick="ENGINE.toggleInd('sma')">SMA 20</button>
        <button type="button" class="sb-btn" aria-pressed="false" id="btnEMA" onclick="ENGINE.toggleInd('ema')">EMA 12</button>
        <button type="button" class="sb-btn" aria-pressed="false" id="btnBollinger" onclick="ENGINE.toggleInd('bollinger')">Bollinger</button>
        <button type="button" class="sb-btn" aria-pressed="false" id="btnRSI" onclick="ENGINE.toggleInd('rsi')">RSI 14</button>
        <button type="button" class="sb-btn" aria-pressed="false" id="btnMACD" onclick="ENGINE.toggleInd('macd')">MACD</button>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.newChart()">New chart</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachIndicators()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('indicator-playground')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label" id="ipDay">Close</span><span class="metric-val" id="ipClose">—</span></div>
      <div class="metric"><span class="metric-label">Against SMA 20</span><span class="metric-val" id="ipSma">—</span></div>
      <div class="metric"><span class="metric-label">RSI 14</span><span class="metric-val" id="ipRsi">—</span></div>
      <div class="metric"><span class="metric-label">Width of the bands</span><span class="metric-val" id="ipBand">—</span></div>
      <div class="metric"><span class="metric-label">MACD above signal</span><span class="metric-val" id="ipMacd">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>What an indicator is</h3>
      <p>A sum worked out from past prices. It can show something the eye misses, but it holds no information that the prices did not hold already. <strong>SMA</strong> is the mean of the last n closes. <strong>EMA</strong> is a mean that gives recent days more weight. <strong>Bollinger Bands</strong> add two standard deviations on each side of the SMA. <strong>MACD</strong> is the 12-day EMA minus the 26-day EMA, shown with its own 9-day average, the signal line.</p>
      <div class="exp-formula">${T('SMA','Simple Moving Average: the plain mean of the last n closing prices.')} = (1/${T('n','How many days are averaged.')}) ${T('Σ','Add up the values that follow.')} ${T('Closeᵢ','The closing price of each of the last n days.')} &emsp;|&emsp; ${T('RSI','Relative Strength Index, from 0 to 100. It is 50 when recent rises and falls are equally large.')} = 100 × ${T('rise','The average rise over the last 14 days, counting falling days as 0.')} / (rise + ${T('fall','The average fall over the last 14 days, counting rising days as 0.')})</div>
      <h3>What to look for</h3>
      <ul>
        <li>Every average turns after the price has turned. The longer it is, the later.</li>
        <li>RSI above 70 is called overbought. Find a day where it happened, and see how often the price simply went on.</li>
        <li>The bands narrow in calm spells and widen in wild ones. Volatility comes in spells in real markets too.</li>
        <li>These prices are a random walk: the size of the moves has a memory, their direction has none. Patterns appear all the same, and that is worth remembering when you see one in a real chart.</li>
      </ul>
    </details>
  `;
}

function buildCandlestickSpotter() {
  return `
    <p class="lab-intro">
      Which pattern do the marked days form? Look at the days before it too: some shapes change name with the trend that led to them.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="csCanvas" role="img" aria-label="Candlestick chart with one pattern marked" height="320"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-buttons" id="csChoices"></div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.nextPattern()">Next pattern</button>
        <button type="button" class="sb-btn" onclick="ENGINE.resetCS()">Reset score</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachCandlestick()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('candlestick-spotter')">Challenges</button>
      </div>
      <p class="lab-note" id="csAnswer" role="status"></p>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Right</span><span class="metric-val" id="csScore">—</span></div>
      <div class="metric"><span class="metric-label">In a row</span><span class="metric-val" id="csStreak">0</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Reading a candle</h3>
      <p>One candle is one day: <strong>open, high, low and close</strong>. The box, or body, runs from open to close. It is open and green when the day rose, filled and red when it fell. The wicks reach to the highest and lowest price of the day.</p>
      <div class="exp-formula">${T('Body','The box. A long one means that the day went clearly one way.')} = |${T('Close','The last price of the day.')} − ${T('Open','The first price of the day.')}| &emsp;|&emsp; ${T('Upper wick','The line above the box: how far up the price went without staying there.')} = ${T('High','The highest price of the day.')} − max(Open, Close)</div>
      <h3>What the patterns are worth</h3>
      <p>The names are a good shorthand for what happened. As forecasts they are weak: when such patterns have been tested on large numbers of shares, most have shown little or no edge once costs are counted. The charts here are drawn to fit a pattern, so they cannot tell you what usually follows one.</p>
      <h3>What to look for</h3>
      <ul>
        <li>A hammer and a hanging man have the same shape. So do an inverted hammer and a shooting star. The trend before decides.</li>
        <li>In an engulfing pattern only the boxes count, not the wicks.</li>
        <li>A morning star needs a third day that wins back more than half of the first.</li>
      </ul>
    </details>
  `;
}

function buildPaperTrading() {
  return `
    <p class="lab-intro">
      Buy and sell with $10,000 of play money, one day at a time. Your opponent is the simplest plan there is: buy on the first day and do nothing.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="ptCanvas" role="img" aria-label="Price chart up to today, with your trades marked" height="340"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" id="ptStepBtn" onclick="ENGINE.ptStep()">Next day</button>
        <button type="button" class="sb-btn" id="ptBuyBtn" onclick="ENGINE.ptBuy()">Buy</button>
        <button type="button" class="sb-btn" id="ptSellBtn" onclick="ENGINE.ptSell()" disabled>Sell</button>
        <button type="button" class="sb-btn" id="ptPlay" onclick="ENGINE.ptAutoPlay()">Play</button>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn" onclick="ENGINE.resetPT()">New game</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachPaperTrading()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('paper-trading')">Challenges</button>
      </div>
      <p class="lab-note" id="ptNote" role="status"></p>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Your account</span><span class="metric-val" id="ptValue">—</span></div>
      <div class="metric"><span class="metric-label">Doing nothing</span><span class="metric-val" id="ptHeld">—</span></div>
      <div class="metric"><span class="metric-label">Shares</span><span class="metric-val" id="ptPosition">—</span></div>
      <div class="metric"><span class="metric-label">Open gain</span><span class="metric-val" id="ptOpen">—</span></div>
      <div class="metric"><span class="metric-label">Day</span><span class="metric-val" id="ptDay">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>What the account is worth</h3>
      <p>Buying turns cash into shares, and selling turns them into cash again. The account is both together, so buying does not change it: only the price does, from then on.</p>
      <div class="exp-formula">${T('Account','What you would have if you sold everything now.')} = ${T('Cash','Money that is not in shares. After buying it is what was left over when no whole share could be bought for it.')} + ${T('Shares','How many you hold.')} × ${T('Price','The latest close.')}</div>
      <h3>What to look for</h3>
      <ul>
        <li>The prices are a random walk, so nobody can be good at this chart. If you win, it was luck. What you can practise is keeping to a plan.</li>
        <li>Watch yourself when you are losing. Selling at a loss feels like making the loss real, but it was real already.</li>
        <li>While you are out of the market you miss the falls, and the rises as well.</li>
        <li>Trading is free here. In real life every purchase and sale costs a little, which makes doing nothing even harder to beat.</li>
      </ul>
    </details>
  `;
}

function buildMaCrossover() {
  return `
    <p class="lab-intro">
      A well-known rule: buy when a fast average crosses above a slow one, sell when it crosses below. The arrows show each signal, and the numbers show how often the price had moved its way ten days later, on this chart and on 300 others.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="macCanvas" role="img" aria-label="Price chart with a fast and a slow average, and an arrow where they cross" height="400"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label" for="macKind">Prices</label>
        <select id="macKind" class="sb-select">
          <option value="walk">Random walk</option>
          <option value="trends">Trends that last</option>
        </select>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label" for="macFast">Fast average (days)</label>
        <input id="macFast" type="range" min="3" max="20" step="1" value="10">
        <span class="ctrl-val">10</span>
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label" for="macSlow">Slow average (days)</label>
        <input id="macSlow" type="range" min="25" max="80" step="1" value="40">
        <span class="ctrl-val">40</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.generateMAC()">New chart</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachMaCrossover()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('ma-crossover')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Golden crosses</span><span class="metric-val" id="macGolden">—</span></div>
      <div class="metric"><span class="metric-label">Death crosses</span><span class="metric-val" id="macDeath">—</span></div>
      <div class="metric"><span class="metric-label">Right on this chart</span><span class="metric-val" id="macWins">—</span></div>
      <div class="metric"><span class="metric-label">Right on 300 charts</span><span class="metric-val" id="macMany">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>What the rule assumes</h3>
      <p>A <strong>golden cross</strong> says that prices have lately been higher than they were before. A <strong>death cross</strong> says the opposite. Both describe the past. They are only worth something if a movement tends to go on, which is called momentum.</p>
      <div class="exp-formula">${T('Golden cross','The fast average rises above the slow one.')}: ${T('SMAfast','The mean of the last few closes. It follows the price closely.')} goes from below to above ${T('SMAslow','The mean of many closes. It follows the price slowly.')}</div>
      <p>So the lab tests the rule on two kinds of prices. On a random walk the next move is a coin toss, and the rule is right about half of the time, whatever the settings. Where trends last for weeks, it is right clearly more often. Shares and currencies have shown some momentum over months, far weaker than here, and costs eat into it.</p>
      <h3>What to look for</h3>
      <ul>
        <li>On a random walk, press New chart until the rule looks brilliant. It does not take long. The number for 300 charts does not move.</li>
        <li>Try to find settings that beat 50% there. If you find 53%, press on: with enough attempts something always looks good.</li>
        <li>Even where it works, the signal comes late, after part of the move is over.</li>
      </ul>
    </details>
  `;
}

function buildSupportResistance() {
  return `
    <p class="lab-intro">
      The lines mark prices where the market turned at least twice in the first 80 days. Do they hold in the next 40? A filled circle means that the line held, an open one that the price went through. Click on the chart to draw lines of your own.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="srCanvas" role="img" aria-label="Price chart with support and resistance lines, tested on its last 40 days" height="400" class="is-clickable"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label" for="srNear">Join turns within (%)</label>
        <input id="srNear" type="range" min="0.5" max="5" step="0.5" value="1.5">
        <span class="ctrl-val">1.5</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.newSRChart()">New chart</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachSupportResistance()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('support-resistance')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Support + resistance</span><span class="metric-val" id="srLines">—</span></div>
      <div class="metric"><span class="metric-label">Held on this chart</span><span class="metric-val" id="srHeld">—</span></div>
      <div class="metric"><span class="metric-label">Held on 500 charts</span><span class="metric-val" id="srMany">—</span></div>
      <div class="metric"><span class="metric-label">Lines drawn anywhere</span><span class="metric-val" id="srAny">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Finding a line, and testing it</h3>
      <p><strong>Support</strong> is a price where a fall has stopped before, <strong>resistance</strong> one where a rise has. The usual way to find them is to look for turning points that lie close together. The trouble is that such lines then fit the chart they were drawn on by definition. So here they are drawn on one part of the chart and judged on another.</p>
      <div class="exp-formula">${T('Turn','A day whose high is the highest, or whose low is the lowest, of the seven days around it.')}: a high above the three days before and after, or a low below them &emsp;|&emsp; ${T('Held','Three days after the price touched the line, it closed on the side it came from.')}: back on the same side after three days</div>
      <p>The last number is the one to compare with: the same test for lines drawn anywhere between the highest and lowest price. Without it, a line that holds half of the time could pass for a discovery.</p>
      <h3>What to look for</h3>
      <ul>
        <li>The two last numbers stay close together: on prices without a memory, a level that has held before is no better than any other.</li>
        <li>Real markets may differ. Many people watch the same round numbers and old highs, and place orders there. How much that matters has to be measured, not assumed.</li>
        <li>Move the slider and see how the lines change. If a level is only there at one setting, it was the setting that made it.</li>
      </ul>
    </details>
  `;
}

function buildVolumeProfile() {
  return `
    <p class="lab-intro">
      How much was traded at each price? The bars on the right add up 80 days of volume. The red row had the most, and the dark rows around it hold 70% of everything.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="vpCanvas" role="img" aria-label="Price chart with the volume traded at each price" height="400"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label" for="vpRows">Rows</label>
        <input id="vpRows" type="range" min="10" max="60" step="1" value="30">
        <span class="ctrl-val">30</span>
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn primary" onclick="ENGINE.newVPChart()">New chart</button>
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachVolumeProfile()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('volume-profile')">Challenges</button>
      </div>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Point of control</span><span class="metric-val" id="vpPOC">—</span></div>
      <div class="metric"><span class="metric-label">Value area</span><span class="metric-val" id="vpArea">—</span></div>
      <div class="metric"><span class="metric-label">Back within 20 days</span><span class="metric-val" id="vpBack">—</span></div>
      <div class="metric"><span class="metric-label">As far on the other side</span><span class="metric-val" id="vpOther">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>Volume by price</h3>
      <p>Each day's volume is spread over the prices between its low and its high, and added to the rows. The row with the most is the <strong>point of control</strong> (POC). From there the <strong>value area</strong> grows one row at a time, always towards the busier side, until it holds 70% of the volume. Its ends are the value area high (VAH) and low (VAL).</p>
      <div class="exp-formula">${T('Value area','The prices around the busiest row that together hold 70% of the volume. The 70% is a convention, roughly one standard deviation on each side of a bell curve.')} = the rows around the ${T('POC','Point of control: the price with the most volume.')} holding 70% of the ${T('volume','All shares traded on the 80 days.')}</div>
      <h3>Is it a magnet?</h3>
      <p>Books often say that prices are drawn back to the point of control. It can be tested. On 1,500 charts the lab counts how often the price came back to it within the next 20 days, and how often it reached a price equally far away on the other side. If the point of control pulled, the first number would be clearly higher. On these prices it is not, because they have no memory.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Change the number of rows and watch the red line. When two rows are nearly as busy, it can jump far.</li>
        <li>The profile is mostly a picture of where the price has been. A long quiet spell makes a thick row.</li>
      </ul>
    </details>
  `;
}

function buildRiskCalculator() {
  return `
    <p class="lab-intro">
      How many shares can you buy when a wrong trade may only cost so much? Change any number. The curve shows what the same risk does to the account in the long run.
    </p>

    <div class="sandbox-canvas-wrap">
      <canvas id="rcCanvas" role="img" aria-label="The trade from stop to target, and the growth of the account for each share risked" height="420"></canvas>
    </div>

    <div class="sandbox-controls">
      <div class="ctrl-row">
        <label class="ctrl-label" for="rcAccount">Account ($)</label>
        <input id="rcAccount" type="number" inputmode="decimal" class="sb-input" value="10000" min="100" step="100">
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label" for="rcRiskPct">Risk per trade (%)</label>
        <input id="rcRiskPct" type="number" inputmode="decimal" class="sb-input" value="2" min="0.1" step="0.1">
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label" for="rcEntry">Entry price</label>
        <input id="rcEntry" type="number" inputmode="decimal" class="sb-input" value="100" min="0.01" step="0.01">
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label" for="rcStop">Stop</label>
        <input id="rcStop" type="number" inputmode="decimal" class="sb-input" value="95" min="0.01" step="0.01">
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label" for="rcTarget">Target</label>
        <input id="rcTarget" type="number" inputmode="decimal" class="sb-input" value="110" min="0.01" step="0.01">
      </div>
      <div class="ctrl-row">
        <label class="ctrl-label" for="rcWinRate">Trades that win (%)</label>
        <input id="rcWinRate" type="number" inputmode="decimal" class="sb-input" value="40" min="1" step="1">
      </div>
      <div class="ctrl-buttons">
        <button type="button" class="sb-btn quiet teach-btn" onclick="ENGINE.teachRiskCalculator()">Teach me</button>
        <button type="button" class="sb-btn quiet challenge-btn" aria-expanded="false" onclick="toggleChallenges('risk-calculator')">Challenges</button>
      </div>
      <p class="lab-note" id="rcNote" role="status"></p>
    </div>

    <div class="sandbox-metrics">
      <div class="metric"><span class="metric-label">Shares</span><span class="metric-val" id="rcSize">—</span></div>
      <div class="metric"><span class="metric-label">Lost at the stop</span><span class="metric-val" id="rcLoss">—</span></div>
      <div class="metric"><span class="metric-label">Risk to reward</span><span class="metric-val" id="rcRatio">—</span></div>
      <div class="metric"><span class="metric-label">Wins needed to break even</span><span class="metric-val" id="rcEven">—</span></div>
      <div class="metric"><span class="metric-label">Left after 10 losses</span><span class="metric-val" id="rcStreak">—</span></div>
      <div class="metric"><span class="metric-label">Kelly</span><span class="metric-val" id="rcKelly">—</span></div>
    </div>

    <details class="sandbox-explainer">
      <summary>How it works</summary>
      <h3>From risk to number of shares</h3>
      <p>Decide what a wrong trade may cost, and divide it by what each share loses at the stop. That is the whole sum. A stop above the entry price is a short trade, which earns when the price falls.</p>
      <div class="exp-formula">${T('Shares','Rounded down to a whole number, so the loss never exceeds what you chose.')} = (${T('Account','Everything you trade with.')} &times; ${T('Risk','The share of the account that one wrong trade may cost.')}) / |${T('Entry','The price you buy at.')} &minus; ${T('Stop','The price where you get out if you were wrong.')}|</div>
      <h3>Why not risk more on a good bet?</h3>
      <p>Because losses and gains do not cancel out. After losing half, you need to double what is left. The <strong>Kelly criterion</strong> is the share that makes the account grow fastest:</p>
      <div class="exp-formula">${T('f*','Kelly: the share of the account to risk on each trade.')} = ${T('p','The share of trades that win.')} − (1 − p) / ${T('b','What a win brings for each dollar risked.')}</div>
      <p>Risk more than Kelly and the growth falls again. Where the curve crosses zero it is gone, and beyond that the account shrinks although every trade is a good bet. When Kelly is a small share, the crossing is at about twice Kelly. Kelly assumes that you know your win rate. You only have a guess, and if the guess is too high, so is the bet. That is why many use half of Kelly or much less.</p>
      <h3>What to look for</h3>
      <ul>
        <li>Move the stop closer: more shares, the same loss. But a closer stop is also hit more often, which this sum does not know.</li>
        <li>At 1% risk, ten losses in a row take about 10% of the account. At 5% they take 40%.</li>
        <li>Set the winning trades to 33% and the target to 110: Kelly is 0. The bet is not worth taking at any size.</li>
        <li>If the price jumps past the stop, for instance overnight, you lose more than planned.</li>
      </ul>
    </details>
  `;
}
