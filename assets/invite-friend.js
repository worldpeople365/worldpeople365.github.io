/* WorldPeople — "🎁 친구 초대하기" floating chip + invite sheet (v3 DRAFT 2026-12-26b · 친구초대 2,000P · 눈에 띄게 보완)
   v3 (2026-12-26b · 라이브 6fff350 위에 얹음) what changed on top of v2:
     · 초대 코드 화면 단순화 — 코드 크게(38px) + [📋 코드 복사] [🔗 링크 복사]
       · 첫 화면은 회원번호 1칸 + 큰 [초대 코드 받기] 만 (링크·메시지·전화칸은 코드 받은 뒤에)
     · 공유 — WhatsApp · LINE · 📩 문자 바로 보내기 (+ 기존 💬 카톡·문자 / 📋 메시지 복사)
     · 조건 한 줄 — 첫 주문 15,000원 이상 · 링크 30일 · 친구 1명당 1회 · 현금 환불 불가
     · 배너 — [data-wpif-promo] 자리에 홈·커뮤니티(짧은 배너) / 월렛 상단·주문 완료(큰 카드)를 그린다
   ---------------------------------------------------------------------------
   What it does
     1) A lime floating chip "🎁 친구 초대하기" at the BOTTOM-LEFT of every page
        that includes this script. It measures the other bottom-fixed widgets
        (1초 문의 FAB .wpq-fab bottom-right, store cart bar .wpc-fab bottom-left)
        and lifts itself above them, so it never overlaps:
          • home / life / study   → bottom-left, the 1초 문의 FAB sits bottom-right
          • store with empty cart → bottom-left, cart bar is hidden
          • store with items      → lifted 8px above the 주문하기 → cart bar
        It re-measures on resize, on DOM changes (cart bar appearing, etc.) and
        after web fonts load. z-index 2147482950 sits below both FABs (2980/3000)
        and below every existing modal veil (3100+).

     2) Tapping the chip opens a bottom sheet (centered card on desktop) with:
          • title  🎁 친구 초대하기
          • sub    친구가 첫 주문하면 나도 2,000P · 친구도 2,000P
          • note   첫 주문 15,000원 이상 완료 시 양쪽 적립 · 현금 환불 불가 · 결제 시 함께 사용
          • 내 이름 또는 전화번호 뒤 4자리 (선택)  → invite link + message regenerate
                · name text      → ?ref=<name>
                · phone-like     → last 4 digits  ?ref=6464
                · empty          → plain https://worldpeople365.com/
          • 내 초대 링크 (read-only)
          • 초대 메시지 (read-only, generated in the visitor's language)
          • 받을 친구 휴대폰 번호 (선택 · SMS)  → used by the SMS button
          • Buttons (one-tap):
              💬 카톡·문자로 바로 보내기  → navigator.share() when available
                                            (system share sheet → KakaoTalk / SMS …),
                                            otherwise copies the message + toast
              📩 문자로 바로 보내기      → sms:<number>?body=<message + link>
                                            (no number → sms:?body=… so the SMS app
                                            lets you pick the recipient)
              📋 초대 메시지 복사        → clipboard + "복사했어요!" toast

     3) Friend landing (?ref=...):
          • saves { code, at } in localStorage "wp-invite-ref"
          • shows a light welcome toast at the top:
              "🎁 친구 초대로 오셨어요! 첫 주문 시 2,000P 적립" + invite code line
          • from then on, WPInquiry submissions / store orders / life FormSubmit
            posts and mailto fallbacks automatically carry the referral code
            (window.fetch wrapper for formsubmit.co + WPInquiry.mailto wrapper).

     4) 12 languages (ko en th vi id km my lo si hi uz ru) for every label,
        placeholder, toast AND the invite message itself. Language follows the
        same order as inquiry.js / pwa-install.js: ?lang= > body[data-store-lang]
        > body.hx-xx / body.lang-xx > <html lang> > localStorage wp-lang >
        navigator.languages > en — and re-applies live when the page switches
        language (home .hx-lang-btn, life #langSelect, store banner …).

   Public API: window.WPInvite = { open, close, lang, ref, link, message,
                                   smsUrl, buildLink, buildMessage, setLang }
   Styles are injected here, so no stylesheet change is needed.
   ------------------------------------------------------------------------- */
(function () {
  "use strict";
  if (window.__WPIF_LOADED) return;
  window.__WPIF_LOADED = true;

  var SITE = "https://worldpeople365.com/";
  var K_REF = "wp-invite-ref";       /* { code, at } — friend who invited this visitor */
  var K_NAME = "wp-invite-name";     /* legacy (v1) — v2 는 쓰지 않음 */

  /* ── v2 초안 (2026-12-26) 친구초대 2,000P ────────────────────────────────
     · 내 초대 링크 = 회원별 고유 코드 ?ref=WP-XXXXXX (GAS wallet_referral_code 가 발급)
     · 링크를 연 날부터 30일 안에 친구가 첫 주문(15,000원 이상 · 결제 완료)하면 양쪽 2,000P
     · ?ref= 코드와 연 시각(at)을 주문·문의에 referral_code · referral_at 으로 함께 보낸다 */
  var GAS_URL = "https://script.google.com/macros/s/AKfycbyIPvWdcNWAoL95NptSfte1NaHc68bt3XLojuezWhTfJimzhIaYLJs3MHYalfC-8fl9/exec";
  var GAS_TOKEN = "wp365-order-2026";
  var K_ME = "wp-invite-me";        /* { code, name, at } — 내 초대 코드 (GAS 발급) */
  var K_MEMBER = "wp-invite-member"; /* 내가 마지막에 적은 회원 번호·이메일 (입력칸 기억용) */
  var REF_DAYS = 30;
  var REF_MS = REF_DAYS * 86400000;
  var CODE_RE = /^WP-[A-Z0-9]{6}$/;
  var myCode = "";
  var myName = "";
  var meBusy = false;

  /* ---------- order / application form pages: no floating chip (2026-12-23) ----------
     The fixed bottom-left pill sat on top of form fields on order / application pages
     (받는 분 이름 on buy.html, 카페/디저트 chip on ?type=food, 요청사항 textarea on taxi,
     희망 과정 select on study, 충전 수량 on charge …). Only the chip is suppressed there;
     ?ref= capture, the stored invitation code and the order/inquiry wrappers still run,
     and the welcome toast still appears. A page can also opt out with
     <html data-wpif-nochip> / <body data-wpif-nochip>. */
  var NO_CHIP_PATHS = /^\/life\/(?:buy|apply|visit|order|charge|taxi)\.html$/i;
  function isFormPage() {
    try {
      if (document.documentElement.hasAttribute("data-wpif-nochip")) return true;
      if (document.body && document.body.hasAttribute("data-wpif-nochip")) return true;
      var p = String(location.pathname || "").replace(/\/index\.html?$/i, "/");
      return p === "/study/" || NO_CHIP_PATHS.test(p);
    } catch (e) { return false; }
  }

  /* ---------- 12 languages ---------- */
  var LANGS = ["ko", "en", "th", "vi", "id", "km", "my", "lo", "si", "hi", "uz", "ru"];
  var MAP = { ko: "ko", en: "en", th: "th", vi: "vi", id: "id", in: "id", km: "km", my: "my", lo: "lo", si: "si", hi: "hi", uz: "uz", ru: "ru" };

  var T = {
    "chip": {
      ko: "🎁 친구 초대하기",
      en: "🎁 Invite a friend",
      th: "🎁 ชวนเพื่อน",
      vi: "🎁 Mời bạn bè",
      id: "🎁 Ajak teman",
      km: "🎁 អញ្ជើញមិត្តភក្តិ",
      my: "🎁 မိတ်ဆွေဖိတ်ရန်",
      lo: "🎁 ເຊີນໝູ່",
      si: "🎁 යාළුවෙකුට ආරාධනා",
      hi: "🎁 दोस्त को आमंत्रित करें",
      uz: "🎁 Do'stni taklif qilish",
      ru: "🎁 Пригласить друга"
    },
    "sub": {
      ko: "친구가 첫 주문하면 나도 2,000P · 친구도 2,000P",
      en: "When a friend places a first order, you get 2,000P · they get 2,000P too",
      th: "เมื่อเพื่อนสั่งซื้อครั้งแรก คุณได้ 2,000P · เพื่อนก็ได้ 2,000P",
      vi: "Bạn bè đặt đơn đầu tiên — bạn nhận 2,000P · bạn ấy cũng nhận 2,000P",
      id: "Teman memesan pertama kali — Anda dapat 2.000P · dia juga dapat 2.000P",
      km: "មិត្តបញ្ជាទិញដំបូង — អ្នកទទួលបាន 2,000P · មិត្តក៏ទទួលបាន 2,000P ដែរ",
      my: "မိတ်ဆွေ ပထမဆုံးအမှာလုပ်ရင် သင် 2,000P · သူလည်း 2,000P",
      lo: "ໝູ່ສັ່ງຊື້ຄັ້ງທຳອິດ — ທ່ານໄດ້ 2,000P · ໝູ່ກໍໄດ້ 2,000P",
      si: "යාළුවා පළමු ඇණවුම කළ විට ඔබට 2,000P · ඔහුටත් 2,000P",
      hi: "दोस्त का पहला ऑर्डर होने पर आपको 2,000P · दोस्त को भी 2,000P",
      uz: "Do'stingiz birinchi buyurtma qilsa — sizga 2 000P · do'stingizga ham 2 000P",
      ru: "Друг оформит первый заказ — вам 2 000P · ему тоже 2 000P"
    },
    "note": {
      ko: "첫 주문 15,000원 이상 완료 시 양쪽 적립 · 현금 환불 불가 · 결제 시 함께 사용",
      en: "Both get points after a first order of 15,000 KRW or more · No cash refund · Use at checkout",
      th: "ได้ทั้งสองฝ่ายเมื่อคำสั่งซื้อแรกครบ 15,000 วอนขึ้นไป · ไม่คืนเป็นเงินสด · ใช้ตอนชำระเงิน",
      vi: "Cả hai được cộng điểm khi đơn đầu tiên từ 15.000 KRW trở lên hoàn tất · Không hoàn tiền mặt · Dùng khi thanh toán",
      id: "Keduanya dapat poin setelah pesanan pertama minimal 15.000 KRW selesai · Tidak bisa jadi uang tunai · Dipakai saat pembayaran",
      km: "ទាំងពីរនាក់ទទួលបានពិន្ទុ ពេលការបញ្ជាទិញដំបូង 15,000 វ៉ុនឡើងទៅបានសម្រេច · មិនអាចដកជាសាច់ប្រាក់ · ប្រើពេលបង់ប្រាក់",
      my: "ပထမဆုံးအမှာ 15,000 ဝမ်နှင့်အထက် ပြီးစီးရင် နှစ်ဦးလုံးရသည် · ငွေသားပြန်မပေး · ငွေချေချိန်တွင် သုံးပါ",
      lo: "ໄດ້ທັງສອງຝ່າຍເມື່ອສັ່ງຊື້ຄັ້ງທຳອິດຄົບ 15,000 ວອນ · ບໍ່ຄືນເປັນເງິນສົດ · ໃຊ້ຕອນຈ່າຍເງິນ",
      si: "පළමු ඇණවුම 15,000 වොන් හෝ වැඩිපුර සම්පූර්ණ වූ විට දෙදෙනාටම · මුදල් ආපසු නැත · ගෙවීමේදී භාවිතය",
      hi: "पहला ऑर्डर 15,000 KRW या अधिक पूरा होने पर दोनों को मिलेंगे · नकद वापसी नहीं · भुगतान में इस्तेमाल करें",
      uz: "Birinchi buyurtma 15 000 vondan ortiq bo'lsa ikkisiga ham beriladi · Naqd qaytarilmaydi · To'lovda ishlatiladi",
      ru: "Обоим начислят после первого заказа от 15 000 вон · Без возврата наличными · Используйте при оплате"
    },
    "nameLabel": {
      ko: "내 이름 또는 전화번호 뒤 4자리 (선택)",
      en: "My name or last 4 digits of my phone (optional)",
      th: "ชื่อของฉัน หรือ 4 หลักท้ายเบอร์โทร (ไม่บังคับ)",
      vi: "Tên của tôi hoặc 4 số cuối điện thoại (không bắt buộc)",
      id: "Nama saya atau 4 digit terakhir HP (opsional)",
      km: "ឈ្មោះខ្ញុំ ឬ ៤ ខ្ទង់ចុងលេខទូរស័ព្ទ (ស្រេចចិត្ត)",
      my: "ကျွန်ုပ်အမည် သို့မဟုတ် ဖုန်းနံပါတ် နောက်ဆုံး ၄ လုံး (ရွေးချယ်နိုင်)",
      lo: "ຊື່ຂອງຂ້ອຍ ຫຼື 4 ຕົວເລກທ້າຍເບີໂທ (ບໍ່ບັງຄັບ)",
      si: "මගේ නම හෝ දුරකථන අංකයේ අවසන් ඉලක්කම් 4 (අත්යවශ්‍ය නැත)",
      hi: "मेरा नाम या फ़ोन नंबर के आख़िरी 4 अंक (वैकल्पिक)",
      uz: "Ismim yoki telefon raqamimning oxirgi 4 raqami (ixtiyoriy)",
      ru: "Моё имя или последние 4 цифры телефона (необязательно)"
    },
    "namePh": {
      ko: "예) 종일 / 6464",
      en: "e.g. Somchai / 6464",
      th: "เช่น สมชาย / 6464",
      vi: "vd: Minh / 6464",
      id: "mis. Budi / 6464",
      km: "ឧ. សុភាព / 6464",
      my: "ဥပမာ Aung / 6464",
      lo: "ເຊັ່ນ ຄຳລາ / 6464",
      si: "උදා: Kamal / 6464",
      hi: "जैसे Raj / 6464",
      uz: "mas. Ali / 6464",
      ru: "напр. Иван / 6464"
    },
    "phoneLabel": {
      ko: "받을 친구 휴대폰 번호 (선택 · SMS)",
      en: "Friend's phone number (optional · SMS)",
      th: "เบอร์โทรเพื่อนที่จะส่งให้ (ไม่บังคับ · SMS)",
      vi: "Số điện thoại bạn bè nhận tin (không bắt buộc · SMS)",
      id: "Nomor HP teman penerima (opsional · SMS)",
      km: "លេខទូរស័ព្ទមិត្តភក្តិអ្នកទទួល (ស្រេចចិត្ត · SMS)",
      my: "လက်ခံမည့် မိတ်ဆွေ၏ ဖုန်းနံပါတ် (ရွေးချယ်နိုင် · SMS)",
      lo: "ເບີໂທໝູ່ທີ່ຈະຮັບ (ບໍ່ບັງຄັບ · SMS)",
      si: "ලබන මිතුරාගේ දුරකථන අංකය (අත්යවශ්‍ය නැත · SMS)",
      hi: "दोस्त का फ़ोन नंबर (वैकल्पिक · SMS)",
      uz: "Do'stingizning telefon raqami (ixtiyoriy · SMS)",
      ru: "Телефон друга (необязательно · SMS)"
    },
    "phonePh": {
      ko: "예) 010-1234-5678",
      en: "e.g. 010-1234-5678",
      th: "เช่น 010-1234-5678",
      vi: "vd: 010-1234-5678",
      id: "mis. 010-1234-5678",
      km: "ឧ. 010-1234-5678",
      my: "ဥပမာ 010-1234-5678",
      lo: "ເຊັ່ນ 010-1234-5678",
      si: "උදා: 010-1234-5678",
      hi: "जैसे 010-1234-5678",
      uz: "mas. 010-1234-5678",
      ru: "напр. 010-1234-5678"
    },
    "linkLabel": {
      ko: "내 초대 링크",
      en: "My invite link",
      th: "ลิงก์เชิญของฉัน",
      vi: "Liên kết mời của tôi",
      id: "Tautan undangan saya",
      km: "តំណអញ្ជើញរបស់ខ្ញុំ",
      my: "ကျွန်ုပ်၏ ဖိတ်ကြားလင့်ခ်",
      lo: "ລິ້ງເຊີນຂອງຂ້ອຍ",
      si: "මගේ ආරාධන සබැඳිය",
      hi: "मेरा आमंत्रण लिंक",
      uz: "Mening taklif havolam",
      ru: "Моя ссылка-приглашение"
    },
    "msgLabel": {
      ko: "초대 메시지 (자동으로 만들어져요)",
      en: "Invite message (created automatically)",
      th: "ข้อความเชิญ (สร้างให้อัตโนมัติ)",
      vi: "Tin nhắn mời (tự động tạo)",
      id: "Pesan undangan (dibuat otomatis)",
      km: "សារអញ្ជើញ (បង្កើតដោយស្វ័យប្រវត្តិ)",
      my: "ဖိတ်ကြားစာ (အလိုအလျောက် ဖန်တီးထားသည်)",
      lo: "ຂໍ້ຄວາມເຊີນ (ສ້າງໃຫ້ອັດຕະໂນມັດ)",
      si: "ආරාධන පණිවිඩය (ස්වයංක්‍රීයව සැකසේ)",
      hi: "आमंत्रण संदेश (अपने आप बनता है)",
      uz: "Taklif xabari (avtomatik yaratiladi)",
      ru: "Текст приглашения (создаётся автоматически)"
    },
    "btnShare": {
      ko: "💬 카톡·문자로 바로 보내기",
      en: "💬 Share to KakaoTalk / Messages",
      th: "💬 ส่งทาง KakaoTalk / ข้อความ",
      vi: "💬 Gửi qua KakaoTalk / Tin nhắn",
      id: "💬 Bagikan ke KakaoTalk / Pesan",
      km: "💬 ចែករំលែកទៅ KakaoTalk / សារ",
      my: "💬 KakaoTalk / မက်ဆေ့ချ်ဖြင့် မျှဝေရန်",
      lo: "💬 ແບ່ງປັນໄປ KakaoTalk / ຂໍ້ຄວາມ",
      si: "💬 KakaoTalk / පණිවිඩ වෙත බෙදාගන්න",
      hi: "💬 KakaoTalk / मैसेज पर भेजें",
      uz: "💬 KakaoTalk / SMS orqali yuborish",
      ru: "💬 Отправить в KakaoTalk / SMS"
    },
    "btnSms": {
      ko: "📩 문자로 바로 보내기",
      en: "📩 Send by SMS",
      th: "📩 ส่งเป็น SMS",
      vi: "📩 Gửi bằng SMS",
      id: "📩 Kirim lewat SMS",
      km: "📩 ផ្ញើតាម SMS",
      my: "📩 SMS ဖြင့် ပို့ရန်",
      lo: "📩 ສົ່ງທາງ SMS",
      si: "📩 SMS මගින් යවන්න",
      hi: "📩 SMS से भेजें",
      uz: "📩 SMS orqali yuborish",
      ru: "📩 Отправить по SMS"
    },
    "btnCopy": {
      ko: "📋 초대 메시지 복사",
      en: "📋 Copy invite message",
      th: "📋 คัดลอกข้อความเชิญ",
      vi: "📋 Sao chép tin nhắn mời",
      id: "📋 Salin pesan undangan",
      km: "📋 ចម្លងសារអញ្ជើញ",
      my: "📋 ဖိတ်ကြားစာကို ကူးယူရန်",
      lo: "📋 ສຳເນົາຂໍ້ຄວາມເຊີນ",
      si: "📋 ආරාධන පණිවිඩය පිටපත් කරන්න",
      hi: "📋 आमंत्रण संदेश कॉपी करें",
      uz: "📋 Taklif xabarini nusxalash",
      ru: "📋 Скопировать текст приглашения"
    },
    "copied": {
      ko: "복사했어요! 카톡에 붙여넣기만 하면 돼요.",
      en: "Copied! Just paste it in KakaoTalk.",
      th: "คัดลอกแล้ว! วางใน KakaoTalk ได้เลย",
      vi: "Đã sao chép! Chỉ cần dán vào KakaoTalk.",
      id: "Tersalin! Tinggal tempel di KakaoTalk.",
      km: "ចម្លងរួចហើយ! គ្រាន់តែបិទភ្ជាប់ក្នុង KakaoTalk",
      my: "ကူးယူပြီးပါပြီ! KakaoTalk တွင် paste လုပ်ရုံပါ",
      lo: "ສຳເນົາແລ້ວ! ພຽງແຕ່ວາງໃສ່ KakaoTalk",
      si: "පිටපත් කළා! KakaoTalk හි paste කරන්න පමණයි",
      hi: "कॉपी हो गया! KakaoTalk में paste करें।",
      uz: "Nusxalandi! KakaoTalk'ga qo'yib yuborsangiz bo'ldi.",
      ru: "Скопировано! Просто вставьте в KakaoTalk."
    },
    "copyFail": {
      ko: "복사가 안 됐어요. 메시지를 길게 눌러 복사해 주세요.",
      en: "Copy failed. Please press and hold the message to copy.",
      th: "คัดลอกไม่สำเร็จ กรุณากดค้างที่ข้อความเพื่อคัดลอก",
      vi: "Sao chép thất bại. Nhấn giữ tin nhắn để sao chép.",
      id: "Gagal menyalin. Tekan lama pesan untuk menyalin.",
      km: "ចម្លងមិនបានទេ។ សូមចុចសង្កត់សារដើម្បីចម្លង",
      my: "ကူးယူ၍မရပါ။ စာကို ဖိနှိပ်ပြီး ကူးယူပါ",
      lo: "ສຳເນົາບໍ່ໄດ້. ກົດຄ້າງຂໍ້ຄວາມເພື່ອສຳເນົາ",
      si: "පිටපත් කළ නොහැක. පණිවිඩය එබී තබා පිටපත් කරන්න",
      hi: "कॉपी नहीं हुआ। संदेश को दबाकर रखें और कॉपी करें।",
      uz: "Nusxalab bo'lmadi. Xabarni bosib turib nusxalang.",
      ru: "Не удалось скопировать. Нажмите и удерживайте текст."
    },
    "close": {
      ko: "닫기",
      en: "Close",
      th: "ปิด",
      vi: "Đóng",
      id: "Tutup",
      km: "បិទ",
      my: "ပိတ်ရန်",
      lo: "ປິດ",
      si: "වසන්න",
      hi: "बंद करें",
      uz: "Yopish",
      ru: "Закрыть"
    },
    "welcome": {
      ko: "🎁 친구 초대로 오셨어요! 첫 주문 시 2,000P 적립",
      en: "🎁 You're here by a friend's invite! Get 2,000P on your first order",
      th: "🎁 คุณมาด้วยคำเชิญจากเพื่อน! สั่งซื้อครั้งแรก รับ 2,000P",
      vi: "🎁 Bạn đến từ lời mời của bạn bè! Đơn đầu tiên nhận 2,000P",
      id: "🎁 Anda datang lewat undangan teman! Dapatkan 2.000P di pesanan pertama",
      km: "🎁 អ្នកមកតាមការអញ្ជើញពីមិត្ត! បញ្ជាទិញដំបូង ទទួលបាន 2,000P",
      my: "🎁 မိတ်ဆွေဖိတ်ကြားချက်ဖြင့် ရောက်လာပါတယ်! ပထမအမှာတွင် 2,000P ရမည်",
      lo: "🎁 ທ່ານມາຕາມຄຳເຊີນຂອງໝູ່! ສັ່ງຊື້ຄັ້ງທຳອິດ ຮັບ 2,000P",
      si: "🎁 ඔබ මිතුරෙකුගේ ආරාධනයෙන් පැමිණියා! පළමු ඇණවුමට 2,000P",
      hi: "🎁 आप दोस्त के आमंत्रण से आए हैं! पहले ऑर्डर पर 2,000P पाएँ",
      uz: "🎁 Siz do'stingiz taklifi bilan keldingiz! Birinchi buyurtmada 2 000P",
      ru: "🎁 Вы пришли по приглашению друга! За первый заказ — 2 000P"
    },
    "welcomeSub": {
      ko: "초대 코드: {code} · 현금 환불 불가 · 결제 시 함께 사용",
      en: "Invite code: {code} · No cash refund · Use at checkout",
      th: "รหัสเชิญ: {code} · ไม่คืนเป็นเงินสด · ใช้ตอนชำระเงิน",
      vi: "Mã mời: {code} · Không hoàn tiền mặt · Dùng khi thanh toán",
      id: "Kode undangan: {code} · Tidak bisa jadi uang tunai · Dipakai saat pembayaran",
      km: "កូដអញ្ជើញ៖ {code} · មិនអាចដកសាច់ប្រាក់ · ប្រើពេលបង់ប្រាក់",
      my: "ဖိတ်ကြားကုဒ်: {code} · ငွေသားပြန်မပေး · ငွေချေချိန်တွင် သုံးပါ",
      lo: "ລະຫັດເຊີນ: {code} · ບໍ່ຄືນເປັນເງິນສົດ · ໃຊ້ຕອນຈ່າຍເງິນ",
      si: "ආරාධන කේතය: {code} · මුදල් ආපසු නැත · ගෙවීමේදී භාවිතය",
      hi: "आमंत्रण कोड: {code} · नकद वापसी नहीं · भुगतान में इस्तेमाल करें",
      uz: "Taklif kodi: {code} · Naqd qaytarilmaydi · To'lovda ishlatiladi",
      ru: "Код приглашения: {code} · Без возврата наличными · Используйте при оплате"
    }
  };

  /* ---------- v2 문구 (ko·en·th·vi 확정 · 나머지 8개 언어는 기존 2,000P 문구 유지) ---------- */
  T.sub = {
    ko: "친구가 내 링크로 첫 주문(15,000원 이상)하면 나도 2,000P · 친구도 2,000P",
    en: "When a friend makes their first order (15,000 KRW+) from your link, you get 2,000P · they get 2,000P too",
    th: "เมื่อเพื่อนสั่งซื้อครั้งแรก (15,000 วอนขึ้นไป) จากลิงก์ของคุณ คุณได้ 2,000P · เพื่อนก็ได้ 2,000P",
    vi: "Bạn bè đặt đơn đầu tiên (từ 15.000 KRW) qua liên kết của bạn — bạn nhận 2,000P · bạn ấy cũng nhận 2,000P"
  };
  /* v3: 조건 한 줄 안내 (짧게 · "1명당 1회" 는 v2 말쓰임 그대로) */
  T.note = {
    ko: "첫 주문 15,000원 이상 · 링크 30일 · 친구 1명당 1회 · 현금 환불 불가",
    en: "First order 15,000 KRW+ · link valid 30 days · once per friend · no cash refund",
    th: "สั่งซื้อครั้งแรก 15,000 วอนขึ้นไป · ลิงก์ใช้ได้ 30 วัน · 1 เพื่อน 1 ครั้ง · ไม่คืนเป็นเงินสด",
    vi: "Đơn đầu tiên từ 15.000 KRW · liên kết 30 ngày · 1 lần mỗi bạn · không hoàn tiền mặt"
  };
  T.welcome = {
    ko: "🎁 친구 초대로 오셨어요! 첫 주문(15,000원 이상)하면 나도 2,000P · 친구도 2,000P",
    en: "🎁 You're here by a friend's invite! First order (15,000 KRW+) → you get 2,000P · your friend gets 2,000P",
    th: "🎁 คุณมาด้วยคำเชิญจากเพื่อน! สั่งซื้อครั้งแรก (15,000 วอนขึ้นไป) รับ 2,000P · คนที่ชวนก็ได้ 2,000P",
    vi: "🎁 Bạn đến từ lời mời của bạn bè! Đơn đầu tiên (từ 15.000 KRW) — bạn nhận 2,000P · người mời cũng nhận 2,000P"
  };
  T.welcomeSub = {
    ko: "초대 코드: {code} · 링크 연 날부터 30일 안 · 현금 환불 불가",
    en: "Invite code: {code} · valid for 30 days from opening the link · No cash refund",
    th: "รหัสเชิญ: {code} · ใช้ได้ภายใน 30 วันนับจากวันที่เปิดลิงก์ · ไม่คืนเป็นเงินสด",
    vi: "Mã mời: {code} · hiệu lực 30 ngày kể từ ngày mở liên kết · Không hoàn tiền mặt"
  };
  T.memberLabel = {
    ko: "내 회원 전화번호 또는 이메일", en: "My member phone or email",
    th: "เบอร์โทรหรืออีเมลสมาชิกของฉัน", vi: "SĐT hoặc email thành viên của tôi"
  };
  T.memberPh = { ko: "예) 010-1234-5678 / name@example.com", en: "e.g. 010-1234-5678 / name@example.com",
    th: "เช่น 010-1234-5678 / name@example.com", vi: "vd: 010-1234-5678 / name@example.com" };
  T.memberNote = {
    ko: "충전 머니 회원(전화번호·이메일)만 초대 코드를 받을 수 있어요.",
    en: "Only top-up wallet members (phone or email) can get an invite code.",
    th: "สมาชิกกระเป๋าเงิน (เบอร์โทรหรืออีเมล) เท่านั้นที่รับรหัสเชิญได้",
    vi: "Chỉ thành viên ví (SĐT hoặc email) mới nhận được mã mời."
  };
  T.memberBtn = { ko: "초대 코드 받기", en: "Get my invite code", th: "รับรหัสเชิญ", vi: "Lấy mã mời" };
  T.myCodeLabel = { ko: "내 초대 코드", en: "My invite code", th: "รหัสเชิญของฉัน", vi: "Mã mời của tôi" };
  T.loading = { ko: "확인 중…", en: "Checking…", th: "กำลังตรวจสอบ…", vi: "Đang kiểm tra…" };
  T.errNotMember = {
    ko: "이 번호·이메일로는 충전 머니 회원을 찾을 수 없어요. 먼저 충전 머니를 충전해 주세요.",
    en: "No top-up wallet member found for this phone/email. Please top up first.",
    th: "ไม่พบสมาชิกกระเป๋าเงินสำหรับเบอร์/อีเมลนี้ กรุณาเติมเงินก่อน",
    vi: "Không tìm thấy thành viên ví cho số/email này. Vui lòng nạp tiền trước."
  };
  T.errNet = { ko: "잠시 뒤 다시 시도해 주세요.", en: "Please try again in a moment.",
    th: "กรุณาลองใหม่อีกครั้งในอีกสักครู่", vi: "Vui lòng thử lại sau ít phút." };
  T.needCode = { ko: "먼저 내 초대 코드를 받아 주세요.", en: "Please get your invite code first.",
    th: "กรุณารับรหัสเชิญของคุณก่อน", vi: "Vui lòng lấy mã mời của bạn trước." };

  /* ---------- v3 (2026-12-26b) 눈에 띄게 보완 — 복사 2개 · 공유 3개 · 배너 · 조건 한 줄 ---------- */
  T.btnCopyCode = { ko: "📋 코드 복사", en: "📋 Copy code", th: "📋 คัดลอกโค้ด", vi: "📋 Sao chép mã" };
  T.btnCopyLink = { ko: "🔗 링크 복사", en: "🔗 Copy link", th: "🔗 คัดลอกลิงก์", vi: "🔗 Sao chép liên kết" };
  T.btnSmsShort = { ko: "📩 문자", en: "📩 SMS", th: "📩 SMS", vi: "📩 SMS" };
  T.copiedCode = { ko: "코드를 복사했어요!", en: "Code copied!", th: "คัดลอกโค้ดแล้ว!", vi: "Đã sao chép mã!" };
  T.copiedLink = { ko: "링크를 복사했어요!", en: "Link copied!", th: "คัดลอกลิงก์แล้ว!", vi: "Đã sao chép liên kết!" };
  T.moreMsg = { ko: "초대 메시지 · 내 초대 링크 보기", en: "Show invite message · link", th: "ดูข้อความเชิญ · ลิงก์เชิญ", vi: "Xem tin nhắn mời · liên kết mời" };
  T.promoTitle = { ko: "친구 초대하면 나도 2,000P · 친구도 2,000P",
    en: "Invite a friend: you get 2,000P, they get 2,000P",
    th: "ชวนเพื่อน: คุณได้ 2,000P · เพื่อนก็ได้ 2,000P",
    vi: "Mời bạn bè: bạn nhận 2,000P · bạn ấy cũng nhận 2,000P" };
  T.promoSub = { ko: "친구가 내 링크로 첫 주문(15,000원 이상)하면 둘 다 2,000P",
    en: "Friend's first order (15,000 KRW+) through your link — both get 2,000P",
    th: "เพื่อนสั่งซื้อครั้งแรก (15,000 วอนขึ้นไป) ผ่านลิงก์ของคุณ — ได้ทั้งคู่ 2,000P",
    vi: "Bạn bè đặt đơn đầu tiên (từ 15.000 KRW) qua liên kết của bạn — cả hai nhận 2,000P" };
  T.promoBtn = { ko: "🎁 초대 코드 받기 →", en: "🎁 Get my invite code →", th: "🎁 รับรหัสเชิญ →", vi: "🎁 Lấy mã mời →" };
  T.promoGo = { ko: "초대 →", en: "Invite →", th: "ชวน →", vi: "Mời →" };
  T.promoAria = { ko: "친구 초대하기 열기", en: "Open friend invite", th: "เปิดหน้าชวนเพื่อน", vi: "Mở mời bạn bè" };

  /* ---------- invite message templates (named / plain) ---------- */
  var MSG = {
    ko: { named: "🎁 월드피플 초대장\n{name}님이 초대했어요!\n친구가 첫 주문하면 나도 2,000P · 친구도 2,000P\n👉 {link}",
          plain: "🎁 월드피플 초대장\n친구가 첫 주문하면 나도 2,000P · 친구도 2,000P\n👉 {link}" },
    en: { named: "🎁 You're invited to WorldPeople!\n{name} invited you.\nPlace your first order — you get 2,000P and {name} gets 2,000P too!\n👉 {link}",
          plain: "🎁 You're invited to WorldPeople!\nPlace your first order — you get 2,000P and your friend gets 2,000P too!\n👉 {link}" },
    th: { named: "🎁 คำเชิญจาก WorldPeople\n{name} เชิญคุณ!\nสั่งซื้อครั้งแรก คุณได้ 2,000P และคนที่ชวนก็ได้ 2,000P\n👉 {link}",
          plain: "🎁 คำเชิญจาก WorldPeople\nสั่งซื้อครั้งแรก คุณได้ 2,000P และคนที่ชวนก็ได้ 2,000P\n👉 {link}" },
    vi: { named: "🎁 Lời mời từ WorldPeople!\n{name} đã mời bạn.\nĐơn hàng đầu tiên — bạn nhận 2,000P, người mời cũng nhận 2,000P!\n👉 {link}",
          plain: "🎁 Lời mời từ WorldPeople!\nĐơn hàng đầu tiên — bạn nhận 2,000P, người mời cũng nhận 2,000P!\n👉 {link}" },
    id: { named: "🎁 Undangan ke WorldPeople!\n{name} mengundang Anda.\nPesanan pertama — Anda dapat 2.000P, yang mengundang juga dapat 2.000P!\n👉 {link}",
          plain: "🎁 Undangan ke WorldPeople!\nPesanan pertama — Anda dapat 2.000P, yang mengundang juga dapat 2.000P!\n👉 {link}" },
    km: { named: "🎁 ការអញ្ជើញពី WorldPeople!\n{name} បានអញ្ជើញអ្នក។\nការបញ្ជាទិញដំបូង — អ្នកទទួលបាន 2,000P ហើយអ្នកដែលបានអញ្ជើញក៏ទទួលបាន 2,000P ដែរ!\n👉 {link}",
          plain: "🎁 ការអញ្ជើញពី WorldPeople!\nការបញ្ជាទិញដំបូង — អ្នកទទួលបាន 2,000P ហើយអ្នកដែលបានអញ្ជើញក៏ទទួលបាន 2,000P ដែរ!\n👉 {link}" },
    my: { named: "🎁 WorldPeople ဖိတ်ကြားလွှာ!\n{name} က သင့်ကို ဖိတ်ခေါ်ထားပါသည်။\nပထမဆုံး အမှာတွင် သင် 2,000P ရမည်၊ ဖိတ်သူလည်း 2,000P ရမည်!\n👉 {link}",
          plain: "🎁 WorldPeople ဖိတ်ကြားလွှာ!\nပထမဆုံး အမှာတွင် သင် 2,000P ရမည်၊ ဖိတ်သူလည်း 2,000P ရမည်!\n👉 {link}" },
    lo: { named: "🎁 ຄຳເຊີນຈາກ WorldPeople!\n{name} ໄດ້ເຊີນທ່ານ.\nສັ່ງຊື້ຄັ້ງທຳອິດ — ທ່ານໄດ້ 2,000P ແລະ ຜູ້ເຊີນກໍໄດ້ 2,000P ນຳ!\n👉 {link}",
          plain: "🎁 ຄຳເຊີນຈາກ WorldPeople!\nສັ່ງຊື້ຄັ້ງທຳອິດ — ທ່ານໄດ້ 2,000P ແລະ ຜູ້ເຊີນກໍໄດ້ 2,000P ນຳ!\n👉 {link}" },
    si: { named: "🎁 WorldPeople ආරාධනයක්!\n{name} ඔබට ආරාධනා කළා.\nපළමු ඇණවුම — ඔබට 2,000P, ඇරයුම් කළ අයටත් 2,000P!\n👉 {link}",
          plain: "🎁 WorldPeople ආරාධනයක්!\nපළමු ඇණවුම — ඔබට 2,000P, ඇරයුම් කළ අයටත් 2,000P!\n👉 {link}" },
    hi: { named: "🎁 WorldPeople से निमंत्रण!\n{name} ने आपको आमंत्रित किया है।\nपहले ऑर्डर पर आपको 2,000P और आमंत्रित करने वाले को भी 2,000P!\n👉 {link}",
          plain: "🎁 WorldPeople से निमंत्रण!\nपहले ऑर्डर पर आपको 2,000P और आमंत्रित करने वाले को भी 2,000P!\n👉 {link}" },
    uz: { named: "🎁 WorldPeople taklifnomasi!\n{name} sizni taklif qildi.\nBirinchi buyurtmada sizga ham, taklif qilgan do'stingizga ham 2 000P!\n👉 {link}",
          plain: "🎁 WorldPeople taklifnomasi!\nBirinchi buyurtmada sizga ham, taklif qilgan do'stingizga ham 2 000P!\n👉 {link}" },
    ru: { named: "🎁 Приглашение от WorldPeople!\n{name} приглашает вас.\nЗа первый заказ — вам 2 000P и пригласившему тоже 2 000P!\n👉 {link}",
          plain: "🎁 Приглашение от WorldPeople!\nЗа первый заказ — вам 2 000P и пригласившему тоже 2 000P!\n👉 {link}" }
  };

  /* ---------- v2 초대 메시지 (ko·en·th·vi) ---------- */
  MSG.ko = { named: "🎁 월드피플 초대장\n{name}님이 초대했어요!\n친구가 첫 주문(15,000원 이상)하면 나도 2,000P · 친구도 2,000P\n👉 {link}",
             plain: "🎁 월드피플 초대장\n친구가 첫 주문(15,000원 이상)하면 나도 2,000P · 친구도 2,000P\n👉 {link}" };
  MSG.en = { named: "🎁 You're invited to WorldPeople!\n{name} invited you.\nFirst order of 15,000 KRW or more — you get 2,000P and {name} gets 2,000P too!\n👉 {link}",
             plain: "🎁 You're invited to WorldPeople!\nFirst order of 15,000 KRW or more — you get 2,000P and your friend gets 2,000P too!\n👉 {link}" };
  MSG.th = { named: "🎁 คำเชิญจาก WorldPeople\n{name} เชิญคุณ!\nสั่งซื้อครั้งแรก 15,000 วอนขึ้นไป — คุณได้ 2,000P และคนที่ชวนก็ได้ 2,000P\n👉 {link}",
             plain: "🎁 คำเชิญจาก WorldPeople\nสั่งซื้อครั้งแรก 15,000 วอนขึ้นไป — คุณได้ 2,000P และคนที่ชวนก็ได้ 2,000P\n👉 {link}" };
  MSG.vi = { named: "🎁 Lời mời từ WorldPeople!\n{name} đã mời bạn.\nĐơn đầu tiên từ 15.000 KRW — bạn nhận 2,000P, người mời cũng nhận 2,000P!\n👉 {link}",
             plain: "🎁 Lời mời từ WorldPeople!\nĐơn đầu tiên từ 15.000 KRW — bạn nhận 2,000P, người mời cũng nhận 2,000P!\n👉 {link}" };

  /* ---------- language ---------- */
  var lang = "ko";
  function norm(v) {
    if (!v) return "";
    var c = String(v).toLowerCase().replace(/_/g, "-").split("-")[0];
    return MAP[c] || "";
  }
  function detect() {
    var q = norm(new URLSearchParams(location.search).get("lang"));
    if (q) return q;
    var b = document.body;
    if (b) {
      var dl = norm(b.getAttribute("data-store-lang"));
      if (dl) return dl;
      var mm = (" " + (b.className || "") + " ").match(/\s(?:hx|lang)-([a-z]{2})\s/);
      if (mm && MAP[mm[1]]) return MAP[mm[1]];
    }
    var h = norm(document.documentElement.getAttribute("lang"));
    if (h) return h;
    var saved = "";
    try { saved = norm(localStorage.getItem("wp-lang")); } catch (e) {}
    if (saved) return saved;
    var prefs = [];
    try {
      if (navigator.languages && navigator.languages.length) prefs = navigator.languages;
      else if (navigator.language) prefs = [navigator.language];
    } catch (e) {}
    for (var i = 0; i < prefs.length; i++) { var p = norm(prefs[i]); if (p) return p; }
    return "en";
  }
  function t(key) {
    var row = T[key];
    if (!row) return "";
    return row[lang] != null ? row[lang] : (row.en || row.ko || "");
  }

  /* ---------- referral code (from ?ref= / stored) ---------- */
  function sanitizeRef(raw) {
    var s = String(raw == null ? "" : raw).replace(/[\u0000-\u001f<>"'`]/g, "").replace(/\s+/g, " ").trim();
    return s.slice(0, 40);
  }
  function codeFromInput(raw) {
    var s = sanitizeRef(raw);
    if (!s) return "";
    if (/^[\d\s\-+().]+$/.test(s)) {
      var d = s.replace(/\D/g, "");
      return d ? d.slice(-4) : "";
    }
    return s.slice(0, 24);
  }
  function getParam(name) {
    try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; }
  }
  function readStoredRef() {
    try {
      var j = JSON.parse(localStorage.getItem(K_REF) || "null");
      return j && j.code ? j : null;
    } catch (e) { return null; }
  }
  function saveRef(code) {
    try { localStorage.setItem(K_REF, JSON.stringify({ code: code, at: Date.now() })); } catch (e) {}
  }
  var refStored = readStoredRef();
  var welcomeCode = "";

  (function captureRef() {
    var q = getParam("ref");
    var code = q ? sanitizeRef(q).toUpperCase() : "";
    /* v2: 회원별 코드 WP-XXXXXX 형식만 기록한다 (옛 ?ref=이름·끝4자리 링크는 무시) */
    if (code && CODE_RE.test(code)) {
      saveRef(code);
      refStored = readStoredRef();
      welcomeCode = code;
    }
  })();

  function storedRefCode() {
    var r = readStoredRef();
    if (!r || !r.code || !CODE_RE.test(String(r.code).toUpperCase())) return "";
    if (r.at && (Date.now() - Number(r.at)) > REF_MS) return "";   /* v2: 30일 지난 초대는 무시 */
    return String(r.code).toUpperCase();
  }
  function storedRefAt() {
    var r = readStoredRef();
    return (r && r.at) ? Number(r.at) : 0;
  }

  /* ---------- attach referral to orders / inquiries ---------- */
  var origFetch = null;
  function refLine(code) {
    return "■ 추천인(친구 초대 코드): " + code;
  }
  function attachRefJson(obj, code) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
    var changed = false;
    if (!obj.referral_code) { obj.referral_code = code; changed = true; }
    if (!obj.referral_at) { obj.referral_at = storedRefAt(); changed = true; }
    if (typeof obj.message === "string" && obj.message.indexOf(code) < 0) obj.message = obj.message + "\n\n" + refLine(code);
    return changed;
  }
  function wrapFetch() {
    if (origFetch || typeof window.fetch !== "function") return;
    origFetch = window.fetch;
    window.fetch = function (input, init) {
      try {
        var url = typeof input === "string" ? input : (input && input.url) || "";
        var isForm = /formsubmit\.co/i.test(url);
        var isGas = url.indexOf(GAS_URL) === 0;
        if ((isForm || isGas) && init && String(init.method || "GET").toUpperCase() === "POST") {
          var code = storedRefCode();
          if (code) {
            var body = init.body;
            var hdr = init.headers || {};
            var ct = "";
            try {
              if (typeof hdr.get === "function") ct = hdr.get("Content-Type") || hdr.get("content-type") || "";
              else ct = hdr["Content-Type"] || hdr["content-type"] || "";
            } catch (e) {}
            /* GAS 웹훅은 Content-Type 없이 JSON 문자열(text/plain)로 보낸다 → 문자열이면 JSON 으로 본다 */
            if (typeof body === "string" && (isGas ? /^\s*\{/.test(body) : /json/i.test(ct))) {
              var obj = JSON.parse(body);
              if (obj && typeof obj === "object" && !Array.isArray(obj)) {
                var isWallet = String(obj.action || "").indexOf("wallet_") === 0;
                if (!isWallet && attachRefJson(obj, code)) init = Object.assign({}, init, { body: JSON.stringify(obj) });
              }
            } else if (typeof FormData !== "undefined" && body instanceof FormData) {
              try { if (!body.get("referral_code")) { body.append("referral_code", code); body.append("referral_at", String(storedRefAt())); } } catch (e) {}
            }
          }
        }
      } catch (e) {}
      return origFetch.call(this, input, init);
    };
  }
  /* v2: 스토어 사진 주문처럼 숨은 iframe <form action="formsubmit.co"> 로 보내는 경우에도 코드를 붙인다 */
  function wrapFormSubmit() {
    try {
      if (!window.HTMLFormElement || !HTMLFormElement.prototype || !HTMLFormElement.prototype.submit || HTMLFormElement.prototype.__wpifWrapped) return;
      var nativeSubmit = HTMLFormElement.prototype.submit;
      HTMLFormElement.prototype.submit = function () {
        try {
          var form = this;
          var action = form.getAttribute("action") || "";
          var code = storedRefCode();
          if (code && /formsubmit\.co/i.test(action)) {
            function addHidden(nm, val) {
              var inp = form.querySelector('input[type="hidden"][name="' + nm + '"]');
              if (!inp) { inp = document.createElement("input"); inp.type = "hidden"; inp.name = nm; form.appendChild(inp); }
              inp.value = String(val);
            }
            addHidden("referral_code", code);
            addHidden("referral_at", storedRefAt());
          }
        } catch (e) {}
        return nativeSubmit.apply(this, arguments);
      };
      HTMLFormElement.prototype.__wpifWrapped = true;
    } catch (e) {}
  }
  function wrapInquiryMailto() {
    var W = window.WPInquiry;
    if (!W || typeof W.mailto !== "function" || W.__wpifWrapped) return;
    var prev = W.mailto;
    W.mailto = function (f) {
      try {
        var code = storedRefCode();
        if (code && f && typeof f === "object") {
          var msg = String(f.message || "");
          if (msg.indexOf(code) < 0) msg = msg + "\n\n" + refLine(code);
          f = Object.assign({}, f, { message: msg });
        }
      } catch (e) {}
      return prev.call(W, f);
    };
    W.__wpifWrapped = true;
  }

  /* ---------- state / DOM ---------- */
  var els = null;
  var lastFocus = null;
  var toastTimer = 0;
  var lastSmsUrl = "";
  var placeQueued = false;
  var curLift = 0;

  /* ---------- injected styles ---------- */
  var FONT = "\"Manrope\",\"Noto Sans KR\",\"Noto Sans Thai\",\"Noto Sans Lao\",\"Noto Sans Khmer\",\"Noto Sans Myanmar\",\"Noto Sans Sinhala\",\"Noto Sans Devanagari\",system-ui,sans-serif";
  var CSS = ""
    + ".wpif-chip{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px) + var(--wpif-lift,0px));z-index:2147482950;"
    + "display:inline-flex;align-items:center;gap:8px;max-width:46vw;min-height:46px;margin:0;padding:11px 16px 11px 13px;border:0;border-radius:999px;"
    + "background:linear-gradient(135deg,#D8FA70 0%,#C9F24D 58%,#B5E43A 100%);color:#121615;"
    + "font:800 14.5px/1.15 " + FONT + ";letter-spacing:-.01em;"
    + "box-shadow:0 14px 28px -14px rgba(18,22,21,.6),inset 0 0 0 1px rgba(18,22,21,.10);cursor:pointer;box-sizing:border-box;"
    + "-webkit-tap-highlight-color:transparent;transition:transform .15s,box-shadow .15s}"
    + ".wpif-chip:hover{transform:translateY(-2px);box-shadow:0 18px 32px -16px rgba(18,22,21,.65),inset 0 0 0 1px rgba(18,22,21,.10)}"
    + ".wpif-chip:focus-visible{outline:3px solid #121615;outline-offset:3px}"
    + ".wpif-chip[hidden]{display:none!important}"
    + ".wpif-chip-t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    /* sheet */
    + ".wpif-veil{position:fixed;inset:0;z-index:2147483600;background:rgba(12,16,15,.55);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);"
    + "display:flex;align-items:flex-end;justify-content:center;opacity:0;pointer-events:none;transition:opacity .2s;"
    + "font-family:" + FONT + ";color:#121615;box-sizing:border-box}"
    + ".wpif-veil *, .wpif-veil *::before, .wpif-veil *::after{box-sizing:border-box}"
    + ".wpif-veil[data-open=\"1\"]{opacity:1;pointer-events:auto}"
    + "@media (min-width:641px){.wpif-veil{align-items:center;padding:24px}}"
    + ".wpif-sheet{width:100%;max-width:480px;max-height:92vh;max-height:92dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#fff;border:1px solid #DDE2E0;"
    + "border-radius:24px;box-shadow:0 40px 90px -30px rgba(12,18,16,.55);transform:translateY(18px);transition:transform .22s;outline:none;margin:0}"
    + ".wpif-veil[data-open=\"1\"] .wpif-sheet{transform:none}"
    + "@media (max-width:640px){.wpif-sheet{border-radius:24px 24px 0 0}}"
    + ".wpif-hd{display:flex;align-items:center;gap:11px;padding:18px 14px 0 20px}"
    + ".wpif-hd h2{margin:0;font-size:19px;line-height:1.3;font-weight:800;letter-spacing:-.02em;flex:1;min-width:0;overflow-wrap:anywhere}"
    + ".wpif-sheet h2::before,.wpif-sheet h2::after{display:none!important;content:none!important}"
    + ".wpif-x{flex:none;width:40px;height:40px;border-radius:50%;border:1px solid #DDE2E0;background:#fff;color:#4B5551;font-size:20px;line-height:1;"
    + "cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;-webkit-tap-highlight-color:transparent}"
    + ".wpif-x:hover{background:#F4F6F4}"
    + ".wpif-sub{margin:12px 20px 0;font-size:15px;line-height:1.5;font-weight:800;color:#121615;overflow-wrap:anywhere}"
    + ".wpif-note{margin:6px 20px 0;font-size:12px;line-height:1.55;color:#57605D;overflow-wrap:anywhere}"
    + ".wpif-body{padding:14px 20px 20px}"
    + ".wpif-f{display:flex;flex-direction:column;gap:5px;margin:0 0 11px}"
    + ".wpif-f>span{font-size:12.5px;font-weight:800;letter-spacing:.01em;color:#333B39;line-height:1.4}"
    + ".wpif-f input,.wpif-f textarea{font-family:inherit;font-size:16px;color:#121615;background:#fff;border:1px solid #DDE2E0;border-radius:13px;"
    + "padding:11px 13px;width:100%;min-height:48px;outline:none;margin:0}"
    + ".wpif-f textarea{min-height:106px;resize:none;line-height:1.55;font-size:13.5px}"
    + ".wpif-f input:focus,.wpif-f textarea:focus{border-color:#121615;box-shadow:0 0 0 2px rgba(28,35,33,.14)}"
    + ".wpif-f input[readonly],.wpif-f textarea[readonly]{background:#F4F6F4;color:#333B39}"
    + ".wpif-f input:disabled,.wpif-f textarea:disabled{background:#F4F6F4;color:#9AA39F}"
    + ".wpif-btn:disabled{opacity:.45;cursor:not-allowed}"
    + ".wpif-note2{margin:0 0 8px;font-size:11.5px;line-height:1.5;color:#57605D}"
    + ".wpif-err{margin:0 0 8px;font-size:12.5px;line-height:1.5;font-weight:700;color:#B3261E}"
    + ".wpif-mycode{margin:0 0 10px;padding:10px 13px;border-radius:13px;background:#F4FAD8;border:1px solid #C9F24D;font-size:14px;font-weight:800;color:#121615;letter-spacing:.02em}"
    + ".wpif-me{margin:0 0 4px;padding:0 0 12px;border-bottom:1px dashed #DDE2E0}"
    + ".wpif-f input[readonly]{font-size:12.5px;font-weight:700}"
    + ".wpif-btns{display:flex;flex-direction:column;gap:8px;margin-top:14px}"
    + ".wpif-btn{display:inline-flex;align-items:center;justify-content:center;width:100%;min-height:52px;border-radius:999px;border:0;padding:13px 18px;margin:0;"
    + "font-family:inherit;font-weight:800;font-size:15.5px;line-height:1.25;cursor:pointer;-webkit-tap-highlight-color:transparent;text-align:center;transition:background .15s,transform .1s}"
    + ".wpif-btn.p{background:#1C2321;color:#C9F24D;box-shadow:0 14px 26px -16px rgba(12,18,16,.7)}"
    + ".wpif-btn.p:hover{background:#0E1211}"
    + ".wpif-btn.s{background:#C9F24D;color:#121615;box-shadow:0 12px 22px -16px rgba(18,22,21,.5);border:1px solid rgba(18,22,21,.12)}"
    + ".wpif-btn.s:hover{background:#BCE63C}"
    + ".wpif-btn.g{background:#fff;color:#121615;border:1px solid #DDE2E0}"
    + ".wpif-btn.g:hover{background:#F4F6F4}"
    + ".wpif-btn:active{transform:scale(.99)}"
    + ".wpif-btn:focus-visible{outline:3px solid #121615;outline-offset:2px}"
    /* top toast (welcome + copy feedback) */
    + ".wpif-toast{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translate(-50%,-14px);z-index:2147483700;"
    + "width:max-content;max-width:min(430px,calc(100vw - 20px));background:#181a17;color:#c8f542;border-radius:16px;padding:11px 16px;"
    + "box-shadow:0 20px 40px -18px rgba(12,18,16,.65);opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;"
    + "text-align:center;display:flex;flex-direction:column;gap:3px;cursor:pointer;font-family:" + FONT + "}"
    + ".wpif-toast[data-on=\"1\"]{opacity:1;transform:translate(-50%,0);pointer-events:auto}"
    + ".wpif-toast-t{font-size:13.5px;font-weight:800;line-height:1.4;overflow-wrap:anywhere}"
    + ".wpif-toast-s{font-size:11.5px;font-weight:600;line-height:1.45;color:#DDE9B8;overflow-wrap:anywhere}"
    + ".wpif-toast-s:empty{display:none}"
    + "body.wpif-lock{overflow:hidden}"
    /* ---- v3 (2026-12-26b) 눈에 띄게 보완 ---- */
    + ".wpif-promo-slot{margin:0}"
    + ".wpif-promo-home{margin:10px 12px 0}"
    + ".wpif-promo-community{margin:12px 0 0}"
    + ".wpif-promo-wallet{margin:14px 0 0}"
    + ".wpif-promo-order{margin:14px 0 0}"
    + ".wpif-pb{position:relative;display:flex;align-items:center;gap:11px;width:100%;margin:0;padding:11px 12px 11px 12px;border:0;border-radius:18px;cursor:pointer;text-align:left;"
    + "background:linear-gradient(135deg,#1C2321 0%,#101413 100%);color:#fff;box-shadow:0 16px 30px -18px rgba(18,22,21,.75);font-family:" + FONT + ";"
    + "-webkit-tap-highlight-color:transparent;transition:transform .1s}"
    + ".wpif-pb:active{transform:scale(.985)}"
    + ".wpif-pb:focus-visible{outline:3px solid #121615;outline-offset:3px}"
    + ".wpif-pb-ic{flex:none;width:44px;height:44px;border-radius:14px;background:#C9F24D;color:#121615;display:grid;place-items:center;font-size:24px;line-height:1}"
    + ".wpif-pb-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}"
    + ".wpif-pb-t{font-size:17.5px;line-height:1.22;font-weight:900;letter-spacing:-.02em;color:#C9F24D;overflow-wrap:anywhere}"
    + ".wpif-pb-s{font-size:12px;line-height:1.4;font-weight:700;color:#DDE9B8;overflow-wrap:anywhere}"
    + ".wpif-pb-go{flex:none;display:inline-flex;align-items:center;justify-content:center;min-height:38px;padding:0 12px;border-radius:999px;background:#C9F24D;color:#121615;font-size:14px;font-weight:900;white-space:nowrap}"
    /* 월렛 상단 · 주문 완료 큰 카드 */
    + ".wpif-pc{display:block;margin:0;padding:15px 15px 13px;border-radius:22px;background:linear-gradient(160deg,#F4FFD0 0%,#E4FA94 100%);border:2px solid #B5E43A;color:#121615;font-family:" + FONT + ";box-shadow:0 16px 30px -20px rgba(18,22,21,.45)}"
    + ".wpif-pc-h{display:flex;align-items:center;gap:9px;margin:0;font-size:20px;line-height:1.25;font-weight:900;letter-spacing:-.02em;overflow-wrap:anywhere}"
    + ".wpif-pc-ic{flex:none;font-size:27px;line-height:1}"
    + ".wpif-pc-s{margin:8px 0 0;font-size:15px;line-height:1.45;font-weight:800;color:#1C2321;overflow-wrap:anywhere}"
    + ".wpif-pc-c{margin:6px 0 0;font-size:12.5px;line-height:1.5;font-weight:700;color:#3B4A22;overflow-wrap:anywhere}"
    + ".wpif-pc-btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:58px;margin:12px 0 0;border:0;border-radius:999px;background:#1C2321;color:#C9F24D;font-family:inherit;font-size:19px;font-weight:900;letter-spacing:-.01em;cursor:pointer;box-shadow:0 14px 26px -16px rgba(12,18,16,.7);-webkit-tap-highlight-color:transparent}"
    + ".wpif-pc-btn:active{transform:scale(.99)}"
    /* 시트 v3 — 코드 크게 · 복사 2개 · 공유 3개 */
    + ".wpif-btn-big{min-height:62px;font-size:19.5px}"
    + ".wpif-code{margin:2px 0 0;padding:13px 14px 12px;border-radius:18px;background:#F4FFD0;border:2px solid #B5E43A;text-align:center}"
    + ".wpif-code-l{display:block;font-size:13px;font-weight:800;color:#3B4A22;letter-spacing:.02em}"
    + ".wpif-code-v{display:block;margin-top:2px;font-size:38px;line-height:1.12;font-weight:900;letter-spacing:.05em;color:#121615;word-break:break-all}"
    + ".wpif-code-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:9px 0 0}"
    + ".wpif-cbtn{display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:14px;border:1.5px solid #121615;background:#fff;color:#121615;font-family:inherit;font-size:16px;font-weight:900;cursor:pointer;padding:6px 8px;-webkit-tap-highlight-color:transparent}"
    + ".wpif-cbtn:active{background:#F4F6F4}"
    + ".wpif-cbtn:disabled{opacity:.45}"
    + ".wpif-share2{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:8px 0 0}"
    + ".wpif-sh{display:flex;align-items:center;justify-content:center;min-height:54px;border-radius:14px;border:0;font-family:inherit;font-size:15px;font-weight:900;cursor:pointer;padding:4px;-webkit-tap-highlight-color:transparent}"
    + ".wpif-sh:disabled{opacity:.45}"
    + ".wpif-sh-wa{background:#25D366;color:#05301A}"
    + ".wpif-sh-line{background:#06C755;color:#fff}"
    + ".wpif-sh-sms{background:#fff;border:1.5px solid #DDE2E0;color:#121615}"
    + ".wpif-phonef{margin:12px 0 0}"
    /* v3: 홈페이지들의 전역 details{...} 카드 스타일을 덮어쓴다 */
    + ".wpif-me{border-bottom:0!important;padding-bottom:0!important;margin-bottom:0!important}"
    + ".wpif-more{display:block;margin:14px 0 0!important;padding:10px 0 0!important;border:0!important;border-top:1px dashed #DDE2E0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}"
    + ".wpif-more summary{display:block!important;cursor:pointer;font-size:13.5px;font-weight:800;color:#333B39;list-style:none;padding:0!important;margin:0!important}"
    + ".wpif-more summary::-webkit-details-marker{display:none}"
    + ".wpif-more summary::before{content:'▸';display:inline-block;margin-right:5px}"
    + ".wpif-more[open] summary::before{content:'▾'}"
    + ".wpif-more .wpif-f{margin-top:10px}"
    + "@media (max-width:360px){.wpif-code-v{font-size:32px}.wpif-pb-t{font-size:16px}}"
    + "@media (prefers-reduced-motion:reduce){.wpif-veil,.wpif-sheet,.wpif-chip,.wpif-toast,.wpif-btn,.wpif-pb,.wpif-pc-btn{transition:none!important}}";

  function ensureStyle() {
    if (document.getElementById("wpif-css")) return;
    var st = document.createElement("style");
    st.id = "wpif-css";
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- build ---------- */
  function build() {
    if (els) return;
    ensureStyle();

    var chip = document.createElement("button");
    chip.type = "button";
    chip.className = "wpif-chip";
    chip.id = "wpif-chip";
    chip.setAttribute("aria-haspopup", "dialog");
    chip.setAttribute("aria-controls", "wpif-sheet");
    chip.innerHTML = '<span class="wpif-chip-t" id="wpif-chip-t"></span>';

    var veil = document.createElement("div");
    veil.className = "wpif-veil";
    veil.id = "wpif-veil";
    veil.setAttribute("data-open", "0");
    veil.setAttribute("aria-hidden", "true");
    veil.innerHTML =
      '<div class="wpif-sheet" id="wpif-sheet" role="dialog" aria-modal="true" aria-labelledby="wpif-title" tabindex="-1">' +
        '<div class="wpif-hd">' +
          '<h2 id="wpif-title"></h2>' +
          '<button type="button" class="wpif-x" id="wpif-x" aria-label="">&#215;</button>' +
        '</div>' +
        '<p class="wpif-sub" id="wpif-sub"></p>' +
        '<p class="wpif-note" id="wpif-note"></p>' +
        '<div class="wpif-body">' +
          '<div class="wpif-me" id="wpif-me">' +
            '<label class="wpif-f" for="wpif-member"><span id="wpif-l-member"></span>' +
              '<input id="wpif-member" name="invite-member" type="text" maxlength="60" autocomplete="username" autocapitalize="off" spellcheck="false"></label>' +
            '<p class="wpif-note2" id="wpif-member-note"></p>' +
            '<p class="wpif-err" id="wpif-member-err" role="alert" hidden></p>' +
            '<button type="button" class="wpif-btn s wpif-btn-big" id="wpif-getcode"></button>' +
          '</div>' +
          '<div class="wpif-has" id="wpif-has" hidden>' +
            '<div class="wpif-code" id="wpif-mycode" hidden></div>' +
            '<div class="wpif-code-btns">' +
              '<button type="button" class="wpif-cbtn" id="wpif-copycode"></button>' +
              '<button type="button" class="wpif-cbtn" id="wpif-copylink"></button>' +
            '</div>' +
            '<div class="wpif-btns">' +
              '<button type="button" class="wpif-btn p" id="wpif-share"></button>' +
              '<button type="button" class="wpif-btn g" id="wpif-copy"></button>' +
            '</div>' +
            '<div class="wpif-share2">' +
              '<button type="button" class="wpif-sh wpif-sh-wa" id="wpif-wa">WhatsApp</button>' +
              '<button type="button" class="wpif-sh wpif-sh-line" id="wpif-line">LINE</button>' +
              '<button type="button" class="wpif-sh wpif-sh-sms" id="wpif-sms"></button>' +
            '</div>' +
            '<label class="wpif-f wpif-phonef" for="wpif-phone"><span id="wpif-l-phone"></span>' +
              '<input id="wpif-phone" name="invite-phone" type="tel" inputmode="tel" autocomplete="tel"></label>' +
            '<details class="wpif-more" id="wpif-more">' +
              '<summary id="wpif-more-s"></summary>' +
              '<label class="wpif-f" for="wpif-link"><span id="wpif-l-link"></span>' +
                '<input id="wpif-link" name="invite-link" type="text" readonly tabindex="0"></label>' +
              '<label class="wpif-f" for="wpif-msg"><span id="wpif-l-msg"></span>' +
                '<textarea id="wpif-msg" name="invite-msg" rows="4" readonly></textarea></label>' +
            '</details>' +
          '</div>' +
        '</div>' +
      '</div>';

    var toast = document.createElement("div");
    toast.className = "wpif-toast";
    toast.id = "wpif-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.setAttribute("data-on", "0");
    toast.setAttribute("data-kind", "plain");
    toast.innerHTML = '<strong class="wpif-toast-t" id="wpif-toast-t"></strong><span class="wpif-toast-s" id="wpif-toast-s"></span>';

    if (isFormPage()) chip.hidden = true;   /* hidden[hidden]{display:none!important} keeps it out of view, focus and layout */

    document.body.appendChild(chip);
    document.body.appendChild(veil);
    document.body.appendChild(toast);

    els = {
      chip: chip,
      chipT: chip.querySelector("#wpif-chip-t"),
      veil: veil,
      sheet: veil.querySelector("#wpif-sheet"),
      title: veil.querySelector("#wpif-title"),
      sub: veil.querySelector("#wpif-sub"),
      note: veil.querySelector("#wpif-note"),
      x: veil.querySelector("#wpif-x"),
      me: veil.querySelector("#wpif-me"),
      member: veil.querySelector("#wpif-member"),
      memberNote: veil.querySelector("#wpif-member-note"),
      memberErr: veil.querySelector("#wpif-member-err"),
      lMember: veil.querySelector("#wpif-l-member"),
      getcode: veil.querySelector("#wpif-getcode"),
      mycode: veil.querySelector("#wpif-mycode"),
      lLink: veil.querySelector("#wpif-l-link"),
      lMsg: veil.querySelector("#wpif-l-msg"),
      lPhone: veil.querySelector("#wpif-l-phone"),
      link: veil.querySelector("#wpif-link"),
      msg: veil.querySelector("#wpif-msg"),
      phone: veil.querySelector("#wpif-phone"),
      share: veil.querySelector("#wpif-share"),
      sms: veil.querySelector("#wpif-sms"),
      copy: veil.querySelector("#wpif-copy"),
      has: veil.querySelector("#wpif-has"),
      copycode: veil.querySelector("#wpif-copycode"),
      copylink: veil.querySelector("#wpif-copylink"),
      wa: veil.querySelector("#wpif-wa"),
      line: veil.querySelector("#wpif-line"),
      moreS: veil.querySelector("#wpif-more-s"),
      toast: toast,
      toastT: toast.querySelector("#wpif-toast-t"),
      toastS: toast.querySelector("#wpif-toast-s")
    };

    /* v2: 내 회원 번호·이메일 기억 + 저장된 내 초대 코드 불러오기 */
    try { els.member.value = localStorage.getItem(K_MEMBER) || ""; } catch (e) {}
    loadMyCode();

    chip.addEventListener("click", openModal);
    els.x.addEventListener("click", closeModal);
    veil.addEventListener("click", function (e) { if (e.target === veil) closeModal(); });
    els.getcode.addEventListener("click", fetchMyCode);
    els.member.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); fetchMyCode(); } });
    els.member.addEventListener("input", function () {
      try { localStorage.setItem(K_MEMBER, els.member.value.slice(0, 60)); } catch (e) {}
      els.memberErr.hidden = true;
    });
    els.link.addEventListener("focus", function () { try { els.link.select(); } catch (e) {} });
    els.msg.addEventListener("focus", function () { try { els.msg.setSelectionRange(0, els.msg.value.length); } catch (e) {} });
    els.share.addEventListener("click", onShare);
    els.sms.addEventListener("click", onSms);
    els.copy.addEventListener("click", onCopy);
    els.copycode.addEventListener("click", onCopyCode);
    els.copylink.addEventListener("click", onCopyLink);
    els.wa.addEventListener("click", onShareWa);
    els.line.addEventListener("click", onShareLine);
    toast.addEventListener("click", hideToast);

    document.addEventListener("keydown", function (e) {
      if (!els || els.veil.getAttribute("data-open") !== "1") return;
      if (e.key === "Escape" || e.key === "Esc") { closeModal(); return; }
      if (e.key === "Tab") {
        var f = [].slice.call(els.sheet.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"))
          .filter(function (n) { return !n.disabled && n.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- link + message (v2) ---------- */
  function loadMyCode() {
    try {
      var j = JSON.parse(localStorage.getItem(K_ME) || "null");
      if (j && j.code && CODE_RE.test(String(j.code).toUpperCase())) {
        myCode = String(j.code).toUpperCase();
        myName = String(j.name || "").slice(0, 24);
      }
    } catch (e) {}
  }
  function fetchMyCode() {
    if (!els || meBusy) return;
    var v = String(els.member.value || "").trim();
    if (!v) { try { els.member.focus(); } catch (e) {} return; }
    meBusy = true;
    els.getcode.disabled = true; els.getcode.textContent = t("loading");
    els.memberErr.hidden = true;
    try { localStorage.setItem(K_MEMBER, v.slice(0, 60)); } catch (e) {}
    var done = function () { meBusy = false; els.getcode.disabled = false; els.getcode.textContent = t("memberBtn"); };
    try {
      fetch(GAS_URL, { method: "POST", body: JSON.stringify({ token: GAS_TOKEN, action: "wallet_referral_code", phone: v, email: v, language: lang }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          done();
          if (j && j.ok && j.code && CODE_RE.test(String(j.code).toUpperCase())) {
            myCode = String(j.code).toUpperCase();
            myName = String(j.name || "").slice(0, 24);
            try { localStorage.setItem(K_ME, JSON.stringify({ code: myCode, name: myName, at: Date.now() })); } catch (e) {}
            els.memberErr.hidden = true;
            syncOutput();
          } else {
            els.memberErr.textContent = (j && j.error === "not_member") ? t("errNotMember") : t("errNet");
            els.memberErr.hidden = false;
          }
        })
        .catch(function () { done(); els.memberErr.textContent = t("errNet"); els.memberErr.hidden = false; });
    } catch (e) { done(); }
  }
  function buildLink(raw) {
    var code = (raw && CODE_RE.test(String(raw).toUpperCase())) ? String(raw).toUpperCase() : myCode;
    return code ? SITE + "?ref=" + encodeURIComponent(code) : SITE;
  }
  function buildMessage(raw, language) {
    var l = language || lang;
    var code = (raw && CODE_RE.test(String(raw).toUpperCase())) ? String(raw).toUpperCase() : myCode;
    var link = code ? SITE + "?ref=" + encodeURIComponent(code) : SITE;
    var row = MSG[l] || MSG.en;
    var tpl = (code && myName) ? row.named : row.plain;
    return tpl.replace(/\{name\}/g, myName || "").replace(/\{link\}/g, link);
  }
  function currentMsg() {
    return els ? els.msg.value : buildMessage("");
  }
  function autosizeMsg() {
    if (!els || !els.msg) return;
    var ta = els.msg;
    try {
      ta.style.height = "auto";
      var h = Math.max(106, Math.min(ta.scrollHeight + 2, 280));
      ta.style.height = h + "px";
    } catch (e) {}
  }
  /* v3: 초대 코드를 크게 — 라벨은 작게, 코드만 38px.
     textContent 는 v2 와 같은 "내 초대 코드: WP-XXXXXX" 로 남긴다 (기존 테스트·화면읽기 호환). */
  function paintCode() {
    if (!els) return;
    els.mycode.innerHTML = myCode
      ? ('<span class="wpif-code-l">' + t("myCodeLabel") + ': </span><span class="wpif-code-v">' + myCode + '</span>')
      : "";
  }
  function syncOutput() {
    if (!els) return;
    var has = !!myCode;
    els.me.hidden = has;
    els.has.hidden = !has;
    els.mycode.hidden = !has;
    paintCode();
    els.link.disabled = !has;
    els.msg.disabled = !has;
    els.share.disabled = !has;
    els.sms.disabled = !has;
    els.copy.disabled = !has;
    els.copycode.disabled = !has;
    els.copylink.disabled = !has;
    els.wa.disabled = !has;
    els.line.disabled = !has;
    var link = has ? buildLink() : "";
    var msg = has ? buildMessage() : "";
    if (els.link.value !== link) els.link.value = link;
    if (els.msg.value !== msg) els.msg.value = msg;
    autosizeMsg();
  }

  /* ---------- toast ---------- */
  function showToast(main, sub, kind, ms) {
    if (!els) return;
    els.toastT.textContent = main || "";
    els.toastS.textContent = sub || "";
    els.toast.setAttribute("data-kind", kind || "plain");
    els.toast.setAttribute("data-on", "1");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, ms || 2600);
  }
  function hideToast() {
    if (!els) return;
    clearTimeout(toastTimer);
    els.toast.setAttribute("data-on", "0");
  }

  /* ---------- copy / share / sms ---------- */
  function copyText(s) {
    return new Promise(function (resolve) {
      function legacy() {
        var ok = false;
        try {
          var ta = document.createElement("textarea");
          ta.value = s;
          ta.setAttribute("readonly", "");
          ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          try { ta.setSelectionRange(0, s.length); } catch (e) {}
          ok = !!document.execCommand("copy");
          document.body.removeChild(ta);
        } catch (e) { ok = false; }
        resolve(ok);
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        try {
          navigator.clipboard.writeText(s).then(function () { resolve(true); }, legacy);
          return;
        } catch (e) {}
      }
      legacy();
    });
  }
  function fallbackCopy() {
    copyText(currentMsg()).then(function (ok) {
      showToast(ok ? t("copied") : t("copyFail"), "", "plain", 2800);
    });
  }
  function onShare() {
    var msg = currentMsg();
    if (typeof navigator.share === "function") {
      var p;
      try { p = navigator.share({ title: t("chip"), text: msg }); }
      catch (e) { fallbackCopy(); return; }
      if (p && typeof p.then === "function") {
        p.then(function () { /* shared */ }, function (err) {
          if (err && err.name === "AbortError") return;      /* user closed the share sheet */
          fallbackCopy();
        });
      }
      return;
    }
    fallbackCopy();
  }
  function isIOS() {
    var ua = navigator.userAgent || "";
    return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function smsUrl() {
    var num = els ? String(els.phone.value || "").replace(/[^\d+]/g, "") : "";
    var enc = encodeURIComponent(currentMsg());
    if (!num) return "sms:?body=" + enc;
    /* Android / most: sms:<number>?body=…   iOS: sms:<number>&body=… (iOS wants &) */
    return "sms:" + num + (isIOS() ? "&" : "?") + "body=" + enc;
  }
  function launch(url, newTab) {
    try {
      var a = document.createElement("a");
      a.href = url;
      if (newTab) { a.target = "_blank"; a.rel = "noopener"; }   /* v3: wa.me · line.me https 링크 */
      a.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
      a.setAttribute("aria-hidden", "true");
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 800);
    } catch (e) {
      try { window.location.href = url; } catch (e2) {}
    }
  }
  function onSms() {
    lastSmsUrl = smsUrl();
    launch(lastSmsUrl);
  }
  function onCopy() {
    copyText(currentMsg()).then(function (ok) {
      showToast(ok ? t("copied") : t("copyFail"), "", "plain", 2800);
    });
  }
  /* v3: 코드 복사 · 링크 복사 · WhatsApp · LINE 바로 보내기 */
  function onCopyCode() {
    if (!myCode) { showToast(t("needCode"), "", "plain", 2400); return; }
    copyText(myCode).then(function (ok) { showToast(ok ? t("copiedCode") : t("copyFail"), "", "plain", 2600); });
  }
  function onCopyLink() {
    if (!myCode) { showToast(t("needCode"), "", "plain", 2400); return; }
    copyText(buildLink()).then(function (ok) { showToast(ok ? t("copiedLink") : t("copyFail"), "", "plain", 2600); });
  }
  function onShareWa() {
    if (!myCode) return;
    launch("https://wa.me/?text=" + encodeURIComponent(currentMsg()), true);
  }
  function onShareLine() {
    if (!myCode) return;
    launch("https://line.me/R/msg/text/?" + encodeURIComponent(currentMsg()), true);
  }

  /* ---------- language ---------- */
  function applyLang() {
    if (!els) return;
    els.chipT.textContent = t("chip");
    els.chip.setAttribute("aria-label", t("chip"));
    els.title.textContent = t("chip");
    els.sub.textContent = t("sub");
    els.note.textContent = t("note");
    els.lMember.textContent = t("memberLabel");
    els.memberNote.textContent = t("memberNote");
    els.getcode.textContent = t("memberBtn");
    els.lLink.textContent = t("linkLabel");
    els.lMsg.textContent = t("msgLabel");
    els.lPhone.textContent = t("phoneLabel");
    els.share.textContent = t("btnShare");
    els.sms.textContent = t("btnSmsShort");
    els.copy.textContent = t("btnCopy");
    els.copycode.textContent = t("btnCopyCode");
    els.copylink.textContent = t("btnCopyLink");
    els.moreS.textContent = t("moreMsg");
    els.x.setAttribute("aria-label", t("close"));
    els.member.placeholder = t("memberPh");
    els.phone.placeholder = t("phonePh");
    els.sheet.setAttribute("lang", lang);
    els.chip.setAttribute("lang", lang);
    syncOutput();
    if (els.toast.getAttribute("data-on") === "1" && els.toast.getAttribute("data-kind") === "welcome" && welcomeCode) {
      els.toastT.textContent = t("welcome");
      els.toastS.textContent = t("welcomeSub").replace(/\{code\}/g, welcomeCode);
    }
    if (els.mycode && myCode) paintCode();
    applyPromo();
  }
  function watchLang() {
    function rescan() {
      var l = detect();
      if (l !== lang) { lang = l; applyLang(); }
    }
    try {
      var mo = new MutationObserver(rescan);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
      if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ["class", "data-store-lang"] });
    } catch (e) {}
    document.addEventListener("click", function () { setTimeout(rescan, 0); }, true);
    document.addEventListener("change", function () { setTimeout(rescan, 0); }, true);
  }

  /* ---------- v3 promo banners: 홈·커뮤니티(짧은 배너) / 월렛 상단·주문 완료(큰 카드) ---------- */
  function wpifEsc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; });
  }
  function promoBarHtml() {
    return '<button type="button" class="wpif-pb" data-wpif-open aria-label="' + wpifEsc(t("promoAria")) + '">' +
      '<span class="wpif-pb-ic" aria-hidden="true">🎁</span>' +
      '<span class="wpif-pb-tx"><b class="wpif-pb-t">' + wpifEsc(t("promoTitle")) + '</b>' +
      '<span class="wpif-pb-s">' + wpifEsc(t("promoSub")) + '</span></span>' +
      '<span class="wpif-pb-go">' + wpifEsc(t("promoGo")) + '</span>' +
      '</button>';
  }
  function promoCardHtml() {
    return '<div class="wpif-pc">' +
      '<p class="wpif-pc-h"><span class="wpif-pc-ic" aria-hidden="true">🎁</span><span>' + wpifEsc(t("promoTitle")) + '</span></p>' +
      '<p class="wpif-pc-s">' + wpifEsc(t("promoSub")) + '</p>' +
      '<p class="wpif-pc-c">' + wpifEsc(t("note")) + '</p>' +
      '<button type="button" class="wpif-pc-btn" data-wpif-open>' + wpifEsc(t("promoBtn")) + '</button>' +
      '</div>';
  }
  /* <div data-wpif-promo="home|community|wallet|order"> 자리에 배너를 그리고, 누르면 초대 시트를 연다. */
  function applyPromo() {
    var slots;
    try { slots = document.querySelectorAll("[data-wpif-promo]"); } catch (e) { return; }
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var kind = String(slot.getAttribute("data-wpif-promo") || "home");
      slot.innerHTML = (kind === "wallet" || kind === "order") ? promoCardHtml() : promoBarHtml();
      if (slot.getAttribute("data-wpif-wired") !== "1") {
        slot.setAttribute("data-wpif-wired", "1");
        slot.addEventListener("click", function (ev) {
          var el = ev.target && ev.target.closest ? ev.target.closest("[data-wpif-open]") : null;
          if (el) { ev.preventDefault(); openModal(); }
        });
      }
    }
  }
  /* 월렛 잔액조회의 번호(ckId)·충전 화면의 전화/이메일(wlPhone·wlEmail)을 이미 적어 뒀으면 그대로 채워 준다 */
  function fillMemberFromPage() {
    if (!els || myCode) return;
    if (String(els.member.value || "").trim()) return;
    var ids = ["ckId", "wlPhone", "wlEmail"];
    for (var i = 0; i < ids.length; i++) {
      var e = null;
      try { e = document.getElementById(ids[i]); } catch (e2) {}
      if (e && e.value && String(e.value).trim()) { els.member.value = String(e.value).trim().slice(0, 60); return; }
    }
  }

  /* ---------- modal ---------- */
  function openModal() {
    build();
    applyLang();
    syncOutput();
    fillMemberFromPage();
    lastFocus = document.activeElement;
    hideToast();
    els.veil.setAttribute("data-open", "1");
    els.veil.setAttribute("aria-hidden", "false");
    document.body.classList.add("wpif-lock");
    setTimeout(function () {
      try { els.sheet.focus({ preventScroll: true }); } catch (e) { try { els.sheet.focus(); } catch (e2) {} }
    }, 50);
  }
  function closeModal() {
    if (!els || els.veil.getAttribute("data-open") !== "1") return;
    els.veil.setAttribute("data-open", "0");
    els.veil.setAttribute("aria-hidden", "true");
    document.body.classList.remove("wpif-lock");
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    queuePlace();
  }

  /* ---------- chip placement: never overlap the 1초 문의 FAB or store cart bar ---------- */
  function visibleObstacle(el) {
    if (!el || el === els.chip) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    if (r.bottom < 0 || r.top > window.innerHeight) return false;
    var cs = null;
    try { cs = getComputedStyle(el); } catch (e) {}
    if (cs && (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity || "1") === 0)) return false;
    if (el.hidden) return false;
    return true;
  }
  function placeChip() {
    placeQueued = false;
    if (!els || !els.chip) return;
    var cr = els.chip.getBoundingClientRect();
    if (cr.width < 2) return;
    /* bottom edge the chip would have at lift 0 (includes the safe-area inset) */
    var bottom0 = cr.bottom + curLift;
    var obs = [].slice.call(document.querySelectorAll(".wpc-fab, .wpq-fab, [data-wpif-obstacle]"));
    var need = 0;
    for (var i = 0; i < obs.length; i++) {
      var el = obs[i];
      if (!visibleObstacle(el)) continue;
      var r = el.getBoundingClientRect();
      var hOverlap = r.left < cr.right + 6 && r.right > cr.left - 6;
      if (!hOverlap) continue;
      /* lift that puts the chip's bottom edge 8px above this obstacle's top edge */
      var L = bottom0 - r.top + 8;
      if (L > need) need = L;
    }
    var next = Math.max(0, Math.ceil(need));
    if (next !== curLift) {
      curLift = next;
      els.chip.style.setProperty("--wpif-lift", curLift + "px");
    }
  }
  function queuePlace() {
    if (placeQueued) return;
    placeQueued = true;
    if (window.requestAnimationFrame) requestAnimationFrame(placeChip);
    else setTimeout(placeChip, 16);
  }
  function watchLayout() {
    window.addEventListener("resize", queuePlace);
    window.addEventListener("orientationchange", function () { setTimeout(queuePlace, 250); });
    window.addEventListener("load", queuePlace);
    try {
      if (document.fonts && document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(queuePlace);
    } catch (e) {}
    try {
      var mo = new MutationObserver(queuePlace);
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden"] });
    } catch (e) {}
  }

  /* ---------- init ---------- */
  function init() {
    lang = detect();
    var hideChip = isFormPage();
    build();
    applyLang();
    wrapFetch();
    wrapFormSubmit();
    wrapInquiryMailto();
    watchLang();
    watchLayout();
    if (!hideChip) placeChip();
    if (welcomeCode) {
      showToast(t("welcome"), t("welcomeSub").replace(/\{code\}/g, welcomeCode), "welcome", 7000);
    }
  }

  window.WPInvite = {
    open: openModal,
    close: closeModal,
    lang: function () { return lang; },
    ref: storedRefCode,
    refAt: storedRefAt,
    myCode: function () { return myCode; },
    link: function () { return buildLink(); },
    message: function () { return currentMsg(); },
    buildLink: buildLink,
    buildMessage: buildMessage,
    smsUrl: function () { return els ? smsUrl() : ""; },
    lastSmsUrl: function () { return lastSmsUrl; },
    setLang: function (l) { var n = norm(l); if (n) { lang = n; applyLang(); } },
    place: queuePlace,
    toast: showToast,
    promo: applyPromo
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
