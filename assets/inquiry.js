/* ============================================================
   WorldPeople — 1초 간편 문의 / Quick inquiry (static, no backend)
   ------------------------------------------------------------
   A floating button + modal form that sends the message straight to
   pash1111111111@gmail.com through FormSubmit (https://formsubmit.co),
   which works on a static GitHub Pages site without any signup on our
   side. If the automatic send fails (offline, blocked, first-time
   activation pending), the same answer is offered as a prefilled
   mailto: link so nothing is ever lost.

   Usage on any page:
     <script src="https://worldpeople365.github.io/assets/inquiry.js" defer></script>
   Optional triggers anywhere in the page:
     <button data-wpq-open>1초 문의</button>
     <a data-wpq-open data-wpq-type="photo">증명사진 상담</a>
     <button data-wpq-open data-wpq-type="parcel">택배 문의</button>

   Public API (used by the photo-id page form):
     WPInquiry.open({type:'photo'})
     WPInquiry.submit(fields) -> Promise<{ok, message}>
     WPInquiry.mailto(fields) -> string
   ============================================================ */
(function () {
  'use strict';

  var ENDPOINT = 'https://formsubmit.co/ajax/pash1111111111@gmail.com';
  var MAIL = 'pash1111111111@gmail.com';
  var LANGS = ['ko', 'en', 'th', 'vi'];

  /* ---------- strings ---------- */
  var T = {
    ko: {
      fab: '1초 문의', fabSub: '빠른 상담', ctaPhoto: '1초 문의 · 상담 신청',
      title: '1초 간편 문의',
      subtitle: '이름과 연락처, 하실 말씀만 적으면 됩니다. 영업일 기준 1일 안에 이메일로 답장드립니다.',
      name: '이름', namePh: '예: Somchai / 김민수',
      email: '이메일', emailPh: '답장 받으실 이메일',
      phone: '전화 · LINE · Zalo ID (선택)', phonePh: '예: 010-1234-5678 / line: somchai',
      type: '문의 유형', message: '문의 내용', messagePh: '궁금한 점을 편하게 적어 주세요. 사진·서류는 답장 메일로 보내실 수 있습니다.',
      consent: '답변을 위해 이름·연락처·문의 내용을 수집·이용하고 이메일로 전달하는 데 동의합니다.',
      photoNote: '증명사진은 접수 후 답장 메일로 셀카 1~2장을 보내 주시면 됩니다.',
      spec: '사진 규격', backdrop: '배경색', receipt: '수령 방식',
      submit: '문의 보내기', sending: '보내는 중…',
      success: '문의가 접수되었습니다!\n영업일 기준 1일 안에 이메일로 답장드립니다.',
      fail: '자동 전송이 되지 않았습니다. 아래 버튼으로 이메일 앱에서 보내 주세요.',
      mailto: '이메일 앱으로 보내기', copy: '내용 복사', copied: '복사되었습니다',
      close: '닫기', required: '필수',
      typePhoto: 'AI 정장 증명사진', typeParcel: '택배 · 짐 보내기', typeProxy: '구매대행',
      typeVisa: '출입국 · 비자', typeOther: '홈페이지 · 기타',
      specResume: '이력서·구직 3.5×4.5cm', specVisa: '비자 3.5×4.5cm', specPassport: '여권 35×45mm', specOther: '기타(내용에 기재)',
      bgWhite: '흰색', bgBlue: '연파랑', bgGray: '연회색',
      rcDigital: '디지털 JPG만 (이메일)', rcPrint: '실물 인화 + 집으로 배송',
      byEmail: '이메일', byPhone: '전화·메신저'
    },
    en: {
      fab: 'Quick inquiry', fabSub: '1 second', ctaPhoto: 'Quick inquiry · ask for a quote',
      title: 'Quick inquiry',
      subtitle: 'Your name. How to reach you. What you need. We reply by email within one business day.',
      name: 'Your name', namePh: 'e.g. Somchai / Min-su',
      email: 'Email', emailPh: 'Where we send the answer',
      phone: 'Phone · LINE · Zalo ID (optional)', phonePh: 'e.g. +84 90 123 4567 / line: somchai',
      type: 'Topic', message: 'Your message', messagePh: 'Ask anything. You can send photos or documents by replying to our email.',
      consent: 'I agree that my name, contact and message are collected and sent by email to answer this inquiry.',
      photoNote: 'For an ID photo, reply to our answer email with 1–2 casual selfies.',
      spec: 'Photo size', backdrop: 'Backdrop', receipt: 'Delivery',
      submit: 'Send inquiry', sending: 'Sending…',
      success: 'Your inquiry has been received!\nWe answer by email within one business day.',
      fail: 'The automatic send did not go through. Please use the button below to send it from your email app.',
      mailto: 'Send from my email app', copy: 'Copy message', copied: 'Copied',
      close: 'Close', required: 'required',
      typePhoto: 'AI suit ID photo', typeParcel: 'Parcel · shipping', typeProxy: 'Buying service',
      typeVisa: 'Immigration · visa', typeOther: 'Website · other',
      specResume: 'Resume 3.5×4.5 cm', specVisa: 'Visa 3.5×4.5 cm', specPassport: 'Passport 35×45 mm', specOther: 'Other (write below)',
      bgWhite: 'White', bgBlue: 'Light blue', bgGray: 'Light gray',
      rcDigital: 'Digital JPG only (email)', rcPrint: 'Prints + home delivery',
      byEmail: 'Email', byPhone: 'Phone / messenger'
    },
    th: {
      fab: 'สอบถาม 1 วินาที', fabSub: 'ถามเร็ว', ctaPhoto: 'สอบถาม 1 วินาที · ขอใบเสนอราคา',
      title: 'สอบถามด่วน',
      subtitle: 'บอกชื่อ ช่องทางติดต่อ และเรื่องที่ต้องการ เราจะตอบกลับทางอีเมลภายใน 1 วันทำการ',
      name: 'ชื่อ', namePh: 'เช่น สมชาย',
      email: 'อีเมล', emailPh: 'อีเมลสำหรับรับคำตอบ',
      phone: 'โทรศัพท์ · LINE · Zalo (ไม่บังคับ)', phonePh: 'เช่น +66 81 234 5678 / line: somchai',
      type: 'ประเภทคำถาม', message: 'รายละเอียด', messagePh: 'พิมพ์คำถามได้เลย ส่งรูปหรือเอกสารมาทางอีเมลตอบกลับได้',
      consent: 'ยินยอมให้เก็บและใช้ชื่อ ช่องทางติดต่อ และข้อความนี้เพื่อตอบคำถาม และส่งทางอีเมล',
      photoNote: 'สำหรับรูปติดบัตร ส่งเซลฟี่ชุดธรรมดา 1–2 รูปมาทางอีเมลตอบกลับได้เลย',
      spec: 'ขนาดรูป', backdrop: 'สีพื้นหลัง', receipt: 'การรับสินค้า',
      submit: 'ส่งคำถาม', sending: 'กำลังส่ง…',
      success: 'ได้รับคำถามแล้ว!\nเราจะตอบกลับทางอีเมลภายใน 1 วันทำการ',
      fail: 'ส่งอัตโนมัติไม่สำเร็จ กรุณากดปุ่มด้านล่างเพื่อส่งจากแอปอีเมลของคุณ',
      mailto: 'เปิดแอปอีเมล', copy: 'คัดลอกข้อความ', copied: 'คัดลอกแล้ว',
      close: 'ปิด', required: 'จำเป็น',
      typePhoto: 'รูปติดบัตรชุดสูท AI', typeParcel: 'พัสดุ · ส่งของ', typeProxy: 'บริการซื้อของ',
      typeVisa: 'ตรวจคนเข้าเมือง · วีซ่า', typeOther: 'เว็บไซต์ · อื่น ๆ',
      specResume: 'เรซูเม่ 3.5×4.5 ซม.', specVisa: 'วีซ่า 3.5×4.5 ซม.', specPassport: 'หนังสือเดินทาง 35×45 มม.', specOther: 'อื่น ๆ (ระบุในข้อความ)',
      bgWhite: 'ขาว', bgBlue: 'ฟ้าอ่อน', bgGray: 'เทาอ่อน',
      rcDigital: 'ไฟล์ JPG ทางอีเมล', rcPrint: 'พิมพ์ 8 รูป + ส่งถึงบ้าน',
      byEmail: 'อีเมล', byPhone: 'โทรศัพท์ / เมสเซนเจอร์'
    },
    vi: {
      fab: 'Hỏi trong 1 giây', fabSub: 'Hỏi nhanh', ctaPhoto: 'Hỏi trong 1 giây · nhận báo giá',
      title: 'Hỏi nhanh',
      subtitle: 'Chỉ cần tên, cách liên hệ và điều bạn cần. Chúng tôi trả lời qua email trong 1 ngày làm việc.',
      name: 'Họ tên', namePh: 'Ví dụ: Somchai / Minh',
      email: 'Email', emailPh: 'Email nhận câu trả lời',
      phone: 'Điện thoại · LINE · Zalo (không bắt buộc)', phonePh: 'Ví dụ: +84 90 123 4567 / line: somchai',
      type: 'Loại câu hỏi', message: 'Nội dung', messagePh: 'Hỏi bất cứ điều gì. Bạn có thể gửi ảnh, giấy tờ qua email trả lời.',
      consent: 'Tôi đồng ý cho thu thập và sử dụng tên, cách liên hệ và nội dung này để trả lời, gửi qua email.',
      photoNote: 'Với ảnh thẻ, hãy trả lời email của chúng tôi kèm 1–2 ảnh selfie thường.',
      spec: 'Kích thước ảnh', backdrop: 'Màu nền', receipt: 'Cách nhận',
      submit: 'Gửi câu hỏi', sending: 'Đang gửi…',
      success: 'Đã nhận câu hỏi của bạn!\nChúng tôi sẽ trả lời qua email trong 1 ngày làm việc.',
      fail: 'Gửi tự động chưa thành công. Vui lòng dùng nút bên dưới để gửi từ ứng dụng email.',
      mailto: 'Mở ứng dụng email', copy: 'Sao chép nội dung', copied: 'Đã sao chép',
      close: 'Đóng', required: 'bắt buộc',
      typePhoto: 'Ảnh thẻ mặc vest AI', typeParcel: 'Gửi hàng', typeProxy: 'Mua hộ',
      typeVisa: 'Xuất nhập cảnh · visa', typeOther: 'Website · khác',
      specResume: 'CV 3.5×4.5 cm', specVisa: 'Visa 3.5×4.5 cm', specPassport: 'Hộ chiếu 35×45 mm', specOther: 'Khác (ghi bên dưới)',
      bgWhite: 'Trắng', bgBlue: 'Xanh nhạt', bgGray: 'Xám nhạt',
      rcDigital: 'Chỉ file JPG (email)', rcPrint: 'In 8 ảnh + giao tận nhà',
      byEmail: 'Email', byPhone: 'Điện thoại / messenger'
    }
  };

  var TYPE_LABEL = {
    ko: { photo: 'AI 정장 증명사진', parcel: '택배 · 짐 보내기', proxy: '구매대행', visa: '출입국 · 비자', other: '홈페이지 · 기타' },
    en: { photo: 'AI suit ID photo', parcel: 'Parcel / shipping', proxy: 'Buying service', visa: 'Immigration / visa', other: 'Website / other' },
    th: { photo: 'รูปติดบัตรชุดสูท AI', parcel: 'พัสดุ / ส่งของ', proxy: 'บริการซื้อของ', visa: 'ตรวจคนเข้าเมือง / วีซ่า', other: 'เว็บไซต์ / อื่น ๆ' },
    vi: { photo: 'Ảnh thẻ mặc vest AI', parcel: 'Gửi hàng', proxy: 'Mua hộ', visa: 'Xuất nhập cảnh / visa', other: 'Website / khác' }
  };

  /* ---------- language ---------- */
  function initialLang() {
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q && LANGS.indexOf(q) > -1) return q;
      var saved = localStorage.getItem('wpq-lang');
      if (saved && LANGS.indexOf(saved) > -1) return saved;
    } catch (e) {}
    var h = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    if (h.indexOf('th') === 0) return 'th';
    if (h.indexOf('vi') === 0) return 'vi';
    if (h.indexOf('ko') === 0) return 'ko';
    return 'en';
  }
  var lang = initialLang();
  var userPicked = false;   // true once a visitor or the page chose a language explicitly
  function t() { return T[lang]; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- styles (injected, so any page/app can use the widget) ---------- */
  var CSS = ''
    + ':root{--wpq-coral:#1C2321;--wpq-coral-d:#0E1211;--wpq-ink:#121615;--wpq-line:#DDE2E0;--wpq-cream:#FFFFFF;--wpq-cream2:#F4F6F4;--wpq-muted:#57605D}'
    + '.wpq-fab{position:fixed;right:20px;bottom:20px;z-index:2147483000;display:inline-flex;align-items:center;gap:10px;'
    + 'padding:13px 20px 13px 15px;border:0;border-radius:999px;background:linear-gradient(135deg,#3A4642,#0E1211);color:#fff;'
    + 'font:700 14px/1.2 "Manrope","Noto Sans KR","Noto Sans Thai",system-ui,sans-serif;cursor:pointer;'
    + 'box-shadow:0 16px 34px -14px rgba(12,18,16,.65),0 2px 0 rgba(255,255,255,.18) inset;'
    + '-webkit-tap-highlight-color:transparent;transition:transform .2s,box-shadow .2s,opacity .25s}'
    + '.wpq-fab.wpq-fab-off{opacity:0;pointer-events:none;transform:translateY(10px)}'
    + '.wpq-fab:hover{transform:translateY(-2px);box-shadow:0 20px 40px -14px rgba(12,18,16,.75)}'
    + '.wpq-fab:focus-visible{outline:3px solid #121615;outline-offset:3px}'
    + '.wpq-fab .wpq-ic{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;'
    + 'background:rgba(255,255,255,.22);font-size:14px;line-height:1}'
    + '.wpq-fab .wpq-sub{display:block;font-size:10.5px;font-weight:600;opacity:.92;letter-spacing:.02em}'
    + '.wpq-fab .wpq-txt{display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left}'
    + '@media (max-width:600px){.wpq-fab{right:12px;bottom:calc(12px + env(safe-area-inset-bottom));padding:12px 18px 12px 13px;font-size:15px;min-height:48px}'
    + '.wpq-fab .wpq-sub{display:none}}'
    + '.wpq-veil{position:fixed;inset:0;z-index:2147483100;background:rgba(12,16,15,.52);-webkit-backdrop-filter:blur(3px);'
    + 'backdrop-filter:blur(3px);display:flex;align-items:flex-end;justify-content:center;padding:0;opacity:0;pointer-events:none;transition:opacity .22s}'
    + '.wpq-veil[data-open="1"]{opacity:1;pointer-events:auto}'
    + '@media (min-width:641px){.wpq-veil{align-items:center;padding:24px}}'
    + '.wpq-card{width:100%;max-width:560px;max-height:94vh;overflow-y:auto;background:var(--wpq-cream);border:1px solid var(--wpq-line);'
    + 'border-radius:22px;box-shadow:0 40px 90px -30px rgba(12,18,16,.55);transform:translateY(14px);transition:transform .22s;'
    + 'font:400 15px/1.7 "Manrope","Noto Sans KR","Noto Sans Thai",system-ui,sans-serif;color:var(--wpq-ink)}'
    + '.wpq-veil[data-open="1"] .wpq-card{transform:none}'
    + '.wpq-head{display:flex;align-items:flex-start;gap:12px;padding:18px 20px 0 22px}'
    + '.wpq-head h2{margin:0;font-size:20px;line-height:1.35;font-weight:800;letter-spacing:-.02em}'
    + '.wpq-head p{margin:4px 0 0;font-size:13.5px;line-height:1.6;color:var(--wpq-muted)}'
    + '.wpq-head .wpq-x{margin-left:auto;flex:none;width:34px;height:34px;border-radius:50%;border:1px solid var(--wpq-line);'
    + 'background:#fff;color:#4B5551;font-size:18px;line-height:1;cursor:pointer}'
    + '.wpq-head .wpq-x:hover{background:var(--wpq-cream2)}'
    + '.wpq-langs{display:flex;gap:5px;padding:12px 22px 0;flex-wrap:wrap}'
    + '.wpq-langs button{font:700 11.5px/1 inherit;font-family:inherit;padding:6px 11px;border-radius:999px;border:1px solid var(--wpq-line);'
    + 'background:#fff;color:var(--wpq-muted);cursor:pointer}'
    + '.wpq-langs button[aria-pressed="true"]{background:var(--wpq-ink);border-color:var(--wpq-ink);color:#fff}'
    + '.wpq-body{padding:14px 22px 22px}'
    + '.wpq-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}'
    + '@media (max-width:520px){.wpq-row{grid-template-columns:1fr}}'
    + '.wpq-f{margin:0 0 10px;display:flex;flex-direction:column;gap:5px}'
    + '.wpq-f label{font-size:13.5px;font-weight:800;letter-spacing:.01em;color:#333B39}'
    + '.wpq-f label .wpq-req{color:var(--wpq-coral-d)}'
    + '.wpq-f input,.wpq-f select,.wpq-f textarea{font:inherit;font-size:14.5px;color:var(--wpq-ink);background:#fff;'
    + 'border:1px solid #CBD4D0;border-radius:12px;padding:11px 13px;width:100%;box-sizing:border-box}'
    + '.wpq-f textarea{min-height:96px;resize:vertical;line-height:1.6}'
    + '.wpq-f input:focus,.wpq-f select:focus,.wpq-f textarea:focus{outline:2px solid var(--wpq-coral);outline-offset:1px;border-color:var(--wpq-coral)}'
    + '.wpq-photo{display:none;background:#fff;border:1px dashed #DDE2E0;border-radius:14px;padding:12px 13px 4px;margin:2px 0 10px}'
    + '.wpq-photo[data-on="1"]{display:block}'
    + '.wpq-photo .wpq-note{margin:0 0 8px;font-size:11.5px;line-height:1.55;color:var(--wpq-muted)}'
    + '.wpq-consent{display:flex;gap:9px;align-items:flex-start;margin:4px 0 12px;font-size:12px;line-height:1.6;color:#4B5551}'
    + '.wpq-consent input{width:18px;height:18px;margin:2px 0 0;flex:none;accent-color:var(--wpq-coral)}'
    + '.wpq-consent a{color:var(--wpq-coral-d)}'
    + '.wpq-actions{display:flex;flex-wrap:wrap;gap:9px;align-items:center}'
    + '.wpq-send{font:800 14.5px/1 inherit;font-family:inherit;flex:1 1 180px;padding:14px 20px;border:0;border-radius:999px;'
    + 'background:var(--wpq-coral);color:#fff;cursor:pointer;box-shadow:0 14px 28px -16px rgba(28,35,33,.55)}'
    + '.wpq-send:hover{background:var(--wpq-coral-d)}'
    + '.wpq-send[disabled]{opacity:.6;cursor:progress}'
    + '.wpq-alt{font:700 12.5px/1 inherit;font-family:inherit;padding:12px 15px;border-radius:999px;border:1px solid var(--wpq-line);'
    + 'background:#fff;color:var(--wpq-ink);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px}'
    + '.wpq-alt:hover{background:var(--wpq-cream2)}'
    + '.wpq-msg{margin:12px 0 0;padding:12px 14px;border-radius:12px;font-size:13.5px;line-height:1.65;white-space:pre-line;display:none}'
    + '.wpq-msg[data-kind="ok"]{display:block;background:#F1F6EA;border:1px solid #D5E1C6;color:#3F5600}'
    + '.wpq-msg[data-kind="err"]{display:block;background:#FCEDEA;border:1px solid #F0D0CA;color:#9A3427}'
    + '.wpq-msg[data-kind="info"]{display:block;background:#F6F8F4;border:1px solid #DDE2E0;color:#4B5551}'
    + '@media (max-width:600px){.wpq-card{border-radius:22px 22px 0 0}.wpq-head{padding:18px 18px 0 20px}.wpq-head h2{font-size:22px}.wpq-langs{padding:12px 18px 0}.wpq-langs button{font-size:13.5px;padding:8px 13px}.wpq-body{padding:14px 18px calc(20px + env(safe-area-inset-bottom))}.wpq-f label{font-size:14.5px}.wpq-f input,.wpq-f select,.wpq-f textarea{font-size:17px;min-height:48px}.wpq-consent{font-size:14px}.wpq-send{min-height:52px;font-size:17px}.wpq-alt{min-height:48px;font-size:15px}.wpq-msg{font-size:15px}.wpq-head .wpq-x{width:44px;height:44px}.wpq-langs button{min-height:40px}}'
    + 'body.wpq-lock{overflow:hidden}'
    + '@media (prefers-reduced-motion:reduce){.wpq-veil,.wpq-card,.wpq-fab{transition:none!important}}';

  function injectCSS() {
    if (document.getElementById('wpq-style')) return;
    var s = document.createElement('style');
    s.id = 'wpq-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------- DOM ---------- */
  var built = false, fab, veil, card, form, msgBox, sendBtn, typeSel, photoBox, lastFocus;

  function build() {
    if (built) return;
    injectCSS();
    built = true;

    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'wpq-fab';
    fab.setAttribute('data-wpq-fab', '');
    fab.setAttribute('aria-haspopup', 'dialog');
    fab.innerHTML = '<span class="wpq-ic" aria-hidden="true">✉</span><span class="wpq-txt"><span data-wpq-t="fab"></span><span class="wpq-sub" data-wpq-t="fabSub"></span></span>';
    fab.addEventListener('click', function () { open({}); });
    document.body.appendChild(fab);
    /* phone: keep the floating button off the first screen so it never covers the hero CTA */
    if (window.matchMedia && window.matchMedia('(max-width:600px)').matches) {
      var wpqOnScroll = function () { fab.classList.toggle('wpq-fab-off', (window.scrollY || window.pageYOffset || 0) < 260); };
      window.addEventListener('scroll', wpqOnScroll, { passive: true });
      wpqOnScroll();
    }

    veil = document.createElement('div');
    veil.className = 'wpq-veil';
    veil.setAttribute('data-open', '0');
    veil.innerHTML = ''
      + '<div class="wpq-card" role="dialog" aria-modal="true" aria-labelledby="wpq-title">'
      + '  <div class="wpq-head">'
      + '    <div><h2 id="wpq-title" data-wpq-t="title"></h2><p data-wpq-t="subtitle"></p></div>'
      + '    <button type="button" class="wpq-x" data-wpq-close aria-label="Close">×</button>'
      + '  </div>'
      + '  <div class="wpq-langs" role="group" aria-label="Language">'
      +      LANGS.map(function (l) { return '<button type="button" data-wpq-lang="' + l + '">' + l.toUpperCase() + '</button>'; }).join('')
      + '  </div>'
      + '  <div class="wpq-body">'
      + '    <form novalidate>'
      + '      <div class="wpq-row">'
      + '        <div class="wpq-f"><label for="wpq-name"><span data-wpq-t="name"></span> <span class="wpq-req">*</span></label>'
      + '          <input id="wpq-name" name="name" type="text" autocomplete="name" required data-wpq-ph="namePh"></div>'
      + '        <div class="wpq-f"><label for="wpq-email"><span data-wpq-t="email"></span> <span class="wpq-req">*</span></label>'
      + '          <input id="wpq-email" name="email" type="email" inputmode="email" autocomplete="email" required data-wpq-ph="emailPh"></div>'
      + '      </div>'
      + '      <div class="wpq-row">'
      + '        <div class="wpq-f"><label for="wpq-phone" data-wpq-t="phone"></label>'
      + '          <input id="wpq-phone" name="phone" type="text" data-wpq-ph="phonePh"></div>'
      + '        <div class="wpq-f"><label for="wpq-type" data-wpq-t="type"></label>'
      + '          <select id="wpq-type" name="inquiry_type">'
      + '            <option value="photo" data-wpq-t="typePhoto"></option>'
      + '            <option value="parcel" data-wpq-t="typeParcel"></option>'
      + '            <option value="proxy" data-wpq-t="typeProxy"></option>'
      + '            <option value="visa" data-wpq-t="typeVisa"></option>'
      + '            <option value="other" selected data-wpq-t="typeOther"></option>'
      + '          </select></div>'
      + '      </div>'
      + '      <div class="wpq-photo" data-wpq-photo>'
      + '        <p class="wpq-note" data-wpq-t="photoNote"></p>'
      + '        <div class="wpq-row">'
      + '          <div class="wpq-f"><label for="wpq-spec" data-wpq-t="spec"></label>'
      + '            <select id="wpq-spec" name="photo_spec">'
      + '              <option value="resume" data-wpq-t="specResume"></option>'
      + '              <option value="visa" data-wpq-t="specVisa"></option>'
      + '              <option value="passport" data-wpq-t="specPassport"></option>'
      + '              <option value="other" data-wpq-t="specOther"></option>'
      + '            </select></div>'
      + '          <div class="wpq-f"><label for="wpq-bg" data-wpq-t="backdrop"></label>'
      + '            <select id="wpq-bg" name="backdrop">'
      + '              <option value="white" data-wpq-t="bgWhite"></option>'
      + '              <option value="blue" data-wpq-t="bgBlue"></option>'
      + '              <option value="gray" data-wpq-t="bgGray"></option>'
      + '            </select></div>'
      + '        </div>'
      + '        <div class="wpq-f"><label for="wpq-rc" data-wpq-t="receipt"></label>'
      + '          <select id="wpq-rc" name="delivery">'
      + '            <option value="digital" data-wpq-t="rcDigital"></option>'
      + '            <option value="print" data-wpq-t="rcPrint"></option>'
      + '          </select></div>'
      + '      </div>'
      + '      <div class="wpq-f"><label for="wpq-message"><span data-wpq-t="message"></span> <span class="wpq-req">*</span></label>'
      + '        <textarea id="wpq-message" name="message" required data-wpq-ph="messagePh"></textarea></div>'
      + '      <label class="wpq-consent"><input id="wpq-consent" type="checkbox" name="consent" required>'
      + '        <span><span data-wpq-t="consent"></span> <a href="https://worldpeople365.github.io/privacy/" target="_blank" rel="noopener">Privacy</a></span></label>'
      + '      <div class="wpq-actions">'
      + '        <button type="submit" class="wpq-send" data-wpq-send data-wpq-t="submit"></button>'
      + '        <a class="wpq-alt" data-wpq-mailto href="#" data-wpq-t="mailto"></a>'
      + '      </div>'
      + '      <div class="wpq-msg" role="status" aria-live="polite"></div>'
      + '    </form>'
      + '  </div>'
      + '</div>';
    document.body.appendChild(veil);

    card = veil.querySelector('.wpq-card');
    form = veil.querySelector('form');
    msgBox = veil.querySelector('.wpq-msg');
    sendBtn = veil.querySelector('[data-wpq-send]');
    typeSel = veil.querySelector('#wpq-type');
    photoBox = veil.querySelector('[data-wpq-photo]');

    veil.addEventListener('click', function (e) { if (e.target === veil) close(); });
    veil.querySelector('[data-wpq-close]').addEventListener('click', close);
    veil.querySelectorAll('[data-wpq-lang]').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.getAttribute('data-wpq-lang')); });
    });
    typeSel.addEventListener('change', syncPhotoBox);
    form.addEventListener('submit', function (e) { e.preventDefault(); doSubmit(); });
    veil.querySelector('[data-wpq-mailto]').addEventListener('click', function (e) {
      if (this.getAttribute('href') === '#') { e.preventDefault(); setMsg('err', t().mailto + ' →'); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && veil.getAttribute('data-open') === '1') close();
    });
    applyLang();
  }

  function applyLang() {
    // modal strings + any page element marked data-wpq-t / data-wpq-ph
    document.querySelectorAll('[data-wpq-t]').forEach(function (el) {
      var k = el.getAttribute('data-wpq-t');
      if (T[lang][k] != null) el.textContent = T[lang][k];
    });
    document.querySelectorAll('[data-wpq-ph]').forEach(function (el) {
      el.setAttribute('placeholder', T[lang][el.getAttribute('data-wpq-ph')] || '');
    });
    veil.querySelectorAll('[data-wpq-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-wpq-lang') === lang ? 'true' : 'false');
    });
    var f = fab.querySelector('[data-wpq-t="fab"]'), fs = fab.querySelector('[data-wpq-t="fabSub"]');
    if (f) f.textContent = t().fab;
    if (fs) fs.textContent = t().fabSub;
    fab.setAttribute('aria-label', t().fab);
    veil.querySelector('[data-wpq-close]').setAttribute('aria-label', t().close);
    document.documentElement.setAttribute('data-wpq-lang', lang);
    if (userPicked) { try { localStorage.setItem('wpq-lang', lang); } catch (e) {} }
    updateMailto();
  }

  function setLang(l, opts) {
    if (LANGS.indexOf(l) < 0) return;
    lang = l;
    if (!(opts && opts.silent)) userPicked = true;
    if (!built) return;
    applyLang();
  }

  function syncPhotoBox() {
    photoBox.setAttribute('data-on', typeSel.value === 'photo' ? '1' : '0');
  }

  function setMsg(kind, text) {
    msgBox.setAttribute('data-kind', kind);
    msgBox.textContent = text;
  }

  function clearMsg() {
    msgBox.removeAttribute('data-kind');
    msgBox.textContent = '';
  }

  /* ---------- open / close ---------- */
  function open(opts) {
    build();
    // follow the page's own language until someone chooses one explicitly
    if (!userPicked) {
      var auto = initialLang();
      if (auto !== lang) { lang = auto; applyLang(); }
    }
    opts = opts || {};
    clearMsg();
    lastFocus = document.activeElement;
    if (opts.type) typeSel.value = opts.type;
    syncPhotoBox();
    veil.setAttribute('data-open', '1');
    document.body.classList.add('wpq-lock');
    setTimeout(function () {
      var first = veil.querySelector('#wpq-name');
      if (first) first.focus();
    }, 60);
  }

  function close() {
    if (!built) return;
    veil.setAttribute('data-open', '0');
    document.body.classList.remove('wpq-lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------- payload ---------- */
  function readForm() {
    var f = {
      name: form.querySelector('#wpq-name').value.trim(),
      email: form.querySelector('#wpq-email').value.trim(),
      phone: form.querySelector('#wpq-phone').value.trim(),
      type: typeSel.value,
      message: form.querySelector('#wpq-message').value.trim(),
      lang: lang
    };
    if (f.type === 'photo') {
      var sp = form.querySelector('#wpq-spec'), bg = form.querySelector('#wpq-bg'), rc = form.querySelector('#wpq-rc');
      f.photo_spec = sp.options[sp.selectedIndex].textContent;
      f.backdrop = bg.options[bg.selectedIndex].textContent;
      f.delivery = rc.options[rc.selectedIndex].textContent;
    }
    return f;
  }

  function bodyText(f) {
    var typeName = (TYPE_LABEL[lang] && TYPE_LABEL[lang][f.type]) || f.type || '';
    var lines = [];
    lines.push('[' + (typeName || 'Inquiry') + ']');
    lines.push('Name: ' + (f.name || ''));
    lines.push('Email: ' + (f.email || ''));
    if (f.phone) lines.push('Phone / LINE / Zalo: ' + f.phone);
    if (f.photo_spec) lines.push('Photo size: ' + f.photo_spec);
    if (f.backdrop) lines.push('Backdrop: ' + f.backdrop);
    if (f.delivery) lines.push('Delivery: ' + f.delivery);
    lines.push('');
    lines.push(f.message || '');
    lines.push('');
    lines.push('— WorldPeople quick inquiry (' + lang + ')');
    return lines.join('\n');
  }

  function mailtoHref(f) {
    var typeName = (TYPE_LABEL[lang] && TYPE_LABEL[lang][f.type]) || f.type || '';
    var subject = '[' + typeName + '] ' + (f.name || 'WorldPeople inquiry');
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyText(f));
  }

  function updateMailto() {
    if (!built) return;
    var a = veil.querySelector('[data-wpq-mailto]');
    var f = readForm();
    a.setAttribute('href', f.name || f.message ? mailtoHref(f) : '#');
  }

  /* ---------- sending ---------- */
  function submitFields(fields) {
    var f = fields || {};
    var typeName = (TYPE_LABEL[lang] && TYPE_LABEL[lang][f.type]) || f.type || '';
    var payload = {
      name: f.name || '',
      email: f.email || '',
      phone: f.phone || '',
      inquiry_type: typeName,
      message: f.message || '',
      page: location.href,
      language: lang,
      _subject: '[WorldPeople] ' + (typeName || 'Inquiry') + ' — ' + (f.name || ''),
      _replyto: f.email || '',
      _template: 'table',
      _captcha: 'false',
      _honey: ''
    };
    if (f.photo_spec) payload.photo_size = f.photo_spec;
    if (f.backdrop) payload.backdrop = f.backdrop;
    if (f.delivery) payload.delivery = f.delivery;

    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        // FormSubmit answers {"success":"true"} once the address is activated;
        // anything else (activation pending, quota, blocked) falls back to mailto.
        var ok = r.ok && (j.success === true || j.success === 'true' || j.success === 'success');
        return { ok: !!ok, status: r.status, raw: j };
      });
    }).catch(function (err) {
      return { ok: false, status: 0, error: String(err) };
    });
  }

  function doSubmit() {
    var f = readForm();
    if (!form.querySelector('#wpq-name').value.trim()) { form.querySelector('#wpq-name').focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) { form.querySelector('#wpq-email').focus(); setMsg('err', t().email + ' ✕'); return; }
    if (!f.message) { form.querySelector('#wpq-message').focus(); return; }
    if (!form.querySelector('#wpq-consent').checked) { setMsg('err', t().consent); return; }

    sendBtn.disabled = true;
    var label = sendBtn.textContent;
    sendBtn.textContent = t().sending;
    clearMsg();
    submitFields(f).then(function (res) {
      sendBtn.disabled = false;
      sendBtn.textContent = label;
      if (res.ok) {
        setMsg('ok', t().success);
        form.querySelector('[data-wpq-mailto]').setAttribute('href', mailtoHref(f));
        try { form.reset(); } catch (e) {}
        typeSel.value = 'other';
        syncPhotoBox();
      } else {
        setMsg('err', t().fail);
        var a = form.querySelector('[data-wpq-mailto]');
        a.setAttribute('href', mailtoHref(f));
      }
    });
  }

  function boot() {
    build();
    document.addEventListener('click', function (e) {
      var el = e.target.closest && e.target.closest('[data-wpq-open]');
      if (!el) return;
      e.preventDefault();
      open({ type: el.getAttribute('data-wpq-type') || '' });
    });
    // keep the mailto fallback in sync while typing
    if (form) form.addEventListener('input', updateMailto);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.WPInquiry = {
    open: open,
    close: close,
    submit: submitFields,
    mailto: function (f) { return mailtoHref(f || {}); },
    lang: function (l, opts) { if (l) setLang(l, opts); return lang; },
    strings: function () { return t(); }
  };
})();
