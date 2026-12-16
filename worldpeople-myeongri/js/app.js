/* ============================================================================
 * 월드피플 명리원 — 화면 동작
 *  · 언어 전환 (한/영/태/베) — 모든 문구는 js/i18n.js
 *  · 사주 계산은 전부 브라우저 안에서 (서버 전송 없음)
 *  · 결제 링크: 아래 CONFIG 에 주소를 넣으면 그때부터 실제 버튼이 됩니다.
 * ==========================================================================*/
(function () {
  'use strict';

  var CONFIG = {
    // 등록 승인 후 실제 주소를 넣으세요. 비어 있으면 '준비 중' 안내가 뜹니다.
    kmongStandard: '',
    kmongPremium: '',
    payhipStandard: 'https://payhip.com/b/Jw8Rc',
    payhipPremium: 'https://payhip.com/b/eIv6s',
    payhipSubscribe: 'https://payhip.com/b/H73Mr',
    contact: 'worldpeople365@gmail.com'
  };

  // 크몸 주소가 비어 있으면 Payhip 주소로 대신 연결합니다.
  var FALLBACK = { kmongStandard: 'payhipStandard', kmongPremium: 'payhipPremium' };

  var I18N = window.SAJU_I18N;
  var ENGINE = window.SajuEngine;
  var REL = I18N.RELATION_GROUP;
  var ELEMS = I18N.ELEM_KEYS;

  var state = { lang: 'ko', lastInput: null, result: null };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function dict() { return I18N[state.lang]; }
  function get(path) {
    return path.split('.').reduce(function (o, k) { return (o && o[k] !== undefined) ? o[k] : undefined; }, dict());
  }

  /* ----------------------------- 언어 ----------------------------- */
  function applyLanguage(lang) {
    if (!I18N[lang]) lang = 'ko';
    state.lang = lang;
    var d = dict();
    document.documentElement.lang = d.htmlLang;
    document.body.className = 'lang-' + lang;
    document.title = d.brand.ko + ' · ' + d.hero.eyebrow;

    $$('[data-i18n]').forEach(function (n) {
      var v = get(n.getAttribute('data-i18n'));
      if (typeof v === 'string') n.textContent = v;
    });
    $$('[data-i18n-html]').forEach(function (n) {
      var key = n.getAttribute('data-i18n-html');
      var v = get(key);
      if (typeof v === 'string') {
        // 제목의 강조 구간만 골드로
        n.innerHTML = v.replace(/(나의 1년|your year|ปีของคุณ|một năm)/, '<span class="gold">$1</span>');
      }
    });
    $$('#langSwitch button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    $('#modalClose').textContent = (lang === 'ko' ? '닫기' : (lang === 'th' ? 'ปิด' : (lang === 'vi' ? 'Đóng' : 'Close')));

    renderPlans();
    if (state.result) renderResult(state.result);
    try { localStorage.setItem('myeongri.lang', lang); } catch (e) {}
  }

  /* ----------------------------- 가격 카드 ----------------------------- */
  function priceBlock(wonText, usdText) {
    var wrap = el('div', 'price');
    wrap.appendChild(el('span', 'won', wonText));
    wrap.appendChild(el('span', 'usd', usdText));
    return wrap;
  }

  function planCard(data, popular, linkKey, linkLabel) {
    var card = el('div', 'card plan' + (popular ? ' popular' : ''));
    if (popular) card.appendChild(el('span', 'tag', get('pricing.popular')));
    card.appendChild(el('h3', null, data.name));
    card.appendChild(el('p', 'desc', data.desc));
    card.appendChild(priceBlock(data.price, data.priceUsd));
    var ul = el('ul');
    data.features.forEach(function (f) { ul.appendChild(el('li', null, f)); });
    card.appendChild(ul);
    var btn = el('button', 'btn' + (popular ? '' : ' ghost'), data.cta);
    btn.type = 'button';
    btn.addEventListener('click', function () { openPay(linkKey, linkLabel); });
    card.appendChild(btn);
    return card;
  }

  function renderPlans() {
    var d = dict();
    var plans = $('#plans');
    plans.innerHTML = '';
    plans.appendChild(planCard(d.pricing.std, false, 'kmongStandard', CONFIG.kmongStandard ? d.pricing.kmong : d.pricing.payhip));
    plans.appendChild(planCard(d.pricing.pro, true, 'kmongPremium', CONFIG.kmongPremium ? d.pricing.kmong : d.pricing.payhip));

    var sub = $('#subCard');
    sub.innerHTML = '';
    var left = el('div');
    left.appendChild(el('p', 'kicker', ''));
    left.firstChild.style.cssText = 'font-size:10.5px;letter-spacing:.3em;color:var(--gold);text-transform:uppercase;margin:0 0 10px';
    left.firstChild.textContent = d.nav.sub;
    left.appendChild(el('h3', null, d.pricing.subTitle));
    left.appendChild(el('p', 'lead', d.pricing.subDesc));
    left.appendChild(el('span', 'price', d.pricing.subPrice));
    var right = el('div');
    var ul = el('ul');
    d.pricing.subFeatures.forEach(function (f) { ul.appendChild(el('li', null, f)); });
    right.appendChild(ul);
    var btn = el('button', 'btn ghost', d.pricing.subCta);
    btn.type = 'button';
    btn.addEventListener('click', function () { openPay('payhipSubscribe', d.pricing.subCta); });
    right.appendChild(btn);
    sub.appendChild(left);
    sub.appendChild(right);
  }

  function payUrl(key) {
    return CONFIG[key] || (FALLBACK[key] ? CONFIG[FALLBACK[key]] : '');
  }

  function openPay(key, label) {
    var url = payUrl(key);
    if (url) { window.open(url, '_blank', 'noopener'); return; }
    var m = $('#modal');
    $('#modalTitle').textContent = dict().pricing.pending;
    m.hidden = false;
    $('#modalClose').focus();
  }

  /* ----------------------------- 결과 렌더 ----------------------------- */
  function elemClass(i) { return ['wood', 'fire', 'earth', 'metal', 'water'][i]; }

  function renderResult(r) {
    var d = dict();
    var box = $('#result');
    box.innerHTML = '';

    /* 1. 사주 원국 */
    var pcard = el('div', 'card reveal');
    var head = el('div', 'section-head');
    head.style.margin = '0 0 18px';
    head.appendChild(el('p', 'kicker', d.result.kicker));
    pcard.appendChild(head);

    var grid = el('div', 'pillars');
    ['year', 'month', 'day', 'hour'].forEach(function (pos) {
      var p = r.pillars[pos];
      var cell = el('div', 'pillar');
      cell.appendChild(el('div', 'pos', d.result.pillars[pos]));
      if (!p) {
        cell.className += ' empty';
        cell.appendChild(el('div', 'hz', '—'));
        cell.appendChild(el('div', 'ko', d.result.noTime));
      } else {
        cell.className += ' e-' + elemClass(p.stemElement);
        cell.appendChild(el('div', 'hz', p.stemHanja));
        cell.appendChild(el('div', 'ko', p.stemKo + ' · ' + p.branchKo));
        if (pos !== 'day') cell.appendChild(el('span', 'tg', d.tenGods[p.tenGod]));
        cell.setAttribute('title', p.stemKo + p.branchKo + ' · ' + d.elements[elemClass(p.stemElement)] + '/' + d.elements[elemClass(p.branchElement)]);
      }
      grid.appendChild(cell);
    });
    pcard.appendChild(grid);

    var meta = el('p', 'hint');
    meta.style.marginTop = '14px';
    meta.textContent = d.zodiacLabel + ' ' + d.animals[r.zodiac.branch] + ' · ' + d.result.calcNote;
    pcard.appendChild(meta);
    box.appendChild(pcard);

    /* 2. 일간 */
    var dm = d.dm[r.dayMaster.stem];
    var dmCard = el('div', 'card reveal dm-card');
    var glyph = el('div', 'dm-glyph');
    glyph.appendChild(el('span', 'stem', ENGINE.STEMS[r.dayMaster.stem]));
    var elLabel = d.elements[elemClass(r.dayMaster.element)];
    glyph.appendChild(el('span', 'el', elLabel));
    dmCard.appendChild(glyph);
    var body = el('div', 'dm-body');
    body.appendChild(el('p', 'label', d.result.dmLabel));
    body.appendChild(el('h3', null, dm.name));
    body.appendChild(el('p', null, dm.line));
    body.appendChild(el('p', 'kwlabel', d.result.keywordLabel));
    var chips = el('div', 'chips');
    dm.kw.forEach(function (k) { chips.appendChild(el('span', null, k)); });
    body.appendChild(chips);
    dmCard.appendChild(body);
    box.appendChild(dmCard);

    /* 3. 오행 */
    var ec = el('div', 'card reveal');
    var eh = el('div', 'section-head');
    eh.style.margin = '0 0 16px';
    eh.appendChild(el('p', 'kicker', d.result.elementSub));
    eh.appendChild(el('h2', null, d.result.elementTitle));
    eh.querySelector('h2').style.fontSize = '20px';
    ec.appendChild(eh);

    var bars = el('div', 'bars');
    for (var i = 0; i < 5; i++) {
      var row = el('div', 'bar-row');
      row.appendChild(el('span', 'name', d.elements[ELEMS[i]]));
      var track = el('div', 'track');
      var fill = el('div', 'fill ' + elemClass(i));
      fill.style.width = '0%';
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el('span', 'val', (r.elements.pct[i]).toFixed(1) + '%'));
      bars.appendChild(row);
      (function (f, w) { setTimeout(function () { f.style.width = (w > 0 ? Math.max(2, w) : 0) + '%'; }, 60); })(fill, r.elements.pct[i]);
    }
    ec.appendChild(bars);

    var note = el('div', 'elem-note');
    var n1 = el('div');
    n1.appendChild(el('b', null, d.result.strongest + ' · ' + d.elements[ELEMS[r.elements.strongest]]));
    n1.appendChild(document.createTextNode(d.elemStrong[ELEMS[r.elements.strongest]]));
    var n2 = el('div');
    n2.appendChild(el('b', null, d.result.weakest + ' · ' + d.elements[ELEMS[r.elements.weakest]]));
    var weakText = r.elements.missing.length
      ? d.result.missing.replace('{el}', d.elementPlain[ELEMS[r.elements.weakest]])
      : d.elemWeak[ELEMS[r.elements.weakest]];
    n2.appendChild(document.createTextNode(weakText));
    note.appendChild(n1);
    note.appendChild(n2);
    ec.appendChild(note);
    box.appendChild(ec);

    /* 4. 2027 */
    var rel = REL[r.seun.relation];
    var relText = d.relation[rel];
    var y = el('div', 'card reveal y2027');
    y.appendChild(el('div', 'ganji', '丁未'));
    y.appendChild(el('p', 'label', d.result.y2027));
    y.querySelector('.label').style.cssText = 'font-size:11px;letter-spacing:.2em;color:var(--gold);text-transform:uppercase;margin:0 0 8px';
    y.appendChild(el('h3', null, relText.title));
    y.appendChild(el('p', null, relText.line));
    y.appendChild(el('div', 'meta', d.result.y2027sub + ' · ' + r.seun.ganji));
    box.appendChild(y);

    /* 5. 잠긴 부분 */
    var lock = el('div', 'card reveal locked');
    lock.appendChild(el('h3', null, d.result.lockedTitle));
    var ul = el('ul');
    d.result.locked.forEach(function (t) {
      var li = el('li');
      li.appendChild(el('span', 'lk'));
      li.appendChild(el('span', null, t));
      ul.appendChild(li);
    });
    lock.appendChild(ul);
    var actions = el('div', 'result-actions');
    var cta = el('button', 'btn', d.result.lockedCta);
    cta.type = 'button';
    cta.addEventListener('click', function () {
      document.getElementById('pricing').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    var again = el('button', 'btn ghost', d.result.again);
    again.type = 'button';
    again.addEventListener('click', function () {
      document.getElementById('birthDate').focus();
      document.getElementById('reader').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    actions.appendChild(cta);
    actions.appendChild(again);
    lock.appendChild(actions);
    box.appendChild(lock);

    box.hidden = false;
  }

  /* ----------------------------- 폼 ----------------------------- */
  function handleSubmit(ev) {
    ev.preventDefault();
    var errBox = $('#formError');
    errBox.textContent = '';
    var dateVal = $('#birthDate').value;
    if (!dateVal) { errBox.textContent = dict().form.needDate; $('#birthDate').focus(); return; }
    var parts = dateVal.split('-').map(Number);
    if (parts.length !== 3 || !parts[0] || parts[0] < 1900 || parts[0] > 2026) {
      errBox.textContent = dict().form.badDate; return;
    }
    var noTime = $('#noTime').checked;
    var timeVal = $('#birthTime').value;
    var hour = null, minute = 0;
    if (!noTime && timeVal) {
      var tp = timeVal.split(':').map(Number);
      hour = tp[0]; minute = tp[1] || 0;
    }
    var genderEl = $('input[name="gender"]:checked');
    var gender = genderEl ? genderEl.value : 'none';

    var input = {
      year: parts[0], month: parts[1], day: parts[2],
      hour: hour, minute: minute,
      hasTime: hour !== null,
      gender: gender
    };
    var res;
    try {
      res = ENGINE.computeSaju(input);
    } catch (e) {
      errBox.textContent = dict().form.badDate;
      return;
    }
    state.lastInput = input;
    state.result = res;
    renderResult(res);

    var box = $('#result');
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    box.setAttribute('tabindex', '-1');
    setTimeout(function () { box.focus({ preventScroll: true }); }, 420);
  }

  /* ----------------------------- 초기화 ----------------------------- */
  function init() {
    $('#sajuForm').addEventListener('submit', handleSubmit);
    $('#noTime').addEventListener('change', function () {
      $('#birthTime').disabled = this.checked;
      if (this.checked) $('#birthTime').value = '';
    });
    $$('#langSwitch button').forEach(function (b) {
      b.addEventListener('click', function () { applyLanguage(b.getAttribute('data-lang')); });
    });
    $('#modalClose').addEventListener('click', function () { $('#modal').hidden = true; });
    $('#modal').addEventListener('click', function (e) { if (e.target === this) this.hidden = true; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('#modal').hidden = true; });

    var saved = null;
    try { saved = localStorage.getItem('myeongri.lang'); } catch (e) {}
    var guess = saved || (navigator.language || 'ko').slice(0, 2);
    if (!I18N[guess]) guess = 'ko';
    applyLanguage(guess);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 다른 스크립트(검수 스크립트)에서 쓸 수 있게
  window.__myeongri = { state: state, applyLanguage: applyLanguage, compute: function (i) { return ENGINE.computeSaju(i); } };
})();
