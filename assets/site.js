/* WorldPeople — shared mobile helpers (2026-12-20)
   1) Mobile menu: .nav-toggle opens/closes .site-header.nav-open (panel is CSS-driven).
   2) Tables: copies the <thead> labels onto each <td data-label> so the mobile CSS
      can stack wide tables as readable cards instead of horizontal scrolling.
   3) Nav i18n (12 languages, wp-lang): translates the header menu + menu button,
      renames 생활 대행 -> 구매대행 · 택배, swaps 10시간 음악 for the YouTube link,
      and inserts a ← Back pill at the top-left of every subpage header.
   Loaded with `defer`. */
(function () {
  'use strict';

  /* ---------- 0) GA4 (gtag.js) — loaded on every page that includes site.js.
     Pages with the snippet already in <head> (index, store, study, life/*) skip this. ---------- */
  (function () {
    try {
      if (window.gtag || document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) return;
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=G-848H20S2TC';
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', 'G-848H20S2TC');
    } catch (e) {}
  })();

  var LANGS = ["th", "vi", "en", "id", "km", "my", "lo", "si", "hi", "uz", "ru", "ko"];
  var MAP = { ko: 'ko', en: 'en', th: 'th', vi: 'vi', id: 'id', in: 'id', hi: 'hi', km: 'km', my: 'my', lo: 'lo', si: 'si', uz: 'uz', ru: 'ru' };
  var YT_URL = 'https://www.youtube.com/@worldpeopleinkorea1474';
  var NAV = {
  "home": {
    "th": "หน้าแรก",
    "vi": "Trang chủ",
    "en": "Home",
    "id": "Beranda",
    "km": "ទំព័រដើម",
    "my": "ပင်မစာမျက်နှာ",
    "lo": "ໜ້າຫຼັກ",
    "si": "මුල් පිටුව",
    "hi": "होम",
    "uz": "Bosh sahifa",
    "ru": "Главная",
    "ko": "홈"
  },
  "lifeLink": {
    "th": "🛒 ช้อปปิ้ง · 📦 ส่งพัสดุ",
    "vi": "🛒 Mua sắm · 📦 Gửi hàng",
    "en": "🛒 Shopping · 📦 Parcel",
    "id": "🛒 Belanja · 📦 Paket",
    "km": "🛒 ទិញទំនិញ · 📦 ផ្ញើកញ្ចប់",
    "my": "🛒 ဈေးဝယ် · 📦 ပါဆယ်",
    "lo": "🛒 ຊື້ເຄື່ອງ · 📦 ສົ່ງພັດສະດຸ",
    "si": "🛒 සාප්පු · 📦 පාර්සල්",
    "hi": "🛒 शॉपिंग · 📦 पार्सल",
    "uz": "🛒 Xarid · 📦 Posilka",
    "ru": "🛒 Покупки · 📦 Посылки",
    "ko": "🛒 쇼핑 · 📦 택배"
  },
  "buy": {
    "th": "🛒 ช้อปปิ้ง",
    "vi": "🛒 Mua sắm",
    "en": "🛒 Shopping",
    "id": "🛒 Belanja",
    "km": "🛒 ទិញទំនិញ",
    "my": "🛒 ဈေးဝယ်",
    "lo": "🛒 ຊື້ເຄື່ອງ",
    "si": "🛒 සාප්පු",
    "hi": "🛒 शॉपिंग",
    "uz": "🛒 Xarid",
    "ru": "🛒 Покупки",
    "ko": "🛒 쇼핑"
  },
  "charge": {
    "th": "เติมเงินมือถือ",
    "vi": "Nạp điện thoại",
    "en": "Phone top-up",
    "id": "Isi pulsa",
    "km": "បញ្ចូលលុយទូរស័ព្ទ",
    "my": "ဖုန်းငွေဖြည့်",
    "lo": "ເຕີມເງິນມືຖື",
    "si": "දුරකථන ටොප්-අප්",
    "hi": "फ़ोन रीचार्ज",
    "uz": "Telefon to'ldirish",
    "ru": "Пополнение телефона",
    "ko": "선불폰 충전"
  },
  "parcel": {
    "th": "ส่งพัสดุ",
    "vi": "Gửi bưu kiện",
    "en": "Parcel",
    "id": "Kirim paket",
    "km": "ផ្ញើកញ្ចប់",
    "my": "ပါဆယ်",
    "lo": "ສົ່ງພັດສະດຸ",
    "si": "පාර්සල්",
    "hi": "पार्सल",
    "uz": "Posilka",
    "ru": "Посылка",
    "ko": "택배"
  },
  "visit": {
    "th": "จองคิวยื่นเอกสาร",
    "vi": "Đặt lịch xuất nhập cảnh",
    "en": "Immigration visit booking",
    "id": "Daftar kunjungan imigrasi",
    "km": "កក់ជួបអន្តោប្រវេសន៍",
    "my": "လဝက်ချိန်းဆို",
    "lo": "ຈອງຄິວກົມກວດຄົນເຂົ້າເມືອງ",
    "si": "ආගමන විගමන පැමිණීමේ වෙන්කිරීම",
    "hi": "इमिग्रेशन विज़िट बुकिंग",
    "uz": "Immigratsiya tashrifi",
    "ru": "Визит в иммиграцию",
    "ko": "출입국 방문예약"
  },
  "transport": {
    "th": "การเดินทาง · ที่พัก",
    "vi": "Đi lại · chỗ ở",
    "en": "Transport & stays",
    "id": "Transportasi & penginapan",
    "km": "ដំណើរ · កន្លែងស្នាក់",
    "my": "သွားလာရေး · တည်းခိုရာ",
    "lo": "ການເດີນທາງ · ບໍ່ພັກ",
    "si": "ප්‍රවාහන · නවාතැන්",
    "hi": "यातायात · ठहरना",
    "uz": "Transport · turar joy",
    "ru": "Транспорт · жильё",
    "ko": "교통·숙소 안내"
  },
  "store": {
    "th": "🛒 มาร์ต · ร้านค้า",
    "vi": "🛒 Siêu thị · Cửa hàng",
    "en": "🛒 Mart · Store",
    "id": "🛒 Mart · Toko",
    "km": "🛒 ម៉ាត · ហាង",
    "my": "🛒 စူပါမားကတ် · စတိုး",
    "lo": "🛒 ມາດ · ຮ້ານ",
    "si": "🛒 මාර්ට් · ස්ටෝර්",
    "hi": "🛒 मार्ट · स्टोर",
    "uz": "🛒 Mart · Do'kon",
    "ru": "🛒 Маркет · Магазин",
    "ko": "🛒 마트 · 스토어"
  },
  "study": {
    "th": "เรียนต่อ",
    "vi": "Du học",
    "en": "Study",
    "id": "Kuliah",
    "km": "សិក្សា",
    "my": "ပညာသင်ရေး",
    "lo": "ຮຽນຕໍ່",
    "si": "අධ්‍යාපනය",
    "hi": "पढ़ाई",
    "uz": "O'qish",
    "ru": "Учёба",
    "ko": "유학"
  },
  "goods": {
    "th": "สินค้า",
    "vi": "Hàng hóa",
    "en": "Goods",
    "id": "Barang",
    "km": "ទំនិញ",
    "my": "ပစ္စည်းများ",
    "lo": "ສິນຄ້າ",
    "si": "භාණ්ඩ",
    "hi": "गुड्स",
    "uz": "Buyumlar",
    "ru": "Товары",
    "ko": "굿즈"
  },
  "photoId": {
    "th": "รูปติดบัตร",
    "vi": "Ảnh thẻ",
    "en": "Photo ID",
    "id": "Foto ID",
    "km": "រូបថតសម្គាល់អត្តសញ្ញាណ",
    "my": "ID ဓာတ်ပုံ",
    "lo": "ຮູບຖ່າຍ ID",
    "si": "හැඳුනුම්පත් ඡායාරූප",
    "hi": "फ़ोटो आईडी",
    "uz": "ID foto",
    "ru": "Фото на документы",
    "ko": "증명사진"
  },
  "showcase": {
    "th": "ผลงาน",
    "vi": "Trưng bày",
    "en": "Showcase",
    "id": "Pameran",
    "km": "ការបង្ហាញ",
    "my": "ပြခန်း",
    "lo": "ສະແດງຜົນງານ",
    "si": "ප්‍රදර්ශනය",
    "hi": "शोकेस",
    "uz": "Namoyish",
    "ru": "Витрина",
    "ko": "쇼케이스"
  },
  "photoBook": {
    "th": "สมุดภาพ",
    "vi": "Sách ảnh",
    "en": "Photo book",
    "id": "Buku foto",
    "km": "សៀវភៅរូបថត",
    "my": "ဓာတ်ပုံစာအုပ်",
    "lo": "ປຶ້ມຮູບ",
    "si": "ඡායාරූප පොත",
    "hi": "फ़ोटो बुक",
    "uz": "Foto kitob",
    "ru": "Фотокнига",
    "ko": "포토북"
  },
  "multilingual": {
    "th": "เนื้อหาหลายภาษา",
    "vi": "Nội dung đa ngôn ngữ",
    "en": "Multilingual content",
    "id": "Konten multibahasa",
    "km": "ខ្លឹមសារពហុភាសា",
    "my": "ဘာသာစကားစုံ အကြောင်းအရာ",
    "lo": "ເນື້ອຫາຫຼາຍພາສາ",
    "si": "බහුභාෂා අන්තර්ගත",
    "hi": "बहुभाषी सामग्री",
    "uz": "Ko'p tilli kontent",
    "ru": "Многоязычный контент",
    "ko": "다국어 콘텐츠"
  },
  "youtube": {
    "th": "YouTube",
    "vi": "YouTube",
    "en": "YouTube",
    "id": "YouTube",
    "km": "YouTube",
    "my": "YouTube",
    "lo": "YouTube",
    "si": "YouTube",
    "hi": "YouTube",
    "uz": "YouTube",
    "ru": "YouTube",
    "ko": "YouTube"
  },
  "guides": {
    "th": "คู่มือ",
    "vi": "Hướng dẫn",
    "en": "Guides",
    "id": "Panduan",
    "km": "មគ្គុទ្ទេសក៍",
    "my": "လမ်းညွှန်",
    "lo": "ຄູ່ມື",
    "si": "මාර්ගෝපදේශ",
    "hi": "गाइड",
    "uz": "Qo'llanmalar",
    "ru": "Гайды",
    "ko": "가이드"
  },
  "contact": {
    "th": "ติดต่อ",
    "vi": "Liên hệ",
    "en": "Contact",
    "id": "Kontak",
    "km": "ទំនាក់ទំនង",
    "my": "ဆက်သွယ်ရန်",
    "lo": "ຕິດຕໍ່",
    "si": "විමසීම්",
    "hi": "संपर्क",
    "uz": "Aloqa",
    "ru": "Контакты",
    "ko": "문의"
  },
  "saju": {
    "th": "K-Saju",
    "vi": "K-Saju",
    "en": "K-Saju",
    "id": "K-Saju",
    "km": "K-Saju",
    "my": "K-Saju",
    "lo": "K-Saju",
    "si": "K-Saju",
    "hi": "K-Saju",
    "uz": "K-Saju",
    "ru": "K-Saju",
    "ko": "K-사주"
  },
  "menu": {
    "th": "เมนู",
    "vi": "Menu",
    "en": "Menu",
    "id": "Menu",
    "km": "ម៉ឺនុយ",
    "my": "မီနူး",
    "lo": "ເມນູ",
    "si": "මෙනුව",
    "hi": "मेन्यू",
    "uz": "Menyu",
    "ru": "Меню",
    "ko": "메뉴"
  },
  "close": {
    "th": "ปิด",
    "vi": "Đóng",
    "en": "Close",
    "id": "Tutup",
    "km": "បិទ",
    "my": "ပိတ်ရန်",
    "lo": "ປິດ",
    "si": "වසන්න",
    "hi": "बंद करें",
    "uz": "Yopish",
    "ru": "Закрыть",
    "ko": "닫기"
  },
  "back": {
    "th": "ย้อนกลับ",
    "vi": "Quay lại",
    "en": "Back",
    "id": "Kembali",
    "km": "ត្រឡប់ក្រោយ",
    "my": "နောက်သို့",
    "lo": "ກັບຄືນ",
    "si": "ආපසු",
    "hi": "वापस",
    "uz": "Orqaga",
    "ru": "Назад",
    "ko": "뒤로가기"
  }
};

  function getSaved() { try { return localStorage.getItem('wp-lang'); } catch (e) { return null; } }
  function detectLang() {
    /* 2026-12-22: ?lang= wins (same order as inquiry.js / language pages) so a
       link opened with ?lang=th keeps the top menu in Thai too. */
    var q = '';
    try { q = String(new URLSearchParams(location.search).get('lang') || '').toLowerCase().replace(/_/g, '-').split('-')[0]; q = MAP[q] || q; } catch (e) {}
    if (q && LANGS.indexOf(q) >= 0) return q;
    var saved = getSaved();
    if (saved && LANGS.indexOf(saved) >= 0) return saved;
    var bc = document.body && document.body.className || '';
    var mm = bc.match(/\blang-([a-z]{2})\b/);
    if (mm && LANGS.indexOf(mm[1]) >= 0) return mm[1];
    if (document.getElementById('lang-th') || document.querySelector('[data-hero="th"]')) return 'th';
    var prefs = [];
    try {
      if (navigator && navigator.languages && navigator.languages.length) prefs = navigator.languages;
      else if (navigator && navigator.language) prefs = [navigator.language];
    } catch (e) {}
    for (var i = 0; i < prefs.length; i++) {
      var c = String(prefs[i] || '').toLowerCase().split('-')[0];
      if (MAP[c]) return MAP[c];
    }
    return 'th';
  }
  function lab(key, lang) { var row = NAV[key]; return row ? (row[lang] || row.en || row.th || '') : ''; }

  function normPath(a) {
    var u;
    try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return ''; }
    return u.pathname.replace(/\/index\.html$/, '/').replace(/\/+$/, '/');
  }
  function keyFor(p) {
    if (/^\/life\/buy\.html$/.test(p)) return 'buy';
    if (/^\/life\/charge\.html$/.test(p)) return 'charge';
    if (/^\/life\/apply\.html$/.test(p)) return 'parcel';
    if (/^\/life\/visit\.html$/.test(p)) return 'visit';
    if (/^\/life\/transport\.html$/.test(p)) return 'transport';
    if (/^\/life(\/|$)/.test(p)) return 'lifeLink';
    if (/^\/store(\/|$)/.test(p)) return 'store';
    if (/^\/study(\/|$)/.test(p)) return 'study';
    if (/^\/products(\/|$)/.test(p)) return 'goods';
    if (/^\/photo-id(\/|$)/.test(p)) return 'photoId';
    if (/^\/showcase(\/|$)/.test(p)) return 'showcase';
    if (/^\/photo-book(\/|$)/.test(p)) return 'photoBook';
    if (/^\/multilingual-content(\/|$)/.test(p)) return 'multilingual';
    if (/^\/music(\/|$)/.test(p)) return 'youtube';
    if (/^\/guides(\/|$)/.test(p)) return 'guides';
    if (/^\/contact(\/|$)/.test(p)) return 'contact';
    if (/^\/worldpeople-myeongri(\/|$)/.test(p)) return 'saju';
    if (p === '/' || /^\/index\.html$/.test(p)) return 'home';
    return '';
  }

  function swapYouTube() {
    document.querySelectorAll('.site-nav a').forEach(function (a) {
      var p = normPath(a); if (!/^\/music(\/|$)/.test(p)) return;
      a.setAttribute('href', YT_URL);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
      a.removeAttribute('aria-current');
      a.setAttribute('data-nav-key', 'youtube');
      a.textContent = 'YouTube';
    });
  }

  function ensureMartLink() {
    var links = document.querySelectorAll('.site-nav a');
    var hasStore = false;
    links.forEach(function (a) { if (/^\/store(\/|$)/.test(normPath(a))) hasStore = true; });
    if (hasStore) return;
    links.forEach(function (a) {
      if (/^\/products(\/|$)/.test(normPath(a))) {
        a.setAttribute('href', '/store/');
        a.setAttribute('data-nav-key', 'store');
      }
    });
  }

  function applyNav(lang) {
    if (LANGS.indexOf(lang) < 0) lang = detectLang();
    swapYouTube();
    ensureMartLink();
    document.querySelectorAll('.site-nav a').forEach(function (a) {
      var k = a.getAttribute('data-nav-key');
      if (!k) { k = keyFor(normPath(a)); if (k) a.setAttribute('data-nav-key', k); }
      if (!k) return;
      var t = lab(k, lang);
      if (t) a.textContent = t;
    });
    /* 2026-12-20: top menu — drop the duplicated "🛒 쇼핑 · 📦 택배" hub link
       (lifeLink) whenever the individual 🛒 쇼핑 / 택배 links are already there */
    (function () {
      var list = [].slice.call(document.querySelectorAll('.site-nav a'));
      var hasDedicated = list.some(function (a) {
        return /^\/life\/(buy|apply|charge)\.html$/.test(normPath(a));
      });
      if (!hasDedicated) return;
      list.forEach(function (a) {
        var p = normPath(a);
        if (p === '/life/' || p === '/life') {
          if (a.parentNode) a.parentNode.removeChild(a);
        }
      });
    })();
    var btn = document.querySelector('.site-header .nav-toggle');
    if (btn) {
      var hdr = btn.closest('.site-header');
      var open = hdr && hdr.classList.contains('nav-open');
      var tt = btn.querySelector('.nav-toggle-t');
      if (tt) tt.textContent = open ? lab('close', lang) : lab('menu', lang);
    }
    var bk = document.querySelector('.site-header .wp-back');
    if (bk) {
      var lbl = bk.querySelector('[data-wp-back-label]');
      if (lbl) lbl.textContent = lab('back', lang);
    }
    document.documentElement.setAttribute('data-wp-nav-lang', lang);
  }

  function injectBack() {
    var hdr = document.querySelector('.site-header');
    if (!hdr) return;
    var p = location.pathname.replace(/\/index\.html$/, '/');
    if (p === '/' || p === '' || p === '/index.html') return;
    if (hdr.querySelector('.wp-back')) return;
    var wrap = hdr.querySelector('.wrap');
    if (!wrap) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'wp-back'; b.setAttribute('aria-label', 'Back');
    b.innerHTML = '<span aria-hidden="true">←</span> <span data-wp-back-label></span>';
    b.addEventListener('click', function () {
      if (history.length > 1) { history.back(); } else { location.href = '/'; }
    });
    wrap.insertBefore(b, wrap.firstChild);
  }

  var currentLang = detectLang();
  function refresh() { applyNav(currentLang); }

  window.WPNav = {
    apply: function (lang) { currentLang = lang || detectLang(); refresh(); },
    refresh: refresh
  };

  /* ---------- highlight the Mart · Store link so the mart stands out in the top menu ---------- */
  (function () {
    try {
      if (document.getElementById('wp-mart-nav-style')) return;
      var st = document.createElement('style');
      st.id = 'wp-mart-nav-style';
      st.textContent = '.site-nav a[data-nav-key="store"]{font-weight:800!important;background:#C9F24D!important;color:#121615!important;border-radius:999px!important;padding-left:14px!important;padding-right:14px!important;box-shadow:0 6px 14px -10px rgba(12,18,16,.6)}'
        + '.site-nav a[data-nav-key="store"]:hover{background:#B7E53A!important;color:#121615!important}';
      document.head.appendChild(st);
    } catch (e) {}
  })();

  /* ---------- 1) mobile menu toggle ---------- */
  function setupNav() {
    var hdr = document.querySelector('.site-header');
    var btn = hdr ? hdr.querySelector('.nav-toggle') : null;
    if (!hdr || !btn) return;
    if (!btn.dataset.wpNavBound) {
      btn.dataset.wpNavBound = '1';
      var setOpen = function (open) {
        hdr.classList.toggle('nav-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        refresh();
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
    } else {
      /* another inline script already bound the toggle (study page): keep the label in sync */
      btn.addEventListener('click', function () { setTimeout(refresh, 0); });
      try {
        new MutationObserver(function () { refresh(); }).observe(hdr, { attributes: true, attributeFilter: ['class'] });
      } catch (e) {}
    }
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

  function run() {
    injectBack();
    setupNav();
    refresh();
    markTables();
    document.querySelectorAll('.hx-lang-btn').forEach(function (b) {
      b.addEventListener('click', function () { currentLang = b.getAttribute('data-hx-lang'); setTimeout(refresh, 0); });
    });
    document.querySelectorAll('#langSelect, .lang-pick select').forEach(function (sel) {
      sel.addEventListener('change', function () { if (sel.value) { currentLang = sel.value; refresh(); } });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  window.addEventListener('load', function () { refresh(); });
})();

/* ── 월드피플 주문 현황 알림 (2026-12-22) — 어느 페이지에 있든 주문 상태가 바뀌면 팝업·소리 ── */
(function () {
  try {
    if (window.WPOrderStatus) return;
    if (document.querySelector('script[src*="order-status.js"]')) return;
    var sc = document.createElement('script');
    sc.src = '/assets/order-status.js';
    sc.async = true;
    (document.head || document.documentElement).appendChild(sc);
  } catch (e) {}
})();
