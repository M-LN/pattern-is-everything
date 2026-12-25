/* ── Learning paths ──
   The four routes on /start/. A link into a path carries ?lp=<path>&lstep=<n>;
   the page it opens shows a small bar with the step and the way to the next
   one, and /start/ ticks off the steps already opened. Progress is kept in
   localStorage and never leaves the device. */
(function() {
  const PATHS = {
    'start-ml-foundations': {
      title: 'The basics of machine learning',
      start: '/start/#start-ml-foundations',
      steps: [
        ['Know your data', '/stats/?lp=start-ml-foundations&lstep=1#distribution-shape'],
        ['How models learn', '/ml-math/?lp=start-ml-foundations&lstep=2#gradient'],
        ['Is the model any good?', '/stats/?lp=start-ml-foundations&lstep=3#confusion-matrix'],
        ['Test it honestly', '/stats/?lp=start-ml-foundations&lstep=4#cross-validation']
      ]
    },
    'start-real-data-workflow': {
      title: 'A first model on real data',
      start: '/start/#start-real-data-workflow',
      steps: [
        ['House prices in California', '/cases/housing-regression/?lp=start-real-data-workflow&lstep=1'],
        ['Bias and variance', '/ml-math/?lp=start-real-data-workflow&lstep=2#bias-variance'],
        ['Regularization', '/ml-math/?lp=start-real-data-workflow&lstep=3#regularization'],
        ['Run it yourself', '/lite/lab/?path=case-housing-regression.ipynb&lp=start-real-data-workflow&lstep=4']
      ]
    },
    'start-time-series-drift': {
      title: 'Time series and drift',
      start: '/start/#start-time-series-drift',
      steps: [
        ['Stationarity', '/timeseries/?lp=start-time-series-drift&lstep=1#stationarity'],
        ['Walk-forward validation', '/timeseries/?lp=start-time-series-drift&lstep=2#cross-validation-ts'],
        ['Data drift', '/stats/?lp=start-time-series-drift&lstep=3#data-drift'],
        ['One household’s electricity', '/cases/energy-forecast/?lp=start-time-series-drift&lstep=4']
      ]
    },
    'start-market-evidence': {
      title: 'Weighing market evidence',
      start: '/start/#start-market-evidence',
      steps: [
        ['SHAP values', '/stats/?lp=start-market-evidence&lstep=1#shap-values'],
        ['What kind of evidence', '/markets/?lp=start-market-evidence&lstep=2'],
        ['Test an indicator', '/markets/indicators/?lp=start-market-evidence&lstep=3#rsi'],
        ['The 200-day rule', '/cases/market-backtest/?lp=start-market-evidence&lstep=4']
      ]
    }
  };
  const STORAGE_PREFIX = 'patternPortal.learningPathProgress.';

  function html(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    }[char]));
  }

  function storageKey(pathId) {
    return STORAGE_PREFIX + pathId;
  }

  function readProgress(pathId) {
    try {
      const values = JSON.parse(localStorage.getItem(storageKey(pathId)) || '[]');
      return new Set(Array.isArray(values) ? values.map(Number).filter(Boolean) : []);
    } catch (error) {
      return new Set();
    }
  }

  function saveProgress(pathId, progress) {
    try {
      localStorage.setItem(storageKey(pathId), JSON.stringify(Array.from(progress).sort((a, b) => a - b)));
    } catch (error) {}
  }

  function markStep(pathId, stepNumber) {
    const progress = readProgress(pathId);
    progress.add(stepNumber);
    saveProgress(pathId, progress);
    return progress;
  }

  function progressCount(path, progress) {
    return path.steps.filter((_, stepIndex) => progress.has(stepIndex + 1)).length;
  }

  function progressFromUrl(href) {
    try {
      const url = new URL(href, window.location.href);
      const pathId = url.searchParams.get('lp');
      const stepNumber = Number(url.searchParams.get('lstep'));
      if (!pathId || !PATHS[pathId] || !stepNumber) return null;
      return { pathId, stepNumber };
    } catch (error) {
      return null;
    }
  }

  function markLiteStepOnClick(event) {
    const link = event.target.closest('a[href]');
    if (!link || !link.href.includes('/lite/')) return;
    const progress = progressFromUrl(link.href);
    if (progress) markStep(progress.pathId, progress.stepNumber);
  }

  /* /start/: tick the steps already opened, and say how far along a path is
     once it has been started. */
  function renderOverviewProgress() {
    Object.entries(PATHS).forEach(([pathId, path]) => {
      const container = document.getElementById(pathId);
      if (!container) return;
      const progress = readProgress(pathId);
      const done = progressCount(path, progress);
      container.querySelectorAll('a[href]').forEach(link => {
        const step = progressFromUrl(link.href);
        if (step && step.pathId === pathId && progress.has(step.stepNumber)) link.classList.add('is-seen');
      });
      const meta = container.querySelector('.path-meta');
      if (done && meta) meta.textContent += ` · ${done} of ${path.steps.length} done`;
    });
  }

  function injectStyles() {
    if (document.getElementById('learning-path-style')) return;
    const style = document.createElement('style');
    style.id = 'learning-path-style';
    style.textContent = `
      .learning-path-bar {
        position: fixed;
        left: 50%;
        bottom: 18px;
        transform: translateX(-50%);
        width: min(720px, calc(100vw - 24px));
        z-index: 224;
        display: flex;
        gap: 8px 16px;
        align-items: center;
        padding: 10px 10px 10px 18px;
        border: 1px solid var(--border2);
        border-radius: 12px;
        background: var(--surface);
        box-shadow: var(--shadow-lg);
        font: 400 14px/1.4 var(--sans);
      }
      .learning-path-title { flex: 1; min-width: 0; color: var(--text); font-weight: 600; }
      .learning-path-title span { display: block; color: var(--muted); font-size: 13px; font-weight: 400; }
      .learning-path-title i { font-style: normal; }
      .learning-path-bar a {
        min-height: 44px;
        display: inline-flex;
        align-items: center;
        padding: 0 14px;
        border-radius: 8px;
        color: var(--muted);
        text-decoration: none;
      }
      .learning-path-bar a:hover { color: var(--accent); }
      .learning-path-bar a.learning-path-next { background: var(--accent-strong, #2a44b8); color: #fff; font-weight: 600; }
      .learning-path-bar a.learning-path-next:hover { color: #fff; filter: brightness(1.08); }
      @media (max-width: 720px) {
        .learning-path-bar { bottom: 10px; padding-left: 14px; }
        .learning-path-bar :is(.learning-path-all, .learning-path-title i) { display: none; }
        body.has-reader-bar:not(.hub-home) .learning-path-bar { bottom: calc(70px + env(safe-area-inset-bottom, 0px)); }
        body.has-reader-bar:not(.hub-home):has(.learning-path-bar) { padding-bottom: 150px; }
      }
    `;
    document.head.appendChild(style);
  }

  function renderBar() {
    const params = new URLSearchParams(window.location.search);
    const pathId = params.get('lp');
    if (!pathId || !PATHS[pathId]) return;

    const path = PATHS[pathId];
    const stepNumber = Math.max(1, Math.min(path.steps.length, Number(params.get('lstep')) || 1));
    const next = path.steps[stepNumber];
    markStep(pathId, stepNumber);

    injectStyles();
    const bar = document.createElement('aside');
    bar.className = 'learning-path-bar';
    bar.setAttribute('aria-label', 'Learning path');
    bar.innerHTML = `
      <div class="learning-path-title"><span>Step ${stepNumber} of ${path.steps.length}<i> · ${html(path.title)}</i></span>${html(path.steps[stepNumber - 1][0])}</div>
      <a class="learning-path-all" href="${html(path.start)}">All steps</a>
      <a class="learning-path-next" href="${html(next ? next[1] : path.start)}">${next ? 'Next step' : 'Finish'}</a>
    `;
    document.body.appendChild(bar);
  }

  function scrollToHashAfterRender() {
    // The collection readers place the page themselves, at the spot the reader
    // left on a reload; scrolling to the hash here would undo that.
    if (!window.location.hash || window.readerOwnsHash) return;
    const id = window.location.hash.slice(1);
    setTimeout(() => {
      const target = document.getElementById(id);
      if (target) target.scrollIntoView({ block: 'start' });
    }, 180);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      renderBar();
      renderOverviewProgress();
      document.addEventListener('click', markLiteStepOnClick);
      scrollToHashAfterRender();
    });
  } else {
    renderBar();
    renderOverviewProgress();
    document.addEventListener('click', markLiteStepOnClick);
    scrollToHashAfterRender();
  }
})();
