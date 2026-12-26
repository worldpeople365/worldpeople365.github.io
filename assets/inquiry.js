/* ============================================================
   WorldPeople — 1초 간편 문의 / Quick inquiry (static, no backend)
   ------------------------------------------------------------
   A floating button + modal form. 2026-12-23 v19 — 사진 1~3장 + 팝업 답장 Q&A:
   · 모달의 문의는 Google Apps Script 웹훅(GAS_URL)으로 직접 POST(action:'inquiry_send').
     (Content-Type 헤더 없이 JSON 문자열 = text/plain → CORS 사전요청 없음)
   · 📷 사진은 최대 3장(canvas 1280px JPEG q0.8, HEIC 등 실패 시 2MB 이하 원본).
   · 보낸 문의는 localStorage['wp_inq_threads_v1'] 에 {id,key,at} 로 기억하고,
     [내 문의 · 답장] 탭이 GET ?action=inquiry_list&id=…&key=… 로 25~30초마다 답장을 확인한다.
   · WPInquiry.submit() 은 종전과 같은 '일반 메일 경로'(action 없음) 그대로 —
     store-cart.js · photo-id · study 화면이 계속 이 함수를 쓴다.

   Usage on any page:
     <script src="https://worldpeople365.com/assets/inquiry.js" defer></script>
   Optional triggers anywhere in the page:
     <button data-wpq-open>1초 문의</button>
     <a data-wpq-open data-wpq-type="photo">증명사진 상담</a>
     <button data-wpq-open data-wpq-type="parcel">택배 문의</button>

   2026-12-24 — 접수 직후 대기 안내(12개 국어) + 공용 assets/wait-alert.js
   (상단 답장 도착 배너 · 2음 차임 · 진동 · inquiry_list 18초 조회).

   2026-12-24 v28 초안(로컬): 답장 아래 1탭 「N원 충전하면 자동 주문」→ life/wallet.html?need=N&inq=ID&auto_order=1,
   잔액 충분 시 「이 금액으로 바로 주문」→ POST action:'inquiry_customer_reply' { id, key, kind:'order_confirm'|'note', text }.
   * 2026-12-24 v30 초안(로컬): 🎤 말로 보내기(음성 녹음 · MediaRecorder · 최대 60초 · 32kbps)
     → 미리 듣기(<audio controls>)·다시 녹음·삭제, inquiry_send payload 에 voice:{name,mimeType,dataBase64,durationSec}.
   * 2026-12-25 v31(로컬): 접수 확인 문자(ack_sms) 완료 화면 · 10분 중복 접수 먼저 묻기/duplicate 응답 ·
     [내 문의 · 답장] 아래 「🔎 접수번호로 내 문의 확인」(GET inquiry_check · 접수번호 + 휴대폰 뒤 4자리).

   Public API (used by the photo-id page form):
     WPInquiry.open({type:'photo'})
     WPInquiry.submit(fields) -> Promise<{ok, message}>
     WPInquiry.mailto(fields) -> string
   ============================================================ */
(function () {
  'use strict';

  var GAS_URL = 'https://script.google.com/macros/s/AKfycbyIPvWdcNWAoL95NptSfte1NaHc68bt3XLojuezWhTfJimzhIaYLJs3MHYalfC-8fl9/exec';
  var GAS_TOKEN = 'wp365-order-2026';
  var MAIL = 'pash1111111111@gmail.com';
  var LANGS = ['ko', 'en', 'th', 'vi', 'id', 'km', 'my', 'lo', 'si', 'hi', 'uz', 'ru'];
  var THREADS_KEY = 'wp_inq_threads_v1';   /* [{id, key, at, info?, unseen?}] — 최대 10개 · 60일 */
  var MAX_THREADS = 10;
  var THREAD_TTL_MS = 60 * 24 * 60 * 60 * 1000;
  var MAX_PHOTOS = 3;
  var MAX_PHOTO_BYTES = 2 * 1024 * 1024;
  var MAX_TOTAL_BYTES = 5 * 1024 * 1024;
  var MAX_VOICE_SEC = 60;                     /* 🎤 말로 보내기 — 최대 60초 자동 멈춤 */
  var MAX_VOICE_BYTES = 2 * 1024 * 1024;      /* 음성 1개 2MB (60초 · 32kbps ≈ 240KB) */
  var POLL_MS = 28000;
  var REQ_TIMEOUT_MS = 30000;

  /* ---------- strings ---------- */
  var T = {
    ko: {
      fab: '1초 문의', fabSub: '빠른 상담', ctaPhoto: '1초 문의 · 상담 신청',
      title: '1초 간편 문의',
      subtitle: '사진·글·음성(말로) 편하게 보내 주세요. 팝업의 [내 문의 · 답장]에서 답장을 바로 확인하세요.',
      name: '이름', namePh: '예: Somchai / 김민수',
      email: '이메일', emailPh: '답장 받으실 이메일',
      phone: '전화 · LINE · Zalo ID (선택)', phonePh: '예: 010-1234-5678 / line: somchai',
      type: '문의 유형', message: '문의 내용', messagePh: '궁금한 점을 편하게 적어 주세요. \"이거 얼마야?\"처럼 짧아도 좋아요.',
      consent: '답변을 위해 이름·연락처·문의 내용·사진을 수집·이용하고 이메일로 전달하는 데 동의합니다.',
      photoNote: '증명사진은 위 📷 사진 칸에 셀카 1~2장을 바로 올려 주시면 됩니다.',
      spec: '사진 규격', backdrop: '배경색', receipt: '수령 방식',
      submit: '문의 보내기', sending: '보내는 중…',
      success: '문의가 접수되었습니다!\n문의번호: {id}\n답장은 [내 문의 · 답장]에서 보실 수 있어요.',
      doneTitle: '✅ 접수 완료됐습니다!',
      doneNo: '접수번호',
      doneOnce: '한 번만 접수하시면 됩니다! 다시 보내지 않으셔도 돼요.',
      doneNotify: '답장이 오면 문자·알림으로 바로 알려 드릴게요!',
      doneBtn: '✅ 접수 완료',
      fail: '자동 전송이 되지 않았습니다. 아래 버튼으로 이메일 앱에서 보내 주세요.',
      mailto: '이메일 앱으로 보내기', copy: '내용 복사', copied: '복사되었습니다',
      close: '닫기', required: '필수',
      typePhoto: 'AI 정장 증명사진', typeParcel: '택배 · 짐 보내기', typeProxy: '구매대행',
      typeVisa: '출입국 · 비자', typeOther: '홈페이지 · 기타',
      specResume: '이력서·구직 3.5×4.5cm', specVisa: '비자 3.5×4.5cm', specPassport: '여권 35×45mm', specOther: '기타(내용에 기재)',
      bgWhite: '흰색', bgBlue: '연파랑', bgGray: '연회색',
      rcDigital: '디지털 JPG만 (이메일)', rcPrint: '실물 인화 + 집으로 배송',
      byEmail: '이메일', byPhone: '전화·메신저',
      photoCam: '📷 사진 찍기', photoGal: '🖼️ 앨범에서 고르기',
      photoHint: '사진을 찍거나 골라서 올려 주세요. \"이거 얼마야?\" 할 때 좋아요.',
      photoCount: '사진 {n}/3',
      photoMax: '사진은 최대 3장까지예요.',
      photoBig: '사진이 너무 커요. 다시 찍어 주세요.',
      photoRemove: '사진 빼기',
      voiceBtn: '🎤 말로 보내기', voiceStop: '⏹ 멈추기', voiceAgain: '🔄 다시 녹음', voiceDelete: '🗑️ 삭제',
      voiceMax: '최대 60초', voiceSec: '{s}초', voiceReady: '🎤 녹음 완료',
      voiceDenied: '마이크 권한이 필요해요. 주소창의 🔒 → 마이크를 허용해 주세요.',
      voiceNoMic: '마이크를 찾을 수 없어요. 기기를 확인해 주세요.',
      voiceUnsupported: '이 브라우저에서는 바로 녹음이 안 돼요. 아래에서 녹음 파일을 골라 주세요.',
      voicePick: '📁 녹음 파일 고르기',
      voiceBig: '음성이 너무 커요(최대 2MB). 다시 녹음해 주세요.',
      voiceFail: '녹음에 실패했어요. 다시 시도해 주세요.',
      emailOpt: '이메일 (선택)',
      contactOpt: '전화 · LINE · Zalo (선택)',
      contactReq: '이메일 또는 전화·LINE·Zalo 중 하나는 꼭 적어 주세요.',
      emailBad: '이메일 주소를 확인해 주세요.',
      needOne: '사진을 올리거나 문의 내용을 적어 주세요.',
      nameReq: '이름을 적어 주세요.',
      tabNew: '새 문의',
      tabMy: '내 문의 · 답장',
      myEmpty: '이 브라우저에서 보낸 문의가 없어요.',
      myWaiting: '답장 준비 중이에요…',
      myReplied: '답장 도착!',
      myReply: '월드피클 답장',
      myRefresh: '새로고침',
      myPhotos: '사진 {n}장',
      sentId: '문의번호',
      soon: '답장이 오면 여기에 바로 보여요.',
      netFail: '전송 실패. 잠시 뒤 다시 시도해 주세요.',
      waitMain: '최저가·배송일을 직접 확인해 보통 5~15분 안에 답장드려요. 이 화면을 나가지 마시고 잠시만 기다려 주세요!',
      waitSub: '화면을 닫으셔도 접수번호로 언제든 다시 확인하실 수 있어요.',
      aoTopup: '{amt}원 충전하면 자동 주문',
      aoNote: '충전만 확인되면 따로 다시 누르지 않아도 자동으로 주문·배송돼요!',
      orderNow: '이 금액으로 바로 주문',
      orderNowNote: '한 번 누르면 주문이 바로 진행돼요!',
      orderSending: '주문 넣는 중…',
      orderSent: '주문 요청을 보냈어요! 바로 주문할게요.',
      replyPh: '질문이나 바꿀 내용만 짧게 적어 주세요',
      replySend: '보내기',
      replySending: '보내는 중…',
      replySent: '보냈어요! 확인하고 답장드릴게요.',
      replyFail: '전송에 실패했어요. 잠시 뒤 다시 눌러 주세요.',
      chipOk: '이대로 주문해 주세요',
      chipQty: '수량 변경할게요',
      chipOther: '다른 상품 찾아 주세요',
      chipCancel: '취소할게요',
    },
    en: {
      fab: 'Quick inquiry', fabSub: '1 second', ctaPhoto: 'Quick inquiry · ask for a quote',
      title: 'Quick inquiry',
      subtitle: 'Send a photo, a line, or your voice — whatever is easiest. Check the reply right here in [My inquiries · replies].',
      name: 'Your name', namePh: 'e.g. Somchai / Min-su',
      email: 'Email', emailPh: 'Where we send the answer',
      phone: 'Phone · LINE · Zalo ID (optional)', phonePh: 'e.g. +84 90 123 4567 / line: somchai',
      type: 'Topic', message: 'Your message', messagePh: 'Ask anything — even a short \"How much is this?\" is fine.',
      consent: 'I agree that my name, contact, message and photos are collected and sent by email to answer this inquiry.',
      photoNote: 'For an ID photo, add 1–2 casual selfies right in the 📷 photo box above.',
      spec: 'Photo size', backdrop: 'Backdrop', receipt: 'Delivery',
      submit: 'Send inquiry', sending: 'Sending…',
      success: 'Your inquiry has been received!\nInquiry no.: {id}\nSee the reply in [My inquiries · replies].',
      doneTitle: '✅ Received!',
      doneNo: 'Inquiry no.',
      doneOnce: 'One submission is enough — no need to send again!',
      doneNotify: 'We\'ll notify you by text or notification as soon as a reply arrives!',
      doneBtn: '✅ Submitted',
      fail: 'The automatic send did not go through. Please use the button below to send it from your email app.',
      mailto: 'Send from my email app', copy: 'Copy message', copied: 'Copied',
      close: 'Close', required: 'required',
      typePhoto: 'AI suit ID photo', typeParcel: 'Parcel · shipping', typeProxy: 'Buying service',
      typeVisa: 'Immigration · visa', typeOther: 'Website · other',
      specResume: 'Resume 3.5×4.5 cm', specVisa: 'Visa 3.5×4.5 cm', specPassport: 'Passport 35×45 mm', specOther: 'Other (write below)',
      bgWhite: 'White', bgBlue: 'Light blue', bgGray: 'Light gray',
      rcDigital: 'Digital JPG only (email)', rcPrint: 'Prints + home delivery',
      byEmail: 'Email', byPhone: 'Phone / messenger',
      photoCam: '📷 Take a photo', photoGal: '🖼️ Choose from gallery',
      photoHint: 'Take or pick a photo. Great for \"How much is this?\"',
      photoCount: 'Photos {n}/3',
      photoMax: 'Up to 3 photos.',
      photoBig: 'The photo is too large. Please take another one.',
      photoRemove: 'Remove photo',
      voiceBtn: '🎤 Speak instead', voiceStop: '⏹ Stop', voiceAgain: '🔄 Record again', voiceDelete: '🗑️ Delete',
      voiceMax: 'Up to 60 sec', voiceSec: '{s} sec', voiceReady: '🎤 Recording ready',
      voiceDenied: 'Microphone permission is needed. Tap 🔒 in the address bar → allow Microphone.',
      voiceNoMic: 'No microphone found. Please check your device.',
      voiceUnsupported: 'This browser cannot record directly. Pick a voice file below instead.',
      voicePick: '📁 Choose a voice file',
      voiceBig: 'The recording is too large (max 2 MB). Please record again.',
      voiceFail: 'Recording failed. Please try again.',
      emailOpt: 'Email (optional)',
      contactOpt: 'Phone · LINE · Zalo (optional)',
      contactReq: 'Please enter an email or a phone / LINE / Zalo ID.',
      emailBad: 'Please check your email address.',
      needOne: 'Add a photo or write your message.',
      nameReq: 'Please enter your name.',
      tabNew: 'New inquiry',
      tabMy: 'My inquiries · replies',
      myEmpty: 'No inquiries sent from this browser yet.',
      myWaiting: 'Waiting for a reply…',
      myReplied: 'Reply arrived',
      myReply: 'WorldPickle reply',
      myRefresh: 'Refresh',
      myPhotos: '{n} photo(s)',
      sentId: 'Inquiry no.',
      soon: 'Your reply will show here.',
      netFail: 'Sending failed. Please try again shortly.',
      waitMain: 'We check the lowest price and delivery date for you and usually reply within 5–15 minutes. Please stay on this screen and wait a moment!',
      waitSub: 'Even if you close this screen, you can check again anytime with your request number.',
      aoTopup: 'Top up {amt} KRW → Auto-Order',
      aoNote: 'Once your top-up is confirmed, we order and ship automatically — no need to tap again!',
      orderNow: 'Order now at this price',
      orderNowNote: 'One tap places the order right away!',
      orderSending: 'Placing order…',
      orderSent: 'Order request sent! We will order right away.',
      replyPh: 'Only short questions or changes, please',
      replySend: 'Send',
      replySending: 'Sending…',
      replySent: 'Sent! We will check and reply.',
      replyFail: 'Could not send. Please try again in a moment.',
      chipOk: 'Please order as it is',
      chipQty: 'I want to change the quantity',
      chipOther: 'Please find another item',
      chipCancel: 'I want to cancel',
    },
    th: {
      fab: 'สอบถาม 1 วินาที', fabSub: 'ถามเร็ว', ctaPhoto: 'สอบถาม 1 วินาที · ขอใบเสนอราคา',
      title: 'สอบถามด่วน',
      subtitle: 'ส่งรูป ข้อความ หรือเสียงพูดก็ได้ตามสะดวก ดูคำตอบได้ที่นี่ใน [คำถามของฉัน · คำตอบ]',
      name: 'ชื่อ', namePh: 'เช่น สมชาย',
      email: 'อีเมล', emailPh: 'อีเมลสำหรับรับคำตอบ',
      phone: 'โทรศัพท์ · LINE · Zalo (ไม่บังคับ)', phonePh: 'เช่น +66 81 234 5678 / line: somchai',
      type: 'ประเภทคำถาม', message: 'รายละเอียด', messagePh: 'พิมพ์คำถามได้เลย แม้จะสั้น ๆ อย่าง \"อันนี้เท่าไหร่?\" ก็ได้',
      consent: 'ยินยอมให้เก็บและใช้ชื่อ ช่องทางติดต่อ ข้อความ และรูปภาพนี้เพื่อตอบคำถาม และส่งทางอีเมล',
      photoNote: 'สำหรับรูปติดบัตร เพิ่มเซลฟี่ชุดธรรมดา 1–2 รูปในช่อง 📷 ด้านบนได้เลย',
      spec: 'ขนาดรูป', backdrop: 'สีพื้นหลัง', receipt: 'การรับสินค้า',
      submit: 'ส่งคำถาม', sending: 'กำลังส่ง…',
      success: 'ได้รับคำถามแล้ว!\nเลขที่คำถาม: {id}\nดูคำตอบได้ที่ [คำถามของฉัน · คำตอบ]',
      doneTitle: '✅ รับเรื่องเรียบร้อยแล้ว!',
      doneNo: 'เลขที่คำถาม',
      doneOnce: 'ส่งแค่ครั้งเดียวพอ ไม่ต้องส่งซ้ำนะครับ!',
      doneNotify: 'เมื่อมีคำตอบ เราจะแจ้งให้ทราบทันทีทาง SMS หรือการแจ้งเตือน!',
      doneBtn: '✅ รับเรื่องแล้ว',
      fail: 'ส่งอัตโนมัติไม่สำเร็จ กรุณากดปุ่มด้านล่างเพื่อส่งจากแอปอีเมลของคุณ',
      mailto: 'เปิดแอปอีเมล', copy: 'คัดลอกข้อความ', copied: 'คัดลอกแล้ว',
      close: 'ปิด', required: 'จำเป็น',
      typePhoto: 'รูปติดบัตรชุดสูท AI', typeParcel: 'พัสดุ · ส่งของ', typeProxy: 'บริการซื้อของ',
      typeVisa: 'ตรวจคนเข้าเมือง · วีซ่า', typeOther: 'เว็บไซต์ · อื่น ๆ',
      specResume: 'เรซูเม่ 3.5×4.5 ซม.', specVisa: 'วีซ่า 3.5×4.5 ซม.', specPassport: 'หนังสือเดินทาง 35×45 มม.', specOther: 'อื่น ๆ (ระบุในข้อความ)',
      bgWhite: 'ขาว', bgBlue: 'ฟ้าอ่อน', bgGray: 'เทาอ่อน',
      rcDigital: 'ไฟล์ JPG ทางอีเมล', rcPrint: 'พิมพ์ 8 รูป + ส่งถึงบ้าน',
      byEmail: 'อีเมล', byPhone: 'โทรศัพท์ / เมสเซนเจอร์',
      photoCam: '📷 ถ่ายรูป', photoGal: '🖼️ เลือกจากอัลบั้ม',
      photoHint: 'ถ่ายหรือเลือกรูปได้เลย เหมาะกับ \"อันนี้เท่าไหร่?\"',
      photoCount: 'รูป {n}/3',
      photoMax: 'เพิ่มรูปได้สูงสุด 3 รูป',
      photoBig: 'รูปใหญ่เกินไป กรุณาถ่ายใหม่อีกครั้ง',
      photoRemove: 'ลบรูป',
      voiceBtn: '🎤 พูดส่งเสียง', voiceStop: '⏹ หยุด', voiceAgain: '🔄 อัดใหม่', voiceDelete: '🗑️ ลบ',
      voiceMax: 'สูงสุด 60 วินาที', voiceSec: '{s} วินาที', voiceReady: '🎤 อัดเสียงแล้ว',
      voiceDenied: 'ต้องอนุญาตไมโครโฟน — แตะ 🔒 ในแถบที่อยู่ → อนุญาตไมโครโฟน',
      voiceNoMic: 'ไม่พบไมโครโฟน กรุณาตรวจสอบอุปกรณ์',
      voiceUnsupported: 'เบราว์เซอร์นี้อัดเสียงตรงไม่ได้ เลือกไฟล์เสียงด้านล่างแทน',
      voicePick: '📁 เลือกไฟล์เสียง',
      voiceBig: 'ไฟล์เสียงใหญ่เกินไป (สูงสุด 2MB) กรุณาอัดใหม่',
      voiceFail: 'อัดเสียงไม่สำเร็จ กรุณาลองใหม่',
      emailOpt: 'อีเมล (ไม่บังคับ)',
      contactOpt: 'โทรศัพท์ · LINE · Zalo (ไม่บังคับ)',
      contactReq: 'กรุณากรอกอีเมล หรือโทรศัพท์ / LINE / Zalo อย่างใดอย่างหนึ่ง',
      emailBad: 'กรุณาตรวจสอบอีเมลของคุณ',
      needOne: 'กรุณาเพิ่มรูปหรือพิมพ์คำถาม',
      nameReq: 'กรุณากรอกชื่อ',
      tabNew: 'สอบถามใหม่',
      tabMy: 'คำถามของฉัน · คำตอบ',
      myEmpty: 'ยังไม่มีคำถามที่ส่งจากเบราว์เซอร์นี้',
      myWaiting: 'กำลังรอคำตอบ…',
      myReplied: 'ได้รับคำตอบแล้ว',
      myReply: 'คำตอบจาก WorldPickle',
      myRefresh: 'รีเฟรช',
      myPhotos: 'รูป {n} รูป',
      sentId: 'เลขที่คำถาม',
      soon: 'คำตอบจะแสดงที่นี่',
      netFail: 'ส่งไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
      waitMain: 'เราตรวจราคาที่ถูกที่สุดและวันจัดส่งให้เอง ปกติจะตอบกลับภายใน 5–15 นาที กรุณาอยู่ที่หน้านี้และรอสักครู่!',
      waitSub: 'แม้ปิดหน้านี้ไปแล้ว ก็กลับมาเช็กได้ทุกเมื่อด้วยเลขที่ใบสมัคร',
      aoTopup: 'เติม {amt} วอน → สั่งซื้ออัตโนมัติ',
      aoNote: 'พอตรวจสอบการเติมเงินแล้ว ระบบจะสั่งซื้อและจัดส่งให้อัตโนมัติ ไม่ต้องกดซ้ำ!',
      orderNow: 'สั่งซื้อในราคานี้เลย',
      orderNowNote: 'กดครั้งเดียวก็สั่งซื้อทันที!',
      orderSending: 'กำลังสั่งซื้อ…',
      orderSent: 'ส่งคำสั่งซื้อแล้ว! เราจะสั่งให้ทันที',
      replyPh: 'พิมพ์แค่คำถามหรือส่วนที่อยากเปลี่ยนสั้น ๆ',
      replySend: 'ส่ง',
      replySending: 'กำลังส่ง…',
      replySent: 'ส่งแล้ว! เราจะตรวจสอบและตอบกลับ',
      replyFail: 'ส่งไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
      chipOk: 'สั่งซื้อตามนี้ได้เลย',
      chipQty: 'ขอเปลี่ยนจำนวน',
      chipOther: 'ช่วยหาสินค้าอื่นให้หน่อย',
      chipCancel: 'ขอยกเลิก',
    },
    vi: {
      fab: 'Hỏi trong 1 giây', fabSub: 'Hỏi nhanh', ctaPhoto: 'Hỏi trong 1 giây · nhận báo giá',
      title: 'Hỏi nhanh',
      subtitle: 'Gửi ảnh, vài dòng, hoặc nói bằng giọng — cách nào cũng dễ. Xem trả lời ngay tại [Câu hỏi · Trả lời của tôi].',
      name: 'Họ tên', namePh: 'Ví dụ: Somchai / Minh',
      email: 'Email', emailPh: 'Email nhận câu trả lời',
      phone: 'Điện thoại · LINE · Zalo (không bắt buộc)', phonePh: 'Ví dụ: +84 90 123 4567 / line: somchai',
      type: 'Loại câu hỏi', message: 'Nội dung', messagePh: 'Hỏi bất cứ điều gì — ngắn gọn như \"Cái này bao nhiêu?\" cũng được.',
      consent: 'Tôi đồng ý cho thu thập và sử dụng tên, cách liên hệ, nội dung và ảnh này để trả lời, gửi qua email.',
      photoNote: 'Với ảnh thẻ, hãy thêm 1–2 ảnh selfie thường vào ô 📷 ở trên.',
      spec: 'Kích thước ảnh', backdrop: 'Màu nền', receipt: 'Cách nhận',
      submit: 'Gửi câu hỏi', sending: 'Đang gửi…',
      success: 'Đã nhận câu hỏi!\nMã câu hỏi: {id}\nXem trả lời tại [Câu hỏi · Trả lời của tôi].',
      doneTitle: '✅ Đã tiếp nhận!',
      doneNo: 'Mã tiếp nhận',
      doneOnce: 'Chỉ cần gửi 1 lần là đủ, không cần gửi lại nhé!',
      doneNotify: 'Khi có trả lời, chúng tôi sẽ báo ngay qua tin nhắn hoặc thông báo!',
      doneBtn: '✅ Đã gửi',
      fail: 'Gửi tự động chưa thành công. Vui lòng dùng nút bên dưới để gửi từ ứng dụng email.',
      mailto: 'Mở ứng dụng email', copy: 'Sao chép nội dung', copied: 'Đã sao chép',
      close: 'Đóng', required: 'bắt buộc',
      typePhoto: 'Ảnh thẻ mặc vest AI', typeParcel: 'Gửi hàng', typeProxy: 'Mua hộ',
      typeVisa: 'Xuất nhập cảnh · visa', typeOther: 'Website · khác',
      specResume: 'CV 3.5×4.5 cm', specVisa: 'Visa 3.5×4.5 cm', specPassport: 'Hộ chiếu 35×45 mm', specOther: 'Khác (ghi bên dưới)',
      bgWhite: 'Trắng', bgBlue: 'Xanh nhạt', bgGray: 'Xám nhạt',
      rcDigital: 'Chỉ file JPG (email)', rcPrint: 'In 8 ảnh + giao tận nhà',
      byEmail: 'Email', byPhone: 'Điện thoại / messenger',
      photoCam: '📷 Chụp ảnh', photoGal: '🖼️ Chọn từ thư viện',
      photoHint: 'Chụp hoặc chọn ảnh. Dùng khi hỏi \"Cái này bao nhiêu?\"',
      photoCount: 'Ảnh {n}/3',
      photoMax: 'Tối đa 3 ảnh.',
      photoBig: 'Ảnh quá lớn. Vui lòng chụp lại.',
      photoRemove: 'Xóa ảnh',
      voiceBtn: '🎤 Nói thay vì gõ', voiceStop: '⏹ Dừng', voiceAgain: '🔄 Ghi lại', voiceDelete: '🗑️ Xóa',
      voiceMax: 'Tối đa 60 giây', voiceSec: '{s} giây', voiceReady: '🎤 Đã ghi âm xong',
      voiceDenied: 'Cần quyền micrô. Nhấn 🔒 trên thanh địa chỉ → cho phép Micrô.',
      voiceNoMic: 'Không tìm thấy micrô. Vui lòng kiểm tra thiết bị.',
      voiceUnsupported: 'Trình duyệt này không ghi âm trực tiếp được. Hãy chọn tệp âm thanh bên dưới.',
      voicePick: '📁 Chọn tệp âm thanh',
      voiceBig: 'Bản ghi quá lớn (tối đa 2MB). Vui lòng ghi lại.',
      voiceFail: 'Ghi âm thất bại. Vui lòng thử lại.',
      emailOpt: 'Email (không bắt buộc)',
      contactOpt: 'Điện thoại · LINE · Zalo (không bắt buộc)',
      contactReq: 'Vui lòng nhập email hoặc điện thoại / LINE / Zalo.',
      emailBad: 'Vui lòng kiểm tra email.',
      needOne: 'Vui lòng thêm ảnh hoặc nhập nội dung.',
      nameReq: 'Vui lòng nhập tên.',
      tabNew: 'Hỏi mới',
      tabMy: 'Câu hỏi · Trả lời của tôi',
      myEmpty: 'Chưa có câu hỏi nào gửi từ trình duyệt này.',
      myWaiting: 'Đang chờ trả lời…',
      myReplied: 'Đã có trả lời',
      myReply: 'Trả lời từ WorldPickle',
      myRefresh: 'Tải lại',
      myPhotos: '{n} ảnh',
      sentId: 'Mã câu hỏi',
      soon: 'Trả lời sẽ hiện ở đây.',
      netFail: 'Gửi thất bại. Vui lòng thử lại sau.',
      waitMain: 'Chúng tôi tự kiểm tra giá thấp nhất và ngày giao, thường trả lời trong 5–15 phút. Bạn hãy ở lại trang này và chờ một chút nhé!',
      waitSub: 'Dù đóng trang này, bạn vẫn có thể xem lại bất cứ lúc nào bằng mã tiếp nhận.',
      aoTopup: 'Nạp {amt} KRW → Tự động đặt hàng',
      aoNote: 'Khi xác nhận nạp tiền, chúng tôi tự động đặt hàng và giao — bạn không cần bấm lại!',
      orderNow: 'Đặt hàng ngay với giá này',
      orderNowNote: 'Chỉ một chạm là đặt hàng ngay!',
      orderSending: 'Đang đặt hàng…',
      orderSent: 'Đã gửi yêu cầu đặt hàng! Chúng tôi sẽ đặt ngay.',
      replyPh: 'Chỉ cần ghi ngắn câu hỏi hoặc nội dung muốn đổi',
      replySend: 'Gửi',
      replySending: 'Đang gửi…',
      replySent: 'Đã gửi! Chúng tôi sẽ kiểm tra và trả lời.',
      replyFail: 'Gửi không thành công. Vui lòng thử lại sau.',
      chipOk: 'Hãy đặt hàng như vậy',
      chipQty: 'Tôi muốn đổi số lượng',
      chipOther: 'Tìm giúp món khác',
      chipCancel: 'Tôi muốn hủy',
    },
    id: {
      fab: 'Tanya cepat 1 detik', fabSub: 'Balasan cepat', ctaPhoto: 'Tanya cepat 1 detik · minta penawaran',
      title: 'Tanya cepat',
      subtitle: 'Kirim foto, tulisan, atau suara — mana yang mudah. Lihat balasan di sini, di [Tanya · Jawaban saya].',
      name: 'Nama', namePh: 'mis. Somchai / Min-su',
      email: 'Email', emailPh: 'Email untuk menerima balasan',
      phone: 'Telepon · LINE · Zalo (opsional)', phonePh: 'mis. +62 812 3456 7890 / line: somchai',
      type: 'Jenis pertanyaan', message: 'Pesan', messagePh: 'Tanyakan apa saja — singkat seperti \"Ini berapa harganya?\" juga boleh.',
      consent: 'Saya setuju nama, kontak, pesan, dan foto ini dikumpulkan dan dikirim lewat email untuk menjawab pertanyaan ini.',
      photoNote: 'Untuk foto ID, tambahkan 1–2 selfie biasa di kotak 📷 di atas.',
      spec: 'Ukuran foto', backdrop: 'Latar', receipt: 'Pengiriman',
      submit: 'Kirim pertanyaan', sending: 'Mengirim…',
      success: 'Pertanyaan diterima!\nNo. pertanyaan: {id}\nLihat balasan di [Tanya · Jawaban saya].',
      doneTitle: '✅ Diterima!',
      doneNo: 'No. permintaan',
      doneOnce: 'Cukup kirim sekali saja — tidak perlu kirim ulang!',
      doneNotify: 'Begitu ada balasan, kami kabari lewat SMS atau notifikasi!',
      doneBtn: '✅ Terkirim',
      fail: 'Pengiriman otomatis gagal. Silakan gunakan tombol di bawah untuk mengirim dari aplikasi email Anda.',
      mailto: 'Kirim dari aplikasi email', copy: 'Salin pesan', copied: 'Disalin',
      close: 'Tutup', required: 'wajib',
      typePhoto: 'Foto ID jas AI', typeParcel: 'Paket · pengiriman', typeProxy: 'Jasa titip beli',
      typeVisa: 'Imigrasi · visa', typeOther: 'Situs web · lainnya',
      specResume: 'CV 3,5×4,5 cm', specVisa: 'Visa 3,5×4,5 cm', specPassport: 'Paspor 35×45 mm', specOther: 'Lainnya (tulis di bawah)',
      bgWhite: 'Putih', bgBlue: 'Biru muda', bgGray: 'Abu-abu muda',
      rcDigital: 'Hanya file JPG (email)', rcPrint: 'Cetak + kirim ke rumah',
      byEmail: 'Email', byPhone: 'Telepon / pesan',
      photoCam: '📷 Ambil foto', photoGal: '🖼️ Pilih dari galeri',
      photoHint: 'Ambil atau pilih foto. Cocok untuk \"Ini berapa harganya?\"',
      photoCount: 'Foto {n}/3',
      photoMax: 'Maksimal 3 foto.',
      photoBig: 'Foto terlalu besar. Silakan ambil ulang.',
      photoRemove: 'Hapus foto',
      voiceBtn: '🎤 Bicara saja', voiceStop: '⏹ Berhenti', voiceAgain: '🔄 Rekam ulang', voiceDelete: '🗑️ Hapus',
      voiceMax: 'Maks. 60 detik', voiceSec: '{s} detik', voiceReady: '🎤 Rekaman siap',
      voiceDenied: 'Izin mikrofon diperlukan. Ketuk 🔒 di bilah alamat → izinkan Mikrofon.',
      voiceNoMic: 'Mikrofon tidak ditemukan. Periksa perangkat Anda.',
      voiceUnsupported: 'Browser ini tidak bisa merekam langsung. Pilih file suara di bawah.',
      voicePick: '📁 Pilih file suara',
      voiceBig: 'Rekaman terlalu besar (maks. 2MB). Silakan rekam ulang.',
      voiceFail: 'Gagal merekam. Silakan coba lagi.',
      emailOpt: 'Email (opsional)',
      contactOpt: 'Telepon · LINE · Zalo (opsional)',
      contactReq: 'Isi email atau telepon / LINE / Zalo.',
      emailBad: 'Periksa alamat email Anda.',
      needOne: 'Tambah foto atau tulis pesan Anda.',
      nameReq: 'Isi nama Anda.',
      tabNew: 'Tanya baru',
      tabMy: 'Tanya · Jawaban saya',
      myEmpty: 'Belum ada pertanyaan dari browser ini.',
      myWaiting: 'Menunggu balasan…',
      myReplied: 'Balasan sudah datang',
      myReply: 'Balasan WorldPickle',
      myRefresh: 'Muat ulang',
      myPhotos: '{n} foto',
      sentId: 'No. pertanyaan',
      soon: 'Balasan akan muncul di sini.',
      netFail: 'Gagal mengirim. Coba lagi sebentar lagi.',
      waitMain: 'Kami cek harga terendah dan tanggal kirim sendiri — biasanya balas dalam 5–15 menit. Tetap di halaman ini dan tunggu sebentar ya!',
      waitSub: 'Kalau halaman ini ditutup, Anda tetap bisa cek lagi kapan saja dengan nomor permintaan.',
      aoTopup: 'Isi ulang {amt} KRW → Pesan otomatis',
      aoNote: 'Setelah isi ulang terkonfirmasi, kami pesan & kirim otomatis — tanpa perlu tekan lagi!',
      orderNow: 'Pesan sekarang dengan harga ini',
      orderNowNote: 'Sekali tekan langsung dipesankan!',
      orderSending: 'Memesan…',
      orderSent: 'Permintaan pesanan terkirim! Kami segera pesan.',
      replyPh: 'Cukup tulis singkat pertanyaan atau perubahan',
      replySend: 'Kirim',
      replySending: 'Mengirim…',
      replySent: 'Terkirim! Kami periksa dan balas.',
      replyFail: 'Gagal mengirim. Coba lagi sebentar.',
      chipOk: 'Tolong pesan seperti ini',
      chipQty: 'Saya mau ubah jumlah',
      chipOther: 'Tolong carikan barang lain',
      chipCancel: 'Saya mau batalkan',
    },
    km: {
      fab: 'សួរត្រឹម 1 វិនាទី', fabSub: 'ឆ្លើយលឿន', ctaPhoto: 'សួរត្រឹម 1 វិនាទី · សុំតម្លៃ',
      title: 'សួររហ័ស',
      subtitle: 'ផ្ញើរូបថត អក្សរ ឬសំឡេង(និយាយ) តាមផ្លូវណាក៏បាន។ មើលចម្លើយនៅទីនេះក្នុង [សំណួរ · ចម្លើយរបស់ខ្ញុំ]។',
      name: 'ឈ្មោះ', namePh: 'ឧ. Somchai / Min-su',
      email: 'អ៊ីមែល', emailPh: 'អ៊ីមែលសម្រាប់ទទួលចម្លើយ',
      phone: 'ទូរស័ព្ទ · LINE · Zalo (ស្រេចចិត្ត)', phonePh: 'ឧ. +855 12 345 678 / line: somchai',
      type: 'ប្រភេទសំណួរ', message: 'សារ', messagePh: 'សួរអ្វីក៏បាន — សូម្បីខ្លីៗដូចជា \"នេះតម្លៃប៉ុន្មាន?\" ក៏បាន។',
      consent: 'ខ្ញុំយល់ព្រមឲ្យប្រមូល និងប្រើឈ្មោះ ទំនាក់ទំនង សារ និងរូបថតនេះ ដើម្បីឆ្លើយសំណួរ ហើយផ្ញើតាមអ៊ីមែល។',
      photoNote: 'សម្រាប់រូបថតអត្តសញ្ញាណ សូមបន្ថែមរូប selfie 1–2 នៅប្រអប់ 📷 ខាងលើ។',
      spec: 'ទំហំរូបថត', backdrop: 'ផ្ទៃខាងក្រោយ', receipt: 'ការទទួល',
      submit: 'ផ្ញើសំណួរ', sending: 'កំពុងផ្ញើ…',
      success: 'បានទទួលសំណួរហើយ!\nលេខសំណួរ: {id}\nមើលចម្លើយនៅ [សំណួរ · ចម្លើយរបស់ខ្ញុំ]។',
      doneTitle: '✅ បានទទួលរួចរាល់!',
      doneNo: 'លេខទទួល',
      doneOnce: 'ផ្ញើតែម្តងគឺគ្រប់គ្រាន់ហើយ — មិនចាំបាច់ផ្ញើម្តងទៀតទេ!',
      doneNotify: 'ពេលមានចម្លើយ យើងនឹងជូនដំណឹងភ្លាមតាម SMS ឬការជូនដំណឹង!',
      doneBtn: '✅ បានផ្ញើរួច',
      fail: 'ការផ្ញើស្វ័យប្រវត្តិមិនបានសម្រេច។ សូមប្រើប៊ូតុងខាងក្រោមដើម្បីផ្ញើពីកម្មវិធីអ៊ីមែលរបស់អ្នក។',
      mailto: 'បើកកម្មវិធីអ៊ីមែល', copy: 'ចម្លងសារ', copied: 'បានចម្លង',
      close: 'បិទ', required: 'ចាំបាច់',
      typePhoto: 'រូបថតអត្តសញ្ញាណឈុតឆុយ AI', typeParcel: 'កញ្ចប់ · ផ្ញើទំនិញ', typeProxy: 'សេវាទិញជំនួស',
      typeVisa: 'អន្តោប្រវេសន៍ · ទិដ្ឋាការ', typeOther: 'គេហទំព័រ · ផ្សេងៗ',
      specResume: 'ប្រវត្តិរូប 3.5×4.5 សម', specVisa: 'ទិដ្ឋាការ 3.5×4.5 សម', specPassport: 'លិខិតឆ្លងដែន 35×45 មម', specOther: 'ផ្សេងៗ (សរសេរខាងក្រោម)',
      bgWhite: 'ស', bgBlue: 'ខៀវស្រាល', bgGray: 'ប្រផេះស្រាល',
      rcDigital: 'តែឯកសារ JPG (អ៊ីមែល)', rcPrint: 'បោះពុម្ព + ដឹកជញ្ជូនដល់ផ្ទះ',
      byEmail: 'អ៊ីមែល', byPhone: 'ទូរស័ព្ទ / អ្នកនាំសារ',
      photoCam: '📷 ថតរូប', photoGal: '🖼️ ជ្រើសពីអាល់ប៊ុម',
      photoHint: 'ថត ឬជ្រើសរើសរូបថត។ ល្អសម្រាប់សួរ \"នេះតម្លៃប៉ុន្មាន?\"',
      photoCount: 'រូបថត {n}/3',
      photoMax: 'រូបថតយ៉ាងច្រើន 3។',
      photoBig: 'រូបថតធំពេក។ សូមថតម្ដងទៀត។',
      photoRemove: 'លុបរូបថត',
      voiceBtn: '🎤 និយាយផ្ញើសំឡេង', voiceStop: '⏹ ឈប់', voiceAgain: '🔄 ថតម្ដងទៀត', voiceDelete: '🗑️ លុប',
      voiceMax: 'យ៉ាងច្រើន 60 វិនាទី', voiceSec: '{s} វិនាទី', voiceReady: '🎤 ថតសំឡេងរួចរាល់',
      voiceDenied: 'ត្រូវការការអនុញ្ញាតមីក្រូហ្វូន — ចុច 🔒 ក្នុងរបារអាសយដ្ឋាន → អនុញ្ញាតមីក្រូហ្វូន។',
      voiceNoMic: 'រកមិនឃើញមីក្រូហ្វូន។ សូមពិនិត្យឧបករណ៍។',
      voiceUnsupported: 'កម្មវិធីរុករកនេះថតដោយផ្ទាល់មិនបានទេ។ សូមជ្រើសឯកសារសំឡេងខាងក្រោម។',
      voicePick: '📁 ជ្រើសឯកសារសំឡេង',
      voiceBig: 'សំឡេងធំពេក (យ៉ាងច្រើន 2MB)។ សូមថតម្ដងទៀត។',
      voiceFail: 'ថតសំឡេងមិនបានឡើយ។ សូមព្យាយាមម្ដងទៀត។',
      emailOpt: 'អ៊ីមែល (ស្រេចចិត្ត)',
      contactOpt: 'ទូរស័ព្ទ · LINE · Zalo (ស្រេចចិត្ត)',
      contactReq: 'សូមបញ្ចូលអ៊ីមែល ឬទូរស័ព្ទ / LINE / Zalo។',
      emailBad: 'សូមពិនិត្យអ៊ីមែលរបស់អ្នក។',
      needOne: 'សូមបន្ថែមរូបថត ឬសរសេរសារ។',
      nameReq: 'សូមបញ្ចូលឈ្មោះ។',
      tabNew: 'សំណួរថ្មី',
      tabMy: 'សំណួរ · ចម្លើយរបស់ខ្ញុំ',
      myEmpty: 'មិនទាន់មានសំណួរពីកម្មវិធីរុករកនេះទេ។',
      myWaiting: 'កំពុងរង់ចាំចម្លើយ…',
      myReplied: 'បានទទួលចម្លើយ',
      myReply: 'ចម្លើយពី WorldPickle',
      myRefresh: 'ផ្ទុកឡើងវិញ',
      myPhotos: 'រូបថត {n}',
      sentId: 'លេខសំណួរ',
      soon: 'ចម្លើយនឹងបង្ហាញនៅទីនេះ។',
      netFail: 'ផ្ញើមិនបាន។ សូមព្យាយាមម្ដងទៀត។',
      waitMain: 'យើងពិនិត្យតម្លៃទាបបំផុត និងថ្ងៃដឹកជញ្ជូនដោយខ្លួនឯង ហើយជាធម្មតាឆ្លើយក្នុងរយៈពេល 5–15 នាទី។ សូមនៅលើទំព័រនេះ ហើយរង់ចាំបន្តិច!',
      waitSub: 'បើបិទទំព័រនេះ អ្នកនៅតែអាចពិនិត្យឡើងវិញបានគ្រប់ពេល ដោយប្រើលេខទទួល។',
      aoTopup: 'បញ្ចូល {amt} វ៉ុន → កម្មង់ស្វ័យប្រវត្តិ',
      aoNote: 'ពេលបញ្ជាក់ការបញ្ចូលប្រាក់ យើងកម្មង់ និងដឹកជញ្ជូនជូនដោយស្វ័យប្រវត្តិ — មិនចាំបាច់ចុចម្ដងទៀតទេ!',
      orderNow: 'កម្មង់ឥឡូវក្នុងតម្លៃនេះ',
      orderNowNote: 'ចុចម្ដងគត់ កម្មង់ភ្លាម!',
      orderSending: 'កំពុងកម្មង់…',
      orderSent: 'បានផ្ញើសំណើកម្មង់! យើងនឹងកម្មង់ឱ្យភ្លាម។',
      replyPh: 'សរសេរខ្លីៗ តែសំណួរ ឬអ្វីដែលចង់ប្ដូរ',
      replySend: 'ផ្ញើ',
      replySending: 'កំពុងផ្ញើ…',
      replySent: 'បានផ្ញើហើយ! យើងនឹងពិនិត្យ ហើយឆ្លើយតប។',
      replyFail: 'ផ្ញើមិនបាន។ សូមព្យាយាមម្ដងទៀត។',
      chipOk: 'កម្មង់តាមនេះបាន',
      chipQty: 'ខ្ញុំចង់ប្ដូរចំនួន',
      chipOther: 'រកទំនិញផ្សេងឱ្យផង',
      chipCancel: 'ខ្ញុំចង់បោះបង់',
    },
    my: {
      fab: '၁ စက္ကန့် မေးခွန်း', fabSub: 'အမြန်ဖြေကြား', ctaPhoto: '၁ စက္ကန့် မေးခွန်း · စျေးနှုန်းမေးရန်',
      title: 'အမြန်မေးခွန်း',
      subtitle: 'ဓာတ်ပုံ၊ စာတို့ သို့မဟုတ် အသံ(ပြောခြင်း) ဖြင့် လွယ်လွယ် ပို့ပါ။ အဖြေကို ဒီမှာ [ကျွန်ုပ်၏မေးခွန်း · အဖြေ] မှာ ကြည့်ပါ။',
      name: 'နာမည်', namePh: 'ဥပမာ Somchai / Min-su',
      email: 'အီးမေးလ်', emailPh: 'အဖြေလက်ခံမည့် အီးမေးလ်',
      phone: 'ဖုန်း · LINE · Zalo (မဖြည့်လည်းရ)', phonePh: 'ဥပမာ +95 9 123 456 789 / line: somchai',
      type: 'မေးခွန်းအမျိုးအစား', message: 'မက်ဆေ့ချ်', messagePh: 'ဘာမဆို မေးနိုင်ပါတယ် — ဒါ ဘယ်လောက်လဲ? လို တိုတောင်းတာလည်း ရပါတယ်။',
      consent: 'ဤမေးခွန်းကို ဖြေရန် ကျွန်ုပ်၏နာမည်၊ ဆက်သွယ်ရန်အချက်အလက်၊ မက်ဆေ့ချ်နှင့် ဓာတ်ပုံကို စုဆောင်း၍ အီးမေးလ်ဖြင့် ပို့ဆောင်ရန် သဘောတူပါသည်။',
      photoNote: 'ID ဓာတ်ပုံအတွက် အပေါ်က 📷 ဓာတ်ပုံအကွက်ထဲမှာ သာမန် selfie ၁–၂ ပုံ ထည့်ပေးပါ။',
      spec: 'ဓာတ်ပုံအရွယ်အစား', backdrop: 'နောက်ခံအရောင်', receipt: 'လက်ခံပုံ',
      submit: 'မေးခွန်းပို့ရန်', sending: 'ပို့နေသည်…',
      success: 'မေးခွန်း လက်ခံရရှိပါပြီ!\nမေးခွန်းနံပါတ်: {id}\nအဖြေကို [ကျွန်ုပ်၏မေးခွန်း · အဖြေ] တွင် ကြည့်ပါ။',
      doneTitle: '✅ လက်ခံရရှိပါပြီ!',
      doneNo: 'လက်ခံနံပါတ်',
      doneOnce: 'တစ်ကြိမ်တည်း ပို့ရုံပါပဲ — ထပ်မပို့ပါနဲ့!',
      doneNotify: 'အဖြေရောက်လာရင် SMS သို့မဟုတ် အသိပေးချက်ဖြင့် ချက်ချင်း အသိပေးပါမယ်!',
      doneBtn: '✅ ပို့ပြီးပါပြီ',
      fail: 'အလိုအလျောက်ပို့ရန် မအောင်မြင်ပါ။ အောက်ပါခလုတ်ဖြင့် သင့်အီးမေးလ်အက်ပ်မှ ပို့ပေးပါ။',
      mailto: 'အီးမေးလ်အက်ပ်ဖွင့်ရန်', copy: 'စာကို ကူးယူရန်', copied: 'ကူးယူပြီး',
      close: 'ပိတ်ရန်', required: 'လိုအပ်သည်',
      typePhoto: 'AI ဝတ်စုံ ID ဓာတ်ပုံ', typeParcel: 'ပါဆယ် · ပို့ဆောင်ရန်', typeProxy: 'ဝယ်ယူပေးမှု ဝန်ဆောင်မှု',
      typeVisa: 'လူဝင်မှုကြီးကြပ်ရေး · ဗီဇာ', typeOther: 'ဝက်ဘ်ဆိုက် · အခြား',
      specResume: 'CV 3.5×4.5 စင်တီမီတာ', specVisa: 'ဗီဇာ 3.5×4.5 စင်တီမီတာ', specPassport: 'ပတ်စ်ပို့ 35×45 မီလီမီတာ', specOther: 'အခြား (အောက်တွင်ရေးပါ)',
      bgWhite: 'အဖြူ', bgBlue: 'အပြာနု', bgGray: 'မီးခိုးနု',
      rcDigital: 'JPG ဖိုင်သာ (အီးမေးလ်)', rcPrint: 'ပရင့်ထုတ် + အိမ်အထိပို့',
      byEmail: 'အီးမေးလ်', byPhone: 'ဖုန်း / မက်ဆင်ဂျာ',
      photoCam: '📷 ဓာတ်ပုံရိုက်', photoGal: '🖼️ အယ်လ်ဘမ်မှ ရွေး',
      photoHint: 'ဓာတ်ပုံ ရိုက်ပါ သို့မဟုတ် ရွေးပါ။ \"ဒါ ဘယ်လောက်လဲ?\" မေးရာမှာ ကောင်းပါတယ်။',
      photoCount: 'ဓာတ်ပုံ {n}/3',
      photoMax: 'ဓာတ်ပုံ အများဆုံး ၃ ပုံ။',
      photoBig: 'ဓာတ်ပုံ ကြီးလွန်းပါတယ်။ ပြန်ရိုက်ပေးပါ။',
      photoRemove: 'ဓာတ်ပုံ ဖယ်ရန်',
      voiceBtn: '🎤 အသံဖြင့် ပို့ရန်', voiceStop: '⏹ ရပ်ရန်', voiceAgain: '🔄 ပြန်အသံသွင်းရန်', voiceDelete: '🗑️ ဖျက်ရန်',
      voiceMax: 'အများဆုံး ၆၀ စက္ကန့်', voiceSec: '{s} စက္ကန့်', voiceReady: '🎤 အသံသွင်းပြီးပါပြီ',
      voiceDenied: 'မိုက်ခရိုဖုန် ခွင့်ပြုချက် လိုအပ်ပါသည် — လိပ်စာဘားရှိ 🔒 ကိုနှိပ်၍ မိုက်ခရိုဖုန်ကို ခွင့်ပြုပါ။',
      voiceNoMic: 'မိုက်ခရိုဖုန် မတွေ့ပါ။ စက်ပစ္စည်းကို စစ်ဆေးပါ။',
      voiceUnsupported: 'ဤဘရောက်ဇာတွင် တိုက်ရိုက်အသံသွင်း၍ မရပါ။ အောက်မှ အသံဖိုင်ကို ရွေးပါ။',
      voicePick: '📁 အသံဖိုင် ရွေးရန်',
      voiceBig: 'အသံဖိုင် ကြီးလွန်းပါသည် (အများဆုံး 2MB)။ ပြန်အသံသွင်းပါ။',
      voiceFail: 'အသံသွင်း၍ မရပါ။ ထပ်ကြိုးစားပါ။',
      emailOpt: 'အီးမေးလ် (မဖြည့်လည်းရ)',
      contactOpt: 'ဖုန်း · LINE · Zalo (မဖြည့်လည်းရ)',
      contactReq: 'အီးမေးလ် သို့မဟုတ် ဖုန်း / LINE / Zalo ထဲက တစ်ခု ထည့်ပေးပါ။',
      emailBad: 'အီးမေးလ်လိပ်စာကို ပြန်စစ်ပေးပါ။',
      needOne: 'ဓာတ်ပုံထည့်ပါ သို့မဟုတ် မက်ဆေ့ချ်ရေးပါ။',
      nameReq: 'နာမည် ထည့်ပေးပါ။',
      tabNew: 'မေးခွန်းအသစ်',
      tabMy: 'ကျွန်ုပ်၏မေးခွန်း · အဖြေ',
      myEmpty: 'ဒီဘရောက်ဇာကနေ ပို့ထားတဲ့ မေးခွန်း မရှိသေးပါ။',
      myWaiting: 'အဖြေ စောင့်နေသည်…',
      myReplied: 'အဖြေရောက်ပါပြီ',
      myReply: 'WorldPickle အဖြေ',
      myRefresh: 'ပြန်လည်စတင်ရန်',
      myPhotos: 'ဓာတ်ပုံ {n} ပုံ',
      sentId: 'မေးခွန်းနံပါတ်',
      soon: 'အဖြေရလာရင် ဒီမှာ ပေါ်ပါမည်။',
      netFail: 'ပို့ရန် မအောင်မြင်ပါ။ ခဏနေရင် ပြန်စမ်းပါ။',
      waitMain: 'ကျွန်ုပ်တို့သည် အနိမ့်ဆုံးဈေးနှင့် ပို့ဆောင်မည့်ရက်ကို ကိုယ်တိုင်စစ်ဆေးပြီး များသောအားဖြင့် 5–15 မိနစ်အတွင်း ပြန်ဖြေပါသည်။ ဤစာမျက်နှာတွင် ဆက်ရှိပြီး ခဏစောင့်ပေးပါ!',
      waitSub: 'စာမျက်နှာကို ပိတ်သွားလည်း လက်ခံနံပါတ်ဖြင့် အချိန်မရွေး ပြန်ကြည့်နိုင်ပါသည်။',
      aoTopup: '{amt} ဝမ် ဖြည့်လိုက်ရင် အလိုအလျောက် မှာယူ',
      aoNote: 'ငွေဖြည့်မှု အတည်ပြုပြီးရင် ထပ်နှိပ်စရာမလိုဘဲ အလိုအလျောက် မှာယူပြီး ပို့ပေးမည်!',
      orderNow: 'ဒီဈေးနှုန်းနဲ့ ချက်ချင်းမှာယူ',
      orderNowNote: 'တစ်ချက်နှိပ်ရုံနဲ့ ချက်ချင်း မှာယူပြီး!',
      orderSending: 'မှာယူနေသည်…',
      orderSent: 'မှာယူမှု တောင်းဆိုချက် ပို့ပြီး! ချက်ချင်း မှာယူပေးမည်။',
      replyPh: 'မေးချင်တာ သို့မဟုတ် ပြောင်းချင်တာကို အတိုချုပ် ရေးပါ',
      replySend: 'ပို့',
      replySending: 'ပို့နေသည်…',
      replySent: 'ပို့ပြီး! စစ်ဆေးပြီး ပြန်ဖြေပါမည်။',
      replyFail: 'ပို့၍မရပါ။ ခဏနေပြီး ထပ်ကြိုးစားပါ။',
      chipOk: 'ဒီအတိုင်း မှာပေးပါ',
      chipQty: 'အရေအတွက် ပြောင်းချင်သည်',
      chipOther: 'တခြားပစ္စည်း ရှာပေးပါ',
      chipCancel: 'ပယ်ဖျက်ချင်သည်',
    },
    lo: {
      fab: 'ຖາມ 1 ວິນາທີ', fabSub: 'ຕອບໄວ', ctaPhoto: 'ຖາມ 1 ວິນາທີ · ຂໍລາຄາ',
      title: 'ຖາມດ່ວນ',
      subtitle: 'ສົ່ງຮູບ · ຂໍ້ຄວາມ · ຫຼື ສຽງເວົ້າ ຕາມສະດວກ. ເບິ່ງຄຳຕອບໄດ້ນີ້ໃນ [ຄຳຖາມ · ຄຳຕອບຂອງຂ້ອຍ].',
      name: 'ຊື່', namePh: 'ເຊັ່ນ: Somchai / Min-su',
      email: 'ອີເມວ', emailPh: 'ອີເມວສຳລັບຮັບຄຳຕອບ',
      phone: 'ໂທລະສັບ · LINE · Zalo (ບໍ່ບັງຄັບ)', phonePh: 'ເຊັ່ນ: +856 20 1234 5678 / line: somchai',
      type: 'ປະເພດຄຳຖາມ', message: 'ຂໍ້ຄວາມ', messagePh: 'ພິມຄຳຖາມໄດ້ເລີຍ — ສັ້ນໆ ເຊັ່ນ \"ອັນນີ້ລາຄາເທົ່າໃດ?\" ກໍໄດ້.',
      consent: 'ຂ້ອຍຍິນຍອມໃຫ້ເກັບ ແລະ ໃຊ້ຊື່, ຊ່ອງທາງຕິດຕໍ່, ຂໍ້ຄວາມ ແລະ ຮູບນີ້ ເພື່ອຕອບຄຳຖາມ ແລະ ສົ່ງທາງອີເມວ.',
      photoNote: 'ສຳລັບຮູບຕິດບັດ ໃສ່ຮູບເຊວຟີທຳມະດາ 1–2 ຮູບໃນຊ່ອງ 📷 ດ້ານເທິງໄດ້ເລີຍ.',
      spec: 'ຂະໜາດຮູບ', backdrop: 'ສີພື້ນຫຼັງ', receipt: 'ການຮັບສິນຄ້າ',
      submit: 'ສົ່ງຄຳຖາມ', sending: 'ກຳລັງສົ່ງ…',
      success: 'ໄດ້ຮັບຄຳຖາມແລ້ວ!\nເລກທີຄຳຖາມ: {id}\nເບິ່ງຄຳຕອບທີ່ [ຄຳຖາມ · ຄຳຕອບຂອງຂ້ອຍ].',
      doneTitle: '✅ ຮັບເລື່ອງແລ້ວ!',
      doneNo: 'ເລກທີຮັບ',
      doneOnce: 'ສົ່ງພຽງເທື່ອດຽວກໍພໍ — ບໍ່ຕ້ອງສົ່ງຊ້ຳ!',
      doneNotify: 'ເມື່ອມີຄຳຕອບ ພວກເຮົາຈະແຈ້ງໃຫ້ທັນທີທາງ SMS ຫຼື ການແຈ້ງເຕືອນ!',
      doneBtn: '✅ ສົ່ງແລ້ວ',
      fail: 'ສົ່ງອັດຕະໂນມັດບໍ່ສຳເລັດ. ກະລຸນາກົດປຸ່ມຂ້າງລຸ່ມເພື່ອສົ່ງຈາກແອັບອີເມວຂອງທ່ານ.',
      mailto: 'ເປີດແອັບອີເມວ', copy: 'ຄັດລອກຂໍ້ຄວາມ', copied: 'ຄັດລອກແລ້ວ',
      close: 'ປິດ', required: 'ຈຳເປັນ',
      typePhoto: 'ຮູບຕິດບັດຊຸດສູດ AI', typeParcel: 'ພັສດຸ · ສົ່ງເຄື່ອງ', typeProxy: 'ບໍລິການຊື້ແທນ',
      typeVisa: 'ຄົນເຂົ້າເມືອງ · ວີຊາ', typeOther: 'ເວັບໄຊ · ອື່ນໆ',
      specResume: 'ເຣຊູເມ 3.5×4.5 ຊມ', specVisa: 'ວີຊາ 3.5×4.5 ຊມ', specPassport: 'ໜັງສືຜ່ານແດນ 35×45 ມມ', specOther: 'ອື່ນໆ (ລະບຸຂ້າງລຸ່ມ)',
      bgWhite: 'ຂາວ', bgBlue: 'ຟ້າອ່ອນ', bgGray: 'ເທົາອ່ອນ',
      rcDigital: 'ໄຟລ໌ JPG ທາງອີເມວ', rcPrint: 'ພິມ + ສົ່ງເຖິງບ້ານ',
      byEmail: 'ອີເມວ', byPhone: 'ໂທລະສັບ / ເມັສເຊັນເຈີ',
      photoCam: '📷 ຖ່າຍຮູບ', photoGal: '🖼️ ເລືອກຈາກອາລະບ້ຳ',
      photoHint: 'ຖ່າຍ ຫຼື ເລືອກຮູບ. ເໝາະກັບຄຳຖາມ \"ອັນນີ້ລາຄາເທົ່າໃດ?\"',
      photoCount: 'ຮູບ {n}/3',
      photoMax: 'ເພີ່ມໄດ້ສູງສຸດ 3 ຮູບ.',
      photoBig: 'ຮູບໃຫຍ່ເກີນໄປ. ກະລຸນາຖ່າຍໃໝ່.',
      photoRemove: 'ເອົາຮູບອອກ',
      voiceBtn: '🎤 ເວົ້າສົ່ງສຽງ', voiceStop: '⏹ ຢຸດ', voiceAgain: '🔄 ອັດໃໝ່', voiceDelete: '🗑️ ລຶບ',
      voiceMax: 'ສູງສຸດ 60 ວິນາທີ', voiceSec: '{s} ວິນາທີ', voiceReady: '🎤 ອັດສຽງແລ້ວ',
      voiceDenied: 'ຕ້ອງອະນຸຍາດໄມໂຄຣໂຟນ — ແຕະ 🔒 ໃນແຖບທີ່ຢູ່ → ອະນຸຍາດໄມໂຄຣໂຟນ.',
      voiceNoMic: 'ບໍ່ພົບໄມໂຄຣໂຟນ. ກະລຸນາກວດສອບອຸປະກອນ.',
      voiceUnsupported: 'ບຣາວເຊີນີ້ອັດສຽງໂດຍກົງບໍ່ໄດ້. ກະລຸນາເລືອກໄຟລ໌ສຽງທາງລຸ່ມ.',
      voicePick: '📁 ເລືອກໄຟລ໌ສຽງ',
      voiceBig: 'ໄຟລ໌ສຽງໃຫຍ່ເກີນໄປ (ສູງສຸດ 2MB). ກະລຸນາອັດໃໝ່.',
      voiceFail: 'ອັດສຽງບໍ່ສຳເລັດ. ກະລຸນາລອງໃໝ່.',
      emailOpt: 'ອີເມວ (ບໍ່ບັງຄັບ)',
      contactOpt: 'ໂທລະສັບ · LINE · Zalo (ບໍ່ບັງຄັບ)',
      contactReq: 'ກະລຸນາໃສ່ອີເມວ ຫຼື ໂທລະສັບ / LINE / Zalo ຢ່າງໜຶ່ງ.',
      emailBad: 'ກະລຸນາກວດອີເມວຂອງທ່ານ.',
      needOne: 'ກະລຸນາເພີ່ມຮູບ ຫຼື ພິມຄຳຖາມ.',
      nameReq: 'ກະລຸນາໃສ່ຊື່.',
      tabNew: 'ຖາມໃໝ່',
      tabMy: 'ຄຳຖາມ · ຄຳຕອບຂອງຂ້ອຍ',
      myEmpty: 'ຍັງບໍ່ມີຄຳຖາມທີ່ສົ່ງຈາກເບຣົາເຊີນີ້.',
      myWaiting: 'ກຳລັງລໍຖ້າຄຳຕອບ…',
      myReplied: 'ໄດ້ຮັບຄຳຕອບແລ້ວ',
      myReply: 'ຄຳຕອບຈາກ WorldPickle',
      myRefresh: 'ໂຫຼດຄືນ',
      myPhotos: 'ຮູບ {n} ຮູບ',
      sentId: 'ເລກທີຄຳຖາມ',
      soon: 'ຄຳຕອບຈະສະແດງຢູ່ນີ້.',
      netFail: 'ສົ່ງບໍ່ສຳເລັດ. ກະລຸນາລອງໃໝ່ພາຍຫຼັງ.',
      waitMain: 'ພວກເຮົາກວດລາຄາທີ່ຖືກທີ່ສຸດ ແລະ ວັນສົ່ງເອງ ໂດຍປົກກະຕິຈະຕອບພາຍໃນ 5–15 ນາທີ. ກະລຸນາຢູ່ໜ້ານີ້ ແລະ ລໍຖ້າດ່ຽວນີ້!',
      waitSub: 'ເຖິງປິດໜ້ານີ້ ກໍກັບມາເບິ່ງໄດ້ທຸກເວລາດ້ວຍເລກທີຮັບ.',
      aoTopup: 'ເຕີມ {amt} ວອນ → ສັ່ງຊື້ອັດຕະໂນມັດ',
      aoNote: 'ພໍກວດການເຕີມເງິນແລ້ວ ພວກເຮົາຈະສັ່ງຊື້ ແລະ ສົ່ງໃຫ້ອັດຕະໂນມັດ — ບໍ່ຕ້ອງກົດອີກ!',
      orderNow: 'ສັ່ງຊື້ລາຄານີ້ທັນທີ',
      orderNowNote: 'ກົດຄັ້ງດຽວ ກໍສັ່ງຊື້ທັນທີ!',
      orderSending: 'ກຳລັງສັ່ງຊື້…',
      orderSent: 'ສົ່ງຄຳຂໍສັ່ງຊື້ແລ້ວ! ພວກເຮົາຈະສັ່ງໃຫ້ທັນທີ.',
      replyPh: 'ຂຽນສັ້ນໆ ແຕ່ຄຳຖາມ ຫຼື ສິ່ງທີ່ຢາກປ່ຽນ',
      replySend: 'ສົ່ງ',
      replySending: 'ກຳລັງສົ່ງ…',
      replySent: 'ສົ່ງແລ້ວ! ພວກເຮົາຈະກວດ ແລະ ຕອບກັບ.',
      replyFail: 'ສົ່ງບໍ່ໄດ້. ກະລຸນາລອງໃໝ່ອີກຄັ້ງ.',
      chipOk: 'ສັ່ງຕາມນີ້ໄດ້ເລີຍ',
      chipQty: 'ຂ້ອຍຢາກປ່ຽນຈຳນວນ',
      chipOther: 'ຊອກສິນຄ້າອື່ນໃຫ້ແດ່',
      chipCancel: 'ຂ້ອຍຢາກຍົກເລີກ',
    },
    si: {
      fab: 'තත්පර 1ක විමසීම', fabSub: 'ඉක්මන් පිළිතුර', ctaPhoto: 'තත්පර 1ක විමසීම · මිල ඉල්ලන්න',
      title: 'ඉක්මන් විමසීම',
      subtitle: 'ඡායාරූපයක් · වාක්‍යයක් · හෝ හඬින් (කතා කර) එවන්න. පිළිතුර මෙහි [මගේ විමසීම් · පිළිතුරු] තුළ බලන්න.',
      name: 'නම', namePh: 'උදා: Somchai / Min-su',
      email: 'ඊමේල්', emailPh: 'පිළිතුර ලැබෙන ඊමේල් ලිපිනය',
      phone: 'දුරකථන · LINE · Zalo (අත්‍යවශ්‍ය නැත)', phonePh: 'උදා: +94 71 234 5678 / line: somchai',
      type: 'ප්‍රශ්න වර්ගය', message: 'පණිවිඩය', messagePh: 'ඕනෑම දෙයක් අහන්න — \"මේක කීයද?\" වගේ කෙටියෙන් අසන්නත් පුළුවන්.',
      consent: 'මෙම විමසීමට පිළිතුරු දීම සඳහා මගේ නම, සම්බන්ධතා, පණිවිඩය සහ ඡායාරූප එක්රැස් කර ඊමේල් මගින් යැවීමට මම එකඟ වෙමි.',
      photoNote: 'හැඳුනුම්පත් ඡායාරූපය සඳහා ඉහත 📷 කොටුවේ සාමාන්‍ය selfie 1–2ක් එකතු කරන්න.',
      spec: 'ඡායාරූප ප්‍රමාණය', backdrop: 'පසුබිම් වර්ණය', receipt: 'ලබාගැනීමේ ක්‍රමය',
      submit: 'විමසීම යවන්න', sending: 'යවමින්…',
      success: 'ඔබේ විමසීම ලැබුණි!\nවිමසීම් අංකය: {id}\nපිළිතුර [මගේ විමසීම් · පිළිතුරු] තුළ බලන්න.',
      doneTitle: '✅ ලැබුණි!',
      doneNo: 'විමසීම් අංකය',
      doneOnce: 'එක වරක් එවීම ප්‍රමාණවත් — නැවත එවීමට අවශ්‍ය නැත!',
      doneNotify: 'පිළිතුරක් ලැබුණු වහාම SMS හෝ දැනුම්දීමකින් අපි ඔබට දන්වන්නෙමු!',
      doneBtn: '✅ යවා ඇත',
      fail: 'ස්වයංක්‍රීයව යැවීම සාර්ථක නොවීය. කරුණාකර පහත බොත්තමෙන් ඔබේ ඊමේල් යෙදුමෙන් යවන්න.',
      mailto: 'ඊමේල් යෙදුමෙන් යවන්න', copy: 'පණිවිඩය පිටපත් කරන්න', copied: 'පිටපත් විය',
      close: 'වසන්න', required: 'අවශ්‍යයි',
      typePhoto: 'AI ඇඳුම් ID ඡායාරූපය', typeParcel: 'පාර්සල් · යැවීම', typeProxy: 'මිලදී ගැනීමේ සේවාව',
      typeVisa: 'ආගමන · වීසා', typeOther: 'වෙබ් අඩවිය · වෙනත්',
      specResume: 'CV 3.5×4.5 සෙ.මී.', specVisa: 'වීසා 3.5×4.5 සෙ.මී.', specPassport: 'විදේශ ගමන් බලපත්‍රය 35×45 මි.මී.', specOther: 'වෙනත් (පහත ලියන්න)',
      bgWhite: 'සුදු', bgBlue: 'ලා නිල්', bgGray: 'ලා අළු',
      rcDigital: 'JPG ගොනුව පමණක් (ඊමේල්)', rcPrint: 'මුද්‍රණය + නිවසට බෙදාහැරීම',
      byEmail: 'ඊමේල්', byPhone: 'දුරකථන / පණිවිඩ',
      photoCam: '📷 ඡායාරූපයක් ගන්න', photoGal: '🖼️ ඇල්බමයෙන් තෝරන්න',
      photoHint: 'ඡායාරූපයක් ගන්න හෝ තෝරන්න. \"මේක කීයද?\" අසන විට හොඳයි.',
      photoCount: 'ඡායාරූප {n}/3',
      photoMax: 'උපරිම ඡායාරූප 3ක්.',
      photoBig: 'ඡායාරූපය විශාල වැඩියි. නැවත ගන්න.',
      photoRemove: 'ඡායාරූපය ඉවත් කරන්න',
      voiceBtn: '🎤 හඬින් යවන්න', voiceStop: '⏹ නවත්වන්න', voiceAgain: '🔄 නැවත පටිගත කරන්න', voiceDelete: '🗑️ මකන්න',
      voiceMax: 'උපරිම තත්පර 60', voiceSec: 'තත්පර {s}', voiceReady: '🎤 පටිගත කිරීම සූදානම්',
      voiceDenied: 'මයික්‍රෆෝන අවසරය අවශ්‍යයි — ලිපින තීරුවේ 🔒 ඔබා මයික්‍රෆෝනයට ඉඩ දෙන්න.',
      voiceNoMic: 'මයික්‍රෆෝනයක් හමු නොවීය. උපාංගය පරීක්ෂා කරන්න.',
      voiceUnsupported: 'මෙම බ්‍රවුසරයෙන් සෘජුව පටිගත කළ නොහැක. පහතින් හඬ ගොනුවක් තෝරන්න.',
      voicePick: '📁 හඬ ගොනුව තෝරන්න',
      voiceBig: 'ගොනුව විශාල වැඩියි (උපරිම 2MB). නැවත පටිගත කරන්න.',
      voiceFail: 'පටිගත කිරීම අසාර්ථකයි. නැවත උත්සාහ කරන්න.',
      emailOpt: 'ඊමේල් (අත්‍යවශ්‍ය නැත)',
      contactOpt: 'දුරකථන · LINE · Zalo (අත්‍යවශ්‍ය නැත)',
      contactReq: 'කරුණාකර ඊමේල් හෝ දුරකථන / LINE / Zalo එකක් ලියන්න.',
      emailBad: 'ඊමේල් ලිපිනය පරීක්ෂා කරන්න.',
      needOne: 'ඡායාරූපයක් එකතු කරන්න හෝ පණිවිඩය ලියන්න.',
      nameReq: 'කරුණාකර නම ලියන්න.',
      tabNew: 'නව විමසීම',
      tabMy: 'මගේ විමසීම් · පිළිතුරු',
      myEmpty: 'මෙම බ්‍රවුසරයෙන් යැවූ විමසීම් නැත.',
      myWaiting: 'පිළිතුර එනතුරු බලා සිටී…',
      myReplied: 'පිළිතුර ලැබුණි',
      myReply: 'WorldPickle පිළිතුර',
      myRefresh: 'නැවුම් කරන්න',
      myPhotos: 'ඡායාරූප {n}',
      sentId: 'විමසීම් අංකය',
      soon: 'පිළිතුර මෙහි පෙන්වයි.',
      netFail: 'යැවීම අසාර්ථකයි. ටික වේලාවකින් නැවත උත්සාහ කරන්න.',
      waitMain: 'අපි අඩුම මිල සහ බෙදාහැරීමේ දිනය අපිම පරීක්ෂා කර සාමාන්‍යයෙන් මිනිත්තු 5–15කින් පිළිතුරු දෙමු. කරුණාකර මෙම තිරයේම රැඳී මොහොතක් රැඳී සිටින්න!',
      waitSub: 'මෙම තිරය වසා දැමුවත් ඉල්ලුම් අංකයෙන් ඕනෑම වේලාවක නැවත බැලිය හැක.',
      aoTopup: '{amt} වොන් ටොප් අප් කරන්න → ස්වයංක්‍රීයව ඇණවුම්',
      aoNote: 'ටොප් අප් එක තහවුරු වූ පසු අපි ස්වයංක්‍රීයව ඇණවුම් කර යවමු — නැවත ඔබන්න අවශ්‍ය නැත!',
      orderNow: 'මෙම මිලටම ඇණවුම් කරන්න',
      orderNowNote: 'එක් තට්ටුවක් — වහාම ඇණවුම් වේ!',
      orderSending: 'ඇණවුම් කරමින්…',
      orderSent: 'ඇණවුම් ඉල්ලීම යැවිණි! අපි වහාම ඇණවුම් කරමු.',
      replyPh: 'ප්‍රශ්නයක් හෝ වෙනස් කළ යුතු දේ කෙටියෙන් ලියන්න',
      replySend: 'යවන්න',
      replySending: 'යවමින්…',
      replySent: 'යැවුණි! අපි පරීක්ෂා කර පිළිතුරු දෙමු.',
      replyFail: 'යැවීම අසාර්ථකයි. මොහොතකින් නැවත උත්සාහ කරන්න.',
      chipOk: 'මෙසේම ඇණවුම් කරන්න',
      chipQty: 'ප්‍රමාණය වෙනස් කරන්න ඕනේ',
      chipOther: 'වෙනත් භාණ්ඩයක් සොයන්න',
      chipCancel: 'අවලංගු කරන්න ඕනේ',
    },
    hi: {
      fab: '1 सेकंड पूछताछ', fabSub: 'झटपट जवाब', ctaPhoto: '1 सेकंड पूछताछ · रेट पूछें',
      title: 'झटपट पूछताछ',
      subtitle: 'फ़ोटो, लाइन, या आवाज़ (बोलकर) — जो आसान हो उससे भेजें। जवाब यहीं [मेरी पूछताछ · जवाब] में देखें।',
      name: 'नाम', namePh: 'जैसे Somchai / Min-su',
      email: 'ईमेल', emailPh: 'जवाब पाने का ईमेल',
      phone: 'फ़ोन · LINE · Zalo ID (वैकल्पिक)', phonePh: 'जैसे +91 98765 43210 / line: somchai',
      type: 'विषय', message: 'संदेश', messagePh: 'कुछ भी पूछिए — \"यह कितने का है?\" जैसा छोटा भी चलेगा।',
      consent: 'मैं सहमत हूँ कि मेरा नाम, संपर्क, संदेश और फ़ोटो इस पूछताछ का जवाब देने के लिए एकत्र कर ईमेल से भेजे जाएँ।',
      photoNote: 'आईडी फ़ोटो के लिए ऊपर के 📷 फ़ोटो बॉक्स में 1–2 साधारण सेल्फ़ी जोड़ दीजिए।',
      spec: 'फ़ोटो का साइज़', backdrop: 'बैकग्राउंड', receipt: 'प्राप्ति का तरीका',
      submit: 'पूछताछ भेजें', sending: 'भेजा जा रहा है…',
      success: 'आपकी पूछताछ मिल गई!\nपूछताछ नं.: {id}\nजवाब [मेरी पूछताछ · जवाब] में देखें।',
      doneTitle: '✅ प्राप्त हो गया!',
      doneNo: 'पूछताछ नं.',
      doneOnce: 'एक बार भेजना ही काफ़ी है — दोबारा भेजने की ज़रूरत नहीं!',
      doneNotify: 'जवाब आते ही हम SMS या सूचना से तुरंत बता देंगे!',
      doneBtn: '✅ भेजा गया',
      fail: 'स्वतः भेजना नहीं हुआ। कृपया नीचे दिए बटन से अपने ईमेल ऐप से भेजें।',
      mailto: 'ईमेल ऐप से भेजें', copy: 'संदेश कॉपी करें', copied: 'कॉपी हो गया',
      close: 'बंद करें', required: 'ज़रूरी',
      typePhoto: 'AI सूट आईडी फ़ोटो', typeParcel: 'पार्सल · भेजना', typeProxy: 'खरीद सेवा',
      typeVisa: 'इमिग्रेशन · वीज़ा', typeOther: 'वेबसाइट · अन्य',
      specResume: 'रिज़्यूमे 3.5×4.5 सेमी', specVisa: 'वीज़ा 3.5×4.5 सेमी', specPassport: 'पासपोर्ट 35×45 मिमी', specOther: 'अन्य (नीचे लिखें)',
      bgWhite: 'सफ़ेद', bgBlue: 'हल्का नीला', bgGray: 'हल्का स्लेटी',
      rcDigital: 'सिर्फ़ JPG (ईमेल)', rcPrint: 'प्रिंट + घर डिलीवरी',
      byEmail: 'ईमेल', byPhone: 'फ़ोन / मैसेंजर',
      photoCam: '📷 फ़ोटो लें', photoGal: '🖼️ गैलरी से चुनें',
      photoHint: 'फ़ोटो खींचें या चुनें। \"यह कितने का है?\" पूछने के लिए बढ़िया।',
      photoCount: 'फ़ोटो {n}/3',
      photoMax: 'अधिकतम 3 फ़ोटो।',
      photoBig: 'फ़ोटो बहुत बड़ी है। कृपया दोबारा खींचें।',
      photoRemove: 'फ़ोटो हटाएँ',
      voiceBtn: '🎤 बोलकर भेजें', voiceStop: '⏹ रोकें', voiceAgain: '🔄 फिर से रिकॉर्ड करें', voiceDelete: '🗑️ हटाएँ',
      voiceMax: 'अधिकतम 60 सेकंड', voiceSec: '{s} सेकंड', voiceReady: '🎤 रिकॉर्डिंग तैयार',
      voiceDenied: 'माइक्रोफ़ोन की अनुमति चाहिए — ऐड्रेस बार में 🔒 दबाएँ → माइक्रोफ़ोन की अनुमति दें।',
      voiceNoMic: 'माइक्रोफ़ोन नहीं मिला। कृपया डिवाइस जाँचें।',
      voiceUnsupported: 'यह ब्राउज़र सीधे रिकॉर्ड नहीं कर सकता। नीचे से ऑडियो फ़ाइल चुनें।',
      voicePick: '📁 ऑडियो फ़ाइल चुनें',
      voiceBig: 'रिकॉर्डिंग बहुत बड़ी है (अधिकतम 2MB)। फिर से रिकॉर्ड करें।',
      voiceFail: 'रिकॉर्डिंग विफल रही। कृपया फिर कोशिश करें।',
      emailOpt: 'ईमेल (वैकल्पिक)',
      contactOpt: 'फ़ोन · LINE · Zalo (वैकल्पिक)',
      contactReq: 'कृपया ईमेल या फ़ोन / LINE / Zalo में से एक लिखें।',
      emailBad: 'कृपया ईमेल पता जाँचें।',
      needOne: 'कृपया फ़ोटो जोड़ें या संदेश लिखें।',
      nameReq: 'कृपया नाम लिखें।',
      tabNew: 'नई पूछताछ',
      tabMy: 'मेरी पूछताछ · जवाब',
      myEmpty: 'इस ब्राउज़र से भेजी कोई पूछताछ नहीं है।',
      myWaiting: 'जवाब का इंतज़ार…',
      myReplied: 'जवाब आ गया',
      myReply: 'WorldPickle का जवाब',
      myRefresh: 'रीफ़्रेश',
      myPhotos: '{n} फ़ोटो',
      sentId: 'पूछताछ नं.',
      soon: 'जवाब यहाँ दिखेगा।',
      netFail: 'भेजना नहीं हुआ। कृपया थोड़ी देर बाद फिर कोशिश करें।',
      waitMain: 'हम खुद सबसे कम कीमत और डिलीवरी की तारीख देखकर आमतौर पर 5–15 मिनट में जवाब देते हैं। कृपया इसी स्क्रीन पर रहें और थोड़ा इंतज़ार करें!',
      waitSub: 'स्क्रीन बंद कर दें तो भी अनुरोध संख्या से आप कभी भी दोबारा देख सकते हैं।',
      aoTopup: '{amt} KRW टॉप अप करें → ऑटो-ऑर्डर',
      aoNote: 'टॉप अप की पुष्टि होते ही हम अपने आप ऑर्डर और डिलीवरी कर देते हैं — दोबारा दबाने की ज़रूरत नहीं!',
      orderNow: 'इसी कीमत पर अभी ऑर्डर करें',
      orderNowNote: 'एक टैप में ऑर्डर शुरू!',
      orderSending: 'ऑर्डर किया जा रहा है…',
      orderSent: 'ऑर्डर अनुरोध भेजा गया! हम तुरंत ऑर्डर करेंगे।',
      replyPh: 'सिर्फ़ छोटा सवाल या बदलाव लिखें',
      replySend: 'भेजें',
      replySending: 'भेजा जा रहा है…',
      replySent: 'भेज दिया! हम जाँचकर जवाब देंगे।',
      replyFail: 'भेजा नहीं गया। थोड़ी देर बाद फिर कोशिश करें।',
      chipOk: 'इसी तरह ऑर्डर कर दें',
      chipQty: 'मात्रा बदलनी है',
      chipOther: 'दूसरा सामान ढूँढ दें',
      chipCancel: 'रद्द करना है',
    },
    uz: {
      fab: '1 soniyalik savol', fabSub: 'Tez javob', ctaPhoto: '1 soniyalik savol · narx so\'rash',
      title: 'Tez savol',
      subtitle: 'Rasm, matn yoki ovoz (gapirib) — o\'zingizga qulayini yuboring. Javobni shu yerda [Savollarim · javoblar] da ko\'ring.',
      name: 'Ism', namePh: 'masalan: Somchai / Min-su',
      email: 'Email', emailPh: 'Javob yuboriladigan email',
      phone: 'Telefon · LINE · Zalo (ixtiyoriy)', phonePh: 'masalan: +998 90 123 45 67 / line: somchai',
      type: 'Mavzu', message: 'Xabar', messagePh: 'Har qanday savolingizni yozing — \"Bu qancha turadi?\" kabi qisqasi ham bo\'ladi.',
      consent: 'Ismim, aloqa ma\'lumotlarim, xabarim va rasmlarim savolga javob berish uchun to\'planib, email orqali yuborilishiga roziman.',
      photoNote: 'ID rasm uchun yuqoridagi 📷 rasm katagiga 1–2 ta oddiy selfi qo\'shing.',
      spec: 'Rasm o\'lchami', backdrop: 'Fon', receipt: 'Yetkazib berish',
      submit: 'Savol yuborish', sending: 'Yuborilmoqda…',
      success: 'Savolingiz qabul qilindi!\nSavol raqami: {id}\nJavobni [Savollarim · javoblar] da ko\'ring.',
      doneTitle: '✅ Qabul qilindi!',
      doneNo: 'So\'rov raqami',
      doneOnce: 'Bir marta yuborish kifoya — qayta yuborish shart emas!',
      doneNotify: 'Javob kelishi bilan SMS yoki bildirishnoma orqali darhol xabar beramiz!',
      doneBtn: '✅ Yuborildi',
      fail: 'Avtomatik yuborish amalga oshmadi. Iltimos, quyidagi tugma orqali email ilovangizdan yuboring.',
      mailto: 'Email ilovasidan yuborish', copy: 'Matnni nusxalash', copied: 'Nusxalandi',
      close: 'Yopish', required: 'majburiy',
      typePhoto: 'AI kostyumli ID rasm', typeParcel: 'Posilka · jo\'natish', typeProxy: 'Xarid xizmati',
      typeVisa: 'Immigratsiya · viza', typeOther: 'Veb-sayt · boshqa',
      specResume: 'Rezyume 3,5×4,5 sm', specVisa: 'Viza 3,5×4,5 sm', specPassport: 'Pasport 35×45 mm', specOther: 'Boshqa (quyida yozing)',
      bgWhite: 'Oq', bgBlue: 'Och ko\'k', bgGray: 'Och kulrang',
      rcDigital: 'Faqat JPG (email)', rcPrint: 'Chop etish + uyga yetkazish',
      byEmail: 'Email', byPhone: 'Telefon / messenjer',
      photoCam: '📷 Rasmga olish', photoGal: '🖼️ Galereyadan tanlash',
      photoHint: 'Rasmga oling yoki tanlang. \"Bu qancha turadi?\" deb so\'rash uchun qulay.',
      photoCount: 'Rasm {n}/3',
      photoMax: 'Ko\'pi bilan 3 ta rasm.',
      photoBig: 'Rasm juda katta. Qaytadan oling.',
      photoRemove: 'Rasmni olib tashlash',
      voiceBtn: '🎤 Ovoz bilan yuborish', voiceStop: '⏹ To\'xtatish', voiceAgain: '🔄 Qayta yozish', voiceDelete: '🗑️ O\'chirish',
      voiceMax: 'Ko\'pi bilan 60 soniya', voiceSec: '{s} soniya', voiceReady: '🎤 Ovoz yozildi',
      voiceDenied: 'Mikrofon ruxsati kerak — manzil satridagi 🔒 ni bosing → Mikrofonga ruxsat bering.',
      voiceNoMic: 'Mikrofon topilmadi. Qurilmani tekshiring.',
      voiceUnsupported: 'Bu brauzer to\'g\'ridan-to\'g\'ri yozolmaydi. Quyidan audio fayl tanlang.',
      voicePick: '📁 Audio fayl tanlash',
      voiceBig: 'Yozuv juda katta (ko\'pi bilan 2MB). Qayta yozing.',
      voiceFail: 'Yozib bo\'lmadi. Qayta urinib ko\'ring.',
      emailOpt: 'Email (ixtiyoriy)',
      contactOpt: 'Telefon · LINE · Zalo (ixtiyoriy)',
      contactReq: 'Email yoki telefon / LINE / Zalo dan birini yozing.',
      emailBad: 'Email manzilni tekshiring.',
      needOne: 'Rasm qo\'shing yoki xabar yozing.',
      nameReq: 'Ismingizni yozing.',
      tabNew: 'Yangi savol',
      tabMy: 'Savollarim · javoblar',
      myEmpty: 'Bu brauzerdan yuborilgan savol yo\'q.',
      myWaiting: 'Javob kutilmoqda…',
      myReplied: 'Javob keldi',
      myReply: 'WorldPickle javobi',
      myRefresh: 'Yangilash',
      myPhotos: '{n} rasm',
      sentId: 'Savol raqami',
      soon: 'Javob shu yerda ko\'rinadi.',
      netFail: 'Yuborilmadi. Birozdan so\'ng qayta urinib ko\'ring.',
      waitMain: 'Eng past narx va yetkazib berish kunini o\'zimiz tekshiramiz — odatda 5–15 daqiqada javob beramiz. Iltimos, shu sahifada qolib, biroz kuting!',
      waitSub: 'Sahifani yopib yuborsangiz ham, so\'rov raqami bilan istalgan vaqtda qayta ko\'rishingiz mumkin.',
      aoTopup: '{amt} KRW to\'ldirsangiz → avtomatik buyurtma',
      aoNote: 'To\'ldirish tasdiqlanishi bilan buyurtma va yetkazib berish avtomatik amalga oshadi — qayta bosish shart emas!',
      orderNow: 'Shu narxda hoziroq buyurtma',
      orderNowNote: 'Bir marta bossangiz, buyurtma darhol!',
      orderSending: 'Buyurtma qilinmoqda…',
      orderSent: 'Buyurtma so\'rovi yuborildi! Darhol buyurtma qilamiz.',
      replyPh: 'Savol yoki o\'zgartirishni qisqa yozing',
      replySend: 'Yuborish',
      replySending: 'Yuborilmoqda…',
      replySent: 'Yuborildi! Tekshirib javob beramiz.',
      replyFail: 'Yuborilmadi. Birozdan so\'ng qayta urinib ko\'ring.',
      chipOk: 'Shunday buyurtma qilib bering',
      chipQty: 'Miqdorni o\'zgartirmoqchiman',
      chipOther: 'Boshqa mahsulot topib bering',
      chipCancel: 'Bekor qilmoqchiman',
    },
    ru: {
      fab: 'Вопрос за 1 секунду', fabSub: 'Быстрый ответ', ctaPhoto: 'Вопрос за 1 секунду · запросить цену',
      title: 'Быстрый вопрос',
      subtitle: 'Фото, строка или голос (наговорите) — как удобнее. Ответ смотрите здесь в [Мои вопросы · ответы].',
      name: 'Имя', namePh: 'напр. Сомчай / Минсу',
      email: 'Эл. почта', emailPh: 'Куда отправить ответ',
      phone: 'Телефон · LINE · Zalo (необязательно)', phonePh: 'напр. +7 900 123 45 67 / line: somchai',
      type: 'Тема', message: 'Сообщение', messagePh: 'Спрашивайте что угодно — даже короткое «Сколько это стоит?» подойдёт.',
      consent: 'Я согласен(на) на сбор и отправку по email моего имени, контактов, сообщения и фото для ответа на этот вопрос.',
      photoNote: 'Для фото на документы добавьте 1–2 обычных селфи в поле 📷 выше.',
      spec: 'Размер фото', backdrop: 'Фон', receipt: 'Получение',
      submit: 'Отправить вопрос', sending: 'Отправка…',
      success: 'Ваш вопрос получен!\nНомер вопроса: {id}\nОтвет смотрите в [Мои вопросы · ответы].',
      doneTitle: '✅ Принято!',
      doneNo: 'Номер заявки',
      doneOnce: 'Достаточно отправить один раз — повторно отправлять не нужно!',
      doneNotify: 'Как только придёт ответ, мы сразу сообщим вам по SMS или уведомлением!',
      doneBtn: '✅ Отправлено',
      fail: 'Автоотправка не удалась. Пожалуйста, отправьте через кнопку ниже из вашего почтового приложения.',
      mailto: 'Отправить из почтового приложения', copy: 'Копировать текст', copied: 'Скопировано',
      close: 'Закрыть', required: 'обязательно',
      typePhoto: 'Фото на документы (AI-костюм)', typeParcel: 'Посылка · отправка', typeProxy: 'Покупка под заказ',
      typeVisa: 'Иммиграция · виза', typeOther: 'Сайт · другое',
      specResume: 'Резюме 3,5×4,5 см', specVisa: 'Виза 3,5×4,5 см', specPassport: 'Паспорт 35×45 мм', specOther: 'Другое (указать ниже)',
      bgWhite: 'Белый', bgBlue: 'Светло-синий', bgGray: 'Светло-серый',
      rcDigital: 'Только JPG (email)', rcPrint: 'Печать + доставка домой',
      byEmail: 'Email', byPhone: 'Телефон / мессенджер',
      photoCam: '📷 Сделать фото', photoGal: '🖼️ Выбрать из галереи',
      photoHint: 'Сфотографируйте или выберите фото. Удобно для «Сколько это стоит?»',
      photoCount: 'Фото {n}/3',
      photoMax: 'Максимум 3 фото.',
      photoBig: 'Фото слишком большое. Сделайте новое.',
      photoRemove: 'Убрать фото',
      voiceBtn: '🎤 Отправить голосом', voiceStop: '⏹ Стоп', voiceAgain: '🔄 Записать заново', voiceDelete: '🗑️ Удалить',
      voiceMax: 'До 60 сек.', voiceSec: '{s} сек.', voiceReady: '🎤 Запись готова',
      voiceDenied: 'Нужно разрешение на микрофон — нажмите 🔒 в адресной строке → разрешите Микрофон.',
      voiceNoMic: 'Микрофон не найден. Проверьте устройство.',
      voiceUnsupported: 'Этот браузер не может записывать напрямую. Выберите аудиофайл ниже.',
      voicePick: '📁 Выбрать аудиофайл',
      voiceBig: 'Запись слишком большая (до 2 МБ). Запишите заново.',
      voiceFail: 'Не удалось записать. Попробуйте ещё раз.',
      emailOpt: 'Эл. почта (необязательно)',
      contactOpt: 'Телефон · LINE · Zalo (необязательно)',
      contactReq: 'Укажите эл. почту или телефон / LINE / Zalo.',
      emailBad: 'Проверьте адрес эл. почты.',
      needOne: 'Добавьте фото или напишите сообщение.',
      nameReq: 'Укажите имя.',
      tabNew: 'Новый вопрос',
      tabMy: 'Мои вопросы · ответы',
      myEmpty: 'В этом браузере ещё нет отправленных вопросов.',
      myWaiting: 'Ждём ответ…',
      myReplied: 'Ответ пришёл',
      myReply: 'Ответ WorldPickle',
      myRefresh: 'Обновить',
      myPhotos: '{n} фото',
      sentId: 'Номер вопроса',
      soon: 'Ответ появится здесь.',
      netFail: 'Отправка не удалась. Попробуйте чуть позже.',
      waitMain: 'Мы сами проверяем самую низкую цену и дату доставки и обычно отвечаем через 5–15 минут. Пожалуйста, оставайтесь на этом экране и подождите немного!',
      waitSub: 'Даже если закроете экран, вы сможете проверить снова в любое время по номеру заявки.',
      aoTopup: 'Пополнить {amt} вон → авто-заказ',
      aoNote: 'После подтверждения пополнения заказ и доставка оформятся автоматически — нажимать ещё раз не нужно!',
      orderNow: 'Заказать по этой цене',
      orderNowNote: 'Одно нажатие — заказ сразу!',
      orderSending: 'Оформляем заказ…',
      orderSent: 'Запрос на заказ отправлен! Мы сразу оформим заказ.',
      replyPh: 'Коротко: вопрос или что изменить',
      replySend: 'Отправить',
      replySending: 'Отправка…',
      replySent: 'Отправлено! Мы проверим и ответим.',
      replyFail: 'Не удалось отправить. Попробуйте ещё раз.',
      chipOk: 'Закажите так, как есть',
      chipQty: 'Хочу изменить количество',
      chipOther: 'Найдите другой товар',
      chipCancel: 'Хочу отменить',
    }
  };

  /* 🆕 v31 (2026-12-25): 접수 확인 문자 · 중복 접수 · 접수번호 확인 문구 — 12개 언어(기존 T 위에 덮어쓴다) */
  var T31 = {
    ko: {
      doneSms: "📩 접수 확인 문자를 방금 보내 드렸어요!",
      doneNotify: "답장은 보통 5~15분 안에 문자·알림으로 드려요.",
      doneWhere: "「{tab}」 탭에서도 볼 수 있어요.",
      doneCheck: "다른 기기에서는 접수번호 + 휴대폰 뒤 4자리로 확인할 수 있어요.",
      dupAskTitle: "이미 접수된 문의가 있어요 ({id})",
      dupAskBody: "같은 건이라면 다시 보내지 않으셔도 돼요. 추가로 보낼 내용이면 기존 문의에 함께 전달할게요.",
      dupAskYes: "➕ 추가 내용으로 보내기",
      dupAskNo: "그만두기",
      dupDoneTitle: "이미 접수된 문의예요!",
      dupDoneBody: "방금 보내신 내용은 기존 문의에 함께 전달했어요. 새 문의는 만들지 않았어요.",
      dupDoneRecent: "방금 접수된 문의와 같은 번호예요. 새 문의는 만들지 않았어요.",
      dupViewMy: "내 문의 · 답장 보기",
      chkTitle: "🔎 접수번호로 내 문의 확인",
      chkHelp: "접수번호와 접수할 때 적은 휴대폰 뒤 4자리를 입력해 주세요.",
      chkIdPh: "INQ-20261225-091234-ABCD",
      chkLast4: "휴대폰 뒤 4자리",
      chkBtn: "확인",
      chkBusy: "확인 중…",
      chkBad4: "휴대폰 뒤 4자리를 적어 주세요.",
      chkNotFound: "접수번호를 찾지 못했어요. 다시 확인해 주세요.",
      chkMismatch: "휴대폰 뒤 4자리가 맞지 않아요.",
      chkNoPhone: "휴대폰 번호로 접수한 문의만 접수번호로 확인할 수 있어요.",
      chkRate: "시도가 너무 많아요. 잠시 뒤 다시 시도해 주세요.",
      chkFound: "✅ 접수된 문의예요! 아래에 표시했어요.",
    },
    en: {
      doneSms: "📩 We just sent you a confirmation text!",
      doneNotify: "We usually reply by text or notification within 5–15 minutes.",
      doneWhere: "You can also see it in the \"{tab}\" tab.",
      doneCheck: "On another device, check with your inquiry no. + last 4 digits of your phone.",
      dupAskTitle: "You already have a submitted inquiry ({id})",
      dupAskBody: "If it's the same thing, no need to send it again. If you have something to add, we'll pass it to the existing inquiry.",
      dupAskYes: "➕ Send as an addition",
      dupAskNo: "Cancel",
      dupDoneTitle: "This inquiry is already in!",
      dupDoneBody: "What you just sent was added to your existing inquiry. No new inquiry was created.",
      dupDoneRecent: "Same phone as the inquiry just received. No new inquiry was created.",
      dupViewMy: "View my inquiry · reply",
      chkTitle: "🔎 Check my inquiry by number",
      chkHelp: "Enter your inquiry no. and the last 4 digits of the phone you used.",
      chkIdPh: "INQ-20261225-091234-ABCD",
      chkLast4: "Last 4 digits of phone",
      chkBtn: "Check",
      chkBusy: "Checking…",
      chkBad4: "Enter the last 4 digits of your phone.",
      chkNotFound: "Inquiry no. not found. Please check again.",
      chkMismatch: "The last 4 digits don't match.",
      chkNoPhone: "Only inquiries submitted with a phone number can be checked by inquiry no.",
      chkRate: "Too many attempts. Please try again in a moment.",
      chkFound: "✅ Found it! Shown below.",
    },
    th: {
      doneSms: "📩 เราเพิ่งส่ง SMS ยืนยันการรับเรื่องให้คุณแล้ว!",
      doneNotify: "ปกติเราจะตอบกลับทาง SMS หรือการแจ้งเตือนภายใน 5–15 นาที",
      doneWhere: "ดูได้ในแท็บ «{tab}» ด้วย",
      doneCheck: "ถ้าอยู่อีกอุปกรณ์ ตรวจสอบด้วยเลขที่คำถาม + 4 ตัวท้ายเบอร์โทรได้",
      dupAskTitle: "มีคำถามที่ส่งไปแล้ว ({id})",
      dupAskBody: "ถ้าเป็นเรื่องเดียวกัน ไม่ต้องส่งซ้ำก็ได้ ถ้ามีข้อมูลเพิ่ม เราจะส่งต่อให้คำถามเดิม",
      dupAskYes: "➕ ส่งเป็นข้อมูลเพิ่ม",
      dupAskNo: "ยกเลิก",
      dupDoneTitle: "คำถามนี้ส่งไปแล้วนะ!",
      dupDoneBody: "สิ่งที่คุณเพิ่งส่ง ถูกเพิ่มไปในคำถามเดิมแล้ว ไม่ได้สร้างคำถามใหม่",
      dupDoneRecent: "เบอร์เดียวกับคำถามที่เพิ่งส่ง ไม่ได้สร้างคำถามใหม่",
      dupViewMy: "ดูคำถาม · คำตอบของฉัน",
      chkTitle: "🔎 ตรวจสอบคำถามด้วยเลขที่",
      chkHelp: "กรอกเลขที่คำถาม และ 4 ตัวท้ายของเบอร์โทรที่ใช้ตอนส่ง",
      chkIdPh: "INQ-20261225-091234-ABCD",
      chkLast4: "4 ตัวท้ายเบอร์โทร",
      chkBtn: "ตรวจสอบ",
      chkBusy: "กำลังตรวจสอบ…",
      chkBad4: "กรุณากรอก 4 ตัวท้ายเบอร์โทร",
      chkNotFound: "ไม่พบเลขที่คำถามนี้ กรุณาตรวจสอบอีกครั้ง",
      chkMismatch: "4 ตัวท้ายเบอร์โทรไม่ตรงกัน",
      chkNoPhone: "ตรวจสอบด้วยเลขที่ได้เฉพาะคำถามที่ส่งพร้อมเบอร์โทร",
      chkRate: "ลองหลายครั้งเกินไป กรุณาลองใหม่ภายหลัง",
      chkFound: "✅ พบคำถามแล้ว! แสดงด้านล่าง",
    },
    vi: {
      doneSms: "📩 Chúng tôi vừa gửi SMS xác nhận đã nhận cho bạn!",
      doneNotify: "Thường trong 5–15 phút chúng tôi sẽ trả lời qua SMS hoặc thông báo.",
      doneWhere: "Bạn cũng xem được ở tab «{tab}».",
      doneCheck: "Ở thiết bị khác, hãy kiểm tra bằng mã tiếp nhận + 4 số cuối điện thoại.",
      dupAskTitle: "Bạn đã có câu hỏi đã gửi ({id})",
      dupAskBody: "Nếu cùng nội dung thì không cần gửi lại. Nếu có thêm nội dung, chúng tôi sẽ gửi kèm vào câu hỏi cũ.",
      dupAskYes: "➕ Gửi bổ sung",
      dupAskNo: "Thôi",
      dupDoneTitle: "Câu hỏi này đã được tiếp nhận rồi!",
      dupDoneBody: "Nội dung bạn vừa gửi đã được thêm vào câu hỏi cũ. Không tạo câu hỏi mới.",
      dupDoneRecent: "Cùng số điện thoại với câu hỏi vừa tiếp nhận. Không tạo câu hỏi mới.",
      dupViewMy: "Xem câu hỏi · trả lời của tôi",
      chkTitle: "🔎 Kiểm tra câu hỏi bằng mã tiếp nhận",
      chkHelp: "Nhập mã tiếp nhận và 4 số cuối số điện thoại bạn đã dùng.",
      chkIdPh: "INQ-20261225-091234-ABCD",
      chkLast4: "4 số cuối điện thoại",
      chkBtn: "Kiểm tra",
      chkBusy: "Đang kiểm tra…",
      chkBad4: "Vui lòng nhập 4 số cuối điện thoại.",
      chkNotFound: "Không tìm thấy mã tiếp nhận. Vui lòng kiểm tra lại.",
      chkMismatch: "4 số cuối điện thoại không đúng.",
      chkNoPhone: "Chỉ câu hỏi gửi kèm số điện thoại mới kiểm tra được bằng mã tiếp nhận.",
      chkRate: "Thử quá nhiều lần. Vui lòng thử lại sau.",
      chkFound: "✅ Đã tìm thấy! Hiển thị bên dưới.",
    },
    id: {
      doneSms: "📩 Kami baru saja mengirim SMS konfirmasi ke Anda!",
      doneNotify: "Biasanya kami balas lewat SMS atau notifikasi dalam 5–15 menit.",
      doneWhere: "Bisa juga dilihat di tab «{tab}».",
      doneCheck: "Di perangkat lain, cek dengan no. permintaan + 4 digit terakhir nomor HP.",
      dupAskTitle: "Anda sudah punya permintaan terkirim ({id})",
      dupAskBody: "Kalau sama, tidak perlu kirim lagi. Kalau ada tambahan, akan kami kirimkan ke permintaan yang sudah ada.",
      dupAskYes: "➕ Kirim sebagai tambahan",
      dupAskNo: "Batal",
      dupDoneTitle: "Permintaan ini sudah masuk!",
      dupDoneBody: "Yang baru Anda kirim sudah ditambahkan ke permintaan lama. Tidak ada permintaan baru.",
      dupDoneRecent: "Nomor yang sama dengan permintaan yang baru masuk. Tidak ada permintaan baru.",
      dupViewMy: "Lihat permintaan · balasan saya",
      chkTitle: "🔎 Cek permintaan dengan no. permintaan",
      chkHelp: "Masukkan no. permintaan dan 4 digit terakhir nomor HP yang Anda pakai.",
      chkIdPh: "INQ-20261225-091234-ABCD",
      chkLast4: "4 digit terakhir HP",
      chkBtn: "Cek",
      chkBusy: "Memeriksa…",
      chkBad4: "Masukkan 4 digit terakhir nomor HP.",
      chkNotFound: "No. permintaan tidak ditemukan. Coba periksa lagi.",
      chkMismatch: "4 digit terakhir nomor HP tidak cocok.",
      chkNoPhone: "Hanya permintaan dengan nomor HP yang bisa dicek dengan no. permintaan.",
      chkRate: "Terlalu banyak percobaan. Coba lagi sebentar.",
      chkFound: "✅ Ditemukan! Ditampilkan di bawah.",
    },
    km: {
      doneSms: "📩 យើងបានផ្ញើ SMS បញ្ជាក់ការទទួលជូនអ្នកហើយ!",
      doneNotify: "ជាធម្មតាយើងឆ្លើយតបតាម SMS ឬការជូនដំណឹងក្នុងរយៈពេល 5–15 នាទី។",
      doneWhere: "អាចមើលក្នុងផ្ទាំង «{tab}» ផងដែរ។",
      doneCheck: "នៅឧបករណ៍ផ្សេង សូមពិនិត្យដោយលេខទទួល + ៤ តួចុងក្រោយនៃលេខទូរស័ព្ទ។",
      dupAskTitle: "អ្នកមានសំណួរដែលបានផ្ញើរួច ({id})",
      dupAskBody: "បើជារឿងដូចគ្នា មិនចាំបាច់ផ្ញើម្តងទៀតទេ។ បើមានបន្ថែម យើងនឹងបញ្ជូនបន្ថែមទៅសំណួរចាស់។",
      dupAskYes: "➕ ផ្ញើជាព័ត៌មានបន្ថែម",
      dupAskNo: "បោះបង់",
      dupDoneTitle: "សំណួរនេះបានទទួលរួចហើយ!",
      dupDoneBody: "អ្វីដែលអ្នកទើបផ្ញើ ត្រូវបានបញ្ចូលទៅសំណួរចាស់។ មិនបានបង្កើតសំណួរថ្មីទេ។",
      dupDoneRecent: "លេខដូចសំណួរដែលទើបទទួល។ មិនបានបង្កើតសំណួរថ្មីទេ។",
      dupViewMy: "មើលសំណួរ · ចម្លើយរបស់ខ្ញុំ",
      chkTitle: "🔎 ពិនិត្យសំណួរដោយលេខទទួល",
      chkHelp: "បញ្ចូលលេខទទួល និង ៤ តួចុងក្រោយនៃលេខទូរស័ព្ទដែលបានប្រើ។",
      chkIdPh: "INQ-20261225-091234-ABCD",
      chkLast4: "៤ តួចុងក្រោយនៃលេខទូរស័ព្ទ",
      chkBtn: "ពិនិត្យ",
      chkBusy: "កំពុងពិនិត្យ…",
      chkBad4: "សូមបញ្ចូល ៤ តួចុងក្រោយនៃលេខទូរស័ព្ទ។",
      chkNotFound: "រកមិនឃើញលេខទទួល។ សូមពិនិត្យម្តងទៀត។",
      chkMismatch: "៤ តួចុងក្រោយនៃលេខទូរស័ព្ទមិនត្រូវគ្នា។",
      chkNoPhone: "មានតែសំណួរដែលផ្ញើដោយលេខទូរស័ព្ទទេ ដែលអាចពិនិត្យដោយលេខទទួល។",
      chkRate: "សាកច្រើនពេក។ សូមសាកម្តងទៀតបន្តិច។",
      chkFound: "✅ រកឃើញហើយ! បង្ហាញខាងក្រោម។",
    },
    my: {
      doneSms: "📩 သင့်ထံ SMS အတည်ပြုချက် ပို့ပေးလိုက်ပါပြီ!",
      doneNotify: "များသောအားဖြင့် ၅–၁၅ မိနစ်အတွင်း SMS သို့မဟုတ် အသိပေးချက်ဖြင့် ပြန်ဖြေပါမည်။",
      doneWhere: "«{tab}» တဘ်တွင်လည်း ကြည့်နိုင်ပါသည်။",
      doneCheck: "အခြားစက်မှ လက်ခံနံပါတ် + ဖုန်းနံပါတ် နောက်ဆုံး ၄ လုံးဖြင့် စစ်နိုင်ပါသည်။",
      dupAskTitle: "ပို့ပြီးသား မေးခွန်း ရှိသည် ({id})",
      dupAskBody: "တူညီသောကိစ္စဖြစ်လျှင် ထပ်ပို့ရန် မလိုပါ။ ထပ်တိုးစရာရှိလျှင် ရှိပြီးသားမေးခွန်းထံ ပေါင်းထည့်ပေးပါမည်။",
      dupAskYes: "➕ ထပ်တိုးအဖြစ် ပို့မည်",
      dupAskNo: "ရပ်မည်",
      dupDoneTitle: "ဒီမေးခွန်း လက်ခံရရှိပြီးသား ဖြစ်သည်!",
      dupDoneBody: "ခုနက ပို့လိုက်သည်များကို ရှိပြီးသားမေးခွန်းထံ ပေါင်းထည့်ပြီးပါပြီ။ မေးခွန်းအသစ် မဖန်တီးပါ။",
      dupDoneRecent: "ခုနက လက်ခံရရှိသည့် မေးခွန်းနှင့် ဖုန်းနံပါတ်တူသည်။ မေးခွန်းအသစ် မဖန်တီးပါ။",
      dupViewMy: "ကျွန်ုပ်၏မေးခွန်း · အဖြေ ကြည့်ရန်",
      chkTitle: "🔎 လက်ခံနံပါတ်ဖြင့် မေးခွန်းစစ်ရန်",
      chkHelp: "လက်ခံနံပါတ်နှင့် ပို့စဉ်သုံးခဲ့သော ဖုန်းနံပါတ် နောက်ဆုံး ၄ လုံးကို ထည့်ပါ။",
      chkIdPh: "INQ-20261225-091234-ABCD",
      chkLast4: "ဖုန်းနောက်ဆုံး ၄ လုံး",
      chkBtn: "စစ်မည်",
      chkBusy: "စစ်ဆေးနေသည်…",
      chkBad4: "ဖုန်းနံပါတ် နောက်ဆုံး ၄ လုံးကို ထည့်ပါ။",
      chkNotFound: "လက်ခံနံပါတ် မတွေ့ပါ။ ပြန်စစ်ကြည့်ပါ။",
      chkMismatch: "ဖုန်းနောက်ဆုံး ၄ လုံး မကိုက်ညီပါ။",
      chkNoPhone: "ဖုန်းနံပါတ်ဖြင့် ပို့ထားသော မေးခွန်းများသာ လက်ခံနံပါတ်ဖြင့် စစ်နိုင်သည်။",
      chkRate: "ကြိုးစားမှု များလွန်းသည်။ ခဏအကြာ ပြန်စမ်းပါ။",
      chkFound: "✅ တွေ့ပါပြီ! အောက်တွင် ပြထားသည်။",
    },
    lo: {
      doneSms: "📩 ພວກເຮົາໄດ້ສົ່ງ SMS ຢືນຢັນການຮັບເລື່ອງໃຫ້ທ່ານແລ້ວ!",
      doneNotify: "ປົກກະຕິພວກເຮົາຈະຕອບກັບທາງ SMS ຫຼື ການແຈ້ງເຕືອນພາຍໃນ 5–15 ນາທີ.",
      doneWhere: "ເບິ່ງໄດ້ໃນແທັບ «{tab}» ນຳອີກ.",
      doneCheck: "ໃນອຸປະກອນອື່ນ ກວດໄດ້ດ້ວຍເລກທີຮັບ + 4 ໂຕທ້າຍເບີໂທ.",
      dupAskTitle: "ມີຄຳຖາມທີ່ສົ່ງໄປແລ້ວ ({id})",
      dupAskBody: "ຖ້າເປັນເລື່ອງດຽວກັນ ບໍ່ຕ້ອງສົ່ງຊ້ຳ. ຖ້າມີຂໍ້ມູນເພີ່ມ ພວກເຮົາຈະສົ່ງໄປຕໍ່ໃສ່ຄຳຖາມເດີມ.",
      dupAskYes: "➕ ສົ່ງເປັນຂໍ້ມູນເພີ່ມ",
      dupAskNo: "ຍົກເລີກ",
      dupDoneTitle: "ຄຳຖາມນີ້ຮັບເລື່ອງແລ້ວ!",
      dupDoneBody: "ສິ່ງທີ່ທ່ານຫາກໍ່ສົ່ງ ຖືກເພີ່ມໃສ່ຄຳຖາມເດີມແລ້ວ. ບໍ່ໄດ້ສ້າງຄຳຖາມໃໝ່.",
      dupDoneRecent: "ເບີດຽວກັບຄຳຖາມທີ່ຫາກໍ່ຮັບ. ບໍ່ໄດ້ສ້າງຄຳຖາມໃໝ່.",
      dupViewMy: "ເບິ່ງຄຳຖາມ · ຄຳຕອບຂອງຂ້ອຍ",
      chkTitle: "🔎 ກວດຄຳຖາມດ້ວຍເລກທີຮັບ",
      chkHelp: "ໃສ່ເລກທີຮັບ ແລະ 4 ໂຕທ້າຍເບີໂທທີ່ໃຊ້ຕອນສົ່ງ.",
      chkIdPh: "INQ-20261225-091234-ABCD",
      chkLast4: "4 ໂຕທ້າຍເບີໂທ",
      chkBtn: "ກວດ",
      chkBusy: "ກຳລັງກວດ…",
      chkBad4: "ກະລຸນາໃສ່ 4 ໂຕທ້າຍເບີໂທ.",
      chkNotFound: "ບໍ່ພົບເລກທີຮັບ. ກະລຸນາກວດຄືນ.",
      chkMismatch: "4 ໂຕທ້າຍເບີໂທບໍ່ກົງກັນ.",
      chkNoPhone: "ກວດດ້ວຍເລກທີຮັບໄດ້ສະເພາະຄຳຖາມທີ່ສົ່ງພ້ອມເບີໂທ.",
      chkRate: "ລອງຫຼາຍເທື່ອເກີນໄປ. ກະລຸນາລອງໃໝ່ພາຍຫຼັງ.",
      chkFound: "✅ ພົບແລ້ວ! ສະແດງຢູ່ລຸ່ມນີ້.",
    },
    si: {
      doneSms: "📩 ඔබට SMS තහවුරු කිරීමක් යවා ඇත!",
      doneNotify: "සාමාන්‍යයෙන් මිනිත්තු 5–15කින් SMS හෝ දැනුම්දීමකින් අපි පිළිතුරු දෙමු.",
      doneWhere: "«{tab}» පටිත්තෙන්ද බැලිය හැක.",
      doneCheck: "වෙනත් උපාංගයකින් විමසීම් අංකය + දුරකථන අවසන් අංක 4 මගින් පරීක්ෂා කරන්න.",
      dupAskTitle: "දැනටමත් යවා ඇති විමසීමක් ඇත ({id})",
      dupAskBody: "එකම දෙය නම් යළි යැවීම අවශ්‍ය නැත. එකතු කිරීමක් නම් පැරණි විමසීමට එකතු කරමු.",
      dupAskYes: "➕ අතිරේකයක් ලෙස යවන්න",
      dupAskNo: "අවලංගු",
      dupDoneTitle: "මෙම විමසීම දැනටමත් ලැබී ඇත!",
      dupDoneBody: "ඔබ දැන් යැවූ දේ පැරණි විමසීමට එකතු කර ඇත. නව විමසීමක් සාදා නැත.",
      dupDoneRecent: "දැන් ලැබුණු විමසීමේ අංකයම. නව විමසීමක් සාදා නැත.",
      dupViewMy: "මගේ විමසීම · පිළිතුර බලන්න",
      chkTitle: "🔎 විමසීම් අංකයෙන් මගේ විමසීම පරීක්ෂා කරන්න",
      chkHelp: "විමසීම් අංකය සහ ඔබ භාවිත කළ දුරකථනයේ අවසන් අංක 4 ඇතුළත් කරන්න.",
      chkIdPh: "INQ-20261225-091234-ABCD",
      chkLast4: "දුරකථන අවසන් අංක 4",
      chkBtn: "පරීක්ෂා කරන්න",
      chkBusy: "පරීක්ෂා කරමින්…",
      chkBad4: "දුරකථන අවසන් අංක 4 ඇතුළත් කරන්න.",
      chkNotFound: "විමසීම් අංකය හමු නොවීය. නැවත පරීක්ෂා කරන්න.",
      chkMismatch: "දුරකථන අවසන් අංක 4 නොගැලපේ.",
      chkNoPhone: "දුරකථන අංකය සමඟ යැවූ විමසීම් පමණක් විමසීම් අංකයෙන් පරීක්ෂා කළ හැක.",
      chkRate: "උත්සාහ ඉතා වැඩිය. ටිකකින් නැවත උත්සාහ කරන්න.",
      chkFound: "✅ හමු විය! පහත පෙන්වා ඇත.",
    },
    hi: {
      doneSms: "📩 हमने आपको confirmation SMS भेज दिया है!",
      doneNotify: "हम आमतौर पर 5–15 मिनट में SMS या सूचना से जवाब देते हैं।",
      doneWhere: "आप «{tab}» टैब में भी देख सकते हैं।",
      doneCheck: "दूसरे डिवाइस पर पूछताछ नं. + फ़ोन के आख़िरी 4 अंक से जाँचें।",
      dupAskTitle: "आपकी एक पूछताछ पहले ही भेजी जा चुकी है ({id})",
      dupAskBody: "अगर वही बात है तो दोबारा भेजने की ज़रूरत नहीं। कुछ जोड़ना हो तो हम पुरानी पूछताछ में जोड़ देंगे।",
      dupAskYes: "➕ अतिरिक्त जानकारी भेजें",
      dupAskNo: "रहने दें",
      dupDoneTitle: "यह पूछताछ पहले ही मिल चुकी है!",
      dupDoneBody: "आपने जो अभी भेजा, वह पुरानी पूछताछ में जोड़ दिया गया है। नई पूछताछ नहीं बनी।",
      dupDoneRecent: "अभी मिली पूछताछ वही नंबर है। नई पूछताछ नहीं बनी।",
      dupViewMy: "मेरी पूछताछ · जवाब देखें",
      chkTitle: "🔎 पूछताछ नं. से मेरी पूछताछ जाँचें",
      chkHelp: "पूछताछ नं. और भेजते समय इस्तेमाल किए फ़ोन के आख़िरी 4 अंक डालें।",
      chkIdPh: "INQ-20261225-091234-ABCD",
      chkLast4: "फ़ोन के आख़िरी 4 अंक",
      chkBtn: "जाँचें",
      chkBusy: "जाँच हो रही है…",
      chkBad4: "फ़ोन के आख़िरी 4 अंक डालें।",
      chkNotFound: "पूछताछ नं. नहीं मिला। कृपया दोबारा जाँचें।",
      chkMismatch: "फ़ोन के आख़िरी 4 अंक मेल नहीं खा रहे।",
      chkNoPhone: "सिर्फ़ फ़ोन नंबर के साथ भेजी पूछताछ ही पूछताछ नं. से जाँची जा सकती है।",
      chkRate: "बहुत ज़्यादा कोशिशें। थोड़ी देर बाद फिर जाँचें।",
      chkFound: "✅ मिल गया! नीचे दिखाया है।",
    },
    uz: {
      doneSms: "📩 Sizga tasdiqlovchi SMS yubordik!",
      doneNotify: "Odatda 5–15 daqiqa ichida SMS yoki bildirishnoma orqali javob beramiz.",
      doneWhere: "«{tab}» bo‘limida ham ko‘rishingiz mumkin.",
      doneCheck: "Boshqa qurilmada so‘rov raqami + telefonning oxirgi 4 raqami bilan tekshiring.",
      dupAskTitle: "Sizda allaqachon yuborilgan so‘rov bor ({id})",
      dupAskBody: "Xuddi shu narsa bo‘lsa, qayta yuborish shart emas. Qo‘shimcha bo‘lsa, eski so‘rovga birga yuboramiz.",
      dupAskYes: "➕ Qo‘shimcha sifatida yuborish",
      dupAskNo: "Bekor qilish",
      dupDoneTitle: "Bu so‘rov allaqachon qabul qilingan!",
      dupDoneBody: "Hozir yuborganingiz eski so‘rovga qo‘shildi. Yangi so‘rov yaratilmadi.",
      dupDoneRecent: "Hozir qabul qilingan so‘rov bilan bir xil raqam. Yangi so‘rov yaratilmadi.",
      dupViewMy: "So‘rovim · javobni ko‘rish",
      chkTitle: "🔎 So‘rov raqami bilan so‘rovimni tekshirish",
      chkHelp: "So‘rov raqami va yuborganda ishlatgan telefonning oxirgi 4 raqamini kiriting.",
      chkIdPh: "INQ-20261225-091234-ABCD",
      chkLast4: "Telefonning oxirgi 4 raqami",
      chkBtn: "Tekshirish",
      chkBusy: "Tekshirilmoqda…",
      chkBad4: "Telefonning oxirgi 4 raqamini kiriting.",
      chkNotFound: "So‘rov raqami topilmadi. Qayta tekshiring.",
      chkMismatch: "Telefonning oxirgi 4 raqami mos emas.",
      chkNoPhone: "Telefon raqami bilan yuborilgan so‘rovlarnigina so‘rov raqami bilan tekshirish mumkin.",
      chkRate: "Urinishlar juda ko‘p. Birozdan so‘ng qayta urinib ko‘ring.",
      chkFound: "✅ Topildi! Pastda ko‘rsatildi.",
    },
    ru: {
      doneSms: "📩 Мы отправили вам SMS с подтверждением!",
      doneNotify: "Обычно мы отвечаем по SMS или уведомлением в течение 5–15 минут.",
      doneWhere: "Также можно посмотреть во вкладке «{tab}».",
      doneCheck: "На другом устройстве проверьте по номеру заявки + 4 последним цифрам телефона.",
      dupAskTitle: "У вас уже есть отправленный вопрос ({id})",
      dupAskBody: "Если это то же самое — заново отправлять не нужно. Если нужно добавить — прикрепим к существующему вопросу.",
      dupAskYes: "➕ Отправить как дополнение",
      dupAskNo: "Отменить",
      dupDoneTitle: "Этот вопрос уже принят!",
      dupDoneBody: "То, что вы только что отправили, добавлено к существующему вопросу. Новый вопрос не создан.",
      dupDoneRecent: "Тот же номер, что у только что полученного вопроса. Новый вопрос не создан.",
      dupViewMy: "Мои вопросы · ответы",
      chkTitle: "🔎 Проверить вопрос по номеру заявки",
      chkHelp: "Введите номер заявки и 4 последние цифры телефона, который вы указали.",
      chkIdPh: "INQ-20261225-091234-ABCD",
      chkLast4: "4 последние цифры телефона",
      chkBtn: "Проверить",
      chkBusy: "Проверяем…",
      chkBad4: "Введите 4 последние цифры телефона.",
      chkNotFound: "Номер заявки не найден. Проверьте ещё раз.",
      chkMismatch: "4 последние цифры телефона не совпадают.",
      chkNoPhone: "По номеру заявки можно проверить только вопросы, отправленные с номером телефона.",
      chkRate: "Слишком много попыток. Попробуйте чуть позже.",
      chkFound: "✅ Найдено! Показано ниже.",
    }
  };
  for (var lk31 in T31) { if (T[lk31]) { for (var tk31 in T31[lk31]) T[lk31][tk31] = T31[lk31][tk31]; } }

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
  var langLock = '';        // 🛠️ 2026-12-26: 'inq' — set from the inquiry's own language (?inq= link), page sync must not undo it
  function explicitUrlLang() {
    try { return normLang(new URLSearchParams(location.search).get('lang')) || ''; } catch (e) { return ''; }
  }
  function saveSiteLang(l) {
    if (!l) return;
    try { localStorage.setItem('wp-lang', l); } catch (e) {}
    try { localStorage.setItem('wpq-lang', l); } catch (e) {}
  }
  /* The sheet's lang column is normally filled; if it is empty, guess from the text script. */
  function guessLangFromText(s) {
    s = String(s || '');
    if (/[\u0e00-\u0e7f]/.test(s)) return 'th';
    if (/[\u1780-\u17ff]/.test(s)) return 'km';
    if (/[\u1000-\u109f]/.test(s)) return 'my';
    if (/[\u0e80-\u0eff]/.test(s)) return 'lo';
    if (/[\u0d80-\u0dff]/.test(s)) return 'si';
    if (/[\u0900-\u097f]/.test(s)) return 'hi';
    if (/[\u0400-\u04ff]/.test(s)) return 'ru';
    if (/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(s)) return 'vi';
    return '';
  }
  function inquiryLangOf(info) {
    if (!info) return '';
    var l = normLang(info.lang);
    if (l) return l;
    return guessLangFromText(String(info.reply || '') + ' ' + String(info.message || ''));
  }
  /* 🛠️ 2026-12-26: 답장 카드(?inq= 링크)는 그 문의의 언어(예: vi)를 따라간다 — 한국어 폰의 베트남 고객도 버튼이 베트남어로.
     URL 의 ?lang= 와 모달에서 직접 고른 언어(userPicked)가 언제나 우선한다. 언어를 바꿨으면 true. */
  function applyInquiryLang(info) {
    if (!info) return false;
    if (explicitUrlLang() || userPicked || pageChosen) return false;
    var l = inquiryLangOf(info);
    if (!l) return false;
    if (l === lang) { langLock = 'inq'; saveSiteLang(l); return false; }
    lang = l;
    langLock = 'inq';
    saveSiteLang(l);
    applyLang();
    return true;
  }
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
    + '.wpq-msg[data-done="1"]{padding:0;background:none;border:0;white-space:normal}'
    + '.wpq-done{background:#F1F9E3;border:2.5px solid #22A03C;border-radius:18px;padding:18px 14px 15px;text-align:center;color:#123300}'
    + '.wpq-done-check{width:64px;height:64px;margin:0 auto 8px;border-radius:50%;background:#22A03C;color:#fff;font-size:40px;line-height:64px;font-weight:900;box-shadow:0 10px 20px -10px rgba(34,160,60,.7)}'
    + '.wpq-done-title{margin:0;font-size:22px;font-weight:900;letter-spacing:-.02em;line-height:1.25;color:#145A1F;word-break:keep-all}'
    + '.wpq-done-id{display:inline-flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px 8px;margin:10px 0 0;padding:8px 14px;border-radius:14px;background:#fff;border:1.5px solid #B9DE9E;font-size:14px;font-weight:800;color:#123300;max-width:100%;box-sizing:border-box}'
    + '.wpq-done-idlbl{font-size:12px;font-weight:700;color:#4B6B3F;white-space:nowrap}'
    + '.wpq-done-id b{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:14px;letter-spacing:.01em;word-break:break-all}'
    + '.wpq-done-once{margin:12px 0 0;padding:10px 12px;border-radius:12px;background:#C9F24D;color:#121615;font-size:15.5px;line-height:1.45;font-weight:900;word-break:keep-all}'
    + '.wpq-done-notify{margin:9px 0 0;font-size:13.5px;line-height:1.5;font-weight:700;color:#2E4A22;word-break:keep-all}'
    + '.wpq-send[data-locked="1"]{background:#22A03C;opacity:1;cursor:default;box-shadow:none}'
    + '@media (max-width:600px){.wpq-done-title{font-size:23px}.wpq-done-once{font-size:16px}.wpq-done-id b{font-size:15px}}'
    + '@media (max-width:600px){.wpq-card{border-radius:22px 22px 0 0}.wpq-head{padding:18px 18px 0 20px}.wpq-head h2{font-size:22px}.wpq-langs{padding:12px 18px 0}.wpq-langs button{font-size:13.5px;padding:8px 13px}.wpq-body{padding:14px 18px calc(20px + env(safe-area-inset-bottom))}.wpq-f label{font-size:14.5px}.wpq-f input,.wpq-f select,.wpq-f textarea{font-size:17px;min-height:48px}.wpq-consent{font-size:14px}.wpq-send{min-height:52px;font-size:17px}.wpq-alt{min-height:48px;font-size:15px}.wpq-msg{font-size:15px}.wpq-head .wpq-x{width:44px;height:44px}.wpq-langs button{min-height:40px}}'
    + '.wpq-tabs{display:flex;gap:8px;padding:12px 22px 0}'
    + '.wpq-tab{font:800 13px/1.2 inherit;font-family:inherit;flex:1;padding:10px 10px;border-radius:999px;border:1.5px solid var(--wpq-line);background:#fff;color:var(--wpq-muted);cursor:pointer;min-height:42px}'
    + '.wpq-tab[aria-selected="true"]{background:var(--wpq-ink);border-color:var(--wpq-ink);color:#fff}'
    + '.wpq-tabdot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#E5484D;margin-left:6px;vertical-align:middle}'
    + '.wpq-tabdot[hidden]{display:none}'
    + '.wpq-photos{border:1.5px dashed #CBD4D0;border-radius:14px;padding:12px;margin:0 0 12px;background:var(--wpq-cream2)}'
    + '.wpq-photo-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px}'
    + '.wpq-photo-add{font:800 14px/1.25 inherit;font-family:inherit;width:100%;padding:11px 8px;border-radius:12px;border:2px solid var(--wpq-coral);background:#fff;color:var(--wpq-ink);cursor:pointer;min-height:48px;word-break:keep-all}'
    + '.wpq-photo-add:hover{background:#F1F6EA}'
    + '.wpq-photo-cam{background:var(--wpq-coral);color:#C9F24D}'
    + '.wpq-photo-cam:hover{background:var(--wpq-coral-d)}'
    + '.wpq-voice{grid-column:1/-1;display:flex;flex-direction:column;gap:8px}'
    + '.wpq-voice-go{display:block;background:#C9F24D;color:#121615;border-color:var(--wpq-coral)}'
    + '.wpq-voice-go:hover{background:#BCE83C}'
    + '.wpq-rec,.wpq-vplay,.wpq-vmsg,.wpq-voice-pick{display:none}'
    + '.wpq-voice[data-v="starting"] .wpq-rec{display:flex;opacity:.78}'
    + '.wpq-voice[data-v="recording"] .wpq-rec{display:flex}'
    + '.wpq-voice[data-v="starting"] .wpq-voice-go,.wpq-voice[data-v="recording"] .wpq-voice-go,.wpq-voice[data-v="preview"] .wpq-voice-go{display:none}'
    + '.wpq-voice[data-v="preview"] .wpq-vplay{display:block}'
    + '.wpq-voice[data-v="error"] .wpq-vmsg{display:block}'
    + '.wpq-voice[data-v="preview"] .wpq-vmsg:not(:empty){display:block;margin-top:6px}'
    + '.wpq-voice[data-v="error"] .wpq-voice-pick{display:inline-flex}'
    + '.wpq-rec{align-items:center;gap:8px;flex-wrap:wrap;background:#FFF4F3;border:2px solid #E5484D;border-radius:12px;padding:10px 12px}'
    + '.wpq-rec-dot{width:14px;height:14px;border-radius:50%;background:#E5484D;flex:none;animation:wpq-rec-pulse 1.1s ease-out infinite}'
    + '@keyframes wpq-rec-pulse{0%{box-shadow:0 0 0 0 rgba(229,72,77,.55)}70%{box-shadow:0 0 0 10px rgba(229,72,77,0)}100%{box-shadow:0 0 0 0 rgba(229,72,77,0)}}'
    + '.wpq-rec-time{font:800 20px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.03em;color:#B3261E;font-variant-numeric:tabular-nums}'
    + '.wpq-rec-note{flex:1 1 auto;font-size:12.5px;font-weight:700;color:#7A2E27;text-align:right}'
    + '.wpq-rec-stop{flex:1 1 100%;min-height:50px;padding:12px 16px;border:0;border-radius:12px;background:var(--wpq-coral);color:#fff;font:800 16px/1.2 inherit;font-family:inherit;cursor:pointer}'
    + '.wpq-rec-stop:hover{background:var(--wpq-coral-d)}'
    + '.wpq-vplay{background:#F7FCE8;border:2px solid #C9F24D;border-radius:12px;padding:10px 12px}'
    + '.wpq-vmeta{font-size:13px;font-weight:800;color:var(--wpq-ink);margin:0 0 6px}'
    + '.wpq-vaudio{display:block;width:100%;height:44px;margin:0 0 8px}'
    + '.wpq-vacts{display:flex;gap:8px;flex-wrap:wrap}'
    + '.wpq-vact{flex:1 1 120px;min-height:48px;padding:10px 12px;border-radius:12px;border:2px solid var(--wpq-coral);background:#fff;color:var(--wpq-ink);font:800 14px/1.25 inherit;font-family:inherit;cursor:pointer;word-break:keep-all}'
    + '.wpq-vact:hover{background:#F1F6EA}'
    + '.wpq-vdel{border-color:#E5B4AE;color:#9A3427}'
    + '.wpq-vmsg{margin:0;font-size:13px;line-height:1.55;font-weight:700;color:#9A3427;word-break:keep-all}'
    + '.wpq-voice-pick{align-items:center;min-height:44px;padding:9px 14px;border-radius:999px;border:1.5px solid var(--wpq-line);background:#fff;color:var(--wpq-ink);font:700 13px/1.2 inherit;font-family:inherit;cursor:pointer}'
    + '.wpq-voice-pick:hover{background:var(--wpq-cream2)}'
    + '@media (prefers-reduced-motion:reduce){.wpq-rec-dot{animation:none}}'
    + '.wpq-photo-hint{margin:8px 2px 0;font-size:12px;line-height:1.5;color:var(--wpq-muted)}'
    + '.wpq-thumbs{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}'
    + '.wpq-thumb{position:relative;width:78px;height:78px;border-radius:12px;overflow:hidden;border:1px solid var(--wpq-line);background:#fff;flex:none}'
    + '.wpq-thumb img{width:100%;height:100%;object-fit:cover;display:block}'
    + '.wpq-thumb button{position:absolute;top:3px;right:3px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(18,22,21,.8);color:#fff;font-size:13px;line-height:1;cursor:pointer;padding:0}'
    + '.wpq-photo-count{margin-top:6px;font-size:12px;font-weight:700;color:var(--wpq-muted)}'
    + '.wpq-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}'
    + '.wpq-thread{border:1px solid var(--wpq-line);border-radius:14px;padding:12px 14px;margin:0 0 10px;background:#fff}'
    + '.wpq-thread h4{margin:0 0 3px;font-size:13px;font-weight:800;display:flex;gap:8px;align-items:center;flex-wrap:wrap}'
    + '.wpq-tid{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;letter-spacing:.02em}'
    + '.wpq-badge{font-size:11px;font-weight:800;border-radius:999px;padding:3px 9px;background:#EAEFE6;color:#333B39}'
    + '.wpq-badge.on{background:#C9F24D;color:#121615}'
    + '.wpq-meta{font-size:11.5px;color:var(--wpq-muted)}'
    + '.wpq-qtext{margin:6px 0 0;font-size:14px;line-height:1.6;white-space:pre-wrap;word-break:break-word}'
    + '.wpq-reply{margin-top:10px;border-radius:12px;background:#F1F6EA;border:1px solid #D5E1C6;padding:10px 12px}'
    + '.wpq-rlabel{margin:0 0 4px;font-size:12px;font-weight:800;color:#3F5600}'
    + '.wpq-rtext{font-size:14px;line-height:1.65;white-space:pre-wrap;word-break:break-word}'
    + '.wpq-rtext a{color:#1F4FD6;word-break:break-all}'
    + '.wpq-empty{font-size:13.5px;color:var(--wpq-muted);margin:6px 2px 10px}'
    + '.wpq-mine{padding:2px 0 0}'
    + '.wpq-mymsg{margin:8px 0 0;font-size:13px;color:var(--wpq-muted)}'
    + '@media (max-width:600px){.wpq-tabs{padding:12px 18px 0}.wpq-tab{min-height:46px;font-size:14.5px}.wpq-photo-add{font-size:15px;min-height:52px;padding:10px 6px}.wpq-photo-hint{font-size:13px}.wpq-thumb{width:84px;height:84px}.wpq-thumb button{width:30px;height:30px;font-size:15px}.wpq-thread .wpq-qtext,.wpq-reply .wpq-rtext{font-size:15px}}'
    + '@media (max-width:600px){.wpq-rec-time{font-size:22px}.wpq-rec-stop{min-height:54px;font-size:17px}.wpq-vact{font-size:15px;min-height:50px}.wpq-voice-pick{min-height:48px;font-size:15px}}'
    + '.wpq-wait{margin:12px 0 0;padding:13px 14px;border-radius:14px;background:#F7FCE8;border:2px solid #C9F24D;display:none}'
    + '.wpq-wait[data-on="1"]{display:block}'
    + '.wpq-wait-main{margin:0;font-size:16px;line-height:1.6;font-weight:800;color:var(--wpq-ink);word-break:keep-all}'
    + '.wpq-wait-sub{margin:8px 0 0;font-size:13px;line-height:1.55;font-weight:600;color:#4B5551}'
    + '@media (max-width:600px){.wpq-wait-main{font-size:17px}.wpq-wait-sub{font-size:14px}}'
    + '.wpq-order{margin-top:10px;background:#fff;border:2px solid #C9F24D;border-radius:16px;padding:12px 12px 10px;box-shadow:0 12px 26px -20px rgba(18,22,21,.5)}'
    + '.wpq-obtn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:56px;padding:14px 16px;border:0;border-radius:14px;background:#C9F24D;color:#121615;font:900 17px/1.3 inherit;font-family:inherit;text-decoration:none;cursor:pointer;text-align:center;box-sizing:border-box;-webkit-tap-highlight-color:transparent;box-shadow:0 10px 20px -12px rgba(120,160,0,.6)}'
    + '.wpq-obtn:hover{background:#BCE83C}'
    + '.wpq-obtn:active{transform:scale(.99)}'
    + '.wpq-obtn[disabled]{opacity:.72;cursor:default}'
    + '.wpq-obtn .wpq-oico{font-size:19px;line-height:1;flex:none}'
    + '.wpq-onote{margin:8px 2px 0;font-size:13px;line-height:1.5;font-weight:700;color:#3F5600;text-align:center;word-break:keep-all}'
    + '.wpq-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}'
    + '.wpq-chip{font:700 13px/1.25 inherit;font-family:inherit;padding:9px 12px;border-radius:999px;border:1.5px solid #CBD4D0;background:#F7F9F6;color:#121615;cursor:pointer;min-height:40px}'
    + '.wpq-chip:hover{background:#F1F6EA;border-color:#9BC22B}'
    + '.wpq-chip[disabled]{opacity:.55;cursor:progress}'
    + '.wpq-line{display:flex;gap:6px;margin-top:8px}'
    + '.wpq-line-in{flex:1;min-width:0;min-height:48px;padding:10px 12px;border:1.5px solid #CBD4D0;border-radius:12px;font:inherit;font-size:15px;color:#121615;background:#fff;box-sizing:border-box}'
    + '.wpq-line-in::placeholder{color:#7A8480}'
    + '.wpq-line-in:focus{outline:2px solid #9BC22B;outline-offset:1px;border-color:#9BC22B}'
    + '.wpq-line-send{flex:none;min-height:48px;padding:0 16px;border:0;border-radius:12px;background:#1C2321;color:#fff;font:800 15px/1 inherit;font-family:inherit;cursor:pointer}'
    + '.wpq-line-send:hover{background:#0E1211}'
    + '.wpq-line-send[disabled]{opacity:.6;cursor:progress}'
    + '.wpq-lmsg{margin:8px 2px 0;font-size:13px;line-height:1.5;font-weight:700;display:none;word-break:keep-all}'
    + '.wpq-lmsg[data-kind="ok"]{display:block;color:#3F5600}'
    + '.wpq-lmsg[data-kind="err"]{display:block;color:#9A3427}'
    + '.wpq-lmsg[data-kind="sending"]{display:block;color:#57605D}'
    + '@media (max-width:600px){.wpq-obtn{min-height:60px;font-size:18px}.wpq-onote{font-size:14px}.wpq-chip{min-height:44px;font-size:14px;padding:10px 13px}.wpq-line-in{font-size:16px}.wpq-line-send{min-height:50px;font-size:16px;padding:0 18px}.wpq-lmsg{font-size:14px}}'
    /* 🆕 2026-12-26: 답장 칸 🎤 말로 보내기 (입력칸 옆 마이크 · 녹음 줄 · 미리듣기 · 파일 고르기 폴백) */
    + '.wpq-line{display:block;margin-top:8px}'
    + '.wpq-line-row{display:flex;gap:6px;align-items:stretch}'
    + '.wpq-line-mic{flex:none;width:48px;min-height:48px;padding:0;border:1.5px solid #CBD4D0;border-radius:12px;background:#F7FCE8;font-size:20px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;-webkit-tap-highlight-color:transparent}'
    + '.wpq-line-mic:hover{background:#EDF8CF;border-color:#9BC22B}'
    + '.wpq-line-mic:active{transform:scale(.97)}'
    + '.wpq-line-mic[disabled]{opacity:.5;cursor:progress}'
    + '.wpq-lrec{display:none;align-items:center;gap:8px;flex-wrap:wrap;background:#FFF4F3;border:2px solid #E5484D;border-radius:12px;padding:9px 10px;margin-top:8px}'
    + '.wpq-line[data-v="starting"] .wpq-lrec,.wpq-line[data-v="recording"] .wpq-lrec{display:flex}'
    + '.wpq-lrec-time{font:800 20px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.03em;color:#B3261E;font-variant-numeric:tabular-nums}'
    + '.wpq-lrec-note{flex:1 1 auto;font-size:12px;font-weight:700;color:#7A2E27;text-align:right}'
    + '.wpq-lrec-stop{flex:1 1 100%;min-height:48px;padding:11px 14px;border:0;border-radius:12px;background:#1C2321;color:#fff;font:800 16px/1.2 inherit;font-family:inherit;cursor:pointer}'
    + '.wpq-lrec-stop:hover{background:#0E1211}'
    + '.wpq-lvoice{display:none;background:#F7FCE8;border:2px solid #C9F24D;border-radius:12px;padding:8px 10px;margin-top:8px}'
    + '.wpq-line[data-v="preview"] .wpq-lvoice{display:block}'
    + '.wpq-lvoice .wpq-vaudio{height:40px;margin:0 0 6px}'
    + '.wpq-lvoice .wpq-vact{flex:1 1 100px;min-height:44px;font-size:13.5px}'
    + '.wpq-lvmsg{display:none;margin:6px 2px 0;font-size:12.5px;line-height:1.5;font-weight:700;color:#9A3427;word-break:keep-all}'
    + '.wpq-line[data-v="error"] .wpq-lvmsg{display:block}'
    + '.wpq-line .wpq-voice-pick{display:none;margin-top:6px}'
    + '.wpq-line[data-v="error"] .wpq-voice-pick{display:inline-flex}'
    + '.wpq-line[data-v="starting"] .wpq-line-mic,.wpq-line[data-v="recording"] .wpq-line-mic,.wpq-line[data-v="preview"] .wpq-line-mic{display:none}'
    + '.wpq-line[data-v="preview"] .wpq-line-send{background:#3F5600}'
    + '@media (max-width:600px){.wpq-line-mic{width:50px;min-height:50px;font-size:22px}.wpq-lrec-time{font-size:22px}.wpq-lrec-stop{min-height:52px;font-size:17px}.wpq-lvmsg{font-size:13.5px}.wpq-lvoice .wpq-vact{min-height:48px;font-size:15px}}'
    /* 🆕 v31: 접수 완료 확인(문자 발송 줄·안내) · 중복 접수 · 접수번호 확인 카드 */
    + '.wpq-done-sms{margin:10px 0 0;padding:8px 10px;border-radius:12px;background:#fff;border:1.5px solid #B9DE9E;color:#145A1F;font-size:14.5px;font-weight:800;line-height:1.45;word-break:keep-all}'
    + '.wpq-done-where{margin:8px 0 0;font-size:13px;line-height:1.5;font-weight:700;color:#2E4A22;word-break:keep-all}'
    + '.wpq-done-checkhint{margin:6px 0 0;font-size:12px;line-height:1.5;font-weight:600;color:#57605D;word-break:keep-all}'
    + '.wpq-done-btn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;margin:12px 0 0;padding:10px 18px;border:0;border-radius:999px;background:#1C2321;color:#fff;font:800 14.5px/1.2 inherit;font-family:inherit;cursor:pointer}'
    + '.wpq-already{background:#FFF7E0;border-color:#E5A100;color:#3D2A00}'
    + '.wpq-already .wpq-done-title{color:#7A4E00}'
    + '.wpq-already .wpq-done-check{background:#E5A100;box-shadow:0 10px 20px -10px rgba(229,161,0,.7)}'
    + '.wpq-already .wpq-done-notify{color:#5B4300}'
    + '.wpq-dupask{background:#FFF7E0;border:2px solid #E5A100;border-radius:14px;padding:12px 13px;text-align:left;color:#3D2A00;white-space:normal;word-break:keep-all}'
    + '.wpq-dupask-title{margin:0;font-size:15.5px;font-weight:900;line-height:1.4}'
    + '.wpq-dupask-body{margin:6px 0 0;font-size:13.5px;line-height:1.55;font-weight:700;color:#5B4300}'
    + '.wpq-dupask-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}'
    + '.wpq-dupbtn{flex:1 1 auto;min-height:48px;padding:10px 14px;border:0;border-radius:12px;background:#E5A100;color:#231600;font:900 14.5px/1.25 inherit;font-family:inherit;cursor:pointer}'
    + '.wpq-dupbtn.alt{background:#fff;border:1.5px solid #C9B98A;color:#3D2A00}'
    + '.wpq-chk{margin:14px 0 0;padding:12px 13px;border:1.5px dashed #C3CEC9;border-radius:14px;background:#FAFBF9}'
    + '.wpq-chk-focus{margin:0 0 12px;border:2px solid #22A03C;background:#F7FCE8}'
    + '.wpq-chk-ttl{font-size:14.5px;font-weight:900;color:#121615;line-height:1.4;word-break:keep-all}'
    + '.wpq-chk-help{margin:4px 0 8px;font-size:12.5px;line-height:1.5;color:#57605D;font-weight:600;word-break:keep-all}'
    + '.wpq-chk-in{display:block;width:100%;min-height:46px;margin:0 0 7px;padding:10px 12px;border:1.5px solid #CBD4D0;border-radius:12px;font:700 15px/1.2 inherit;font-family:inherit;color:#121615;background:#fff;box-sizing:border-box}'
    + '.wpq-chk-in::placeholder{color:#7A8480;font-weight:600}'
    + '.wpq-chk-l4{letter-spacing:.18em}'
    + '.wpq-chk-btn{display:block;width:100%;min-height:48px;border:0;border-radius:12px;background:#1C2321;color:#fff;font:800 15px/1 inherit;font-family:inherit;cursor:pointer}'
    + '.wpq-chk-btn[disabled]{opacity:.6;cursor:progress}'
    + '.wpq-chk-msg{margin:8px 2px 0;font-size:13px;line-height:1.5;font-weight:700;font-family:inherit}'
    + '.wpq-chk-msg[data-kind="err"]{color:#9A3427}'
    + '.wpq-chk-msg[data-kind="ok"]{color:#145A1F}'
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
  var built = false, fab, veil, card, form, msgBox, sendBtn, typeSel, photoBox, waitBox, lastFocus;
  var submitLocked = false, lastDoneId = '';
  var photoInput = null, photoCamInput = null, photoAddBtn = null, photoCamBtn = null, myMsgBox = null;
  var photos = [];            /* 답장 Q&A 모달의 사진 dataURL (최대 3장) */
  var voice = null;           /* 🎤 말로 보내기 — 녹음 1개 { name, mimeType, dataBase64, dataUrl, durationSec, bytes } */
  var rec = null;             /* 녹음 중 상태 { live, cancelled, stream, mr, chunks, mime, t0, tick, durSec, done } */
  var voiceErrKey = '';       /* 오류 안내 키(언어 바꾸면 그 언어로 다시 표시) */
  var voiceBox = null, voiceGoBtn = null, voiceStopBtn = null, voiceAgainBtn = null, voiceDelBtn = null;
  var voicePickBtn = null, voiceFileInput = null, voiceAudio = null, voiceMetaEl = null, voiceMsgEl = null, voiceTimeEl = null;
  var currentTab = 'new';
  var refreshBusy = false;
  /* 2026-12-24 초안: 문의별 한 줄 답장 입력 중인 글(재렌더에도 유지) · 1탭 주문 상태 */
  var replyDrafts = {};
  var orderUi = {};
  /* 🆕 2026-12-26: 답장 카드 🎤 말로 보내기 — 대기 중인 음성 1개 · 녹음 중 상태 · 문의별 오류 키 */
  var replyVoice = null;      /* { thId, name, mimeType, dataBase64, dataUrl, durationSec, bytes } */
  var replyRec = null;        /* 녹음 중 { live, cancelled, thId, stream, mr, chunks, mime, t0, tick, durSec, done } */
  var replyVoiceErr = {};     /* thId -> T key (voiceDenied 등) */
  /* 🆕 v31 (2026-12-25): 접수 확인 문자(ack_sms)·중복 접수 확인·접수번호 확인 상태 */
  var lastDoneSms = 0, lastDoneAdded = false, dupAck = false, focusInq = '';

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
      + '  <div class="wpq-tabs" role="tablist">'
      + '    <button type="button" class="wpq-tab" role="tab" data-wpq-tab="new" aria-selected="true" data-wpq-t="tabNew"></button>'
      + '    <button type="button" class="wpq-tab" role="tab" data-wpq-tab="my" aria-selected="false"><span data-wpq-t="tabMy"></span><span class="wpq-tabdot" data-wpq-dot hidden></span></button>'
      + '  </div>'
      + '  <div class="wpq-body">'
      + '    <form novalidate data-wpq-pane="new">'
      + '      <div class="wpq-photos" data-wpq-photos>'
      + '        <div class="wpq-photo-btns">'
      + '          <button type="button" class="wpq-photo-add wpq-photo-cam" data-wpq-photo-add="cam"><span data-wpq-t="photoCam"></span></button>'
      + '          <button type="button" class="wpq-photo-add wpq-photo-gal" data-wpq-photo-add="gal"><span data-wpq-t="photoGal"></span></button>'
      + '          <div class="wpq-voice" data-wpq-voice data-v="idle">'
      + '            <button type="button" class="wpq-photo-add wpq-voice-go" data-wpq-voice-go><span data-wpq-t="voiceBtn"></span></button>'
      + '            <div class="wpq-rec" role="status" aria-live="polite">'
      + '              <span class="wpq-rec-dot" aria-hidden="true"></span>'
      + '              <span class="wpq-rec-time" data-wpq-voice-time>00:00</span>'
      + '              <span class="wpq-rec-note" data-wpq-t="voiceMax"></span>'
      + '              <button type="button" class="wpq-rec-stop" data-wpq-voice-stop><span data-wpq-t="voiceStop"></span></button>'
      + '            </div>'
      + '            <div class="wpq-vplay">'
      + '              <div class="wpq-vmeta" data-wpq-voice-meta></div>'
      + '              <audio class="wpq-vaudio" data-wpq-voice-audio controls preload="metadata"></audio>'
      + '              <div class="wpq-vacts">'
      + '                <button type="button" class="wpq-vact" data-wpq-voice-again><span data-wpq-t="voiceAgain"></span></button>'
      + '                <button type="button" class="wpq-vact wpq-vdel" data-wpq-voice-del><span data-wpq-t="voiceDelete"></span></button>'
      + '              </div>'
      + '            </div>'
      + '            <p class="wpq-vmsg" data-wpq-voice-msg role="status" aria-live="polite"></p>'
      + '            <button type="button" class="wpq-voice-pick" data-wpq-voice-pick><span data-wpq-t="voicePick"></span></button>'
      + '            <input class="wpq-voice-input" id="wpq-voice-input" type="file" accept="audio/*" hidden>'
      + '          </div>'
      + '        </div>'
      + '        <input class="wpq-photo-input" id="wpq-photo-input" type="file" accept="image/*" multiple hidden>'
      + '        <input class="wpq-photo-input" id="wpq-photo-cam-input" type="file" accept="image/*" capture="environment" hidden>'
      + '        <p class="wpq-photo-hint" data-wpq-t="photoHint"></p>'
      + '        <div class="wpq-thumbs" data-wpq-thumbs></div>'
      + '        <div class="wpq-photo-count" data-wpq-photo-count></div>'
      + '      </div>'
      + '      <div class="wpq-row">'
      + '        <div class="wpq-f"><label for="wpq-name" data-wpq-t="name"></label>'
      + '          <input id="wpq-name" name="name" type="text" autocomplete="name" data-wpq-ph="namePh"></div>'
      + '        <div class="wpq-f"><label for="wpq-email" data-wpq-t="emailOpt"></label>'
      + '          <input id="wpq-email" name="email" type="email" inputmode="email" autocomplete="email" data-wpq-ph="emailPh"></div>'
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
      + '      <div class="wpq-f"><label for="wpq-message" data-wpq-t="message"></label>'
      + '        <textarea id="wpq-message" name="message" data-wpq-ph="messagePh"></textarea></div>'
      + '      <div class="wpq-hp" aria-hidden="true"><label>Website <input id="wpq-honey" name="_honey" type="text" tabindex="-1" autocomplete="off"></label></div>'
      + '      <label class="wpq-consent"><input id="wpq-consent" type="checkbox" name="consent" required>'
      + '        <span><span data-wpq-t="consent"></span> <a href="https://worldpeople365.com/privacy/" target="_blank" rel="noopener">Privacy</a></span></label>'
      + '      <div class="wpq-actions">'
      + '        <button type="submit" class="wpq-send" data-wpq-send data-wpq-t="submit"></button>'
      + '        <a class="wpq-alt" data-wpq-mailto href="#" data-wpq-t="mailto"></a>'
      + '      </div>'
      + '      <div class="wpq-msg" role="status" aria-live="polite"></div>'
      + '      <div class="wpq-wait" data-wpq-wait role="status" aria-live="polite">'
      + '        <p class="wpq-wait-main" data-wpq-t="waitMain"></p>'
      + '        <p class="wpq-wait-sub" data-wpq-t="waitSub"></p>'
      + '      </div>'
      + '    </form>'
      + '    <div class="wpq-mine" data-wpq-pane="my" hidden>'
      + '      <div class="wpq-threads" data-wpq-threads></div>'
      + '      <div class="wpq-actions">'
      + '        <button type="button" class="wpq-alt" data-wpq-refresh data-wpq-t="myRefresh"></button>'
      + '      </div>'
      + '      <div class="wpq-mymsg" role="status" aria-live="polite"></div>'
      + '    </div>'
      + '  </div>'
      + '</div>';
    document.body.appendChild(veil);

    card = veil.querySelector('.wpq-card');
    form = veil.querySelector('form');
    msgBox = veil.querySelector('.wpq-msg');
    sendBtn = veil.querySelector('[data-wpq-send]');
    typeSel = veil.querySelector('#wpq-type');
    photoBox = veil.querySelector('[data-wpq-photo]');
    photoInput = veil.querySelector('#wpq-photo-input');
    photoCamInput = veil.querySelector('#wpq-photo-cam-input');
    photoAddBtn = veil.querySelector('[data-wpq-photo-add="gal"]');
    photoCamBtn = veil.querySelector('[data-wpq-photo-add="cam"]');
    voiceBox = veil.querySelector('[data-wpq-voice]');
    voiceGoBtn = veil.querySelector('[data-wpq-voice-go]');
    voiceStopBtn = veil.querySelector('[data-wpq-voice-stop]');
    voiceAgainBtn = veil.querySelector('[data-wpq-voice-again]');
    voiceDelBtn = veil.querySelector('[data-wpq-voice-del]');
    voicePickBtn = veil.querySelector('[data-wpq-voice-pick]');
    voiceFileInput = veil.querySelector('#wpq-voice-input');
    voiceAudio = veil.querySelector('[data-wpq-voice-audio]');
    voiceMetaEl = veil.querySelector('[data-wpq-voice-meta]');
    voiceMsgEl = veil.querySelector('[data-wpq-voice-msg]');
    voiceTimeEl = veil.querySelector('[data-wpq-voice-time]');
    myMsgBox = veil.querySelector('.wpq-mymsg');
    waitBox = veil.querySelector('[data-wpq-wait]');

    photoAddBtn.addEventListener('click', function () { if (photoInput) photoInput.click(); });
    photoCamBtn.addEventListener('click', function () { if (photoCamInput) photoCamInput.click(); });
    photoInput.addEventListener('change', onPhotoPick);
    photoCamInput.addEventListener('change', onPhotoPick);
    voiceGoBtn.addEventListener('click', function () { startRec(); });
    voiceStopBtn.addEventListener('click', function () { stopRec(false); });
    voiceAgainBtn.addEventListener('click', function () { voice = null; renderVoice(); clearVoiceMsg(); startRec(); });
    voiceDelBtn.addEventListener('click', function () { deleteVoice(); });
    voicePickBtn.addEventListener('click', function () { if (voiceFileInput) voiceFileInput.click(); });
    voiceFileInput.addEventListener('change', onVoiceFilePick);
    veil.querySelector('[data-wpq-refresh]').addEventListener('click', function () {
      if (myMsgBox) myMsgBox.textContent = '';
      refreshThreads();
    });
    veil.querySelectorAll('[data-wpq-tab]').forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.getAttribute('data-wpq-tab')); });
    });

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
    renderThumbs();
    renderVoice();
    if (currentTab === 'my') renderMy();
    updateMailto();
    if (msgBox && msgBox.getAttribute('data-done') === '1' && lastDoneId) showDone(lastDoneId, lastDoneSms);
    if (msgBox && msgBox.getAttribute('data-done') === '2' && lastDoneId) showAlready(lastDoneId, lastDoneAdded);
    if (submitLocked && sendBtn) sendBtn.textContent = t().doneBtn;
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
    msgBox.removeAttribute('data-done');
    msgBox.setAttribute('data-kind', kind);
    msgBox.textContent = text;
  }

  /* 2026-12-24: ✅ 접수 완료 확인 박스 — 큰 초록 체크 · 접수번호 · 한 번만 접수 안내 · 답장 알림 안내
     🆕 v31 (2026-12-25): ackSms=1 이면 「📩 접수 확인 문자를 방금 보내 드렸어요!」 줄 · 답장은 5~15분 안에 문자·알림 ·
     {tab} 탭에서도 · 다른 기기에서는 접수번호+뒤 4자리 */
  function showDone(id, ackSms) {
    lastDoneId = String(id || '');
    lastDoneSms = ackSms ? 1 : 0;
    var x = t();
    msgBox.setAttribute('data-kind', 'ok');
    msgBox.setAttribute('data-done', '1');
    msgBox.innerHTML = '<div class="wpq-done">'
      + '<div class="wpq-done-check" aria-hidden="true">✓</div>'
      + '<div class="wpq-done-title">' + esc(x.doneTitle) + '</div>'
      + '<div class="wpq-done-id"><span class="wpq-done-idlbl">' + esc(x.doneNo) + '</span><b data-wpq-done-id>' + esc(lastDoneId) + '</b></div>'
      + '<div class="wpq-done-once">' + esc(x.doneOnce) + '</div>'
      + (lastDoneSms ? '<div class="wpq-done-sms" data-wpq-done-sms>' + esc(x.doneSms) + '</div>' : '')
      + '<div class="wpq-done-notify">' + esc(x.doneNotify) + '</div>'
      + '<div class="wpq-done-where">' + esc(String(x.doneWhere).replace('{tab}', x.tabMy)) + '</div>'
      + '<div class="wpq-done-checkhint">' + esc(x.doneCheck) + '</div>'
      + '</div>';
  }

  /* 🆕 v31: 같은 번호로 다시 접수 → GAS 가 duplicate:true 로 답하면 「이미 접수된 문의예요!」 박스 */
  function showAlready(id, added) {
    lastDoneId = String(id || '');
    lastDoneAdded = !!added;
    var x = t();
    msgBox.setAttribute('data-kind', 'ok');
    msgBox.setAttribute('data-done', '2');
    var hasThread = false;
    var list = loadThreads();
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === lastDoneId) { hasThread = true; break; }
    msgBox.innerHTML = '<div class="wpq-done wpq-already">'
      + '<div class="wpq-done-check" aria-hidden="true">✓</div>'
      + '<div class="wpq-done-title">' + esc(x.dupDoneTitle) + '</div>'
      + '<div class="wpq-done-id"><span class="wpq-done-idlbl">' + esc(x.doneNo) + '</span><b data-wpq-done-id>' + esc(lastDoneId) + '</b></div>'
      + '<div class="wpq-done-notify">' + esc(lastDoneAdded ? x.dupDoneBody : x.dupDoneRecent) + '</div>'
      + (hasThread ? '<button type="button" class="wpq-done-btn" data-wpq-view-my>' + esc(x.dupViewMy) + '</button>' : '')
      + '<div class="wpq-done-checkhint">' + esc(x.doneCheck) + '</div>'
      + '</div>';
    var vb = msgBox.querySelector('[data-wpq-view-my]');
    if (vb) vb.addEventListener('click', function () { setTab('my'); });
  }

  /* 🆕 v31: 10분 안에 이미 접수한 문의가 있으면 — 보내기 전에 같은 건인지 먼저 묻는다 */
  function showDupAsk(id) {
    var x = t();
    msgBox.setAttribute('data-kind', 'info');
    msgBox.removeAttribute('data-done');
    msgBox.innerHTML = '<div class="wpq-dupask" data-wpq-dupask>'
      + '<p class="wpq-dupask-title">' + esc(String(x.dupAskTitle).replace('{id}', id)) + '</p>'
      + '<p class="wpq-dupask-body">' + esc(x.dupAskBody) + '</p>'
      + '<div class="wpq-dupask-btns">'
      + '<button type="button" class="wpq-dupbtn" data-wpq-dup-yes>' + esc(x.dupAskYes) + '</button>'
      + '<button type="button" class="wpq-dupbtn alt" data-wpq-dup-no>' + esc(x.dupAskNo) + '</button>'
      + '</div></div>';
    msgBox.querySelector('[data-wpq-dup-yes]').addEventListener('click', function () { dupAck = true; doSubmit(); });
    msgBox.querySelector('[data-wpq-dup-no]').addEventListener('click', function () { clearMsg(); });
  }

  /* 🆕 v31: 이 브라우저에서 10분 안에 접수한 문의가 있는지 */
  function recentThread(ms) {
    var list = loadThreads();
    var now = Date.now();
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].at && (now - Number(list[i].at)) <= ms && (now - Number(list[i].at)) >= 0) return list[i];
    }
    return null;
  }

  /* 접수 성공 뒤 문의 보내기 버튼 잠금 — 실수로 두 번 접수되지 않게 */
  function lockSubmit() {
    submitLocked = true;
    if (!sendBtn) return;
    sendBtn.disabled = true;
    sendBtn.setAttribute('data-locked', '1');
    sendBtn.textContent = t().doneBtn;
  }
  function unlockSubmit() {
    submitLocked = false;
    if (!sendBtn) return;
    sendBtn.disabled = false;
    sendBtn.removeAttribute('data-locked');
    sendBtn.textContent = t().submit;
  }

  function clearMsg() {
    msgBox.removeAttribute('data-kind');
    msgBox.removeAttribute('data-done');
    msgBox.textContent = '';
    lastDoneId = '';
    lastDoneSms = 0;
    lastDoneAdded = false;
    dupAck = false;
    if (waitBox) waitBox.removeAttribute('data-on');
  }

  /* ---------- open / close ---------- */
  function open(opts) {
    build();
    // follow the page's own language until someone chooses one explicitly
    if (!userPicked && !pageChosen && !langLock) {
      var auto = initialLang();
      if (auto !== lang) { lang = auto; applyLang(); }
    }
    opts = opts || {};
    clearMsg();
    unlockSubmit();
    lastFocus = document.activeElement;
    if (opts.type) typeSel.value = opts.type;
    syncPhotoBox();
    /* 🆕 v31: ?inq=INQ-… 로 열었을 때 — 이 브라우저에 없으면 접수번호 확인 카드를 먼저 보여 준다 */
    focusInq = (opts.tab === 'new') ? '' : String(opts.inq || '').trim().toUpperCase();
    /* 2026-12-24: 저장된 문의가 있으면 열자마자 [내 문의 · 답장] 탭 — [새 문의]는 위 탭 1번으로 */
    var wantTab = opts.tab === 'my' ? 'my' : (opts.tab === 'new' ? 'new' : ((!opts.type && loadThreads().length) ? 'my' : 'new'));
    setTab(wantTab);
    veil.setAttribute('data-open', '1');
    document.body.classList.add('wpq-lock');
    if (loadThreads().length) { updateDot(); refreshThreads(); }
    setTimeout(function () {
      var first = veil.querySelector('#wpq-name');
      if (first && currentTab === 'new') first.focus();
    }, 60);
  }

  function close() {
    if (!built) return;
    abortRec();
    abortLineRec();
    try { veil.querySelectorAll('.wpq-lvoice audio').forEach(function (a) { try { a.pause(); } catch (eP) {} }); } catch (eL) {}
    try { if (voiceAudio && !voiceAudio.paused) voiceAudio.pause(); } catch (eA) {}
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
    if (voice) lines.push('Voice message: recorded ' + (voice.durationSec || 0) + 's — please listen in the email attachment.');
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
    a.setAttribute('href', (f.name || f.message || photos.length || voice) ? mailtoHref(f) : '#');
  }

  /* ---------- sending ---------- */
  function refCode() {
    try {
      var j = JSON.parse(localStorage.getItem('wp-invite-ref') || 'null');
      return (j && j.code) ? String(j.code) : '';
    } catch (e) { return ''; }
  }

  function honeyValue() {
    var el = form && form.querySelector('#wpq-honey');
    return el ? String(el.value || '') : '';
  }

  /* GAS 웹훅은 Content-Type 헤더 없이 JSON 문자열(text/plain)로 보내 CORS 사전요청(OPTIONS)을 피한다.
     응답은 항상 HTTP 200 + JSON {ok, success, error, message, ...}. */
  function gasFetch(url, opts, timeoutMs) {
    opts = opts || {};
    var ctrl = null;
    try {
      if (typeof AbortController !== 'undefined') {
        ctrl = new AbortController();
        opts.signal = ctrl.signal;
      }
    } catch (e0) {}
    var tId = 0;
    if (ctrl) tId = setTimeout(function () { try { ctrl.abort(); } catch (e1) {} }, timeoutMs || REQ_TIMEOUT_MS);
    function done() { if (tId) { clearTimeout(tId); tId = 0; } }
    return fetch(url, opts).then(function (r) {
      return r.text().then(function (txt) { done(); return { status: r.status, text: txt }; },
        function (e2) { done(); throw e2; });
    }, function (err) { done(); throw err; });
  }

  function postGAS(payload) {
    return gasFetch(GAS_URL, { method: 'POST', body: JSON.stringify(payload) }).then(function (out) {
      var j = {};
      try { j = JSON.parse(out.text) || {}; } catch (e) {}
      return { status: out.status, raw: j };
    }).catch(function (err) {
      return { status: 0, raw: {}, error: String(err) };
    });
  }

  /* 다른 화면(store-cart · photo-id · study)이 쓰는 공용 API — 종전 그대로 "일반 메일 경로"(action 없음).
     이제 formsubmit.co 대신 GAS 웹훅으로 직접 보내고, 추천코드(localStorage['wp-invite-ref'])를 직접 붙인다. */
  function submitFields(fields) {
    var f = fields || {};
    var typeName = (TYPE_LABEL[lang] && TYPE_LABEL[lang][f.type]) || f.type || '';
    var payload = {
      token: GAS_TOKEN,
      name: f.name || '',
      email: f.email || '',
      phone: f.phone || '',
      inquiry_type: typeName,
      message: f.message || '',
      page: location.href,
      language: lang,
      _subject: '[WorldPeople] ' + (typeName || 'Inquiry') + ' — ' + (f.name || ''),
      _replyto: f.email || '',
      _honey: ''
    };
    if (f.photo_spec) payload.photo_size = f.photo_spec;
    if (f.backdrop) payload.backdrop = f.backdrop;
    if (f.delivery) payload.delivery = f.delivery;
    var ref = refCode();
    if (ref) {
      payload.referral_code = ref;
      if (String(payload.message).indexOf(ref) < 0) payload.message = payload.message + '\n\n■ 추천인(친구 초대 코드): ' + ref;
    }
    return postGAS(payload).then(function (out) {
      var j = out.raw || {};
      var ok = out.status >= 200 && out.status < 300 && j.ok === true && j.success !== false;
      return { ok: !!ok, status: out.status, raw: j };
    });
  }

  /* 모달 전용 — action:'inquiry_send' (사진 1~3장 + 팝업 답장 Q&A) */
  function submitQA(f) {
    var typeName = (TYPE_LABEL[lang] && TYPE_LABEL[lang][f.type]) || f.type || '';
    var msg = f.message || '';
    if (f.type === 'photo') {
      var extra = [];
      if (f.photo_spec) extra.push(f.photo_spec);
      if (f.backdrop) extra.push(f.backdrop);
      if (f.delivery) extra.push(f.delivery);
      if (extra.length) msg = (msg ? msg + '\n' : '') + '[' + extra.join(' · ') + ']';
    }
    var payload = {
      token: GAS_TOKEN,
      action: 'inquiry_send',
      name: f.name || '',
      email: f.email || '',
      contact: f.phone || '',
      inquiry_type: typeName,
      language: lang,
      message: msg,
      page: location.href,
      _honey: honeyValue()
    };
    for (var i = 0; i < photos.length && i < MAX_PHOTOS; i++) payload['photo' + (i + 1)] = photos[i];
    if (voice && voice.dataBase64) {
      payload.voice = { name: voice.name, mimeType: voice.mimeType, dataBase64: voice.dataBase64, durationSec: voice.durationSec };
    }
    var ref = refCode();
    if (ref) payload.referral_code = ref;
    return postGAS(payload).then(function (out) {
      var j = out.raw || {};
      if (out.status >= 200 && out.status < 300 && j.ok === true) {
        /* 🆕 v31: 같은 번호로 10분 안에 다시 접수 → 새 문의 대신 기존 문의 번호(duplicate) — key 는 오지 않는다 */
        if (j.duplicate === true && j.id) {
          return { ok: true, duplicate: true, added: j.added === true, id: String(j.id), at: j.at || '', raw: j };
        }
        if (j.id && j.key) {
          return { ok: true, id: j.id, key: j.key, at: j.at || '', photos: j.photos || 0,
            ack_sms: (j.ack_sms === 1 || j.ack_sms === true) ? 1 : 0, raw: j };
        }
      }
      return { ok: false, error: (j && j.error) || 'net', message: (j && j.message) || '', raw: j || {} };
    });
  }

  function qaErrorText(res) {
    var code = (res && res.error) || '';
    if (code === 'contact_required') return t().contactReq;
    if (code === 'message_required') return t().needOne;
    if (code === 'photo_too_large') return t().photoBig;
    if (code === 'voice_too_large') return t().voiceBig;
    if (code === 'email_invalid') return t().emailBad;
    return t().netFail;
  }

  /* ---------- photos (📷 사진 1~3장) ---------- */
  function dataUrlBytes(u) {
    var s = String(u || '');
    var i = s.indexOf(',');
    var n = i >= 0 ? s.length - i - 1 : s.length;
    var pad = 0;
    if (s.charAt(s.length - 1) === '=') pad++;
    if (s.length > 1 && s.charAt(s.length - 2) === '=') pad++;
    return Math.max(0, Math.floor(n * 3 / 4) - pad);
  }

  function photoBytes() {
    var tot = 0;
    for (var i = 0; i < photos.length; i++) tot += dataUrlBytes(photos[i]);
    return tot;
  }

  /* canvas 1280px JPEG q0.8 로 줄인다. 디코드 실패(데스크톱 Chrome 의 HEIC 등)면 원본이 2MB 이하일 때만 원본 그대로. */
  function compressPhoto(file, cb) {
    var MAXDIM = 1280;
    var finished = false;
    function fin(du) { if (finished) return; finished = true; cb(du || ''); }
    function rawFallback() {
      try {
        if (file && file.size && file.size <= MAX_PHOTO_BYTES) {
          var fr = new FileReader();
          fr.onload = function () {
            var du = String(fr.result || '');
            if (dataUrlBytes(du) > MAX_PHOTO_BYTES) fin(''); else fin(du);
          };
          fr.onerror = function () { fin(''); };
          fr.readAsDataURL(file);
        } else fin('');
      } catch (e0) { fin(''); }
    }
    var url = '';
    try { url = URL.createObjectURL(file); } catch (e1) { rawFallback(); return; }
    var im = new Image();
    im.onload = function () {
      var out = '';
      try {
        var w = im.naturalWidth || im.width || 0, h = im.naturalHeight || im.height || 0;
        if (w > 0 && h > 0) {
          var sc = Math.min(1, MAXDIM / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
          var cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          var cx = cv.getContext('2d');
          if (cx) { cx.drawImage(im, 0, 0, w, h, 0, 0, cw, ch); out = cv.toDataURL('image/jpeg', 0.8); }
          try { cv.width = 1; cv.height = 1; } catch (e2) {}
        }
      } catch (e3) { out = ''; }
      im.onload = im.onerror = null;
      if (url) { try { URL.revokeObjectURL(url); } catch (e4) {} }
      if (!out) { rawFallback(); return; }
      if (dataUrlBytes(out) > MAX_PHOTO_BYTES) { rawFallback(); return; }
      fin(out);
    };
    im.onerror = function () {
      im.onload = im.onerror = null;
      if (url) { try { URL.revokeObjectURL(url); } catch (e5) {} }
      rawFallback();
    };
    im.src = url;
  }

  function renderThumbs() {
    if (!built) return;
    var box = veil.querySelector('[data-wpq-thumbs]');
    if (!box) return;
    while (box.firstChild) box.removeChild(box.firstChild);
    for (var i = 0; i < photos.length; i++) {
      (function (idx) {
        var d = document.createElement('div');
        d.className = 'wpq-thumb';
        var img = document.createElement('img');
        img.alt = 'photo ' + (idx + 1);
        img.src = photos[idx];
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = '✕';
        b.setAttribute('aria-label', t().photoRemove);
        b.addEventListener('click', function () { photos.splice(idx, 1); renderThumbs(); updateMailto(); });
        d.appendChild(img);
        d.appendChild(b);
        box.appendChild(d);
      })(i);
    }
    var cnt = veil.querySelector('[data-wpq-photo-count]');
    if (cnt) cnt.textContent = photos.length ? t().photoCount.replace('{n}', String(photos.length)) : '';
  }

  function onPhotoPick(e) {
    var src = (e && e.target) || photoInput;
    if (!src) return;
    var files = Array.prototype.slice.call(src.files || []);
    try { src.value = ''; } catch (e0) {}
    if (!files.length) return;
    if (photos.length >= MAX_PHOTOS) { setMsg('err', t().photoMax); return; }
    var room = MAX_PHOTOS - photos.length;
    if (files.length > room) { setMsg('info', t().photoMax); files = files.slice(0, room); }
    var i = 0;
    function next() {
      if (i >= files.length) { renderThumbs(); updateMailto(); return; }
      var file = files[i++];
      compressPhoto(file, function (du) {
        if (!du) { setMsg('err', t().photoBig); next(); return; }
        if (photoBytes() + dataUrlBytes(du) > MAX_TOTAL_BYTES) { setMsg('err', t().photoBig); next(); return; }
        if (photos.length < MAX_PHOTOS) photos.push(du);
        renderThumbs();
        next();
      });
    }
    next();
  }


  /* ---------- voice (🎤 말로 보내기 · 최대 60초 · MediaRecorder) ---------- */
  function fmtRecTime(sec) {
    sec = Math.max(0, Math.min(MAX_VOICE_SEC, Math.floor(sec || 0)));
    var m = Math.floor(sec / 60), q = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (q < 10 ? '0' : '') + q;
  }

  function voiceView(v) {
    if (!built || !voiceBox) return;
    voiceBox.setAttribute('data-v', v);
  }

  function clearVoiceMsg() {
    voiceErrKey = '';
    if (voiceMsgEl) voiceMsgEl.textContent = '';
  }

  function voiceError(key) {
    if (!built) return;
    voiceErrKey = String(key || '');
    if (voiceMsgEl) voiceMsgEl.textContent = t()[voiceErrKey] || '';
    voiceView(voice ? 'preview' : 'error');
  }

  function setRecTimer(sec) {
    if (voiceTimeEl) voiceTimeEl.textContent = fmtRecTime(sec);
  }

  function recMime() {
    if (typeof MediaRecorder === 'undefined') return '';
    var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];
    for (var i = 0; i < list.length; i++) {
      try { if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
    }
    return '';
  }

  function shortMime(mt) {
    var m = String(mt || 'audio/webm').split(';')[0].toLowerCase() || 'audio/webm';
    if (m.indexOf('video/') === 0) m = 'audio/' + m.slice(6);   /* .webm·.mp4 는 파일 고르기에서 video/* 로 올 수 있다 */
    return m;
  }

  function voiceExt(mt) {
    var m = shortMime(mt);
    if (m.indexOf('webm') >= 0) return 'webm';
    if (m.indexOf('mp4') >= 0 || m.indexOf('m4a') >= 0 || m.indexOf('aac') >= 0) return 'm4a';
    if (m.indexOf('ogg') >= 0 || m.indexOf('opus') >= 0) return 'ogg';
    if (m.indexOf('mpeg') >= 0 || m.indexOf('mp3') >= 0) return 'mp3';
    if (m.indexOf('wav') >= 0) return 'wav';
    if (m.indexOf('amr') >= 0) return 'amr';
    return 'webm';
  }

  function voiceStampName(mt) {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return 'voice_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '.' + voiceExt(mt);
  }

  function stopTracks(stream) {
    try {
      if (stream && stream.getTracks) stream.getTracks().forEach(function (tk) { try { tk.stop(); } catch (e) {} });
    } catch (e0) {}
  }

  function startRec() {
    if (rec && rec.live) return;
    if (!built) return;
    clearVoiceMsg();
    var md = navigator.mediaDevices;
    if (!md || !md.getUserMedia || typeof MediaRecorder === 'undefined') {
      voiceError('voiceUnsupported');
      return;
    }
    var st = { live: true, cancelled: false, stream: null, mr: null, chunks: [], mime: '', t0: 0, tick: 0, durSec: 0, done: false };
    rec = st;
    setRecTimer(0);
    voiceView('starting');

    function failed(err) {
      if (!st.live && st.cancelled) return;
      st.live = false;
      st.done = true;
      if (st.tick) { clearInterval(st.tick); st.tick = 0; }
      stopTracks(st.stream);
      if (rec === st) rec = null;
      var nm = (err && err.name) || '';
      if (nm === 'NotAllowedError' || nm === 'PermissionDeniedError' || nm === 'SecurityError') voiceError('voiceDenied');
      else if (nm === 'NotFoundError' || nm === 'DevicesNotFoundError' || nm === 'OverconstrainedError') voiceError('voiceNoMic');
      else voiceError('voiceUnsupported');
    }

    function got(stream) {
      st.stream = stream;
      if (!st.live || st.cancelled) { stopTracks(stream); return; }
      var mt = recMime();
      var mr;
      try {
        var opts = {};
        if (mt) {
          opts.mimeType = mt;
          try { opts.audioBitsPerSecond = 32000; } catch (e1) {}   /* 32kbps — 60초 ≈ 240KB */
        }
        mr = new MediaRecorder(stream, opts);
      } catch (e2) {
        try { mr = new MediaRecorder(stream); } catch (e3) { failed(e3); return; }
      }
      st.mr = mr;
      st.mime = mt || (mr.mimeType || '');
      mr.ondataavailable = function (ev) { if (ev && ev.data && ev.data.size) st.chunks.push(ev.data); };
      mr.onerror = function () { if (st.live) finishRec(st); };
      mr.onstop = function () { finishRec(st); };
      try { mr.start(250); } catch (e4) { failed(e4); return; }
      st.t0 = Date.now();
      voiceView('recording');
      setRecTimer(0);
      st.tick = setInterval(function () {
        if (!st.live) return;
        var s = Math.floor((Date.now() - st.t0) / 1000);
        if (s >= MAX_VOICE_SEC) { st.durSec = MAX_VOICE_SEC; setRecTimer(MAX_VOICE_SEC); stopRec(true); return; }
        setRecTimer(s);
      }, 200);
    }

    var constraints = { audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } };
    try {
      var pr = md.getUserMedia(constraints);
      if (pr && pr.then) pr.then(got, failed); else failed(new Error('no getUserMedia promise'));
    } catch (e0) { failed(e0); }
  }

  function stopRec(auto) {
    var st = rec;
    if (!st || !st.live) return;
    if (!st.mr || st.mr.state === 'inactive') {
      /* 마이크 여는 중(권한 창 대기) — 취소 */
      st.cancelled = true;
      st.live = false;
      st.done = true;
      if (st.tick) { clearInterval(st.tick); st.tick = 0; }
      stopTracks(st.stream);
      if (rec === st) rec = null;
      setRecTimer(0);
      voiceView(voice ? 'preview' : 'idle');
      return;
    }
    if (!st.durSec) st.durSec = Math.max(1, Math.min(MAX_VOICE_SEC, Math.round((Date.now() - st.t0) / 1000)));
    if (st.tick) { clearInterval(st.tick); st.tick = 0; }
    st.live = false;   /* 두 번 눌러도 1회만 */
    try { st.mr.stop(); } catch (e) { finishRec(st); }
  }

  function finishRec(st) {
    if (!st || st.done) return;
    st.done = true;
    if (st.tick) { clearInterval(st.tick); st.tick = 0; }
    stopTracks(st.stream);
    if (rec === st) rec = null;
    if (st.cancelled) { setRecTimer(0); voiceView(voice ? 'preview' : 'idle'); return; }
    var mt = shortMime(st.mime || (st.mr && st.mr.mimeType) || 'audio/webm');
    var blob = null;
    try { blob = new Blob(st.chunks, { type: mt }); } catch (e) {}
    if (!blob || !blob.size) { voiceError('voiceFail'); return; }
    if (blob.size > MAX_VOICE_BYTES) { voiceError('voiceBig'); return; }
    var dur = st.durSec || Math.max(1, Math.min(MAX_VOICE_SEC, Math.round((Date.now() - (st.t0 || Date.now())) / 1000)));
    if (dur > MAX_VOICE_SEC) dur = MAX_VOICE_SEC;
    var fr = new FileReader();
    fr.onload = function () {
      var du = String(fr.result || '');
      var i = du.indexOf(',');
      if (i < 0) { voiceError('voiceFail'); return; }
      setVoice({ name: voiceStampName(mt), mimeType: mt, dataBase64: du.slice(i + 1), dataUrl: du, durationSec: dur, bytes: blob.size });
    };
    fr.onerror = function () { voiceError('voiceFail'); };
    try { fr.readAsDataURL(blob); } catch (e2) { voiceError('voiceFail'); }
  }

  function setVoice(v) {
    voice = v;
    clearVoiceMsg();
    renderVoice();
    voiceView('preview');
  }

  function renderVoice() {
    if (!built) return;
    if (voiceErrKey && voiceMsgEl) voiceMsgEl.textContent = t()[voiceErrKey] || '';
    if (voiceMetaEl) {
      if (voice) {
        var bits = [t().voiceReady];
        if (voice.durationSec > 0) bits.push(t().voiceSec.replace('{s}', String(voice.durationSec)));
        bits.push(Math.max(1, Math.round(voice.bytes / 1024)) + 'KB');
        voiceMetaEl.textContent = bits.join(' · ');
      } else {
        voiceMetaEl.textContent = '';
      }
    }
    if (voiceAudio) {
      if (voice && voice.dataUrl) {
        if (voiceAudio.getAttribute('src') !== voice.dataUrl) voiceAudio.src = voice.dataUrl;
      } else if (voiceAudio.hasAttribute('src')) {
        try { voiceAudio.pause(); } catch (e) {}
        voiceAudio.removeAttribute('src');
        try { voiceAudio.load(); } catch (e2) {}
      }
    }
  }

  function deleteVoice() {
    voice = null;
    renderVoice();
    clearVoiceMsg();
    if (!rec || !rec.live) voiceView('idle');
  }

  function resetVoiceAfterSend() {
    abortRec();
    voice = null;
    renderVoice();
    clearVoiceMsg();
    setRecTimer(0);
    voiceView('idle');
  }

  function abortRec() {
    var st = rec;
    if (!st) return;
    st.cancelled = true;
    if (st.mr && st.mr.state !== 'inactive') {
      st.live = false;
      if (st.tick) { clearInterval(st.tick); st.tick = 0; }
      try { st.mr.stop(); } catch (e) {}
    } else {
      st.live = false;
      st.done = true;
      if (st.tick) { clearInterval(st.tick); st.tick = 0; }
      stopTracks(st.stream);
      if (rec === st) rec = null;
      setRecTimer(0);
      voiceView(voice ? 'preview' : 'idle');
    }
  }

  /* 브라우저가 녹음을 못 하거나 권한이 없을 때 — 녹음 파일 고르기(<input type=file accept=audio/*>) */
  function onVoiceFilePick(e) {
    var src = (e && e.target) || voiceFileInput;
    if (!src) return;
    var files = Array.prototype.slice.call(src.files || []);
    try { src.value = ''; } catch (e0) {}
    if (!files.length) return;
    var file = files[0];
    if (file.size > MAX_VOICE_BYTES) { voiceError('voiceBig'); return; }
    var mt = shortMime(file.type || 'audio/webm');
    var fr = new FileReader();
    fr.onload = function () {
      var du = String(fr.result || '');
      var i = du.indexOf(',');
      if (i < 0) { voiceError('voiceFail'); return; }
      var name = String(file.name || '').replace(/[\\/:*?"<>|\r\n\t]+/g, '_').slice(-80);
      if (!name) name = voiceStampName(mt);
      if (name.indexOf('.') < 0) name += '.' + voiceExt(mt);
      var b64 = du.slice(i + 1);
      var du2 = 'data:' + mt + ';base64,' + b64;   /* .webm/.mp4 는 video/* 로 올 수 있어 audio/* 로 맞춘다 */
      var vv = { name: name, mimeType: mt, dataBase64: b64, dataUrl: du2, durationSec: 0, bytes: file.size };
      try {
        var probe = new Audio();
        var done = false;
        var fin = function (d) {
          if (done) return;
          done = true;
          vv.durationSec = Math.max(0, Math.min(600, Math.round(d || 0)));
          if (voice === vv) renderVoice();
        };
        probe.preload = 'metadata';
        probe.onloadedmetadata = function () { fin(isFinite(probe.duration) ? probe.duration : 0); };
        probe.onerror = function () { fin(0); };
        probe.src = du2;
        setTimeout(function () { fin(0); }, 1500);
      } catch (e1) {}
      setVoice(vv);
    };
    fr.onerror = function () { voiceError('voiceFail'); };
    fr.readAsDataURL(file);
  }

  /* ---------- my inquiries · replies (localStorage + GET inquiry_list) ---------- */
  function loadThreads() {
    try {
      var arr = JSON.parse(localStorage.getItem(THREADS_KEY) || '[]');
      if (!Array.isArray(arr)) arr = [];
      var now = Date.now();
      var out = [];
      for (var i = 0; i < arr.length; i++) {
        var x = arr[i];
        if (!x || !x.id || !x.key) continue;
        if (now - Number(x.at || 0) > THREAD_TTL_MS) continue;
        out.push(x);
      }
      return out.slice(0, MAX_THREADS);
    } catch (e) { return []; }
  }
  function saveThreads(arr) {
    try { localStorage.setItem(THREADS_KEY, JSON.stringify((arr || []).slice(0, MAX_THREADS))); } catch (e) {}
  }
  function addThread(id, key) {
    if (!id || !key) return;
    var arr = loadThreads();
    var out = [{ id: String(id), key: String(key), at: Date.now() }];
    for (var i = 0; i < arr.length; i++) if (arr[i].id !== id) out.push(arr[i]);
    saveThreads(out);
  }

  function fetchThread(th) {
    var url = GAS_URL + '?action=inquiry_list&id=' + encodeURIComponent(th.id) + '&key=' + encodeURIComponent(th.key) + '&_=' + Date.now();
    return gasFetch(url, { method: 'GET', redirect: 'follow', credentials: 'omit', cache: 'no-store' }).then(function (out) {
      var j = null;
      try { j = JSON.parse(out.text); } catch (e) { j = null; }
      if (!j || j.ok !== true || j.found !== true || !j.inquiry) return null;
      return j.inquiry;
    }).catch(function () { return null; });
  }

  function refreshThreads() {
    if (refreshBusy) return Promise.resolve();
    var list = loadThreads();
    if (!list.length) { updateDot(); renderMy(); return Promise.resolve(); }
    refreshBusy = true;
    var jobs = list.map(function (th) {
      return fetchThread(th).then(function (inq) {
        if (!inq) return;
        var prev = th.info || {};
        if (inq.status === 'replied' && inq.reply && String(inq.reply_at || '') !== String(prev.reply_at || '')) th.unseen = true;
        th.info = inq;
      });
    });
    return Promise.all(jobs).then(function () {
      refreshBusy = false;
      if (currentTab === 'my') { for (var i = 0; i < list.length; i++) list[i].unseen = false; }
      saveThreads(list);
      /* 🛠️ 2026-12-26: ?inq= 답장 링크 고객 — 불러온 문의의 언어로 전환 */
      var switched = false;
      if (focusInq) {
        for (var fi2 = 0; fi2 < list.length; fi2++) {
          if (String(list[fi2].id) === focusInq && list[fi2].info) { switched = applyInquiryLang(list[fi2].info); break; }
        }
      }
      var typing = false;
      try {
        var aeT = document.activeElement;
        typing = !!(aeT && aeT.closest && (aeT.closest('.wpq-line') || aeT.closest('.wpq-chk')));
        if (replyRec && replyRec.live) typing = true;
        var auT = veil.querySelector('.wpq-lvoice audio');
        if (auT && !auT.paused) typing = true;
      } catch (eT) {}
      if (!typing && !switched) renderMy();
      updateDot();
    }, function () { refreshBusy = false; });
  }

  function fmtStamp(s) {
    s = String(s || '');
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (m) return m[2] + '-' + m[3] + ' ' + m[4] + ':' + m[5];
    return s;
  }
  function fmtLocal(ms) {
    try {
      var d = new Date(Number(ms) || Date.now());
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return ''; }
  }

  /* 답장 글은 textContent 로만 그린다(XSS 방지). https:// 링크만 새 창 링크로.
     🛠️ 2026-12-26: life/address.html(배송지 입력) 링크에 &lang=<답장 언어> 를 붙여 베트남 고객이 누르면 바로 베트남어로 열리게. */
  function appendLinkified(container, text, langHint) {
    var re = /(https:\/\/[^\s<>"']+)/g;
    var last = 0, m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) container.appendChild(document.createTextNode(text.slice(last, m.index)));
      var raw = m[1], trail = '';
      var tp = raw.match(/[.,;:!?)\]]+$/);
      if (tp) { trail = tp[0]; raw = raw.slice(0, -trail.length); }
      var href = raw;
      if (langHint && /^https:\/\/(www\.)?worldpeople365\.com\/life\/address\.html\?/i.test(raw) && !/[?&]lang=/i.test(raw)) {
        href = raw.replace(/#.*$/, '') + '&lang=' + encodeURIComponent(langHint);
      }
      var a = document.createElement('a');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = raw;
      container.appendChild(a);
      if (trail) container.appendChild(document.createTextNode(trail));
      last = m.index + m[1].length;
    }
    if (last < text.length) container.appendChild(document.createTextNode(text.slice(last)));
  }

  /* ---------- 🎤 답장 카드 「말로 보내기」(2026-12-26) ----------
     메인 1초 문의의 녹음 엔진(MediaRecorder · 최대 60초 · 32kbps · mp4/webm)을 그대로 재사용한다.
     녹음 1개는 전역 replyVoice 하나 — 누르면 녹음 → ⏹ 멈추기 → 미리듣기(다시 녹음·삭제) → [보내기]로 전송.
     브라우저가 녹음을 못 하면 메인과 같은 [📁 녹음 파일 고르기] 폴백. */
  var lineUiByTh = {};   /* th.id -> { wrap, line, inp, mic, send, recTime, recNote, recStop, audio, meta, vmsg } */

  function lineStateOf(thId) {
    if (replyRec && replyRec.live && replyRec.thId === thId) return (replyRec.mr ? 'recording' : 'starting');
    if (replyVoice && replyVoice.thId === thId) return 'preview';
    if (replyVoiceErr[thId]) return 'error';
    return 'idle';
  }

  function syncLineVoice(thId) {
    var ui = lineUiByTh[thId];
    if (!ui || !ui.line) return;
    var st = lineStateOf(thId);
    ui.line.setAttribute('data-v', st);
    var live = (st === 'recording' || st === 'starting');
    ui.inp.disabled = live;
    ui.mic.disabled = live;
    ui.send.disabled = live || (ui.wrap.getAttribute('data-busy') === '1');
    ui.mic.setAttribute('aria-label', t().voiceBtn);
    ui.mic.title = t().voiceBtn;
    ui.recNote.textContent = t().voiceMax;
    ui.recStop.textContent = t().voiceStop;
    ui.again.textContent = t().voiceAgain;
    ui.del.textContent = t().voiceDelete;
    ui.pick.textContent = t().voicePick;
    if (st === 'preview' && replyVoice) {
      var v = replyVoice;
      if (ui.audio.getAttribute('src') !== v.dataUrl) ui.audio.src = v.dataUrl;
      var bits = [t().voiceReady];
      if (v.durationSec > 0) bits.push(t().voiceSec.replace('{s}', String(v.durationSec)));
      bits.push(Math.max(1, Math.round(v.bytes / 1024)) + 'KB');
      ui.meta.textContent = bits.join(' · ');
    } else if (ui.audio.hasAttribute('src')) {
      try { ui.audio.pause(); } catch (eP) {}
      ui.audio.removeAttribute('src');
      try { ui.audio.load(); } catch (eL) {}
      ui.meta.textContent = '';
    }
    ui.vmsg.textContent = (st === 'error') ? (t()[replyVoiceErr[thId]] || '') : '';
  }

  function lineVoiceFail(thId, key) {
    replyVoiceErr[thId] = String(key || 'voiceFail');
    syncLineVoice(thId);
  }

  function startLineRec(thId) {
    if (replyRec && replyRec.live) return;
    if (!lineUiByTh[thId]) return;
    if (replyVoice && replyVoice.thId === thId) replyVoice = null;
    delete replyVoiceErr[thId];
    var md = navigator.mediaDevices;
    if (!md || !md.getUserMedia || typeof MediaRecorder === 'undefined') { lineVoiceFail(thId, 'voiceUnsupported'); return; }
    var st = { live: true, cancelled: false, thId: thId, stream: null, mr: null, chunks: [], mime: '', t0: 0, tick: 0, durSec: 0, done: false };
    replyRec = st;
    syncLineVoice(thId);

    function failed(err) {
      if (st.cancelled) return;
      st.live = false; st.done = true;
      if (st.tick) { clearInterval(st.tick); st.tick = 0; }
      stopTracks(st.stream);
      if (replyRec === st) replyRec = null;
      var nm = (err && err.name) || '';
      if (nm === 'NotAllowedError' || nm === 'PermissionDeniedError' || nm === 'SecurityError') lineVoiceFail(thId, 'voiceDenied');
      else if (nm === 'NotFoundError' || nm === 'DevicesNotFoundError' || nm === 'OverconstrainedError') lineVoiceFail(thId, 'voiceNoMic');
      else lineVoiceFail(thId, 'voiceUnsupported');
    }

    function got(stream) {
      st.stream = stream;
      if (!st.live || st.cancelled) { stopTracks(stream); return; }
      var mt = recMime();
      var mr;
      try {
        var opts = {};
        if (mt) { opts.mimeType = mt; try { opts.audioBitsPerSecond = 32000; } catch (e1) {} }
        mr = new MediaRecorder(stream, opts);
      } catch (e2) {
        try { mr = new MediaRecorder(stream); } catch (e3) { failed(e3); return; }
      }
      st.mr = mr;
      st.mime = mt || (mr.mimeType || '');
      mr.ondataavailable = function (ev) { if (ev && ev.data && ev.data.size) st.chunks.push(ev.data); };
      mr.onerror = function () { if (st.live) finishLineRec(st); };
      mr.onstop = function () { finishLineRec(st); };
      try { mr.start(250); } catch (e4) { failed(e4); return; }
      st.t0 = Date.now();
      syncLineVoice(thId);
      st.tick = setInterval(function () {
        if (!st.live) return;
        var ui = lineUiByTh[thId];
        var sec = Math.floor((Date.now() - st.t0) / 1000);
        if (sec >= MAX_VOICE_SEC) { st.durSec = MAX_VOICE_SEC; if (ui) ui.recTime.textContent = fmtRecTime(MAX_VOICE_SEC); stopLineRec(true); return; }
        if (ui) ui.recTime.textContent = fmtRecTime(sec);
      }, 200);
    }

    var constraints = { audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } };
    try {
      var pr = md.getUserMedia(constraints);
      if (pr && pr.then) pr.then(got, failed); else failed(new Error('no getUserMedia promise'));
    } catch (e0) { failed(e0); }
  }

  function stopLineRec(auto) {
    var st = replyRec;
    if (!st || !st.live) return;
    if (!st.mr || st.mr.state === 'inactive') {
      /* 마이크 권한 창을 아직 기다리는 중 → 취소 */
      st.cancelled = true; st.live = false; st.done = true;
      if (st.tick) { clearInterval(st.tick); st.tick = 0; }
      stopTracks(st.stream);
      if (replyRec === st) replyRec = null;
      syncLineVoice(st.thId);
      return;
    }
    if (!st.durSec) st.durSec = Math.max(1, Math.min(MAX_VOICE_SEC, Math.round((Date.now() - st.t0) / 1000)));
    if (st.tick) { clearInterval(st.tick); st.tick = 0; }
    st.live = false;
    try { st.mr.stop(); } catch (e) { finishLineRec(st); }
  }

  function abortLineRec() {
    var st = replyRec;
    if (!st) return;
    st.cancelled = true;
    if (st.mr && st.mr.state !== 'inactive') {
      st.live = false;
      if (st.tick) { clearInterval(st.tick); st.tick = 0; }
      try { st.mr.stop(); } catch (e) {}
    } else {
      st.live = false; st.done = true;
      if (st.tick) { clearInterval(st.tick); st.tick = 0; }
      stopTracks(st.stream);
      if (replyRec === st) replyRec = null;
      syncLineVoice(st.thId);
    }
  }

  function finishLineRec(st) {
    if (!st || st.done) return;
    st.done = true;
    if (st.tick) { clearInterval(st.tick); st.tick = 0; }
    stopTracks(st.stream);
    if (replyRec === st) replyRec = null;
    var thId = st.thId;
    if (st.cancelled) { syncLineVoice(thId); return; }
    var mt = shortMime(st.mime || (st.mr && st.mr.mimeType) || 'audio/webm');
    var blob = null;
    try { blob = new Blob(st.chunks, { type: mt }); } catch (e) {}
    if (!blob || !blob.size) { lineVoiceFail(thId, 'voiceFail'); return; }
    if (blob.size > MAX_VOICE_BYTES) { lineVoiceFail(thId, 'voiceBig'); return; }
    var dur = st.durSec || Math.max(1, Math.min(MAX_VOICE_SEC, Math.round((Date.now() - (st.t0 || Date.now())) / 1000)));
    if (dur > MAX_VOICE_SEC) dur = MAX_VOICE_SEC;
    var fr = new FileReader();
    fr.onload = function () {
      var du = String(fr.result || '');
      var i = du.indexOf(',');
      if (i < 0) { lineVoiceFail(thId, 'voiceFail'); return; }
      replyVoice = { thId: thId, name: voiceStampName(mt), mimeType: mt, dataBase64: du.slice(i + 1), dataUrl: du, durationSec: dur, bytes: blob.size };
      delete replyVoiceErr[thId];
      syncLineVoice(thId);
    };
    fr.onerror = function () { lineVoiceFail(thId, 'voiceFail'); };
    try { fr.readAsDataURL(blob); } catch (e2) { lineVoiceFail(thId, 'voiceFail'); }
  }

  function onLineVoicePick(e, thId) {
    var src = e && e.target;
    if (!src) return;
    var files = Array.prototype.slice.call(src.files || []);
    try { src.value = ''; } catch (e0) {}
    if (!files.length) return;
    var file = files[0];
    if (file.size > MAX_VOICE_BYTES) { lineVoiceFail(thId, 'voiceBig'); return; }
    var mt = shortMime(file.type || 'audio/webm');
    var fr = new FileReader();
    fr.onload = function () {
      var du = String(fr.result || '');
      var i = du.indexOf(',');
      if (i < 0) { lineVoiceFail(thId, 'voiceFail'); return; }
      var name = String(file.name || '').replace(/[\\/:*?"<>|\r\n\t]+/g, '_').slice(-80) || voiceStampName(mt);
      if (name.indexOf('.') < 0) name += '.' + voiceExt(mt);
      var b64 = du.slice(i + 1);
      replyVoice = { thId: thId, name: name, mimeType: mt, dataBase64: b64, dataUrl: 'data:' + mt + ';base64,' + b64, durationSec: 0, bytes: file.size };
      delete replyVoiceErr[thId];
      syncLineVoice(thId);
      try {
        var probe = new Audio();
        var done = false;
        var fin = function (d) {
          if (done) return;
          done = true;
          if (replyVoice && replyVoice.thId === thId) {
            replyVoice.durationSec = Math.max(0, Math.min(600, Math.round(d || 0)));
            syncLineVoice(thId);
          }
        };
        probe.preload = 'metadata';
        probe.onloadedmetadata = function () { fin(isFinite(probe.duration) ? probe.duration : 0); };
        probe.onerror = function () { fin(0); };
        probe.src = replyVoice.dataUrl;
        setTimeout(function () { fin(0); }, 1500);
      } catch (e1) {}
    };
    fr.onerror = function () { lineVoiceFail(thId, 'voiceFail'); };
    fr.readAsDataURL(file);
  }

  /* ---------- 2026-12-24 v28 초안: 1탭 「충전하면 자동 주문」 패널 + 한 줄 답장 ----------
     답장(replied) 아래에 — ?need=N 이 있으면 [N원 충전하면 자동 주문] 1개 버튼(누르면 life/wallet.html?need=N&inq=ID&auto_order=1),
     없으면 [이 금액으로 바로 주문] 1개 버튼 → POST action:'inquiry_customer_reply' { id, key, kind:'order_confirm', text }.
     아래에 한 줄 답장 칸 + 빠른 칩 → 같은 action 에 kind:'note'. */
  function fmtWon(n) {
    return String(Math.max(0, Math.round(Number(n) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  /* 답장 글(또는 v28 구조화 info.quote {need,total})에서 ?need= 금액과 최종 총액을 읽는다. */
  function parseReplyQuote(info) {
    var out = { need: 0, total: 0 };
    var text = String((info && info.reply) || '');
    var q = (info && info.quote) || null;
    if (q && typeof q === 'object') {
      var qn = (q.need_krw != null) ? q.need_krw : q.need;
      var qt = (q.total_krw != null) ? q.total_krw : q.total;
      var n1 = parseInt(String(qn == null ? '' : qn).replace(/[^0-9]/g, ''), 10) || 0;
      var t1 = parseInt(String(qt == null ? '' : qt).replace(/[^0-9]/g, ''), 10) || 0;
      if (n1 > 0) out.need = n1;
      if (t1 > 0) out.total = t1;
    }
    if (!out.need) {
      var mw = text.match(/wallet\.html\?([^\s"'<>]*)/i);
      if (mw) {
        var mn = mw[1].match(/(?:^|&(?:amp;)?)need=([0-9][0-9,]*)/i);
        if (mn) { var n2 = parseInt(mn[1].replace(/,/g, ''), 10) || 0; if (n2 > 0) out.need = n2; }
      }
    }
    if (!out.need) {
      var m2 = text.match(/[?&](?:amp;)?need=([0-9][0-9,]*)/i);
      if (m2) { var n3 = parseInt(m2[1].replace(/,/g, ''), 10) || 0; if (n3 > 0) out.need = n3; }
    }
    if (!out.total) {
      var mt = text.match(/(?:최종\s*총액|총액|합계\s*금액|total)\s*[:：]?\s*([0-9][0-9,]*)\s*(?:원|KRW|won)/i);
      if (mt) { var t2 = parseInt(mt[1].replace(/,/g, ''), 10) || 0; if (t2 > 0) out.total = t2; }
    }
    return out;
  }
  /* 충전 → 자동 주문 링크 (inq·auto_order=1 을 그대로 넘긴다) */
  function walletAutoOrderUrl(id, need) {
    return 'https://worldpeople365.com/life/wallet.html?need=' + encodeURIComponent(String(need)) +
      '&inq=' + encodeURIComponent(String(id)) + '&auto_order=1';
  }
  /* POST action:'inquiry_customer_reply' — GAS v28 계약: { token, action, id, key, kind, text, language }
     🆕 2026-12-26 (GAS v32): voice:{ name, mimeType, dataBase64, durationSec } — 🎤 말로 보내기 첨부 */
  function sendCustomerReply(th, kind, text, voiceObj) {
    var payload = {
      token: GAS_TOKEN,
      action: 'inquiry_customer_reply',
      id: String(th.id || ''),
      key: String(th.key || ''),
      kind: kind,
      text: String(text || ''),
      language: lang
    };
    if (voiceObj && voiceObj.dataBase64) {
      payload.voice = {
        name: String(voiceObj.name || 'voice.webm'),
        mimeType: String(voiceObj.mimeType || 'audio/webm'),
        dataBase64: String(voiceObj.dataBase64),
        durationSec: Number(voiceObj.durationSec) || 0
      };
    }
    return postGAS(payload).then(function (out) {
      var j = out.raw || {};
      var ok = out.status >= 200 && out.status < 300 && j.ok === true && j.success !== false;
      return { ok: !!ok, raw: j, error: String(j.error || '') };
    });
  }
  function setLmsg(wrap, kind, text) {
    var el = wrap.querySelector('.wpq-lmsg');
    if (!el) return;
    if (!kind) { el.removeAttribute('data-kind'); el.textContent = ''; return; }
    el.setAttribute('data-kind', kind);
    el.textContent = text || '';
  }

  function buildOrderPanel(th) {
    var info = th.info || {};
    var qt = parseReplyQuote(info);
    var state = orderUi[th.id] || {};
    var wrap = document.createElement('div');
    wrap.className = 'wpq-order';
    wrap.setAttribute('data-wpq-order', '');
    if (qt.need > 0) wrap.setAttribute('data-need', String(qt.need));
    if (qt.total > 0) wrap.setAttribute('data-total', String(qt.total));
    wrap.setAttribute('data-mode', qt.need > 0 ? 'topup' : 'direct');

    var btn, lbl;
    if (qt.need > 0) {
      /* 잔액 부족: 「N원 충전하면 자동 주문」 1개 버튼만 (다시 누르는 확인 버튼 없음) */
      btn = document.createElement('a');
      btn.className = 'wpq-obtn';
      btn.setAttribute('data-wpq-auto-order', '');
      btn.href = walletAutoOrderUrl(th.id, qt.need);
      btn.innerHTML = '<span class="wpq-oico" aria-hidden="true">⚡</span><span class="wpq-otxt"></span>';
      lbl = btn.querySelector('.wpq-otxt');
      lbl.textContent = t().aoTopup.replace('{amt}', fmtWon(qt.need));
      wrap.appendChild(btn);
      var note = document.createElement('p');
      note.className = 'wpq-onote';
      note.textContent = t().aoNote;
      wrap.appendChild(note);
    } else {
      /* 잔액 충분: 「이 금액으로 바로 주문」 1개 버튼 → kind:'order_confirm' 1탭 전송 */
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wpq-obtn';
      btn.setAttribute('data-wpq-order-now', '');
      btn.innerHTML = '<span class="wpq-oico" aria-hidden="true">⚡</span><span class="wpq-otxt"></span>';
      lbl = btn.querySelector('.wpq-otxt');
      lbl.textContent = state.ordered ? t().orderSent : t().orderNow;
      if (state.ordered) btn.disabled = true;
      wrap.appendChild(btn);
      var note2 = document.createElement('p');
      note2.className = 'wpq-onote';
      note2.textContent = state.ordered ? t().orderSent : t().orderNowNote;
      wrap.appendChild(note2);
      btn.addEventListener('click', function () {
        if (btn.disabled || wrap.getAttribute('data-busy') === '1') return;
        wrap.setAttribute('data-busy', '1');
        btn.disabled = true;
        lbl.textContent = t().orderSending;
        sendCustomerReply(th, 'order_confirm', t().orderNow).then(function (res) {
          wrap.removeAttribute('data-busy');
          if (res.ok) {
            orderUi[th.id] = { ordered: true };
            lbl.textContent = t().orderSent;
            note2.textContent = t().orderSent;
            setLmsg(wrap, 'ok', '✅ ' + t().orderSent);
          } else {
            btn.disabled = false;
            lbl.textContent = t().orderNow;
            setLmsg(wrap, 'err', t().replyFail);
          }
        });
      });
    }

    /* 빠른 칩 — 잔액 부족이면 '이대로 주문해 주세요' 없이 3개(수량 변경·다른 상품·취소) */
    var chips = document.createElement('div');
    chips.className = 'wpq-chips';
    var cm = qt.need > 0
      ? [t().chipQty, t().chipOther, t().chipCancel]
      : [t().chipOk, t().chipQty, t().chipOther];
    cm.forEach(function (label) {
      var c = document.createElement('button');
      c.type = 'button';
      c.className = 'wpq-chip';
      c.setAttribute('data-wpq-chip', '');
      c.textContent = label;
      c.addEventListener('click', function () {
        if (wrap.getAttribute('data-busy') === '1') return;
        wrap.setAttribute('data-busy', '1');
        c.disabled = true;
        setLmsg(wrap, 'sending', t().replySending);
        sendCustomerReply(th, 'note', label).then(function (res) {
          wrap.removeAttribute('data-busy');
          c.disabled = false;
          if (res.ok) {
            orderUi[th.id] = { noteSent: true };
            setLmsg(wrap, 'ok', '✅ ' + t().replySent);
          } else {
            setLmsg(wrap, 'err', t().replyFail);
          }
        });
      });
      chips.appendChild(c);
    });
    wrap.appendChild(chips);

    /* 한 줄 답장 칸 + 🎤 말로 보내기 (2026-12-26 — 메인 1초 문의 녹음 엔진 재사용) */
    var line = document.createElement('form');
    line.className = 'wpq-line';
    line.setAttribute('data-wpq-line', '');
    line.setAttribute('data-v', 'idle');
    var lrow = document.createElement('div');
    lrow.className = 'wpq-line-row';
    var inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'wpq-line-in';
    inp.maxLength = 200;
    inp.autocomplete = 'off';
    inp.placeholder = t().replyPh;
    inp.setAttribute('aria-label', t().replyPh);
    inp.value = replyDrafts[th.id] || '';
    inp.addEventListener('input', function () { replyDrafts[th.id] = inp.value; });
    var mic = document.createElement('button');
    mic.type = 'button';
    mic.className = 'wpq-line-mic';
    mic.setAttribute('data-wpq-line-mic', '');
    mic.setAttribute('aria-label', t().voiceBtn);
    mic.title = t().voiceBtn;
    mic.innerHTML = '<span aria-hidden="true">🎤</span>';
    var send = document.createElement('button');
    send.type = 'submit';
    send.className = 'wpq-line-send';
    send.textContent = t().replySend;
    lrow.appendChild(inp);
    lrow.appendChild(mic);
    lrow.appendChild(send);
    line.appendChild(lrow);

    /* 녹음 중 줄 — ● 00:00 · 최대 60초 · [⏹ 멈추기] */
    var lrec = document.createElement('div');
    lrec.className = 'wpq-lrec';
    lrec.setAttribute('role', 'status');
    lrec.setAttribute('aria-live', 'polite');
    lrec.innerHTML = '<span class="wpq-rec-dot" aria-hidden="true"></span>'
      + '<span class="wpq-lrec-time" data-wpq-lrec-time>00:00</span>'
      + '<span class="wpq-lrec-note"></span>';
    var recTime = lrec.querySelector('[data-wpq-lrec-time]');
    var recNote = lrec.querySelector('.wpq-lrec-note');
    recNote.textContent = t().voiceMax;
    var recStop = document.createElement('button');
    recStop.type = 'button';
    recStop.className = 'wpq-lrec-stop';
    recStop.setAttribute('data-wpq-lrec-stop', '');
    recStop.textContent = t().voiceStop;
    lrec.appendChild(recStop);
    line.appendChild(lrec);

    /* 녹음 미리듣기 — <audio controls> · 🔄 다시 녹음 · 🗑️ 삭제 */
    var lvbox = document.createElement('div');
    lvbox.className = 'wpq-lvoice';
    lvbox.setAttribute('data-wpq-lvoice', '');
    var lvmeta = document.createElement('div');
    lvmeta.className = 'wpq-vmeta';
    var lvaudio = document.createElement('audio');
    lvaudio.className = 'wpq-vaudio';
    lvaudio.controls = true;
    lvaudio.preload = 'metadata';
    lvaudio.setAttribute('data-wpq-lvoice-audio', '');
    var lvacts = document.createElement('div');
    lvacts.className = 'wpq-vacts';
    var lvagain = document.createElement('button');
    lvagain.type = 'button';
    lvagain.className = 'wpq-vact';
    lvagain.setAttribute('data-wpq-lvoice-again', '');
    lvagain.textContent = t().voiceAgain;
    var lvdel = document.createElement('button');
    lvdel.type = 'button';
    lvdel.className = 'wpq-vact wpq-vdel';
    lvdel.setAttribute('data-wpq-lvoice-del', '');
    lvdel.textContent = t().voiceDelete;
    lvacts.appendChild(lvagain);
    lvacts.appendChild(lvdel);
    lvbox.appendChild(lvmeta);
    lvbox.appendChild(lvaudio);
    lvbox.appendChild(lvacts);
    line.appendChild(lvbox);

    /* 오류 문구 + 폴백 [📁 녹음 파일 고르기] (메인의 voiceUnsupported 와 같은 UX) */
    var lvmsg = document.createElement('p');
    lvmsg.className = 'wpq-lvmsg';
    lvmsg.setAttribute('role', 'status');
    lvmsg.setAttribute('aria-live', 'polite');
    line.appendChild(lvmsg);
    var lvpick = document.createElement('button');
    lvpick.type = 'button';
    lvpick.className = 'wpq-voice-pick';
    lvpick.setAttribute('data-wpq-lvoice-pick', '');
    lvpick.textContent = t().voicePick;
    line.appendChild(lvpick);
    var lvfile = document.createElement('input');
    lvfile.type = 'file';
    lvfile.accept = 'audio/*';
    lvfile.hidden = true;
    lvfile.className = 'wpq-voice-input';
    line.appendChild(lvfile);

    lineUiByTh[th.id] = { wrap: wrap, line: line, inp: inp, mic: mic, send: send,
      recTime: recTime, recNote: recNote, recStop: recStop,
      audio: lvaudio, meta: lvmeta, vmsg: lvmsg, again: lvagain, del: lvdel, pick: lvpick };

    mic.addEventListener('click', function () { startLineRec(th.id); });
    recStop.addEventListener('click', function () { stopLineRec(false); });
    lvagain.addEventListener('click', function () {
      if (replyVoice && replyVoice.thId === th.id) replyVoice = null;
      delete replyVoiceErr[th.id];
      startLineRec(th.id);
    });
    lvdel.addEventListener('click', function () {
      if (replyVoice && replyVoice.thId === th.id) replyVoice = null;
      delete replyVoiceErr[th.id];
      syncLineVoice(th.id);
    });
    lvpick.addEventListener('click', function () { lvfile.click(); });
    lvfile.addEventListener('change', function (e) { onLineVoicePick(e, th.id); });

    line.addEventListener('submit', function (e) {
      e.preventDefault();
      if (replyRec && replyRec.live && replyRec.thId === th.id) return;
      var txt = String(inp.value || '').trim();
      var pv = (replyVoice && replyVoice.thId === th.id) ? replyVoice : null;
      if (!txt && !pv) { try { inp.focus(); } catch (e0) {} return; }
      if (wrap.getAttribute('data-busy') === '1') return;
      wrap.setAttribute('data-busy', '1');
      send.disabled = true;
      mic.disabled = true;
      send.textContent = t().replySending;
      setLmsg(wrap, 'sending', '');
      sendCustomerReply(th, 'note', txt, pv).then(function (res) {
        wrap.removeAttribute('data-busy');
        send.textContent = t().replySend;
        if (res.ok) {
          replyDrafts[th.id] = '';
          inp.value = '';
          if (pv) replyVoice = null;
          orderUi[th.id] = { noteSent: true };
          setLmsg(wrap, 'ok', '✅ ' + t().replySent);
        } else {
          setLmsg(wrap, 'err', t().replyFail);
        }
        syncLineVoice(th.id);
      });
    });
    wrap.appendChild(line);
    syncLineVoice(th.id);

    var lm = document.createElement('div');
    lm.className = 'wpq-lmsg';
    lm.setAttribute('role', 'status');
    lm.setAttribute('aria-live', 'polite');
    wrap.appendChild(lm);
    if (state.ordered) setLmsg(wrap, 'ok', '✅ ' + t().orderSent);
    else if (state.noteSent) setLmsg(wrap, 'ok', '✅ ' + t().replySent);
    return wrap;
  }

  function buildThreadCard(th) {
    var info = th.info || null;
    var card = document.createElement('div');
    card.className = 'wpq-thread';

    var h = document.createElement('h4');
    var idEl = document.createElement('span');
    idEl.className = 'wpq-tid';
    idEl.textContent = th.id;
    h.appendChild(idEl);
    var replied = !!(info && info.status === 'replied' && info.reply);
    var badge = document.createElement('span');
    badge.className = 'wpq-badge' + (replied ? ' on' : '');
    badge.textContent = replied ? t().myReplied : t().myWaiting;
    h.appendChild(badge);
    card.appendChild(h);

    var meta = document.createElement('div');
    meta.className = 'wpq-meta';
    var stamp = (info && info.received_at) ? fmtStamp(info.received_at) : fmtLocal(th.at);
    var bits = [stamp];
    if (info && info.photos) bits.push(t().myPhotos.replace('{n}', String(info.photos)));
    if (info && info.type) bits.push(String(info.type));
    meta.textContent = bits.join(' · ');
    card.appendChild(meta);

    if (info && info.message) {
      var q = document.createElement('div');
      q.className = 'wpq-qtext';
      q.textContent = String(info.message);
      card.appendChild(q);
    }

    if (replied) {
      var r = document.createElement('div');
      r.className = 'wpq-reply';
      var rl = document.createElement('p');
      rl.className = 'wpq-rlabel';
      rl.textContent = t().myReply + (info.reply_at ? ' · ' + fmtStamp(info.reply_at) : '');
      r.appendChild(rl);
      var rt = document.createElement('div');
      rt.className = 'wpq-rtext';
      appendLinkified(rt, String(info.reply), inquiryLangOf(info) || lang);
      r.appendChild(rt);
      card.appendChild(r);
      card.appendChild(buildOrderPanel(th));
    }
    return card;
  }

  /* 🆕 v31: 접수 확인 — GET ?action=inquiry_check&id=INQ-…&last4=1234 */
  function checkInquiry(id, last4) {
    var url = GAS_URL + '?action=inquiry_check&id=' + encodeURIComponent(id) + '&last4=' + encodeURIComponent(last4) + '&_=' + Date.now();
    return gasFetch(url, { method: 'GET', redirect: 'follow', credentials: 'omit', cache: 'no-store' }).then(function (out) {
      var j = null;
      try { j = JSON.parse(out.text); } catch (e1) { j = null; }
      if (!j) return { ok: false, error: 'net' };
      if (j.ok !== true) return { ok: false, error: String(j.error || 'net') };
      if (j.found !== true || !j.inquiry) return { ok: false, error: 'not_found' };
      return { ok: true, inquiry: j.inquiry, key: String(j.inquiry.key || j.key || '') };
    }).catch(function () { return { ok: false, error: 'net' }; });
  }

  /* 🆕 v31: 「🔎 접수번호로 내 문의 확인」 카드 — 접수번호 + 휴대폰 뒤 4자리
     focused=true 이면 ?inq= 로 들어왔는데 이 브라우저에 그 문의가 없을 때 맨 위에 뜨는 카드 */
  function buildCheckCard(prefillId, focused) {
    var x = t();
    var wrap = document.createElement('div');
    wrap.className = 'wpq-chk' + (focused ? ' wpq-chk-focus' : '');
    wrap.setAttribute('data-wpq-checkcard', focused ? 'focus' : 'lookup');
    var ttl = document.createElement('div');
    ttl.className = 'wpq-chk-ttl';
    ttl.textContent = x.chkTitle;
    wrap.appendChild(ttl);
    var help = document.createElement('p');
    help.className = 'wpq-chk-help';
    help.textContent = x.chkHelp;
    wrap.appendChild(help);
    var idIn = document.createElement('input');
    idIn.type = 'text';
    idIn.className = 'wpq-chk-in';
    idIn.placeholder = x.chkIdPh;
    idIn.setAttribute('aria-label', x.sentId);
    idIn.setAttribute('autocomplete', 'off');
    idIn.setAttribute('autocapitalize', 'characters');
    idIn.value = prefillId || '';
    wrap.appendChild(idIn);
    var l4 = document.createElement('input');
    l4.type = 'text';
    l4.inputMode = 'numeric';
    l4.maxLength = 4;
    l4.className = 'wpq-chk-in wpq-chk-l4';
    l4.placeholder = x.chkLast4;
    l4.setAttribute('aria-label', x.chkLast4);
    l4.setAttribute('autocomplete', 'off');
    wrap.appendChild(l4);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wpq-chk-btn';
    btn.textContent = x.chkBtn;
    wrap.appendChild(btn);
    var msg = document.createElement('p');
    msg.className = 'wpq-chk-msg';
    msg.setAttribute('role', 'status');
    msg.setAttribute('aria-live', 'polite');
    wrap.appendChild(msg);
    var busy = false;
    btn.addEventListener('click', function () {
      if (busy) return;
      var id = String(idIn.value || '').trim().toUpperCase();
      var last4 = String(l4.value || '').replace(/[^0-9]/g, '');
      if (!/^INQ-[0-9]{8}-[0-9]{6}-[A-Z0-9]{4}$/.test(id)) {
        msg.setAttribute('data-kind', 'err');
        msg.textContent = x.chkNotFound;
        try { idIn.focus(); } catch (e0) {}
        return;
      }
      if (!/^[0-9]{4}$/.test(last4)) {
        msg.setAttribute('data-kind', 'err');
        msg.textContent = x.chkBad4;
        try { l4.focus(); } catch (e1) {}
        return;
      }
      busy = true;
      btn.disabled = true;
      btn.textContent = x.chkBusy;
      msg.removeAttribute('data-kind');
      msg.textContent = '';
      checkInquiry(id, last4).then(function (res) {
        busy = false;
        btn.disabled = false;
        btn.textContent = x.chkBtn;
        if (res && res.ok && res.inquiry) {
          var info = res.inquiry;
          var key = String(res.key || '');
          try { delete info.key; } catch (eD) {}
          addThread(id, key);
          var list = loadThreads();
          for (var i = 0; i < list.length; i++) if (String(list[i].id) === id) { list[i].info = info; list[i].unseen = false; break; }
          saveThreads(list);
          focusInq = '';
          msg.setAttribute('data-kind', 'ok');
          if (!applyInquiryLang(info)) renderMy();
          try {
            var first = veil.querySelector('[data-wpq-threads] .wpq-thread');
            if (first && first.scrollIntoView) first.scrollIntoView({ block: 'nearest' });
          } catch (eS) {}
          return;
        }
        var code = (res && res.error) || '';
        msg.setAttribute('data-kind', 'err');
        msg.textContent = code === 'last4_mismatch' ? x.chkMismatch
          : (code === 'no_phone_on_inquiry' ? x.chkNoPhone
          : (code === 'rate_limited' ? x.chkRate : x.chkNotFound));
      });
    });
    return wrap;
  }

  function renderMy() {
    if (!built) return;
    var box = veil.querySelector('[data-wpq-threads]');
    if (!box) return;
    var list = loadThreads();
    /* 🛠️ 2026-12-26: ?inq= 딥링크 고객은 그 문의의 언어(예: vi)로 모달 전체를 전환한 뒤 다시 그린다 */
    if (focusInq) {
      for (var fli = 0; fli < list.length; fli++) {
        if (String(list[fli].id) === focusInq && list[fli].info) {
          if (applyInquiryLang(list[fli].info)) return;   /* applyLang 이 renderMy 를 다시 부른다 */
          break;
        }
      }
    }
    if (replyRec && replyRec.live) abortLineRec();
    while (box.firstChild) box.removeChild(box.firstChild);
    /* 🆕 v31: ?inq= 로 들어왔는데 이 브라우저에 없으면 확인 카드를 먼저 */
    var focusMissing = false;
    if (focusInq) {
      var hasFocus = false;
      for (var fi = 0; fi < list.length; fi++) if (String(list[fi].id) === focusInq) { hasFocus = true; break; }
      focusMissing = !hasFocus;
      if (focusMissing) box.appendChild(buildCheckCard(focusInq, true));
    }
    if (!list.length && !focusMissing) {
      var em = document.createElement('p');
      em.className = 'wpq-empty';
      em.textContent = t().myEmpty;
      box.appendChild(em);
    }
    for (var i = 0; i < list.length; i++) box.appendChild(buildThreadCard(list[i]));
    /* 다른 기기에서 온 고객용 — 접수번호로 확인 (맨 위 확인 카드를 띄울 때는 겹치므로 생략) */
    if (!focusMissing) box.appendChild(buildCheckCard('', false));
  }

  function updateDot() {
    if (!built) return;
    var dot = veil.querySelector('[data-wpq-dot]');
    if (!dot) return;
    var list = loadThreads();
    var un = false;
    for (var i = 0; i < list.length; i++) if (list[i].unseen) { un = true; break; }
    if (un) dot.removeAttribute('hidden'); else dot.setAttribute('hidden', '');
  }

  function setTab(name) {
    if (!built) return;
    if (name !== 'my') name = 'new';
    currentTab = name;
    veil.querySelectorAll('[data-wpq-tab]').forEach(function (b) {
      var on = b.getAttribute('data-wpq-tab') === name;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var pn = veil.querySelector('[data-wpq-pane="new"]'), pm = veil.querySelector('[data-wpq-pane="my"]');
    if (pn) pn.hidden = name !== 'new';
    if (pm) pm.hidden = name !== 'my';
    if (name !== 'new') abortRec();
    if (name !== 'my') { abortLineRec(); replyVoice = null; }
    if (name === 'new') focusInq = '';
    if (name === 'my') {
      try { if (window.WPWaitAlert && window.WPWaitAlert.markInquirySeen) window.WPWaitAlert.markInquirySeen(); } catch (e) {}
      renderMy();
      var list = loadThreads();
      var ch = false;
      for (var i = 0; i < list.length; i++) if (list[i].unseen) { list[i].unseen = false; ch = true; }
      if (ch) saveThreads(list);
      updateDot();
      refreshThreads();
    } else {
      clearMsg();
      unlockSubmit();
    }
  }

  function pollTick() {
    if (!built) return;
    if (veil.getAttribute('data-open') !== '1') return;
    if (document.visibilityState && document.visibilityState !== 'visible') return;
    if (currentTab !== 'my') return;
    refreshThreads();
  }

  function doSubmit() {
    if (submitLocked) return;
    try { if (window.WPWaitAlert && window.WPWaitAlert.unlock) window.WPWaitAlert.unlock(); } catch (e) {}
    var f = readForm();
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (f.email && !emailRe.test(f.email)) { form.querySelector('#wpq-email').focus(); setMsg('err', t().emailBad); return; }
    if (!f.email && !f.phone) { form.querySelector('#wpq-phone').focus(); setMsg('err', t().contactReq); return; }
    if (!photos.length && !voice) {
      if (!f.name) { form.querySelector('#wpq-name').focus(); setMsg('err', t().nameReq); return; }
      if (!f.message) { form.querySelector('#wpq-message').focus(); setMsg('err', t().needOne); return; }
    }
    if (!form.querySelector('#wpq-consent').checked) { setMsg('err', t().consent); return; }

    /* 🆕 v31: 10분 안에 이미 접수한 문의가 있으면 — 같은 건인지 먼저 물어본다(추가 내용으로 보내기 / 그만두기) */
    if (!dupAck) {
      var recentTh = recentThread(10 * 60 * 1000);
      if (recentTh) { showDupAsk(recentTh.id); return; }
    }

    sendBtn.disabled = true;
    var label = sendBtn.textContent;
    sendBtn.textContent = t().sending;
    clearMsg();
    submitQA(f).then(function (res) {
      sendBtn.disabled = false;
      sendBtn.textContent = label;
      dupAck = false;
      if (res && res.ok && res.duplicate) {
        /* 🆕 v31: 이미 접수된 문의 — 새 문의를 만들지 않았고, 내용은 기존 문의에 붙었다(added) */
        showAlready(res.id, res.added);
        lockSubmit();
        if (waitBox) waitBox.removeAttribute('data-on');
        try { form.reset(); } catch (eR1) {}
        typeSel.value = 'other';
        photos = [];
        resetVoiceAfterSend();
        renderThumbs();
        syncPhotoBox();
        updateMailto();
        updateDot();
      } else if (res && res.ok) {
        addThread(res.id, res.key);
        showDone(res.id, res.ack_sms);
        lockSubmit();
        /* 2026-12-24: 접수 직후 대기 안내 — 보통 5~15분 안에 답장 */
        if (waitBox) {
          waitBox.setAttribute('data-on', '1');
          try { waitBox.scrollIntoView({ block: 'nearest' }); } catch (e) {}
        }
        try { if (window.WPWaitAlert && window.WPWaitAlert.kick) window.WPWaitAlert.kick(); } catch (e) {}
        try { form.reset(); } catch (e) {}
        typeSel.value = 'other';
        photos = [];
        resetVoiceAfterSend();
        renderThumbs();
        syncPhotoBox();
        updateMailto();
        updateDot();
      } else {
        setMsg('err', qaErrorText(res));
        var a = form.querySelector('[data-wpq-mailto]');
        if (a) a.setAttribute('href', mailtoHref(f));
      }
    });
  }

  function boot() {
    build();
    /* 2026-12-24: 대기 안내 · 답장 도착 알림 공용 위젯 (assets/wait-alert.js) */
    try {
      if (!window.WPWaitAlert && !document.getElementById('wpa-js')) {
        var sc = document.currentScript || null;
        if (!sc) {
          var ss = document.getElementsByTagName('script');
          for (var si = ss.length - 1; si >= 0; si--) { if (/inquiry\.js(\?|$)/.test(ss[si].src || '')) { sc = ss[si]; break; } }
        }
        var base = (sc && sc.src) ? sc.src.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : '/assets/';
        var ws = document.createElement('script');
        ws.id = 'wpa-js'; ws.src = base + 'wait-alert.js'; ws.defer = true;
        document.head.appendChild(ws);
      }
    } catch (e) {}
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
      if (userPicked || pageChosen || langLock) return;
      var auto = initialLang();
      if (auto !== lang) { lang = auto; applyLang(); }
    };
    try {
      var mo = new MutationObserver(syncFromPage);
      mo.observe(document.body, { attributes: true, attributeFilter: ['data-store-lang', 'class'] });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    } catch (e) {}
    window.addEventListener('pageshow', syncFromPage);
    setInterval(pollTick, POLL_MS);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && built && currentTab === 'my' && veil.getAttribute('data-open') === '1') refreshThreads();
    });
    /* 2026-12-24 v26: 문자(SMS) 링크 https://worldpeople365.com/?inq=INQ-… 로 들어오면 [내 문의 · 답장] 탭을 바로 연다 */
    try {
      var qsInq = new URLSearchParams(location.search);
      var qInq = String(qsInq.get('inq') || '').trim().toUpperCase();
      if (/^INQ-[0-9]{8}-[0-9]{6}-[A-Z0-9]{4}$/.test(qInq)) open({ tab: 'my', inq: qInq });
    } catch (eInq) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.WPInquiry = {
    open: open,
    close: close,
    submit: submitFields,
    ask: function (fields) {
      var f = fields || {};
      return submitQA({ name: f.name || '', email: f.email || '', phone: f.phone || '', type: f.type || 'other',
        message: f.message || '', photo_spec: f.photo_spec, backdrop: f.backdrop, delivery: f.delivery });
    },
    threads: function () { return loadThreads(); },
    mailto: function (f) { return mailtoHref(f || {}); },
    lang: function (l, opts) { if (l) { pageChosen = true; setLang(l, opts); } return lang; },
    strings: function () { return t(); }
  };
})();
