/* ── Search ──
   The matching behind the search box (the box itself is in ui-enhance.js).
   Loaded with the index the first time someone searches.

     var find = ppSearch(entries, common);   // [{ t, cat, path, kw, w, q }, …], 'data model …'
     find('gradiant descent')           // { hits: [entry, …], fixed: 'gradient descent' }

   How a query is matched:
   - It is split into words. "is", "my", "how" and the like are ignored.
   - A word counts where it is a whole word, or the start of one, so results
     narrow while typing. Letters scattered through a text are not a match.
   - Title beats keywords, keywords beat the topic's text (w).
   - A rare word counts for more than a common one. Words in most topics
     (common) are not in w, so a topic is not marked down for lacking one.
   - An entry's questions (q, from scripts/asks.mjs) are what people ask when
     they do not know its name. The closer the query is to one of them, the
     higher the entry comes; that is the only place where "how" and "my" count.
   - A word found nowhere is taken as a typo and corrected to the nearest
     word the site uses; `fixed` then says what was searched for.
   scripts/search-test.mjs holds the queries that must keep working. */
(function (root) {
  'use strict';

  var TITLE = 10, KEYWORD = 6, ASK = 4, CATEGORY = 2, TEXT = 1.5, QUESTION = 60;
  var STOP = {};
  'a an the is are was be of in on at to for from and or if my your i we you it its this that do does did can should how what why when who with about vs between know tell explain up me our us they them their these those there so than then have has had was were will would could am im dont not'
    .split(' ').forEach(function (w) { STOP[w] = 1; });

  function clean(s) {
    s = String(s).toLowerCase();
    if (s.normalize) s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    return s.replace(/['’]/g, '').replace(/\b([a-z])\/([a-z])\b/g, '$1$2').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  // Plural and singular are the same word.
  function stem(w) {
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (w.length > 3 && /[^sui]s$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function words(s) {
    var c = clean(s);
    return c ? c.split(' ').map(stem) : [];
  }
  function unique(list) { return list.filter(function (w, i) { return list.indexOf(w) === i; }); }
  // "N-BEATS" is also findable as "nbeats", "p-value" as "pvalue".
  function joined(s) {
    return (String(s).match(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g) || []).map(function (w) { return stem(clean(w.replace(/-/g, ''))); });
  }

  // Edits between two words (insert, delete, replace, swap), up to `max`.
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var before = [], prev = [], row = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      row = [i];
      var low = i;
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
        if (row[j] < low) low = row[j];
      }
      if (low > max) return max + 1;
      before = prev; prev = row;
    }
    return prev[b.length];
  }

  root.ppSearch = function (entries, common) {
    var everywhere = {};
    words(common || '').forEach(function (w) { everywhere[w] = 1; });
    var vocab = Object.create(null);            // word -> { entry number: weight }
    var titles = [], phrases = [], asked = [], told = [];
    entries.forEach(function (e, n) {
      var put = function (list, weight) {
        for (var i = 0; i < list.length; i++) {
          var at = vocab[list[i]] || (vocab[list[i]] = Object.create(null));
          if (!(at[n] >= weight)) at[n] = weight;
        }
      };
      var id = (e.path.split('#')[1] || '').replace(/^(essay|sec)-/, '');
      put(words(e.t).concat(joined(e.t)), TITLE);
      put(words(id), TITLE * 0.8);
      put(words(e.kw || '').concat(joined(e.kw || '')), KEYWORD);
      put(words(e.cat || ''), CATEGORY);
      put(words(e.w || ''), TEXT);
      (e.q || []).forEach(function (q) {
        var list = words(q);
        put(list.filter(function (w) { return !STOP[w]; }), ASK);
        asked.push({ n: n, words: unique(list) });
      });
      told[n] = ' ' + words((e.q || []).join(' ')).join(' ') + ' ';
      titles[n] = words(e.t).join(' ');
      phrases[n] = ' ' + titles[n] + ' | ' + words(id).join(' ') + ' | ' + words(e.kw || '').join(' ') + ' ';
    });
    var all = Object.keys(vocab);

    // How much a word says about which question it is: "the" next to nothing.
    var times = Object.create(null);
    asked.forEach(function (a) { a.words.forEach(function (w) { times[w] = (times[w] || 0) + 1; }); });
    function says(w) { return Math.log(1 + asked.length / (1 + (times[w] || 0))) * (STOP[w] ? 0.5 : 1); }
    function sum(list) { return list.reduce(function (s, w) { return s + says(w); }, 0); }
    asked.forEach(function (a) { a.sum = sum(a.words); });

    // Per entry: how close its nearest question is to the query, 0 to 1.
    function closeness(query) {
      var near = Object.create(null), list = unique(query), whole = sum(list);
      asked.forEach(function (a) {
        var shared = sum(list.filter(function (q) {
          return a.words.some(function (w) { return w === q || (q.length > 3 && w.lastIndexOf(q, 0) === 0); });
        }));
        var c = 2 * shared / (whole + a.sum);
        if (!(near[a.n] >= c)) near[a.n] = c;
      });
      return near;
    }

    // Entries that contain a word of the query, with the best place it is in.
    function lookup(q) {
      var hits = Object.create(null), found = false;
      for (var i = 0; i < all.length; i++) {
        var w = all[i], m = 0;
        if (w === q) m = 1;
        else if (w.lastIndexOf(q, 0) === 0) m = 0.75;                                                   // overfit → overfitting
        else if (w.length > 4 && q.length - w.length < 5 && q.lastIndexOf(w, 0) === 0) m = 0.6;         // deployment → deploy
        if (!m) continue;
        for (var n in vocab[w]) {
          var weight = vocab[w][n];
          if (weight === TEXT && m < 1 && q.length < 4) continue;    // "co" is not a reason to list a topic
          found = true;
          if (!(hits[n] >= m * weight)) hits[n] = m * weight;
        }
      }
      return found ? hits : null;
    }

    function correct(q) {
      if (q.length < 4) return null;
      var max = q.length < 8 ? 1 : 2, best = null, bestScore = Infinity;
      for (var i = 0; i < all.length; i++) {
        var w = all[i];
        if (w.length < 4) continue;
        var d = distance(q, w, max);
        if (d > max) continue;
        var weight = 0;
        for (var n in vocab[w]) if (vocab[w][n] > weight) weight = vocab[w][n];
        // Fewest edits first; then the same first letter; then words used in titles.
        var s = d * 10 + (w[0] === q[0] ? 0 : 6) - weight / 4;
        if (s < bestScore) { bestScore = s; best = w; }
      }
      return best;
    }

    return function (query) {
      var typed = words(query);
      var use = typed.filter(function (w) { return !STOP[w]; });
      if (!use.length) use = typed;
      if (!use.length) return { hits: [], fixed: null };

      var near = typed.length > 1 ? closeness(typed) : {};
      var fixed = false, terms = [];
      use = use.map(function (w) {
        var hits = lookup(w);
        if (!hits && !everywhere[w]) {
          var c = correct(w);
          if (c) { fixed = true; w = c; hits = lookup(w); }
        }
        if (hits) terms.push({ hits: hits, common: everywhere[w], rare: (everywhere[w] ? 0.4 : 1) * (1 + Math.log(entries.length / Object.keys(hits).length) / 3) });
        return w;
      });
      if (!terms.length) return { hits: [], fixed: null };

      // Per entry: the points its words give, and how much of the query it
      // answers. A mention in the text answers less than a title does.
      var scores = Object.create(null), covered = Object.create(null);
      terms.forEach(function (t) { for (var n in t.hits) { scores[n] = 0; covered[n] = 0; } });
      for (var q in near) if (near[q] > 0.4 && !(q in scores)) scores[q] = covered[q] = 0;
      for (var n in scores) {
        terms.forEach(function (t) {
          var hit = t.hits[n];
          if (hit) scores[n] += hit * t.rare;
          covered[n] += hit ? (hit > TEXT ? 1 : 0.7) : t.common ? 0.6 : 0;
        });
      }

      var phrase = use.join(' ');
      var list = Object.keys(scores).map(function (n) {
        var e = entries[n], share = covered[n] / terms.length;
        var s = scores[n] * share * share;
        if (titles[n] === phrase) s += 30;
        else if (titles[n].lastIndexOf(phrase, 0) === 0) s += 14;
        else if (phrases[n].indexOf(' ' + phrase + ' ') !== -1) s += 8;
        s += QUESTION * Math.pow(near[n] || 0, 3);
        // Of two titles with the word in, the shorter one is more about it.
        var title = titles[n].split(' ');
        s += 4 * use.filter(function (w) { return title.some(function (t) { return t.lastIndexOf(w, 0) === 0; }); }).length / Math.max(use.length, title.length);
        // Among equals, the one whose questions use the word.
        if (use.some(function (w) { return told[n].indexOf(' ' + w + ' ') !== -1; })) s += 1;
        return { e: e, s: s * (e.boost || 1), share: share };
      }).sort(function (a, b) { return b.s - a.s || a.e.t.length - b.e.t.length; });

      // Stop where the results stop being about the query.
      var top = list[0].s, full = list.some(function (r) { return r.share > 0.99; });
      var about = list.filter(function (r) { return r.s >= top * 0.3 && (!full || r.share > 0.6 || r.s >= top * 0.5); });
      // A name ("random forest") can fit one entry so well that nothing else is
      // near it. Then the next few that have most of its words come after it.
      // Only for a name, one that a title or keyword holds as typed: what
      // follows a question merely shares an everyday word with it.
      var name = phrases.some(function (p) { return p.indexOf(' ' + phrase + ' ') !== -1; });
      if (name) list.forEach(function (r) { if (about.length < 4 && r.share > 0.6 && about.indexOf(r) < 0) about.push(r); });
      return {
        hits: about.slice(0, 12).map(function (r) { return r.e; }),
        fixed: fixed ? phrase : null
      };
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
