/* Site build script — regenerates derived files before deploy.
   Run from the repo root:  node scripts/build.mjs

   Outputs:
   1. search-index.json   — every topic: title, collection, keywords (search
                            and today's topic on the home page)
   1b. search-words.json  — the words in each topic's text and
                            the labs' activities (search only)
   2. essays/feed.xml     — RSS feed for Pattern Essays
   2b. every page          — ?v= on the section's share card (scripts/section-card.mjs)
   3. sitemap.xml         — refreshed <lastmod> dates from git history
   4. connections.json    — which topics link to which (scripts/connections.mjs)
   5. content/index.html  — the content report (scripts/content-report.mjs)
*/
import { askLines } from './asks.mjs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { buildConnections } from './connections.mjs';
import { contentInventory, reportHtml } from './content-report.mjs';
import { mkdirSync } from 'node:fs';
import { stampSectionCards } from './section-card.mjs';

const SITE = 'https://patterniseverything.com';

const COLLECTIONS = [
  { dir: 'stats',               name: 'Statistics',          path: '/stats/' },
  { dir: 'ml-math',             name: 'ML math',              path: '/ml-math/' },
  { dir: 'llm',                 name: 'Language models',      path: '/llm/' },
  { dir: 'mlops',               name: 'Models in production',                path: '/mlops/' },
  { dir: 'timeseries',          name: 'Time series',           path: '/timeseries/' },
  { dir: 'markets/charts',      name: 'Chart patterns',       path: '/markets/charts/' },
  { dir: 'markets/indicators',  name: 'Technical indicators', path: '/markets/indicators/' },
  { dir: 'markets/psychology',  name: 'Market psychology',    path: '/markets/psychology/' },
  { dir: 'markets/risk',        name: 'Risk and portfolio',     path: '/markets/risk/' },
  { dir: 'essays',              name: 'Essays',       path: '/essays/' },
];

const LABS = [
  { dir: 'ml',      name: 'Machine learning lab' },
  { dir: 'stats',   name: 'Stats lab' },
  { dir: 'dl',      name: 'Deep learning lab' },
  { dir: 'chaos',   name: 'Chaos lab' },
  { dir: 'markets', name: 'Markets lab' },
];

function git(...args) {
  try { return execFileSync('git', args, { encoding: 'utf-8' }).trim(); }
  catch { return ''; }
}

/* Extract the TOPIC_DATA array literal from a topics.js source file. */
function extractTopicData(src, file) {
  const marker = 'const TOPIC_DATA = [';
  const start = src.indexOf(marker);
  if (start === -1) throw new Error(`No TOPIC_DATA in ${file}`);
  let i = start + marker.length - 1, depth = 0;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (ch === '[') depth++;
    else if (ch === ']') { depth--; if (depth === 0) break; }
  }
  const literal = src.slice(start + marker.length - 1, i + 1);
  return new Function(`return ${literal};`)();
}

/* ── 1. search-index.json ── */
const index = [], groups = [];
for (const c of COLLECTIONS) {
  const file = `${c.dir}/topics.js`;
  const data = extractTopicData(readFileSync(file, 'utf-8'), file);
  for (const t of data) {
    index.push({
      t: t.title,
      cat: c.name,
      path: `${c.path}#${t.id}`,
      kw: (t.keywords || []).join(' '),
    });
    groups.push(t.category);
  }
}
/* ── 4. connections.json ──
   Read from the pre-rendered pages, so run scripts/prerender.mjs first when
   topics.js has changed. Built before the search words, which take each
   topic's line from it. */
const connections = buildConnections();
writeFileSync('connections.json', JSON.stringify(connections), 'utf-8');
console.log(`connections.json: ${Object.keys(connections.topics).length} topics, ` +
  `${Object.keys(connections.linkedFrom).length} with incoming links`);

/* ── 1b. search-words.json ── the words in each topic's text, in the order of
   search-index.json, so a search also finds what no title or keyword says
   (Kelly, hallucination, random forest). Words in more than 60 topics tell
   them apart too poorly to be worth the bytes; they are listed once, as
   `common`, so the search knows them. A separate file: only the search box
   needs it. */
{
  const texts = index.map(e => {
    const [col, id] = e.path.split('#');
    const f = `.${col}${id}/index.html`;
    if (!existsSync(f)) return '';
    const h = readFileSync(f, 'utf-8');
    const a = h.indexOf('<div class="topic');
    let b = h.indexOf('<section class="topic-connections', a);
    if (b === -1) b = h.indexOf('class="topic-nav"', a);
    if (a === -1 || b === -1) return '';
    return h.slice(a, b).replace(/<pre[\s\S]*?<\/pre>/g, ' ').replace(/<p[^>]*>Last reviewed[\s\S]*?<\/p>/g, ' ')
      .replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').toLowerCase();
  });
  const sets = texts.map(t => new Set(t.replace(/[’']/g, '').match(/[a-z][a-z0-9]{2,}/g) || []));
  const df = new Map();
  for (const s of sets) for (const w of s) df.set(w, (df.get(w) || 0) + 1);
  const words = sets.map((s, i) => {
    const have = new Set((index[i].t + ' ' + index[i].kw).toLowerCase().match(/[a-z0-9]+/g));
    return [...s].filter(w => df.get(w) <= 60 && !have.has(w)).sort().join(' ');
  });
  const common = [...df].filter(([, n]) => n > 60).map(([w]) => w).sort().join(' ');
  // The labs' activities: found by the search, but not topics.
  const labs = LABS.flatMap(l => extractTopicData(readFileSync(`sandbox/${l.dir}/activities.js`, 'utf-8'), l.dir)
    .map(t => ({ t: t.title, cat: l.name, path: `/sandbox/${l.dir}/#${t.id}`, kw: (t.keywords || []).join(' '), line: t.content })));
  // The line under each result: the idea of a topic, and for other pages the
  // line that introduces them where they are listed.
  const lines = {};
  for (const f of ['practice/index.html', 'ml/index.html', 'markets/index.html'])
    for (const [, path, line] of readFileSync(f, 'utf-8').matchAll(/<a[^>]* href="([^"#]+)"[^>]*>(?:<span class="lr-name">.*?<\/span><span class="lr-line">|[^<]+<\/a>[^\n]*<\/h2>\s*<p>)(.*?)(?:<\/span><\/a>|<\/p>)/g))
      lines[path] ??= line.replace(/<[^>]+>/g, '');
  for (const dir of ['start', 'ml', 'stats', 'markets', 'essays', 'practice', 'guides', 'cases', 'sandbox', 'about'])
    lines[`/${dir}/`] ??= readFileSync(`${dir}/index.html`, 'utf-8').match(/name="description" content="([^"]*)"/)[1];
  const out = JSON.stringify({ common, topics: words, ideas: index.map(e => connections.topics[e.path]?.p || ''), groups, labs, lines, asks: askLines });
  writeFileSync('search-words.json', out, 'utf-8');
  console.log(`search-words.json: ${(out.length / 1024).toFixed(1)} KB`);
}
writeFileSync('search-index.json', JSON.stringify(index), 'utf-8');
console.log(`search-index.json: ${index.length} topics, ${(JSON.stringify(index).length / 1024).toFixed(1)} KB`);

/* ── 2. essays/feed.xml ── */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const essays = extractTopicData(readFileSync('essays/topics.js', 'utf-8'), 'essays/topics.js');
const items = essays.map(e => {
  // First commit that introduced this essay id = publication date
  const iso = git('log', '--reverse', '--format=%aI', '-S', `id:'${e.id}'`, '--', 'essays/topics.js').split('\n')[0];
  const pub = iso ? new Date(iso) : new Date();
  return { ...e, pub };
}).sort((a, b) => b.pub - a.pub);

const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Pattern Essays — Pattern is Everything</title>
  <link>${SITE}/essays/</link>
  <description>Short visual essays on patterns in machine learning, markets, and the world.</description>
  <language>en</language>
  <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
  <atom:link href="${SITE}/essays/feed.xml" rel="self" type="application/rss+xml"/>
${items.map(e => `  <item>
    <title>${esc(e.title)}</title>
    <link>${SITE}/essays/#${e.id}</link>
    <guid isPermaLink="true">${SITE}/essays/#${e.id}</guid>
    <pubDate>${e.pub.toUTCString()}</pubDate>
    <description>${esc(e.content)}</description>
  </item>`).join('\n')}
</channel>
</rss>
`;
writeFileSync('essays/feed.xml', feed, 'utf-8');
console.log(`essays/feed.xml: ${items.length} items`);

/* ── 2b. section cards ──
   Every page names its section's share card with the file's hash, so a redrawn
   card is fetched anew (scripts/section-card.mjs). */
let stamped = 0;
for (const f of git('ls-files', '*.html').split('\n').filter(f => f && existsSync(f))) {
  const html = readFileSync(f, 'utf-8'), next = stampSectionCards(html);
  if (next !== html) { writeFileSync(f, next, 'utf-8'); stamped++; }
}
console.log(`section cards: ${stamped} pages updated`);

/* ── 3. sitemap.xml lastmod ── */
const dirty = new Set(
  git('status', '--porcelain').split('\n').map(l => l.slice(3).trim()).filter(Boolean)
);
const today = new Date().toISOString().slice(0, 10);
let sitemap = readFileSync('sitemap.xml', 'utf-8');
sitemap = sitemap.replace(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g, block => {
  const loc = block.match(/<loc>([^<]+)<\/loc>/)[1];
  let p = loc.replace(`${SITE}/`, '') || 'index.html';
  if (p.endsWith('/')) p += 'index.html';
  else if (!/\.[a-z]+$/.test(p)) p += '/index.html';
  const lastmod = (dirty.has(p) || !existsSync(p))
    ? today
    : (git('log', '-1', '--format=%as', '--', p) || today);
  return block.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${lastmod}</lastmod>`);
});
writeFileSync('sitemap.xml', sitemap, 'utf-8');
console.log('sitemap.xml: lastmod refreshed');

/* ── 5. content/index.html ──
   Where each topic stands against the content standard; not indexed and not
   linked from the site. */
mkdirSync('content', { recursive: true });
writeFileSync('content/index.html', reportHtml(contentInventory()), 'utf-8');
console.log('content/index.html: content report');
