/* ============================================================================
 * 월드피플 명리원 — 2027 정미년 유료 사주·운세 (프론트 동작)
 *  · 생년월일시 → 브라우저 안에서 만세력(사주 네 기둥) 계산 (SajuEngine)
 *  · 음력 → 양력 변환 (KASI 음력표, 1900~2049)
 *  · 무료 맛보기: 1월(한 달)만 공개 · 2~12월 잠금 (날짜와 무관하게 고정)
 *  · 10개 언어 전환 (js/i18n/*.js + js/i18n-10.js)
 *  · 결제 모달: 국내(충전 머니 ?need= / 계좌이체 → GAS inquiry_send) · 해외(Payhip USD)
 * ==========================================================================*/
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var CFG = window.WP_SAJU_CONFIG || {};
  var I18N = window.WP10;
  var lang = I18N.detect();

  /* ========================= GA4 퍼널 추적 + 유입(utm·referrer) ========================= */
  /*  · gtag.js 는 index.html <head> 에서 로드(G-848H20S2TC, worldpeople365.com 과 동일 ID)
   *  · 이벤트: saju_landing / saju_lang_switch / saju_free_result / saju_modal_open /
   *            saju_tab_kr / saju_tab_global / saju_wallet_click / saju_bank_submit /
   *            saju_payhip_click / saju_order_complete (+ saju_order_fail)
   *  · 모든 이벤트에 utm_* · referrer · landing_page · page_lang 를 자동으로 붙인다.
   *  · 생년월일 등 개인정보는 GA4 로 보내지 않는다. */
  var ATTR_KEY = 'wp-saju-attr';
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'];
  function readUtm() {
    var out = {};
    try {
      var q = new URLSearchParams(location.search);
      UTM_KEYS.forEach(function (k) { var v = q.get(k); if (v) out[k] = String(v).slice(0, 120); });
    } catch (e) {}
    return out;
  }
  var attr = (function () {
    var fresh = readUtm();
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(ATTR_KEY) || 'null'); } catch (e) {}
    if (Object.keys(fresh).length) {
      saved = Object.assign({}, saved || {}, fresh, {
        referrer: document.referrer || '',
        landing: location.pathname + location.search,
        ts: Date.now()
      });
      try { sessionStorage.setItem(ATTR_KEY, JSON.stringify(saved)); } catch (e2) {}
      return saved;
    }
    if (saved) return saved;
    return { referrer: document.referrer || '', landing: location.pathname + location.search };
  })();
  function attrParams() {
    var p = {};
    UTM_KEYS.forEach(function (k) { if (attr[k]) p[k] = attr[k]; });
    p.referrer = attr.referrer || '(direct)';
    p.landing_page = attr.landing || location.pathname;
    return p;
  }
  function track(name, params) {
    var p = attrParams();
    if (params) Object.keys(params).forEach(function (k) {
      if (params[k] !== undefined && params[k] !== null) p[k] = params[k];
    });
    p.page_lang = lang;
    p.page_location = location.href;
    try { if (typeof window.gtag === 'function') window.gtag('event', name, p); } catch (e) {}
    try { (window.__wpsajuEvents = window.__wpsajuEvents || []).push({ name: name, params: p, ts: Date.now() }); } catch (e2) {}
  }

  function t(key, vars) { return I18N.t(lang, key, vars); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ------------------------- 날짜: JDN · 음력 변환 ------------------------- */
  function gregToJDN(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var y2 = y + 4800 - a;
    var m2 = m + 12 * a - 3;
    return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 +
      Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
  }
  function jdnToGreg(j) {
    var a = j + 32044;
    var b = Math.floor((4 * a + 3) / 146097);
    var c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461);
    var e = c - Math.floor(1461 * d / 4);
    var m = Math.floor((5 * e + 2) / 153);
    return {
      year: 100 * b + d - 4800 + Math.floor(m / 10),
      month: m + 3 - 12 * Math.floor(m / 10),
      day: e - Math.floor((153 * m + 2) / 5) + 1
    };
  }
  // 음력 → 양력. 실패 시 { error: 'range' | 'leap' } 반환
  function lunarToSolar(ly, lm, ld, isLeap) {
    var table = window.LUNAR_TABLE || {};
    var row = table[ly];
    if (!row) return { error: 'range' };
    if (lm < 1 || lm > 12 || ld < 1) return { error: 'range' };
    var startJDN = gregToJDN(row[0], row[1], row[2]);
    var leapMonth = row[3];
    var lens = row[4];
    if (isLeap && leapMonth !== lm) return { error: 'leap' };
    var offset = 0, idx = 0, m, len;
    for (m = 1; m <= 12; m++) {
      len = lens.charAt(idx++) === '1' ? 30 : 29;
      if (m === lm && !isLeap) {
        if (ld > len) return { error: 'range' };
        return jdnToGreg(startJDN + offset + ld - 1);
      }
      offset += len;
      if (leapMonth === m) {
        len = lens.charAt(idx++) === '1' ? 30 : 29;
        if (m === lm && isLeap) {
          if (ld > len) return { error: 'range' };
          return jdnToGreg(startJDN + offset + ld - 1);
        }
        offset += len;
      }
    }
    return { error: 'range' };
  }

  /* ------------------------------- 상수 데이터 ------------------------------- */
  var ELEMENTS = [
    { hanja: '木', color: '#86a878' },
    { hanja: '火', color: '#c4614a' },
    { hanja: '土', color: '#b8935a' },
    { hanja: '金', color: '#cfc7b3' },
    { hanja: '水', color: '#6289ae' }
  ];
  function elemName(i) { return t('dyn.elem.' + i + '.name'); }
  function elemHint(i) { return t('dyn.elem.' + i + '.hint'); }
  function elemLabel(i) { return ELEMENTS[i].hanja + ' (' + elemName(i) + ')'; }
  function stemName(i) { return t('dyn.stem.' + i + '.name'); }
  function stemDesc(i) { return t('dyn.stem.' + i + '.desc'); }
  function tenGod(rel) { return t('dyn.tengod.' + rel); }
  function kwWord(rel, n) { return t('dyn.kw.' + rel + '.w' + n); }
  function kwSummary(rel) { return t('dyn.kw.' + rel + '.s'); }
  function monthShort(i) { return t('dyn.month.' + i); }
  function monthFull(i) { return t('dyn.monthFull.' + i); }

  var REL_LIST = ['bigyeon', 'geobje', 'sipsin', 'sanggwan', 'pyeonjae', 'jeongjae', 'pyeongwan', 'jeonggwan', 'pyeonin', 'jeongin'];
  var MONTH_BONUS = {
    bigyeon: 1, geobje: -3, sipsin: 4, sanggwan: -1, pyeonjae: 3,
    jeongjae: 4, pyeongwan: -4, jeonggwan: 5, pyeonin: -1, jeongin: 5
  };

  var ERR = {
    ko: { required: '생년월일을 입력해 주세요.', range: '1920년~2026년 사이의 생년월일을 입력해 주세요.', lunarRange: '음력 변환은 1900~2049년 사이만 지원합니다.', leap: '선택하신 달은 윤달이 아닙니다. ‘윤달’ 체크를 해제해 주세요.', invalid: '날짜를 다시 확인해 주세요.' },
    en: { required: 'Please enter your date of birth.', range: 'Please enter a birth date between 1920 and 2026.', lunarRange: 'Lunar conversion is supported for the years 1900–2049.', leap: 'That month is not a leap month. Please untick “Leap month”.', invalid: 'Please check the date again.' },
    th: { required: 'กรุณาใส่วันเกิด', range: 'กรุณาใส่วันเกิดระหว่างปี 1920 ถึง 2026', lunarRange: 'การแปลงวันจันทรคติรองรับเฉพาะปี 1900–2049', leap: 'เดือนที่เลือกไม่ใช่เดือนอธิกมาส กรุณายกเลิกการติ๊ก “เดือนอธิกมาส”', invalid: 'กรุณาตรวจสอบวันที่อีกครั้ง' },
    vi: { required: 'Vui lòng nhập ngày sinh.', range: 'Vui lòng nhập ngày sinh từ năm 1920 đến 2026.', lunarRange: 'Chuyển đổi âm lịch chỉ hỗ trợ các năm 1900–2049.', leap: 'Tháng đã chọn không phải tháng nhuận. Vui lòng bỏ tích “Tháng nhuận”.', invalid: 'Vui lòng kiểm tra lại ngày sinh.' },
    id: { required: 'Silakan isi tanggal lahir.', range: 'Silakan isi tanggal lahir antara tahun 1920 dan 2026.', lunarRange: 'Konversi kalender Imlek hanya didukung untuk tahun 1900–2049.', leap: 'Bulan yang dipilih bukan bulan kabisat. Silakan hapus centang “Bulan kabisat”.', invalid: 'Silakan periksa kembali tanggalnya.' },
    zh: { required: '请填写出生日期。', range: '请填写 1920 年至 2026 年之间的出生日期。', lunarRange: '农历转换仅支持 1900–2049 年。', leap: '所选月份不是闰月，请取消勾选“闰月”。', invalid: '请再核对一下日期。' },
    ja: { required: '生年月日を入力してください。', range: '1920年から2026年の間の生年月日を入力してください。', lunarRange: '旧暦の変換は1900〜2049年のみ対応しています。', leap: '選んだ月は閏月ではありません。「閏月」のチェックを外してください。', invalid: '日付をもう一度ご確認ください。' },
    ne: { required: 'कृपया जन्म मिति लेख्नुहोस्।', range: 'कृपया १९२० देखि २०२६ बीचको जन्म मिति लेख्नुहोस्।', lunarRange: 'चान्द्र मिति रूपान्तरण १९००–२०४९ वर्षका लागि मात्र उपलब्ध छ।', leap: 'छानिएको महिना अधिक महिना होइन। कृपया “अधिक महिना” चिह्न हटाउनुहोस्।', invalid: 'कृपया मिति फेरि जाँच्नुहोस्।' },
    km: { required: 'សូមបញ្ចូលថ្ងៃកំណើត។', range: 'សូមបញ្ចូលថ្ងៃកំណើតចន្លោះឆ្នាំ ១៩២០ ដល់ ២០២៦។', lunarRange: 'ការបម្លែងចន្ទគតិគាំទ្រតែឆ្នាំ ១៩០០–២០៤៩។', leap: 'ខែដែលបានជ្រើសមិនមែនខែបន្ថែមទេ។ សូមដោះធីក “ខែបន្ថែម”។', invalid: 'សូមពិនិត្យកាលបរិច្ឆេទម្តងទៀត។' },
    uz: { required: 'Iltimos, tugʻilgan sanani kiriting.', range: 'Iltimos, 1920–2026 yillar orasidagi tugʻilgan sanani kiriting.', lunarRange: 'Oy taqvimini almashtirish faqat 1900–2049 yillarni qoʻllab-quvvatlaydi.', leap: 'Tanlangan oy kabisa oy emas. “Kabisa oy” belgisini olib tashlang.', invalid: 'Sanani yana bir bor tekshiring.' }
  };
  function errText(key) { var d = ERR[lang] || ERR.ko; return d[key] || d.invalid; }

  /* ---------------------------------- 요소 ---------------------------------- */
  var taste = $('#taste');
  var form = $('#tasteForm');
  var dobInput = $('#dob');
  var hourInput = $('#hour');
  var noTimeInput = $('#noTime');
  var isLeapInput = $('#isLeap');
  var leapRow = $('#leapRow');
  var errDate = $('#errDate');
  var langBar = $('#langBar');
  var state = { cal: 'solar', gender: 'unspecified', mcal: 'solar', mgender: 'unspecified' };
  var lastRes = null;
  var lastMeta = null;

  /* ------------------------------ 언어 바 구성 ------------------------------ */
  I18N.LANGS.forEach(function (L) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-lang', L.code);
    b.setAttribute('aria-pressed', 'false');
    b.textContent = L.native;
    b.addEventListener('click', function () { setLang(L.code, true); });
    langBar.appendChild(b);
  });

  function setLang(code, fromClick) {
    if (!I18N.has(code)) code = 'ko';
    var prevLang = lang;
    lang = code;
    if (fromClick) I18N.remember(code);   // 초기 로드 때는 저장하지 않음 — 본 사이트의 wp-lang 을 덮어쓰지 않기 위해

    $$('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      el.innerHTML = t(key);
    });
    $$('[data-i18n-ph]').forEach(function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
    });
    $$('[data-i18n-aria-label]').forEach(function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria-label')));
    });

    var meta = I18N.langMeta(code);
    document.documentElement.lang = meta.htmlLang;
    document.body.setAttribute('data-lang', code);
    document.title = t('meta.title');
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', t('meta.desc'));

    var ribbon = $('#langRibbon');
    if (ribbon) {
      $('#langRibbonText').textContent = t('ribbon');
      ribbon.hidden = (code === 'ko');
    }

    $$('#langBar button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === code));
    });

    if (lastRes && lastMeta && !taste.hidden) renderResult(lastRes, lastMeta, true);
    if (!modal.hidden) renderModal();
    if (!errDate.hidden) errDate.textContent = errText(lastErrKey);

    if (fromClick) track('saju_lang_switch', { from_lang: prevLang, to_lang: code });

    if (fromClick && window.matchMedia('(max-width: 900px)').matches) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /* ------------------------------- 세그먼트 · 체크 ------------------------------- */
  var lastErrKey = 'required';
  $$('.seg').forEach(function (seg) {
    var grp = seg.getAttribute('data-group');
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      $$('button', seg).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      if (grp === 'cal' || grp === 'mcal') {
        state[grp] = b.getAttribute('data-val');
        var lunar = state[grp] === 'lunar';
        if (grp === 'cal') {
          leapRow.hidden = !lunar;
          if (!lunar) isLeapInput.checked = false;
          hideErr();
        } else {
          $('#mLeapRow').hidden = !lunar;
          if (!lunar) $('#mIsLeap').checked = false;
        }
      } else if (grp === 'gender' || grp === 'mgender') {
        state[grp] = b.getAttribute('data-val');
      }
      if (grp === 'mcal' || grp === 'mgender') refreshSummary();
    });
  });

  noTimeInput.addEventListener('change', function () {
    hourInput.disabled = noTimeInput.checked;
    if (noTimeInput.checked) hourInput.value = '';
  });

  function showErr(key) { lastErrKey = key; errDate.textContent = errText(key); errDate.hidden = false; }
  function hideErr() { errDate.hidden = true; errDate.textContent = ''; }

  /* ------------------------------- 2027 월별 점수 ------------------------------- */
  function calcMonthScores(res) {
    var seun = SajuEngine.computeSeun(2027, res.dayMaster.stem, res.dayMaster.branch);
    var w = res.elements.weakest, s = res.elements.strongest;
    var dayBranch = res.dayMaster.branch;
    var scores = [];
    for (var cal = 1; cal <= 12; cal++) {
      var mm = seun.months[(cal + 10) % 12]; // 1월=丑月 … 12월=子月
      var msE = SajuEngine.STEM_ELEM[mm.monthStem];
      var mbE = SajuEngine.BRANCH_ELEM[mm.monthBranch];
      var v = 67;
      if (msE === w) v += 13; else if (msE === s) v -= 7;
      if (mbE === w) v += 7; else if (mbE === s) v -= 5;
      v += MONTH_BONUS[mm.relation] || 0;
      v += ((dayBranch * 7 + cal * 13) % 7) - 3;
      scores.push(Math.max(52, Math.min(95, Math.round(v))));
    }
    return scores;
  }

  /* --------------------------------- 렌더 --------------------------------- */
  function genderLabel(g) {
    return g === 'male' ? t('form.male') : g === 'female' ? t('form.female') : t('form.none');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(h, m) { return pad2(h) + ':' + pad2(m || 0); }

  function tasteDateText(meta) {
    if (meta.cal === 'lunar') {
      return t('taste.fmt.lunar', {
        ly: meta.ly, lm: meta.lm, ld: meta.ld,
        leap: meta.isLeap ? t('taste.fmt.leap') : '',
        sy: meta.sy, sm: meta.sm, sd: meta.sd
      });
    }
    return t('taste.fmt.solar', { y: meta.sy, m: meta.sm, d: meta.sd });
  }

  function tasteBirthText(meta) {
    var dateTxt = tasteDateText(meta);
    var timeTxt = meta.hasTime ? hhmm(meta.hour, meta.minute) : null;
    return dateTxt + (timeTxt ? ' ' + timeTxt : '') + ' · ' + genderLabel(meta.gender);
  }

  function renderResult(res, meta, silent) {
    lastRes = res; lastMeta = meta;
    $('#tasteTitle').textContent = tasteDateText(meta) + ' · ' + genderLabel(meta.gender);
    $('#tasteSub').textContent = meta.hasTime
      ? t('taste.fmt.time', { time: hhmm(meta.hour, meta.minute) }) + ' · ' + t('taste.fmt.four')
      : t('taste.fmt.timeUnknown') + ' · ' + t('taste.fmt.three');

    // 사주 네 기둥
    var order = [
      ['year', res.pillars.year, false],
      ['month', res.pillars.month, false],
      ['day', res.pillars.day, true],
      ['hour', res.pillars.hour, false]
    ];
    var pHtml = '';
    order.forEach(function (it) {
      var label = t('pillar.' + it[0]), p = it[1], isDay = it[2];
      if (!p) {
        pHtml += '<div class="pillar is-empty">' +
          '<span class="pl-label">' + esc(label) + '</span>' +
          '<span class="pl-char" aria-hidden="true">—</span>' +
          '<span class="pl-read">' + esc(t('pillar.notime')) + '</span>' +
          '</div>';
        return;
      }
      pHtml += '<div class="pillar' + (isDay ? ' pillar-day' : '') + '">' +
        '<span class="pl-label">' + esc(label) + '</span>' +
        '<span class="pl-char">' + p.stemHanja + p.branchHanja + '</span>' +
        '<span class="pl-read">' + (lang === 'ko' ? esc(p.stemKo) + esc(p.branchKo) : '') + '</span>' +
        '<span class="pl-dots"><i class="pl-dot" style="background:' + ELEMENTS[p.stemElement].color + '"></i>' +
        '<i class="pl-dot" style="background:' + ELEMENTS[p.branchElement].color + '"></i></span>' +
        '</div>';
    });
    $('#pillars').innerHTML = pHtml;

    // 일간
    var dm = res.dayMaster;
    var stemHanja = SajuEngine.STEMS[dm.stem];
    $('#dmHanja').textContent = stemHanja;
    $('#dmName').textContent = stemHanja + ELEMENTS[dm.element].hanja + ' · ' + stemName(dm.stem);
    $('#dmDesc').textContent = stemDesc(dm.stem);

    // 오행 균형
    var pct = res.elements.pct;
    var barsHtml = '';
    for (var i = 0; i < 5; i++) {
      barsHtml += '<li>' +
        '<span class="e-name">' + ELEMENTS[i].hanja + '<small>' + esc(elemName(i)) + '</small></span>' +
        '<span class="e-track"><i class="e-fill" data-w="' + pct[i] + '" style="background:' + ELEMENTS[i].color + '"></i></span>' +
        '<span class="e-pct">' + Number(pct[i]).toFixed(1) + '%</span>' +
        '</li>';
    }
    $('#elemBars').innerHTML = barsHtml;
    $('#elemTag').textContent = t('taste.elemTag', { el: elemLabel(res.elements.strongest) });

    var st = res.elements.strongest, wk = res.elements.weakest;
    var note = t('taste.elem.note', {
      st: elemLabel(st), stPct: Number(pct[st]).toFixed(1),
      wk: elemLabel(wk), wkPct: Number(pct[wk]).toFixed(1),
      wkName: elemName(wk), wkHint: elemHint(wk)
    });
    if (res.elements.missing.length) {
      note += t('taste.elem.missing', { missing: res.elements.missing.map(function (x) { return ELEMENTS[x].hanja; }).join('·') });
    }
    $('#elemNote').innerHTML = note;

    // 2027 핵심 키워드
    var rel = res.seun.relation;
    if (REL_LIST.indexOf(rel) < 0) rel = 'jeongjae';
    $('#kwTag').textContent = t('taste.kwTag', { tenGod: tenGod(rel) });
    var kwHtml = '';
    for (var k = 1; k <= 3; k++) {
      kwHtml += '<div class="kw"><b>' + esc(kwWord(rel, k)) + '</b><small>' + esc(t('taste.keyLabel', { n: k })) + '</small></div>';
    }
    $('#kwRow').innerHTML = kwHtml;
    $('#kwSummary').innerHTML = '<strong>' + esc(tenGod(rel)) + '</strong> — ' + esc(kwSummary(rel));

    // 2027 월별 점수 — 무료 공개는 항상 1월만, 2~12월 잠금
    var open = (CFG.freePreview && CFG.freePreview.openMonths) || [1];
    var scores = calcMonthScores(res);
    var cHtml = '';
    for (var m = 1; m <= 12; m++) {
      var locked = open.indexOf(m) < 0;
      cHtml += '<div class="mcol' + (locked ? ' locked' : '') + '">' +
        '<span class="mval">' + (locked ? '–' : scores[m - 1]) + '</span>' +
        '<span class="mtrack"><i class="mbar" data-h="' + scores[m - 1] + '"></i></span>' +
        '<span class="mlabel">' + esc(monthShort(m - 1)) + '</span>' +
        '</div>';
    }
    $('#monthChart').innerHTML = cHtml;

    taste.hidden = false;

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        $$('.e-fill', taste).forEach(function (el2) {
          var wv = parseFloat(el2.getAttribute('data-w')) || 0;
          el2.style.width = Math.max(0, Math.min(100, wv)) + '%';
        });
        $$('.mbar', taste).forEach(function (el2) {
          el2.style.height = el2.getAttribute('data-h') + '%';
        });
      });
    });

    if (!silent) taste.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ------------------------------- 폼 제출 처리 ------------------------------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    hideErr();

    var val = dobInput.value;
    if (!val) { showErr('required'); dobInput.focus(); return; }
    var parts = val.split('-');
    var y = parseInt(parts[0], 10), m = parseInt(parts[1], 10), d = parseInt(parts[2], 10);
    if (!y || !m || !d) { showErr('invalid'); return; }

    var sy = y, sm = m, sd = d;
    var meta = { cal: state.cal, gender: state.gender, sy: sy, sm: sm, sd: sd, ly: null, lm: null, ld: null, isLeap: false };

    if (state.cal === 'lunar') {
      if (y < 1900 || y > 2049) { showErr('lunarRange'); return; }
      var conv = lunarToSolar(y, m, d, isLeapInput.checked);
      if (conv.error === 'leap') { showErr('leap'); return; }
      if (conv.error) { showErr('lunarRange'); return; }
      meta.ly = y; meta.lm = m; meta.ld = d; meta.isLeap = isLeapInput.checked;
      sy = conv.year; sm = conv.month; sd = conv.day;
      meta.sy = sy; meta.sm = sm; meta.sd = sd;
    } else if (y < 1920 || y > 2026) {
      showErr('range'); return;
    }

    var hasTime = !noTimeInput.checked && !!hourInput.value;
    var hour = null, minute = null;
    if (hasTime) {
      var hp = hourInput.value.split(':');
      hour = parseInt(hp[0], 10); minute = parseInt(hp[1], 10) || 0;
    }

    var res;
    try {
      res = SajuEngine.computeSaju({
        year: sy, month: sm, day: sd,
        hour: hasTime ? hour : null,
        minute: hasTime ? minute : 0,
        hasTime: hasTime,
        gender: state.gender
      });
    } catch (err) {
      showErr('invalid');
      return;
    }
    meta.hasTime = hasTime; meta.hour = hour; meta.minute = minute;
    renderResult(res, meta, false);
    track('saju_free_result', { cal: state.cal, has_time: hasTime, gender: state.gender });
  });

  /* ================================ 결제 모달 ================================ */
  var modal = $('#payModal');
  var modalCard = $('.modal-card', modal);
  var modalProduct = $('#modalProduct');
  var mErr = $('#mErr');
  var payResult = $('#payResult');
  var payResultNote = $('#payResultNote');
  var payResultText = $('#payResultText');
  var lastFocus = null;

  var mstate = { productId: null, option: null, tab: 'kr', topics: [], lastErr: null };

  function payhipId(code) { return (CFG.payhip && CFG.payhip.products && CFG.payhip.products[code]) || ''; }
  function payhipUrl(code) {
    var id = payhipId(code);
    if (!id || /^PAYHIP_ID/i.test(id)) return '';
    return String(CFG.payhip.productUrlPattern).replace('{id}', encodeURIComponent(id));
  }
  function walletUrl(krw) {
    var wl = (CFG.walletLangMap && CFG.walletLangMap[lang]) || lang;
    return (CFG.walletUrl || '') + '?need=' + encodeURIComponent(String(krw)) + '&lang=' + encodeURIComponent(wl);
  }

  function fmtNum(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function fmtKRW(n) { return lang === 'ko' ? fmtNum(n) + '원' : fmtNum(n) + ' ' + t('price.unit'); }
  function fmtUSD(n) { return '$' + Number(n).toFixed(2); }

  function selection() {
    var id = mstate.productId;
    var p = CFG.products && CFG.products[id];
    if (!p) return null;
    if (p.type === 'tier') {
      return { id: id, type: 'tier', option: null, krw: p.krw, usd: p.usd, payhipCode: p.payhip, name: t('prod.' + id) };
    }
    if (p.type === 'series') {
      var opt = mstate.option === 'pdf' ? 'pdf' : 'web';
      var v = p[opt];
      return {
        id: id, type: 'series', option: opt, krw: v.krw, usd: v.usd, payhipCode: v.payhip,
        name: t('prod.' + id) + ' · ' + t('prod.opt.' + opt)
      };
    }
    if (p.type === 'bundle') {
      var isPdf = mstate.option === 'bundle_pdf3';
      var key = isPdf ? 'bundle_pdf3' : 'bundle_web3';
      var bp = CFG.products[key];
      return {
        id: id, type: 'bundle', option: key, krw: bp.krw, usd: bp.usd, payhipCode: bp.payhip,
        name: t('prod.' + key)
      };
    }
    return null;
  }

  function openModal(productId) {
    if (!CFG.products || !CFG.products[productId]) return;
    mstate.productId = productId;
    var p = CFG.products[productId];
    if (p.type === 'series') mstate.option = 'web';
    else if (p.type === 'bundle') mstate.option = 'bundle_web3';
    else mstate.option = null;
    mstate.topics = [];

    prefillFromTaste();
    hideResult();
    mErr.hidden = true; mErr.textContent = '';
    setTab('kr', true);

    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    renderModal();
    modalCard.focus();
    track('saju_modal_open', { product_id: productId, product_type: p.type, tab: 'kr' });
  }

  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function prefillFromTaste() {
    var mDob = $('#mDob'), mHour = $('#mHour'), mNoTime = $('#mNoTime');
    if (lastMeta) {
      mDob.value = lastMeta.sy + '-' + pad2(lastMeta.sm) + '-' + pad2(lastMeta.sd);
      // 양력/음력 상태는 lastMeta.cal 유지 (날짜는 양력 변환값으로 채움)
      mstate.mcal = 'solar';
      setSeg('mcal', 'solar');
      if (lastMeta.hasTime) {
        mNoTime.checked = false; mHour.disabled = false; mHour.value = hhmm(lastMeta.hour, lastMeta.minute);
      } else {
        mNoTime.checked = true; mHour.disabled = true; mHour.value = '';
      }
      mstate.mgender = lastMeta.gender === 'male' || lastMeta.gender === 'female' ? lastMeta.gender : 'unspecified';
      setSeg('mgender', mstate.mgender);
    } else if (dobInput.value) {
      mDob.value = dobInput.value;
      var st = state.cal === 'lunar' ? 'lunar' : 'solar';
      mstate.mcal = st; setSeg('mcal', st);
      $('#mLeapRow').hidden = st !== 'lunar';
      if (st === 'lunar') $('#mIsLeap').checked = isLeapInput.checked;
      if (noTimeInput.checked || !hourInput.value) {
        mNoTime.checked = true; mHour.disabled = true; mHour.value = '';
      } else {
        mNoTime.checked = false; mHour.disabled = false; mHour.value = hourInput.value;
      }
      mstate.mgender = state.gender; setSeg('mgender', state.gender);
    }
  }

  function setSeg(group, val) {
    var seg = $('.seg[data-group="' + group + '"]');
    if (!seg) return;
    $$('button', seg).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-val') === val)); });
  }

  function setTab(tab, silent) {
    mstate.tab = tab === 'gl' ? 'gl' : 'kr';
    var kr = mstate.tab === 'kr';
    $('#tabKr').setAttribute('aria-selected', String(kr));
    $('#tabGl').setAttribute('aria-selected', String(!kr));
    $('#tabKr').classList.toggle('is-on', kr);
    $('#tabGl').classList.toggle('is-on', !kr);
    $('#panelKr').hidden = !kr;
    $('#panelGl').hidden = kr;
    $('#priceKr').hidden = !kr;
    $('#priceGl').hidden = kr;
    $('#mReceiptWrap').hidden = kr;
    if (!silent) { hideResult(); mErr.hidden = true; }
    if (!silent) track(mstate.tab === 'gl' ? 'saju_tab_global' : 'saju_tab_kr', { product_id: mstate.productId });
    refreshSummary();
  }

  function hideResult() { payResult.hidden = true; payResultText.textContent = ''; payResultNote.textContent = ''; }

  function showResult(note, text) {
    payResultNote.textContent = note;
    payResultText.textContent = text;
    payResult.hidden = false;
    payResult.scrollIntoView({ block: 'nearest' });
  }

  function renderModal() {
    var sel = selection();
    if (!sel) return;

    modalProduct.hidden = false;
    modalProduct.textContent = t('modal.chip', {
      name: sel.name,
      price: mstate.tab === 'kr' ? fmtKRW(sel.krw) : fmtUSD(sel.usd)
    });

    // 옵션 (시리즈: 단품/PDF · 묶음: 단품3/PDF3)
    var optRow = $('#optRow'), optSeg = $('#optSeg');
    optRow.hidden = true; optSeg.innerHTML = '';
    if (sel.type === 'series') {
      optRow.hidden = false;
      [
        ['web', t('modal.opt.web') + ' · ' + fmtKRW(sel.type === 'series' && mstate.option === 'web' ? CFG.products[sel.id].web.krw : CFG.products[sel.id].web.krw)],
        ['pdf', t('modal.opt.pdf') + ' · ' + fmtKRW(CFG.products[sel.id].pdf.krw)]
      ].forEach(function (o) {
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('data-opt', o[0]);
        b.setAttribute('aria-pressed', String(mstate.option === o[0]));
        b.textContent = o[1];
        b.addEventListener('click', function () { mstate.option = o[0]; hideResult(); renderModal(); });
        optSeg.appendChild(b);
      });
    } else if (sel.type === 'bundle') {
      optRow.hidden = false;
      [
        ['bundle_web3', t('modal.opt.bundleWeb') + ' · ' + fmtKRW(CFG.products.bundle_web3.krw)],
        ['bundle_pdf3', t('modal.opt.bundlePdf') + ' · ' + fmtKRW(CFG.products.bundle_pdf3.krw)]
      ].forEach(function (o) {
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('data-opt', o[0]);
        b.setAttribute('aria-pressed', String(mstate.option === o[0]));
        b.textContent = o[1];
        b.addEventListener('click', function () { mstate.option = o[0]; hideResult(); renderModal(); });
        optSeg.appendChild(b);
      });
    }

    // 묶음: 주제 3개 고르기
    var topicPick = $('#topicPick'), topicGrid = $('#topicGrid');
    if (sel.type === 'bundle') {
      topicPick.hidden = false;
      if (!topicGrid.getAttribute('data-built')) {
        topicGrid.setAttribute('data-built', '1');
        for (var i = 1; i <= 6; i++) {
          (function (n) {
            var id = 'series_0' + n;
            var label = document.createElement('label');
            label.className = 'topic-chk chk';
            label.innerHTML = '<input type="checkbox" data-topic="' + id + '"><span class="chk-box" aria-hidden="true"></span><span class="topic-t"></span>';
            label.querySelector('input').addEventListener('change', function (e2) {
              var cbs = $$('input[data-topic]', topicGrid);
              var checked = cbs.filter(function (c) { return c.checked; });
              if (checked.length > 3) { e2.target.checked = false; checked = checked.filter(function (c) { return c.checked; }); }
              mstate.topics = checked.map(function (c) { return c.getAttribute('data-topic'); });
              cbs.forEach(function (c) { c.disabled = c.checked ? false : checked.length >= 3; });
              hideResult();
              refreshSummary();
            });
            topicGrid.appendChild(label);
          })(i);
        }
      }
      $$('.topic-chk', topicGrid).forEach(function (lab) {
        var cb = lab.querySelector('input');
        var n = cb.getAttribute('data-topic').slice(-2);
        lab.querySelector('.topic-t').textContent = t('series.' + n + '.title');
        var on = mstate.topics.indexOf(cb.getAttribute('data-topic')) >= 0;
        cb.checked = on;
        cb.disabled = (!on && mstate.topics.length >= 3);
      });
    } else {
      topicPick.hidden = true;
    }

    // 가격 줄
    priceSet(sel);

    // 버튼 문구 · 링크
    $('#btnChargeTx').textContent = t('modal.btn.charge', { krw: fmtKRW(sel.krw) });
    var btnCharge = $('#btnCharge');
    btnCharge.setAttribute('href', walletUrl(sel.krw));
    $('#btnPayhipTx').textContent = t('modal.btn.payhip', { usd: fmtUSD(sel.usd) });
    var btnPayhip = $('#btnPayhip');
    var purl = payhipUrl(sel.payhipCode);
    btnPayhip.setAttribute('href', purl || '#');
    btnPayhip.setAttribute('data-ready', purl ? '1' : '0');

    mErr.hidden = true;
    refreshSummary();
  }

  function priceSet(sel) {
    var kr = $('#priceKr'), gl = $('#priceGl');
    kr.innerHTML = t('modal.kr.amount', { krw: fmtKRW(sel.krw) });
    gl.innerHTML = t('modal.gl.amount', { usd: fmtUSD(sel.usd), krw: fmtKRW(sel.krw) });
    kr.hidden = mstate.tab !== 'kr';
    gl.hidden = mstate.tab !== 'gl';
  }

  function refreshSummary() {
    var sel = selection();
    if (!sel) return;
    priceSet(sel);
    var sum = $('#sumList');
    var name = $('#mName').value.trim();
    var birth = $('#mDob').value;
    var contact = $('#mContact').value.trim();
    var timeVal = ($('#mNoTime').checked || !$('#mHour').value) ? t('form.noTime') : $('#mHour').value;
    var birthTxt = birth ? (birth + (mstate.mcal === 'lunar' ? ' (' + t('form.lunar') + ')' : ' (' + t('form.solar') + ')') + ' · ' + timeVal + ' · ' + genderLabel(mstate.mgender)) : '—';
    var payTxt = mstate.tab === 'kr' ? t('modal.sum.pay.wallet', { krw: fmtKRW(sel.krw) }) : t('modal.sum.pay.payhip', { usd: fmtUSD(sel.usd) });
    var rows = [
      [t('modal.sum.key'), sel.name],
      [t('modal.sum.birth'), birthTxt],
      [t('modal.sum.contact'), contact || '—'],
      [t('modal.sum.pay'), payTxt]
    ];
    if (sel.type === 'bundle') {
      rows.push([t('modal.topic.title'), mstate.topics.length ? mstate.topics.map(function (id) { return t('series.' + id.slice(-2) + '.title'); }).join(' / ') : '—']);
    }
    sum.innerHTML = rows.map(function (r) {
      return '<div class="sum-row"><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
    }).join('');
  }

  /* ------------------------------- 검증 & 페이로드 ------------------------------- */
  function isEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s); }
  function digits(s) { return String(s || '').replace(/[^0-9]/g, ''); }

  function validate() {
    var msgs = [];
    var name = $('#mName').value.trim();
    if (!name) msgs.push(['mName', t('modal.err.name')]);

    var dob = $('#mDob').value;
    if (!dob) msgs.push(['mDob', t('modal.err.birth')]);
    else {
      var p = dob.split('-'); var y = parseInt(p[0], 10), m = parseInt(p[1], 10), d = parseInt(p[2], 10);
      if (!y || !m || !d) msgs.push(['mDob', t('modal.err.birth')]);
      else if (mstate.mcal === 'lunar') {
        if (y < 1900 || y > 2049) msgs.push(['mDob', t('modal.err.birth')]);
        else {
          var conv = lunarToSolar(y, m, d, $('#mIsLeap').checked);
          if (conv.error) msgs.push(['mDob', conv.error === 'leap' ? t('modal.err.birth') : t('modal.err.birth')]);
        }
      } else if (y < 1920 || y > 2026) msgs.push(['mDob', t('modal.err.birth')]);
    }

    var contact = $('#mContact').value.trim();
    var okContact = isEmail(contact) || (digits(contact).length >= 8 && digits(contact).length <= 15 && /^[+0-9()\-\s]+$/.test(contact));
    if (!okContact) msgs.push(['mContact', t('modal.err.contact')]);

    if (!$('#mConsent').checked) msgs.push(['mConsent', t('modal.err.consent')]);

    var sel = selection();
    if (sel && sel.type === 'bundle' && mstate.topics.length !== 3) msgs.push(['topicPick', t('modal.err.bundle')]);

    if (msgs.length) {
      mstate.lastErr = msgs[0][1];
      mErr.textContent = mstate.lastErr;
      mErr.hidden = false;
      var first = msgs[0][0];
      var fel = document.getElementById(first);
      if (fel && fel.focus) { try { fel.focus(); } catch (e) {} }
      else if (first === 'topicPick') { $('#topicPick').scrollIntoView({ block: 'nearest' }); }
      return { ok: false, msgs: msgs };
    }
    mErr.hidden = true; mErr.textContent = '';
    return { ok: true, data: collect() };
  }

  function collect() {
    var sel = selection();
    var name = $('#mName').value.trim();
    var contact = $('#mContact').value.trim();
    var dob = $('#mDob').value;
    var p = dob.split('-');
    var y = parseInt(p[0], 10), m = parseInt(p[1], 10), d = parseInt(p[2], 10);
    var cal = mstate.mcal;
    var isLeap = $('#mIsLeap').checked && cal === 'lunar';
    var sy = y, sm = m, sd = d;
    var lunarNote = '';
    if (cal === 'lunar') {
      var conv = lunarToSolar(y, m, d, isLeap);
      if (!conv.error) { sy = conv.year; sm = conv.month; sd = conv.day; }
      lunarNote = '음력 ' + y + '-' + pad2(m) + '-' + pad2(d) + (isLeap ? ' (윤달)' : '') + ' → 양력 ' + sy + '-' + pad2(sm) + '-' + pad2(sd);
    }
    var noTime = $('#mNoTime').checked || !$('#mHour').value;
    var timeVal = noTime ? '' : $('#mHour').value;
    return {
      sel: sel,
      name: name,
      contact: contact,
      email: isEmail(contact) ? contact : '',
      phone: isEmail(contact) ? '' : contact,
      dobText: cal === 'lunar' ? lunarNote : '양력 ' + y + '-' + pad2(m) + '-' + pad2(d),
      solarDate: sy + '-' + pad2(sm) + '-' + pad2(sd),
      timeText: noTime ? '시간 모름' : timeVal,
      gender: mstate.mgender,
      genderKo: mstate.mgender === 'male' ? '남성' : mstate.mgender === 'female' ? '여성' : '성별 미선택',
      receipt: $('#mReceipt').value.trim(),
      topics: mstate.topics.slice()
    };
  }

  function genderKo(g) { return g === 'male' ? '남성' : g === 'female' ? '여성' : '성별 미선택'; }

  function buildMessage(d, method) {
    var sel = d.sel;
    var L = [];
    var isGl = method === 'payhip';
    L.push('[월드피플 명리원 · 유료 사주 주문 · ' + (isGl ? '해외 Payhip' : (method === 'wallet' ? '국내 충전 머니' : '국내 계좌이체')) + ']');
    L.push('상품: ' + sel.name);
    if (isGl) {
      L.push('금액: USD ' + Number(sel.usd).toFixed(2) + ' (약 ' + fmtNum(sel.krw) + '원)');
      L.push('Payhip 주문번호: ' + (d.receipt || '(결제 후 회신 예정)'));
    } else {
      L.push('금액: ' + fmtNum(sel.krw) + '원');
      L.push('결제 방법: ' + (method === 'wallet' ? '충전 머니 (월렛 충전 링크 ?need=' + sel.krw + ')' : '계좌이체 (KEB하나은행 ' + CFG.bank.account + ' / 예금주 ' + CFG.bank.holderKo + ')'));
    }
    L.push('생년월일: ' + d.dobText + ' (양력 ' + d.solarDate + ')');
    L.push('태어난 시간: ' + d.timeText);
    L.push('성별: ' + genderKo(d.gender));
    L.push('연락처: ' + d.contact);
    if (sel.type === 'bundle') L.push('선택 주제 3개: ' + d.topics.map(function (id) { return t('series.' + id.slice(-2) + '.title'); }).join(' / '));
    L.push('주문 언어: ' + lang);
    L.push('접수 페이지: ' + location.href);
    return L.join('\n');
  }

  function buildPayload(d, method) {
    var msg = buildMessage(d, method);
    return {
      token: CFG.gas.token,
      action: CFG.gas.action,
      name: d.name,
      email: d.email,
      contact: d.phone || d.contact,
      inquiry_type: CFG.gas.inquiryType,
      language: lang,
      message: msg,
      page: location.href,
      _honey: ''
    };
  }

  function postGAS(payload) {
    return fetch(CFG.gas.url, {
      method: 'POST',
      body: JSON.stringify(payload),
      redirect: 'follow'
    }).then(function (r) { return r.text().then(function (txt) { var j = {}; try { j = JSON.parse(txt); } catch (e) {} return { status: r.status, raw: j }; }); });
  }

  function submitOrder(method) {
    var v = validate();
    var selNow = selection();
    if (!v.ok) {
      if (method === 'bank') track('saju_bank_submit', { product_id: mstate.productId, valid: false, err: mstate.lastErr });
      return;
    }
    var payload = buildPayload(v.data, method);
    var evParams = {
      product_id: mstate.productId,
      product_type: selNow ? selNow.type : '',
      option: selNow ? (selNow.option || '') : '',
      method: method
    };
    if (method === 'bank') {
      track('saju_bank_submit', Object.assign({ valid: true, value_krw: selNow.krw, currency: 'KRW' }, evParams));
    }

    if (CFG.mode === 'live') {
      postGAS(payload).then(function (out) {
        var ok = out.status >= 200 && out.status < 300 && out.raw && out.raw.ok !== false;
        if (ok) {
          track('saju_order_complete', Object.assign({ value_krw: selNow.krw, value_usd: selNow.usd, currency: method === 'payhip' ? 'USD' : 'KRW', gas_status: out.status }, evParams));
          var refNo = (out.raw && (out.raw.id || out.raw.order_id || out.raw.no)) || '';
          var refAt = (out.raw && out.raw.at) || '';
          var noteTxt = mstate.tab === 'gl' ? t('modal.sent.gl') : t('modal.sent.kr');
          var detailTxt = refNo ? (t('modal.sent.ref') + ' ' + refNo + (refAt ? ' · ' + refAt : '')) : JSON.stringify(out.raw, null, 2);
          showResult(noteTxt, detailTxt);
        } else {
          track('saju_order_fail', Object.assign({ gas_status: out.status, reason: 'gas_not_ok' }, evParams));
          mErr.textContent = t('modal.err.contact');
          mErr.hidden = false;
        }
      }).catch(function () {
        track('saju_order_fail', Object.assign({ gas_status: 0, reason: 'network' }, evParams));
        mErr.textContent = t('modal.err.contact');
        mErr.hidden = false;
      });
      return;
    }
    // preview: 실제 전송 없음 — 전송될 페이로드를 그대로 보여 준다.
    showResult(method === 'payhip' ? t('modal.done.gl') : t('modal.done.kr'), JSON.stringify(payload, null, 2));
  }

  /* ------------------------------- 모달 이벤트 ------------------------------- */
  document.addEventListener('click', function (e) {
    var prod = e.target.closest ? e.target.closest('[data-product]') : null;
    if (prod) { openModal(prod.getAttribute('data-product')); return; }

    var closer = e.target.closest ? e.target.closest('[data-close]') : null;
    if (closer && !modal.hidden) closeModal();
  });

  $('#tabKr').addEventListener('click', function () { setTab('kr'); });
  $('#tabGl').addEventListener('click', function () { setTab('gl'); });

  $('#btnCharge').addEventListener('click', function (e) {
    var v = validate();
    var sel0 = selection();
    var wl = (CFG.walletLangMap && CFG.walletLangMap[lang]) || lang;
    track('saju_wallet_click', { product_id: mstate.productId, amount_krw: sel0 ? sel0.krw : null, wallet_lang: wl, valid: v.ok });
    if (!v.ok) { e.preventDefault(); return; }
    // 충전 페이지가 새 탭에서 열림 (?need=금액&lang=언어). 미리보기에서도 링크 이동만 확인 가능.
    if (CFG.mode !== 'live') {
      showResult(t('modal.done.wallet', { url: walletUrl(selection().krw) }), JSON.stringify(buildPayload(v.data, 'wallet'), null, 2));
    }
  });

  $('#btnTransfer').addEventListener('click', function () { submitOrder('bank'); });
  $('#btnSend').addEventListener('click', function () { submitOrder('payhip'); });

  $('#btnPayhip').addEventListener('click', function (e) {
    var sel = selection();
    var purl = payhipUrl(sel.payhipCode);
    track('saju_payhip_click', { product_id: mstate.productId, payhip_code: sel.payhipCode, amount_usd: sel.usd, ready: !!purl });
    if (!purl) {
      e.preventDefault();
      showResult(t('modal.gl.ph'), '');
      return;
    }
    // 실제 Payhip 링크는 새 탭에서 열린다.
  });

  $('#btnCopy').addEventListener('click', function () {
    var txt = payResultText.textContent || '';
    var done = function () { $('#btnCopy span').textContent = t('modal.copied'); setTimeout(function () { $('#btnCopy span').textContent = t('modal.copy'); }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt); done(); });
    } else { fallbackCopy(txt); done(); }
  });
  function fallbackCopy(txt) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
    } catch (e) {}
  }

  $('#btnCopyAcct').addEventListener('click', function () {
    var acct = CFG.bank.account;
    var btn = $('#btnCopyAcct');
    var done = function () { btn.textContent = t('modal.bank.copied'); setTimeout(function () { btn.textContent = t('modal.bank.copy'); }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(acct).then(done, function () { fallbackCopy(acct); done(); });
    else { fallbackCopy(acct); done(); }
  });

  ['#mName', '#mDob', '#mHour', '#mContact', '#mReceipt'].forEach(function (s) {
    $(s).addEventListener('input', function () { hideResult(); refreshSummary(); });
    $(s).addEventListener('change', function () { hideResult(); refreshSummary(); });
  });
  $('#mNoTime').addEventListener('change', function () {
    var on = $('#mNoTime').checked;
    $('#mHour').disabled = on;
    if (on) $('#mHour').value = '';
    hideResult(); refreshSummary();
  });
  $('#mConsent').addEventListener('change', function () { mErr.hidden = true; });

  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key === 'Tab') {
      var f = $$('button, [href], input, [tabindex]:not([tabindex="-1"])', modalCard).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ------------------------------- 장식: 음성 파형 ------------------------------- */
  $$('[data-wave]').forEach(function (el) {
    var html = '';
    for (var i = 0; i < 56; i++) {
      var h = 22 + Math.abs(Math.sin(i * 0.55) * 55 + Math.cos(i * 1.7) * 20) + (i % 5) * 2;
      html += '<i style="height:' + Math.min(100, Math.round(h)) + '%"></i>';
    }
    el.innerHTML = html;
  });

  /* ------------------------------- 초기 언어 적용 ------------------------------- */
  setLang(lang, false);
  track('saju_landing', { initial_lang: lang });

  /* QA·디버그용 공개 API */
  window.WPSaju = {
    t: t,
    setLang: function (c) { setLang(c, true); },
    getLang: function () { return lang; },
    open: openModal,
    close: closeModal,
    setTab: setTab,
    refresh: renderModal,
    selection: selection,
    validate: validate,
    collect: collect,
    buildPayload: buildPayload,
    walletUrl: walletUrl,
    payhipUrl: payhipUrl,
    track: track,
    attr: attr,
    state: mstate,
    config: CFG
  };
})();
