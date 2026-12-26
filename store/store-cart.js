/* ============================================================
   WorldPeople Store — 장바구니 + 주문 신청 (static, no backend)
   ------------------------------------------------------------
   - 상품 카드의 «장바구니 담기»([data-cart-add]) / «주문하기»([data-cart-buy])
     버튼을 누르면 localStorage(wpq-cart-v1)에 담기고, 왼쪽 아래 플로팅 버튼과
     상단 «장바구니» 버튼 배지에 담긴 개수가 표시됩니다.
   - 드로어에서 수량 ±, 삭제, 비우기, 예상 합계를 보여 주고
     «주문 신청하기» → 주문 신청 모달 → window.WPInquiry.submit() (assets/inquiry.js)
     → FormSubmit 자동 발송 (pash1111111111@gmail.com).
   - inquiry.js가 없거나 자동 전송이 실패하면 같은 내용이 채워진
     mailto: 링크(«이메일 앱으로 보내기»)를 보여 줍니다.
   - 사진 첨부 주문: 받는 분 이름·전화번호·주소가 적힌 사진/화면 캡처를
     올리면 텍스트 입력(이름·전화번호/이메일·주소) 없이도 주문됩니다.
     FormSubmit 의 AJAX 엔드포인트는 파일 첨부를 받지 않으므로(문서상 파일
     업로드는 multipart/form-data HTML form POST 만 지원), 사진이 있을 때는
     숨은 iframe 으로 multipart form 을 전송하고 _next 로 돌아온 것을 확인해
     성공을 판정합니다. 확인되지 않으면 mailto 대체 안내를 보여 줍니다.
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'wpq-cart-v1';
  var MAIL = 'pash1111111111@gmail.com';
  var MAX_QTY = 99;
  var PHOTO_ENDPOINT = 'https://formsubmit.co/' + MAIL;   // multipart/form-data 전용(파일 첨부)
  var MAX_PHOTOS = 5;
  var MAX_PHOTO_BYTES = 10 * 1024 * 1024;               // FormSubmit 첨부 합계 한도 10MB
  var PHOTO_COMPRESS_OVER = 1.5 * 1024 * 1024;          // 이보다 큰 사진은 올릴 때 줄여서 전송

  var cart = [];
  var photos = [];               // [{ file: File, url: objectURL }] — 주문 신청 모달의 첨부 사진
  var openLayer = null;          // 'drawer' | 'modal' | null
  var lastDrawerFocus = null;
  var lastModalFocus = null;
  var toastTimer = null;

  var ui = {};                   // filled by buildUI()

  /* ---------- floating cart bar — 12-language labels (2026-12-21) ---------- */
  var FAB_TEXT = {
    ko: { cart: '장바구니', order: '주문하기', arrow: '→', empty: '담긴 상품 없음', unit: '개', unpriced: '가격 확인 후 안내', open: '장바구니 열기', openN: '장바구니 열기, 담긴 상품 ' },
    en: { cart: 'Cart', order: 'Order now', arrow: '→', empty: 'No items yet', unit: 'items', unpriced: 'price confirmed later', open: 'Open cart', openN: 'Open cart, ' },
    th: { cart: 'ตะกร้า', order: 'สั่งซื้อ', arrow: '→', empty: 'ยังไม่มีสินค้า', unit: 'ชิ้น', unpriced: 'ยืนยันราคาภายหลัง', open: 'เปิดตะกร้า', openN: 'เปิดตะกร้า, สินค้า ' },
    vi: { cart: 'Giỏ hàng', order: 'Đặt hàng', arrow: '→', empty: 'Chưa có sản phẩm', unit: 'món', unpriced: 'giá báo sau', open: 'Mở giỏ hàng', openN: 'Mở giỏ hàng, ' },
    id: { cart: 'Keranjang', order: 'Pesan', arrow: '→', empty: 'Belum ada produk', unit: 'barang', unpriced: 'harga dikonfirmasi nanti', open: 'Buka keranjang', openN: 'Buka keranjang, ' },
    km: { cart: 'កន្ត្រក', order: 'កម្មង់ឥឡូវនេះ', arrow: '→', empty: 'មិនទាន់មានទំនិញ', unit: 'មុខ', unpriced: 'តម្លៃបញ្ជាក់ក្រោយ', open: 'បើកកន្ត្រក', openN: 'បើកកន្ត្រក, ' },
    my: { cart: 'ခြင်းတောင်း', order: 'မှာယူရန်', arrow: '→', empty: 'ပစ္စည်းမရှိသေးပါ', unit: 'ခု', unpriced: 'စျေးနှုန်း နောက်မှအတည်ပြုမည်', open: 'ခြင်းတောင်းဖွင့်ရန်', openN: 'ခြင်းတောင်းဖွင့်ရန်, ' },
    lo: { cart: 'ກະຕ່າ', order: 'ສັ່ງຊື້', arrow: '→', empty: 'ຍັງບໍ່ມີສິນຄ້າ', unit: 'ລາຍການ', unpriced: 'ຢືນຢັນລາຄາພາຍຫຼັງ', open: 'ເປີດກະຕ່າ', openN: 'ເປີດກະຕ່າ, ' },
    si: { cart: 'කරත්ත', order: 'ඇණවුම් කරන්න', arrow: '→', empty: 'භාණ්ඩ නැත', unit: 'භාණ්ඩ', unpriced: 'මිල පසුව තහවුරු කරයි', open: 'කරත්ත විවෘත කරන්න', openN: 'කරත්ත විවෘත කරන්න, ' },
    hi: { cart: 'कार्ट', order: 'ऑर्डर करें', arrow: '→', empty: 'कोई सामान नहीं', unit: 'वस्तु', unpriced: 'कीमत बाद में बताई जाएगी', open: 'कार्ट खोलें', openN: 'कार्ट खोलें, ' },
    uz: { cart: 'Savat', order: 'Buyurtma berish', arrow: '→', empty: 'Hozircha mahsulot yo\'q', unit: 'ta', unpriced: 'narx keyin tasdiqlanadi', open: 'Savatni ochish', openN: 'Savatni ochish, ' },
    ru: { cart: 'Корзина', order: 'Заказать', arrow: '→', empty: 'Пока нет товаров', unit: 'шт.', unpriced: 'цена уточняется', open: 'Открыть корзину', openN: 'Открыть корзину, ' }
  };
  function curLang() {
    var l = null;
    try { l = document.body && document.body.getAttribute('data-store-lang'); } catch (e) {}
    if (!l) { try { l = document.documentElement.getAttribute('lang'); } catch (e) {} }
    if (!l) { try { l = localStorage.getItem('wp-lang'); } catch (e) {} }
    l = String(l || 'ko').toLowerCase().split('-')[0];
    if (l === 'in') l = 'id';
    return FAB_TEXT[l] ? l : 'ko';
  }
  function fabT() { return FAB_TEXT[curLang()]; }

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function fmt(n) { return Number(n).toLocaleString('ko-KR') + '원'; }
  function $(sel, root) { return (root || document).querySelector(sel); }

  /* ---------- storage ---------- */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (it) {
        return it && typeof it.id === 'string' && typeof it.name === 'string';
      }).map(function (it) {
        var price = (typeof it.price === 'number' && isFinite(it.price) && it.price >= 0) ? it.price : null;
        return {
          id: it.id,
          name: String(it.name),
          spec: String(it.spec || ''),
          price: price,
          image: String(it.image || ''),
          qty: Math.min(MAX_QTY, Math.max(1, parseInt(it.qty, 10) || 1))
        };
      });
    } catch (e) { return []; }
  }
  function save() {
    try {
      if (cart.length) localStorage.setItem(KEY, JSON.stringify(cart));
      else localStorage.removeItem(KEY);
    } catch (e) {}
  }

  function find(id) {
    for (var i = 0; i < cart.length; i++) if (cart[i].id === id) return cart[i];
    return null;
  }
  function totalQty() {
    var n = 0;
    cart.forEach(function (it) { n += it.qty; });
    return n;
  }
  function pricedTotal() {
    var s = 0;
    cart.forEach(function (it) { if (it.price != null) s += it.price * it.qty; });
    return s;
  }
  function pricedCount() {
    var n = 0;
    cart.forEach(function (it) { if (it.price != null) n++; });
    return n;
  }
  function countUnpriced() {
    var n = 0;
    cart.forEach(function (it) { if (it.price == null) n++; });
    return n;
  }

  /* ---------- cart operations ---------- */
  function addToCart(d) {
    if (!d || !d.id) return;
    var price = (d.price === '' || d.price == null) ? null : Number(d.price);
    if (price != null && (!isFinite(price) || price < 0)) price = null;
    var it = find(d.id);
    if (it) {
      it.qty = Math.min(MAX_QTY, it.qty + 1);
    } else {
      cart.push({
        id: d.id, name: d.name || d.id, spec: d.spec || '',
        price: price, image: d.image || '', qty: 1
      });
      it = find(d.id);
    }
    save();
    renderAll();
    toast('장바구니에 담았어요 — ' + it.name + (it.qty > 1 ? ' (×' + it.qty + ')' : ''));
  }
  function setQty(id, q, refocus) {
    var it = find(id);
    if (!it) return;
    it.qty = Math.min(MAX_QTY, Math.max(1, q));
    save();
    renderAll();
    if (refocus) {
      var b = $( '[data-act="' + refocus + '"][data-qid="' + id + '"]', ui.drawer);
      if (!b || b.disabled) b = $('[data-act="plus"][data-qid="' + id + '"]', ui.drawer);
      if (b) b.focus();
    }
  }
  function removeItem(id) {
    var it = find(id);
    if (!it) return;
    cart = cart.filter(function (x) { return x.id !== id; });
    save();
    renderAll();
    toast('장바구니에서 뺐어요 — ' + it.name);
  }
  function clearCart() {
    if (!cart.length) return;
    cart = [];
    save();
    renderAll();
    toast('장바구니를 비웠어요');
  }

  /* ---------- toast ---------- */
  function toast(text) {
    if (!ui.toast) return;
    ui.toast.textContent = text;
    ui.toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { ui.toast.classList.remove('on'); }, 2400);
  }

  /* ---------- badges / card buttons ---------- */
  function updateBadges() {
    var n = totalQty();
    document.querySelectorAll('[data-cart-badge]').forEach(function (b) {
      b.textContent = String(n);
      b.hidden = n === 0;
    });
    if (ui.fab) {
      var T = fabT();
      ui.fab.classList.toggle('has', n > 0);
      ui.fab.setAttribute('aria-label', n > 0 ? (T.openN + n + ' ' + T.unit) : (T.open + ' — ' + T.empty));
      if (ui.fabSub) {
        if (!n) ui.fabSub.textContent = T.empty;
        else if (pricedCount()) ui.fabSub.textContent = n + ' ' + T.unit + ' · ' + fmt(pricedTotal());
        else ui.fabSub.textContent = n + ' ' + T.unit + ' · ' + T.unpriced;
      }
    }
  }
  function syncCardButtons() {
    document.querySelectorAll('[data-cart-add]').forEach(function (b) {
      var it = find(b.getAttribute('data-id'));
      var q = b.querySelector('.cq');
      if (it) {
        b.classList.add('in');
        if (q) q.textContent = '×' + it.qty;
        b.setAttribute('aria-label', '장바구니에 담김 — ' + (b.getAttribute('data-name') || '') + ' (다시 누르면 한 개 더)');
      } else {
        b.classList.remove('in');
        if (q) q.textContent = '';
        b.setAttribute('aria-label', '장바구니에 담기 — ' + (b.getAttribute('data-name') || ''));
      }
    });
  }

  /* ---------- drawer render ---------- */
  function renderDrawer() {
    var body = ui.drawerBody, foot = ui.drawerFoot, cnt = ui.drawerCount;
    if (!body || !foot) return;
    body.textContent = '';
    foot.textContent = '';
    var n = totalQty();
    cnt.textContent = n ? ('담긴 상품 ' + cart.length + '종 · 모두 ' + n + '개') : '담긴 상품이 없어요';

    if (!cart.length) {
      foot.hidden = true;
      var emp = el('div', 'wpc-empty');
      var ic = el('span', 'eic', '🛒'); ic.setAttribute('aria-hidden', 'true');
      emp.appendChild(ic);
      emp.appendChild(el('strong', null, '장바구니가 비어 있어요'));
      emp.appendChild(document.createTextNode('상품 카드의 «장바구니 담기»를 눌러 보세요.'));
      body.appendChild(emp);
      return;
    }
    foot.hidden = false;

    var ul = el('ul', 'wpc-list');
    cart.forEach(function (it) {
      var li = el('li', 'wpc-item');
      var im = document.createElement('img');
      im.src = it.image || '';
      im.alt = '';
      im.width = 64; im.height = 64;
      li.appendChild(im);
      var info = el('div', 'wpc-info');
      info.appendChild(el('p', 'wpc-name', it.name));
      if (it.spec) info.appendChild(el('p', 'wpc-spec', '규격 · ' + it.spec));
      info.appendChild(el('p', 'wpc-unit',
        it.price != null ? (fmt(it.price) + ' × ' + it.qty) : ('가격 확인 후 안내 × ' + it.qty)));

      var ctrl = el('div', 'wpc-ctrl');
      var qty = el('div', 'wpc-qty');
      var minus = el('button', null, '−');
      minus.type = 'button';
      minus.setAttribute('data-act', 'minus');
      minus.setAttribute('data-qid', it.id);
      minus.setAttribute('aria-label', it.name + ' 수량 줄이기');
      minus.disabled = it.qty <= 1;
      minus.addEventListener('click', function () { setQty(it.id, it.qty - 1, 'minus'); });
      var num = el('span', null, String(it.qty));
      num.setAttribute('aria-label', '수량 ' + it.qty + '개');
      var plus = el('button', null, '+');
      plus.type = 'button';
      plus.setAttribute('data-act', 'plus');
      plus.setAttribute('data-qid', it.id);
      plus.setAttribute('aria-label', it.name + ' 수량 늘리기');
      plus.disabled = it.qty >= MAX_QTY;
      plus.addEventListener('click', function () { setQty(it.id, it.qty + 1, 'plus'); });
      qty.appendChild(minus); qty.appendChild(num); qty.appendChild(plus);
      ctrl.appendChild(qty);

      ctrl.appendChild(el('span', 'wpc-sub',
        it.price != null ? fmt(it.price * it.qty) : '가격 확인 후 안내'));

      var del = el('button', 'wpc-del', '삭제');
      del.type = 'button';
      del.setAttribute('aria-label', it.name + ' 장바구니에서 삭제');
      del.addEventListener('click', function () { removeItem(it.id); });
      ctrl.appendChild(del);

      info.appendChild(ctrl);
      li.appendChild(info);
      ul.appendChild(li);
    });
    body.appendChild(ul);
    body.appendChild(el('p', 'wpc-note',
      '표시된 가격은 기준일 참고값이에요. 실제 가격·재고·배송비는 확인 후 안내드려요.'));

    var fee = el('p', 'wpc-fee');
    fee.appendChild(el('strong', null, '주문 수수료 '));
    fee.appendChild(document.createTextNode(
      '건당 2,000원 · 배송비 실비 · 결제는 계좌이체'));
    foot.appendChild(fee);

    var total = el('div', 'wpc-total');
    total.appendChild(el('span', null, '예상 합계'));
    var strong = el('strong', null, pricedCount() ? fmt(pricedTotal()) : '가격 확인 후 안내');
    strong.setAttribute('data-wpc-total', '');
    total.appendChild(strong);
    foot.appendChild(total);

    var unpriced = countUnpriced();
    foot.appendChild(el('p', 'wpc-total-note', unpriced
      ? '가격 확인 후 안내 상품 ' + unpriced + '종은 합계에서 빠져 있어요. 수수료·배송비는 별도예요.'
      : '수수료·배송비는 별도예요.'));
    foot.appendChild(el('p', 'wpc-refund', '🛡️ 품절·취소·반품 시 100% 충전 머니(지갑)로 즉시 복구 — 원하시면 계좌로 환불해 드립니다.'));
    foot.appendChild(el('p', 'wpc-unit', '💵 충전 머니는 1,000원 ~ 300,000원 · 10원 단위로 충전할 수 있어요.'));

    var order = el('button', 'wpc-primary', '주문 신청하기');
    order.type = 'button';
    order.setAttribute('data-wpc-order', '');
    order.addEventListener('click', function () { openModal(order); });
    foot.appendChild(order);

    var row = el('div', 'wpc-footrow');
    var clear = el('button', 'wpc-ghost', '장바구니 비우기');
    clear.type = 'button';
    clear.addEventListener('click', function () { clearCart(); });
    row.appendChild(clear);
    foot.appendChild(row);
  }

  function renderAll() {
    updateBadges();
    syncCardButtons();
    if (ui.drawer && ui.drawer.getAttribute('data-open') === '1') renderDrawer();
  }

  /* ---------- drawer open / close ---------- */
  function openDrawer(invoker) {
    if (openLayer === 'modal') return;
    lastDrawerFocus = invoker || document.activeElement;
    renderDrawer();
    ui.veil.setAttribute('data-open', '1');
    ui.drawer.setAttribute('data-open', '1');
    ui.drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('wpc-lock');
    openLayer = 'drawer';
    setTimeout(function () {
      var x = $('[data-wpc-close]', ui.drawer);
      if (x && openLayer === 'drawer') x.focus();
    }, 90);
  }
  function closeDrawer() {
    if (openLayer !== 'drawer') return;
    ui.drawer.setAttribute('data-open', '0');
    ui.drawer.setAttribute('aria-hidden', 'true');
    ui.veil.setAttribute('data-open', '0');
    document.body.classList.remove('wpc-lock');
    openLayer = null;
    if (lastDrawerFocus && document.contains(lastDrawerFocus) && lastDrawerFocus.focus) lastDrawerFocus.focus();
    else if (ui.fab) ui.fab.focus();
  }

  /* ---------- order photos (이름·전화번호·주소 사진 첨부) ---------- */
  function fmtBytes(n) {
    if (n >= 1024 * 1024) return (Math.round(n / 1024 / 1024 * 10) / 10) + 'MB';
    if (n >= 1024) return Math.round(n / 1024) + 'KB';
    return Math.max(1, Math.round(n)) + 'B';
  }
  function photoTotalBytes() {
    var s = 0;
    photos.forEach(function (p) { s += (p.file && p.file.size) || 0; });
    return s;
  }

  // 큰 휴대폰 사진은 가로세로 1600px 이내 JPEG(품질 0.85)로 줄여 10MB 합계 한도 안에 들게 합니다.
  // (줄이지 못하거나 더 커지면 원본 그대로 둡니다.)
  function compressPhoto(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file);
      var settled = false;
      function done(out) {
        if (settled) return;
        settled = true;
        try { URL.revokeObjectURL(url); } catch (e) {}
        resolve(out || null);
      }
      var img = new Image();
      img.onload = function () {
        try {
          var MAX = 1600;
          var w = img.naturalWidth, h = img.naturalHeight;
          if (!w || !h) return done(null);
          var scale = Math.min(1, MAX / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
          var cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          var cx = cv.getContext('2d');
          if (!cx) return done(null);
          cx.fillStyle = '#fff';
          cx.fillRect(0, 0, cw, ch);
          cx.drawImage(img, 0, 0, cw, ch);
          cv.toBlob(function (blob) {
            if (!blob) return done(null);
            var name = (file.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg';
            var out = null;
            try { out = new File([blob], name, { type: 'image/jpeg', lastModified: file.lastModified || Date.now() }); }
            catch (e) { out = blob; try { out.name = name; } catch (e2) {} }
            done(out && out.size < file.size ? out : null);
          }, 'image/jpeg', 0.85);
        } catch (e) { done(null); }
      };
      img.onerror = function () { done(null); };
      img.src = url;
    });
  }

  function preparePhoto(file) {
    if (!file) return Promise.resolve(null);
    var type = (file.type || '').toLowerCase();
    var byName = /\.(jpe?g|png|gif|webp|bmp|heic|heif|avif)$/i.test(file.name || '');
    if (type.indexOf('image/') !== 0 && !byName) return Promise.resolve(null);
    if (file.size <= PHOTO_COMPRESS_OVER) return Promise.resolve(file);
    return compressPhoto(file).then(function (out) { return out || file; }, function () { return file; });
  }

  function addPhotoFiles(list) {
    var files = Array.prototype.slice.call(list || []);
    if (!files.length) return Promise.resolve();
    return Promise.all(files.map(function (file) {
      return preparePhoto(file).then(function (f) { return f; }, function () { return null; });
    })).then(function (prepared) {
      var msgs = [];
      var added = 0;
      prepared.forEach(function (file) {
        if (!file) { msgs.push('이미지(사진·화면 캡처) 파일만 올릴 수 있어요.'); return; }
        var dup = photos.some(function (p) {
          return p.file.name === file.name && p.file.size === file.size && p.file.lastModified === file.lastModified;
        });
        if (dup) return;
        if (photos.length >= MAX_PHOTOS) { msgs.push('사진은 최대 ' + MAX_PHOTOS + '장까지 올릴 수 있어요.'); return; }
        if (photoTotalBytes() + file.size > MAX_PHOTO_BYTES) {
          msgs.push('사진 전체 용량이 10MB를 넘어요. 장수를 줄이거나 화면 캡처로 올려 주세요.');
          return;
        }
        photos.push({ file: file, url: URL.createObjectURL(file) });
        added++;
      });
      var first = msgs.filter(function (m, i) { return msgs.indexOf(m) === i; })[0] || '';
      syncPhotoUI(first);
      if (added && ui.msg.getAttribute('data-kind') === 'err') setMsg(null, '');
    });
  }

  function removePhoto(i) {
    var p = photos[i];
    if (!p) return;
    try { URL.revokeObjectURL(p.url); } catch (e) {}
    photos.splice(i, 1);
    syncPhotoUI('');
  }

  function clearPhotos() {
    photos.forEach(function (p) { try { URL.revokeObjectURL(p.url); } catch (e) {} });
    photos = [];
    syncPhotoUI('');
  }

  function syncPhotoUI(errText) {
    if (!ui.modal) return;
    var n = photos.length;
    if (ui.photoBox) ui.photoBox.classList.toggle('has', n > 0);
    if (ui.photoErr) ui.photoErr.textContent = errText || '';
    if (ui.photoList) {
      ui.photoList.textContent = '';
      ui.photoList.hidden = n === 0;
      photos.forEach(function (p, i) {
        var li = el('li', 'wpc-photo-item');
        var im = document.createElement('img');
        im.src = p.url;
        im.alt = '';
        im.width = 46; im.height = 46;
        li.appendChild(im);
        var meta = el('span', 'wpc-photo-meta');
        meta.appendChild(el('b', null, p.file.name || ('사진 ' + (i + 1))));
        meta.appendChild(document.createTextNode(fmtBytes(p.file.size)));
        li.appendChild(meta);
        var rm = el('button', 'wpc-photo-rm', '✕');
        rm.type = 'button';
        rm.setAttribute('aria-label', (p.file.name || ('사진 ' + (i + 1))) + ' 사진 빼기');
        rm.addEventListener('click', function () { removePhoto(i); });
        li.appendChild(rm);
        ui.photoList.appendChild(li);
      });
    }
    if (ui.photoCount) {
      ui.photoCount.textContent = n
        ? ('· ' + n + '장 첨부됨 (이름·전화번호·주소는 사진으로 확인)')
        : '';
    }
    ui.modal.querySelectorAll('[data-wpc-req]').forEach(function (m) { m.hidden = n > 0; });
    ui.modal.querySelectorAll('[data-wpc-alt]').forEach(function (m) { m.hidden = n === 0; });
  }

  // 사진이 있는 주문: FormSubmit 파일 첨부가 가능한 multipart/form-data HTML form POST.
  // 숨은 iframe 으로 보내고, FormSubmit 이 _next(같은 사이트의 작은 파일) 로 돌려보내면
  // iframe 이 같은 출처가 되어 성공을 확인할 수 있습니다. 확인되지 않으면 ok:false.
  function submitPhotoForm(fields, files) {
    return new Promise(function (resolve) {
      var frameName = 'wpc-photo-frame-' + Date.now();
      var frame = document.createElement('iframe');
      frame.name = frameName;
      frame.id = frameName;
      frame.title = '주문 전송';
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden', 'true');
      frame.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
      document.body.appendChild(frame);

      var form = document.createElement('form');
      form.method = 'POST';
      form.action = PHOTO_ENDPOINT;
      form.enctype = 'multipart/form-data';
      form.target = frameName;
      form.acceptCharset = 'UTF-8';
      form.style.display = 'none';
      Object.keys(fields).forEach(function (k) {
        var inp = document.createElement('input');
        inp.type = 'hidden';
        inp.name = k;
        inp.value = fields[k] == null ? '' : String(fields[k]);
        form.appendChild(inp);
      });
      var attachOk = true;
      files.forEach(function (file) {
        var inp = document.createElement('input');
        inp.type = 'file';
        inp.name = 'attachment';
        try {
          var dt = new DataTransfer();
          dt.items.add(file);
          inp.files = dt.files;
          if (!inp.files || !inp.files.length) attachOk = false;
        } catch (e) { attachOk = false; }
        form.appendChild(inp);
      });
      if (!attachOk) {
        try { frame.parentNode.removeChild(frame); } catch (e) {}
        resolve({ ok: false, error: 'attach-unsupported' });
        return;
      }
      document.body.appendChild(form);

      var settled = false;
      var timer = null;
      function finish(res) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { form.parentNode && form.parentNode.removeChild(form); } catch (e) {}
        setTimeout(function () {
          try { frame.parentNode && frame.parentNode.removeChild(frame); } catch (e) {}
        }, 0);
        resolve(res);
      }

      // let the initial about:blank load settle before listening for the form response
      setTimeout(function () {
        if (settled) return;
        frame.onload = function () {
          var href = '';
          try { href = frame.contentWindow.location.href; } catch (e) { href = ''; }
          var next = fields._next || '';
          finish({ ok: !!next && href.indexOf(next) === 0 });
        };
        timer = setTimeout(function () { finish({ ok: false, error: 'timeout' }); }, 20000);
        try { form.submit(); }
        catch (e) { finish({ ok: false, error: 'submit-failed' }); }
      }, 60);
    });
  }

  function sendPhotoOrder(f, msg) {
    var label = ui.send.textContent;
    setMsg(null, '');
    ui.mailto.classList.remove('on');
    ui.mailto.setAttribute('href', '#');
    ui.send.disabled = true;
    ui.send.textContent = '사진과 함께 보내는 중…';

    var nextUrl = location.origin + '/robots.txt';
    var fields = {
      name: f.name || '(사진 참고 — 이름은 첨부 사진 확인)',
      email: f.email || '',
      phone: f.phone || '',
      inquiry_type: '구매대행',
      message: msg,
      page: location.href,
      language: 'ko',
      _subject: '[WorldPeople] 구매대행 — ' + (f.name || '사진 주문'),
      _replyto: f.email || '',
      _template: 'table',
      _captcha: 'false',
      _honey: '',
      _next: nextUrl
    };
    var files = photos.map(function (p) { return p.file; });

    submitPhotoForm(fields, files).then(function (res) {
      ui.send.disabled = false;
      ui.send.textContent = label;
      if (res && res.ok) onSuccess();
      else showMailto(f, msg, false);
    }).catch(function () {
      ui.send.disabled = false;
      ui.send.textContent = label;
      showMailto(f, msg, false);
    });
  }

  /* ---------- order modal ---------- */
  function renderSummary() {
    var box = $('[data-wpc-sum]', ui.modal);
    box.textContent = '';
    var h3 = el('h3');
    h3.appendChild(document.createTextNode('주문 상품 ' + cart.length + '종'));
    h3.appendChild(el('b', null, '예상 합계 ' +
      (pricedCount() ? fmt(pricedTotal()) : '가격 확인 후 안내')));
    box.appendChild(h3);
    var ul = el('ul');
    cart.forEach(function (it) {
      var li = el('li');
      li.appendChild(el('span', null, it.name + ' × ' + it.qty));
      li.appendChild(el('span', null,
        it.price != null ? fmt(it.price * it.qty) : '가격 확인 후 안내'));
      ul.appendChild(li);
    });
    box.appendChild(ul);
    var u = countUnpriced();
    box.appendChild(el('p', 'wpc-note',
      (u ? '가격 확인 후 안내 ' + u + '종은 합계에서 빠져 있어요. ' : '') +
      '주문 수수료 건당 2,000원 · 배송비 실비 · 계좌이체'));
    box.appendChild(el('p', 'wpc-refund', '🛡️ 품절·취소·반품 시 100% 충전 머니(지갑)로 즉시 복구 — 원하시면 계좌로 환불해 드립니다.'));
    box.appendChild(el('p', 'wpc-unit', '💵 충전 머니는 1,000원 ~ 300,000원 · 10원 단위로 충전할 수 있어요.'));
  }

  function setMsg(kind, text) {
    var m = ui.msg;
    if (!kind) { m.removeAttribute('data-kind'); m.textContent = ''; return; }
    m.setAttribute('data-kind', kind);
    m.textContent = text;
  }

  function resetModal() {
    ui.formWrap.hidden = false;
    ui.done.hidden = true;
    setMsg(null, '');
    ui.mailto.classList.remove('on');
    ui.mailto.setAttribute('href', '#');
    ui.send.disabled = false;
    ui.send.textContent = '주문 신청 보내기';
    clearPhotos();
  }

  function openModal(invoker) {
    if (!cart.length) { toast('장바구니가 비어 있어요'); return; }
    lastModalFocus = invoker || document.activeElement;
    renderSummary();
    resetModal();
    ui.mveil.setAttribute('data-open', '1');
    if (ui.drawer.getAttribute('data-open') === '1') {
      ui.drawer.setAttribute('inert', '');
      ui.drawer.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.add('wpc-lock');
    openLayer = 'modal';
    setTimeout(function () {
      var n = document.getElementById('wpc-f-name');
      if (n && openLayer === 'modal') n.focus();
    }, 90);
  }
  function closeModal() {
    if (openLayer !== 'modal') return;
    ui.mveil.setAttribute('data-open', '0');
    var drawerOpen = ui.drawer.getAttribute('data-open') === '1';
    if (drawerOpen) {
      ui.drawer.removeAttribute('inert');
      ui.drawer.setAttribute('aria-hidden', 'false');
      openLayer = 'drawer';
    } else {
      document.body.classList.remove('wpc-lock');
      openLayer = null;
    }
    if (lastModalFocus && document.contains(lastModalFocus) && lastModalFocus.focus) {
      lastModalFocus.focus();
    } else if (drawerOpen) {
      var x = $('[data-wpc-close]', ui.drawer);
      if (x) x.focus();
    } else if (ui.fab) {
      ui.fab.focus();
    }
  }

  function readForm() {
    return {
      name: document.getElementById('wpc-f-name').value.trim(),
      phone: document.getElementById('wpc-f-phone').value.trim(),
      email: document.getElementById('wpc-f-email').value.trim(),
      address: document.getElementById('wpc-f-addr').value.trim(),
      request: document.getElementById('wpc-f-req').value.trim(),
      consent: document.getElementById('wpc-f-consent').checked
    };
  }

  function composeMessage(f) {
    var hasPhotos = photos.length > 0;
    var L = [];
    L.push('[월드피플 스토어 주문 신청]');
    L.push('');
    L.push('■ 주문 상품 (' + cart.length + '종' + (totalQty() !== cart.length ? ' · 총 ' + totalQty() + '개' : '') + ')');
    cart.forEach(function (it, i) {
      L.push((i + 1) + '. ' + it.name);
      if (it.spec) L.push('   규격: ' + it.spec);
      if (it.price != null) L.push('   단가 ' + fmt(it.price) + ' × ' + it.qty + ' = ' + fmt(it.price * it.qty));
      else L.push('   단가: 가격 확인 후 안내 × ' + it.qty);
    });
    L.push('');
    L.push('■ 예상 합계: ' + (pricedCount() ? fmt(pricedTotal()) : '가격 확인 후 안내') +
      (countUnpriced() ? ' (가격 확인 후 안내 ' + countUnpriced() + '종 제외)' : ''));
    L.push('■ 주문 수수료: 건당 2,000원 · 배송비 실비 · 결제 계좌이체');
    L.push('');
    if (hasPhotos) {
      L.push('■ 받는 분 정보: 📷 첨부 사진 ' + photos.length + '장 참고 (이름·전화번호·주소는 사진 확인)');
      L.push('   사진 파일: ' + photos.map(function (p) { return p.file.name || '(이름 없음)'; }).join(', '));
    }
    L.push('■ 신청자(받는 분): ' + (f.name || (hasPhotos ? '(사진 참고 — 이름은 첨부 사진 확인)' : '')));
    var contact = [f.phone, f.email].filter(function (x) { return x; }).join(' / ');
    L.push('■ 연락처: ' + (contact || (hasPhotos ? '(사진 참고 — 전화번호는 첨부 사진 확인)' : '')));
    L.push('■ 배송지: ' + (f.address ? f.address.replace(/\s*\n\s*/g, ', ') : (hasPhotos ? '(사진 참고 — 주소는 첨부 사진 확인)' : '')));
    if (f.request) L.push('■ 요청사항: ' + f.request);
    L.push('');
    L.push('— 월드피플 스토어 장바구니 주문 · ' + location.href);
    return L.join('\n');
  }

  function mailtoFor(f, msg) {
    var W = window.WPInquiry;
    var displayName = f.name || (photos.length ? '사진 주문' : '');
    if (W && typeof W.mailto === 'function') {
      try {
        var href = W.mailto({ name: displayName, email: f.email, phone: f.phone, type: 'proxy', message: msg, lang: 'ko' });
        if (href && href.indexOf('mailto:') === 0) return href;
      } catch (e) {}
    }
    var subject = '[월드피플 스토어 주문 신청] ' + displayName;
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(msg);
  }

  function showMailto(f, msg, noScript) {
    ui.mailto.setAttribute('href', mailtoFor(f, msg));
    ui.mailto.classList.add('on');
    var text = noScript
      ? '지금은 자동 전송을 쓸 수 없어요. 아래 «이메일 앱으로 보내기»를 누르면 같은 내용이 채워진 메일을 보내실 수 있어요.'
      : '자동 전송이 되지 않았어요. 아래 «이메일 앱으로 보내기»를 누르면 같은 내용이 채워진 메일을 보내실 수 있어요.';
    if (photos.length) {
      text += '\n📷 사진 ' + photos.length + '장은 이메일 앱에서 직접 첨부해 주시거나, 보내신 메일에 답장으로 보내 주셔도 돼요.';
    }
    setMsg('err', text);
  }

  function onSuccess() {
    cart = [];
    save();
    renderAll();
    ui.formWrap.hidden = true;
    ui.done.hidden = false;
    try { ui.form.reset(); } catch (e) {}
    clearPhotos();
    var btn = $('button', ui.done);
    if (btn) btn.focus();
    else if (ui.fab) ui.fab.focus();
  }

  function submitOrder() {
    var f = readForm();
    var hasPhotos = photos.length > 0;
    if (!hasPhotos && !f.name) { setMsg('err', '이름(받는 분)을 적어 주세요. 이름·전화번호·주소가 적힌 사진을 올리면 직접 안 쓰셔도 돼요.'); document.getElementById('wpc-f-name').focus(); return; }
    if (!hasPhotos && !f.phone && !f.email) { setMsg('err', '전화번호나 이메일 중 하나는 꼭 적어 주세요. 사진에 적혀 있으면 사진만 올려 주셔도 돼요.'); document.getElementById('wpc-f-phone').focus(); return; }
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) { setMsg('err', '이메일 주소를 다시 확인해 주세요.'); document.getElementById('wpc-f-email').focus(); return; }
    if (!hasPhotos && !f.address) { setMsg('err', '배송지 주소를 적어 주세요. 주소가 적힌 사진을 올리면 직접 안 쓰셔도 돼요.'); document.getElementById('wpc-f-addr').focus(); return; }
    if (!f.consent) { setMsg('err', '개인정보 수집·이용 동의에 체크해 주세요.'); document.getElementById('wpc-f-consent').focus(); return; }
    if (hasPhotos && photoTotalBytes() > MAX_PHOTO_BYTES) { setMsg('err', '사진 전체 용량이 10MB를 넘어요. 사진 수를 줄여 주세요.'); return; }

    var msg = composeMessage(f);
    if (hasPhotos) { sendPhotoOrder(f, msg); return; }

    var W = window.WPInquiry;
    var label = ui.send.textContent;
    setMsg(null, '');
    ui.mailto.classList.remove('on');
    ui.mailto.setAttribute('href', '#');

    if (!W || typeof W.submit !== 'function') {
      showMailto(f, msg, true);
      return;
    }

    try { if (typeof W.lang === 'function') W.lang('ko', { silent: true }); } catch (e) {}
    ui.send.disabled = true;
    ui.send.textContent = '보내는 중…';

    var p;
    try {
      p = W.submit({
        name: f.name,
        email: f.email,
        phone: f.phone,
        type: 'proxy',
        message: msg,
        lang: 'ko'
      });
    } catch (e) { p = null; }

    Promise.resolve(p).then(function (res) {
      ui.send.disabled = false;
      ui.send.textContent = label;
      if (res && res.ok) onSuccess();
      else showMailto(f, msg, false);
    }).catch(function () {
      ui.send.disabled = false;
      ui.send.textContent = label;
      showMailto(f, msg, false);
    });
  }

  /* ---------- focus trap ---------- */
  function onKey(e) {
    if (e.key === 'Escape') {
      if (openLayer === 'modal') { e.preventDefault(); closeModal(); }
      else if (openLayer === 'drawer') { e.preventDefault(); closeDrawer(); }
      return;
    }
    if (e.key === 'Tab' && openLayer) {
      var root = openLayer === 'modal' ? ui.modal : ui.drawer;
      var items = Array.prototype.filter.call(
        root.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'),
        function (x) { return x.offsetParent !== null && !x.hidden; });
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (!root.contains(document.activeElement)) { e.preventDefault(); first.focus(); return; }
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  /* ---------- delegated clicks (cards + open triggers) ---------- */
  function onDocClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var add = t.closest('[data-cart-add]');
    if (add) { ev.preventDefault(); addToCart(add.dataset); return; }
    var buy = t.closest('[data-cart-buy]');
    if (buy) { ev.preventDefault(); addToCart(buy.dataset); openModal(buy); return; }
    var open = t.closest('[data-cart-open]');
    if (open) { ev.preventDefault(); openDrawer(open); return; }
  }

  /* ---------- build UI ---------- */
  function buildUI() {
    /* floating cart button (bottom-left; the inquiry widget sits bottom-right) */
    var fab = el('button', 'wpc-fab');
    fab.type = 'button';
    fab.setAttribute('data-cart-open', '');
    fab.setAttribute('aria-haspopup', 'dialog');
    fab.setAttribute('aria-controls', 'wpc-drawer');
    fab.setAttribute('aria-label', '장바구니 열기');
    var ci = el('span', 'ci', '🛒'); ci.setAttribute('aria-hidden', 'true');
    fab.appendChild(ci);
    var bt = el('span', 'bt');
    var bl = el('span', 'bl');
    var cartLbl = document.createTextNode('장바구니 ');
    bl.appendChild(cartLbl);
    var badge = el('span', 'cart-badge', '0');
    badge.setAttribute('data-cart-badge', '');
    badge.hidden = true;
    bl.appendChild(badge);
    bt.appendChild(bl);
    var sub = el('span', 'bs', '담긴 상품 없음');
    sub.setAttribute('data-cart-sub', '');
    bt.appendChild(sub);
    fab.appendChild(bt);
    /* right-end CTA: 「주문하기 →」 (12-language label) */
    var cta = el('span', 'fab-cta');
    cta.setAttribute('data-fab-cta', '');
    var ctaTxt = el('span', 'fab-cta-t', '주문하기 ');
    var ctaArrow = el('span', 'fab-cta-arrow', '→');
    ctaArrow.setAttribute('aria-hidden', 'true');
    cta.appendChild(ctaTxt); cta.appendChild(ctaArrow);
    fab.appendChild(cta);
    ui.fabCart = cartLbl; ui.fabCtaTxt = ctaTxt; ui.fabCtaArrow = ctaArrow; ui.fabCta = cta;
    document.body.appendChild(fab);
    applyFabLang();

    var toastEl = el('div', 'wpc-toast');
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);

    var veil = el('div', 'wpc-veil');
    veil.setAttribute('data-wpc-veil', '');
    veil.setAttribute('data-open', '0');
    document.body.appendChild(veil);

    var drawer = el('aside', 'wpc-drawer');
    drawer.id = 'wpc-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-labelledby', 'wpc-drawer-title');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('data-open', '0');
    drawer.innerHTML =
      '<div class="wpc-head">' +
      '  <div><h2 id="wpc-drawer-title">장바구니</h2><p data-wpc-count>담긴 상품이 없어요</p></div>' +
      '  <button type="button" class="wpc-x" data-wpc-close aria-label="장바구니 닫기">×</button>' +
      '</div>' +
      '<div class="wpc-body" data-wpc-body></div>' +
      '<div class="wpc-foot" data-wpc-foot></div>';
    document.body.appendChild(drawer);

    var mveil = el('div', 'wpc-mveil');
    mveil.setAttribute('data-wpc-mveil', '');
    mveil.setAttribute('data-open', '0');
    mveil.innerHTML =
      '<div class="wpc-modal" id="wpc-order-dialog" role="dialog" aria-modal="true" aria-labelledby="wpc-order-title">' +
      '  <div class="wpc-mhead">' +
      '    <div><h2 id="wpc-order-title">주문 신청</h2>' +
      '      <p>주문 내용을 확인하고 이름·연락처·배송지를 적어 주세요. 사진만 올려도 돼요! 접수 후 확인 연락드릴게요.</p></div>' +
      '    <button type="button" class="wpc-x" data-wpc-mclose aria-label="주문 신청 닫기">×</button>' +
      '  </div>' +
      '  <div data-wpc-formwrap>' +
      '    <div class="wpc-sum" data-wpc-sum></div>' +
      '    <form data-wpc-form novalidate>' +
      '      <div class="wpc-photo" data-wpc-photo>' +
      '        <div class="wpc-photo-guides">' +
      '          <p class="wpc-photo-guide"><span class="em" aria-hidden="true">📷</span> 직접 입력하셔도 되고, 받는 분 이름·전화번호·주소가 적힌 사진이나 화면 캡처만 올리셔도 바로 주문됩니다!</p>' +
      '          <p class="wpc-photo-guide-en" lang="en">You can type it in — or just upload a photo / screenshot of the recipient’s name, phone number and address. No typing needed!</p>' +
      '          <p class="wpc-photo-guide-en" lang="th">พิมพ์เองก็ได้ หรือจะอัปโหลดรูปหรือภาพหน้าจอที่มีชื่อ เบอร์โทร และที่อยู่ก็สั่งซื้อได้เลย!</p>' +
      '          <p class="wpc-photo-guide-en" lang="vi">Bạn có thể tự nhập, hoặc chỉ cần tải ảnh / ảnh chụp màn hình có tên, số điện thoại và địa chỉ là đặt hàng được ngay!</p>' +
      '        </div>' +
      '        <input type="file" id="wpc-f-photo" class="wpc-photo-input" data-wpc-photo-input accept="image/*" multiple>' +
      '        <label for="wpc-f-photo" class="wpc-photo-btn">📷 이름·전화번호·주소 사진 올리기 (직접 안 써도 됨)</label>' +
      '        <p class="wpc-photo-hint">사진·화면 캡처 최대 5장 · 합계 10MB까지 <span data-wpc-photo-count></span></p>' +
      '        <p class="wpc-photo-err" data-wpc-photo-err role="alert"></p>' +
      '        <ul class="wpc-photo-list" data-wpc-photo-list hidden></ul>' +
      '      </div>' +
      '      <div class="wpc-row">' +
      '        <div class="wpc-f"><label for="wpc-f-name">이름(받는 분) <span class="req" data-wpc-req>*</span><span class="opt" data-wpc-alt hidden>(사진으로 대체 가능)</span></label>' +
      '          <input id="wpc-f-name" name="name" type="text" autocomplete="name" placeholder="예: 홍길동"></div>' +
      '        <div class="wpc-f"><label for="wpc-f-phone">전화번호 <span class="opt">(또는 이메일)</span></label>' +
      '          <input id="wpc-f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="예: 010-1234-5678"></div>' +
      '      </div>' +
      '      <div class="wpc-f"><label for="wpc-f-email">이메일 <span class="opt">(답장 받으실 곳)</span></label>' +
      '        <input id="wpc-f-email" name="email" type="email" inputmode="email" autocomplete="email" placeholder="예: name@example.com"></div>' +
      '      <div class="wpc-f"><label for="wpc-f-addr">배송지 주소 <span class="req" data-wpc-req>*</span><span class="opt" data-wpc-alt hidden>(사진으로 대체 가능)</span></label>' +
      '        <textarea id="wpc-f-addr" name="address" rows="2" placeholder="도로명 주소, 상세주소, 우편번호 — 한국 주소"></textarea></div>' +
      '      <div class="wpc-f"><label for="wpc-f-req">요청사항 <span class="opt">(선택)</span></label>' +
      '        <textarea id="wpc-f-req" name="request" rows="2" placeholder="예: 할랄 인증 확인, 배송 요청 시간, 문 앞 보관"></textarea></div>' +
      '      <label class="wpc-consent"><input type="checkbox" id="wpc-f-consent">' +
      '        <span>주문을 위해 이름·연락처·배송지·요청사항(또는 첨부한 사진)을 수집·이용하고 이메일로 전달하는 데 동의합니다. ' +
      '        <a href="https://worldpeople365.com/privacy/" target="_blank" rel="noopener">개인정보처리방침</a></span></label>' +
      '      <div class="wpc-actions">' +
      '        <button type="submit" class="wpc-send" data-wpc-send>주문 신청 보내기</button>' +
      '        <a class="wpc-mailto" data-wpc-mailto href="#">이메일 앱으로 보내기</a>' +
      '      </div>' +
      '      <div class="wpc-msg" data-wpc-msg role="status" aria-live="polite"></div>' +
      '    </form>' +
      '  </div>' +
      '  <div class="wpc-done" data-wpc-done hidden>' +
      '    <div class="dic" aria-hidden="true">✓</div>' +
      '    <h3>접수됐어요!</h3>' +
      '    <p>확인 후 연락드릴게요.<br>영업일 기준 1일 안에 적어 주신 연락처로 답장드립니다.</p>' +
      '    <button type="button" class="wpc-primary" data-wpc-mclose>닫기</button>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(mveil);

    ui.fab = fab;
    ui.fabSub = sub;
    ui.toast = toastEl;
    ui.veil = veil;
    ui.drawer = drawer;
    ui.drawerBody = $('[data-wpc-body]', drawer);
    ui.drawerFoot = $('[data-wpc-foot]', drawer);
    ui.drawerCount = $('[data-wpc-count]', drawer);
    ui.mveil = mveil;
    ui.modal = $('#wpc-order-dialog', mveil);
    ui.formWrap = $('[data-wpc-formwrap]', mveil);
    ui.form = $('[data-wpc-form]', mveil);
    ui.sum = $('[data-wpc-sum]', mveil);
    ui.msg = $('[data-wpc-msg]', mveil);
    ui.mailto = $('[data-wpc-mailto]', mveil);
    ui.send = $('[data-wpc-send]', mveil);
    ui.done = $('[data-wpc-done]', mveil);
    ui.photoBox = $('[data-wpc-photo]', mveil);
    ui.photoInput = $('[data-wpc-photo-input]', mveil);
    ui.photoList = $('[data-wpc-photo-list]', mveil);
    ui.photoCount = $('[data-wpc-photo-count]', mveil);
    ui.photoErr = $('[data-wpc-photo-err]', mveil);

    ui.photoInput.addEventListener('change', function () {
      var picked = this.files ? Array.prototype.slice.call(this.files) : [];
      try { this.value = ''; } catch (e) {}
      if (picked.length) addPhotoFiles(picked);
    });

    veil.addEventListener('click', closeDrawer);
    $('[data-wpc-close]', drawer).addEventListener('click', closeDrawer);
    mveil.addEventListener('click', function (ev) { if (ev.target === mveil) closeModal(); });
    mveil.querySelectorAll('[data-wpc-mclose]').forEach(function (b) {
      b.addEventListener('click', closeModal);
    });
    ui.form.addEventListener('submit', function (ev) { ev.preventDefault(); submitOrder(); });
    ui.form.addEventListener('input', function () {
      if (ui.msg.getAttribute('data-kind') === 'err') setMsg(null, '');
    });
    ui.mailto.addEventListener('click', function (ev) {
      if (this.getAttribute('href') === '#') { ev.preventDefault(); }
    });
  }

  /* ---------- floating cart bar language sync + fit next to the inquiry widget ---------- */
  function fitFab() {
    if (!ui.fab) return;
    var w = window.innerWidth || 390;
    var q = document.querySelector('.wpq-fab');
    if (w > 600 || !q) {
      ui.fab.style.right = '';
      ui.fab.classList.remove('narrow', 'tiny');
      return;
    }
    var qr = q.getBoundingClientRect();
    var rightOff = Math.max(12, Math.round(w - qr.left + 8));
    ui.fab.style.right = rightOff + 'px';
    var avail = w - 8 - rightOff;
    ui.fab.classList.remove('narrow');
    ui.fab.classList.toggle('tiny', avail < 215);
  }
  function applyFabLang() {
    if (!ui.fab) return;
    var T = fabT();
    if (ui.fabCart) ui.fabCart.nodeValue = T.cart + ' ';
    if (ui.fabCtaTxt) ui.fabCtaTxt.textContent = T.order + ' ';
    if (ui.fabCtaArrow) ui.fabCtaArrow.textContent = T.arrow;
    updateBadges();
    fitFab();
  }
  var fitTimers = [];
  function scheduleFit() {
    fitTimers.forEach(function (t) { clearTimeout(t); });
    fitTimers = [0, 80, 260, 700].map(function (ms) { return setTimeout(applyFabLang, ms); });
  }
  function syncFabLangLater() { scheduleFit(); }

  /* ---------- init ---------- */
  function init() {
    cart = load();
    buildUI();
    renderAll();
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', function () { setTimeout(fitFab, 30); });
    try {
      if (window.MutationObserver) {
        new MutationObserver(scheduleFit).observe(document.body, { attributes: true, attributeFilter: ['data-store-lang'] });
      }
      if (document.documentElement) {
        if (window.MutationObserver) new MutationObserver(scheduleFit).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
      }
    } catch (e) {}
    syncFabLangLater();
    window.addEventListener('storage', function (e) {
      if (e.key === KEY) {
        cart = load();
        renderAll();
        if (ui.drawer.getAttribute('data-open') === '1') renderDrawer();
      }
    });
    var grid = document.getElementById('prod-grid');
    if (grid && window.MutationObserver) {
      new MutationObserver(function () { syncCardButtons(); }).observe(grid, { childList: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
