/* ── Topic images: preview thumbnails and share cards ──
   Opens every pre-rendered topic page in headless Chrome (or Edge), in the
   dark theme, captures its visualization, and writes two images:

   1. assets/thumbs/<collection>/<id>.webp — 480px, for the preview card
      shown when hovering a link to the topic (js/connections.js).
   2. assets/og/topics/<collection>/<id>.jpg — the 1200×630 share card
      (og:image / twitter:image on the topic's pre-rendered page): collection,
      title, the topic's pattern line and its visualization, laid out by
      scripts/og-card.html in the site's own fonts. Before these, a shared
      topic showed its collection's generic card, or the site's.

   The page is opened at a phone-like width: the visualization then draws its
   labels large enough to read on a card seen at a third of its size.

   Some visualizations animate in, or open on an empty starting state and only
   fill in once played. A moving one is captured several times and the fullest
   picture kept, before and after its play control is pressed.

   No dependencies: scripts/chrome.mjs drives any installed Chrome over the
   DevTools protocol.

   Usage:  node scripts/build-topic-images.mjs [collection | collection/topic ...]   (default: all)
   Then:   node scripts/prerender.mjs <collections>   — points og:image at the
             cards, versioned by their hash
           node scripts/build.mjs   — records the thumbnails' hashes in
             connections.json */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch, connect, sleep } from './chrome.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COLLECTIONS = ['stats', 'ml-math', 'llm', 'mlops', 'timeseries', 'essays',
  'markets/charts', 'markets/indicators', 'markets/psychology', 'markets/risk'];
const THUMB_WIDTH = 480;     // output pixels; the card shows it at ~300 CSS px
const SETTLE_MS = 700;       // let the first draw (and any intro animation) land
const LOW_DETAIL = 3400;     // characters: a thumbnail this small is nearly blank
const PAGE_WIDTH = 560;      // CSS pixels: gives a visualization of about 470
const FRAME_MS = 700;        // between the captures of a moving visualization …
const FRAMES = 6;            // … and how many to choose from
const STEPS = 8;             // presses of a stepped one
/* What to do first on a page whose opening picture doesn't show its subject yet:
   one die gives no bell curve, a cache with no tokens is empty. */
const SETUP = {
  'essays/essay-bell': "set('bellDiceSlider', 8)",
  'llm/kv-cache': "click('Generate Token', 13)",
  'llm/rlhf': "click('Stage 3')",
  'ml-math/diffusion': "set('diffT', 45)",
  'ml-math/optimizers': "click('MOMENTUM')",
  'ml-math/rlhf': "click('WALK')",
};
const DPR = 2;               // canvases draw at 2x, so the share card's copy is sharp
const TOPIC_TIMEOUT_MS = 60000;

/* The repo can live in a synced folder (OneDrive here), whose client briefly
   locks files it is uploading — rewriting one then fails with EBUSY/EPERM.
   A short retry rides that out. */
async function put(file, data) {
  await mkdir(dirname(file), { recursive: true });
  for (let attempt = 1; ; attempt++) {
    try { return await writeFile(file, data); }
    catch (e) {
      if (attempt >= 6 || !['EBUSY', 'EPERM', 'EACCES', 'UNKNOWN'].includes(e.code)) throw e;
      await sleep(500 * attempt);
    }
  }
}

async function run() {
  const only = process.argv.slice(2);
  // "llm" is the collection, "llm/rag" the one topic.
  const topics = only.filter(a => !COLLECTIONS.includes(a));
  const wanted = topics.length ? new Set(topics) : null;
  const cols = topics.length ? COLLECTIONS.filter(c => topics.some(t => t.startsWith(c + '/'))) : only.length ? only : COLLECTIONS;
  const server = await serve(ROOT);
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await launch();
  let made = 0, replayed = 0;
  const skipped = [];
  try {
    // Two tabs: one walks the topic pages, the other holds the card template.
    const page = await connect(browser.port);
    const card = await connect(browser.port);
    for (const tab of [page, card]) {
      await tab.send('Page.enable');
      // Dark theme: the pages read it on load.
      await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('theme','dark')}catch(e){}" });
      await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
    }
    await page.send('Emulation.setDeviceMetricsOverride', { width: PAGE_WIDTH, height: 900, deviceScaleFactor: DPR, mobile: false });
    await card.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    /* Only the tab in front renders: a background tab's screenshots and image
       decodes wait for a frame that never comes, which stalled whole runs.
       So each tab is brought forward before it's used. */
    await card.send('Page.bringToFront');
    await card.goto(`${base}/scripts/og-card.html`);
    await card.evaluate('document.fonts.ready.then(() => true)');

    for (const col of cols) {
      const ids = (await readdir(join(ROOT, col), { withFileTypes: true }))
        .filter(d => d.isDirectory() && existsSync(join(ROOT, col, d.name, 'index.html'))).map(d => d.name);
      for (const id of ids) {
        if (wanted && !wanted.has(`${col}/${id}`)) continue;
        const html = await readFile(join(ROOT, col, id, 'index.html'), 'utf8');
        if (!html.includes('Generated by scripts/prerender.mjs')) continue;
        /* One topic, with a deadline: a page that never settles fails the run
           with its name instead of hanging it. */
        const one = async () => {
          await page.send('Page.bringToFront');
          await page.goto(`${base}/${col}/${id}/`);
          await sleep(SETTLE_MS);
          const info = await page.evaluate(`(() => {
            const topic = document.querySelector('.topic');
            const h = topic.querySelector('.topic-meta h1');
            const title = h ? [...h.childNodes].filter(n => !(n.classList && n.classList.contains('heading-anchor')))
              .map(n => n.textContent).join('').trim() : document.title.split(' — ')[0];
            const pt = topic.querySelector('.pt-text');
            /* The visualization's own pixels, on the ground it has on the page. */
            const c = topic.querySelector('.va canvas') || topic.querySelector('canvas');
            let ground = c;
            while (ground && !(getComputedStyle(ground).backgroundColor.match(/[\\d.]+/g) || [0, 0, 0, 0]).slice(3).every(Number)) ground = ground.parentElement;
            window.shoot = () => {
              const copy = (width, type, quality) => {
                const o = document.createElement('canvas');
                o.width = width; o.height = Math.round(width * c.height / c.width);
                const x = o.getContext('2d');
                x.fillStyle = ground ? getComputedStyle(ground).backgroundColor : '#101216';
                x.fillRect(0, 0, o.width, o.height);
                x.imageSmoothingQuality = 'high';
                x.drawImage(c, 0, 0, o.width, o.height);
                return o.toDataURL(type, quality);
              };
              return { thumb: copy(${THUMB_WIDTH}, 'image/webp', .8), png: copy(c.width, 'image/png') };
            };
            /* Press a play-type button if there is one; on a nearly blank picture,
               else the first control that isn't a reset (SGD / Momentum / Adam). */
            window.press = blank => {
              const all = [...topic.querySelectorAll('.va button, button.btn')];
              const b = all.find(b => /animat|run|play|start|drop|simulat|train|step|next|go\\b/i.test(b.textContent))
                || (blank && all.find(b => !/reset|clear|↺/i.test(b.textContent)));
              if (b) b.click();
              return !!b;
            };
            if (c) c.scrollIntoView({ block: 'center' });
            return { title, ground: ground ? getComputedStyle(ground).backgroundColor : '', pattern: pt ? pt.textContent.trim() : '',
                     collection: document.title.split(' — ').slice(1).join(' — '), viz: !!(c && c.width && c.height && c.getBoundingClientRect().width) };
          })()`);
          let viz = '';
          if (info.viz) {
            const setup = SETUP[`${col}/${id}`];
            if (setup) await page.evaluate(`(() => {
              const set = (id, value) => {
                const el = document.getElementById(id);
                el.value = value; el.dispatchEvent(new Event('input', { bubbles: true }));
              };
              const click = (text, times = 1) => {
                const b = [...document.querySelectorAll('.topic button')].find(b => b.textContent.includes(text));
                while (times--) b.click();
              };
              ${setup};
              return true;
            })()`);
            // The fullest of a few frames, or the only one of a still picture.
            const best = async () => {
              let top = await page.evaluate('shoot()');
              for (let i = 1; i < FRAMES; i++) {
                await sleep(i === 1 ? 150 : FRAME_MS);
                const next = await page.evaluate('shoot()');
                if (i === 1 && next.thumb === top.thumb) { top.still = true; break; }
                if (next.thumb.length > top.thumb.length) top = next;
              }
              return top;
            };
            let got = await best();
            // One press starts an animation; a stepped picture takes several.
            for (let i = 0; i < STEPS; i++) {
              if (!await page.evaluate(`press(${got.thumb.length < LOW_DETAIL})`)) break;
              await sleep(i ? 150 : FRAME_MS);
              const next = await best();
              if (next.thumb.length > got.thumb.length) { got = next; if (!i) replayed++; }
              if (!next.still) break;
            }
            await put(join(ROOT, 'assets', 'thumbs', col, `${id}.webp`), Buffer.from(got.thumb.split(',')[1], 'base64'));
            viz = got.png;
          } else {
            skipped.push(`${col}/${id}`);
          }

          // Lay out the share card and capture it.
          await card.send('Page.bringToFront');
          const fields = JSON.stringify({ ...info,
            src: viz });
          await card.evaluate(`(async () => {
            const f = ${fields};
            document.querySelector('.col').textContent = 'Pattern is Everything · ' + f.collection;
            document.querySelector('.title').textContent = f.title;
            document.querySelector('.pattern').textContent = f.pattern;
            document.querySelector('.pattern').hidden = !f.pattern;
            document.body.classList.toggle('no-viz', !f.src);
            const img = document.querySelector('.viz img');
            img.parentElement.style.background = f.ground; // where the picture doesn't fill its frame
            img.src = f.src || '';
            if (f.src) await img.decode();
            // Squarer visualizations go beside the text (og-card.html).
            document.body.classList.toggle('side', !!f.src && img.naturalWidth / img.naturalHeight < 3.4);
            await document.fonts.ready;
            return true;
          })()`);
          const shot = Buffer.from((await card.send('Page.captureScreenshot', { format: 'jpeg', quality: 86 })).data, 'base64');
          const oOut = join(ROOT, 'assets', 'og', 'topics', col, `${id}.jpg`);
          await put(oOut, shot);
          made++;
          return true;
        };
        let timer;
        const deadline = new Promise(r => { timer = setTimeout(() => r(false), TOPIC_TIMEOUT_MS); });
        const done = await Promise.race([one(), deadline]);
        clearTimeout(timer);
        if (!done) throw new Error(`${col}/${id} did not finish within ${TOPIC_TIMEOUT_MS / 1000}s`);
      }
      console.log(`${col}: done`);
    }
    page.close(); card.close();
  } finally {
    server.close();
    await browser.close();
  }
  console.log(`${made} topics: share cards in assets/og/topics/, thumbnails in assets/thumbs/ ` +
    `(${replayed} after pressing play)` + (skipped.length ? `; no canvas, so no thumbnail: ${skipped.join(', ')}` : ''));
  console.log('Now run: node scripts/prerender.mjs <collections>, then node scripts/build.mjs');
}

run().catch(e => { console.error(e); process.exit(1); });
