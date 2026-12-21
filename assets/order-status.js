/*!
 * WorldPeople 주문 현황 알림 (2026-12-22)
 * ---------------------------------------------------------------------------
 *  - buy.html 에서 주문이 접수되면 window.WPOrderStatus.track(order_no, phone) 로
 *    주문번호·전화번호를 브라우저 localStorage 에 기억한다.
 *  - 사이트 어느 페이지에 있든 30초마다 Apps Script 웹훅
 *    (?action=order_status&no=...&phone=...) 으로 상태를 조회해,
 *    바뀌면 화면 중앙 모달 + 짧은 알림음(WebAudio 3음) 으로 알려 준다.
 *  - 같은 변경은 한 번만 알린다. 닫아도 '안 읽음'으로 남아 배지(🔔 새 소식)가
 *    계속 보이고, 사이트를 다시 열어도 배지·팝업이 다시 뜬다.
 *  - '조용히'(소리 끄기) 설정은 localStorage 에 저장된다.
 *  - 사이트를 닫으면 팝업·소리는 울리지 않는다(그때는 02-6949-1157 전화 안내).
 *
 *  공개 API:  WPOrderStatus.track(no, phone) · .check() · .list() · .open(no)
 *             .isSilent() · .setSilent(bool) · .clear(no)
 */
(function () {
  'use strict';

  var WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbyIPvWdcNWAoL95NptSfte1NaHc68bt3XLojuezWhTfJimzhIaYLJs3MHYalfC-8fl9/exec';
  var KEY_ORDERS = 'wp_orders_v1';
  var KEY_SILENT = 'wp_os_silent';
  var POLL_MS = 30000;
  var KEEP_MS = 14 * 24 * 3600 * 1000;   /* 14일 지난 기록은 정리 */
  var LANGS = ['th', 'vi', 'en', 'id', 'km', 'my', 'lo', 'si', 'hi', 'uz', 'ru', 'ko'];
  var STATUS_ORDER = ['received', 'confirmed', 'preparing', 'delivering', 'done'];

  /* ───────────── 12개 국어 문구 ───────────── */
  var T = {
    'kicker': {
      th: 'แจ้งเตือนคำสั่งซื้อ WorldPeople', vi: 'Thông báo đơn hàng WorldPeople', en: 'WorldPeople order alert', id: 'Pemberitahuan pesanan WorldPeople',
      km: 'ការជូនដំណឹងការបញ្ជាទិញ WorldPeople', my: 'WorldPeople မှာယူမှု အသိပေးချက်', lo: 'ແຈ້ງເຕືອນອໍເດີ້ WorldPeople', si: 'WorldPeople ඇණවුම් දැනුම්දීම',
      hi: 'WorldPeople ऑर्डर सूचना', uz: 'WorldPeople buyurtma xabari', ru: 'Уведомление о заказе WorldPeople', ko: 'WorldPeople 주문 알림'
    },
    'title': {
      th: '🔔 สถานะคำสั่งซื้อเปลี่ยนแล้ว!', vi: '🔔 Trạng thái đơn hàng đã thay đổi!', en: '🔔 Your order status changed!', id: '🔔 Status pesanan berubah!',
      km: '🔔 ស្ថានភាពការបញ្ជាទិញបានផ្លាស់ប្ដូរ!', my: '🔔 မှာယူမှု အခြေအနေ ပြောင်းသွားပါပြီ!', lo: '🔔 ສະຖານະອໍເດີ້ປ່ຽນແລ້ວ!', si: '🔔 ඇණවුමේ තත්වය වෙනස් විය!',
      hi: '🔔 ऑर्डर की स्थिति बदल गई!', uz: "🔔 Buyurtma holati o'zgardi!", ru: '🔔 Статус заказа изменился!', ko: '🔔 주문 상태가 바뀌었어요!'
    },
    'order': { th: 'คำสั่งซื้อ', vi: 'Đơn', en: 'Order', id: 'Pesanan', km: 'ការបញ្ជាទិញ', my: 'မှာယူမှု', lo: 'ອໍເດີ້', si: 'ඇණවුම', hi: 'ऑर्डर', uz: 'Buyurtma', ru: 'Заказ', ko: '주문번호' },
    'note': {
      th: 'ปิดเว็บไว้จะไม่มีการเด้งหรือเสียงแจ้งเตือน โทร 02-6949-1157 ได้เลย', vi: 'Khi đóng trang sẽ không có thông báo hay âm thanh — hãy gọi 02-6949-1157', en: 'Closed site? No popup or sound then — just call 02-6949-1157', id: 'Kalau situs ditutup, tidak ada pop-up atau bunyi — telepon 02-6949-1157',
      km: 'បើបិទគេហទំព័រ នឹងគ្មានផ្ទាំងលោត ឬសំឡេង — សូមទូរស័ព្ទ 02-6949-1157', my: 'ဝဘ်ဆိုက်ပိတ်ထားရင် ပေါ့ပ်အပ်/အသံ မရှိပါ — 02-6949-1157 ကို ခေါ်ပါ', lo: 'ຖ້າປິດເວັບ ຈະບໍ່ມີປ໊ອບອັບ ຫຼື ສຽງ — ໂທ 02-6949-1157', si: 'වෙබ් අඩවිය වසා ඇත්නම් පොප්-අප් හෝ ශබ්දයක් නැත — 02-6949-1157 අමතන්න',
      hi: 'साइट बंद हो तो पॉप-अप या आवाज़ नहीं आएगी — 02-6949-1157 पर कॉल करें', uz: "Sayt yopiq bo'lsa popup yoki ovoz kelmaydi — 02-6949-1157 ga qo'ng'iroq qiling", ru: 'Если сайт закрыт, звука и окна не будет — позвоните 02-6949-1157', ko: '사이트를 닫으면 팝업·소리가 안 와요 — 확인 전화 02-6949-1157'
    },
    'btn.view': { th: 'ดูสถานะคำสั่งซื้อ', vi: 'Xem trạng thái đơn', en: 'View order status', id: 'Lihat status pesanan', km: 'មើលស្ថានភាពបញ្ជាទិញ', my: 'မှာယူမှု အခြေအနေ ကြည့်ရန်', lo: 'ເບິ່ງສະຖານະອໍເດີ້', si: 'ඇණවුම් තත්වය බලන්න', hi: 'ऑर्डर स्थिति देखें', uz: "Buyurtma holatini ko'rish", ru: 'Посмотреть статус заказа', ko: '주문 현황 보기' },
    'btn.close': { th: 'ปิด', vi: 'Đóng', en: 'Close', id: 'Tutup', km: 'បិទ', my: 'ပိတ်', lo: 'ປິດ', si: 'වසන්න', hi: 'बंद करें', uz: 'Yopish', ru: 'Закрыть', ko: '닫기' },
    'btn.quiet': { th: '🔇 ปิดเสียง', vi: '🔇 Tắt âm thanh', en: '🔇 Mute sound', id: '🔇 Bisukan', km: '🔇 បិទសំឡេង', my: '🔇 အသံပိတ်', lo: '🔇 ປິດສຽງ', si: '🔇 ශබ්දය නවත්වන්න', hi: '🔇 आवाज़ बंद', uz: '🔇 Ovozni o‘chirish', ru: '🔇 Без звука', ko: '🔇 조용히' },
    'btn.sound': { th: '🔔 เปิดเสียง', vi: '🔔 Bật âm thanh', en: '🔔 Sound on', id: '🔔 Nyatakan suara', km: '🔔 បើកសំឡេង', my: '🔔 အသံဖွင့်', lo: '🔔 ເປີດສຽງ', si: '🔔 ශබ්දය දමන්න', hi: '🔔 आवाज़ चालू', uz: '🔔 Ovozni yoqish', ru: '🔔 Со звуком', ko: '🔔 소리 켜기' },
    'btn.gotit': { th: 'รับทราบ', vi: 'Đã hiểu', en: 'Got it', id: 'Mengerti', km: 'យល់ហើយ', my: 'သိပြီ', lo: 'ຮູ້ແລ້ວ', si: 'තේරුණා', hi: 'समझ गया', uz: 'Tushunarli', ru: 'Понятно', ko: '확인했어요' },
    'pill': { th: '🔔 มีข่าวใหม่', vi: '🔔 Có tin mới', en: '🔔 New update', id: '🔔 Ada kabar baru', km: '🔔 មានដំណឹងថ្មី', my: '🔔 သတင်းအသစ်', lo: '🔔 ມີຂ່າວໃໝ່', si: '🔔 නව යාවත්කාලීනයක්', hi: '🔔 नई ख़बर', uz: '🔔 Yangi xabar', ru: '🔔 Новое', ko: '🔔 새 소식' },
    'pill.title': { th: 'มีข่าวใหม่ — สถานะคำสั่งซื้อเปลี่ยนแล้ว', vi: 'Tin mới — trạng thái đơn đã thay đổi', en: 'New update — your order status changed', id: 'Kabar baru — status pesanan berubah', km: 'ដំណឹងថ្មី — ស្ថានភាពបញ្ជាទិញបានផ្លាស់ប្ដូរ', my: 'သတင်းအသစ် — မှာယူမှု အခြေအနေ ပြောင်းသွားပြီ', lo: 'ຂ່າວໃໝ່ — ສະຖານະອໍເດີ້ປ່ຽນແລ້ວ', si: 'නව යාවත්කාලීනයක් — ඇණවුම් තත්වය වෙනස් විය', hi: 'नई ख़बर — ऑर्डर की स्थिति बदली', uz: "Yangi xabar — buyurtma holati o'zgardi", ru: 'Новое — статус заказа изменился', ko: '새 소식 — 주문 상태가 바뀌었어요' },
    'st.received': { th: 'รับคำสั่งซื้อแล้ว', vi: 'Đã tiếp nhận đơn', en: 'Order received', id: 'Pesanan diterima', km: 'បានទទួលការបញ្ជាទិញ', my: 'မှာယူမှု လက်ခံပြီး', lo: 'ຮັບອໍເດີ້ແລ້ວ', si: 'ඇණවුම ලැබුණි', hi: 'ऑर्डर प्राप्त हुआ', uz: 'Buyurtma qabul qilindi', ru: 'Заказ принят', ko: '접수 완료' },
    'st.confirmed': { th: 'กำลังตรวจสอบกับร้านค้า', vi: 'Đang xác nhận với cửa hàng', en: 'Checking with the store', id: 'Sedang konfirmasi ke toko', km: 'កំពុងពិនិត្យជាមួយហាង', my: 'ဆိုင်နှင့် စစ်ဆေးနေသည်', lo: 'ກຳລັງກວດກາກັບຮ້ານ', si: 'වෙළඳසැල සමඟ තහවුරු කරමින්', hi: 'दुकान से पुष्टि हो रही है', uz: "Do'kon bilan tasdiqlanmoqda", ru: 'Проверяем наличие в магазине', ko: '매장·가게 확인 중' },
    'st.preparing': { th: 'กำลังซื้อและเตรียมของ', vi: 'Đang mua và chuẩn bị hàng', en: 'Buying and preparing', id: 'Sedang membeli dan menyiapkan', km: 'កំពុងទិញ និងរៀបចំ', my: 'ဝယ်ယူပြီး ပြင်ဆင်နေသည်', lo: 'ກຳລັງຊື້ ແລະ ກະກຽມ', si: 'මිලදී ගෙන සූදානම් කරමින්', hi: 'खरीद और तैयारी हो रही है', uz: 'Xarid qilinmoqda va tayyorlanmoqda', ru: 'Покупаем и готовим', ko: '구매·준비 중' },
    'st.delivering': { th: 'ออกส่งแล้ว!', vi: 'Đang giao hàng!', en: 'Out for delivery!', id: 'Sedang diantar!', km: 'កំពុងដឹកជញ្ជូន!', my: 'ပို့ဆောင်နေပြီ!', lo: 'ກຳລັງສົ່ງແລ້ວ!', si: 'බෙදාහැරීමට පිටත් විය!', hi: 'डिलीवरी के लिए निकल गया!', uz: 'Yetkazishga chiqdi!', ru: 'Курьер в пути!', ko: '배달 출발!' },
    'st.done': { th: 'ส่งถึงแล้ว', vi: 'Đã giao xong', en: 'Delivered', id: 'Sudah diantar', km: 'បានដឹកជញ្ជូនរួច', my: 'ပို့ဆောင်ပြီးပါပြီ', lo: 'ສົ່ງຮອດແລ້ວ', si: 'බෙදාහැරීම අවසන්', hi: 'डिलीवरी हो गई', uz: 'Yetkazib berildi', ru: 'Доставлено', ko: '배달 완료' },
    'st.canceled': { th: 'ยกเลิกคำสั่งซื้อแล้ว', vi: 'Đơn đã bị hủy', en: 'Order canceled', id: 'Pesanan dibatalkan', km: 'ការបញ្ជាទិញត្រូវបានលុបចោល', my: 'မှာယူမှု ပယ်ဖျက်ပြီး', lo: 'ຍົກເລີກອໍເດີ້ແລ້ວ', si: 'ඇණවුම අවලංගු කරන ලදී', hi: 'ऑर्डर रद्द हो गया', uz: 'Buyurtma bekor qilindi', ru: 'Заказ отменён', ko: '주문 취소' },
    'st.refunded': { th: 'สินค้าหมด/ยกเลิก — คืนเงินเข้ากระเป๋าเงินแล้ว', vi: 'Hết hàng/hủy — đã hoàn vào ví', en: 'Out of stock/canceled — refunded to your wallet', id: 'Stok habis/dibatalkan — saldo dikembalikan', km: 'អស់ស្តុក/បោះបង់ — បានដាក់ប្រាក់វិញ', my: 'ကုန်ပစ္စည်းကုန်/ပယ်ဖျက် — ပိုက်ဆံအိတ်ထဲ ပြန်ထည့်ပြီး', lo: 'ສິນຄ້າໝົດ/ຍົກເລີກ — ໂອນຄືນເຂົ້າກະເປົາເງິນແລ້ວ', si: 'තොග අවසන්/අවලංගු — මුදල් පසුම්බියට ආපසු', hi: 'स्टॉक ख़त्म/रद्द — वॉलेट में वापस', uz: 'Ombor tugadi/bekor — hamyonga qaytarildi', ru: 'Нет в наличии/отмена — возврат в кошелёк', ko: '품절·취소 — 충전 머니로 돌려 드렸어요' },
    'step.1': { th: 'รับเรื่อง', vi: 'Tiếp nhận', en: 'Received', id: 'Diterima', km: 'ទទួល', my: 'လက်ခံ', lo: 'ຮັບ', si: 'ලැබුණි', hi: 'प्राप्त', uz: 'Qabul', ru: 'Принят', ko: '접수' },
    'step.2': { th: 'ตรวจร้าน', vi: 'Xác nhận', en: 'Confirm', id: 'Konfirmasi', km: 'ពិនិត្យ', my: 'စစ်ဆေး', lo: 'ກວດ', si: 'තහවුරු', hi: 'पुष्टि', uz: 'Tasdiq', ru: 'Проверка', ko: '확인' },
    'step.3': { th: 'ซื้อ/เตรียม', vi: 'Mua/chế biến', en: 'Prepare', id: 'Siapkan', km: 'រៀបចំ', my: 'ပြင်', lo: 'ກະກຽມ', si: 'සූදානම', hi: 'तैयारी', uz: 'Tayyorlash', ru: 'Сборка', ko: '구매·준비' },
    'step.4': { th: 'ส่ง', vi: 'Giao', en: 'Deliver', id: 'Antar', km: 'ដឹក', my: 'ပို့', lo: 'ສົ່ງ', si: 'බෙදා', hi: 'डिलीवरी', uz: 'Yetkazish', ru: 'Доставка', ko: '배달 출발' },
    'step.5': { th: 'เสร็จ', vi: 'Xong', en: 'Done', id: 'Selesai', km: 'រួចរាល់', my: 'ပြီး', lo: 'ສຳເລັດ', si: 'සම්පූර්ණ', hi: 'पूर्ण', uz: 'Tugadi', ru: 'Готово', ko: '완료' }
  };

  function currentLang() {
    try {
      var saved = localStorage.getItem('wp-lang');
      if (saved && LANGS.indexOf(saved) >= 0) return saved;
    } catch (e) {}
    var m = /lang-([a-z]{2})/.exec((document.body && document.body.className) || '');
    if (m && LANGS.indexOf(m[1]) >= 0) return m[1];
    if (window.WP_LANG && LANGS.indexOf(window.WP_LANG) >= 0) return window.WP_LANG;
    var l = String(document.documentElement.lang || '').slice(0, 2).toLowerCase();
    if (LANGS.indexOf(l) >= 0) return l;
    return 'en';
  }

  function tr(key, lang) {
    var d = T[key];
    if (!d) return '';
    return d[lang] || d.en || d.ko || '';
  }

  function statusText(st, lang) {
    return tr('st.' + (st || 'received'), lang);
  }

  function digits(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  /* ───────────── 저장소 ───────────── */
  function loadList() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY_ORDERS) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function saveList(list) {
    try { localStorage.setItem(KEY_ORDERS, JSON.stringify(list)); } catch (e) {}
  }
  function prune(list) {
    var now = Date.now();
    return list.filter(function (r) {
      if (!r || !r.no) return false;
      if (now - (r.ts || 0) > KEEP_MS) return false;
      return true;
    });
  }
  function isFinal(st) { return st === 'done' || st === 'canceled' || st === 'refunded'; }
  function isSilent() { try { return localStorage.getItem(KEY_SILENT) === '1'; } catch (e) { return false; } }
  function setSilent(v) { try { if (v) localStorage.setItem(KEY_SILENT, '1'); else localStorage.removeItem(KEY_SILENT); } catch (e) {} }

  /* ───────────── 소리 (WebAudio 3음) ───────────── */
  var actx = null;
  function unlockAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') { try { actx.resume(); } catch (e) {} }
    } catch (e) {}
  }
  function beep() {
    if (isSilent() || !actx) return;
    try {
      if (actx.state === 'suspended') actx.resume();
      if (actx.state !== 'running') return;
      var now = actx.currentTime;
      var notes = [[784, 0], [988, 0.14], [1319, 0.28]];
      for (var i = 0; i < notes.length; i++) {
        var o = actx.createOscillator();
        var g = actx.createGain();
        o.type = 'sine';
        o.frequency.value = notes[i][0];
        var t0 = now + notes[i][1];
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.28, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
        o.connect(g); g.connect(actx.destination);
        o.start(t0); o.stop(t0 + 0.24);
      }
    } catch (e) {}
  }
  /* 첫 사용자 제스처에서 오디오를 깨워 둔다 */
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
    try { window.addEventListener(ev, unlockAudio, { passive: true }); } catch (e) { window.addEventListener(ev, unlockAudio, false); }
  });

  /* ───────────── 스타일 ───────────── */
  function injectCss() {
    if (document.getElementById('wpos-css')) return;
    var css =
      '.wpos-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(10,14,12,.62);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.wpos-ov[hidden]{display:none!important}' +
      '.wpos-card{width:min(94vw,460px);max-height:92vh;overflow:auto;background:#fff;color:#121615;border-radius:24px;border:4px solid #C9F24D;box-shadow:0 30px 80px rgba(0,0,0,.45);font-family:inherit;text-align:center}' +
      '.wpos-top{position:relative;background:#1C2321;color:#fff;padding:16px 18px 14px;border-radius:20px 20px 0 0}' +
      '.wpos-x{position:absolute;right:10px;top:10px;min-width:44px;min-height:44px;padding:6px 12px;border-radius:999px;border:1.5px solid rgba(255,255,255,.4);background:transparent;color:#fff;font:inherit;font-size:16px;font-weight:800;cursor:pointer;line-height:1}' +
      '.wpos-kick{font-size:14px;font-weight:800;letter-spacing:.04em;color:#C9F24D;margin:0;padding:0 30px}' +
      '.wpos-ttl{font-size:21px;line-height:1.4;font-weight:800;margin:4px 0 0;padding:0 30px}' +
      '.wpos-body{padding:18px 18px 16px}' +
      '.wpos-no{display:inline-block;background:#F4F6F4;border:1.5px solid #DDE2E0;border-radius:999px;padding:4px 14px;font-size:17px;font-weight:800;color:#333B39;letter-spacing:.3px;word-break:break-all}' +
      '.wpos-st{font-size:30px;line-height:1.35;font-weight:900;color:#1F6B33;margin:12px 0 10px;word-break:keep-all}' +
      '.wpos-st.canceled{color:#B3261E}.wpos-st.refunded{color:#8A4200}' +
      '.wpos-steps{display:flex;justify-content:space-between;gap:4px;margin:10px 0 6px;list-style:none;padding:0}' +
      '.wpos-steps li{flex:1 1 0;font-size:12.5px;line-height:1.3;font-weight:800;color:#8A9490}' +
      '.wpos-steps li .d{display:flex;align-items:center;justify-content:center;width:30px;height:30px;margin:0 auto 4px;border-radius:50%;border:2.5px solid #DDE2E0;background:#fff;font-size:14px;color:#8A9490}' +
      '.wpos-steps li.done{color:#3F5600}.wpos-steps li.done .d{background:#C9F24D;border-color:#1C2321;color:#121615}' +
      '.wpos-steps li.now{color:#121615}.wpos-steps li.now .d{background:#1C2321;border-color:#C9F24D;color:#C9F24D;box-shadow:0 0 0 3px rgba(201,242,77,.55)}' +
      '.wpos-steps li.cancel{color:#B3261E}.wpos-steps li.cancel .d{background:#B3261E;border-color:#B3261E;color:#fff}' +
      '.wpos-note{font-size:14.5px;line-height:1.55;color:#57605D;margin:8px 0 14px}' +
      '.wpos-btns{display:grid;gap:10px}' +
      '.wpos-btn{display:flex;align-items:center;justify-content:center;min-height:56px;padding:12px 16px;border-radius:16px;font:inherit;font-size:19px;font-weight:800;cursor:pointer;text-decoration:none;line-height:1.3;border:2px solid #1C2321}' +
      '.wpos-btn.primary{background:#C9F24D;color:#121615}' +
      '.wpos-btn.ghost{background:#fff;color:#121615;border-color:#DDE2E0}' +
      '.wpos-btn.quiet{min-height:48px;font-size:16px;border-color:#DDE2E0;background:#F4F6F4;color:#333B39}' +
      '.wpos-btn:active{transform:translateY(1px)}' +
      '.wpos-pill{position:fixed;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:2147482000;display:flex;align-items:center;gap:8px;min-height:52px;padding:12px 18px;border-radius:999px;border:2.5px solid #1C2321;background:#C9F24D;color:#121615;font:inherit;font-size:17px;font-weight:900;cursor:pointer;box-shadow:0 12px 30px rgba(0,0,0,.35);animation:wposPulse 1.8s infinite}' +
      '.wpos-pill[hidden]{display:none!important}' +
      '@keyframes wposPulse{0%,100%{box-shadow:0 0 0 0 rgba(201,242,77,.75)}50%{box-shadow:0 0 0 10px rgba(201,242,77,0)}}' +
      '@media (max-width:380px){.wpos-st{font-size:26px}.wpos-ttl{font-size:19px}.wpos-btn{font-size:18px}}';
    var st = document.createElement('style');
    st.id = 'wpos-css';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ───────────── 모달 / 배지 ───────────── */
  var MODAL_ID = 'wpos-modal';
  var PILL_ID = 'wpos-pill';
  var showingNo = null;

  function ensureNodes() {
    injectCss();
    if (!document.getElementById(MODAL_ID)) {
      var ov = document.createElement('div');
      ov.id = MODAL_ID; ov.className = 'wpos-ov'; ov.hidden = true;
      ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      document.body.appendChild(ov);
      ov.addEventListener('click', function (e) { if (e.target === ov) closeModal(); });
    }
    if (!document.getElementById(PILL_ID)) {
      var p = document.createElement('button');
      p.id = PILL_ID; p.type = 'button'; p.className = 'wpos-pill'; p.hidden = true;
      p.addEventListener('click', function () { openNextUnread(); });
      document.body.appendChild(p);
    }
  }

  function stepsHtml(st) {
    if (st === 'canceled' || st === 'refunded') {
      return '<li class="cancel"><span class="d">✕</span>' + esc(statusText(st, currentLang())) + '</li>';
    }
    var idx = STATUS_ORDER.indexOf(st);
    if (idx < 0) idx = 0;
    var labels = ['step.1', 'step.2', 'step.3', 'step.4', 'step.5'];
    var out = '';
    for (var i = 0; i < 5; i++) {
      var cls = i < idx ? 'done' : (i === idx ? 'now' : '');
      out += '<li class="' + cls + '"><span class="d">' + (i < idx ? '✓' : (i + 1)) + '</span>' + esc(tr(labels[i], currentLang())) + '</li>';
    }
    return out;
  }

  function refreshModal() {
    var ov = document.getElementById(MODAL_ID);
    if (!ov || !showingNo) return;
    var list = loadList();
    var rec = null;
    for (var i = 0; i < list.length; i++) if (list[i].no === showingNo) rec = list[i];
    if (!rec) return;
    var lang = currentLang();
    var st = rec.status || 'received';
    var viewHref = '/life/order.html?no=' + encodeURIComponent(rec.no);
    ov.innerHTML =
      '<div class="wpos-card" role="document">' +
        '<div class="wpos-top"><p class="wpos-kick">' + esc(tr('kicker', lang)) + '</p>' +
        '<button type="button" class="wpos-x" id="wposClose" aria-label="' + esc(tr('btn.close', lang)) + '">✕</button>' +
        '<h2 class="wpos-ttl">' + esc(tr('title', lang)) + '</h2></div>' +
        '<div class="wpos-body">' +
          '<span class="wpos-no">' + esc(tr('order', lang)) + ' ' + esc(rec.no) + '</span>' +
          '<div class="wpos-st ' + esc(st) + '" id="wposStText">' + esc(statusText(st, lang)) + '</div>' +
          '<ul class="wpos-steps">' + stepsHtml(st) + '</ul>' +
          '<p class="wpos-note">' + esc(tr('note', lang)) + '</p>' +
          '<div class="wpos-btns">' +
            '<a class="wpos-btn primary" href="' + viewHref + '">' + esc(tr('btn.view', lang)) + ' →</a>' +
            '<button type="button" class="wpos-btn ghost" id="wposGotit">' + esc(tr('btn.gotit', lang)) + '</button>' +
            '<button type="button" class="wpos-btn quiet" id="wposQuiet">' + esc(isSilent() ? tr('btn.sound', lang) : tr('btn.quiet', lang)) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    var bGot = document.getElementById('wposGotit');
    if (bGot) bGot.onclick = function () { markRead(rec.no); closeModal(); renderPill(); };
    var bClose = document.getElementById('wposClose');
    if (bClose) bClose.onclick = function () { closeModal(); };
    var bQ = document.getElementById('wposQuiet');
    if (bQ) bQ.onclick = function () {
      setSilent(!isSilent());
      bQ.textContent = isSilent() ? tr('btn.sound', currentLang()) : tr('btn.quiet', currentLang());
      if (!isSilent()) unlockAudio();
    };
  }

  function openModal(no) {
    ensureNodes();
    showingNo = no;
    var ov = document.getElementById(MODAL_ID);
    ov.hidden = false;
    refreshModal();
    try { var b = document.getElementById('wposGotit'); if (b) b.focus({ preventScroll: true }); } catch (e) {}
    var pill = document.getElementById(PILL_ID);
    if (pill) pill.hidden = true;
  }
  function closeModal() {
    var ov = document.getElementById(MODAL_ID);
    if (ov) ov.hidden = true;
    showingNo = null;
    renderPill();
  }
  function markRead(no) {
    var list = loadList();
    list.forEach(function (r) { if (!no || r.no === no) r.unread = false; });
    saveList(list);
  }
  function unreadRecords() {
    return loadList().filter(function (r) { return r.unread; });
  }
  function openNextUnread() {
    var u = unreadRecords();
    if (u.length) openModal(u[0].no);
  }
  function renderPill() {
    ensureNodes();
    var pill = document.getElementById(PILL_ID);
    if (!pill) return;
    var ov = document.getElementById(MODAL_ID);
    var u = unreadRecords();
    if (u.length && (!ov || ov.hidden)) {
      pill.hidden = false;
      pill.textContent = tr('pill', currentLang());
      pill.title = tr('pill.title', currentLang());
    } else {
      pill.hidden = true;
    }
  }

  /* ───────────── 조회 ───────────── */
  function fetchStatus(rec) {
    var url = WEBHOOK_URL + '?action=order_status' +
      '&no=' + encodeURIComponent(rec.no) +
      '&phone=' + encodeURIComponent(rec.phone || '') +
      '&_=' + Date.now();
    return fetch(url, { method: 'GET', redirect: 'follow', credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.text(); })
      .then(function (t) {
        var j = null;
        try { j = JSON.parse(t); } catch (e) { j = null; }
        if (!j || j.ok !== true) return null;
        if (!j.found) return { found: false };
        var o = j.order || (j.orders && j.orders[0]) || null;
        if (!o || !o.no) return { found: false };
        return { found: true, order: o };
      })
      .catch(function () { return null; });
  }

  var checking = false;
  function check() {
    if (checking) return Promise.resolve();
    if (document.visibilityState && document.visibilityState !== 'visible') return Promise.resolve();
    var list = prune(loadList());
    saveList(list);
    var todo = list.filter(function (r) { return r.phone && !isFinal(r.status) && !r.stop; });
    if (!todo.length) { renderPill(); return Promise.resolve(); }
    checking = true;
    var changed = [];
    var jobs = todo.map(function (rec) {
      return fetchStatus(rec).then(function (res) {
        if (!res || !res.found) return;
        var o = res.order;
        var newSt = String(o.status || 'received');
        var oldSt = rec.status || 'received';
        if (newSt !== oldSt) {
          rec.prevStatus = oldSt;
          rec.status = newSt;
          rec.unread = true;
          rec.change = { from: oldSt, to: newSt, at: o.updated_at || o.received_at || '', seen: false };
          rec.seenStatus = newSt;
          changed.push(rec.no);
        }
        if (isFinal(newSt)) rec.stop = true;
      });
    });
    return Promise.all(jobs).then(function () {
      checking = false;
      if (changed.length) {
        saveList(list);
        var ov = document.getElementById(MODAL_ID);
        if (!ov || ov.hidden) {
          openModal(changed[changed.length - 1]);
          beep();
          try { window.dispatchEvent(new CustomEvent('wp-order-status-changed', { detail: { nos: changed } })); } catch (e) {}
        } else {
          refreshModal();
          renderPill();
        }
      } else {
        renderPill();
      }
    }).catch(function () { checking = false; });
  }

  /* ───────────── 공개 API ───────────── */
  function track(no, phone, extra) {
    no = String(no || '').trim();
    if (!no) return;
    unlockAudio();
    var list = prune(loadList());
    var found = null;
    for (var i = 0; i < list.length; i++) if (list[i].no === no) found = list[i];
    if (!found) {
      found = { no: no, phone: digits(phone), ts: Date.now(), status: 'received', unread: false, stop: false };
      list.push(found);
    } else {
      if (phone) found.phone = digits(phone);
      found.ts = Date.now();
      found.stop = false;
    }
    if (extra && typeof extra === 'object') { if (extra.service) found.service = extra.service; }
    saveList(list);
    setTimeout(function () { check(); }, 1500);
  }

  function list() { return loadList(); }
  function clear(no) {
    var l = loadList().filter(function (r) { return no ? r.no !== no : false; });
    saveList(l);
    renderPill();
  }
  function open(no) { if (no) openModal(no); else openNextUnread(); }

  window.WPOrderStatus = {
    track: track, check: check, list: list, clear: clear, open: open,
    isSilent: isSilent, setSilent: setSilent, unlock: unlockAudio,
    statusText: statusText, currentLang: currentLang, tr: tr,
    unread: unreadRecords, WEBHOOK_URL: WEBHOOK_URL
  };

  /* ───────────── 시작 ───────────── */
  function boot() {
    ensureNodes();
    renderPill();
    if (unreadRecords().length) {
      /* 사이트를 다시 열어도 안 읽은 변경은 팝업으로 다시 보여 준다 */
      var u = unreadRecords();
      openModal(u[u.length - 1].no);
    }
    check();
    setInterval(check, POLL_MS);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { check(); renderPill(); if (showingNo) refreshModal(); }
    });
    window.addEventListener('online', check);
    window.addEventListener('focus', check);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
