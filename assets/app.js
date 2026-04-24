/* ============================================================
   Sri Rudram — page behavior
   - Script switching (Devanagari, Tamil, Telugu, Kannada,
     Malayalam, IAST) using sanscript.js
   - Meaning-language switching (English, Hindi, Tamil, Telugu)
   - Accordion: expand-all / collapse-all + deep-link auto-open
   - Preferences persisted in localStorage when available
   ============================================================ */
(function () {
  'use strict';

  var SCRIPT_KEY = 'rudram.script';
  var LANG_KEY   = 'rudram.lang';
  var DEFAULT_SCRIPT = 'devanagari';
  var DEFAULT_LANG   = 'en';

  // -------- Storage helpers (safe; localStorage may be unavailable) --------
  function safeGet(k, fallback) {
    try { var v = localStorage.getItem(k); return v || fallback; }
    catch (_) { return fallback; }
  }
  function safeSet(k, v) {
    try { localStorage.setItem(k, v); } catch (_) {}
  }

  // -------- Transliteration --------
  function transliterate(text, toScript) {
    if (toScript === 'devanagari') return text;
    if (typeof Sanscript === 'undefined') return text; // CDN failed; keep source
    try { return Sanscript.t(text, 'devanagari', toScript); }
    catch (_) { return text; }
  }

  // -------- Apply chosen Sanskrit script across the page --------
  function applyScript(script) {
    document.body.className = document.body.className
      .replace(/\bscript-\w+\b/g, '').trim();
    document.body.classList.add('script-' + script);

    var nodes = document.querySelectorAll('.tx-sanskrit');
    nodes.forEach(function (el) {
      var src = el.getAttribute('data-deva');
      if (!src) return;
      // Preserve <br> and other markup if present in source by splitting on \n
      var html = transliterate(src, script);
      // The source attribute contains a single line; we re-add line breaks
      // for verses by detecting "।" and "॥" markers and adding <br>.
      // For multi-line verses we keep the original layout from the HTML
      // by only updating textContent if the element was originally text.
      // Simpler: just set textContent for inline lines, and innerHTML for
      // multi-line where we manually insert a break after each pāda.
      if (src.indexOf('।') >= 0 || src.indexOf('॥') >= 0) {
        // Insert <br> after every pāda. IMPORTANT: match || / ॥ first
        // so the single-danda regex doesn't split them in half.
        var formatted = html
          .replace(/\s*\|\|\s*/g, ' ||')      // IAST double danda — no break (verse end)
          .replace(/\s*॥\s*/g, ' ॥')           // Sanskrit double danda — no break
          .replace(/\s*\|\s*/g, ' |<br>')     // IAST single danda
          .replace(/\s*।\s*/g, ' ।<br>');     // Sanskrit single danda
        el.innerHTML = formatted;
      } else {
        el.textContent = html;
      }
    });

    // Update word-table Sanskrit cells (if any present, regenerate words)
    rebuildWordTables();
  }

  // -------- Apply chosen meaning language --------
  function applyLang(lang) {
    document.body.className = document.body.className
      .replace(/\blang-\w+\b/g, '').trim();
    document.body.classList.add('lang-' + lang);

    // Verse-level meanings
    var data = window.RUDRAM_NAMAKAM || window.RUDRAM_CHAMAKAM;
    if (!data) return;

    document.querySelectorAll('[data-meaning-key]').forEach(function (el) {
      var key = el.getAttribute('data-meaning-key');
      var pack = data.meanings && data.meanings[key];
      if (pack && pack[lang]) {
        el.innerHTML = pack[lang];
      } else if (pack && pack.en) {
        el.innerHTML = pack.en;
      }
    });

    // Column headings
    if (data.columns && data.columns[lang]) {
      var c = data.columns[lang];
      document.querySelectorAll('.word-table thead th').forEach(function (th, i) {
        if (i === 0) th.textContent = c.sanskrit;
        else if (i === 1) th.textContent = c.translit;
        else if (i === 2) th.textContent = c.meaning;
      });
    }

    rebuildWordTables();
  }

  // -------- Rebuild word tables for current script + lang --------
  function rebuildWordTables() {
    var data = window.RUDRAM_NAMAKAM || window.RUDRAM_CHAMAKAM;
    if (!data || !data.words) return;

    var lang   = currentLang();
    var script = currentScript();

    document.querySelectorAll('tbody[data-words]').forEach(function (tbody) {
      var key = tbody.getAttribute('data-words');
      var rows = data.words[key];
      if (!rows) return;
      tbody.innerHTML = '';
      rows.forEach(function (w) {
        var tr = document.createElement('tr');
        var sanskritCell = transliterate(w.deva, script);
        var meaningCell = w[lang] || w.en || '';
        tr.innerHTML =
          '<td class="tx-sanskrit">' + escapeHtml(sanskritCell) + '</td>' +
          '<td>' + escapeHtml(w.iast) + '</td>' +
          '<td class="tx-meaning">' + escapeHtml(meaningCell) + '</td>';
        tbody.appendChild(tr);
      });
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // -------- State accessors --------
  function currentScript() {
    var btn = document.querySelector('[data-group="script"] .lang-pill.active');
    return btn ? btn.getAttribute('data-value') : DEFAULT_SCRIPT;
  }
  function currentLang() {
    var btn = document.querySelector('[data-group="lang"] .lang-pill.active');
    return btn ? btn.getAttribute('data-value') : DEFAULT_LANG;
  }

  // -------- Pill toggle handlers --------
  function wirePills() {
    document.querySelectorAll('.lang-pills').forEach(function (group) {
      var groupName = group.getAttribute('data-group');
      group.addEventListener('click', function (e) {
        var btn = e.target.closest('.lang-pill');
        if (!btn || btn.classList.contains('active')) return;
        group.querySelectorAll('.lang-pill').forEach(function (b) {
          b.classList.remove('active');
        });
        btn.classList.add('active');
        var val = btn.getAttribute('data-value');
        if (groupName === 'script') {
          safeSet(SCRIPT_KEY, val);
          applyScript(val);
        } else if (groupName === 'lang') {
          safeSet(LANG_KEY, val);
          applyLang(val);
        }
      });
    });
  }

  // -------- Restore saved preferences --------
  function restorePrefs() {
    var savedScript = safeGet(SCRIPT_KEY, DEFAULT_SCRIPT);
    var savedLang   = safeGet(LANG_KEY,   DEFAULT_LANG);

    var sBtn = document.querySelector('[data-group="script"] .lang-pill[data-value="' + savedScript + '"]');
    if (sBtn) {
      document.querySelectorAll('[data-group="script"] .lang-pill').forEach(function (b) { b.classList.remove('active'); });
      sBtn.classList.add('active');
    }
    var lBtn = document.querySelector('[data-group="lang"] .lang-pill[data-value="' + savedLang + '"]');
    if (lBtn) {
      document.querySelectorAll('[data-group="lang"] .lang-pill').forEach(function (b) { b.classList.remove('active'); });
      lBtn.classList.add('active');
    }
  }

  // -------- Expand all / Collapse all --------
  function wireAccordionControls() {
    var expandBtn = document.getElementById('expandAll');
    var collapseBtn = document.getElementById('collapseAll');
    if (expandBtn) {
      expandBtn.addEventListener('click', function () {
        document.querySelectorAll('details.accordion-row').forEach(function (d) { d.open = true; });
      });
    }
    if (collapseBtn) {
      collapseBtn.addEventListener('click', function () {
        document.querySelectorAll('details.accordion-row').forEach(function (d) { d.open = false; });
      });
    }
  }

  // -------- Auto-open & scroll to anchored anuvaka --------
  function handleHashOpen() {
    if (!location.hash) return;
    var target = document.querySelector(location.hash);
    if (target && target.matches('details.accordion-row')) {
      target.open = true;
      // Scroll into view after layout settles
      setTimeout(function () { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 100);
    }
  }

  // -------- Init --------
  function init() {
    restorePrefs();
    wirePills();
    wireAccordionControls();
    applyScript(currentScript());
    applyLang(currentLang());
    handleHashOpen();
    window.addEventListener('hashchange', handleHashOpen);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
