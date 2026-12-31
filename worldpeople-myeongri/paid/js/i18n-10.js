/* ============================================================================
 * 월드피플 명리원 — 10개 언어 런타임 (한국어 · English · ไทย · Tiếng Việt ·
 *   Bahasa Indonesia · 中文 · 日本語 · नेपाली · ខ្មែរ · Oʻzbek)
 *  · 번역 사전: js/i18n/{code}.js → window.WP10_T[code]
 *  · 언어 선택: URL ?lang=code > localStorage('wp-lang') > ko
 * ==========================================================================*/
(function (global) {
  'use strict';

  var LANGS = [
    { code: 'ko', native: '한국어',          short: '한국어',   htmlLang: 'ko' },
    { code: 'en', native: 'English',         short: 'English',  htmlLang: 'en' },
    { code: 'th', native: 'ไทย',             short: 'ไทย',      htmlLang: 'th' },
    { code: 'vi', native: 'Tiếng Việt',      short: 'Tiếng Việt', htmlLang: 'vi' },
    { code: 'id', native: 'Bahasa Indonesia', short: 'Indonesia', htmlLang: 'id' },
    { code: 'zh', native: '中文',             short: '中文',     htmlLang: 'zh-CN' },
    { code: 'ja', native: '日本語',           short: '日本語',   htmlLang: 'ja' },
    { code: 'ne', native: 'नेपाली',          short: 'नेपाली',   htmlLang: 'ne' },
    { code: 'km', native: 'ខ្មែរ',            short: 'ខ្មែរ',    htmlLang: 'km' },
    { code: 'uz', native: 'Oʻzbek',          short: 'Oʻzbek',   htmlLang: 'uz' }
  ];

  var CODES = LANGS.map(function (l) { return l.code; });

  function T(lang) {
    var store = global.WP10_T || {};
    return store[lang] || store.ko || {};
  }

  /* t(lang, key, vars) — {name} 자리표시자 치환. 없으면 ko → 키 그대로 */
  function t(lang, key, vars) {
    var dict = T(lang);
    var v = dict[key];
    if (v == null) v = T('ko')[key];
    if (v == null) return key;
    if (!vars) return v;
    return String(v).replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m;
    });
  }

  function has(lang) { return CODES.indexOf(lang) >= 0; }

  function detect() {
    var q = '';
    try { q = (new URLSearchParams(global.location.search).get('lang') || '').toLowerCase(); } catch (e) {}
    if (has(q)) return q;
    var saved = null;
    try { saved = global.localStorage.getItem('wp-lang'); } catch (e2) {}
    if (saved && has(saved)) return saved;
    return 'ko';
  }

  function remember(lang) {
    try { global.localStorage.setItem('wp-lang', lang); } catch (e) {}
  }

  function langMeta(lang) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === lang) return LANGS[i];
    return LANGS[0];
  }

  global.WP10 = {
    LANGS: LANGS,
    CODES: CODES,
    T: T,
    t: t,
    has: has,
    detect: detect,
    remember: remember,
    langMeta: langMeta
  };
})(window);
