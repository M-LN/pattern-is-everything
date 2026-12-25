/* Pattern Portal — UI enhancements
 * - Scroll progress bar under the header
 * - Keyboard shortcut overlay (press `?`)
 * - Command palette (press Ctrl/Cmd+K or `/`)
 * - Back-to-top button
 * - Auto heading anchors with click-to-copy deep links
 * - Floating on-page outline with active-section highlighting
 * - Automatic copy buttons on code blocks
 * - Flash highlight on heading navigated to via deep link
 * - External-link decoration (↗ icon + rel="noopener noreferrer")
 * - The header's search button (data-search) opens the palette
 * - Theme-color meta tags kept in sync with manual dark/light toggle
 * - Theme-toggle fallback: defines window.toggleTheme + auto-wires .theme-toggle
 *   buttons on pages that don't ship their own implementation
 * Lightweight, no dependencies. Self-initializing on DOMContentLoaded.
 */
(function () {
  'use strict';

  // Live-evaluated so OS preference changes are honored mid-session.
  var _rmq = window.matchMedia('(prefers-reduced-motion: reduce)');
  function isReduced() { return _rmq.matches; }
  // Backward-compatible alias for the rest of the file.
  Object.defineProperty(window, '__pp_reduced', { get: isReduced });
  var reduced = isReduced();
  if (_rmq.addEventListener) _rmq.addEventListener('change', function (e) { reduced = e.matches; });
  else if (_rmq.addListener) _rmq.addListener(function (e) { reduced = e.matches; });

  /* ── Scroll progress bar ── */
  function initScrollProgress() {
    if (document.getElementById('scrollProgress')) return;
    var bar = document.createElement('div');
    bar.id = 'scrollProgress';
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    var fill = document.createElement('div');
    fill.className = 'scroll-progress-fill';
    bar.appendChild(fill);
    document.body.appendChild(bar);

    var ticking = false;
    function update() {
      var doc = document.documentElement;
      var max = (doc.scrollHeight - doc.clientHeight) || 1;
      var pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
      fill.style.width = pct + '%';
      ticking = false;
    }
    function onScroll() {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  /* ── Keyboard shortcut overlay ── */
  var SHORTCUTS = [
    { keys: ['?'],        desc: 'Show this keyboard shortcut overlay' },
    { keys: ['Ctrl', 'K'], desc: 'Open search (where available)' },
    { keys: ['/'],        desc: 'Focus search (where available)' },
    { keys: ['Esc'],      desc: 'Close overlay or search' },
    { keys: ['Tab'],      desc: 'Move focus forward' },
    { keys: ['Shift', 'Tab'], desc: 'Move focus backward' },
    { keys: ['Home'],     desc: 'Scroll to top of page' },
    { keys: ['End'],      desc: 'Scroll to bottom of page' },
    { keys: ['←', '→'],   desc: 'Previous / next topic (collection pages)' }
  ];

  function buildShortcutOverlay() {
    var existing = document.getElementById('shortcutOverlay');
    if (existing) return existing;
    var overlay = document.createElement('div');
    overlay.id = 'shortcutOverlay';
    overlay.className = 'shortcut-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'shortcutOverlayTitle');
    overlay.hidden = true;

    var rows = SHORTCUTS.map(function (s) {
      var kbds = s.keys.map(function (k) { return '<kbd>' + k + '</kbd>'; }).join('<span class="shortcut-plus">+</span>');
      return '<li><span class="shortcut-keys">' + kbds + '</span><span class="shortcut-desc">' + s.desc + '</span></li>';
    }).join('');

    overlay.innerHTML =
      '<div class="shortcut-backdrop" data-close></div>' +
      '<div class="shortcut-panel">' +
        '<div class="shortcut-header">' +
          '<h2 id="shortcutOverlayTitle">Keyboard Shortcuts</h2>' +
          '<button type="button" class="shortcut-close" aria-label="Close" data-close>×</button>' +
        '</div>' +
        '<ul class="shortcut-list">' + rows + '</ul>' +
        '<div class="shortcut-foot">Press <kbd>?</kbd> any time to toggle this overlay.</div>' +
      '</div>';

    document.body.appendChild(overlay);

    overlay.addEventListener('click', function (e) {
      if (e.target && e.target.matches('[data-close]')) closeOverlay();
    });
    return overlay;
  }

  var lastFocused = null;
  function openOverlay() {
    var ov = buildShortcutOverlay();
    if (!ov.hidden) return;
    lastFocused = document.activeElement;
    ov.hidden = false;
    requestAnimationFrame(function () { ov.classList.add('is-open'); });
    var btn = ov.querySelector('.shortcut-close');
    if (btn) btn.focus();
  }
  function closeOverlay() {
    var ov = document.getElementById('shortcutOverlay');
    if (!ov || ov.hidden) return;
    ov.classList.remove('is-open');
    var hide = function () { ov.hidden = true; };
    if (reduced) hide(); else setTimeout(hide, 200);
    if (lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus(); } catch (e) {}
    }
  }
  function toggleOverlay() {
    var ov = document.getElementById('shortcutOverlay');
    if (ov && !ov.hidden) closeOverlay(); else openOverlay();
  }

  function isTypingTarget(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  function onKey(e) {
    if (isTypingTarget(e.target)) {
      // Allow Escape inside the palette input
      if (e.key === 'Escape' && e.target.id === 'cmdkInput') {
        e.preventDefault(); closePalette();
      }
      return;
    }
    // `?` = Shift + /
    if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
      e.preventDefault();
      toggleOverlay();
      return;
    }
    // `/` opens palette (without Shift)
    if (e.key === '/' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      openPalette();
      return;
    }
    // Ctrl/Cmd + K opens palette
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      openPalette();
      return;
    }
    if (e.key === 'Escape') {
      var ov = document.getElementById('shortcutOverlay');
      if (ov && !ov.hidden) { e.preventDefault(); closeOverlay(); return; }
      var p = document.getElementById('cmdkPalette');
      if (p && !p.hidden) { e.preventDefault(); closePalette(); }
    }
  }

  /* ── Command palette ── */
  // Compute a base prefix so absolute /paths work whether served from root or a subdir.
  // We use absolute paths (leading /) which work on Vercel and python http.server.
  // `browse` puts a page in the list shown before anything is typed.
  var PAGES = [
    { t: 'Start with the basics',     cat: 'Path',       path: '/start/',              kw: 'getting started onboarding beginner learn path start here', browse: 1 },
    { t: 'Machine learning',          cat: '118 topics', path: '/ml/',                 kw: 'ml regression classification clustering supervised', browse: 1 },
    { t: 'Statistics',                cat: '39 topics',  path: '/stats/',              kw: 'toolkit probability bayes distribution inference hypothesis', browse: 1 },
    { t: 'Markets',                   cat: '100 topics', path: '/markets/',            kw: 'finance trading stocks indicators', browse: 1 },
    { t: 'Essays',                    cat: '17 essays',  path: '/essays/',             kw: 'reading writing ideas', browse: 1 },
    { t: 'Practice',                  cat: 'Page',       path: '/practice/',           kw: 'guides cases labs experiments try hands-on', browse: 1 },
    // Collections
    { t: 'ML math',                   cat: 'Collection', path: '/ml-math/',            kw: 'linear algebra calculus gradient matrix vector' },
    { t: 'Language models',           cat: 'Collection', path: '/llm/',                kw: 'llms llm gpt chatgpt claude transformer attention prompt' },
    { t: 'Models in production',     cat: 'Collection', path: '/mlops/',              kw: 'deployment pipeline ci cd monitoring drift' },
    { t: 'Time series',    cat: 'Collection', path: '/timeseries/',         kw: 'time series forecasting arima trend seasonality' },
    { t: 'Chart patterns',            cat: 'Collection', path: '/markets/charts/',     kw: 'candlestick ohlcv plotting' },
    { t: 'Technical indicators',      cat: 'Collection', path: '/markets/indicators/', kw: 'rsi macd sma ema bollinger' },
    { t: 'Market psychology',         cat: 'Collection', path: '/markets/psychology/', kw: 'sentiment bias behavioral fear greed' },
    { t: 'Risk and portfolio',          cat: 'Collection', path: '/markets/risk/',       kw: 'var drawdown position sizing volatility' },
    { t: 'Pattern trails',            cat: 'Page',       path: '/trails/',             kw: 'trail follow one pattern across fields route' },
    // Guides (scripts/build-guides.mjs)
    { t: 'Guides',                    cat: 'Page',       path: '/guides/',             kw: 'decision guide checklist which how choose' },
    { t: 'Which statistical test?',   cat: 'Guide',      path: '/guides/which-test/',  kw: 'choose test t-test mann whitney chi-square anova wilcoxon fisher correlation' },
    { t: 'Which metric?',             cat: 'Guide',      path: '/guides/which-metric/', kw: 'choose metric how good is my model performance accuracy precision recall f1 auc rmse mae mase log loss' },
    { t: 'Which forecasting model?',  cat: 'Guide',      path: '/guides/which-forecast/', kw: 'choose forecast model arima ets prophet seasonal naive boosting n-beats' },
    { t: 'Why is my model not generalising?', cat: 'Guide', path: '/guides/not-generalising/', kw: 'overfitting underfitting leakage drift diagnose validation' },
    { t: 'Is my backtest honest?',    cat: 'Checklist',  path: '/guides/honest-backtest/', kw: 'backtest checklist look-ahead survivorship costs overfitting trading' },
    { t: 'Is my model ready for production?', cat: 'Checklist', path: '/guides/production-ready/', kw: 'production checklist deploy monitoring rollback mlops' },
    // Cases
    { t: 'Case studies',              cat: 'Page',       path: '/cases/',              kw: 'cases real world projects data housing credit energy market' },
    { t: 'California housing',        cat: 'Case',       path: '/cases/housing-regression/', kw: 'case real data house prices regression spatial cross-validation leakage top-coded census' },
    { t: 'Credit card default',       cat: 'Case',       path: '/cases/credit-default/', kw: 'case real data classification imbalance threshold calibration cost' },
    { t: 'One household’s electricity', cat: 'Case',       path: '/cases/energy-forecast/', kw: 'case real data forecast baseline naive moving average missing data' },
    { t: 'The 200-day rule',          cat: 'Case',       path: '/cases/market-backtest/', kw: 'case real data backtest moving average trend look-ahead bias fama french' },
    // Labs and experiments
    { t: 'Labs',                      cat: 'Page',       path: '/sandbox/',            kw: 'sandbox playground interactive build experiment labs' },
    { t: 'Machine learning lab',      cat: 'Lab',        path: '/sandbox/ml/',         kw: 'sandbox machine learning interactive' },
    { t: 'Stats lab',                 cat: 'Lab',        path: '/sandbox/stats/',      kw: 'sandbox statistics interactive' },
    { t: 'Deep learning lab',         cat: 'Lab',        path: '/sandbox/dl/',         kw: 'sandbox neural network deep learning' },
    { t: 'Chaos lab',                 cat: 'Lab',        path: '/sandbox/chaos/',      kw: 'sandbox chaos fractal lorenz' },
    { t: 'Markets lab',               cat: 'Lab',        path: '/sandbox/markets/',    kw: 'sandbox trading interactive' },
    { t: 'The Model Lab',             cat: 'Experiment', path: '/lab/',                kw: 'language models tested prompt injection refusal measurement' },
    { t: 'The Wind Race',             cat: 'Experiment', path: '/wind-race/',          kw: 'forecasting models danish wind power race' },
    { t: 'The Learning Duck',         cat: 'Experiment', path: '/learning-duck/',      kw: 'reinforcement evolution imitation learning game' },
    { t: 'Pattern Cosmos',            cat: 'Explore',    path: '/universe/',           kw: 'universe visualization stars map' },
    { t: 'Pattern Weaver',            cat: 'Game',       path: '/game/',               kw: 'game play interactive' },
    { t: 'JupyterLite',               cat: 'Tool',       path: '/lite/lab/',           kw: 'browser jupyter python pyodide notebook lab' },
    { t: 'ML Math Reference',         cat: 'Tool',       path: '/ml-math-reference-v1.html', kw: 'reference cheatsheet formulas' },
    { t: 'About',                     cat: 'Page',       path: '/about/',              kw: 'about support donate method sources evidence labels fact check review' },
    { t: 'Home',                      cat: 'Page',       path: '/',                    kw: 'index landing' },
  ];

  /* What there is to find: every topic and essay (search-index.json), the
     words in their text and the labs' activities (search-words.json), and the
     pages above. Fetched with the matching itself (search.js) the first time
     someone reaches for the search; all built by scripts/build.mjs. */
  var TOPIC_INDEX = [], LABS = [], ENTRIES = [];
  var find = null;                // the search function, once it is loaded
  var searchLoad = null;          // the promise of it; null before and after a failure
  var searchFailed = false;
  function loadSearch() {
    if (searchLoad) return searchLoad;
    searchFailed = false;
    var json = function (url) {
      return fetch(url).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); });
    };
    var script = new Promise(function (ok, no) {
      if (window.ppSearch) return ok();
      var el = document.createElement('script');
      el.src = '/js/search.js?v=4';
      el.onload = ok; el.onerror = no;
      document.head.appendChild(el);
    });
    searchLoad = Promise.all([json('/search-index.json'), json('/search-words.json'), script]).then(function (got) {
      TOPIC_INDEX = got[0];
      LABS = got[1].labs;
      // On a collection or lab page, its own topics come first among equals.
      var here = window.location.pathname.replace(/index\.html$/, '') + '#';
      var entries = TOPIC_INDEX.map(function (t, i) {
        return { t: t.t, cat: t.cat, path: t.path, kw: t.kw, w: got[1].topics[i], line: (got[1].ideas || [])[i], group: (got[1].groups || [])[i] };
      }).concat(LABS, PAGES);
      entries.forEach(function (e) {
        e.q = (got[1].asks || {})[e.path];               // what people ask when they do not know its name
        e.line = e.line || (got[1].lines || {})[e.path]; // what it is about, in one line
        if (e.path.indexOf(here) === 0) e.boost = 1.25;
      });
      find = window.ppSearch(entries, got[1].common);
      ENTRIES = entries;
    }).catch(function () { searchLoad = null; searchFailed = true; }).then(function () {
      var input = document.getElementById('cmdkInput');
      var p = document.getElementById('cmdkPalette');
      if (input && p && !p.hidden) renderResults(input.value);
    });
    return searchLoad;
  }

  function buildPalette() {
    var existing = document.getElementById('cmdkPalette');
    if (existing) return existing;
    var p = document.createElement('div');
    p.id = 'cmdkPalette';
    p.className = 'cmdk-palette';
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-modal', 'true');
    p.setAttribute('aria-label', 'Search');
    p.hidden = true;
    p.innerHTML =
      '<div class="cmdk-backdrop" data-close></div>' +
      '<div class="cmdk-panel">' +
        '<div class="cmdk-inputwrap">' +
          '<svg class="cmdk-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>' +
          '<input id="cmdkInput" type="text" role="combobox" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="A name, or a question" aria-label="Search: a name, or a question in your own words" aria-expanded="true" aria-controls="cmdkList" aria-autocomplete="list" />' +
          '<button type="button" class="cmdk-esc" data-close>Close</button>' +
        '</div>' +
        '<ul id="cmdkList" class="cmdk-list" role="listbox" aria-label="Results"></ul>' +
        '<p class="sr-only" id="cmdkStatus" role="status"></p>' +
      '</div>';
    document.body.appendChild(p);

    var input = p.querySelector('#cmdkInput');
    var list = p.querySelector('#cmdkList');
    input.addEventListener('input', function () { renderResults(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        var active = list.querySelector('.cmdk-item.is-active');
        if (active) active.click();
      }
    });
    list.addEventListener('click', function (e) {
      var item = e.target.closest('.cmdk-item');
      if (!item) return;
      var href = item.getAttribute('data-href');
      if (!href) return;
      if (href === '#random') { closePalette(); goRandomTopic(); return; }
      if (e.ctrlKey || e.metaKey) { window.open(href, '_blank'); return; }
      // Same-page anchor: smooth-scroll without reload
      if (href.charAt(0) === '#') {
        var target = document.getElementById(href.slice(1));
        closePalette();
        if (target) {
          history.replaceState(null, '', href);
          target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        }
        return;
      }
      pushRecent(href);
      closePalette();
      // Topic deep-link on the current SPA page: switch topics without a reload
      var hashIdx = href.indexOf('#');
      if (hashIdx > 0) {
        var linkPath = href.slice(0, hashIdx);
        var herePath = window.location.pathname.replace(/index\.html$/, '');
        if (linkPath === herePath || linkPath === window.location.pathname) {
          var id = href.slice(hashIdx + 1);
          if (typeof window.show === 'function') {
            // show() writes the history entry itself. Rewriting the hash first
            // overwrote the topic being left, so Back skipped past it.
            window.show(id, true);
            return;
          }
          window.location.href = href;
          window.location.reload();
          return;
        }
      }
      window.location.href = href;
    });
    list.addEventListener('mousemove', function (e) {
      var item = e.target.closest('.cmdk-item');
      if (!item) return;
      setActive(item);
    });
    p.addEventListener('click', function (e) {
      if (e.target && e.target.matches('[data-close]')) closePalette();
    });
    return p;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c];
    });
  }

  /* The topics next to one in its group: where to look when the few results
     were close, but not it. */
  function neighbours(topic, hits) {
    var col = topic.path.split('#')[0];
    var all = topic.group ? ENTRIES.filter(function (e) { return e.group === topic.group && e.path.split('#')[0] === col; }) : [];
    var at = all.indexOf(topic);
    return all.map(function (e, i) { return { e: e, far: i > at ? i - at : at - i + 0.5 }; })
      .filter(function (n) { return hits.indexOf(n.e) < 0; })
      .sort(function (a, b) { return a.far - b.far; }).slice(0, 3).map(function (n) { return n.e; });
  }

  function renderResults(query) {
    var list = document.getElementById('cmdkList');
    if (!list) return;
    var q = (query || '').trim();
    var n = 0, said = '';
    var group = function (title, items, withLine) {
      return items.length ? (title ? '<li class="cmdk-group" role="presentation">' + title + '</li>' : '') +
        items.map(function (p) { return renderItem(p, n++, withLine); }).join('') : '';
    };
    var note = function (text) { said = text; return '<li class="cmdk-empty" role="presentation">' + escapeHtml(text) + '</li>'; };
    var browse = PAGES.filter(function (p) { return p.browse; });
    var html;

    if (!q) {
      // Nothing typed yet: where the visitor has been, and the way in.
      browse.push({ t: 'A random topic', cat: 'Surprise me', path: '#random' });
      html = group('Recent', getRecents()) + group('Browse', browse);
    } else if (!find) {
      if (!searchFailed) loadSearch();
      html = searchFailed
        ? note('The search could not be loaded. Check your connection, or browse instead.') + group('Browse', browse)
        : note('Searching…');
    } else {
      var found = find(q);
      var ql = q.toLowerCase();
      var here = ql.length < 3 ? [] : getPageHeadings().filter(function (h) {
        return h.t.toLowerCase().indexOf(ql) !== -1;
      }).slice(0, 3);
      if (found.hits.length || here.length) {
        html = group(found.fixed ? 'Showing results for “' + escapeHtml(found.fixed) + '”' : '', found.hits, true) +
          group('On this page', here);
        said = n === 1 ? '1 result' : n + ' results';
        var first = found.hits[0];
        var more = n < 4 && first ? neighbours(first, found.hits) : [];
        if (more.length) {
          html += group('More in ' + escapeHtml(first.group), more, true);
          said += ', and ' + more.length + ' more in ' + first.group;
        }
      } else {
        html = note('Nothing found for “' + q + '”. Try a shorter or more general word, or browse.') + group('Browse', browse);
      }
    }
    list.innerHTML = html;
    list.scrollTop = 0;
    setActive(list.querySelector('.cmdk-item'));
    document.getElementById('cmdkStatus').textContent = said;
  }

  /* Collect headings on the current page (active topic SPA section or whole doc) */
  function getPageHeadings() {
    var scope = document.querySelector('.topic.active') || document.querySelector('main') || document.body;
    if (!scope) return [];
    var nodes = scope.querySelectorAll('h2[id], h3[id]');
    var out = [];
    for (var i = 0; i < nodes.length && out.length < 30; i++) {
      var n = nodes[i];
      // Clone and remove any injected anchor link before reading text
      var clone = n.cloneNode(true);
      var a = clone.querySelector('.heading-anchor');
      if (a) a.remove();
      var txt = (clone.innerText || clone.textContent || '').trim().replace(/\s+/g, ' ');
      if (!txt || txt.length > 90) continue;
      out.push({ t: txt, cat: n.tagName === 'H2' ? 'Section' : 'Subsection', path: '#' + n.id, kw: '' });
    }
    return out;
  }

  function renderItem(p, i, withLine) {
    return '<li class="cmdk-item" id="cmdk-' + i + '" role="option" aria-selected="false" data-href="' + p.path + '">' +
      '<span class="cmdk-title">' + escapeHtml(p.t) + '</span>' +
      '<span class="cmdk-cat">' + escapeHtml(p.cat) + '</span>' +
      (withLine && p.line ? '<span class="cmdk-line">' + escapeHtml(p.line) + '</span>' : '') +
    '</li>';
  }

  /* Recently visited (localStorage) */
  var RECENTS_KEY = 'pp_recents_v1';
  var reading = '';               // the topic on screen, as stored among the recents
  function getRecents() {
    try {
      var raw = localStorage.getItem(RECENTS_KEY);
      if (!raw) return [];
      var paths = JSON.parse(raw);
      if (!Array.isArray(paths)) return [];
      var byPath = {};
      for (var i = 0; i < PAGES.length; i++) byPath[PAGES[i].path] = PAGES[i];
      TOPIC_INDEX.concat(LABS).forEach(function (t) { byPath[t.path] = t; });
      // The page being read is not somewhere to go, and the list below already
      // has the pages to browse.
      var here = window.location.pathname.replace(/index\.html$/, '');
      var out = [];
      for (var j = 0; j < paths.length && out.length < 4; j++) {
        var page = byPath[paths[j]];
        if (page && !page.browse && paths[j] !== here && paths[j] !== reading) out.push(page);
      }
      return out;
    } catch (e) { return []; }
  }
  function pushRecent(path) {
    try {
      var raw = localStorage.getItem(RECENTS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) arr = [];
      arr = arr.filter(function (p) { return p !== path; });
      arr.unshift(path);
      if (arr.length > 8) arr = arr.slice(0, 8);
      localStorage.setItem(RECENTS_KEY, JSON.stringify(arr));
    } catch (e) {}
  }
  // Remember a topic once it is opened: in a reader ("/ml-math/#gradient",
  // announced by collection-reader.js) or on its own page (/ml-math/gradient/).
  function recordCurrentPage() {
    window.addEventListener('pp:topic', function (e) {
      reading = e.detail && e.detail.id !== 'home' ? e.detail.path + '#' + e.detail.id : '';
      if (reading) pushRecent(reading);
    });
    var here = window.location.pathname.replace(/index\.html$/, '');
    var topic = document.querySelector('.topic-page .topic[id]');
    if (topic) { reading = here.replace(/[^/]+\/$/, '') + '#' + topic.id; pushRecent(reading); return; }
    for (var i = 0; i < PAGES.length; i++) {
      if (PAGES[i].path === here && here !== '/') { pushRecent(here); return; }
    }
  }

  function setActive(item) {
    var list = document.getElementById('cmdkList');
    var input = document.getElementById('cmdkInput');
    if (!list || !input) return;
    var prev = list.querySelector('.cmdk-item.is-active');
    if (prev) { prev.classList.remove('is-active'); prev.setAttribute('aria-selected', 'false'); }
    if (!item) { input.removeAttribute('aria-activedescendant'); return; }
    item.classList.add('is-active');
    item.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', item.id);
  }
  function moveActive(delta) {
    var list = document.getElementById('cmdkList');
    if (!list) return;
    var items = list.querySelectorAll('.cmdk-item');
    if (!items.length) return;
    var current = list.querySelector('.cmdk-item.is-active');
    var i = current ? Array.prototype.indexOf.call(items, current) : -1;
    i = (i + delta + items.length) % items.length;
    setActive(items[i]);
    items[i].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
  }

  var paletteLastFocused = null;
  var paletteHide = 0;
  function openPalette() {
    var p = buildPalette();
    loadSearch();
    // If shortcut overlay is open, close it first
    var ov = document.getElementById('shortcutOverlay');
    if (ov && !ov.hidden) closeOverlay();
    if (p.classList.contains('is-open')) return;
    clearTimeout(paletteHide); // opened again while it was fading out
    paletteLastFocused = document.activeElement;
    renderResults('');
    p.hidden = false;
    p.offsetWidth; // so that the opening is drawn from its closed state
    p.classList.add('is-open');
    var input = p.querySelector('#cmdkInput');
    if (input) { input.value = ''; input.focus(); }
  }
  function closePalette() {
    var p = document.getElementById('cmdkPalette');
    if (!p || p.hidden) return;
    p.classList.remove('is-open');
    p.querySelector('#cmdkInput').blur();
    var hide = function () { p.hidden = true; };
    if (reduced) hide(); else paletteHide = setTimeout(hide, 180);
    if (paletteLastFocused && typeof paletteLastFocused.focus === 'function') {
      try { paletteLastFocused.focus(); } catch (e) {}
    }
  }

  /* ── Back-to-top button ── */
  function initBackToTop() {
    if (document.getElementById('backToTop')) return;
    var btn = document.createElement('button');
    btn.id = 'backToTop';
    btn.type = 'button';
    btn.className = 'back-to-top';
    btn.setAttribute('aria-label', 'Back to top');
    btn.title = 'Back to top';
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>';
    document.body.appendChild(btn);
    var visible = false;
    function update() {
      var should = window.scrollY > 600;
      if (should !== visible) {
        visible = should;
        btn.classList.toggle('is-visible', visible);
      }
    }
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (!ticking) { window.requestAnimationFrame(function () { update(); ticking = false; }); ticking = true; }
    }, { passive: true });
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
    update();
  }

  /* ── Sync theme-color meta with manual dark/light toggle ──
     The site ships <meta name="theme-color" ... media="(prefers-color-scheme: ...)">
     which only follows the OS. When the user clicks the on-page toggle
     (which sets html[data-theme]), browsers still pick the OS-matched tag,
     so the address bar can disagree with the page. This observer rewrites
     the active theme-color meta to match the manual override. */
  function initThemeColorSync() {
    var html = document.documentElement;
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    if (!metas.length) return;
    // Remember the original light/dark colors keyed by media query.
    if (!window.__themeColorOriginals) {
      window.__themeColorOriginals = { light: null, dark: null, plain: null };
      for (var i = 0; i < metas.length; i++) {
        var m = metas[i];
        var media = (m.getAttribute('media') || '').toLowerCase();
        var content = m.getAttribute('content');
        if (media.indexOf('dark') !== -1) window.__themeColorOriginals.dark = content;
        else if (media.indexOf('light') !== -1) window.__themeColorOriginals.light = content;
        else window.__themeColorOriginals.plain = content;
      }
    }
    function apply() {
      var manual = html.getAttribute('data-theme'); // 'dark' | 'light' | null
      if (!manual) return; // no manual override; let OS media queries decide
      var orig = window.__themeColorOriginals;
      var target = manual === 'dark'
        ? (orig.dark || '#101216')
        : (orig.light || orig.plain || '#2a44b8');
      var tags = document.querySelectorAll('meta[name="theme-color"]');
      for (var j = 0; j < tags.length; j++) {
        var t = tags[j];
        // Drop media attribute so this tag wins regardless of OS.
        if (t.hasAttribute('media')) t.removeAttribute('media');
        t.setAttribute('content', target);
      }
    }
    apply();
    if (!window.__themeColorObserver) {
      window.__themeColorObserver = new MutationObserver(apply);
      window.__themeColorObserver.observe(html, { attributes: true, attributeFilter: ['data-theme'] });
    }
  }

  /* ── Theme-toggle fallback ──
     Pages that ship their own toggleTheme() keep working. Pages that lack
     one (or that have a .theme-toggle button but no handler) get a sensible
     default: localStorage-persisted manual override on <html data-theme>. */
  function initThemeToggleFallback() {
    if (typeof window.toggleTheme !== 'function') {
      window.toggleTheme = function () {
        var d = document.documentElement;
        var current = d.getAttribute('data-theme');
        // If unset, detect current effective scheme from OS.
        if (!current) {
          current = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }
        var next = current === 'dark' ? 'light' : 'dark';
        d.setAttribute('data-theme', next);
        try { localStorage.setItem('theme', next); } catch (e) {}
      };
    }
    // Restore saved preference if html has none yet.
    try {
      var saved = localStorage.getItem('theme');
      if (saved && !document.documentElement.getAttribute('data-theme')) {
        document.documentElement.setAttribute('data-theme', saved);
      }
    } catch (e) {}
    // Auto-wire any .theme-toggle button missing an onclick handler.
    var btns = document.querySelectorAll('.theme-toggle');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.dataset._tt) continue;
      if (!b.onclick && !b.getAttribute('onclick')) {
        b.addEventListener('click', function () { window.toggleTheme(); });
      }
      b.dataset._tt = '1';
    }
  }

  /* Jump to a random topic from the global index (search, and the 404 page) */
  function goRandomTopic() {
    loadSearch().then(function () {
      if (TOPIC_INDEX.length) window.location.href = TOPIC_INDEX[Math.floor(Math.random() * TOPIC_INDEX.length)].path;
    });
  }

  /* The header's search field, and any other button marked data-search */
  function initSearchButtons() {
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-search]')) openPalette();
    });
    // Reaching for the field is enough to fetch what it needs.
    document.addEventListener('pointerover', function (e) {
      if (e.target.closest && e.target.closest('[data-search]')) loadSearch();
    }, { passive: true });
  }

  function init() {
    initScrollProgress();
    initBackToTop();
    initSearchButtons();
    initHeadingAnchors();
    initOutline();
    initCodeCopy();
    initFlashTarget();
    initExternalLinks();
    initThemeColorSync();
    initThemeToggleFallback();
    // Re-run after load and once more later, because some pages render
    // content (e.g. topic SPAs) after DOMContentLoaded.
    window.addEventListener('load', function () {
      initHeadingAnchors();
      initOutline();
      initCodeCopy();
      initFlashTarget();
      initExternalLinks();
      setTimeout(function () { initHeadingAnchors(); initOutline(); initCodeCopy(); initFlashTarget(); initExternalLinks(); }, 400);
    });
    window.addEventListener('hashchange', initFlashTarget);
    recordCurrentPage();
    document.addEventListener('keydown', onKey);
    // Expose programmatic API for buttons/links
    window.__openPalette = openPalette;
    window.__closePalette = closePalette;
    window.__randomTopic = goRandomTopic;
    window.__refreshOutline = initOutline;
  }

  /* ── Heading anchors with click-to-copy ── */
  function slugify(s) {
    return (s || '')
      .toLowerCase()
      .replace(/[\u2018\u2019\u201C\u201D]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 60);
  }
  function showAnchorToast(msg) {
    var t = document.getElementById('anchorCopyToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'anchorCopyToast';
      t.className = 'anchor-copy-toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('is-visible');
    clearTimeout(showAnchorToast._t);
    showAnchorToast._t = setTimeout(function () { t.classList.remove('is-visible'); }, 1600);
  }
  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        resolve();
      } catch (e) { reject(e); }
    });
  }
  function initHeadingAnchors() {
    var scope = document.querySelector('main, [role="main"]') || document.body;
    if (!scope) return;
    var used = {};
    var headings = scope.querySelectorAll('h2, h3');
    headings.forEach(function (h) {
      // Skip headings inside the palette/overlay/toasts, and the titles of lists and cards.
      if (h.closest('.cmdk-palette, .shortcut-overlay, .sw-update-banner, .home-page, .hub-page, .home, [data-no-anchor]')) return;
      // Assign an id if missing
      var id = h.id;
      if (!id) {
        var base = slugify(h.textContent) || 'section';
        var candidate = base, n = 2;
        while (document.getElementById(candidate) || used[candidate]) {
          candidate = base + '-' + n++;
        }
        id = candidate;
        h.id = id;
      }
      used[id] = true;
      if (h.querySelector('.heading-anchor')) return;
      var a = document.createElement('a');
      a.className = 'heading-anchor';
      a.href = '#' + id;
      a.setAttribute('aria-label', 'Copy link to this section');
      a.title = 'Copy link to this section';
      a.textContent = '#';
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var url = window.location.origin + window.location.pathname + '#' + id;
        // Update URL hash without scrolling
        history.replaceState(null, '', '#' + id);
        copyToClipboard(url).then(function () {
          showAnchorToast('Link copied');
        }).catch(function () {
          showAnchorToast('#' + id);
        });
      });
      h.appendChild(a);
    });
    // If page loaded with a hash, scroll into view (browser default may miss late-assigned ids)
    // Collection readers resolve the hash themselves, restoring a remembered
    // scroll position that this would otherwise override.
    if (window.location.hash && window.location.hash.length > 1 && !window.readerOwnsHash) {
      var target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      if (target && !target.dataset._scrolled) {
        target.dataset._scrolled = '1';
        setTimeout(function () { target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); }, 0);
      }
    }
  }

  /* ── Floating on-page outline ── */
  var outlineObserver = null;
  function initOutline() {
    // Only where one page is a long read. A reader has its sidebar, and a hub
    // or a short page has nothing to find your way around in.
    if (!/^\/(about|lab|wind-race|cases\/[^/]+|guides\/[^/]+)\//.test(location.pathname)) return;
    var scope = document.querySelector('main, [role="main"]') || document.body;
    if (!scope) return;
    function notExcluded(h) {
      return h.id &&
        !h.closest('.cmdk-palette, .shortcut-overlay, .sw-update-banner, [data-no-anchor]');
    }
    // All candidate sections on the page (regardless of current filter/visibility).
    // The outline always lists every section so the full set of topics stays visible.
    var allHeadings = Array.prototype.filter.call(
      scope.querySelectorAll('h2, h3'),
      notExcluded
    );
    var headings = allHeadings;
    // Require at least 3 sections total to bother showing the outline at all.
    var existing = document.getElementById('pageOutline');
    if (allHeadings.length < 3) {
      if (existing) existing.remove();
      var btn = document.getElementById('outlineToggle');
      if (btn) btn.remove();
      return;
    }

    // Build/replace toggle button
    var toggle = document.getElementById('outlineToggle');
    if (!toggle) {
      toggle = document.createElement('button');
      toggle.id = 'outlineToggle';
      toggle.type = 'button';
      toggle.className = 'outline-toggle';
      toggle.setAttribute('aria-label', 'Open page outline');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.title = 'Page outline';
      toggle.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="20" y2="12"/><line x1="8" y1="18" x2="20" y2="18"/><circle cx="4" cy="6" r="1.3" fill="currentColor"/><circle cx="4" cy="12" r="1.3" fill="currentColor"/><circle cx="4" cy="18" r="1.3" fill="currentColor"/></svg>';
      document.body.appendChild(toggle);
      toggle.addEventListener('click', function () {
        var p = document.getElementById('pageOutline');
        if (p) {
          var open = p.classList.toggle('is-open');
          toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
          toggle.classList.toggle('is-active', open);
        }
      });
    }

    // Rebuild panel
    if (existing) existing.remove();
    var panel = document.createElement('nav');
    panel.id = 'pageOutline';
    panel.className = 'page-outline';
    panel.setAttribute('aria-label', 'On this page');
    var title = document.createElement('div');
    title.className = 'po-title';
    title.textContent = 'On this page';
    panel.appendChild(title);
    var ul = document.createElement('ul');
    ul.className = 'po-list';
    headings.forEach(function (h) {
      var li = document.createElement('li');
      li.className = 'po-item po-' + h.tagName.toLowerCase();
      var a = document.createElement('a');
      a.href = '#' + h.id;
      a.className = 'po-link';
      a.dataset.target = h.id;
      a.textContent = h.textContent.replace(/#$/, '').trim();
      a.addEventListener('click', function (e) {
        e.preventDefault();
        // Topic-hub pages show one section at a time via a global show(id) and keep
        // the others display:none. If this heading is currently hidden, reveal its
        // owning topic first, then scroll to it.
        var hidden = h.offsetParent === null || !!h.closest('[hidden]');
        var container = h.closest('.topic, .home, [data-topic-id]');
        if (hidden && typeof window.show === 'function' && container && container.id) {
          try { window.show(container.id, true); } catch (err) {}
          var doScroll = function () {
            var t = document.getElementById(h.id) || h;
            history.replaceState(null, '', '#' + h.id);
            if (t.offsetParent !== null) {
              t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
            }
          };
          if (window.requestAnimationFrame) {
            requestAnimationFrame(function () { setTimeout(doScroll, 80); });
          } else {
            setTimeout(doScroll, 100);
          }
        } else {
          history.replaceState(null, '', '#' + h.id);
          h.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        }
        // Auto-close on mobile after navigating
        if (window.matchMedia('(max-width: 900px)').matches) {
          panel.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
          toggle.classList.remove('is-active');
        }
      });
      li.appendChild(a);
      ul.appendChild(li);
    });
    panel.appendChild(ul);
    document.body.appendChild(panel);

    // Active-section highlighting via IntersectionObserver
    if (outlineObserver) { try { outlineObserver.disconnect(); } catch (e) {} }
    if ('IntersectionObserver' in window) {
      var visible = {};
      outlineObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          visible[en.target.id] = en.isIntersecting;
        });
        // Highlight the topmost currently-visible heading
        var firstVisible = headings.find(function (h) { return visible[h.id]; });
        var activeId = firstVisible ? firstVisible.id : null;
        ul.querySelectorAll('.po-link').forEach(function (link) {
          link.classList.toggle('is-active', link.dataset.target === activeId);
        });
      }, { rootMargin: '-80px 0px -70% 0px', threshold: [0, 1] });
      headings.forEach(function (h) { outlineObserver.observe(h); });
    }
  }

  /* ── Automatic copy buttons on code blocks ── */
  function initCodeCopy() {
    var blocks = document.querySelectorAll('pre > code');
    blocks.forEach(function (code) {
      var pre = code.parentElement;
      if (!pre || pre.dataset._copyAdded) return;
      // Skip if the page already provides its own copy button
      if (pre.querySelector('.copy-btn, .code-copy-btn')) {
        pre.dataset._copyAdded = '1';
        return;
      }
      pre.dataset._copyAdded = '1';
      // Ensure pre is positioned so the absolute button anchors correctly
      var cs = window.getComputedStyle(pre);
      if (cs.position === 'static') pre.style.position = 'relative';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'code-copy-btn';
      btn.setAttribute('aria-label', 'Copy code');
      btn.title = 'Copy code';
      btn.innerHTML =
        '<svg class="cc-icon-copy" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>' +
        '<svg class="cc-icon-check" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="5 12 10 17 19 7"/></svg>' +
        '<span class="cc-label">Copy</span>';
      btn.addEventListener('click', function () {
        var text = code.innerText || code.textContent || '';
        copyToClipboard(text).then(function () {
          btn.classList.add('is-copied');
          btn.querySelector('.cc-label').textContent = 'Copied';
          clearTimeout(btn._t);
          btn._t = setTimeout(function () {
            btn.classList.remove('is-copied');
            btn.querySelector('.cc-label').textContent = 'Copy';
          }, 1500);
        }).catch(function () {
          btn.querySelector('.cc-label').textContent = 'Err';
          setTimeout(function () { btn.querySelector('.cc-label').textContent = 'Copy'; }, 1500);
        });
      });
      pre.appendChild(btn);
    });
  }

  /* ── Brief highlight when arriving at a heading via deep link ── */
  function initFlashTarget() {
    var h = window.location.hash;
    if (!h || h.length < 2) return;
    var id;
    try { id = decodeURIComponent(h.slice(1)); } catch (e) { id = h.slice(1); }
    var el = document.getElementById(id);
    if (!el) return;
    // Only flash headings/topics; ignore other arbitrary targets
    var tag = el.tagName;
    if (tag !== 'H1' && tag !== 'H2' && tag !== 'H3' && tag !== 'H4' && !el.classList.contains('topic')) return;
    el.classList.remove('flash-target');
    // Re-trigger animation
    void el.offsetWidth;
    el.classList.add('flash-target');
    clearTimeout(initFlashTarget._t);
    initFlashTarget._t = setTimeout(function () { el.classList.remove('flash-target'); }, 2200);
  }

  /* ── External-link decoration + security ── */
  function initExternalLinks() {
    var here = window.location.hostname;
    var links = document.querySelectorAll('a[href^="http"]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      if (a.dataset._extProcessed) continue;
      var href = a.getAttribute('href') || '';
      var hostMatch = href.match(/^https?:\/\/([^\/?#]+)/i);
      if (!hostMatch) { a.dataset._extProcessed = '1'; continue; }
      var host = hostMatch[1].toLowerCase();
      // Skip same-site (or current host on localhost) and opt-outs
      if (host === here || host === 'patterniseverything.com' || host === 'www.patterniseverything.com') { a.dataset._extProcessed = '1'; continue; }
      if (a.classList.contains('no-ext-icon') || a.dataset.noExtIcon === '1') { a.dataset._extProcessed = '1'; continue; }
      // Skip if link contains a non-text node (image/svg/button) — don't pollute icons or CTAs with visible labels-only
      if (!a.textContent || !a.textContent.trim()) { a.dataset._extProcessed = '1'; continue; }
      // Ensure safety attrs on links opening in a new tab
      if (a.target === '_blank') {
        var rel = (a.getAttribute('rel') || '').toLowerCase();
        var parts = rel.split(/\s+/).filter(Boolean);
        if (parts.indexOf('noopener') === -1) parts.push('noopener');
        if (parts.indexOf('noreferrer') === -1) parts.push('noreferrer');
        a.setAttribute('rel', parts.join(' '));
      }
      // Inject icon (skip if author already provided one)
      if (!a.querySelector('.ext-icon')) {
        var ico = document.createElement('span');
        ico.className = 'ext-icon';
        ico.setAttribute('aria-hidden', 'true');
        // Compact NE arrow inside a square
        ico.innerHTML = '<svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9 L9 3"/><path d="M4.5 3 H9 V7.5"/></svg>';
        a.appendChild(ico);
      }
      // Accessible label for screen readers
      if (!a.hasAttribute('aria-label') && !a.querySelector('[aria-label]')) {
        var label = a.textContent.trim();
        a.setAttribute('aria-label', label + ' (opens in new window)');
      }
      a.dataset._extProcessed = '1';
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
