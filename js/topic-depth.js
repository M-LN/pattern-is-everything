/* ── Topic depth ──
   The content standard's sections under a topic's explanation: a worked
   example (with the data it was worked on), where the idea misleads, the
   code that computes it, and sources. Each collection's topics.js holds its
   own TOPIC_DEPTH entries and calls renderDepth from buildContent; this file
   only lays them out, so every collection reads the same.

   renderDepth({ id, example, dataHtml, fails: [], code, codeNote, sources: [], run })
   returns HTML, or '' for a topic with no entry. The strings are trusted
   markup written in the repo, not user input. With run ("<collection>/<topic>",
   a key into run/*.json) the code gets a Run button; js/code-run.js runs it. */
(function () {
  'use strict';
  /* When a topic was last checked against its sources (see /about/): the
     reviewed date on its TOPIC_DATA entry, shown as month and year. Each topic
     carries its own, so re-reviewing one topic dates only that topic;
     node scripts/reviews.mjs lists the ones due. */
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
                'August', 'September', 'October', 'November', 'December'];
  window.reviewedOn = function (id) {
    var t = typeof TOPIC_DATA !== 'undefined' && TOPIC_DATA.find(function (x) { return x.id === id; });
    var m = t && /^(\d{4})-(\d{2})-\d{2}$/.exec(t.reviewed || '');
    return m ? MONTHS[+m[2] - 1] + ' ' + m[1] : '';
  };

  /* "Report a mistake": a GitHub issue form (.github/ISSUE_TEMPLATE/correction.yml)
     with the topic's own page filled in. The page URL is built from the
     collection the topic is rendered in, so the pre-rendered pages carry the
     same link. scripts/build-guides.mjs and build-cases.py build the same URL. */
  var ISSUE_FORM = 'https://github.com/M-LN/pattern-is-everything/issues/new?template=correction.yml';
  window.reportLink = function (id) {
    var t = typeof TOPIC_DATA !== 'undefined' && TOPIC_DATA.find(function (x) { return x.id === id; });
    var page = 'https://patterniseverything.com' + location.pathname.replace(/index\.html$/, '') + id + '/';
    return '<a href="' + ISSUE_FORM + '&amp;title=' + encodeURIComponent('Correction: ' + (t ? t.title : id)) +
      '&amp;page=' + encodeURIComponent(page) + '" target="_blank" rel="noopener">Report a mistake</a>';
  };

  window.renderDepth = function (d) {
    if (!d) return '';
    var list = function (items) {
      return '<ul>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
    };
    return '<section class="depth">' +
      '<div class="depth-block"><div class="depth-title" role="heading" aria-level="3">Worked example</div><p>' + d.example + '</p>' + (d.dataHtml || '') + '</div>' +
      '<div class="depth-block"><div class="depth-title" role="heading" aria-level="3">Where it misleads</div>' + list(d.fails) + '</div>' +
      '<div class="depth-block"><div class="depth-title" role="heading" aria-level="3">In code</div>' +
        '<div class="code-block" tabindex="0"' + (d.run ? ' data-run="' + d.run + '"' : '') + '><pre>' + d.code + '</pre></div>' +
        (d.run ? '<div class="run-bar"><button type="button" class="run-btn">▶ Run</button>' +
          '<span class="run-hint">Python, in your browser. Edit the code and run it again.</span></div>' : '') +
        (d.codeNote ? '<p class="depth-note">' + d.codeNote + '</p>' : '') + '</div>' +
      '<div class="depth-block depth-sources"><div class="depth-title" role="heading" aria-level="3">Sources</div>' + list(d.sources) +
        (reviewedOn(d.id) ? '<p class="depth-note depth-reviewed">Last reviewed ' + reviewedOn(d.id) +
          ' · <a href="/about/#checked">How this site checks its content</a> · ' + reportLink(d.id) + '</p>' : '') + '</div>' +
    '</section>';
  };

  /* One code section per topic. Many topics also show a library example in
     their body (scikit-learn, statsmodels…), written before the depth
     sections existed. foldLibraryCode moves it under "In code", folded,
     after the runnable snippet. collection-reader.js calls it once the
     topics are built, so the pre-rendered pages carry the same layout. */
  window.foldLibraryCode = function (root) {
    var depths = (root || document).querySelectorAll('.depth');
    for (var i = 0; i < depths.length; i++) {
      var depth = depths[i];
      var topic = depth.closest('.topic') || depth.parentNode;
      var run = depth.querySelector('.code-block[data-run]');
      if (!topic || !run) continue;
      var olds = [], all = topic.querySelectorAll('.code-block');
      for (var k = 0; k < all.length; k++) if (!depth.contains(all[k])) olds.push(all[k]);
      if (!olds.length) continue;
      var det = document.createElement('details');
      det.className = 'code-alt';
      // The heading that stood over the code says best what it is; left where
      // it was, it would head nothing.
      var head = olds[0].previousElementSibling;
      if (!head || !/^H[34]$/.test(head.tagName)) head = null;
      det.innerHTML = '<summary>' + (head ? head.innerHTML : 'The same idea with a library') + '</summary>';
      if (head) head.remove();
      for (var j = 0; j < olds.length; j++) det.appendChild(olds[j]);
      run.closest('.depth-block').appendChild(det);
    }
  };

  /* One reading order for every topic: the idea, the picture, when to use it,
     then the depth sections. Some of the oldest topics also carry up to four
     blocks of working notes (steps, performance, data, a notebook snippet)
     that pushed the worked example a screen or two down. foldPractice puts
     those in one folded "In practice" section ahead of the sources, and
     "When to use this" ahead of the worked example. */
  window.foldPractice = function (root) {
    var topics = (root || document).querySelectorAll('.topic');
    for (var i = 0; i < topics.length; i++) {
      var topic = topics[i], depth = topic.querySelector('.depth');
      if (!depth) continue;
      var why = topic.querySelector('.why-matters');
      if (why) topic.insertBefore(why, depth);
      var notes = topic.querySelectorAll('.howto, .perf-insight, .dataset-card, .dev-export');
      if (!notes.length) continue;
      var det = document.createElement('details');
      det.className = 'depth-block in-practice';
      var has = { 'howto': 'steps', 'perf-insight': 'performance', 'dataset-card': 'data', 'dev-export': 'starter code' };
      var names = [];
      for (var k = 0; k < notes.length; k++) names.push(has[notes[k].classList[0]]);
      det.innerHTML = '<summary>In practice: ' + names.join(', ') + '</summary>';
      for (var n = 0; n < notes.length; n++) det.appendChild(notes[n]);
      depth.insertBefore(det, depth.querySelector('.depth-sources'));
    }
  };

  /* Where a topic leads: the paragraph on where the same idea turns up
     elsewhere closes the topic, under "Related topics". The list of topics
     that link here joins it there (js/connections.js in the readers,
     scripts/prerender.mjs on the topic's own page). */
  window.gatherRelated = function (root) {
    var bridges = (root || document).querySelectorAll('.topic .callout.bridge');
    for (var i = 0; i < bridges.length; i++) {
      var topic = bridges[i].closest('.topic');
      var sec = document.createElement('section');
      sec.className = 'topic-connections';
      sec.innerHTML = '<div class="depth-title" role="heading" aria-level="3">Related topics</div>';
      bridges[i].className = 'bridge';
      sec.appendChild(bridges[i]);
      topic.insertBefore(sec, topic.querySelector('.topic-nav'));
    }
  };

  /* Straight to a part: links under the topic's one-line idea to the parts
     people come back for, in the order they stand on the page. */
  var PARTS = {
    'When to use this': 'When to use', 'Worked example': 'Example', 'Where it misleads': 'Where it misleads',
    'In code': 'Code', 'Sources': 'Sources', 'Check yourself': 'Check yourself'
  };
  window.linkParts = function (root) {
    var topics = (root || document).querySelectorAll('.topic');
    for (var i = 0; i < topics.length; i++) {
      var topic = topics[i], header = topic.querySelector('.topic-header'), links = '';
      var heads = topic.querySelectorAll('.why-matters-title, .depth-title');
      for (var k = 0; k < heads.length; k++) {
        var name = PARTS[heads[k].textContent.trim()];
        if (!name) continue;
        heads[k].id = topic.id + '-' + name.toLowerCase().replace(/ /g, '-');
        links += '<a href="#' + heads[k].id + '">' + name + '</a>';
      }
      if (!links || !header) continue;
      var row = document.createElement('div');
      row.className = 'topic-jump';
      row.setAttribute('role', 'navigation');
      row.setAttribute('aria-label', 'Parts of this topic');
      row.innerHTML = links;
      header.after(row);
    }
  };
})();
