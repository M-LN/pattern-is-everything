/* ── The site header, written once ──
   Every page carries the same header: brand, five links, search, theme.
   The markup lives here and nowhere else. The page generators import
   siteHeader(); build-cases.py asks for it on the command line; every other
   page has it between the two markers below and gets it from this script.

   Usage:  node scripts/header.mjs                 write it into every page
           node scripts/header.mjs --check         report pages that differ
           node scripts/header.mjs --print <path>  the header for one URL path
*/
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/* `covers` lists the URL prefixes a link is marked current on. On phones the
   links share one row, so a long name can carry a short one. */
const NAV = [
  { href: '/ml/', name: 'Machine learning', short: 'ML', covers: ['/ml/', '/ml-math/', '/llm/', '/mlops/', '/timeseries/'] },
  { href: '/stats/', name: 'Statistics', short: 'Stats', covers: ['/stats/'] },
  { href: '/markets/', name: 'Markets', covers: ['/markets/'] },
  { href: '/essays/', name: 'Essays', covers: ['/essays/'] },
  { href: '/practice/', name: 'Practice', covers: ['/practice/', '/guides/', '/cases/', '/sandbox/', '/lab/', '/wind-race/', '/learning-duck/', '/trails/'] },
];

export const H_START = '<!-- site-header:start (scripts/header.mjs) -->';
export const H_END = '<!-- site-header:end -->';

/* `path` is the page's URL path, "/ml-math/gradient/". */
export function siteHeader(path) {
  const links = NAV.map(n => {
    const current = !n.covers.some(c => path.startsWith(c)) ? ''
      : ` class="is-current" aria-current="${path === n.href ? 'page' : 'true'}"`;
    const name = n.short
      ? `<span class="nav-long">${n.name}</span><span class="nav-short">${n.short}</span>` : n.name;
    return `    <a href="${n.href}"${current}>${name}</a>`;
  }).join('\n');
  return `${H_START}
<header class="portal-header site-header">
  <a class="site-brand" href="/"><span class="logo-ring" aria-hidden="true"></span><span class="portal-brand">Pattern is <em>Everything</em></span></a>
  <nav class="portal-nav" aria-label="Primary">
${links}
  </nav>
  <div class="header-tools">
    <button class="header-search" type="button" data-search aria-label="Search topics" title="Search topics, or ask a question"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><span class="hs-label">Search topics</span><kbd aria-hidden="true">/</kbd></button>
    <button class="theme-toggle" type="button" onclick="toggleTheme()" title="Toggle dark mode" aria-label="Toggle dark mode"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button>
  </div>
</header>
${H_END}`;
}

function htmlFiles(dir = ROOT, rel = '') {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (['lite', 'node_modules', '.git', '.claude', '.venv', 'scripts'].includes(entry)) continue;
    const p = join(dir, entry), r = rel + entry;
    if (statSync(p).isDirectory()) out.push(...htmlFiles(p, r + '/'));
    else if (entry.endsWith('.html')) out.push(r);
  }
  return out;
}

/* Write (or, with check, compare) the header on every page that has the
   markers. Returns the pages that were out of date. */
export function syncHeaders({ check = false } = {}) {
  const stale = [];
  let pages = 0;
  for (const rel of htmlFiles()) {
    const file = join(ROOT, rel);
    const raw = readFileSync(file, 'utf8');
    const a = raw.indexOf(H_START), b = raw.indexOf(H_END);
    if (a < 0 || b < 0) continue;
    pages++;
    const eol = raw.includes('\r\n') ? '\r\n' : '\n';
    const next = raw.slice(0, a) + siteHeader('/' + rel.replace(/index\.html$/, '')).replace(/\n/g, eol) + raw.slice(b + H_END.length);
    if (next === raw) continue;
    stale.push(rel);
    if (!check) writeFileSync(file, next);
  }
  return { pages, stale };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  if (args[0] === '--print') process.stdout.write(siteHeader(args[1] || '/'));
  else {
    const check = args.includes('--check');
    const { pages, stale } = syncHeaders({ check });
    console.log(`header: ${pages} pages, ${stale.length} ${check ? 'out of date' : 'written'}`);
    if (check && stale.length) { console.log(stale.slice(0, 5).join('\n')); process.exit(1); }
  }
}
