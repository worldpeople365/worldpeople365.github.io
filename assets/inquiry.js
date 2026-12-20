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
  var LANGS = ['ko', 'en', 'th', 'vi', 'id', 'km', 'my', 'lo', 'si', 'hi', 'uz', 'ru'];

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
    },
    id: {
      fab: 'Tanya cepat 1 detik', fabSub: 'Balasan cepat', ctaPhoto: 'Tanya cepat 1 detik · minta penawaran',
      title: 'Tanya cepat',
      subtitle: 'Cukup nama, cara menghubungi, dan apa yang Anda butuhkan. Kami balas lewat email dalam 1 hari kerja.',
      name: 'Nama', namePh: 'mis. Somchai / Min-su',
      email: 'Email', emailPh: 'Email untuk menerima balasan',
      phone: 'Telepon · LINE · Zalo (opsional)', phonePh: 'mis. +62 812 3456 7890 / line: somchai',
      type: 'Jenis pertanyaan', message: 'Pesan', messagePh: 'Tanyakan apa saja. Anda bisa mengirim foto atau dokumen lewat email balasan kami.',
      consent: 'Saya setuju nama, kontak, dan pesan ini dikumpulkan dan dikirim lewat email untuk menjawab pertanyaan ini.',
      photoNote: 'Untuk foto ID, balas email kami dengan 1–2 selfie biasa.',
      spec: 'Ukuran foto', backdrop: 'Latar', receipt: 'Pengiriman',
      submit: 'Kirim pertanyaan', sending: 'Mengirim…',
      success: 'Pertanyaan Anda sudah kami terima!\nKami balas lewat email dalam 1 hari kerja.',
      fail: 'Pengiriman otomatis gagal. Silakan gunakan tombol di bawah untuk mengirim dari aplikasi email Anda.',
      mailto: 'Kirim dari aplikasi email', copy: 'Salin pesan', copied: 'Disalin',
      close: 'Tutup', required: 'wajib',
      typePhoto: 'Foto ID jas AI', typeParcel: 'Paket · pengiriman', typeProxy: 'Jasa titip beli',
      typeVisa: 'Imigrasi · visa', typeOther: 'Situs web · lainnya',
      specResume: 'CV 3,5×4,5 cm', specVisa: 'Visa 3,5×4,5 cm', specPassport: 'Paspor 35×45 mm', specOther: 'Lainnya (tulis di bawah)',
      bgWhite: 'Putih', bgBlue: 'Biru muda', bgGray: 'Abu-abu muda',
      rcDigital: 'Hanya file JPG (email)', rcPrint: 'Cetak + kirim ke rumah',
      byEmail: 'Email', byPhone: 'Telepon / pesan'
    },
    km: {
      fab: 'សួរត្រឹម 1 វិនាទី', fabSub: 'ឆ្លើយលឿន', ctaPhoto: 'សួរត្រឹម 1 វិនាទី · សុំតម្លៃ',
      title: 'សួររហ័ស',
      subtitle: 'ប្រាប់ឈ្មោះ វិធីទាក់ទង និងអ្វីដែលអ្នកត្រូវការ។ យើងនឹងឆ្លើយតាមអ៊ីមែលក្នុងរយៈពេល 1 ថ្ងៃធ្វើការ។',
      name: 'ឈ្មោះ', namePh: 'ឧ. Somchai / Min-su',
      email: 'អ៊ីមែល', emailPh: 'អ៊ីមែលសម្រាប់ទទួលចម្លើយ',
      phone: 'ទូរស័ព្ទ · LINE · Zalo (ស្រេចចិត្ត)', phonePh: 'ឧ. +855 12 345 678 / line: somchai',
      type: 'ប្រភេទសំណួរ', message: 'សារ', messagePh: 'សួរអ្វីក៏បាន។ អ្នកអាចផ្ញើរូបថត ឬឯកសារមកតាមអ៊ីមែលឆ្លើយតបរបស់យើង។',
      consent: 'ខ្ញុំយល់ព្រមឲ្យប្រមូល និងប្រើឈ្មោះ ទំនាក់ទំនង និងសារនេះ ដើម្បីឆ្លើយសំណួរ ហើយផ្ញើតាមអ៊ីមែល។',
      photoNote: 'សម្រាប់រូបថតអត្តសញ្ញាណ សូមឆ្លើយតបអ៊ីមែលរបស់យើងជាមួយរូប selfie 1–2 សន្លឹក។',
      spec: 'ទំហំរូបថត', backdrop: 'ផ្ទៃខាងក្រោយ', receipt: 'ការទទួល',
      submit: 'ផ្ញើសំណួរ', sending: 'កំពុងផ្ញើ…',
      success: 'បានទទួលសំណួររបស់អ្នកហើយ!\nយើងនឹងឆ្លើយតាមអ៊ីមែលក្នុងរយៈពេល 1 ថ្ងៃធ្វើការ។',
      fail: 'ការផ្ញើស្វ័យប្រវត្តិមិនបានសម្រេច។ សូមប្រើប៊ូតុងខាងក្រោមដើម្បីផ្ញើពីកម្មវិធីអ៊ីមែលរបស់អ្នក។',
      mailto: 'បើកកម្មវិធីអ៊ីមែល', copy: 'ចម្លងសារ', copied: 'បានចម្លង',
      close: 'បិទ', required: 'ចាំបាច់',
      typePhoto: 'រូបថតអត្តសញ្ញាណឈុតឆុយ AI', typeParcel: 'កញ្ចប់ · ផ្ញើទំនិញ', typeProxy: 'សេវាទិញជំនួស',
      typeVisa: 'អន្តោប្រវេសន៍ · ទិដ្ឋាការ', typeOther: 'គេហទំព័រ · ផ្សេងៗ',
      specResume: 'ប្រវត្តិរូប 3.5×4.5 សម', specVisa: 'ទិដ្ឋាការ 3.5×4.5 សម', specPassport: 'លិខិតឆ្លងដែន 35×45 មម', specOther: 'ផ្សេងៗ (សរសេរខាងក្រោម)',
      bgWhite: 'ស', bgBlue: 'ខៀវស្រាល', bgGray: 'ប្រផេះស្រាល',
      rcDigital: 'តែឯកសារ JPG (អ៊ីមែល)', rcPrint: 'បោះពុម្ព + ដឹកជញ្ជូនដល់ផ្ទះ',
      byEmail: 'អ៊ីមែល', byPhone: 'ទូរស័ព្ទ / អ្នកនាំសារ'
    },
    my: {
      fab: '၁ စက္ကန့် မေးခွန်း', fabSub: 'အမြန်ဖြေကြား', ctaPhoto: '၁ စက္ကန့် မေးခွန်း · စျေးနှုန်းမေးရန်',
      title: 'အမြန်မေးခွန်း',
      subtitle: 'နာမည်၊ ဆက်သွယ်နည်းနဲ့ လိုအပ်တာကို ရေးပေးပါ။ အလုပ်ရက် ၁ ရက်အတွင်း အီးမေးလ်နဲ့ ပြန်ဖြေပါမည်။',
      name: 'နာမည်', namePh: 'ဥပမာ Somchai / Min-su',
      email: 'အီးမေးလ်', emailPh: 'အဖြေလက်ခံမည့် အီးမေးလ်',
      phone: 'ဖုန်း · LINE · Zalo (မဖြည့်လည်းရ)', phonePh: 'ဥပမာ +95 9 123 456 789 / line: somchai',
      type: 'မေးခွန်းအမျိုးအစား', message: 'မက်ဆေ့ချ်', messagePh: 'ဘာမဆို မေးနိုင်ပါသည်။ ဓာတ်ပုံ သို့မဟုတ် စာရွက်စာတမ်းများကို ကျွန်ုပ်တို့အဖြေအီးမေးလ်သို့ ပို့နိုင်ပါသည်။',
      consent: 'ဤမေးခွန်းကို ဖြေရန် ကျွန်ုပ်၏နာမည်၊ ဆက်သွယ်ရန်အချက်အလက်နှင့် မက်ဆေ့ချ်ကို စုဆောင်း၍ အီးမေးလ်ဖြင့် ပို့ဆောင်ရန် သဘောတူပါသည်။',
      photoNote: 'ID ဓာတ်ပုံအတွက် ကျွန်ုပ်တို့အဖြေအီးမေးလ်သို့ သာမန် selfie ၁–၂ ပုံ ပြန်ပို့ပေးပါ။',
      spec: 'ဓာတ်ပုံအရွယ်အစား', backdrop: 'နောက်ခံအရောင်', receipt: 'လက်ခံပုံ',
      submit: 'မေးခွန်းပို့ရန်', sending: 'ပို့နေသည်…',
      success: 'သင့်မေးခွန်းကို လက်ခံရရှိပါပြီ!\nအလုပ်ရက် ၁ ရက်အတွင်း အီးမေးလ်ဖြင့် ပြန်ဖြေပါမည်။',
      fail: 'အလိုအလျောက်ပို့ရန် မအောင်မြင်ပါ။ အောက်ပါခလုတ်ဖြင့် သင့်အီးမေးလ်အက်ပ်မှ ပို့ပေးပါ။',
      mailto: 'အီးမေးလ်အက်ပ်ဖွင့်ရန်', copy: 'စာကို ကူးယူရန်', copied: 'ကူးယူပြီး',
      close: 'ပိတ်ရန်', required: 'လိုအပ်သည်',
      typePhoto: 'AI ဝတ်စုံ ID ဓာတ်ပုံ', typeParcel: 'ပါဆယ် · ပို့ဆောင်ရန်', typeProxy: 'ဝယ်ယူပေးမှု ဝန်ဆောင်မှု',
      typeVisa: 'လူဝင်မှုကြီးကြပ်ရေး · ဗီဇာ', typeOther: 'ဝက်ဘ်ဆိုက် · အခြား',
      specResume: 'CV 3.5×4.5 စင်တီမီတာ', specVisa: 'ဗီဇာ 3.5×4.5 စင်တီမီတာ', specPassport: 'ပတ်စ်ပို့ 35×45 မီလီမီတာ', specOther: 'အခြား (အောက်တွင်ရေးပါ)',
      bgWhite: 'အဖြူ', bgBlue: 'အပြာနု', bgGray: 'မီးခိုးနု',
      rcDigital: 'JPG ဖိုင်သာ (အီးမေးလ်)', rcPrint: 'ပရင့်ထုတ် + အိမ်အထိပို့',
      byEmail: 'အီးမေးလ်', byPhone: 'ဖုန်း / မက်ဆင်ဂျာ'
    },
    lo: {
      fab: 'ຖາມ 1 ວິນາທີ', fabSub: 'ຕອບໄວ', ctaPhoto: 'ຖາມ 1 ວິນາທີ · ຂໍລາຄາ',
      title: 'ຖາມດ່ວນ',
      subtitle: 'ບອກຊື່, ຊ່ອງທາງຕິດຕໍ່ ແລະ ເລື່ອງທີ່ຕ້ອງການ. ພວກເຮົາຕອບທາງອີເມວພາຍໃນ 1 ວັນທຳການ.',
      name: 'ຊື່', namePh: 'ເຊັ່ນ: Somchai / Min-su',
      email: 'ອີເມວ', emailPh: 'ອີເມວສຳລັບຮັບຄຳຕອບ',
      phone: 'ໂທລະສັບ · LINE · Zalo (ບໍ່ບັງຄັບ)', phonePh: 'ເຊັ່ນ: +856 20 1234 5678 / line: somchai',
      type: 'ປະເພດຄຳຖາມ', message: 'ຂໍ້ຄວາມ', messagePh: 'ພິມຄຳຖາມໄດ້ເລີຍ. ສົ່ງຮູບ ຫຼື ເອກະສານມາທາງອີເມວຕອບກັບໄດ້.',
      consent: 'ຂ້ອຍຍິນຍອມໃຫ້ເກັບ ແລະ ໃຊ້ຊື່, ຊ່ອງທາງຕິດຕໍ່ ແລະ ຂໍ້ຄວາມນີ້ ເພື່ອຕອບຄຳຖາມ ແລະ ສົ່ງທາງອີເມວ.',
      photoNote: 'ສຳລັບຮູບຕິດບັດ ສົ່ງຮູບເຊວຟີທຳມະດາ 1–2 ຮູບມາທາງອີເມວຕອບກັບໄດ້ເລີຍ.',
      spec: 'ຂະໜາດຮູບ', backdrop: 'ສີພື້ນຫຼັງ', receipt: 'ການຮັບສິນຄ້າ',
      submit: 'ສົ່ງຄຳຖາມ', sending: 'ກຳລັງສົ່ງ…',
      success: 'ໄດ້ຮັບຄຳຖາມແລ້ວ!\nພວກເຮົາຈະຕອບທາງອີເມວພາຍໃນ 1 ວັນທຳການ.',
      fail: 'ສົ່ງອັດຕະໂນມັດບໍ່ສຳເລັດ. ກະລຸນາກົດປຸ່ມຂ້າງລຸ່ມເພື່ອສົ່ງຈາກແອັບອີເມວຂອງທ່ານ.',
      mailto: 'ເປີດແອັບອີເມວ', copy: 'ຄັດລອກຂໍ້ຄວາມ', copied: 'ຄັດລອກແລ້ວ',
      close: 'ປິດ', required: 'ຈຳເປັນ',
      typePhoto: 'ຮູບຕິດບັດຊຸດສູດ AI', typeParcel: 'ພັສດຸ · ສົ່ງເຄື່ອງ', typeProxy: 'ບໍລິການຊື້ແທນ',
      typeVisa: 'ຄົນເຂົ້າເມືອງ · ວີຊາ', typeOther: 'ເວັບໄຊ · ອື່ນໆ',
      specResume: 'ເຣຊູເມ 3.5×4.5 ຊມ', specVisa: 'ວີຊາ 3.5×4.5 ຊມ', specPassport: 'ໜັງສືຜ່ານແດນ 35×45 ມມ', specOther: 'ອື່ນໆ (ລະບຸຂ້າງລຸ່ມ)',
      bgWhite: 'ຂາວ', bgBlue: 'ຟ້າອ່ອນ', bgGray: 'ເທົາອ່ອນ',
      rcDigital: 'ໄຟລ໌ JPG ທາງອີເມວ', rcPrint: 'ພິມ + ສົ່ງເຖິງບ້ານ',
      byEmail: 'ອີເມວ', byPhone: 'ໂທລະສັບ / ເມັສເຊັນເຈີ'
    },
    si: {
      fab: 'තත්පර 1ක විමසීම', fabSub: 'ඉක්මන් පිළිතුර', ctaPhoto: 'තත්පර 1ක විමසීම · මිල ඉල්ලන්න',
      title: 'ඉක්මන් විමසීම',
      subtitle: 'ඔබේ නම, සම්බන්ධ වන ක්‍රමය සහ අවශ්‍ය දේ ලියන්න. එක් වැඩ කරන දිනක් ඇතුළත ඊමේල් මගින් පිළිතුරු දෙමු.',
      name: 'නම', namePh: 'උදා: Somchai / Min-su',
      email: 'ඊමේල්', emailPh: 'පිළිතුර ලැබෙන ඊමේල් ලිපිනය',
      phone: 'දුරකථන · LINE · Zalo (අත්‍යවශ්‍ය නැත)', phonePh: 'උදා: +94 71 234 5678 / line: somchai',
      type: 'ප්‍රශ්න වර්ගය', message: 'පණිවිඩය', messagePh: 'ඕනෑම දෙයක් අහන්න. ඡායාරූප හෝ ලේඛන අපගේ පිළිතුරු ඊමේල් වෙත එවිය හැක.',
      consent: 'මෙම විමසීමට පිළිතුරු දීම සඳහා මගේ නම, සම්බන්ධතා සහ පණිවිඩය එක්රැස් කර ඊමේල් මගින් යැවීමට මම එකඟ වෙමි.',
      photoNote: 'හැඳුනුම්පත් ඡායාරූපය සඳහා අපගේ පිළිතුරු ඊමේල් වෙත සාමාන්‍ය selfie 1–2ක් යවන්න.',
      spec: 'ඡායාරූප ප්‍රමාණය', backdrop: 'පසුබිම් වර්ණය', receipt: 'ලබාගැනීමේ ක්‍රමය',
      submit: 'විමසීම යවන්න', sending: 'යවමින්…',
      success: 'ඔබේ විමසීම ලැබුණි!\nඑක් වැඩ කරන දිනක් ඇතුළත ඊමේල් මගින් පිළිතුරු දෙමු.',
      fail: 'ස්වයංක්‍රීයව යැවීම සාර්ථක නොවීය. කරුණාකර පහත බොත්තමෙන් ඔබේ ඊමේල් යෙදුමෙන් යවන්න.',
      mailto: 'ඊමේල් යෙදුමෙන් යවන්න', copy: 'පණිවිඩය පිටපත් කරන්න', copied: 'පිටපත් විය',
      close: 'වසන්න', required: 'අවශ්‍යයි',
      typePhoto: 'AI ඇඳුම් ID ඡායාරූපය', typeParcel: 'පාර්සල් · යැවීම', typeProxy: 'මිලදී ගැනීමේ සේවාව',
      typeVisa: 'ආගමන · වීසා', typeOther: 'වෙබ් අඩවිය · වෙනත්',
      specResume: 'CV 3.5×4.5 සෙ.මී.', specVisa: 'වීසා 3.5×4.5 සෙ.මී.', specPassport: 'විදේශ ගමන් බලපත්‍රය 35×45 මි.මී.', specOther: 'වෙනත් (පහත ලියන්න)',
      bgWhite: 'සුදු', bgBlue: 'ලා නිල්', bgGray: 'ලා අළු',
      rcDigital: 'JPG ගොනුව පමණක් (ඊමේල්)', rcPrint: 'මුද්‍රණය + නිවසට බෙදාහැරීම',
      byEmail: 'ඊමේල්', byPhone: 'දුරකථන / පණිවිඩ'
    },
    hi: {
      fab: '1 सेकंड पूछताछ', fabSub: 'झटपट जवाब', ctaPhoto: '1 सेकंड पूछताछ · रेट पूछें',
      title: 'झटपट पूछताछ',
      subtitle: 'नाम, संपर्क का तरीका और अपनी बात लिख दीजिए। हम 1 कार्यदिवस में ईमेल से जवाब देते हैं।',
      name: 'नाम', namePh: 'जैसे Somchai / Min-su',
      email: 'ईमेल', emailPh: 'जवाब पाने का ईमेल',
      phone: 'फ़ोन · LINE · Zalo ID (वैकल्पिक)', phonePh: 'जैसे +91 98765 43210 / line: somchai',
      type: 'विषय', message: 'संदेश', messagePh: 'कुछ भी पूछिए। फ़ोटो या दस्तावेज़ हमारे जवाब ईमेल पर भेज सकते हैं।',
      consent: 'मैं सहमत हूँ कि मेरा नाम, संपर्क और संदेश इस पूछताछ का जवाब देने के लिए एकत्र कर ईमेल से भेजा जाए।',
      photoNote: 'आईडी फ़ोटो के लिए हमारे जवाब ईमेल पर 1–2 साधारण सेल्फ़ी भेज दीजिए।',
      spec: 'फ़ोटो का साइज़', backdrop: 'बैकग्राउंड', receipt: 'प्राप्ति का तरीका',
      submit: 'पूछताछ भेजें', sending: 'भेजा जा रहा है…',
      success: 'आपकी पूछताछ मिल गई!\nहम 1 कार्यदिवस में ईमेल से जवाब देंगे।',
      fail: 'स्वतः भेजना नहीं हुआ। कृपया नीचे दिए बटन से अपने ईमेल ऐप से भेजें।',
      mailto: 'ईमेल ऐप से भेजें', copy: 'संदेश कॉपी करें', copied: 'कॉपी हो गया',
      close: 'बंद करें', required: 'ज़रूरी',
      typePhoto: 'AI सूट आईडी फ़ोटो', typeParcel: 'पार्सल · भेजना', typeProxy: 'खरीद सेवा',
      typeVisa: 'इमिग्रेशन · वीज़ा', typeOther: 'वेबसाइट · अन्य',
      specResume: 'रिज़्यूमे 3.5×4.5 सेमी', specVisa: 'वीज़ा 3.5×4.5 सेमी', specPassport: 'पासपोर्ट 35×45 मिमी', specOther: 'अन्य (नीचे लिखें)',
      bgWhite: 'सफ़ेद', bgBlue: 'हल्का नीला', bgGray: 'हल्का स्लेटी',
      rcDigital: 'सिर्फ़ JPG (ईमेल)', rcPrint: 'प्रिंट + घर डिलीवरी',
      byEmail: 'ईमेल', byPhone: 'फ़ोन / मैसेंजर'
    },
    uz: {
      fab: '1 soniyalik savol', fabSub: 'Tez javob', ctaPhoto: '1 soniyalik savol · narx so\'rash',
      title: 'Tez savol',
      subtitle: 'Ismingiz, aloqa usulingiz va savolingizni yozing. 1 ish kuni ichida email orqali javob beramiz.',
      name: 'Ism', namePh: 'masalan: Somchai / Min-su',
      email: 'Email', emailPh: 'Javob yuboriladigan email',
      phone: 'Telefon · LINE · Zalo (ixtiyoriy)', phonePh: 'masalan: +998 90 123 45 67 / line: somchai',
      type: 'Mavzu', message: 'Xabar', messagePh: 'Har qanday savolingizni yozing. Rasm yoki hujjatlarni javob xatimizga ilova qilib yuborishingiz mumkin.',
      consent: 'Ismim, aloqa ma\'lumotlarim va xabarim savolga javob berish uchun to\'planib, email orqali yuborilishiga roziman.',
      photoNote: 'ID rasm uchun javob xatimizga 1–2 ta oddiy selfi ilova qilib yuboring.',
      spec: 'Rasm o\'lchami', backdrop: 'Fon', receipt: 'Yetkazib berish',
      submit: 'Savol yuborish', sending: 'Yuborilmoqda…',
      success: 'Savolingiz qabul qilindi!\n1 ish kuni ichida email orqali javob beramiz.',
      fail: 'Avtomatik yuborish amalga oshmadi. Iltimos, quyidagi tugma orqali email ilovangizdan yuboring.',
      mailto: 'Email ilovasidan yuborish', copy: 'Matnni nusxalash', copied: 'Nusxalandi',
      close: 'Yopish', required: 'majburiy',
      typePhoto: 'AI kostyumli ID rasm', typeParcel: 'Posilka · jo\'natish', typeProxy: 'Xarid xizmati',
      typeVisa: 'Immigratsiya · viza', typeOther: 'Veb-sayt · boshqa',
      specResume: 'Rezyume 3,5×4,5 sm', specVisa: 'Viza 3,5×4,5 sm', specPassport: 'Pasport 35×45 mm', specOther: 'Boshqa (quyida yozing)',
      bgWhite: 'Oq', bgBlue: 'Och ko\'k', bgGray: 'Och kulrang',
      rcDigital: 'Faqat JPG (email)', rcPrint: 'Chop etish + uyga yetkazish',
      byEmail: 'Email', byPhone: 'Telefon / messenjer'
    },
    ru: {
      fab: 'Вопрос за 1 секунду', fabSub: 'Быстрый ответ', ctaPhoto: 'Вопрос за 1 секунду · запросить цену',
      title: 'Быстрый вопрос',
      subtitle: 'Достаточно имени, способа связи и вашего вопроса. Ответим по email в течение 1 рабочего дня.',
      name: 'Имя', namePh: 'напр. Сомчай / Минсу',
      email: 'Эл. почта', emailPh: 'Куда отправить ответ',
      phone: 'Телефон · LINE · Zalo (необязательно)', phonePh: 'напр. +7 900 123 45 67 / line: somchai',
      type: 'Тема', message: 'Сообщение', messagePh: 'Спрашивайте что угодно. Фото и документы можно прислать в ответ на наше письмо.',
      consent: 'Я согласен(на) на сбор и отправку по email моего имени, контактов и сообщения для ответа на этот вопрос.',
      photoNote: 'Для фото на документы ответьте на наше письмо и приложите 1–2 обычных селфи.',
      spec: 'Размер фото', backdrop: 'Фон', receipt: 'Получение',
      submit: 'Отправить вопрос', sending: 'Отправка…',
      success: 'Ваш вопрос получен!\nОтветим по email в течение 1 рабочего дня.',
      fail: 'Автоотправка не удалась. Пожалуйста, отправьте через кнопку ниже из вашего почтового приложения.',
      mailto: 'Отправить из почтового приложения', copy: 'Копировать текст', copied: 'Скопировано',
      close: 'Закрыть', required: 'обязательно',
      typePhoto: 'Фото на документы (AI-костюм)', typeParcel: 'Посылка · отправка', typeProxy: 'Покупка под заказ',
      typeVisa: 'Иммиграция · виза', typeOther: 'Сайт · другое',
      specResume: 'Резюме 3,5×4,5 см', specVisa: 'Виза 3,5×4,5 см', specPassport: 'Паспорт 35×45 мм', specOther: 'Другое (указать ниже)',
      bgWhite: 'Белый', bgBlue: 'Светло-синий', bgGray: 'Светло-серый',
      rcDigital: 'Только JPG (email)', rcPrint: 'Печать + доставка домой',
      byEmail: 'Email', byPhone: 'Телефон / мессенджер'
    }
  };

  var TYPE_LABEL = {
    ko: { photo: 'AI 정장 증명사진', parcel: '택배 · 짐 보내기', proxy: '구매대행', visa: '출입국 · 비자', other: '홈페이지 · 기타' },
    en: { photo: 'AI suit ID photo', parcel: 'Parcel / shipping', proxy: 'Buying service', visa: 'Immigration / visa', other: 'Website / other' },
    th: { photo: 'รูปติดบัตรชุดสูท AI', parcel: 'พัสดุ / ส่งของ', proxy: 'บริการซื้อของ', visa: 'ตรวจคนเข้าเมือง / วีซ่า', other: 'เว็บไซต์ / อื่น ๆ' },
    vi: { photo: 'Ảnh thẻ mặc vest AI', parcel: 'Gửi hàng', proxy: 'Mua hộ', visa: 'Xuất nhập cảnh / visa', other: 'Website / khác' },
    id: { photo: 'Foto ID jas AI', parcel: 'Paket / pengiriman', proxy: 'Jasa titip beli', visa: 'Imigrasi / visa', other: 'Situs web / lainnya' },
    km: { photo: 'រូបថតអត្តសញ្ញាណឈុតឆុយ AI', parcel: 'កញ្ចប់ / ផ្ញើទំនិញ', proxy: 'សេវាទិញជំនួស', visa: 'អន្តោប្រវេសន៍ / ទិដ្ឋាការ', other: 'គេហទំព័រ / ផ្សេងៗ' },
    my: { photo: 'AI ဝတ်စုံ ID ဓာတ်ပုံ', parcel: 'ပါဆယ် / ပို့ဆောင်ရန်', proxy: 'ဝယ်ယူပေးမှု ဝန်ဆောင်မှု', visa: 'လူဝင်မှုကြီးကြပ်ရေး / ဗီဇာ', other: 'ဝက်ဘ်ဆိုက် / အခြား' },
    lo: { photo: 'ຮູບຕິດບັດຊຸດສູດ AI', parcel: 'ພັສດຸ / ສົ່ງເຄື່ອງ', proxy: 'ບໍລິການຊື້ແທນ', visa: 'ຄົນເຂົ້າເມືອງ / ວີຊາ', other: 'ເວັບໄຊ / ອື່ນໆ' },
    si: { photo: 'AI ඇඳුම් ID ඡායාරූපය', parcel: 'පාර්සල් / යැවීම', proxy: 'මිලදී ගැනීමේ සේවාව', visa: 'ආගමන / වීසා', other: 'වෙබ් අඩවිය / වෙනත්' },
    hi: { photo: 'AI सूट आईडी फ़ोटो', parcel: 'पार्सल / भेजना', proxy: 'खरीद सेवा', visa: 'इमिग्रेशन / वीज़ा', other: 'वेबसाइट / अन्य' },
    uz: { photo: 'AI kostyumli ID rasm', parcel: 'Posilka / jo\'natish', proxy: 'Xarid xizmati', visa: 'Immigratsiya / viza', other: 'Veb-sayt / boshqa' },
    ru: { photo: 'Фото на документы (AI-костюм)', parcel: 'Посылка / отправка', proxy: 'Покупка под заказ', visa: 'Иммиграция / виза', other: 'Сайт / другое' }
  };

  /* ---------- language ---------- */
  /* The widget follows the page's visible language (2026-12-21). The old order read
     the modal's own 'wpq-lang' pick first, so after a visitor tapped TH in the modal
     the floating button stayed Thai even on Korean pages such as store/.
     Order: ?lang= > store banner (body[data-store-lang]) > home/life body class
     (hx-xx / lang-xx) > <html lang> (set by home/life/study/store when they switch)
     > saved site language (wp-lang) > browser language > en.
     'wpq-lang' is saved by the modal but never decides the page. */
  var LANG_MAP = { ko: 'ko', en: 'en', th: 'th', vi: 'vi', id: 'id', in: 'id', km: 'km', my: 'my', lo: 'lo', si: 'si', hi: 'hi', uz: 'uz', ru: 'ru' };
  function normLang(v) {
    if (!v) return '';
    var c = String(v).toLowerCase().replace(/_/g, '-').split('-')[0];
    return LANG_MAP[c] || '';
  }
  function initialLang() {
    var q = '';
    try { q = normLang(new URLSearchParams(location.search).get('lang')); } catch (e) {}
    if (q) return q;
    var b = document.body;
    if (b) {
      var dl = normLang(b.getAttribute('data-store-lang'));
      if (dl) return dl;
      var mm = (' ' + (b.className || '') + ' ').match(/\s(?:hx|lang)-([a-z]{2})\s/);
      if (mm && LANG_MAP[mm[1]]) return LANG_MAP[mm[1]];
    }
    var h = normLang(document.documentElement.getAttribute('lang'));
    if (h) return h;
    var saved = '';
    try { saved = normLang(localStorage.getItem('wp-lang')); } catch (e) {}
    if (saved) return saved;
    var prefs = [];
    try {
      if (navigator.languages && navigator.languages.length) prefs = navigator.languages;
      else if (navigator.language) prefs = [navigator.language];
    } catch (e) {}
    for (var i = 0; i < prefs.length; i++) { var pl = normLang(prefs[i]); if (pl) return pl; }
    return 'en';
  }
  var lang = initialLang();
  var userPicked = false;   // true once a visitor picked a language in the modal / lang bar
  var pageChosen = false;   // true once the page itself calls WPInquiry.lang() (photo-id, study)
  function t() { return T[lang] || T.en; }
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
    + 'font:700 14px/1.2 "Manrope","Noto Sans KR","Noto Sans Thai","Noto Sans Lao","Noto Sans Khmer","Noto Sans Myanmar","Noto Sans Sinhala","Noto Sans Devanagari",system-ui,sans-serif;cursor:pointer;'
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
    + 'font:400 15px/1.7 "Manrope","Noto Sans KR","Noto Sans Thai","Noto Sans Lao","Noto Sans Khmer","Noto Sans Myanmar","Noto Sans Sinhala","Noto Sans Devanagari",system-ui,sans-serif;color:var(--wpq-ink)}'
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
  /* NOTE: a page calling WPInquiry.lang() sets pageChosen, so later automatic
     page-language sync never overrides what the page chose for itself. */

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
    if (!userPicked && !pageChosen) {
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
    // follow the page's own language switches (store banner, home/life selectors, <html lang>)
    var syncFromPage = function () {
      if (userPicked || pageChosen) return;
      var auto = initialLang();
      if (auto !== lang) { lang = auto; applyLang(); }
    };
    try {
      var mo = new MutationObserver(syncFromPage);
      mo.observe(document.body, { attributes: true, attributeFilter: ['data-store-lang', 'class'] });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    } catch (e) {}
    window.addEventListener('pageshow', syncFromPage);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.WPInquiry = {
    open: open,
    close: close,
    submit: submitFields,
    mailto: function (f) { return mailtoHref(f || {}); },
    lang: function (l, opts) { if (l) { pageChosen = true; setLang(l, opts); } return lang; },
    strings: function () { return t(); }
  };
})();
