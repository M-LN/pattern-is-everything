/* Queries the search must keep answering. Run from the repo root:
     node scripts/search-test.mjs            (also part of scripts/check.mjs)
     node scripts/search-test.mjs "p value"  shows what a query finds
   Each line: what someone types → a page that has to be among the first three.
   Add the query here whenever a search turns out to miss. */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function loadSearch() {
  (0, eval)(readFileSync('js/search.js', 'utf8'));
  const index = JSON.parse(readFileSync('search-index.json', 'utf8'));
  const words = JSON.parse(readFileSync('search-words.json', 'utf8'));
  if (index.length !== words.topics.length) throw new Error('search-words.json does not match search-index.json: run scripts/build.mjs');
  const pages = eval(readFileSync('js/ui-enhance.js', 'utf8').match(/var PAGES = (\[[\s\S]*?\n {2}\]);/)[1]);
  return globalThis.ppSearch(index.map((t, i) => ({ ...t, w: words.topics[i] })).concat(words.labs, pages).map(e => ({ ...e, q: words.asks[e.path] })), words.common);
}

const EXPECT = {
  // the plain name
  'gradient descent': '/ml-math/#gradient', 'rsi': '/markets/indicators/#rsi', 'lstm': '/ml-math/#lstm',
  'kelly': '/markets/risk/#kelly-criterion', 'fomo': '/markets/psychology/#fomo', 'head and shoulders': '/markets/charts/#head-and-shoulders',
  'loss aversion': '/markets/psychology/#loss-aversion', 'monte carlo': '/stats/#monte-carlo',
  // the everyday word
  'missing values': '/stats/#missing-data', 'bell curve': '/essays/#essay-bell', 'normal distribution': '/ml-math/#mle',
  'average': '/markets/indicators/#sma', 'stop loss': '/markets/risk/#stop-losses', 'which test': '/guides/which-test/',
  'k-means': '/sandbox/ml/#k-means', 'decision tree': '/sandbox/ml/#decision-tree', 'chi square': '/sandbox/stats/#chi-square-test',
  'house prices': '/cases/housing-regression/', 'is my model good': '/guides/which-metric/', 'hallucination': '/llm/#rag',
  'chatgpt': '/llm/', 'neural network': '/sandbox/ml/#neural-network', 'deploy model': '/guides/production-ready/', 'docker': '/mlops/#model-packaging', 'random forest': '/stats/#permutation-importance',
  'how do i know if my model is overfitting': '/stats/#learning-curves',
  // spelling
  'gradiant descent': '/ml-math/#gradient', 'corelation': '/stats/#correlation-causation', 'transfomer': '/ml-math/#transformer',
  'seasonalty': '/timeseries/#decomposition', 'bayesien': '/stats/#bayesian-ab', 'sharp ratio': '/stats/#sharpe-ratio',
  // punctuation and joining
  'p-value': '/stats/#hypothesis-testing', 'p value': '/stats/#hypothesis-testing', 'pvalue': '/stats/#hypothesis-testing',
  'a/b test': '/stats/#bayesian-ab', 'ab test': '/stats/#bayesian-ab', 'nbeats': '/timeseries/#nbeats', 't-test': '/guides/which-test/',
  // a question, from someone who does not know the name (scripts/asks.mjs)
  'is my result real': '/stats/#hypothesis-testing', 'how many people do i need': '/stats/#power-analysis',
  'does one thing cause another': '/stats/#correlation-causation', 'strange values in my data': '/stats/#outlier-detection',
  'too many variables': '/ml-math/#pca', 'recognise images': '/ml-math/#cnn', 'how does chatgpt choose the next word': '/llm/#decoding-strategies',
  'why does chatgpt make things up': '/llm/#rag', 'model got worse after launch': '/mlops/#model-monitoring', 'predict next month': '/guides/which-forecast/',
  'when should i sell': '/markets/risk/#stop-losses', 'follow the crowd': '/markets/psychology/#herd-behavior', 'beat the market': '/markets/risk/#alpha-generation',
  'overbought': '/markets/indicators/#rsi', 'price turns at the same level': '/markets/charts/#support-resistance', 'what is machine learning': '/ml/',
  'only looking at the winners': '/stats/#survivorship-bias', 'positive test but am i sick': '/ml-math/#bayes',
  // half a word, as someone types
  'overfit': '/stats/#learning-curves', 'embed': '/ml-math/#embeddings', 'confus': '/stats/#confusion-matrix',
};

export function testSearch() {
  const find = loadSearch(), missed = [];
  for (const [q, want] of Object.entries(EXPECT)) {
    const got = find(q).hits.slice(0, 3).map(e => e.path);
    if (!got.includes(want)) missed.push(`"${q}" does not find ${want} (got ${got.join(', ') || 'nothing'})`);
  }
  for (const q of ['xqzvw', 'zzzz']) if (find(q).hits.length) missed.push(`"${q}" should find nothing`);
  return { missed, total: Object.keys(EXPECT).length + 2 };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const q = process.argv.slice(2).join(' ');
  if (q) {
    const r = loadSearch()(q);
    if (r.fixed) console.log(`(searched for: ${r.fixed})`);
    for (const e of r.hits) console.log(`${e.t}  ·  ${e.cat}  ${e.path}`);
  } else {
    const { missed, total } = testSearch();
    missed.forEach(m => console.error('  ✗ ' + m));
    console.log(missed.length ? `${missed.length} of ${total} queries failed` : `all ${total} queries find their page`);
    process.exit(missed.length ? 1 : 0);
  }
}
