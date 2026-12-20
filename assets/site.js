/* WorldPeople — shared mobile helpers (2026-12-20)
   1) Mobile menu: .nav-toggle opens/closes .site-header.nav-open (panel is CSS-driven).
   2) Tables: copies the <thead> labels onto each <td data-label> so the mobile CSS
      can stack wide tables as readable cards instead of horizontal scrolling.
   Loaded with `defer`; does nothing on desktop besides preparing data-label. */
(function () {
  'use strict';

  /* ---------- 1) mobile menu toggle ---------- */
  function setupNav() {
    var hdr = document.querySelector('.site-header');
    var btn = hdr ? hdr.querySelector('.nav-toggle') : null;
    if (!hdr || !btn || btn.dataset.wpNavBound) return;
    btn.dataset.wpNavBound = '1';
    var setOpen = function (open) {
      hdr.classList.toggle('nav-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    btn.addEventListener('click', function () { setOpen(!hdr.classList.contains('nav-open')); });
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && hdr.classList.contains('nav-open')) { setOpen(false); btn.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (hdr.classList.contains('nav-open') && !hdr.contains(e.target)) setOpen(false);
    });
    hdr.querySelectorAll('.site-nav a').forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 860 && hdr.classList.contains('nav-open')) setOpen(false);
    });
  }

  /* ---------- 2) table labels for the stacked-card layout ---------- */
  function markTables() {
    document.querySelectorAll('.table-wrap table').forEach(function (t) {
      if (t.classList.contains('js-stack')) return;
      var heads = t.tHead ? Array.prototype.map.call(t.tHead.querySelectorAll('th'), function (th) {
        return (th.textContent || '').replace(/\s+/g, ' ').trim();
      }) : [];
      if (!heads.length || !t.tBodies.length) return;
      Array.prototype.forEach.call(t.tBodies[0].rows, function (tr) {
        Array.prototype.forEach.call(tr.cells, function (td, i) {
          if (i > 0 && heads[i] && !td.hasAttribute('data-label')) td.setAttribute('data-label', heads[i]);
        });
      });
      t.classList.add('js-stack');
      t.classList.add('life-table-stack');
      if (t.parentElement) t.parentElement.classList.add('js-stack');
    });
  }

  function run() { setupNav(); markTables(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
