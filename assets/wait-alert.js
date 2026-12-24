/*!
 * WorldPeople — 대기 안내 + 답장·견적 도착 라이브 알림 (2026-12-24)
 * ---------------------------------------------------------------------------
 * 1) 1초 문의(inquiry.js) · life/buy.html 접수 직후 보여 주는 "보통 5~15분 안에
 *    답장드려요" 안내 문구는 각 화면의 12개 국어 표(wpq-wait / wpa-wait-card)에
 *    들어 있고, 이 파일은 배너 · 소리 · 진동 · 조회를 맡는다.
 * 2) 접수번호가 localStorage 에 남아 있는 동안(페이지·PWA 가 열려 있을 때만)
 *    18초마다 기존 엔드포인트를 조용히 조회한다 — GAS 새 액션 없음.
 *      · 1초 문의  wp_inq_threads_v1  → GET ?action=inquiry_list&id=..&key=..
 *      · 구매대행  wp_wait_orders_v1  → GET ?action=status_page&no=..&phone=..
 * 3) 답장/견적이 새로 도착하면
 *      · 화면 맨 위 고정 배너(라임/화이트 · 탭하면 답장 팝업 / status.html 로 이동)
 *      · WebAudio 2음 차임(제출 클릭 등 첫 터치에서 AudioContext 잠금 해제)
 *      · navigator.vibrate([120,80,120]) (미지원 기기는 조용히 무시)
 *    탭/닫기로 "확인"하면 wp_wait_seen_v1 에 기록해 같은 답장은 다시 울리지 않는다.
 *    확인한 문의·주문은 더 이상 조회하지 않는다(스팸·과금 방지).
 * 4) GAS 계약 · food-mode/today-mode · status.html 핵심 로직은 건드리지 않는다.
 *
 * 공개 API: WPWaitAlert.unlock() · .tick() · .kick() · .watchOrder(no, phone)
 *           .markInquirySeen() · .chime() · .vibrate() · .state() · .showBanner()
 */
(function () {
  'use strict';
  if (window.WPWaitAlert) return;

  var GAS_URL = 'https://script.google.com/macros/s/AKfycbyIPvWdcNWAoL95NptSfte1NaHc68bt3XLojuezWhTfJimzhIaYLJs3MHYalfC-8fl9/exec';
  var INQ_KEY = 'wp_inq_threads_v1';   /* inquiry.js 소유 — 읽기만 한다 */
  var ORD_KEY = 'wp_wait_orders_v1';   /* [{no, phone, at}] — buy.html 접수 성공 시 등록 */
  var SEEN_KEY = 'wp_wait_seen_v1';    /* {inq:{id:{sig,seen,at}}, ord:{no:{sig,seen,at}}} */
  var POLL_MS = 18000;
  var REQ_TIMEOUT_MS = 25000;
  var ORD_KEEP_MS = 7 * 24 * 3600 * 1000;    /* 접수번호 기억 7일 */
  var INQ_MAX_AGE_MS = 7 * 24 * 3600 * 1000; /* 문의 접수 7일까지만 조회 */
  var INQ_MAX_POLL = 3;                      /* 한 번에 조회할 최근 문의 최대 3건 */
  var LANGS = ['ko', 'en', 'th', 'vi', 'id', 'km', 'my', 'lo', 'si', 'hi', 'uz', 'ru'];

  /* ───────────── 12개 국어 문구 ───────────── */
  var T = {
    inqT: {
      ko: '🔔 답장이 도착했어요!', en: '🔔 Your reply has arrived!', th: '🔔 มีคำตอบแล้ว!', vi: '🔔 Đã có câu trả lời!',
      id: '🔔 Balasan sudah datang!', km: '🔔 មានការឆ្លើយតបហើយ!', my: '🔔 အဖြေရောက်လာပါပြီ!', lo: '🔔 ມີຄຳຕອບແລ້ວ!',
      si: '🔔 පිළිතුර ලැබුණි!', hi: '🔔 जवाब आ गया है!', uz: '🔔 Javob keldi!', ru: '🔔 Пришёл ответ!'
    },
    inqS: {
      ko: '탭해서 답장을 바로 확인하세요', en: 'Tap to see the reply right now', th: 'แตะเพื่อดูคำตอบได้เลย', vi: 'Chạm để xem câu trả lời ngay',
      id: 'Ketuk untuk langsung melihat balasan', km: 'ចុចដើម្បីមើលការឆ្លើយតបឥឡូវនេះ', my: 'အဖြေကို ချက်ချင်းကြည့်ရန် နှိပ်ပါ', lo: 'ແຕະເພື່ອເບິ່ງຄຳຕອບໄດ້ເລີຍ',
      si: 'පිළිතුර බැලීමට ස්පර්ශ කරන්න', hi: 'जवाब तुरंत देखने के लिए टैप करें', uz: 'Javobni darhol ko\'rish uchun bosing', ru: 'Нажмите, чтобы сразу посмотреть ответ'
    },
    inqGo: {
      ko: '답장 보기', en: 'View reply', th: 'ดูคำตอบ', vi: 'Xem trả lời',
      id: 'Lihat balasan', km: 'មើលការឆ្លើយតប', my: 'အဖြေကြည့်ရန်', lo: 'ເບິ່ງຄຳຕອບ',
      si: 'පිළිතුර බලන්න', hi: 'जवाब देखें', uz: 'Javobni ko\'rish', ru: 'Смотреть ответ'
    },
    ordT: {
      ko: '🔔 견적이 도착했어요!', en: '🔔 Your quote has arrived!', th: '🔔 ใบเสนอราคามาแล้ว!', vi: '🔔 Báo giá đã đến!',
      id: '🔔 Penawaran sudah datang!', km: '🔔 តម្លៃបានមកដល់ហើយ!', my: '🔔 ဈေးနှုန်းရောက်လာပါပြီ!', lo: '🔔 ໃບສະເໜີລາຄາມາແລ້ວ!',
      si: '🔔 මිල ගණන් ලැබුණි!', hi: '🔔 कोटेशन आ गया है!', uz: '🔔 Narx taklifi keldi!', ru: '🔔 Пришёл расчёт!'
    },
    ordS: {
      ko: '탭해서 금액과 배송일을 확인하세요', en: 'Tap to see the price and delivery date', th: 'แตะเพื่อดูราคาและวันจัดส่ง', vi: 'Chạm để xem giá và ngày giao',
      id: 'Ketuk untuk melihat harga dan tanggal kirim', km: 'ចុចដើម្បីមើលតម្លៃ និងថ្ងៃដឹក', my: 'ဈေးနှင့် ပို့မည့်ရက်ကို ကြည့်ရန် နှိပ်ပါ', lo: 'ແຕະເພື່ອເບິ່ງລາຄາ ແລະ ວັນສົ່ງ',
      si: 'මිල සහ බෙදාහැරීමේ දිනය බැලීමට ස්පර්ශ කරන්න', hi: 'कीमत और डिलीवरी की तारीख देखने के लिए टैप करें', uz: 'Narx va yetkazish kunini ko\'rish uchun bosing', ru: 'Нажмите, чтобы увидеть сумму и дату доставки'
    },
    ordGo: {
      ko: '견적 보기', en: 'View quote', th: 'ดูใบเสนอราคา', vi: 'Xem báo giá',
      id: 'Lihat penawaran', km: 'មើលតម្លៃ', my: 'ဈေးနှုန်းကြည့်ရန်', lo: 'ເບິ່ງລາຄາ',
      si: 'මිල බලන්න', hi: 'कोटेशन देखें', uz: 'Narxni ko\'rish', ru: 'Смотреть расчёт'
    },
    close: {
      ko: '닫기', en: 'Close', th: 'ปิด', vi: 'Đóng', id: 'Tutup', km: 'បិទ', my: 'ပိတ်', lo: 'ປິດ',
      si: 'වසන්න', hi: 'बंद करें', uz: 'Yopish', ru: 'Закрыть'
    }
  };

  /* ───────────── helpers ───────────── */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function digits(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }

  function currentLang() {
    try {
      var wl = document.documentElement.getAttribute('data-wpq-lang');
      if (wl && LANGS.indexOf(wl) >= 0) return wl;
      var saved = lsGet('wp-lang');
      if (saved && LANGS.indexOf(saved) >= 0) return saved;
      if (window.WP_LANG && LANGS.indexOf(window.WP_LANG) >= 0) return window.WP_LANG;
      var m = /(?:^|\s)(?:lang|hx)-([a-z]{2})(?:\s|$)/.exec((document.body && document.body.className) || '');
      if (m && LANGS.indexOf(m[1]) >= 0) return m[1];
      var h = String(document.documentElement.lang || '').slice(0, 2).toLowerCase();
      if (LANGS.indexOf(h) >= 0) return h;
      var nl = String((navigator && navigator.language) || '').slice(0, 2).toLowerCase();
      if (LANGS.indexOf(nl) >= 0) return nl;
    } catch (e) {}
    return 'en';
  }
  function tr(k, lang) { var d = T[k] || {}; return d[lang] || d.en || d.ko || ''; }

  /* ───────────── 소리 (WebAudio 2음 차임) · 진동 ───────────── */
  var actx = null;
  function unlock() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') { try { actx.resume(); } catch (e) {} }
    } catch (e) {}
  }
  function chime() {
    try {
      if (!actx) unlock();
      if (!actx) return;
      if (actx.state === 'suspended') { try { actx.resume(); } catch (e) {} }
      if (actx.state !== 'running') return;
      var now = actx.currentTime;
      var notes = [[880, 0], [1174.66, 0.16]];   /* A5 → D6 · 부드러운 2음 */
      for (var i = 0; i < notes.length; i++) {
        var o = actx.createOscillator();
        var g = actx.createGain();
        o.type = 'sine';
        o.frequency.value = notes[i][0];
        var t0 = now + notes[i][1];
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
        o.connect(g); g.connect(actx.destination);
        o.start(t0); o.stop(t0 + 0.36);
      }
    } catch (e) {}
  }
  function vibrate() {
    try { if (navigator && navigator.vibrate) navigator.vibrate([120, 80, 120]); } catch (e) {}
  }
  var gestureBound = false;
  function bindGesture() {
    if (gestureBound) return;
    gestureBound = true;
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (ev) {
      try { window.addEventListener(ev, unlock, { passive: true }); } catch (e) { window.addEventListener(ev, unlock, false); }
    });
  }

  /* ───────────── 스타일 ───────────── */
  function injectCss() {
    if (document.getElementById('wpa-css')) return;
    var css = ''
      + '.wpa-banner{position:fixed;left:0;right:0;top:0;z-index:2147483400;display:flex;align-items:stretch;gap:6px;'
      + 'padding:calc(8px + env(safe-area-inset-top,0px)) 10px 8px 10px;background:#FFFFFF;color:#121615;'
      + 'border-bottom:5px solid #C9F24D;box-shadow:0 12px 34px rgba(12,18,16,.32);'
      + 'font:700 15px/1.35 "Manrope","Noto Sans KR","Noto Sans Thai","Noto Sans Lao","Noto Sans Khmer","Noto Sans Myanmar","Noto Sans Sinhala","Noto Sans Devanagari",system-ui,sans-serif;'
      + '-webkit-tap-highlight-color:transparent;transform:translateY(-140%);visibility:hidden;transition:transform .26s ease,visibility .26s}'
      + '.wpa-banner.on{transform:none;visibility:visible}'
      + '.wpa-b-main{flex:1 1 auto;display:flex;align-items:center;gap:10px;min-height:56px;padding:6px 8px 6px 6px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:14px;-webkit-tap-highlight-color:transparent}'
      + '.wpa-b-main:focus-visible{outline:3px solid #121615;outline-offset:2px}'
      + '.wpa-b-ic{flex:none;display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:50%;background:#C9F24D;border:2.5px solid #121615;font-size:20px;line-height:1;animation:wpaRing 1.6s infinite}'
      + '@keyframes wpaRing{0%,100%{box-shadow:0 0 0 0 rgba(201,242,77,.85)}50%{box-shadow:0 0 0 7px rgba(201,242,77,0)}}'
      + '.wpa-b-tx{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}'
      + '.wpa-b-t{font-size:16.5px;font-weight:900;line-height:1.25;letter-spacing:-.01em;color:#121615}'
      + '.wpa-b-s{font-size:12.5px;font-weight:700;line-height:1.35;color:#4B5551}'
      + '.wpa-b-go{flex:none;display:inline-flex;align-items:center;justify-content:center;padding:10px 12px;border-radius:999px;background:#C9F24D;border:2px solid #121615;color:#121615;font-size:13px;font-weight:900;white-space:nowrap}'
      + '.wpa-b-x{flex:none;align-self:center;width:42px;height:42px;border-radius:50%;border:1.5px solid #CBD4D0;background:#fff;color:#333B39;font-size:17px;font-weight:800;line-height:1;cursor:pointer;padding:0}'
      + '@media (max-width:400px){.wpa-b-t{font-size:15.5px}.wpa-b-s{font-size:11.5px}.wpa-b-go{display:none}.wpa-b-ic{width:38px;height:38px;font-size:18px}}'
      + '.wpa-wait-card{margin:12px 0 6px;padding:14px 16px;border-radius:16px;background:#F7FCE8;border:2.5px solid #C9F24D;text-align:left}'
      + '.wpa-wait-card .wpa-wait-main{margin:0;font-size:16.5px;line-height:1.55;font-weight:900;color:#121615;letter-spacing:-.01em;word-break:keep-all}'
      + '.wpa-wait-card .wpa-wait-sub{margin:8px 0 0;font-size:13px;line-height:1.5;font-weight:700;color:#4B5551}'
      + '@media (max-width:600px){.wpa-wait-card .wpa-wait-main{font-size:17.5px}.wpa-wait-card .wpa-wait-sub{font-size:13.5px}}'
      + '@media (prefers-reduced-motion:reduce){.wpa-banner{transition:none}.wpa-b-ic{animation:none}}';
    var st = document.createElement('style');
    st.id = 'wpa-css';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ───────────── 저장소 ───────────── */
  function loadSeen() {
    try {
      var o = JSON.parse(lsGet(SEEN_KEY) || '{}') || {};
      if (!o.inq || typeof o.inq !== 'object') o.inq = {};
      if (!o.ord || typeof o.ord !== 'object') o.ord = {};
      return o;
    } catch (e) { return { inq: {}, ord: {} }; }
  }
  function saveSeen(o) { lsSet(SEEN_KEY, JSON.stringify(o)); }
  function loadOrders() {
    try { var a = JSON.parse(lsGet(ORD_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function saveOrders(a) { lsSet(ORD_KEY, JSON.stringify((a || []).slice(0, 10))); }
  function loadThreads() {
    try { var a = JSON.parse(lsGet(INQ_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }

  /* ───────────── 상단 고정 배너 ───────────── */
  var banner = null, bannerAlert = null;

  function ensureBanner() {
    if (banner && document.body && document.body.contains(banner)) return banner;
    injectCss();
    banner = document.createElement('div');
    banner.id = 'wpa-banner';
    banner.className = 'wpa-banner';
    banner.setAttribute('role', 'alert');
    banner.setAttribute('aria-live', 'assertive');
    banner.innerHTML = '<button type="button" class="wpa-b-main" data-wpa-tap>'
      + '<span class="wpa-b-ic" aria-hidden="true">🔔</span>'
      + '<span class="wpa-b-tx"><span class="wpa-b-t"></span><span class="wpa-b-s"></span></span>'
      + '<span class="wpa-b-go"></span></button>'
      + '<button type="button" class="wpa-b-x" data-wpa-x aria-label="Close">✕</button>';
    banner.querySelector('[data-wpa-tap]').addEventListener('click', onBannerTap);
    banner.querySelector('[data-wpa-x]').addEventListener('click', onBannerDismiss);
    document.body.appendChild(banner);
    return banner;
  }

  function bannerOn() { return !!(banner && banner.classList.contains('on')); }

  function showBanner(a, opts) {
    ensureBanner();
    bannerAlert = a;
    var lang = currentLang();
    var kT = a.kind === 'inq' ? 'inqT' : 'ordT';
    var kS = a.kind === 'inq' ? 'inqS' : 'ordS';
    var kG = a.kind === 'inq' ? 'inqGo' : 'ordGo';
    banner.querySelector('.wpa-b-t').textContent = tr(kT, lang);
    banner.querySelector('.wpa-b-s').textContent = tr(kS, lang);
    banner.querySelector('.wpa-b-go').textContent = tr(kG, lang) + ' →';
    banner.querySelector('[data-wpa-x]').setAttribute('aria-label', tr('close', lang));
    banner.setAttribute('data-kind', a.kind);
    banner.setAttribute('data-lang', lang);
    banner.classList.add('on');
    if (!opts || opts.silent !== true) { chime(); vibrate(); }
  }

  function hideBanner() {
    if (banner) banner.classList.remove('on');
    bannerAlert = null;
  }

  function markSeen(kind, key, sig) {
    var s = loadSeen();
    if (kind === 'inq') s.inq[key] = { sig: String(sig || ''), seen: true, at: Date.now() };
    else s.ord[key] = { sig: String(sig || ''), seen: true, at: Date.now() };
    saveSeen(s);
  }

  function onBannerTap() {
    var a = bannerAlert;
    if (!a) return;
    markSeen(a.kind, a.kind === 'inq' ? a.id : a.no, a.sig);
    hideBanner();
    if (a.kind === 'inq') {
      try { if (window.WPInquiry && window.WPInquiry.open) window.WPInquiry.open({ tab: 'my' }); } catch (e) {}
    } else {
      var ph = digits(a.phone).slice(-4);
      location.href = '/life/status.html?id=' + encodeURIComponent(a.no) + (ph.length === 4 ? '&phone=' + ph : '');
    }
  }

  function onBannerDismiss() {
    var a = bannerAlert;
    if (!a) return;
    markSeen(a.kind, a.kind === 'inq' ? a.id : a.no, a.sig);
    hideBanner();
  }

  /* ───────────── 조회 (GAS GET · 기존 액션 그대로) ───────────── */
  function gasGet(url) {
    var ctrl = null;
    try { if (typeof AbortController !== 'undefined') ctrl = new AbortController(); } catch (e) {}
    var opts = { method: 'GET', redirect: 'follow', credentials: 'omit', cache: 'no-store' };
    if (ctrl) opts.signal = ctrl.signal;
    var tId = 0;
    if (ctrl) tId = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, REQ_TIMEOUT_MS);
    return fetch(url, opts).then(function (r) { return r.text(); }).then(function (txt) {
      if (tId) clearTimeout(tId);
      var j = null; try { j = JSON.parse(txt); } catch (e) {}
      return j;
    }, function () { if (tId) clearTimeout(tId); return null; });
  }

  function inquiryModalOnMy() {
    try {
      var v = document.querySelector('.wpq-veil[data-open="1"]');
      if (!v) return false;
      var pm = v.querySelector('[data-wpq-pane="my"]');
      return !!(pm && !pm.hidden);
    } catch (e) { return false; }
  }

  function pollInquiry(seen, silentInq) {
    var out = [];
    var now = Date.now();
    var threads = loadThreads().filter(function (th) {
      return th && th.id && th.key && (now - Number(th.at || 0)) < INQ_MAX_AGE_MS;
    }).slice(0, INQ_MAX_POLL);
    var jobs = threads.map(function (th) {
      var rec = seen.inq[th.id];
      if (rec && rec.seen) return Promise.resolve();   /* 확인한 문의는 다시 조회하지 않는다 */
      var url = GAS_URL + '?action=inquiry_list&id=' + encodeURIComponent(th.id) + '&key=' + encodeURIComponent(th.key) + '&_=' + Date.now();
      return gasGet(url).then(function (j) {
        if (!j || j.ok !== true || j.found !== true || !j.inquiry) return;
        var inq = j.inquiry;
        if (inq.status !== 'replied' || !inq.reply) return;
        var sig = String(inq.reply_at || 'replied');
        var cur = seen.inq[th.id];
        if (cur && cur.sig === sig) {
          if (!cur.seen) out.push({ kind: 'inq', id: String(th.id), sig: sig, existing: true });
          return;
        }
        out.push({ kind: 'inq', id: String(th.id), sig: sig, existing: false });
        seen.inq[th.id] = { sig: sig, seen: false, at: Date.now() };
      });
    });
    return Promise.all(jobs).then(function () {
      if (silentInq) {
        /* 답장 팝업의 [내 문의 · 답장] 탭을 보고 있으면 배너 없이 확인 처리 */
        for (var k in seen.inq) {
          if (seen.inq[k] && !seen.inq[k].seen) { seen.inq[k].seen = true; seen.inq[k].at = Date.now(); }
        }
        if (bannerAlert && bannerAlert.kind === 'inq') hideBanner();
        return [];
      }
      return out;
    });
  }

  function pollOrders(seen) {
    var out = [];
    var now = Date.now();
    var arr = loadOrders().filter(function (o) { return o && o.no && (now - Number(o.at || 0)) < ORD_KEEP_MS; });
    var jobs = arr.map(function (o) {
      var rec = seen.ord[o.no];
      if (rec && rec.seen) return Promise.resolve();   /* 확인한 견적은 다시 조회하지 않는다 */
      var url = GAS_URL + '?action=status_page&no=' + encodeURIComponent(o.no) + '&phone=' + encodeURIComponent(digits(o.phone)) + '&_=' + Date.now();
      return gasGet(url).then(function (j) {
        if (!j || j.ok !== true || j.found !== true || !j.order) return;
        var od = j.order;
        var st = String(od.status || 'received');
        var quoteAt = String(od.quote_at || '');
        var optN = (od.options && od.options.length) || 0;
        var waitingQuote = (st === 'quoted') || (st === 'received' && (!!quoteAt || optN > 0));
        if (!waitingQuote) return;
        var sig = st + '|' + quoteAt + '|' + optN;
        var cur = seen.ord[o.no];
        if (cur && cur.sig === sig) {
          if (!cur.seen) out.push({ kind: 'ord', no: String(o.no), phone: String(o.phone || ''), sig: sig, existing: true });
          return;
        }
        out.push({ kind: 'ord', no: String(o.no), phone: String(o.phone || ''), sig: sig, existing: false });
        seen.ord[o.no] = { sig: sig, seen: false, at: Date.now() };
      });
    });
    return Promise.all(jobs).then(function () { return out; });
  }

  var busy = false;
  function tick(force) {
    if (busy) return;
    if (!force && document.visibilityState && document.visibilityState !== 'visible') return;
    var hasInq = loadThreads().length > 0;
    var hasOrd = loadOrders().length > 0;
    if (!hasInq && !hasOrd) return;
    busy = true;
    var seen = loadSeen();
    var silentInq = inquiryModalOnMy();
    Promise.all([pollInquiry(seen, silentInq), pollOrders(seen)]).then(function (res) {
      saveSeen(seen);
      busy = false;
      var all = (res[0] || []).concat(res[1] || []);
      if (!all.length) return;
      var fresh = all.filter(function (a) { return !a.existing; });
      if (fresh.length) {
        showBanner(fresh[fresh.length - 1], { silent: false });
      } else if (!bannerOn()) {
        showBanner(all[all.length - 1], { silent: true });
      }
    }).catch(function () { busy = false; });
  }

  var kickTimer = 0;
  function kick() {
    unlock();
    if (kickTimer) clearTimeout(kickTimer);
    kickTimer = setTimeout(function () { kickTimer = 0; tick(true); }, 1200);
  }

  /* ───────────── 공개 API ───────────── */
  function watchOrder(no, phone) {
    no = String(no || '').trim();
    if (!no) return;
    unlock();
    var arr = loadOrders().filter(function (o) { return o && o.no !== no; });
    arr.unshift({ no: no, phone: digits(phone), at: Date.now() });
    saveOrders(arr);
    var s = loadSeen();
    if (s.ord[no]) { delete s.ord[no]; saveSeen(s); }
    kick();
  }

  function markInquirySeen() {
    var s = loadSeen();
    var ch = false;
    for (var k in s.inq) {
      if (s.inq[k] && !s.inq[k].seen) { s.inq[k].seen = true; s.inq[k].at = Date.now(); ch = true; }
    }
    if (ch) saveSeen(s);
    if (bannerAlert && bannerAlert.kind === 'inq') hideBanner();
  }

  function boot() {
    injectCss();
    bindGesture();
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') tick(false);
    });
    window.addEventListener('pageshow', function () { tick(false); });
    setTimeout(function () { tick(true); }, 1500);
    setInterval(function () { tick(false); }, POLL_MS);
    /* 새로고침 뒤에도 아직 확인하지 않은 알림은 조용히(소리 없이) 다시 보여 준다 */
    try {
      var s = loadSeen(), any = null;
      for (var k in s.inq) {
        if (s.inq[k] && !s.inq[k].seen) any = { kind: 'inq', id: k, sig: s.inq[k].sig, existing: true };
      }
      for (var n in s.ord) {
        if (s.ord[n] && !s.ord[n].seen) {
          var ph = '';
          var a = loadOrders();
          for (var i = 0; i < a.length; i++) if (a[i].no === n) ph = a[i].phone || '';
          any = { kind: 'ord', no: n, sig: s.ord[n].sig, phone: ph, existing: true };
        }
      }
      if (any) showBanner(any, { silent: true });
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.WPWaitAlert = {
    version: '2026-12-24',
    unlock: unlock, chime: chime, vibrate: vibrate,
    tick: function () { tick(true); },
    kick: kick,
    watchOrder: watchOrder,
    markInquirySeen: markInquirySeen,
    showBanner: showBanner, hideBanner: hideBanner,
    currentLang: currentLang, tr: tr,
    strings: function () { return T; },
    state: function () { return { seen: loadSeen(), orders: loadOrders(), threads: loadThreads(), banner: bannerAlert }; }
  };
})();
