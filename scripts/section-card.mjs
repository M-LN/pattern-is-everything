/* The share cards that stand for a section (assets/og/og-*.png) or the whole
   site (assets/social-preview.png), drawn by scripts/build-og.py. Assets are
   cached for a year, so a page names its card with the hash of the file: a
   redrawn card gets a new address, and the old picture isn't shown again. */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const known = {};

/** 'assets/og/og-start.png' → 'assets/og/og-start.png?v=1a2b3c4d' */
export const sectionCard = path => known[path] ??=
  `${path}?v=${createHash('md5').update(readFileSync(join(ROOT, path))).digest('hex').slice(0, 8)}`;

/** The same for every section card named in a page. */
export const stampSectionCards = html =>
  html.replace(/(assets\/og\/og-[a-z-]+\.png|assets\/social-preview\.png)(\?v=[0-9a-f]+)?/g, (_, path) => sectionCard(path));
