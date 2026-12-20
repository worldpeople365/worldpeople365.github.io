/* ============================================================
   WorldPeople — 💬 솔직 후기·서비스 제안 이벤트 / Honest review + service idea + coupon (12 languages)
   ------------------------------------------------------------
   Renders a prominent review-event section inside any element that has
   [data-wp-review] (index.html, store/index.html, life/buy.html, life/apply.html)
   and opens a dedicated form modal:
     이름·연락처 / 이용한 서비스(또는 💡 필요한 서비스·상품 제안) / 별점 1~5 / 솔직한 후기·제안
   Submits straight to pash1111111111@gmail.com through FormSubmit (ajax),
   with a prefilled mailto: fallback when the automatic send fails.

   Copy complies with the Korean Fair Trade / display-advertising rules:
   the coupon is given for ANY honest review (positive or negative alike) —
   never "positive reviews only" — and equally for product/service suggestions.
   ============================================================ */
(function () {
  'use strict';

  var ENDPOINT = 'https://formsubmit.co/ajax/pash1111111111@gmail.com';
  var MAIL = 'pash1111111111@gmail.com';
  var LANGS = ['th', 'vi', 'en', 'id', 'km', 'my', 'lo', 'si', 'hi', 'uz', 'ru', 'ko'];
  var MAP = { ko: 'ko', en: 'en', th: 'th', vi: 'vi', id: 'id', in: 'id', hi: 'hi', km: 'km', my: 'my', lo: 'lo', si: 'si', uz: 'uz', ru: 'ru' };
  var SVC_KEYS = ['buy', 'parcel', 'store', 'charge', 'study', 'visit', 'photo', 'other', 'idea'];

  var T = {
    ko: {
      badge: '🎁 후기 · 서비스 제안 이벤트',
      title: '💬 솔직 후기 · 서비스 제안 이벤트',
      head: '이용 후기를 남겨 주시면 <b>다음 구매대행 수수료 1회 무료(2,000원 할인)</b> 쿠폰을 드려요! 이용 후기뿐만 아니라 <b>‘더 필요한 상품·추가되면 좋은 서비스’</b> 의견을 남겨 주시는 분께도 <b>똑같이 쿠폰</b>을 드립니다!',
      sub: '좋았던 점도, 아쉬웠던 점도 솔직하게 적어 주세요. 후기 내용(긍정·부정 모두)과 관계없이 작성해 주신 모든 분께 쿠폰을 드립니다. 더 필요한 상품이나 추가되면 좋은 서비스 아이디어를 남겨 주신 분께도 똑같이 드려요.',
      p1: '구매대행 · 편의점 택배 · 스토어 · 선불폰 충전 · 유학·정착 · 출입국 방문예약 · 증명사진',
      p2: '이름·연락처, 이용한 서비스(또는 💡 필요한 서비스·상품 제안), 별점(1~5점), 솔직한 후기·의견 한 편이면 참여 끝!',
      p3: '확인 후 다음 구매대행 주문 수수료 1회 무료(2,000원 할인) 쿠폰을 연락처로 보내 드려요. 후기든 서비스·상품 제안이든 똑같이 드립니다.',
      cta: '후기 남기고 쿠폰 받기',
      note: '※ 쿠폰은 다음 구매대행(건당 수수료 2,000원) 1회 주문에 사용할 수 있습니다. 이용 후기뿐 아니라 더 필요한 상품·추가되면 좋은 서비스 의견을 남겨 주신 분께도 똑같이 지급합니다. 후기 내용이 긍정·부정 어느 쪽이어도 모두 지급합니다.',
      modalTitle: '💬 솔직한 이용 후기 · 서비스·상품 제안',
      modalSub: '적어 주신 내용은 서비스 개선과 쿠폰 발송에만 사용합니다.',
      name: '이름 · 연락처 (쿠폰 받을 곳)',
      namePh: '예: Somchai / 010-1234-5678 / line: somchai',
      service: '이용한 서비스 (제안은 💡 선택)',
      svc: ['구매대행', '편의점 택배', '월드피플 스토어', '선불폰 충전', '유학·정착 대행', '출입국 방문예약', 'AI 증명사진', '기타', '💡 필요한 서비스·상품 제안'],
      rating: '별점 (1~5점)',
      ratingHint: '별을 눌러 선택하세요',
      stars: ['1점 — 많이 아쉬워요', '2점 — 아쉬워요', '3점 — 보통이에요', '4점 — 좋아요', '5점 — 아주 좋아요!'],
      review: '솔직한 후기 · 필요한 서비스·상품 제안',
      reviewPh: '좋았던 점, 아쉬웠던 점, 개선했으면 하는 점, 더 필요한 상품·서비스 아이디어를 자유롭게 적어 주세요.',
      consent: '쿠폰 발송과 서비스 개선을 위해 이름·연락처·후기를 수집·이용하고 이메일로 전달하는 데 동의합니다.',
      submit: '후기·제안 제출하고 쿠폰 받기',
      sending: '제출 중…',
      success: '접수되었습니다!\n확인 후 쿠폰 안내를 연락처(또는 이메일)로 보내 드립니다.',
      fail: '자동 전송이 되지 않았습니다. 아래 버튼으로 이메일 앱에서 보내 주세요.',
      mailto: '이메일 앱으로 보내기',
      close: '닫기', required: '필수',
      errName: '이름과 연락처를 적어 주세요.',
      errRating: '별점을 골라 주세요.',
      errReview: '후기 내용이나 필요한 서비스·상품 제안을 적어 주세요.',
      errConsent: '개인정보 수집·이용 동의에 체크해 주세요.'
    },
    en: {
      badge: '🎁 Review · service idea event',
      title: '💬 Honest review · service suggestion event',
      head: 'Leave a review and get a coupon for <b>1 free buy-for-me service fee (2,000 KRW off)</b> on your next order! Not only a review — share <b>“what products you need or what services we should add”</b> and you get <b>the same coupon</b>!',
      sub: 'Tell us what was good and what could be better. The coupon is given to everyone who writes — positive or negative. Have an idea for a product or a service we should add? You get the same coupon for that too.',
      p1: 'Buy-for-me · Parcel · Store · Phone top-up · Study & settlement · Immigration visit booking · ID photo',
      p2: 'Name & contact, the service you used (or 💡 a product/service suggestion), a 1–5 star rating and your honest review or idea — that is all!',
      p3: 'We check it and send your 1-time free buy-for-me fee coupon (2,000 KRW off) to your contact — for a review or a suggestion alike.',
      cta: 'Write a review · get coupon',
      note: '※ The coupon can be used once on your next buy-for-me order (service fee 2,000 KRW). It is given for every honest review (positive or negative) and also for suggestions on a product or service we should add.',
      modalTitle: '💬 Your honest review · product or service idea',
      modalSub: 'Your answer is used only to improve our service and send the coupon.',
      name: 'Name · contact (where to send the coupon)',
      namePh: 'e.g. Somchai / +84 90 123 4567 / line: somchai',
      service: 'Service you used (for an idea, choose 💡)',
      svc: ['Buy-for-me', 'Convenience-store parcel', 'WorldPeople Store', 'Phone top-up', 'Study & settlement', 'Immigration visit booking', 'AI ID photo', 'Other', '💡 Product · service suggestion'],
      rating: 'Star rating (1–5)',
      ratingHint: 'Tap a star to choose',
      stars: ['1 — Very disappointing', '2 — Disappointing', '3 — Okay', '4 — Good', '5 — Excellent!'],
      review: 'Honest review · product/service suggestion',
      reviewPh: 'What was good, what was lacking, what we should improve — or a product or service we should add. Write freely.',
      consent: 'I agree that my name, contact and review are collected and sent by email to send the coupon and improve the service.',
      submit: 'Submit review or idea · get coupon',
      sending: 'Sending…',
      success: 'Your review or idea has been received!\nWe will send the coupon details to your contact (or email) after checking.',
      fail: 'The automatic send did not go through. Please use the button below to send it from your email app.',
      mailto: 'Send from my email app',
      close: 'Close', required: 'required',
      errName: 'Please enter your name and contact.',
      errRating: 'Please choose a star rating.',
      errReview: 'Please write your review or your product/service suggestion.',
      errConsent: 'Please tick the consent box.'
    },
    th: {
      badge: '🎁 กิจกรรมรีวิว · ข้อเสนอแนะบริการ',
      title: '💬 กิจกรรมรีวิวตามจริง · ข้อเสนอแนะบริการ',
      head: 'เขียนรีวิวการใช้งาน แล้วรับคูปอง<b>ค่าบริการฝากซื้อครั้งถัดไปฟรี 1 ครั้ง (ส่วนลด 2,000 วอน)</b>! ไม่ใช่แค่รีวิว — แค่บอกเราว่า<b>“อยากได้สินค้าอะไร หรืออยากให้เพิ่มบริการอะไร”</b> ก็รับ<b>คูปองเดียวกัน</b>ทันที!',
      sub: 'ทั้งข้อดีและข้อที่ควรปรับปรุง เขียนตามจริงได้เลย คูปองมอบให้ทุกคนที่เขียนรีวิว ไม่ว่าข้อความจะเป็นด้านบวกหรือด้านลบก็ตาม ใครมีไอเดียสินค้าหรือบริการที่อยากให้เพิ่ม ก็รับคูปองแบบเดียวกัน',
      p1: 'ฝากซื้อ · ส่งพัสดุ · ร้านค้า · เติมเงินมือถือ · เรียนต่อ-ตั้งถิ่นฐาน · จองคิวยื่นเอกสาร · รูปติดบัตร',
      p2: 'แค่ชื่อ-ช่องทางติดต่อ บริการที่ใช้ (หรือ 💡 เสนอสินค้า/บริการที่ต้องการ) ดาว 1–5 และรีวิวหรือไอเดียหนึ่งข้อความ ก็ร่วมกิจกรรมได้!',
      p3: 'หลังตรวจสอบ เราจะส่งคูปองส่วนลดค่าบริการฝากซื้อฟรี 1 ครั้ง (2,000 วอน) ไปที่ช่องทางติดต่อของคุณ — รีวิวหรือข้อเสนอแนะก็ได้รับเหมือนกัน',
      cta: 'เขียนรีวิว · รับคูปอง',
      note: '※ คูปองใช้ได้ 1 ครั้งกับคำสั่งฝากซื้อครั้งถัดไป (ค่าบริการ 2,000 วอนต่อครั้ง) มอบให้ทั้งรีวิวด้านบวกและด้านลบ รวมถึงข้อเสนอแนะสินค้าหรือบริการที่อยากให้เพิ่มด้วย',
      modalTitle: '💬 รีวิวการใช้งานตามจริง · ข้อเสนอแนะสินค้า/บริการ',
      modalSub: 'ข้อมูลที่เขียนจะใช้เพื่อปรับปรุงบริการและส่งคูปองเท่านั้น',
      name: 'ชื่อ · ช่องทางติดต่อ (สำหรับรับคูปอง)',
      namePh: 'เช่น สมชาย / 081-234-5678 / line: somchai',
      service: 'บริการที่ใช้ (ถ้าเสนอไอเดีย เลือก 💡)',
      svc: ['ฝากซื้อ', 'พัสดุร้านสะดวกซื้อ', 'ร้านค้า WorldPeople', 'เติมเงินมือถือ', 'เรียนต่อ-ตั้งถิ่นฐาน', 'จองคิวตรวจคนเข้าเมือง', 'รูปติดบัตร AI', 'อื่น ๆ', '💡 เสนอสินค้า/บริการที่ต้องการ'],
      rating: 'คะแนนดาว (1–5)',
      ratingHint: 'แตะดาวเพื่อเลือก',
      stars: ['1 ดาว — แย่มาก', '2 ดาว — แย่', '3 ดาว — ปานกลาง', '4 ดาว — ดี', '5 ดาว — ดีมาก!'],
      review: 'รีวิวตามจริง · ข้อเสนอแนะสินค้า/บริการ',
      reviewPh: 'ข้อดี ข้อที่ยังขาด สิ่งที่อยากให้ปรับปรุง หรือสินค้า/บริการที่อยากให้เพิ่ม — เขียนได้อย่างอิสระ',
      consent: 'ยินยอมให้เก็บและใช้ชื่อ ช่องทางติดต่อ และรีวิว เพื่อส่งคูปองและปรับปรุงบริการ และส่งทางอีเมล',
      submit: 'ส่งรีวิว/ข้อเสนอแนะ · รับคูปอง',
      sending: 'กำลังส่ง…',
      success: 'ได้รับแล้ว!\nหลังตรวจสอบ เราจะส่งรายละเอียดคูปองไปที่ช่องทางติดต่อ (หรืออีเมล) ของคุณ',
      fail: 'ส่งอัตโนมัติไม่สำเร็จ กรุณากดปุ่มด้านล่างเพื่อส่งจากแอปอีเมลของคุณ',
      mailto: 'เปิดแอปอีเมล',
      close: 'ปิด', required: 'จำเป็น',
      errName: 'กรุณากรอกชื่อและช่องทางติดต่อ',
      errRating: 'กรุณาเลือกคะแนนดาว',
      errReview: 'กรุณาเขียนรีวิวหรือข้อเสนอแนะสินค้า/บริการ',
      errConsent: 'กรุณาติ๊กยินยอมการเก็บและใช้ข้อมูลส่วนบุคคล'
    },
    vi: {
      badge: '🎁 Sự kiện đánh giá · góp ý dịch vụ',
      title: '💬 Sự kiện đánh giá · góp ý dịch vụ chân thật',
      head: 'Viết đánh giá trải nghiệm và nhận phiếu <b>miễn phí 1 lần phí mua hộ đơn tiếp theo (giảm 2.000 KRW)</b>! Không chỉ đánh giá — góp ý <b>“sản phẩm cần thêm hoặc dịch vụ nên bổ sung”</b> cũng nhận <b>phiếu y hệt</b>!',
      sub: 'Cứ viết thật những điều tốt và cả điều chưa tốt. Phiếu được tặng cho tất cả mọi người viết đánh giá, dù nội dung tích cực hay tiêu cực. Có ý tưởng sản phẩm hay dịch vụ nên thêm? Bạn cũng nhận phiếu như vậy.',
      p1: 'Mua hộ · Gửi hàng · Cửa hàng · Nạp điện thoại · Du học-định cư · Đặt lịch xuất nhập cảnh · Ảnh thẻ',
      p2: 'Chỉ cần tên & liên hệ, dịch vụ đã dùng (hoặc 💡 góp ý sản phẩm/dịch vụ cần thêm), số sao 1–5 và một bài đánh giá hay ý tưởng!',
      p3: 'Sau khi kiểm tra, chúng tôi gửi phiếu giảm phí mua hộ 1 lần (2.000 KRW) tới liên hệ của bạn — đánh giá hay góp ý đều được như nhau.',
      cta: 'Viết đánh giá · nhận phiếu',
      note: '※ Phiếu dùng 1 lần cho đơn mua hộ tiếp theo (phí 2.000 KRW/đơn). Tặng cho cả đánh giá tích cực lẫn tiêu cực, và cả góp ý sản phẩm hoặc dịch vụ nên bổ sung.',
      modalTitle: '💬 Đánh giá chân thật · góp ý sản phẩm/dịch vụ',
      modalSub: 'Nội dung chỉ dùng để cải thiện dịch vụ và gửi phiếu.',
      name: 'Tên · liên hệ (nơi nhận phiếu)',
      namePh: 'VD: Minh / 090 123 4567 / line: minh',
      service: 'Dịch vụ đã dùng (góp ý thì chọn 💡)',
      svc: ['Mua hộ', 'Gửi hàng tiện lợi', 'Cửa hàng WorldPeople', 'Nạp điện thoại', 'Du học-định cư', 'Đặt lịch xuất nhập cảnh', 'Ảnh thẻ AI', 'Khác', '💡 Góp ý sản phẩm/dịch vụ cần thêm'],
      rating: 'Đánh giá sao (1–5)',
      ratingHint: 'Chạm vào ngôi sao để chọn',
      stars: ['1 sao — Rất thất vọng', '2 sao — Thất vọng', '3 sao — Bình thường', '4 sao — Tốt', '5 sao — Rất tốt!'],
      review: 'Đánh giá chân thật · góp ý sản phẩm/dịch vụ',
      reviewPh: 'Điều tốt, điều chưa tốt, điều cần cải thiện, hoặc sản phẩm/dịch vụ muốn thêm — bạn cứ viết thoải mái.',
      consent: 'Tôi đồng ý cho thu thập và sử dụng tên, liên hệ và đánh giá để gửi phiếu và cải thiện dịch vụ, gửi qua email.',
      submit: 'Gửi đánh giá/góp ý · nhận phiếu',
      sending: 'Đang gửi…',
      success: 'Đã nhận nội dung của bạn!\nSau khi kiểm tra, chúng tôi sẽ gửi thông tin phiếu tới liên hệ (hoặc email) của bạn.',
      fail: 'Gửi tự động chưa thành công. Vui lòng dùng nút bên dưới để gửi từ ứng dụng email.',
      mailto: 'Mở ứng dụng email',
      close: 'Đóng', required: 'bắt buộc',
      errName: 'Vui lòng nhập tên và liên hệ.',
      errRating: 'Vui lòng chọn số sao.',
      errReview: 'Vui lòng viết đánh giá hoặc góp ý sản phẩm/dịch vụ.',
      errConsent: 'Vui lòng tích đồng ý thu thập thông tin.'
    },
    id: {
      badge: '🎁 Event ulasan · saran layanan',
      title: '💬 Event ulasan jujur · saran layanan & produk',
      head: 'Tulis ulasan dan dapatkan kupon <b>gratis 1x biaya layanan titip beli berikutnya (diskon 2.000 KRW)</b>! Bukan hanya ulasan — beri tahu <b>“produk yang Anda butuhkan atau layanan yang sebaiknya ditambah”</b> dan Anda mendapat <b>kupon yang sama</b>!',
      sub: 'Tulis apa yang bagus dan apa yang kurang. Kupon diberikan untuk semua ulasan jujur — positif maupun negatif. Punya ide produk atau layanan yang perlu ditambah? Kuponnya juga sama.',
      p1: 'Titip beli · Kirim paket · Toko · Isi pulsa · Kuliah-meneteap · Daftar kunjungan imigrasi · Foto ID',
      p2: 'Nama & kontak, layanan yang dipakai (atau 💡 saran produk/layanan), bintang 1–5, dan satu ulasan atau ide — cukup!',
      p3: 'Setelah dicek, kami kirim kupon gratis 1x biaya titip beli (2.000 KRW) ke kontak Anda — ulasan atau saran sama saja.',
      cta: 'Tulis ulasan · dapat kupon',
      note: '※ Kupon berlaku 1x untuk pesanan titip beli berikutnya (biaya 2.000 KRW). Diberikan untuk ulasan positif maupun negatif, juga untuk saran produk atau layanan yang perlu ditambah.',
      modalTitle: '💬 Ulasan jujur · saran layanan/produk',
      modalSub: 'Isian hanya dipakai untuk meningkatkan layanan dan mengirim kupon.',
      name: 'Nama · kontak (tempat kupon dikirim)',
      namePh: 'Contoh: Budi / 0812-1234-5678 / line: budi',
      service: 'Layanan yang dipakai (untuk saran, pilih 💡)',
      svc: ['Titip beli', 'Paket minimarket', 'Toko WorldPeople', 'Isi pulsa', 'Kuliah & menetap', 'Kunjungan imigrasi', 'Foto ID AI', 'Lainnya', '💡 Saran produk/layanan yang dibutuhkan'],
      rating: 'Rating bintang (1–5)',
      ratingHint: 'Ketuk bintang untuk memilih',
      stars: ['1 — Sangat mengecewakan', '2 — Mengecewakan', '3 — Biasa saja', '4 — Bagus', '5 — Sangat bagus!'],
      review: 'Ulasan jujur · saran layanan/produk',
      reviewPh: 'Yang bagus, yang kurang, yang perlu diperbaiki, atau produk/layanan yang ingin ditambah — tulis dengan bebas.',
      consent: 'Saya setuju nama, kontak dan ulasan dikumpulkan dan dikirim via email untuk mengirim kupon dan meningkatkan layanan.',
      submit: 'Kirim ulasan/saran · dapat kupon',
      sending: 'Mengirim…',
      success: 'Sudah kami terima!\nSetelah dicek, kami kirim info kupon ke kontak (atau email) Anda.',
      fail: 'Pengiriman otomatis gagal. Gunakan tombol di bawah untuk mengirim dari aplikasi email Anda.',
      mailto: 'Buka aplikasi email',
      close: 'Tutup', required: 'wajib',
      errName: 'Tulis nama dan kontak.',
      errRating: 'Pilih rating bintang.',
      errReview: 'Tulis ulasan atau saran produk/layanan Anda.',
      errConsent: 'Centang persetujuan pengumpulan data.'
    },
    km: {
      badge: '🎁 ព្រឹត្តិការណ៍មតិ · សំណូមពរសេវា',
      title: '💬 ព្រឹត្តិការណ៍មតិស្មោះត្រង់ · សំណូមពរសេវា',
      head: 'សរសេរមតិប្រើប្រាស់ ហើយទទួលបានគូប៉ុង<b>ឥតគិតថ្លៃថ្លៃសេវាទិញជំនួស ១ ដង (បញ្ចុះ ២.០០០ វ៉ុន)</b>! មិនត្រឹមតែមតិទេ — ប្រាប់យើងពី<b>“ទំនិញដែលអ្នកត្រូវការ ឬសេវាដែលគួរបន្ថែម”</b> ក៏ទទួលបាន<b>គូប៉ុងដូចគ្នា</b>ដែរ!',
      sub: 'សរសេរទាំងអ្វីល្អ និងអ្វីដែលគួរកែលម្អដោយស្មោះត្រង់។ គូប៉ុងផ្តល់ជូនគ្រប់អ្នកដែលសរសេរមតិ ទោះជាខ្លឹមសារវិជ្ជមាន ឬអវិជ្ជមានក៏ដោយ។ អ្នកដែលស្នើគំនិតទំនិញ ឬសេវាថ្មីក៏ទទួលបានគូប៉ុងដូចគ្នា។',
      p1: 'ទិញជំនួស · ផ្ញើកញ្ចប់ · ហាង · បញ្ចូលលុយទូរស័ព្ទ · សិក្សា-តាំងទីលំនៅ · កក់ជួបអន្តោប្រវេសន៍ · រូបថត ID',
      p2: 'ឈ្មោះ-ទំនាក់ទំនង សេវាដែលបានប្រើ (ឬ 💡 សំណូមពរទំនិញ/សេវា) ផ្កាយ ១–៥ និងមតិ ឬគំនិតមួយ — គ្រប់គ្រាន់!',
      p3: 'បន្ទាប់ពីពិនិត្យ យើងនឹងផ្ញើគូប៉ុងថ្លៃសេវាទិញជំនួសឥតគិតថ្លៃ ១ ដង (២.០០០ វ៉ុន) ទៅទំនាក់ទំនងរបស់អ្នក — មតិ ឬសំណូមពរ ដូចគ្នា។',
      cta: 'សរសេរមតិ · ទទួលគូប៉ុង',
      note: '※ គូប៉ុងប្រើបាន ១ ដងសម្រាប់ការកម្មង់ទិញជំនួសបន្ទាប់ (ថ្លៃសេវា ២.០០០ វ៉ុន)។ ផ្តល់ជូនទាំងមតិវិជ្ជមាន និងអវិជ្ជមាន ព្រមទាំងសំណូមពរទំនិញ ឬសេវាដែលគួរបន្ថែមផងដែរ។',
      modalTitle: '💬 មតិប្រើប្រាស់ដោយស្មោះត្រង់ · សំណូមពរទំនិញ/សេវា',
      modalSub: 'ខ្លឹមសារប្រើតែដើម្បីកែលម្អសេវា និងផ្ញើគូប៉ុងប៉ុណ្ណោះ។',
      name: 'ឈ្មោះ · ទំនាក់ទំនង (កន្លែងទទួលគូប៉ុង)',
      namePh: 'ឧ. សុខា / 010-1234-5678 / line: sokha',
      service: 'សេវាដែលបានប្រើ (សំណូមពរ សូមជ្រើស 💡)',
      svc: ['ទិញជំនួស', 'ផ្ញើកញ្ចប់', 'ហាង WorldPeople', 'បញ្ចូលលុយទូរស័ព្ទ', 'សិក្សា-តាំងទីលំនៅ', 'កក់ជួបអន្តោប្រវេសន៍', 'រូបថត ID AI', 'ផ្សេងៗ', '💡 សំណូមពរទំនិញ/សេវាដែលត្រូវការ'],
      rating: 'ពិន្ទុផ្កាយ (១–៥)',
      ratingHint: 'ចុចផ្កាយដើម្បីជ្រើស',
      stars: ['១ — ខកចិត្តខ្លាំង', '២ — ខកចិត្ត', '៣ — មធ្យម', '៤ — ល្អ', '៥ — ល្អណាស់!'],
      review: 'មតិដោយស្មោះត្រង់ · សំណូមពរទំនិញ/សេវា',
      reviewPh: 'អ្វីល្អ អ្វីខ្វះ អ្វីគួរកែលម្អ ឬទំនិញ/សេវាដែលចង់ឱ្យបន្ថែម — សរសេរដោយសេរី។',
      consent: 'ខ្ញុំយល់ព្រមឱ្យប្រមូល និងប្រើឈ្មោះ ទំនាក់ទំនង និងមតិ ដើម្បីផ្ញើគូប៉ុង និងកែលម្អសេវា ហើយផ្ញើតាមអ៊ីមែល។',
      submit: 'ផ្ញើមតិ/សំណូមពរ · ទទួលគូប៉ុង',
      sending: 'កំពុងផ្ញើ…',
      success: 'បានទទួលហើយ!\nបន្ទាប់ពីពិនិត្យ យើងនឹងផ្ញើព័ត៌មានគូប៉ុងទៅទំនាក់ទំនង (ឬអ៊ីមែល) របស់អ្នក។',
      fail: 'ការផ្ញើស្វ័យប្រវត្តិមិនបានជោគជ័យ។ សូមប្រើប៊ូតុងខាងក្រោមដើម្បីផ្ញើពីកម្មវិធីអ៊ីមែល។',
      mailto: 'បើកកម្មវិធីអ៊ីមែល',
      close: 'បិទ', required: 'ចាំបាច់',
      errName: 'សូមបញ្ចូលឈ្មោះ និងទំនាក់ទំនង។',
      errRating: 'សូមជ្រើសពិន្ទុផ្កាយ។',
      errReview: 'សូមសរសេរមតិ ឬសំណូមពរទំនិញ/សេវា។',
      errConsent: 'សូមធីកយល់ព្រមប្រមូលព័ត៌មានផ្ទាល់ខ្លួន។'
    },
    my: {
      badge: '🎁 သုံးသပ်ချက် · ဝန်ဆောင်မှု အကြံပြုချက် ပရိုမိုးရှင်း',
      title: '💬 ရိုးသားသော သုံးသပ်ချက် · ဝန်ဆောင်မှု အကြံပြုချက် ပရိုမိုးရှင်း',
      head: 'သုံးသပ်ချက်ရေးပြီး နောက်ဝယ်ပေးမှု ဝန်ဆောင်ခလွတ် ၁ ကြိမ်<b>(၂,၀၀၀ ဝမ် လျှော့စျေး)</b> ကူပွန်ရယူပါ! သုံးသပ်ချက်တစ်ခုတည်းမဟုတ်ပါ — <b>“လိုအပ်သော ပစ္စည်း သို့မဟုတ် ထပ်တိုးသင့်သော ဝန်ဆောင်မှု”</b> အကြံပြုချက်ပေးသူကိုလည်း <b>ထိုကူပွန်အတိုင်း</b> ပေးပါသည်!',
      sub: 'ကောင်းတာရော မကောင်းတာရော ရိုးသားစွာ ရေးပါ။ သုံးသပ်ချက်အကြောင်းအရာ အပေါင်းလား အလှလား မရွေး ရေးသူတိုင်းကို ကူပွန်ပေးပါသည်။ ပစ္စည်း သို့မဟုတ် ဝန်ဆောင်မှု အသစ် အကြံပြုသူကိုလည်း ထိုနည်းတူ ကူပွန်ပေးပါသည်။',
      p1: 'ဝယ်ပေးမှု · ပါဆယ် · စတိုး · ဖုန်းငွေဖြည့် · ပညာသင်နှင့် အခြေချ · လဝက်ချိန်း · ID ဓာတ်ပုံ',
      p2: 'နာမည်နှင့် ဆက်သွယ်ရန်၊ အသုံးပြုခဲ့သော ဝန်ဆောင်မှု (သို့ 💡 လိုအပ်သော ပစ္စည်း/ဝန်ဆောင်မှု အကြံပြုချက်)၊ ကြယ် ၁–၅ နှင့် သုံးသပ်ချက် သို့မဟုတ် အကြံပြုချက်တစ်ပုဒ်ဆိုရင် ပြီးပါပြီ!',
      p3: 'စစ်ဆေးပြီးနောက် ဝန်ဆောင်ခလွတ် ၁ ကြိမ် (၂,၀၀၀ ဝမ်) ကူပွန်ကို ဆက်သွယ်ရန်လိပ်စာသို့ ပို့ပေးပါမည် — သုံးသပ်ချက်ရော အကြံပြုချက်ရော အတူတူပင်။',
      cta: 'သုံးသပ်ချက်ရေးပြီး ကူပွန်ယူမည်',
      note: '※ ကူပွန်ကို နောက်ဝယ်ပေးမှု အော်ဒါတစ်ကြိမ်တွင် သုံးနိုင်သည် (ဝန်ဆောင်ခ ၂,၀၀၀ ဝမ်)။ အပေါင်း/အလှ မရွေး ပေးသလို ပစ္စည်း သို့မဟုတ် ဝန်ဆောင်မှု ထပ်တိုးရန် အကြံပြုချက်အတွက်လည်း ပေးပါသည်။',
      modalTitle: '💬 သင်၏ ရိုးသားသော သုံးသပ်ချက် · ပစ္စည်း/ဝန်ဆောင်မှု အကြံပြုချက်',
      modalSub: 'ရေးထားသည်ကို ဝန်ဆောင်မှုတိုးတက်ရေးနှင့် ကူပွန်ပို့ရေးတွင်သာ သုံးပါမည်။',
      name: 'နာမည် · ဆက်သွယ်ရန် (ကူပွန်လက်ခံရမည့်နေရာ)',
      namePh: 'ဥပမာ - စိုးရှင်း / 09-1234-5678 / line: soe',
      service: 'အသုံးပြုခဲ့သော ဝန်ဆောင်မှု (အကြံပြုရန် 💡 ကို ရွေးပါ)',
      svc: ['ဝယ်ပေးမှု', 'ပါဆယ်ဘွတ်ကင်', 'WorldPeople စတိုး', 'ဖုန်းငွေဖြည့်', 'ပညာသင်နှင့် အခြေချ', 'ဆိုက်ရောက်ခွင့်ချိန်း', 'AI ID ဓာတ်ပုံ', 'အခြား', '💡 လိုအပ်သော ပစ္စည်း/ဝန်ဆောင်မှု အကြံပြုချက်'],
      rating: 'ကြယ်အဆင့် (၁–၅)',
      ratingHint: 'ရွေးရန် ကြယ်ကို နှိပ်ပါ',
      stars: ['၁ — အလွန်စိတ်ပျက်', '၂ — စိတ်ပျက်', '၃ — သာမန်', '၄ — ကောင်း', '၅ — အလွန်ကောင်း!'],
      review: 'ရိုးသားသော သုံးသပ်ချက် · ပစ္စည်း/ဝန်ဆောင်မှု အကြံပြုချက်',
      reviewPh: 'ကောင်းတာ၊ လိုအပ်တာ၊ ပြုပြင်စေချင်တာ သို့မဟုတ် ထပ်တိုးစေချင်တဲ့ ပစ္စည်း/ဝန်ဆောင်မှု — လွတ်လပ်စွာ ရေးပါ။',
      consent: 'ကူပွန်ပို့ရန်နှင့် ဝန်ဆောင်မှုတိုးတက်ရန် နာမည်၊ ဆက်သွယ်ရန်၊ သုံးသပ်ချက်ကို စုဆောင်းအသုံးပြုပြီး အီးမေးလ်ဖြင့် ပို့ရန် သဘောတူပါသည်။',
      submit: 'သုံးသပ်ချက်/အကြံပြုချက်ပို့ပြီး ကူပွန်ယူမည်',
      sending: 'ပို့နေသည်…',
      success: 'လက်ခံရရှိပါပြီ!\nစစ်ဆေးပြီးနောက် ကူပွန်အချက်အလက်ကို ဆက်သွယ်ရန် (သို့) အီးမေးလ်သို့ ပို့ပါမည်။',
      fail: 'အလိုအလျောက်ပို့၍ မရပါ။ အောက်ခံခလုတ်ဖြင့် အီးမေးလ်အက်ပ်မှ ပို့ပါ။',
      mailto: 'အီးမေးလ်အက်ပ်ဖွင့်ရန်',
      close: 'ပိတ်', required: 'လိုအပ်',
      errName: 'နာမည်နှင့် ဆက်သွယ်ရန် ဖြည့်ပါ။',
      errRating: 'ကြယ်အဆင့် ရွေးပါ။',
      errReview: 'သုံးသပ်ချက် သို့မဟုတ် ပစ္စည်း/ဝန်ဆောင်မှု အကြံပြုချက် ရေးပါ။',
      errConsent: 'ကိုယ်ရေးအချက်အလက် စုဆောင်းရန် သဘောတူကြောင်း အမှန်ခြစ်ပါ။'
    },
    lo: {
      badge: '🎁 ກິດຈະກຳຣີວິວ · ຂໍ້ສະເໜີບໍລິການ',
      title: '💬 ກິດຈະກຳຣີວິວຕາມຄວາມຈິງ · ຂໍ້ສະເໜີບໍລິການ',
      head: 'ຂຽນຣີວິວການໃຊ້ບໍລິການ ແລ້ວຮັບຄູປອງ<b>ຄ່າບໍລິການຝາກຊື້ຄັ້ງຕໍ່ໄປຟຣີ 1 ຄັ້ງ (ຫຼຸດ 2,000 ວອນ)</b>! ບໍ່ພຽງແຕ່ຣີວິວ — ບອກພວກເຮົາວ່າ<b>“ສິນຄ້າທີ່ຕ້ອງການ ຫຼື ບໍລິການທີ່ຄວນເພີ່ມ”</b> ກໍໄດ້<b>ຄູປອງຄືກັນ</b>ເລີຍ!',
      sub: 'ຂຽນທັງຈຸດດີ ແລະ ຈຸດທີ່ຄວນປັບປຸງຕາມຄວາມຈິງ. ຄູປອງໃຫ້ທຸກຄົນທີ່ຂຽນຣີວິວ ບໍ່ວ່າເນື້ອຫາຈະທາງບວກ ຫຼື ທາງລົບ. ຜູ້ທີ່ສະເໜີສິນຄ້າ ຫຼື ບໍລິການໃໝ່ກໍໄດ້ຄູປອງຄືກັນ.',
      p1: 'ຝາກຊື້ · ສົ່ງພັດສະດຸ · ຮ້ານ · ເຕີມເງິນມືຖື · ຮຽນຕໍ່-ຕັ້ງຖິ່ນຖານ · ຈອງຄິວກົມກວດຄົນເຂົ້າເມືອງ · ຮູບຖ່າຍ ID',
      p2: 'ຊື່-ຊ່ອງທາງຕິດຕໍ່, ບໍລິການທີ່ໃຊ້ (ຫຼື 💡 ຂໍ້ສະເໜີສິນຄ້າ/ບໍລິການ), ດາວ 1–5 ແລະ ຣີວິວ ຫຼື ຄວາມຄິດເຫັນໜຶ່ງຂໍ້ — ພຽງເທົ່ານີ້!',
      p3: 'ຫຼັງກວດສອບ ເຮົາຈະສົ່ງຄູປອງຄ່າບໍລິການຝາກຊື້ຟຣີ 1 ຄັ້ງ (2,000 ວອນ) ໄປຊ່ອງທາງຕິດຕໍ່ຂອງທ່ານ — ຣີວິວ ຫຼື ຂໍ້ສະເໜີກໍໄດ້ຄືກັນ.',
      cta: 'ຂຽນຣີວິວ · ຮັບຄູປອງ',
      note: '※ ຄູປອງໃຊ້ໄດ້ 1 ຄັ້ງກັບການສັ່ງຝາກຊື້ຄັ້ງຕໍ່ໄປ (ຄ່າບໍລິການ 2,000 ວອນ). ໃຫ້ທັງຣີວິວທາງບວກ ແລະ ທາງລົບ ລວມທັງຂໍ້ສະເໜີສິນຄ້າ ຫຼື ບໍລິການທີ່ຄວນເພີ່ມ.',
      modalTitle: '💬 ຣີວິວການໃຊ້ບໍລິການ · ຂໍ້ສະເໜີສິນຄ້າ/ບໍລິການ',
      modalSub: 'ຂໍ້ຄວາມທີ່ຂຽນໃຊ້ເພື່ອປັບປຸງບໍລິການ ແລະ ສົ່ງຄູປອງເທົ່ານັ້ນ.',
      name: 'ຊື່ · ຊ່ອງທາງຕິດຕໍ່ (ບ່ອນຮັບຄູປອງ)',
      namePh: 'ຕົວຢ່າງ: ສົມຈັນ / 020-1234-5678 / line: somchan',
      service: 'ບໍລິການທີ່ໃຊ້ (ຖ້າສະເໜີ ເລືອກ 💡)',
      svc: ['ຝາກຊື້', 'ພັດສະດຸຮ້ານສະດວກຊື້', 'ຮ້ານ WorldPeople', 'ເຕີມເງິນມືຖື', 'ຮຽນຕໍ່-ຕັ້ງຖິ່ນຖານ', 'ຈອງຄິວກົມກວດຄົນເຂົ້າເມືອງ', 'ຮູບຖ່າຍ ID AI', 'ອື່ນໆ', '💡 ຂໍ້ສະເໜີສິນຄ້າ/ບໍລິການທີ່ຕ້ອງການ'],
      rating: 'ຄະແນນດາວ (1–5)',
      ratingHint: 'ແຕະດາວເພື່ອເລືອກ',
      stars: ['1 — ຜິດຫວັງຫຼາຍ', '2 — ຜິດຫວັງ', '3 — ປານກາງ', '4 — ດີ', '5 — ດີຫຼາຍ!'],
      review: 'ຣີວິວຕາມຄວາມຈິງ · ຂໍ້ສະເໜີສິນຄ້າ/ບໍລິການ',
      reviewPh: 'ຈຸດດີ, ຈຸດທີ່ຍັງຂາດ, ສິ່ງທີ່ຢາກໃຫ້ປັບປຸງ ຫຼື ສິນຄ້າ/ບໍລິການທີ່ຢາກໃຫ້ເພີ່ມ — ຂຽນໄດ້ຢ່າງເສລີ.',
      consent: 'ຂ້ອຍຍິນຍອມໃຫ້ເກັບ ແລະ ໃຊ້ຊື່, ຊ່ອງທາງຕິດຕໍ່ ແລະ ຣີວິວ ເພື່ອສົ່ງຄູປອງ ແລະ ປັບປຸງບໍລິການ ແລະ ສົ່ງທາງອີເມວ.',
      submit: 'ສົ່ງຣີວິວ/ຂໍ້ສະເໜີ · ຮັບຄູປອງ',
      sending: 'ກຳລັງສົ່ງ…',
      success: 'ໄດ້ຮັບແລ້ວ!\nຫຼັງກວດສອບ ເຮົາຈະສົ່ງຂໍ້ມູນຄູປອງໄປຊ່ອງທາງຕິດຕໍ່ (ຫຼື ອີເມວ) ຂອງທ່ານ.',
      fail: 'ການສົ່ງອັດຕະໂນມັດບໍ່ສຳເລັດ. ກະລຸນາໃຊ້ປຸ່ມຂ້າງລຸ່ມເພື່ອສົ່ງຈາກແອັບອີເມວ.',
      mailto: 'ເປີດແອັບອີເມວ',
      close: 'ປິດ', required: 'ຈຳເປັນ',
      errName: 'ກະລຸນາປ້ອນຊື່ ແລະ ຊ່ອງທາງຕິດຕໍ່.',
      errRating: 'ກະລຸນາເລືອກຄະແນນດາວ.',
      errReview: 'ກະລຸນາຂຽນຣີວິວ ຫຼື ຂໍ້ສະເໜີສິນຄ້າ/ບໍລິການ.',
      errConsent: 'ກະລຸນາຕິກຍິນຍອມການເກັບຂໍ້ມູນສ່ວນຕົວ.'
    },
    si: {
      badge: '🎁 සමාලෝචන · සේවා යෝජනා ව්‍යාපාරය',
      title: '💬 අවංක සමාලෝචන · සේවා යෝජනා ව්‍යාපාරය',
      head: 'සමාලෝචනයක් ලියන්න, ලබන ඇණවුමේ <b>මිලදී ගැනීමේ සේවා ගාස්තුව 1 වතාවක් නොමිලේ (රු. 2,000 වට්ටම්)</b> කූපනයක් ලබාගන්න! සමාලෝචනයට පමණක් නොවේ — <b>“අවශ්‍ය නිෂ්පාදන හෝ එකතු කළ යුතු සේවා”</b> පිළිබඳ අදහසක් දෙන්නෙකුටද <b>එම කූපනයම</b> ලැබේ!',
      sub: 'හොඳ දේත් දියුණු කළ යුතු දේත් අවංකව ලියන්න. සමාලෝචනය ධනාත්මක ද ඍණාත්මක ද යන්න නොසලකා ලියන සැමටම කූපනය දෙනු ලැබේ. නව නිෂ්පාදනයක් හෝ සේවාවක් යෝජනා කරන අයටද එලෙසම කූපනය ලැබේ.',
      p1: 'මිලදී ගැනීමේ සහාය · පාර්සල් · ස්ටෝර් · දුරකථන ටොප්-අප් · අධ්‍යාපනය-පදිංචිය · ආගමන හමුවීම් වෙන්කිරීම · ID ඡායාරූපය',
      p2: 'නම සහ සම්බන්ධතාව, භාවිත කළ සේවාව (හෝ 💡 අවශ්‍ය නිෂ්පාදන/සේවා යෝජනාව), තරු 1–5 සහ අවංක සමාලෝචනයක් හෝ අදහසක් — එපමණයි!',
      p3: 'පරීක්ෂා කර පසු ඔබගේ සම්බන්ධතාවයට නොමිලේ එක්වරක් මිලදී ගැනීමේ සේවා ගාස්තු කූපනය (රු. 2,000 වට්ටම්) එවන්නෙමු — සමාලෝචනයට හෝ යෝජනාවට සමානවම.',
      cta: 'සමාලෝචනයක් ලියන්න · කූපනය ගන්න',
      note: '※ කූපනය ලබන මිලදී ගැනීමේ ඇණවුමේ එක්වරක් පමණක් භාවිත කළ හැක (ගාස්තුව රු. 2,000). ධනාත්මක හෝ ඍණාත්මක සියලු සමාලෝචනවලට මෙන්ම එකතු කළ යුතු නිෂ්පාදන හෝ සේවා යෝජනාවලටද දෙනු ලැබේ.',
      modalTitle: '💬 ඔබගේ අවංක සමාලෝචනය · නිෂ්පාදන/සේවා යෝජනාව',
      modalSub: 'ලියන දේ සේවාව වැඩිදියුණු කිරීමට සහ කූපනය යැවීමට පමණක් භාවිත වේ.',
      name: 'නම · සම්බන්ධතාව (කූපනය ලැබෙන තැන)',
      namePh: 'උදා: නිමල් / 071-1234567 / line: nimal',
      service: 'භාවිත කළ සේවාව (යෝජනාවක් නම් 💡 තෝරන්න)',
      svc: ['මිලදී ගැනීමේ සහාය', 'සුපිරි වෙළඳසැල් පාර්සල්', 'WorldPeople ස්ටෝර්', 'දුරකථන ටොප්-අප්', 'අධ්‍යාපනය සහ පදිංචිය', 'ආගමන හමුවීම් වෙන්කිරීම', 'AI ID ඡායාරූපය', 'වෙනත්', '💡 අවශ්‍ය නිෂ්පාදන/සේවා යෝජනාව'],
      rating: 'තරු ශ්‍රේණිගත කිරීම (1–5)',
      ratingHint: 'තෝරාගැනීමට තරුවක් ඔබන්න',
      stars: ['1 — ඉතා අසතුටුදායක', '2 — අසතුටුදායක', '3 — සාමාන්‍ය', '4 — හොඳයි', '5 — ඉතා හොඳයි!'],
      review: 'අවංක සමාලෝචනය · නිෂ්පාදන/සේවා යෝජනාව',
      reviewPh: 'හොඳ දේ, අඩුපාඩු, වැඩිදියුණු කළ යුතු දේ හෝ එකතු කළ යුතු නිෂ්පාදන/සේවා — නිදහසේ ලියන්න.',
      consent: 'කූපනය යැවීමට සහ සේවාව වැඩිදියුණු කිරීමට නම, සම්බන්ධතාව සහ සමාලෝචනය එකතු කර භාවිත කර ඊමේල් මගින් යැවීමට මම එකඟ වෙමි.',
      submit: 'සමාලෝචනය/යෝජනාව යවන්න · කූපනය ගන්න',
      sending: 'යවමින්…',
      success: 'ලැබුණි!\nපරීක්ෂා කර පසු කූපන විස්තර ඔබගේ සම්බන්ධතාවයට (හෝ ඊමේල්) එවන්නෙමු.',
      fail: 'ස්වයංක්‍රීයව යැවීම සාර්ථක නොවිණි. පහත බොත්තමෙන් ඔබගේ ඊමේල් යෙදුමෙන් යවන්න.',
      mailto: 'ඊමේල් යෙදුමෙන් යවන්න',
      close: 'වසන්න', required: 'අවශ්‍යයි',
      errName: 'කරුණාකර නම සහ සම්බන්ධතාව ඇතුළත් කරන්න.',
      errRating: 'කරුණාකර තරු ශ්‍රේණිය තෝරන්න.',
      errReview: 'කරුණාකර සමාලෝචනය හෝ නිෂ්පාදන/සේවා යෝජනාව ලියන්න.',
      errConsent: 'කරුණාකර පෞද්ගලික තොරතුරු එකතු කිරීමට එකඟතාවය සලකුණු කරන්න.'
    },
    hi: {
      badge: '🎁 समीक्षा · सेवा सुझाव इवेंट',
      title: '💬 ईमानदार समीक्षा · सेवा सुझाव इवेंट',
      head: 'समीक्षा लिखिए और अगले ऑर्डर पर <b>खरीद सहायता शुल्क 1 बार मुफ़्त (2,000 KRW छूट)</b> का कूपन पाइए! सिर्फ़ समीक्षा ही नहीं — <b>“आपको कौन-से उत्पाद चाहिए या कौन-सी सेवा जोड़नी चाहिए”</b> बताने वाले को भी <b>वही कूपन</b> मिलेगा!',
      sub: 'अच्छी बातें और सुधार की बातें — दोनों ईमानदारी से लिखिए। समीक्षा सकारात्मक हो या नकारात्मक, हर लिखने वाले को कूपन मिलेगा। नया उत्पाद या सेवा सुझाने वाले को भी वही कूपन मिलेगा।',
      p1: 'खरीद सहायता · पार्सल · स्टोर · फ़ोन रीचार्ज · पढ़ाई-बसना · इमिग्रेशन विज़िट बुकिंग · फ़ोटो आईडी',
      p2: 'नाम व संपर्क, इस्तेमाल की गई सेवा (या 💡 ज़रूरी उत्पाद/सेवा सुझाव), 1–5 सितारे और एक ईमानदार समीक्षा या सुझाव — बस इतना ही!',
      p3: 'जाँच के बाद आपके संपर्क पर 1 बार मुफ़्त खरीद सहायता शुल्क कूपन (2,000 KRW छूट) भेजेंगे — समीक्षा हो या सुझाव, दोनों पर बराबर।',
      cta: 'समीक्षा लिखें · कूपन पाएँ',
      note: '※ कूपन अगले खरीद सहायता ऑर्डर पर 1 बार ही चलेगा (शुल्क 2,000 KRW)। सकारात्मक या नकारात्मक हर समीक्षा पर, और जोड़े जाने वाले उत्पाद या सेवा के सुझाव पर भी मिलेगा।',
      modalTitle: '💬 आपकी ईमानदार समीक्षा · उत्पाद/सेवा सुझाव',
      modalSub: 'लिखा गया विवरण केवल सेवा सुधार और कूपन भेजने में इस्तेमाल होगा।',
      name: 'नाम · संपर्क (कूपन पाने की जगह)',
      namePh: 'उदा. राहुल / 010-1234-5678 / line: rahul',
      service: 'इस्तेमाल की गई सेवा (सुझाव के लिए 💡 चुनें)',
      svc: ['खरीद सहायता', 'कन्वीनियंस स्टोर पार्सल', 'WorldPeople स्टोर', 'फ़ोन रीचार्ज', 'पढ़ाई और बसना', 'इमिग्रेशन विज़िट बुकिंग', 'AI फ़ोटो आईडी', 'अन्य', '💡 ज़रूरी उत्पाद/सेवा का सुझाव'],
      rating: 'स्टार रेटिंग (1–5)',
      ratingHint: 'चुनने के लिए तारे पर टैप करें',
      stars: ['1 — बहुत निराशाजनक', '2 — निराशाजनक', '3 — ठीक-ठाक', '4 — अच्छा', '5 — बहुत अच्छा!'],
      review: 'ईमानदार समीक्षा · उत्पाद/सेवा सुझाव',
      reviewPh: 'अच्छा क्या लगा, क्या कमी रही, क्या सुधार चाहिए या कौन-सा उत्पाद/सेवा जोड़ना चाहिए — खुलकर लिखिए।',
      consent: 'मैं सहमत हूँ कि मेरा नाम, संपर्क और समीक्षा कूपन भेजने व सेवा सुधारने के लिए एकत्र कर ईमेल से भेजी जा सकती है।',
      submit: 'समीक्षा/सुझाव भेजें · कूपन पाएँ',
      sending: 'भेजा जा रहा है…',
      success: 'आपका संदेश मिल गया!\nजाँच के बाद कूपन की जानकारी आपके संपर्क (या ईमेल) पर भेजेंगे।',
      fail: 'स्वचालित भेजना नहीं हुआ। नीचे के बटन से अपने ईमेल ऐप से भेजिए।',
      mailto: 'ईमेल ऐप से भेजें',
      close: 'बंद करें', required: 'ज़रूरी',
      errName: 'कृपया नाम और संपर्क लिखें।',
      errRating: 'कृपया स्टार रेटिंग चुनें।',
      errReview: 'कृपया समीक्षा या उत्पाद/सेवा सुझाव लिखें।',
      errConsent: 'कृपया निजी जानकारी की सहमति पर टिक करें।'
    },
    uz: {
      badge: '🎁 Sharh · xizmat taklifi aksiyasi',
      title: '💬 Halol sharh · xizmat taklifi aksiyasi',
      head: 'Sharh yozing va keyingi buyurtmada <b>xarid yordami to‘lovi 1 marta bepul (2 000 KRW chegirma)</b> kuponini oling! Faqat sharh emas — <b>“sizga qanday mahsulot kerak yoki qanday xizmat qo‘shilsa yaxshi”</b> degan fikrni yuborsangiz ham <b>xuddi shu kupon</b> beriladi!',
      sub: 'Yaxshi tomonlarni ham, kamchiliklarni ham halol yozing. Sharh ijobiy yoki salbiy bo‘lishidan qat’i nazar, yozgan har bir kishiga kupon beriladi. Yangi mahsulot yoki xizmat taklif qilganlarga ham xuddi shunday kupon beriladi.',
      p1: 'Xarid yordami · Posilka · Do‘kon · Telefon to‘ldirish · O‘qish-joylashish · Immigratsiya tashrifi · ID foto',
      p2: 'Ism va aloqa, foydalangan xizmat (yoki 💡 kerakli mahsulot/xizmat taklifi), 1–5 yulduz va bitta halol sharh yoki fikr — tamom!',
      p3: 'Tekshirgach, keyingi buyurtma uchun 1 marta bepul xarid yordami to‘lovi kuponi (2 000 KRW chegirma) aloqangizga yuboriladi — sharh yoki taklif, barobari.',
      cta: 'Sharh yozish · kupon olish',
      note: '※ Kupon keyingi xarid yordami buyurtmasida 1 marta ishlatiladi (to‘lov 2 000 KRW). Ijobiy yoki salbiy sharhga ham, qo‘shilishi kerak bo‘lgan mahsulot yoki xizmat taklifiga ham beriladi.',
      modalTitle: '💬 Sizning halol sharhingiz · mahsulot/xizmat taklifi',
      modalSub: 'Yozganlaringiz faqat xizmatni yaxshilash va kupon yuborish uchun ishlatiladi.',
      name: 'Ism · aloqa (kupon yuboriladigan joy)',
      namePh: 'Masalan: Aziz / +998 90 123 45 67 / line: aziz',
      service: 'Foydalangan xizmat (taklif uchun 💡 ni tanlang)',
      svc: ['Xarid yordami', 'Do‘kon posilkasi', 'WorldPeople do‘koni', 'Telefon to‘ldirish', 'O‘qish va joylashish', 'Immigratsiya tashrifi', 'AI ID foto', 'Boshqa', '💡 Kerakli mahsulot/xizmat taklifi'],
      rating: 'Yulduz bahosi (1–5)',
      ratingHint: 'Tanlash uchun yulduzni bosing',
      stars: ['1 — Juda yomon', '2 — Yomon', '3 — O‘rtacha', '4 — Yaxshi', '5 — Juda yaxshi!'],
      review: 'Halol sharh · mahsulot/xizmat taklifi',
      reviewPh: 'Yaxshi tomonlar, kamchiliklar, yaxshilanishi kerak narsalar yoki qo‘shilsin degan mahsulot/xizmat — bemalol yozing.',
      consent: 'Kupon yuborish va xizmatni yaxshilash uchun ism, aloqa va sharhim to‘planib, email orqali yuborilishiga roziman.',
      submit: 'Sharh/taklifni yuborish · kupon olish',
      sending: 'Yuborilmoqda…',
      success: 'Qabul qilindi!\nTekshirgach, kupon ma’lumotini aloqangizga (yoki emailingizga) yuboramiz.',
      fail: 'Avtomatik yuborish amalga oshmadi. Quyidagi tugma orqali email ilovangizdan yuboring.',
      mailto: 'Email ilovasidan yuborish',
      close: 'Yopish', required: 'majburiy',
      errName: 'Ism va aloqani kiriting.',
      errRating: 'Yulduz bahosini tanlang.',
      errReview: 'Sharh yoki mahsulot/xizmat taklifini yozing.',
      errConsent: 'Shaxsiy ma’lumotlarga rozilik belgisini qo‘ying.'
    },
    ru: {
      badge: '🎁 Акция за отзыв · предложение услуги',
      title: '💬 Акция «Честный отзыв» · предложение услуг',
      head: 'Напишите отзыв и получите купон <b>на 1 бесплатный сервисный сбор за покупку под заказ (скидка 2 000 вон)</b> на следующий заказ! Не только отзыв — расскажите, <b>«какой товар вам нужен или какую услугу стоит добавить»</b>, и получите <b>такой же купон</b>!',
      sub: 'Напишите честно и о хорошем, и о том, что можно улучшить. Купон получают все, кто написал отзыв — независимо от того, положительный он или отрицательный. За идею нового товара или услуги купон тоже такой же.',
      p1: 'Покупка под заказ · Посылки · Магазин · Пополнение телефона · Учёба и обустройство · Визит в иммиграцию · Фото на ID',
      p2: 'Имя и контакт, услуга, которой вы пользовались (или 💡 предложение товара/услуги), оценка 1–5 звёзд и честный отзыв или идея — и всё!',
      p3: 'После проверки мы отправим купон на 1 бесплатный сервисный сбор покупки под заказ (скидка 2 000 вон) на ваш контакт — за отзыв или за предложение одинаково.',
      cta: 'Написать отзыв · получить купон',
      note: '※ Купон действует один раз на следующий заказ покупки под заказ (сбор 2 000 вон). Выдаётся и за положительный, и за отрицательный отзыв, а также за предложение добавить товар или услугу.',
      modalTitle: '💬 Ваш честный отзыв · предложение товара/услуги',
      modalSub: 'Ответ используется только для улучшения сервиса и отправки купона.',
      name: 'Имя · контакт (куда отправить купон)',
      namePh: 'Например: Иван / +82 10 1234 5678 / line: ivan',
      service: 'Какой услугой пользовались (для предложения выберите 💡)',
      svc: ['Покупка под заказ', 'Посылки в магазинах', 'Магазин WorldPeople', 'Пополнение телефона', 'Учёба и обустройство', 'Визит в иммиграцию', 'AI фото на ID', 'Другое', '💡 Предложение нужного товара/услуги'],
      rating: 'Оценка (1–5 звёзд)',
      ratingHint: 'Нажмите на звезду, чтобы выбрать',
      stars: ['1 — Очень плохо', '2 — Плохо', '3 — Нормально', '4 — Хорошо', '5 — Отлично!'],
      review: 'Честный отзыв · предложение товара/услуги',
      reviewPh: 'Что понравилось, что не хватало, что улучшить или какой товар/услугу стоит добавить — пишите свободно.',
      consent: 'Я согласен на сбор и использование имени, контакта и отзыва для отправки купона и улучшения сервиса, а также на отправку по email.',
      submit: 'Отправить отзыв/предложение · получить купон',
      sending: 'Отправка…',
      success: 'Получено!\nПосле проверки мы отправим информацию о купоне на ваш контакт (или email).',
      fail: 'Автоматическая отправка не удалась. Нажмите кнопку ниже, чтобы отправить из почтового приложения.',
      mailto: 'Отправить из почтового приложения',
      close: 'Закрыть', required: 'обязательно',
      errName: 'Укажите имя и контакт.',
      errRating: 'Выберите оценку.',
      errReview: 'Напишите отзыв или предложение товара/услуги.',
      errConsent: 'Отметьте согласие на обработку персональных данных.'
    }
  };

  /* ---------- language ---------- */
  function detectLang() {
    try {
      if (window.WP_LANG && LANGS.indexOf(window.WP_LANG) >= 0) return window.WP_LANG;
      var saved = localStorage.getItem('wp-lang');
      if (saved && LANGS.indexOf(saved) >= 0) return saved;
    } catch (e) {}
    var dl = document.body && document.body.getAttribute('data-store-lang');
    if (dl && LANGS.indexOf(dl) >= 0) return dl;
    var h = (document.documentElement.getAttribute('lang') || '').toLowerCase().split('-')[0];
    if (MAP[h]) return MAP[h];
    var prefs = [];
    try {
      if (navigator.languages && navigator.languages.length) prefs = navigator.languages;
      else if (navigator.language) prefs = [navigator.language];
    } catch (e) {}
    for (var i = 0; i < prefs.length; i++) {
      var c = String(prefs[i] || '').toLowerCase().split('-')[0];
      if (MAP[c]) return MAP[c];
    }
    return 'en';
  }
  var lang = detectLang();
  function tr(k) { var row = T[lang] || T.ko; return row[k] != null ? row[k] : T.ko[k]; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- styles (injected) ---------- */
  var CSS = ''
    + '.wpr-sec{padding:26px 0 10px}'
    + '.wpr-box{position:relative;overflow:hidden;border-radius:26px;border:2px solid #FF7A45;'
    + 'background:linear-gradient(135deg,#FFF8EC 0%,#FFEBD6 55%,#FFDFC4 100%);'
    + 'box-shadow:0 22px 50px -28px rgba(180,70,20,.55);padding:26px 26px 24px;'
    + 'font-family:"Manrope","Noto Sans KR","Noto Sans Thai","Noto Sans",system-ui,sans-serif;color:#1B1F1D}'
    + '.wpr-box::after{content:"🎟️";position:absolute;right:-14px;top:-18px;font-size:120px;opacity:.14;transform:rotate(14deg);pointer-events:none}'
    + '.wpr-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 10px;position:relative;z-index:1}'
    + '.wpr-badge{display:inline-flex;align-items:center;gap:6px;background:#FF5A2D;color:#fff;font-weight:800;font-size:13px;'
    + 'letter-spacing:.02em;padding:7px 14px;border-radius:999px;box-shadow:0 8px 18px -10px rgba(255,90,45,.9)}'
    + '.wpr-off{display:inline-flex;align-items:center;background:#1C2321;color:#C9F24D;font-weight:800;font-size:12.5px;padding:7px 12px;border-radius:999px}'
    + '.wpr-title{margin:0 0 8px;font-size:clamp(20px,2.6vw,28px);line-height:1.3;font-weight:900;letter-spacing:-.03em;position:relative;z-index:1}'
    + '.wpr-head{margin:0 0 8px;font-size:clamp(15.5px,1.7vw,19px);line-height:1.55;font-weight:800;position:relative;z-index:1}'
    + '.wpr-head b{color:#D9380B;font-weight:900;background:linear-gradient(transparent 58%,#FFD65C 58%);padding:0 2px}'
    + '.wpr-sub{margin:0 0 14px;font-size:14.5px;line-height:1.7;color:#3A423F;font-weight:600;max-width:70ch;position:relative;z-index:1}'
    + '.wpr-list{list-style:none;margin:0 0 16px;padding:0;display:grid;gap:7px;position:relative;z-index:1}'
    + '.wpr-list li{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;line-height:1.6;color:#2B3330;font-weight:600}'
    + '.wpr-list li::before{content:"✔";flex:none;width:20px;height:20px;border-radius:50%;background:#FF5A2D;color:#fff;font-size:11px;'
    + 'font-weight:900;display:inline-flex;align-items:center;justify-content:center;margin-top:2px}'
    + '.wpr-cta-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;position:relative;z-index:1}'
    + '.wpr-cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:14px 26px;border:0;border-radius:999px;'
    + 'background:#FF5A2D;color:#fff;font:800 16px/1.25 inherit;font-family:inherit;cursor:pointer;letter-spacing:-.01em;'
    + 'box-shadow:0 16px 30px -14px rgba(255,90,45,.95);transition:transform .15s,background .2s;-webkit-tap-highlight-color:transparent}'
    + '.wpr-cta:hover{background:#E2450F;transform:translateY(-2px)}'
    + '.wpr-cta:active{transform:scale(.98)}'
    + '.wpr-cta:focus-visible{outline:3px solid #1C2321;outline-offset:3px}'
    + '.wpr-note{margin:12px 0 0;font-size:12px;line-height:1.65;color:#6A4A3A;position:relative;z-index:1}'
    + '@media (max-width:600px){.wpr-sec{padding:18px 0 6px}.wpr-box{padding:20px 16px 18px;border-radius:22px}.wpr-sub{font-size:14px}'
    + '.wpr-list li{font-size:13px}.wpr-cta{width:100%;min-height:54px;font-size:16.5px}.wpr-title{font-size:21px}}'
    /* modal */
    + '.wpr-veil{position:fixed;inset:0;z-index:2147483200;background:rgba(12,16,15,.55);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);'
    + 'display:flex;align-items:flex-end;justify-content:center;opacity:0;pointer-events:none;transition:opacity .2s}'
    + '.wpr-veil[data-open="1"]{opacity:1;pointer-events:auto}'
    + '@media (min-width:641px){.wpr-veil{align-items:center;padding:24px}}'
    + '.wpr-card{width:100%;max-width:580px;max-height:94vh;overflow-y:auto;background:#fff;border:1px solid #E4DCD4;border-radius:24px;'
    + 'box-shadow:0 40px 90px -30px rgba(12,18,16,.6);transform:translateY(14px);transition:transform .2s;'
    + 'font:400 15px/1.65 "Manrope","Noto Sans KR","Noto Sans Thai","Noto Sans",system-ui,sans-serif;color:#121615}'
    + '.wpr-veil[data-open="1"] .wpr-card{transform:none}'
    + '.wpr-mhead{display:flex;align-items:flex-start;gap:12px;padding:20px 22px 0;background:linear-gradient(135deg,#FFF8EC,#FFEBD6);border-radius:24px 24px 0 0}'
    + '.wpr-mhead h2{margin:0;font-size:20px;font-weight:900;letter-spacing:-.02em;line-height:1.35}'
    + '.wpr-mhead p{margin:4px 0 0;font-size:13px;color:#57605D}'
    + '.wpr-x{margin-left:auto;flex:none;width:36px;height:36px;border-radius:50%;border:1px solid #DDE2E0;background:#fff;color:#4B5551;font-size:19px;line-height:1;cursor:pointer}'
    + '.wpr-mbody{padding:16px 22px 22px;display:flex;flex-direction:column;gap:12px}'
    + '.wpr-f{display:flex;flex-direction:column;gap:5px;margin:0}'
    + '.wpr-f label,.wpr-flab{font-size:13.5px;font-weight:800;color:#333B39}'
    + '.wpr-f .req{color:#D9380B;margin-left:3px}'
    + '.wpr-f input,.wpr-f select,.wpr-f textarea{font:inherit;font-size:15px;color:#121615;background:#fff;border:1px solid #CBD4D0;border-radius:12px;padding:11px 13px;width:100%;box-sizing:border-box}'
    + '.wpr-f textarea{min-height:110px;resize:vertical;line-height:1.6}'
    + '.wpr-f input:focus,.wpr-f select:focus,.wpr-f textarea:focus{outline:2px solid #FF5A2D;outline-offset:1px;border-color:#FF5A2D}'
    + '.wpr-stars{display:flex;gap:6px;flex-wrap:wrap}'
    + '.wpr-stars label{position:relative;cursor:pointer;display:inline-flex;flex-direction:column;align-items:center;gap:2px;'
    + 'border:1px solid #DDE2E0;border-radius:14px;padding:7px 10px;min-width:56px;background:#fff;font-weight:800;font-size:11.5px;color:#57605D;transition:.15s}'
    + '.wpr-stars input{position:absolute;opacity:0;width:1px;height:1px}'
    + '.wpr-stars .st{font-size:22px;line-height:1;color:#C9CFCC}'
    + '.wpr-stars label.on,.wpr-stars label:has(input:checked){border-color:#FF5A2D;background:#FFF3EA;color:#D9380B}'
    + '.wpr-stars label.on .st,.wpr-stars label:has(input:checked) .st{color:#FFB400}'
    + '.wpr-stars label:focus-within{outline:2px solid #FF5A2D;outline-offset:1px}'
    + '.wpr-hint{font-size:12.5px;color:#8A4B2E;font-weight:700;min-height:18px}'
    + '.wpr-consent{display:flex;gap:9px;align-items:flex-start;font-size:12.5px;line-height:1.55;color:#4A5451;font-weight:600}'
    + '.wpr-consent input{flex:none;width:18px;height:18px;margin-top:2px;accent-color:#FF5A2D}'
    + '.wpr-msg{margin:0;font-size:13.5px;font-weight:800;line-height:1.55;white-space:pre-line}'
    + '.wpr-msg.ok{color:#1C6B3A}.wpr-msg.err{color:#C0261B}'
    + '.wpr-submit{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:13px 20px;border:0;border-radius:999px;'
    + 'background:#FF5A2D;color:#fff;font:800 15.5px/1.2 inherit;font-family:inherit;cursor:pointer;box-shadow:0 14px 26px -14px rgba(255,90,45,.9)}'
    + '.wpr-submit[disabled]{opacity:.6;cursor:default}'
    + '.wpr-mailto{display:none;align-items:center;justify-content:center;min-height:46px;padding:11px 18px;border-radius:999px;border:1.5px solid #1C2321;'
    + 'background:#fff;color:#1C2321;font-weight:800;font-size:14px;text-decoration:none;text-align:center}'
    + '.wpr-mailto[href]{display:inline-flex}'
    + '@media (max-width:520px){.wpr-mbody{padding:14px 16px 18px}.wpr-mhead{padding:16px 16px 0}}';

  /* ---------- section ---------- */
  var SVC_LABELS = {};
  function renderSection() {
    var host = document.querySelector('[data-wp-review]');
    if (!host) return;
    var svc = tr('svc');
    SVC_LABELS = {};
    for (var i = 0; i < SVC_KEYS.length; i++) SVC_LABELS[SVC_KEYS[i]] = svc[i] || svc[svc.length - 1];
    var opts = '';
    for (var j = 0; j < SVC_KEYS.length; j++) {
      opts += '<option value="' + SVC_KEYS[j] + '">' + esc(svc[j]) + '</option>';
    }
    var stars = '';
    for (var k = 1; k <= 5; k++) {
      stars += '<label data-star="' + k + '"><input type="radio" name="wpr-rating" value="' + k + '"><span class="st">★</span><span>' + k + '</span></label>';
    }
    var hostInWrap = host.querySelector('.wrap');
    host.innerHTML =
      '<div class="wpr-sec"><div class="' + (host.getAttribute('data-wp-review') === 'full' ? '' : 'wrap') + '">'
      + '<div class="wpr-box" lang="' + lang + '">'
      +   '<div class="wpr-top"><span class="wpr-badge">' + esc(tr('badge')) + '</span><span class="wpr-off">2,000 KRW OFF · 1×</span></div>'
      +   '<h2 class="wpr-title">' + esc(tr('title')) + '</h2>'
      +   '<p class="wpr-head">' + tr('head') + '</p>'
      +   '<p class="wpr-sub">' + esc(tr('sub')) + '</p>'
      +   '<ul class="wpr-list"><li>' + esc(tr('p1')) + '</li><li>' + esc(tr('p2')) + '</li><li>' + esc(tr('p3')) + '</li></ul>'
      +   '<div class="wpr-cta-row"><button type="button" class="wpr-cta" data-wpr-open>💬 ' + esc(tr('cta')) + ' →</button></div>'
      +   '<p class="wpr-note">' + esc(tr('note')) + '</p>'
      + '</div></div></div>';

    if (!document.getElementById('wpr-modal')) buildModal();
    bindSection();
  }

  /* ---------- modal ---------- */
  var veil, form, msgEl, submitBtn, mailtoEl, ratingHintEl;
  function buildModal() {
    veil = document.createElement('div');
    veil.className = 'wpr-veil'; veil.id = 'wpr-modal'; veil.setAttribute('data-open', '0');
    veil.innerHTML =
      '<div class="wpr-card" role="dialog" aria-modal="true" aria-labelledby="wpr-mtitle">'
      + '<div class="wpr-mhead"><div><h2 id="wpr-mtitle"></h2><p data-wpr="modalSub"></p></div>'
      + '<button type="button" class="wpr-x" data-wpr-close aria-label="Close">✕</button></div>'
      + '<form class="wpr-mbody" novalidate>'
      +   '<div class="wpr-f"><label for="wpr-name"><span data-wpr="name"></span><span class="req">*</span></label>'
      +     '<input id="wpr-name" name="name" type="text" autocomplete="name" required></div>'
      +   '<div class="wpr-f"><label for="wpr-service"><span data-wpr="service"></span></label>'
      +     '<select id="wpr-service" name="service"></select></div>'
      +   '<div class="wpr-f"><span class="wpr-flab"><span data-wpr="rating"></span><span class="req">*</span></span>'
      +     '<div class="wpr-stars" role="radiogroup" aria-label="Rating">' + (function(){var o='';for(var k=1;k<=5;k++){o+='<label data-star="'+k+'"><input type="radio" name="wpr-rating" value="'+k+'"><span class="st">★</span><span>'+k+'</span></label>';}return o;})() + '</div>'
      +     '<div class="wpr-hint" data-wpr-hint></div></div>'
      +   '<div class="wpr-f"><label for="wpr-review"><span data-wpr="review"></span><span class="req">*</span></label>'
      +     '<textarea id="wpr-review" name="review" required></textarea></div>'
      +   '<label class="wpr-consent"><input type="checkbox" id="wpr-consent" name="consent" required><span data-wpr="consent"></span></label>'
      +   '<p class="wpr-msg" data-wpr-msg role="status" aria-live="polite"></p>'
      +   '<button type="submit" class="wpr-submit" data-wpr-submit></button>'
      +   '<a class="wpr-mailto" data-wpr-mailto href="#">✉</a>'
      + '</form></div>';
    document.body.appendChild(veil);
    form = veil.querySelector('form');
    msgEl = veil.querySelector('[data-wpr-msg]');
    submitBtn = veil.querySelector('[data-wpr-submit]');
    mailtoEl = veil.querySelector('[data-wpr-mailto]');
    ratingHintEl = veil.querySelector('[data-wpr-hint]');

    veil.addEventListener('click', function (e) {
      if (e.target === veil || (e.target.closest && e.target.closest('[data-wpr-close]'))) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && veil.getAttribute('data-open') === '1') closeModal();
    });
    form.addEventListener('change', function (e) {
      if (e.target && e.target.name === 'wpr-rating') syncStars();
    });
    form.addEventListener('input', function () { updateMailto(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); doSubmit(); });
    syncModalLang();
  }
  function syncStars() {
    var sel = form.querySelector('input[name="wpr-rating"]:checked');
    var v = sel ? sel.value : '';
    form.querySelectorAll('.wpr-stars label').forEach(function (l) {
      l.classList.toggle('on', l.getAttribute('data-star') === v);
    });
    if (ratingHintEl) ratingHintEl.textContent = v ? (tr('stars')[parseInt(v, 10) - 1] || '') : tr('ratingHint');
  }
  function syncModalLang() {
    if (!veil) return;
    veil.querySelector('#wpr-mtitle').textContent = tr('modalTitle');
    veil.querySelector('[data-wpr="modalSub"]').textContent = tr('modalSub');
    veil.querySelector('[data-wpr="name"]').textContent = tr('name');
    veil.querySelector('#wpr-name').placeholder = tr('namePh');
    veil.querySelector('[data-wpr="service"]').textContent = tr('service');
    var sel = veil.querySelector('#wpr-service');
    var cur = sel.value;
    sel.innerHTML = '';
    var svc = tr('svc');
    SVC_LABELS = {};
    for (var i = 0; i < SVC_KEYS.length; i++) {
      SVC_LABELS[SVC_KEYS[i]] = svc[i] || svc[svc.length - 1];
      var o = document.createElement('option'); o.value = SVC_KEYS[i]; o.textContent = svc[i] || svc[svc.length - 1];
      sel.appendChild(o);
    }
    if (cur) sel.value = cur;
    veil.querySelector('[data-wpr="rating"]').textContent = tr('rating');
    veil.querySelector('[data-wpr="review"]').textContent = tr('review');
    veil.querySelector('#wpr-review').placeholder = tr('reviewPh');
    veil.querySelector('[data-wpr="consent"]').textContent = tr('consent');
    submitBtn.textContent = tr('submit');
    mailtoEl.textContent = '✉ ' + tr('mailto');
    ratingHintEl.textContent = tr('ratingHint');
    veil.querySelector('.wpr-card').setAttribute('lang', lang);
    syncStars();
  }
  function openModal() {
    if (!veil) buildModal();
    syncModalLang();
    msgEl.textContent = ''; msgEl.className = 'wpr-msg';
    mailtoEl.removeAttribute('href');
    veil.setAttribute('data-open', '1');
    document.documentElement.style.overflow = 'hidden';
    try { if (window.gtag) window.gtag('event', 'review_form_open', { language: lang }); } catch (e) {}
    setTimeout(function () { var n = veil.querySelector('#wpr-name'); if (n) n.focus(); }, 60);
  }
  function closeModal() {
    if (!veil) return;
    veil.setAttribute('data-open', '0');
    document.documentElement.style.overflow = '';
  }

  /* ---------- payload / submit ---------- */
  function readForm() {
    var f = {
      name: veil.querySelector('#wpr-name').value.trim(),
      serviceKey: veil.querySelector('#wpr-service').value,
      service: SVC_LABELS[veil.querySelector('#wpr-service').value] || '',
      rating: (veil.querySelector('input[name="wpr-rating"]:checked') || {}).value || '',
      review: veil.querySelector('#wpr-review').value.trim(),
      consent: veil.querySelector('#wpr-consent').checked,
      lang: lang
    };
    return f;
  }
  function bodyText(f) {
    var L = [];
    L.push('[WorldPeople] ' + tr('modalTitle'));
    L.push(tr('name') + ': ' + (f.name || ''));
    L.push(tr('service') + ': ' + (f.service || ''));
    L.push(tr('rating') + ': ' + (f.rating ? f.rating + ' / 5' : ''));
    L.push('');
    L.push(f.review || '');
    L.push('');
    L.push('Page: ' + location.href);
    L.push('— WorldPeople review event (' + f.lang + ')');
    return L.join('\n');
  }
  function mailtoHref(f) {
    var subject = '[WorldPeople] Review — ' + (f.name || 'Review') + ' (' + (f.rating || '-') + '/5)';
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyText(f));
  }
  function updateMailto() {
    if (!mailtoEl) return;
    var f = readForm();
    mailtoEl.setAttribute('href', (f.name || f.review) ? mailtoHref(f) : '#');
  }
  function setMsg(kind, text) {
    msgEl.className = 'wpr-msg ' + kind;
    msgEl.textContent = text;
  }
  function sendFields(f) {
    var payload = {
      name: f.name,
      contact: f.name,
      service: f.service,
      rating: f.rating + ' / 5',
      review: f.review,
      page: location.href,
      language: f.lang,
      consent: f.consent ? 'yes' : 'no',
      _subject: '[WorldPeople] 💬 솔직 이용 후기·제안 — ' + (f.name || '') + ' (' + (f.rating || '-') + '★)',
      _template: 'table',
      _captcha: 'false',
      _honey: ''
    };
    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        var ok = r.ok && (j.success === true || j.success === 'true' || j.success === 'success');
        return { ok: !!ok, status: r.status, raw: j };
      });
    }).catch(function (err) { return { ok: false, status: 0, error: String(err) }; });
  }
  function doSubmit() {
    var f = readForm();
    if (!f.name) { veil.querySelector('#wpr-name').focus(); setMsg('err', tr('errName')); return; }
    if (!f.rating) { setMsg('err', tr('errRating')); return; }
    if (!f.review) { veil.querySelector('#wpr-review').focus(); setMsg('err', tr('errReview')); return; }
    if (!f.consent) { setMsg('err', tr('errConsent')); return; }
    submitBtn.disabled = true;
    submitBtn.textContent = tr('sending');
    setMsg('', '');
    sendFields(f).then(function (res) {
      submitBtn.disabled = false;
      submitBtn.textContent = tr('submit');
      if (res.ok) {
        setMsg('ok', tr('success'));
        mailtoEl.setAttribute('href', mailtoHref(f));
        try { form.reset(); syncStars(); } catch (e) {}
        try { if (window.gtag) window.gtag('event', 'review_submit', { language: f.lang, rating: f.rating, service: f.serviceKey }); } catch (e) {}
      } else {
        setMsg('err', tr('fail'));
        mailtoEl.setAttribute('href', mailtoHref(f));
      }
    });
  }

  /* ---------- language sync ---------- */
  function applyLang(l) {
    if (l && LANGS.indexOf(l) >= 0) lang = l;
    else lang = detectLang();
    renderSection();
    if (veil) syncModalLang();
  }
  window.WPReview = { apply: applyLang, open: openModal, close: closeModal };

  function bindSection() {
    document.querySelectorAll('[data-wpr-open]').forEach(function (b) {
      if (b.dataset.wprBound) return;
      b.dataset.wprBound = '1';
      b.addEventListener('click', function (e) { e.preventDefault(); openModal(); });
    });
  }

  function boot() {
    var st = document.createElement('style');
    st.id = 'wpr-style';
    st.textContent = CSS;
    document.head.appendChild(st);
    renderSection();
    /* wrap the life-page language hook */
    try {
      var prev = window.WP_ONLANG;
      window.WP_ONLANG = function (l) { applyLang(l); if (typeof prev === 'function') prev(l); };
    } catch (e) {}
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('.hx-lang-btn');
      if (b) setTimeout(function () { applyLang(b.getAttribute('data-hx-lang')); }, 0);
    });
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t && (t.id === 'langSelect' || (t.closest && t.closest('.lang-pick')))) {
        setTimeout(function () { applyLang(t.value); }, 0);
      }
    });
    /* observe html lang / body class+data-store-lang changes (home.js, life i18n, store pick) */
    try {
      var mo = new MutationObserver(function () { applyLang(detectLang()); });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
      if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-store-lang'] });
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.WPReview = window.WPReview || { apply: applyLang, open: openModal, close: closeModal };
})();
