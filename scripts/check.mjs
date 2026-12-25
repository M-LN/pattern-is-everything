/* Site consistency check — the drift guard. Run from the repo root:
     node scripts/check.mjs
   Exits non-zero if anything is out of sync. Validates:
     1. Every collection deep link (href="...#id") across all HTML and the
        learning-path JS resolves against search-index.json
     2. Declared counts (every data-count on the home page and the hubs,
        meta descriptions) match the collections' and labs' TOPIC_DATA
     3. Every page's header is the one in scripts/header.mjs
     4. game/game-data.js is in sync with the collections (counts + ids)
     5. Pre-rendered topic pages are present and built from the current
        topics.js
     6. Every topic has a visualization — a DRAWS entry keyed by its id,
        and a canvas on its pre-rendered page
     7. Every relative or root-absolute <a href> points at a file that exists
     8. connections.json matches the pre-rendered pages it is built from
    8b. No heading on a topic page stands over nothing
     9. Pre-rendered pages carry the current list of topics that link here and share card
    10. Pattern trails name real topics, and /trails/, the homepage block and
        the sitemap entries match trails/trails.json
   10b. The guide pages are current (scripts/build-guides.mjs --check)
   10c. Every Run button's code matches its entry in run/*.json, and those
        files match scripts/snippets/ (scripts/build-run.py --check); the case
        studies re-run and match their pages (scripts/build-cases.py --check)
   10d. Check-yourself questions are well-formed and on their topic pages
   10e. Every topic has its own evidence label (shown on its page), at least
        two sources, a valid review date and a "Report a mistake" link to its
        own page; topics due for review are warned
   10f. The search finds the expected page for every query in
        scripts/search-test.mjs
   10g. Every button in the labs calls a function that exists, every element
        their engines look up is on the page, and sw.js keeps their scripts
        for offline use
    11. Content standard — warnings only: short topics, formula pattern lines,
        topics with no links out or in (scripts/content-report.mjs)
   Run scripts/build.mjs and scripts/build-game-data.mjs to fix drift in
   derived files; count mismatches in page copy are fixed by hand. */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, normalize } from 'node:path';
import { buildConnections } from './connections.mjs';
import { execFileSync } from 'node:child_process';
import { contentInventory, MIN_WORDS } from './content-report.mjs';
import { reviewQueue } from './reviews.mjs';
import { syncHeaders } from './header.mjs';
import { testSearch } from './search-test.mjs';

const COLLECTIONS = [
  { col: 'stats',      dir: 'stats',               path: '/stats/',               universe: 'stats' },
  { col: 'ml-math',    dir: 'ml-math',             path: '/ml-math/',             universe: 'ml' },
  { col: 'llm',        dir: 'llm',                 path: '/llm/',                 universe: 'ml' },
  { col: 'mlops',      dir: 'mlops',               path: '/mlops/',               universe: 'ml' },
  { col: 'timeseries', dir: 'timeseries',          path: '/timeseries/',          universe: 'ml' },
  { col: 'charts',     dir: 'markets/charts',      path: '/markets/charts/',      universe: 'markets' },
  { col: 'indicators', dir: 'markets/indicators',  path: '/markets/indicators/',  universe: 'markets' },
  { col: 'psychology', dir: 'markets/psychology',  path: '/markets/psychology/',  universe: 'markets' },
  { col: 'risk',       dir: 'markets/risk',        path: '/markets/risk/',        universe: 'markets' },
];
const LABS = ['ml', 'markets', 'stats', 'chaos', 'dl'];

let failures = 0;
const fail = msg => { failures++; console.error('  ✗ ' + msg); };
const ok = msg => console.log('  ✓ ' + msg);

function extractTopicData(file) {
  const m = readFileSync(file, 'utf8').match(/const TOPIC_DATA = \[([\s\S]*?)\n\];/);
  if (!m) throw new Error(`TOPIC_DATA not found in ${file}`);
  return eval('[' + m[1] + ']');
}

function htmlFiles(root = '.') {
  const out = [];
  for (const entry of readdirSync(root)) {
    // .claude holds agent worktrees (full copies of the site) and .venv holds
    // third-party templates; neither is part of the published site.
    if (['lite', 'node_modules', '.git', '.claude', '.venv'].includes(entry)) continue;
    const p = join(root, entry);
    if (statSync(p).isDirectory()) out.push(...htmlFiles(p));
    else if (entry.endsWith('.html') && !entry.startsWith('google')) out.push(p);
  }
  return out;
}

/* ── Load ground truth ── */
const topicsByCol = new Map(COLLECTIONS.map(c => [c.col, extractTopicData(`${c.dir}/topics.js`)]));
const index = JSON.parse(readFileSync('search-index.json', 'utf8'));
const validAnchors = new Set(index.map(e => e.path));
// A section of a collection (/stats/#sec-decisions) opens its overview there.
for (const { dir, path } of COLLECTIONS)
  for (const m of readFileSync(`${dir}/topics.js`, 'utf8').matchAll(/\bid:\s*['"](sec-[\w-]+)['"]/g))
    validAnchors.add(`${path}#${m[1]}`);
const total = [...topicsByCol.values()].reduce((a, t) => a + t.length, 0);
const uniTotal = u => COLLECTIONS.filter(c => c.universe === u)
  .reduce((a, c) => a + topicsByCol.get(c.col).length, 0);

/* ── 1. Deep links ── */
console.log('1. Collection deep links');
{
  const colPaths = new Set(COLLECTIONS.map(c => c.path).concat('/essays/'));
  let checked = 0, broken = 0;
  const sources = htmlFiles().map(f => [f, readFileSync(f, 'utf8')]);
  sources.push(['js/learning-path.js', readFileSync('js/learning-path.js', 'utf8')]);
  for (const [file, src] of sources) {
    const base = ('/' + dirname(file)).replace(/\\/g, '/').replace(/\/\.$/, '') + '/';
    for (const m of src.matchAll(/['"](\/?[^'"#\s]*?)(?:\?[^'"#\s]*)?#([A-Za-z0-9_-]+)['"]/g)) {
      let [, target, frag] = m;
      if (target.startsWith('http') || target === '') continue;
      let p = target.startsWith('/') ? target : normalize(join(base, target)).replace(/\\/g, '/');
      p = p.replace(/index\.html$/, '');
      if (!p.endsWith('/')) p += '/';
      if (!colPaths.has(p)) continue;
      checked++;
      if (!validAnchors.has(p + '#' + frag)) { broken++; fail(`${file}: dead link ${p}#${frag}`); }
    }
  }
  if (!broken) ok(`${checked} collection anchors all resolve`);
}

/* ── 2. Topic counts ── */
console.log('2. Topic counts');
{
  for (const c of COLLECTIONS) {
    const n = topicsByCol.get(c.col).length;
    const page = readFileSync(`${c.dir}/index.html`, 'utf8');
    const badge = page.match(/>(\d+) Topics</);
    if (badge && +badge[1] !== n) fail(`${c.dir}/index.html badge says ${badge[1]} topics, actual ${n}`);
    const meta = page.match(/content="(\d+) interactive topics/);
    if (meta && +meta[1] !== n) fail(`${c.dir}/index.html meta says ${meta[1]} topics, actual ${n}`);
  }
  const home = readFileSync('index.html', 'utf8');
  const homeTotal = home.match(/id="totalTopics">(\d+)</);
  if (!homeTotal || +homeTotal[1] !== total) fail(`homepage total says ${homeTotal?.[1]}, actual ${total}`);
  /* Every count the pages print carries its own name, data-count="llm" or
     data-count="lab-chaos", and must be the actual number. */
  const counts = { essays: index.filter(e => e.path.startsWith('/essays/')).length };
  for (const c of COLLECTIONS) {
    counts[c.col] = topicsByCol.get(c.col).length;
    if (c.universe !== c.col) counts[c.universe] = uniTotal(c.universe);
  }
  for (const l of LABS) counts[`lab-${l}`] = extractTopicData(`sandbox/${l}/activities.js`).length;
  let shown = 0;
  for (const f of ['index.html', 'ml/index.html', 'markets/index.html', 'stats/index.html', 'sandbox/index.html']) {
    const found = [...readFileSync(f, 'utf8').matchAll(/data-count="([\w-]+)">(\d+)/g)];
    if (!found.length) fail(`${f}: no data-count on the page`);
    for (const [, key, n] of found) {
      shown++;
      if (+n !== counts[key]) fail(`${f}: ${key} says ${n}, actual ${counts[key]}`);
    }
  }
  ok(`${shown} counts on the home page and hubs match`);
  if (!failures) ok(`collections ${[...topicsByCol.values()].map(t => t.length).join('/')} · total ${total} · ml ${uniTotal('ml')} · markets ${uniTotal('markets')}`);
}

/* ── 2b. One name for each group ── */
console.log('2b. Links to a group of topics');
{
  /* A group is called the same wherever it is linked from, and a hub's card
     lists every group of its collection. */
  const text = h => h.replace(/&amp;/g, '&');
  const links = [];
  for (const f of ['index.html', 'ml/index.html', 'markets/index.html'])
    for (const [, col, sec, name] of readFileSync(f, 'utf8').matchAll(/<a href="\/([\w/-]+)\/#(sec-[\w-]+)">([^<]*)<\/a>/g))
      links.push({ f, col, sec, name: text(name) });
  let bad = 0;
  for (const c of COLLECTIONS) {
    const groups = new Map([...readFileSync(`${c.dir}/index.html`, 'utf8')
      .matchAll(/data-sec="([\w-]+)">\s*<h2 class="ti-group-title">([^<]*)</g)].map(m => [m[1], text(m[2])]));
    const here = links.filter(l => l.col === c.dir);
    for (const l of here) if (groups.get(l.sec) !== l.name) { bad++; fail(`${l.f}: "${l.name}" goes to a group called "${groups.get(l.sec)}"`); }
    const hub = here.filter(l => l.f !== 'index.html');
    if (hub.length && hub.length !== groups.size) { bad++; fail(`${hub[0].f}: ${hub.length} of ${c.dir}'s ${groups.size} groups`); }
  }
  if (!bad) ok(`${links.length} links carry their group's name`);
}

/* ── 3. Site header ── */
console.log('3. Site header');
{
  const { pages, stale } = syncHeaders({ check: true });
  if (stale.length) fail(`${stale.length} page(s) with another header than scripts/header.mjs writes: ${stale.slice(0, 5).join(', ')}`);
  else ok(`${pages} pages carry the shared header`);
}

/* ── 4. game-data sync ── */
console.log('4. game/game-data.js sync');
{
  const m = readFileSync('game/game-data.js', 'utf8').match(/const GAME_TOPICS = \[([\s\S]*?)\n\];/);
  const game = eval('[' + m[1] + ']');
  let bad = 0;
  if (game.length !== total) { bad++; fail(`GAME_TOPICS has ${game.length} entries, collections have ${total}`); }
  for (const c of COLLECTIONS) {
    const want = new Set(topicsByCol.get(c.col).map(t => t.id));
    const have = new Set(game.filter(t => t.col === c.col).map(t => t.id));
    const missing = [...want].filter(id => !have.has(id));
    const extra = [...have].filter(id => !want.has(id));
    if (missing.length || extra.length) {
      bad++;
      fail(`${c.col}: ${missing.length ? 'missing ' + missing.slice(0, 3).join(',') : ''}${extra.length ? ' stale ' + extra.slice(0, 3).join(',') : ''} (run scripts/build-game-data.mjs)`);
    }
  }
  if (!bad) ok(`${game.length} game topics match the collections exactly`);
}

console.log('5. Pre-rendered topic pages');
{
  // Collections opt in simply by having generated pages on disk. Each page
  // carries a fingerprint of the topics.js it was built from, so a topics.js
  // edit that was never re-rendered shows up here without needing a browser.
  let checked = 0, bad = 0;
  // Essays sits outside COLLECTIONS (it is not part of the 257-topic count)
  // but its pages are pre-rendered too, so guard them here as well.
  const PRERENDERED = [...COLLECTIONS, { col: 'essays', dir: 'essays' }];
  for (const c of PRERENDERED) {
    const topics = topicsByCol.get(c.col) || extractTopicData(`${c.dir}/topics.js`);
    const generated = topics.filter(t => existsSync(`${c.dir}/${t.id}/index.html`));
    if (!generated.length) continue;
    checked++;
    // Hashed in LF so the fingerprint doesn't depend on the checkout's line
    // endings (must match scripts/prerender.mjs).
    const want = 'topics.js@' + createHash('sha256')
      .update(readFileSync(`${c.dir}/topics.js`, 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 12);
    const missing = topics.filter(t => !existsSync(`${c.dir}/${t.id}/index.html`));
    const stale = generated.filter(t =>
      !readFileSync(`${c.dir}/${t.id}/index.html`, 'utf8').includes(`content="${want}"`));
    if (missing.length || stale.length) {
      bad++;
      fail(`${c.col}: ${missing.length} page(s) missing, ${stale.length} stale (run scripts/prerender.mjs ${c.dir})`);
    } else {
      ok(`${c.col}: ${generated.length} pre-rendered pages match topics.js`);
    }
  }
  if (!checked) ok('no collections pre-rendered yet');
}

console.log('6. Visualization coverage');
{
  /* A topic whose DRAWS key stops matching its id — a renamed topic, a
     renamed key, a draw dropped in a refactor — goes silently blank in the
     reader: show() looks up DRAWS[id], finds nothing, and draws nothing.
     Nothing else here would catch that, so check that every topic owns both
     a draw and a canvas.

     Static on purpose. Whether a draw actually puts pixels on a canvas needs
     a browser, and this script deliberately stays dependency-free (see the
     note in section 5); that sweep belongs with scripts/prerender.mjs.

     DRAWS is written five ways across the collections, so look for the id in
     any of them rather than parsing out a key list:
       DRAWS['id'] = ...        stats, ml-math, mlops, psychology, risk
       'id': function(){        llm, timeseries
       'id'(canvas) {           charts
       'id'() {                 essays
       id(canvas) {             indicators  */
  const NO_VISUALIZATION = {
    // Table- and formula-driven: no canvas in the topic body, and its draw is
    // an explicit no-op. Blank here is correct, not a regression.
    'ml-math': ['normalization'],
  };
  // Topic ids are [a-z0-9-], so they need no regex escaping.
  const BARE = id => new RegExp('^\\s*' + id + '\\s*\\(canvas\\)', 'm');
  const hasDraw = (src, id) =>
    src.includes("DRAWS['" + id + "']") || src.includes('DRAWS["' + id + '"]') ||
    src.includes("'" + id + "':") || src.includes('"' + id + '":') ||
    src.includes("'" + id + "'(") || src.includes('"' + id + '"(') ||
    BARE(id).test(src);

  let bad = 0;
  const WITH_VIZ = [...COLLECTIONS, { col: 'essays', dir: 'essays' }];
  for (const c of WITH_VIZ) {
    if (!existsSync(`${c.dir}/visualizations.js`)) continue;
    const src = readFileSync(`${c.dir}/visualizations.js`, 'utf8');
    const exempt = new Set(NO_VISUALIZATION[c.col] || []);
    const topics = topicsByCol.get(c.col) || extractTopicData(`${c.dir}/topics.js`);
    const noDraw = [], noCanvas = [], staleExempt = [];
    for (const t of topics) {
      const page = `${c.dir}/${t.id}/index.html`;
      const canvas = existsSync(page) && /<canvas[\s>]/.test(readFileSync(page, 'utf8'));
      if (exempt.has(t.id)) {
        // An exemption that has grown a visualization is stale — drop it, so
        // the list cannot quietly start hiding a real regression.
        if (canvas) staleExempt.push(t.id);
        continue;
      }
      if (!hasDraw(src, t.id)) noDraw.push(t.id);
      else if (existsSync(page) && !canvas) noCanvas.push(t.id);
    }
    if (noDraw.length || noCanvas.length || staleExempt.length) {
      bad++;
      const parts = [];
      if (noDraw.length) parts.push(`no DRAWS entry: ${noDraw.slice(0, 3).join(', ')}`);
      if (noCanvas.length) parts.push(`no canvas on the pre-rendered page: ${noCanvas.slice(0, 3).join(', ')}`);
      if (staleExempt.length) parts.push(`exempt but has a canvas, drop from NO_VISUALIZATION: ${staleExempt.join(', ')}`);
      fail(`${c.col}: ${parts.join('; ')}`);
    } else {
      const n = topics.length - exempt.size;
      ok(`${c.col}: ${n} topics have a visualization` +
         (exempt.size ? ` (${[...exempt].join(', ')} exempt)` : ''));
    }
  }
  if (!bad) ok('every topic owns a draw keyed by its id');
}

/* ── 7. Internal links ──
   Check 1 only looks at links that land on a collection, so a link that
   resolved somewhere else entirely was skipped rather than flagged. That hid
   ~385 dead pattern-bridge links on the pre-rendered pages, which sit one
   directory deeper than the markup was written for. This checks that every
   relative or root-absolute href points at a file or directory index that
   exists. */
console.log('7. Internal links');
{
  let checked = 0, broken = 0;
  for (const file of htmlFiles()) {
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/<a\b[^>]*?\shref="([^"#?]+)[^"]*"/g)) {
      const href = m[1];
      if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.includes('${')) continue;
      const target = href.startsWith('/') ? join('.', href) : join(dirname(file), href);
      checked++;
      const exists = existsSync(target) &&
        (statSync(target).isFile() || existsSync(join(target, 'index.html')));
      if (!exists) { broken++; if (broken <= 20) fail(`${file}: dead link ${href}`); }
    }
  }
  if (broken > 20) fail(`…and ${broken - 20} more dead links`);
  if (!broken) ok(`${checked} internal links all resolve`);
}
/* ── 8. connections.json ── */
console.log('8. connections.json');
{
  const built = JSON.stringify(buildConnections());
  const onDisk = existsSync('connections.json') ? readFileSync('connections.json', 'utf8') : '';
  if (built !== onDisk) fail('connections.json is out of date — run: node scripts/build.mjs');
  else {
    const c = JSON.parse(built);
    ok(`${Object.keys(c.topics).length} topics, ${Object.keys(c.linkedFrom).length} with incoming links`);
  }
}

/* ── 8b. Headings with nothing under them ──
   js/topic-depth.js moves parts of a topic about; a heading must go with what
   it heads. */
console.log('8b. Headings on topic pages');
{
  let empty = 0;
  for (const key of Object.keys(JSON.parse(readFileSync('connections.json', 'utf8')).topics)) {
    const file = join('.', ...key.split('#'), 'index.html');
    if (!existsSync(file)) continue;
    const m = readFileSync(file, 'utf8').match(/<h([34])[^>]*>([^<]*)<\/h\1>\s*(?=<h[1-4]|<section|<\/div>\s*<div class="topic-nav")/);
    if (m && ++empty <= 5) fail(`${file}: nothing under the heading “${m[2]}”`);
  }
  if (!empty) ok('every heading has something under it');
}

/* ── 9. What the pre-rendered pages carry from the builds ──
   Each page's written-in list of topics that link to it must match connections.json,
   and its og:image must name the current version of its share card. Both
   drift when the graph or the images are rebuilt without re-rendering. */
console.log('9. Pre-rendered lists of related topics and share cards');
{
  const c = JSON.parse(readFileSync('connections.json', 'utf8'));
  let pages = 0, badLinks = 0, badCards = 0;
  for (const key of Object.keys(c.topics)) {
    const [colPath, id] = key.split('#');
    const file = join('.', colPath, id, 'index.html');
    if (!existsSync(file)) continue;
    pages++;
    const html = readFileSync(file, 'utf8');
    const sec = html.match(/<ul aria-label="Topics that link here">[\s\S]*?<\/ul>/);
    const listed = sec ? [...sec[0].matchAll(/href="((?:\.\.\/)+)([^"]+)\/"/g)]
      .map(m => '/' + m[2].replace(/\/([^/]+)$/, '/#$1')).sort() : [];
    const expected = (c.linkedFrom[key] || []).slice().sort();
    if (listed.join() !== expected.join()) {
      badLinks++;
      if (badLinks <= 5) fail(`${file}: "Related topics" lists ${listed.length}, connections.json has ${expected.length}`);
    }
    const card = join('assets', 'og', 'topics', colPath.slice(1), `${id}.jpg`);
    if (existsSync(card)) {
      const v = createHash('sha256').update(readFileSync(card)).digest('hex').slice(0, 8);
      if (!html.includes(`og:image" content="https://patterniseverything.com/assets/og/topics/${colPath.slice(1)}${id}.jpg?v=${v}"`)) {
        badCards++;
        if (badCards <= 5) fail(`${file}: og:image is not the current share card`);
      }
    }
  }
  if (badLinks + badCards > 5) fail(`…${badLinks} list and ${badCards} card mismatches in all — run: node scripts/prerender.mjs <collections>`);
  if (!badLinks && !badCards) ok(`${pages} pages match connections.json and their share cards`);
}

/* ── 10. Pattern trails ──
   build-trails.mjs --check validates every stop against connections.json
   and compares what it would generate with what is on disk. */
console.log('10. Pattern trails');
try {
  const out = execFileSync(process.execPath, ['scripts/build-trails.mjs', '--check'], { encoding: 'utf8', stdio: 'pipe' });
  ok(out.trim().split(/\r?\n/).pop().replace(/^trails: /, ''));
} catch (e) {
  fail(((e.stdout || '') + (e.stderr || '')).trim().split(/\r?\n/).slice(-6).join(' | ') || 'build-trails --check failed');
}
/* ── 10b. Guides ──
   scripts/build-guides.mjs --check rebuilds the guide pages in memory —
   resolving every topic they link to — and compares them with disk. */
console.log('10b. Guides');
try {
  const out = execFileSync(process.execPath, ['scripts/build-guides.mjs', '--check'], { encoding: 'utf8', stdio: 'pipe' });
  ok(out.trim().split(/\r?\n/).pop().replace(/^guides: /, ''));
} catch (e) {
  fail(((e.stdout || '') + (e.stderr || '')).trim().split(/\r?\n/).slice(-6).join(' | ') || 'build-guides --check failed');
}
/* ── 10c. Runnable code ──
   Every Run button (data-run on a pre-rendered page's code) has an entry in
   run/<collection>.json whose code is the code on the page, and every entry
   has a page. With Python available, build-run.py --check also confirms the
   files match scripts/snippets/. */
console.log('10c. Runnable code');
{
  const unesc = s => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;|&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\r/g, '').trim();
  const runs = {}, seen = new Set();
  let n = 0, bad = [];
  for (const dir of [...COLLECTIONS.map(c => c.dir), 'cases']) {     // topic pages, and the case studies
    for (const id of readdirSync(dir)) {
      const f = join(dir, id, 'index.html');
      if (!existsSync(f)) continue;
      for (const m of readFileSync(f, 'utf8').matchAll(/<div class="code-block"(?: tabindex="0")? data-run="([^"]+)\/([^"\/]+)"><pre>([\s\S]*?)<\/pre>/g)) {
        const [, file, topic, code] = m;
        runs[file] ||= existsSync(`run/${file}.json`) ? JSON.parse(readFileSync(`run/${file}.json`, 'utf8')) : {};
        seen.add(`${file}/${topic}`);
        n++;
        const r = runs[file][topic];
        if (!r) bad.push(`${file}/${topic}: no entry in run/${file}.json`);
        else if (r.code.replace(/\r/g, '').trim() !== unesc(code)) bad.push(`${file}/${topic}: code differs from the page`);
      }
    }
  }
  for (const f of readdirSync('run')) {
    const data = runs[f.replace(/\.json$/, '')] || JSON.parse(readFileSync(join('run', f), 'utf8'));
    for (const id of Object.keys(data)) if (!seen.has(`${f.replace(/\.json$/, '')}/${id}`)) bad.push(`run/${f}: ${id} has no page with a Run button`);
  }
  if (bad.length) fail(`${bad.length} problem(s): ${bad.slice(0, 5).join('; ')}`);
  else ok(`${n} Run buttons, each with matching code in run/`);
  try {
    const out = execFileSync('python', ['scripts/build-run.py', '--check'], { encoding: 'utf8', stdio: 'pipe' });
    ok(out.trim().replace(/^run: /, ''));
  } catch (e) {
    if (e.code === 'ENOENT') console.log('  ⚠ python not found — run/*.json not compared with scripts/snippets/');
    else fail(((e.stdout || '') + (e.stderr || '')).trim().split(/\r?\n/).slice(-3).join(' | '));
  }
  // The case studies: re-run every step and compare pages, outputs, notebooks and the hub.
  try {
    const out = execFileSync('python', ['scripts/build-cases.py', '--check'], { encoding: 'utf8', stdio: 'pipe' });
    for (const line of out.trim().split(/\r?\n/)) if (/^cases: /.test(line)) (/skipped/.test(line) ? console.log('  ⚠ ' + line) : ok(line.replace(/^cases: /, '')));
  } catch (e) {
    if (e.code === 'ENOENT') console.log('  ⚠ python not found — case studies not re-run');
    else fail(((e.stdout || '') + (e.stderr || '')).trim().split(/\r?\n/).slice(-3).join(' | '));
  }
}
/* ── 10d. Check yourself ──
   Each collection's SELF_CHECK questions belong to real topics, have two to
   four options and an answer among them, explain the answer, and appear
   on the topic's pre-rendered page. */
console.log('10d. Check yourself');
{
  const conn = JSON.parse(readFileSync('connections.json', 'utf8')).topics;
  let topics = 0, questions = 0;
  const bad = [];
  for (const { dir } of COLLECTIONS) {
    const src = readFileSync(join(dir, 'topics.js'), 'utf8').replace(/\r\n/g, '\n');
    const a = src.indexOf('const SELF_CHECK = ');
    if (a < 0) continue;
    const b = src.indexOf('};\nfunction selfCheck(id)', a);
    let data;
    try { data = JSON.parse(src.slice(a + 'const SELF_CHECK = '.length, b + 1)); }
    catch (e) { bad.push(`${dir}: SELF_CHECK is not valid JSON`); continue; }
    for (const [id, items] of Object.entries(data)) {
      topics++;
      if (!conn[`/${dir}/#${id}`]) bad.push(`${dir}/${id}: not a topic`);
      items.forEach((it, n) => {
        questions++;
        if (!it.q || !it.why) bad.push(`${dir}/${id} q${n + 1}: question or explanation missing`);
        if (!Array.isArray(it.options) || it.options.length < 2 || it.options.length > 4) bad.push(`${dir}/${id} q${n + 1}: needs 2–4 options`);
        else if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer >= it.options.length) bad.push(`${dir}/${id} q${n + 1}: answer out of range`);
      });
      const page = join(dir, id, 'index.html');
      if (existsSync(page) && !readFileSync(page, 'utf8').includes(`class="selfcheck" data-topic="${dir}/${id}"`)) bad.push(`${dir}/${id}: questions missing from the pre-rendered page`);
    }
  }
  if (bad.length) fail(`${bad.length} problem(s): ${bad.slice(0, 5).join('; ')}`);
  else ok(`${questions} questions on ${topics} topics, each answerable and on its page`);
}
/* ── 10e. Evidence labels, sources and review dates ──
   /about/ says every topic carries an evidence label, has sources and shows
   when it was last reviewed. The label is the topic's own (evidence: in
   TOPIC_DATA; js/evidence-taxonomy.js renders it), not its collection's, and
   the pre-rendered page must show it. Each topic cites at least two sources.
   The reviewed date must be real and on the page as dateModified; topics due
   for review are listed as warnings (node scripts/reviews.mjs). */
console.log('10e. Evidence labels, sources and review dates');
{
  const LABELS = ['mathematical', 'statistical', 'practice', 'heuristic', 'debated'];
  const taxonomy = readFileSync('js/evidence-taxonomy.js', 'utf8');
  const bad = [];
  for (const l of LABELS) if (!taxonomy.includes(`    ${l}: {`)) bad.push(`js/evidence-taxonomy.js: no '${l}' label`);
  const tally = {};
  let sourced = 0;
  for (const c of COLLECTIONS) {
    for (const t of topicsByCol.get(c.col)) {
      const key = `${c.dir}/${t.id}`;
      if (!LABELS.includes(t.evidence)) { bad.push(`${key}: evidence '${t.evidence ?? 'none'}' is not one of ${LABELS.join(', ')}`); continue; }
      tally[t.evidence] = (tally[t.evidence] || 0) + 1;
      const page = `${c.dir}/${t.id}/index.html`;
      if (!existsSync(page)) continue;          // section 5 reports missing pages
      const html = readFileSync(page, 'utf8');
      const shown = (html.match(/class="evidence-badge[^"]*"[^>]*data-evidence="([a-z]+)"/) || [])[1];
      if (shown !== t.evidence) bad.push(`${key}: page shows '${shown ?? 'no label'}', TOPIC_DATA says '${t.evidence}'`);
      const src = html.match(/class="depth-block depth-sources">([\s\S]*?)<\/ul>/);
      const n = src ? (src[1].match(/<li>/g) || []).length : 0;
      if (n < 2) bad.push(`${key}: ${n} source(s), needs at least 2`);
      else sourced++;
    }
  }
  const rows = reviewQueue();
  for (const r of rows) {
    if (r.problem) { bad.push(`${r.key}: ${r.problem}`); continue; }
    const page = `${r.key}/index.html`;
    if (!existsSync(page)) continue;
    const html = readFileSync(page, 'utf8');
    if (!html.includes(`"dateModified": "${r.reviewed}"`))
      bad.push(`${r.key}: page dateModified is not its reviewed date ${r.reviewed} (run scripts/prerender.mjs)`);
    // "Report a mistake" must open the issue form for this page, not another.
    if (!html.includes('issues/new?template=correction.yml&amp;') ||
        !html.includes(`&amp;page=${encodeURIComponent(`https://patterniseverything.com/${r.key}/`)}"`))
      bad.push(`${r.key}: no "Report a mistake" link for this page`);
  }
  if (bad.length) fail(`${bad.length} problem(s): ${bad.slice(0, 5).join('; ')}${bad.length > 5 ? '; …' : ''}`);
  else {
    ok(`every topic has its own label: ${LABELS.map(l => `${tally[l] || 0} ${l}`).join(', ')}`);
    ok(`${sourced} topics with at least two sources`);
    ok(`${rows.length} topics with a review date and a "Report a mistake" link on their page`);
  }
  const due = rows.filter(r => r.overdue);
  if (due.length) console.log(`  ⚠ ${due.length} topic(s) due for review: ${due.slice(0, 5).map(r => r.key).join(', ')}${due.length > 5 ? ', …' : ''} (node scripts/reviews.mjs)`);
}
/* ── 10f. Search ── */
console.log('10f. Search');
{
  const { askLines } = await import('./asks.mjs');
  const { labs, ideas } = JSON.parse(readFileSync('search-words.json', 'utf8'));
  const said = JSON.parse(readFileSync('connections.json', 'utf8')).topics;
  const old = index.filter((e, i) => !ideas[i] || ideas[i] !== said[e.path]?.p).map(e => e.path);
  if (old.length) fail(`search-words.json: ${old.length} line(s) differ from the topic's page: ${old.slice(0, 5).join(', ')} (run scripts/build.mjs)`);
  const silent = index.concat(labs).map(e => e.path).filter(p => !askLines[p]);
  if (silent.length) fail(`scripts/asks.mjs: no questions for ${silent.slice(0, 5).join(', ')}`);
  const known = new Set(index.concat(labs).map(e => e.path));
  const lost = Object.keys(askLines).filter(p => p.includes('#') ? !known.has(p) : !existsSync(`.${p}index.html`));
  if (lost.length) fail(`scripts/asks.mjs: questions for pages that do not exist: ${lost.slice(0, 5).join(', ')}`);
  const { total, missed } = testSearch();
  if (missed.length) fail(`${missed.length} of ${total} queries miss their page: ${missed.slice(0, 5).join('; ')}`);
  else ok(`${total} queries find their page`);
}
/* ── 10g. Labs ──
   The markup is text inside activities.js, so a button whose function was
   renamed only shows when somebody presses it. Ids are written out, or given
   to a helper in MARKUP (js/lab-kit.js) that writes them. */
console.log('10g. Lab controls');
{
  let calls = 0;
  for (const lab of LABS) {
    const markup = readFileSync(`sandbox/${lab}/activities.js`, 'utf8');
    const code = markup + readFileSync(`sandbox/${lab}/engines.js`, 'utf8');
    const all = (text, re) => new Set([...text.matchAll(re)].map(m => m[1]));
    const defined = all(code, /ENGINE\.(\w+)\s*=[^=]/g), ids = all(code, /id="([\w-]+)"/g);
    const called = all(code, /ENGINE\.(\w+)\(/g);
    all(markup, /\b(?:slider|choice|note)\('([\w-]+)'/g).forEach(id => ids.add(id));
    for (const [, list] of markup.matchAll(/\bmetrics\(\[(.*?)\]\]\)/g)) all(list, /\['([\w-]+)', /g).forEach(id => ids.add(id));
    const lookedUp = all(code, /\b(?:getElementById|setupCanvas|control|setControl|setText|onControl|onTap)\('([\w-]+)'[,)]/g);
    calls += called.size;
    for (const name of called) if (!defined.has(name)) fail(`sandbox/${lab}: ENGINE.${name}() does not exist`);
    for (const id of lookedUp) if (!ids.has(id)) fail(`sandbox/${lab}: no element with id "${id}"`);
  }
  ok(`${calls} engine functions behind the controls of ${LABS.length} labs`);
  // A script missing from the service worker's list leaves the lab broken offline
  const shell = readFileSync('sw.js', 'utf8');
  for (const lab of LABS)
    for (const [, src] of readFileSync(`sandbox/${lab}/index.html`, 'utf8').matchAll(/<script src="(?!https?:|\/\/)([^"?]+)/g)) {
      const file = '/' + normalize(join('sandbox', lab, src));
      if (!shell.includes(`'${file}'`)) fail(`sw.js does not keep ${file}, which sandbox/${lab}/ needs offline`);
    }
}
/* ── 11. Content standard (warnings) ──
   Not failures: content is fixed by writing it, and a build should not stop
   because a topic is still short. The counts show where the content plan
   stands; node scripts/content-report.mjs has the per-collection table, and
   /content/ (written by build.mjs) lists every topic. */
console.log('11. Content standard (warnings only)');
{
  const rows = contentInventory();
  const warn = msg => console.log('  ⚠ ' + msg);
  const n = f => rows.filter(f).length;
  const formula = rows.filter(r => r.formulaLine);
  if (formula.length) warn(`${formula.length} formula pattern line(s): ${formula.slice(0, 5).map(r => r.key).join(', ')}${formula.length > 5 ? ', …' : ''}`);
  warn(`${n(r => !r.out)} topic(s) with no links out, ${n(r => !r.in)} with no links in`);
  warn(`${n(r => r.words < MIN_WORDS)} topic(s) under ${MIN_WORDS} words`);
}
console.log(failures ? `\n${failures} problem(s) found` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
