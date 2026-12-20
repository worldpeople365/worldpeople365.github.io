/* WorldPeople — home language switch (2026-12-20)
   The first screen (hero + life-service tiles + studio/guide headings) speaks
   한국어 · English · ไทย · Tiếng Việt. Choosing a language also stores it in
   localStorage('wp-lang'), the key the /life/ pages read, so 구매대행 and 택배
   open in the same language. */
(function () {
  'use strict';

  var LANGS = ['ko', 'en', 'th', 'vi'];

  var T = {
    'kicker': {
      ko: '한국 생활 대행 · 외국인 손님 환영',
      en: 'Korea life service · foreigners welcome',
      th: 'บริการช่วยเหลือชีวิตในเกาหลี · ชาวต่างชาติยินดีต้อนรับ',
      vi: 'Dịch vụ đời sống tại Hàn · Chào mừng người nước ngoài'
    },
    'h1': {
      ko: '사진만 보내면, <span class="hl">다 해 드려요.</span>',
      en: 'Just send a photo. <span class="hl">We do the rest.</span>',
      th: 'ส่งแค่รูป <span class="hl">เราจัดการให้</span>',
      vi: 'Chỉ cần gửi ảnh, <span class="hl">chúng tôi làm hết.</span>'
    },
    'sub': {
      ko: '한국 쇼핑몰 구매대행과 편의점 택배 예약 — 한글 입력 없이 사진 몇 장이면 끝. 가격은 미리 숫자로 알려 드려요.',
      en: 'Buy-for-me from Korean online shops and parcel booking at convenience stores — no Korean keyboard needed. Exact price first.',
      th: 'ฝากซื้อของจากเว็บช้อปปิ้งเกาหลี และจองส่งพัสดุที่ร้านสะดวกซื้อ — ไม่ต้องพิมพ์ภาษาเกาหลี ส่งแค่ไม่กี่รูปก็เสร็จ ราคาบอกเป็นตัวเลขก่อนทุกครั้ง',
      vi: 'Mua hộ hàng trên trang mua sắm Hàn Quốc và gửi bưu kiện tại cửa hàng tiện lợi — không cần gõ tiếng Hàn. Giá báo rõ trước.'
    },

    /* ---- card 1 : 구매대행 ---- */
    'buy.tag': {
      ko: '온라인 쇼핑 · 선불폰 충전',
      en: 'Shopping · Phone top-up',
      th: 'ช้อปปิ้งออนไลน์ · เติมเงินมือถือ',
      vi: 'Mua sắm · Nạp điện thoại'
    },
    'buy.title': { ko: '구매대행', en: 'Buy for me', th: 'ฝากซื้อของ', vi: 'Mua hộ' },
    'buy.price': { ko: '건당 2,000원', en: '₩2,000 per item', th: 'ชิ้นละ 2,000 วอน', vi: '2.000 won / món' },
    'buy.priceSub': {
      ko: '상품가 3만 원 이상이면 무료 · 배송비는 실제 금액 그대로',
      en: 'Free when the item is ₩30,000 or more · delivery at actual cost',
      th: 'ฟรีเมื่อสินค้า 30,000 วอนขึ้นไป · ค่าส่งคิดตามจริง',
      vi: 'Miễn phí khi hàng từ 30.000 won · phí giao hàng theo thực tế'
    },
    'buy.p1': {
      ko: '사진만 보내면 OK — 사고 싶은 물건 사진, 받는 분 이름·전화번호·주소',
      en: "Just send a photo — the item, the receiver's name, phone number and Korean address",
      th: 'ส่งแค่รูปก็พอ — รูปสินค้า ชื่อผู้รับ เบอร์โทร และที่อยู่เกาหลี',
      vi: 'Chỉ cần gửi ảnh — ảnh món hàng, tên người nhận, số điện thoại và địa chỉ tại Hàn'
    },
    'buy.p2': {
      ko: '저희가 대신 주문하고, 받는 분 집 앞까지 보내 드려요',
      en: "We order it for you and deliver to the receiver's door",
      th: 'เราสั่งซื้อแทนและส่งถึงหน้าบ้านผู้รับให้',
      vi: 'Chúng tôi đặt hàng giúp và giao đến tận cửa nhà người nhận'
    },
    'buy.p3': {
      ko: '선불폰 충전도 정가 그대로 · 수수료 0원',
      en: 'Prepaid phone top-up at list price · 0 fee',
      th: 'เติมเงินมือถือราคาตามจริง · ไม่มีค่าธรรมเนียม',
      vi: 'Nạp tiền điện thoại trả trước đúng giá · phí 0 won'
    },
    'buy.cta': { ko: '구매대행 신청하기', en: 'Order buy-for-me', th: 'สมัครฝากซื้อ', vi: 'Đặt mua hộ' },
    'buy.more': { ko: '요금과 순서 보기', en: 'Prices & steps', th: 'ดูราคาและขั้นตอน', vi: 'Xem giá và quy trình' },

    /* ---- card 2 : 편의점 택배 ---- */
    'parcel.tag': { ko: '이마트24 · 세븐일레븐', en: 'Emart24 · 7-Eleven', th: 'Emart24 · 7-Eleven', vi: 'Emart24 · 7-Eleven' },
    'parcel.title': {
      ko: '편의점 택배',
      en: 'Convenience store parcel',
      th: 'ส่งพัสดุร้านสะดวกซื้อ',
      vi: 'Gửi bưu kiện tiện lợi'
    },
    'parcel.price': { ko: '전국 7,000원', en: '₩7,000 nationwide', th: 'ทั่วประเทศ 7,000 วอน', vi: '7.000 won toàn quốc' },
    'parcel.priceSub': {
      ko: '정찰제 · 제주·도서산간 10,000원 · 택배비 포함',
      en: 'Flat rate · Jeju & islands ₩10,000 · delivery included',
      th: 'ราคาเดียวทั้งประเทศ · เชจู/เกาะ 10,000 วอน · รวมค่าส่ง',
      vi: 'Giá cố định · Jeju/hải đảo 10.000 won · đã gồm phí gửi'
    },
    'parcel.p1': {
      ko: '사진만 보내면 OK — 보내는 분·받는 분 이름, 전화번호, 주소',
      en: 'Just send photos — sender & receiver names, phone numbers and Korean address',
      th: 'ส่งแค่รูปก็พอ — ชื่อผู้ส่ง-ผู้รับ เบอร์โทร และที่อยู่เกาหลี',
      vi: 'Chỉ cần gửi ảnh — tên người gửi, người nhận, số điện thoại và địa chỉ tại Hàn'
    },
    'parcel.p2': {
      ko: '예약번호(바코드)를 보내 드려요 — 매장 기기에 번호만 누르면 끝',
      en: "We send your booking number (barcode) — type it on the store kiosk and you're done",
      th: 'เราส่งเลขจอง (บาร์โค้ด) ให้ — ที่ร้านกดเลขจองก็เสร็จ',
      vi: 'Chúng tôi gửi mã đặt chỗ (mã vạch) — ra cửa hàng bấm số là xong'
    },
    'parcel.p3': {
      ko: '한글 자판·회원가입 없이 · 20kg 이하',
      en: 'No Korean keyboard, no sign-up · up to 20 kg',
      th: 'ไม่ต้องพิมพ์ภาษาเกาหลี ไม่ต้องสมัครสมาชิก · ไม่เกิน 20 กก.',
      vi: 'Không cần gõ tiếng Hàn, không cần đăng ký · dưới 20 kg'
    },
    'parcel.cta': { ko: '택배 예약 신청하기', en: 'Book a parcel', th: 'จองส่งพัสดุ', vi: 'Đặt gửi bưu kiện' },
    'parcel.more': { ko: '가격과 매장 순서', en: 'Prices & store steps', th: 'ดูราคาและขั้นตอนที่ร้าน', vi: 'Xem giá và các bước tại cửa hàng' },

    'note': {
      ko: '결제는 계좌이체만 · 접수 사진은 예약번호(주문 확인)를 보낸 뒤 7일 안에 파기 · 100만 원 이상 주문·10건 이상은 본인 확인 후 진행 · 11개 언어 지원 (한국어 · English · ไทย · Tiếng Việt 외 7개)',
      en: 'Bank transfer only · Photos deleted within 7 days after we send your booking number or order confirmation · Orders over ₩1,000,000 or 10+ parcels are approved after ID check · 11 languages (한국어 · English · ไทย · Tiếng Việt + 7 more)',
      th: 'ชำระโดยโอนเงินเท่านั้น · ลบรูปภายใน 7 วันหลังส่งเลขจอง/ยืนยันออเดอร์ · ออเดอร์เกิน 1,000,000 วอน หรือ 10 ชิ้นขึ้นไป ตรวจสอบตัวตนก่อนอนุมัติ · รองรับ 11 ภาษา (한국어 · English · ไทย · Tiếng Việt และอีก 7 ภาษา)',
      vi: 'Chỉ thanh toán bằng chuyển khoản · Ảnh được xoá trong vòng 7 ngày sau khi gửi mã đặt chỗ/xác nhận đơn · Đơn trên 1.000.000 won hoặc từ 10 kiện được duyệt sau khi xác minh · 11 ngôn ngữ (한국어 · English · ไทย · Tiếng Việt và 7 ngôn ngữ khác)'
    },

    /* ---- 2×2 life services ---- */
    'svc.kicker': { ko: '한국 생활 한곳에', en: 'All in one place', th: 'รวมไว้ที่เดียว', vi: 'Tất cả trong một' },
    'svc.title': { ko: '이것도 다 해 드려요', en: 'More we do for you', th: 'เราดูแลเรื่องนี้ให้ด้วย', vi: 'Những việc chúng tôi làm thêm cho bạn' },
    'svc.sub': {
      ko: '스토어, 유학·정착, 출입국 예약, 교통·숙소까지 — 필요할 때 바로 눌러 보세요.',
      en: 'Store, study & settle, immigration visit booking and travel — tap what you need.',
      th: 'ร้านค้า เรียนต่อ-ตั้งถิ่นฐาน จองคิวตรวจคนเข้าเมือง เดินทาง-ที่พัก — แตะสิ่งที่ต้องการได้เลย',
      vi: 'Cửa hàng, du học & định cư, đặt lịch xuất nhập cảnh, di chuyển & lưu trú — bấm vào thứ bạn cần.'
    },
    'svc.store.t': { ko: '월드피플 스토어', en: 'WorldPeople Store', th: 'ร้านค้า WorldPeople', vi: 'Cửa hàng WorldPeople' },
    'svc.store.d': {
      ko: '한국 식료품 · 할랄 · 아시아마트 · 생활용품 · 뷰티 · 침구 · 주방',
      en: 'Korean groceries · Halal · Asian mart · household · beauty · bedding · kitchen',
      th: 'อาหารเกาหลี · ฮาลาล · เอเชียมาร์ท · ของใช้ในบ้าน · ความงาม · เครื่องนอน · ห้องครัว',
      vi: 'Thực phẩm Hàn · Halal · chợ châu Á · đồ gia dụng · mỹ phẩm · chăn ga · nhà bếp'
    },
    'svc.store.go': { ko: '스토어 둘러보기', en: 'Browse the store', th: 'เข้าชมร้านค้า', vi: 'Xem cửa hàng' },

    'svc.study.t': { ko: '유학 · 정착 대행', en: 'Study & settle in Korea', th: 'เรียนต่อ · ตั้งถิ่นฐานในเกาหลี', vi: 'Du học · Định cư tại Hàn' },
    'svc.study.d': {
      ko: '태국 학생 한국 유학(D-4·D-2) 입학 지원부터 공항 픽업·통장·외국인등록 동행까지',
      en: 'For Thai students: D-4/D-2 admission support, airport pickup, bank account and ARC, all the way',
      th: 'สำหรับนักเรียนไทย: เรียนภาษา D-4/มหาวิทยาลัย D-2 รับที่สนามบิน เปิดบัญชี ขึ้นทะเบียนคนต่างด้าว',
      vi: 'Cho du học sinh Thái: hỗ trợ nhập học D-4/D-2, đón sân bay, mở tài khoản, thẻ cư trú (ARC)'
    },
    'svc.study.go': { ko: '유학 대행 보기', en: 'See study support', th: 'ดูบริการเรียนต่อ', vi: 'Xem dịch vụ du học' },

    'svc.visit.t': { ko: '출입국 방문예약 도우미', en: 'Visit-booking helper (free)', th: 'ผู้ช่วยจองคิวตรวจคนเข้าเมือง (ฟรี)', vi: 'Trợ giúp đặt lịch xuất nhập cảnh (miễn phí)' },
    'svc.visit.d': {
      ko: '하이코리아 · 주민센터 · 정부24 방문예약 화면 입력을 무료로 도와드려요',
      en: 'We fill in your HiKorea · jumin center · Government24 visit booking screen for free',
      th: 'เรากรอกหน้าจอจองคิว HiKorea · สำนักงานเขต · Government24 ให้ฟรี',
      vi: 'Chúng tôi nhập giúp màn hình đặt lịch HiKorea · UBND phường · Government24 miễn phí'
    },
    'svc.visit.go': { ko: '무료 도우미 신청', en: 'Use the free helper', th: 'ใช้ผู้ช่วยฟรี', vi: 'Dùng trợ giúp miễn phí' },

    'svc.travel.t': { ko: '교통 · 숙소 예약처', en: 'Transport & stays', th: 'เดินทาง · ที่พัก', vi: 'Di chuyển · Lưu trú' },
    'svc.travel.d': {
      ko: 'KTX · 버스 · 항공 · 숙소 공식 예약처 16곳과 한국어 화면 순서 안내 · 수수료 0원',
      en: '16 official booking sites for KTX, buses, flights and stays, with Korean-screen step guide · 0 fee',
      th: 'เว็บจองทางการ 16 แห่ง สำหรับ KTX รถทัวร์ เครื่องบิน ที่พัก พร้อมวิธีกดหน้าจอภาษาเกาหลี · ค่าบริการ 0 วอน',
      vi: '16 trang đặt chỗ chính thức cho KTX, xe khách, máy bay, khách sạn kèm hướng dẫn màn hình tiếng Hàn · phí 0 won'
    },
    'svc.travel.go': { ko: '예약처 보기', en: 'See booking links', th: 'ดูเว็บจอง', vi: 'Xem trang đặt chỗ' },

    /* ---- studio + guides headings ---- */
    'studio.title': { ko: '스튜디오 서비스', en: 'Studio services', th: 'บริการของสตูดิโอ', vi: 'Dịch vụ studio' },
    'studio.sub': {
      ko: '굿즈, 증명사진, 사진책, 다국어 콘텐츠, 10시간 음악 — 월드피플이 직접 만드는 것들.',
      en: 'Goods, ID photos, photo books, multilingual content and 10-hour music — made by WorldPeople.',
      th: 'สินค้า ภาพถ่ายติดบัตร หนังสือภาพ คอนเทนต์หลายภาษา และดนตรี 10 ชั่วโมง — ผลิตโดย WorldPeople',
      vi: 'Hàng hóa, ảnh thẻ, sách ảnh, nội dung đa ngôn ngữ và nhạc 10 giờ — do WorldPeople tự làm.'
    },
    'guide.kicker': { ko: '무료 가이드', en: 'Free guides', th: 'คู่มือฟรี', vi: 'Hướng dẫn miễn phí' },
    'guide.title': { ko: '한국 생활, 미리 읽고 시작하세요', en: 'Read first, live easier in Korea', th: 'อ่านก่อน ใช้ชีวิตในเกาหลีง่ายขึ้น', vi: 'Đọc trước để sống ở Hàn dễ hơn' },
    'guide.sub': {
      ko: '급여·4대보험·연말정산, 은행·해외송금, 병원·건강보험, 비자·입국, 생활 에티켓 — 한국어·English·ไทย·Tiếng Việt로 정리한 무료 가이드.',
      en: 'Salary, insurance and year-end tax, banking and remittance, hospitals and health insurance, visas, everyday etiquette — free guides in Korean, English, Thai and Vietnamese.',
      th: 'เงินเดือน-ประกันสังคม-ภาษีปลายปี ธนาคาร-โอนเงินต่างประเทศ โรงพยาบาล-ประกันสุขภาพ วีซ่า-เข้าประเทศ มารยาทในชีวิตประจำวัน — คู่มือฟรีใน 한국어 · English · ไทย · Tiếng Việt',
      vi: 'Lương, bảo hiểm, quyết toán thuế, ngân hàng, chuyển tiền, bệnh viện, bảo hiểm y tế, visa, phép tắc hằng ngày — hướng dẫn miễn phí bằng tiếng Hàn, Anh, Thái, Việt.'
    },
    'guide.c1': { ko: '급여·4대보험·연말정산', en: 'Salary & tax', th: 'เงินเดือน-ประกัน-ภาษี', vi: 'Lương & thuế' },
    'guide.c2': { ko: '은행·송금', en: 'Banking & remittance', th: 'ธนาคาร-โอนเงิน', vi: 'Ngân hàng & chuyển tiền' },
    'guide.c3': { ko: '병원·건강보험', en: 'Hospitals & insurance', th: 'โรงพยาบาล-ประกัน', vi: 'Bệnh viện & bảo hiểm' },
    'guide.c4': { ko: '비자·입국', en: 'Visa & entry', th: 'วีซ่า-เข้าประเทศ', vi: 'Visa & nhập cảnh' },
    'guide.c5': { ko: '생활 에티켓', en: 'Everyday etiquette', th: 'มารยาทในเกาหลี', vi: 'Phép tắc hằng ngày' },
    'guide.cta': { ko: '가이드 전체 보기', en: 'See all guides', th: 'ดูคู่มือทั้งหมด', vi: 'Xem tất cả hướng dẫn' }
  };

  var HTML_KEYS = { 'h1': 1 };

  function getSaved() {
    try { return localStorage.getItem('wp-lang'); } catch (e) { return null; }
  }
  function setSaved(l) {
    try { localStorage.setItem('wp-lang', l); } catch (e) {}
  }
  function detect() {
    /* Korean is the default first screen (SEO + the owner's own language).
       A visitor who chose a language on this site before (wp-lang, also read
       by the /life/ pages) gets that language back. */
    var saved = getSaved();
    if (saved && LANGS.indexOf(saved) >= 0) return saved;
    return 'ko';
  }

  var nodes = [].slice.call(document.querySelectorAll('[data-hx]'));
  var buttons = [].slice.call(document.querySelectorAll('.hx-lang-btn'));

  function apply(lang, save) {
    if (LANGS.indexOf(lang) < 0) lang = 'ko';
    document.documentElement.lang = lang;
    for (var i = 0; i < LANGS.length; i++) document.body.classList.remove('hx-' + LANGS[i]);
    document.body.classList.add('hx-' + lang);
    nodes.forEach(function (el) {
      var k = el.getAttribute('data-hx');
      var row = T[k];
      if (!row) return;
      var v = row[lang] != null ? row[lang] : row.ko;
      if (v == null) return;
      if (HTML_KEYS[k]) el.innerHTML = v; else el.textContent = v;
    });
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-hx-lang') === lang ? 'true' : 'false');
    });
    if (save) setSaved(lang);
  }

  function run() {
    apply(detect(), false);
    buttons.forEach(function (b) {
      b.addEventListener('click', function () { apply(b.getAttribute('data-hx-lang'), true); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
