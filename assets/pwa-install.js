/* WorldPeople — "Add to Home screen" PWA install helper (draft 2026-12-21)
   ---------------------------------------------------------------------------
   What it does
     1) Shows a slim white+lime bar right under the sticky site header
        (in normal document flow — it never overlaps the floating 1초 문의
        button at the bottom-right).
     2) Tapping the bar's CTA:
          • Android Chrome / Edge (or desktop Chrome) that fired
            `beforeinstallprompt`  → the browser's native install dialog opens
            immediately (`deferredPrompt.prompt()`);
          • iPhone / iPad Safari, Samsung Internet, Firefox or any other
            browser → a 2-step illustrated guide opens, with the menu location
            of the browser we detect:
              – Samsung Internet (SamsungBrowser): bottom-right ⋮ (or ≡)
                → '페이지 추가 / Add page' → '홈 화면 / Home screen'
              – iOS Safari: Share (↑ at the bottom) → '홈 화면에 추가'
              – Chrome / Android default: top-right ⋮ → '홈 화면에 추가' / '앱 설치'
     3) Hidden 100% when the app is opened from the home screen icon
        (display-mode: standalone / fullscreen / minimal-ui, navigator.standalone,
        or the manifest start_url ./?source=pwa). The first time that happens we
        remember it (localStorage: wp-pwa-opened-from-icon) so the bar also stays
        hidden when the site is later visited in the regular browser.
        × only hides the bar for the current browser session (sessionStorage
        wp-pwa-dismissed) and the sheet's 확인 just closes the guide — the banner
        keeps showing in the browser until the app is installed and actually
        opened from the home screen icon. `appinstalled` hides it for the rest
        of that session only (sessionStorage wp-pwa-just-installed).
     4) Follows the site's language setting for all 12 languages
        (ko en th vi id km my lo si hi uz ru): ?lang= > body[data-store-lang] >
        body.hx-xx / body.lang-xx > <html lang> > localStorage wp-lang >
        navigator.languages > en — the same order inquiry.js uses, so the bar
        and the 1초 문의 button always speak the same language. It re-reads the
        language live whenever the page switches it (<html lang> / body class /
        data-store-lang mutation, or a click/change on a language control).

   Shared install link  ?install=1  (e.g. https://worldpeople365.com/?install=1)
     • Inside an Android in-app browser (KakaoTalk, LINE, Facebook/Instagram,
       Naver, Band, WhatsApp, WeChat, Android WebView …) a modal opens at once
       with a big 1-tap button:
         intent://worldpeople365.com/?install=1#Intent;scheme=https;package=com.android.chrome;end
       which re-opens the same link in Chrome, where the native install prompt
       is available. On iOS in-app browsers it shows the 2-step “open in Safari”
       guide instead.
     • In a normal browser (Chrome / Safari / desktop), the install prompt (if
       `beforeinstallprompt` is available) or the install modal opens
       automatically — no need to notice the top banner first.

   Any element with [data-wppwa-open] opens the same flow (manual triggers).
   Public API: window.WPPWA = { open, close, prompt, hide, refresh, lang, platform, browser, standalone, inApp, installLink, intentUrl }.
   Styles are injected here, so no stylesheet change is needed.
   ------------------------------------------------------------------------- */
(function () {
  "use strict";
  if (window.__WPPWA_LOADED) return;
  window.__WPPWA_LOADED = true;

  /* ---------- root (for icon URLs, whatever folder the script is served from) ---------- */
  var ROOT = "/";
  try {
    if (document.currentScript && document.currentScript.src) ROOT = new URL("../", document.currentScript.src).href;
  } catch (e) {}
  var ICON_URL = ROOT + "icons/icon-192.png?v=20261223e3a";

  /* ---------- 12 languages ---------- */
  var LANGS = ["ko", "en", "th", "vi", "id", "km", "my", "lo", "si", "hi", "uz", "ru"];
  var MAP = { ko: "ko", en: "en", th: "th", vi: "vi", id: "id", in: "id", km: "km", my: "my", lo: "lo", si: "si", hi: "hi", uz: "uz", ru: "ru" };

  var T = {
    "bar.title": {
      ko: "홈 화면에 앱으로 추가",
      en: "Add to Home screen",
      th: "เพิ่มไปยังหน้าจอโฮม",
      vi: "Thêm vào màn hình chính",
      id: "Tambahkan ke layar utama",
      km: "បន្ថែមទៅអេក្រង់ដើម",
      my: "ပင်မစခရင်သို့ ထည့်ရန်",
      lo: "ເພີ່ມໄປທີ່ໜ້າຈໍຫຼັກ",
      si: "මුල් තිරයට එක් කරන්න",
      hi: "होम स्क्रीन में जोड़ें",
      uz: "Asosiy ekranga qo'shish",
      ru: "Добавить на главный экран"
    },
    "bar.sub": {
      ko: "월드피플을 앱처럼 한 번에 열어요",
      en: "Open WorldPeople like an app in one tap",
      th: "เปิด WorldPeople เหมือนแอปในแตะเดียว",
      vi: "Mở WorldPeople như ứng dụng chỉ với một chạm",
      id: "Buka WorldPeople seperti aplikasi dengan sekali sentuh",
      km: "បើក WorldPeople ដូចកម្មវិធីដោយចុចតែម្តង",
      my: "WorldPeople ကို အက်ပ်လိုပဲ တစ်ချက်နှိပ်ပြီး ဖွင့်ပါ",
      lo: "ເປີດ WorldPeople ຄືກັບແອັບພຽງແຕະດຽວ",
      si: "WorldPeople යෙදුමක් මෙන් එක් ස්පර්ශයකින් විවෘත කරන්න",
      hi: "WorldPeople को ऐप की तरह एक टैप में खोलें",
      uz: "WorldPeople'ni ilovadek bir marta bosib oching",
      ru: "Открывайте WorldPeople как приложение в один тап"
    },
    "bar.cta": {
      ko: "앱 추가",
      en: "Add app",
      th: "เพิ่มแอป",
      vi: "Thêm ứng dụng",
      id: "Tambah aplikasi",
      km: "បន្ថែមកម្មវិធី",
      my: "အက်ပ်ထည့်ရန်",
      lo: "ເພີ່ມແອັບ",
      si: "යෙදුම එක් කරන්න",
      hi: "ऐप जोड़ें",
      uz: "Ilova qo'shish",
      ru: "Добавить"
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
    "m.title": {
      ko: "월드피플을 홈 화면에 추가",
      en: "Add WorldPeople to your Home screen",
      th: "เพิ่ม WorldPeople ไปยังหน้าจอโฮม",
      vi: "Thêm WorldPeople vào màn hình chính",
      id: "Tambahkan WorldPeople ke layar utama",
      km: "បន្ថែម WorldPeople ទៅអេក្រង់ដើម",
      my: "WorldPeople ကို ပင်မစခရင်သို့ ထည့်ပါ",
      lo: "ເພີ່ມ WorldPeople ໄປທີ່ໜ້າຈໍຫຼັກ",
      si: "WorldPeople මුල් තිරයට එක් කරන්න",
      hi: "WorldPeople को होम स्क्रीन में जोड़ें",
      uz: "WorldPeople'ni asosiy ekranga qo'shing",
      ru: "Добавьте WorldPeople на главный экран"
    },
    "m.sub.ios": {
      ko: "사파리 공유 버튼 → '홈 화면에 추가' — 두 번만 누르면 돼요.",
      en: "Safari Share button → 'Add to Home Screen' — just two taps.",
      th: "ปุ่มแชร์ใน Safari → 'เพิ่มไปยังหน้าจอโฮม' — แค่ 2 แตะ",
      vi: "Nút Chia sẻ của Safari → 'Thêm vào Màn hình chính' — chỉ 2 chạm.",
      id: "Tombol Bagikan di Safari → 'Tambahkan ke Layar Utama' — cukup 2 ketukan.",
      km: "ប៊ូតុងចែករំលែកក្នុង Safari → 'បន្ថែមទៅអេក្រង់ដើម' — ចុចតែ 2 ដង",
      my: "Safari မျှဝေခလုတ် → 'ပင်မစခရင်သို့ထည့်ရန်' — နှစ်ချက်နှိပ်ရုံပါ",
      lo: "ປຸ່ມແບ່ງປັນໃນ Safari → 'ເພີ່ມໄປທີ່ໜ້າຈໍຫຼັກ' — ພຽງ 2 ແຕະ",
      si: "Safari බෙදාගන්නා බොත්තම → 'මුල් තිරයට එක් කරන්න' — ස්පර්ශ දෙකක් පමණි",
      hi: "Safari का शेयर बटन → 'होम स्क्रीन में जोड़ें' — बस दो टैप।",
      uz: "Safari'dagi Ulashish tugmasi → 'Asosiy ekranga qo'shish' — atigi 2 marta bosish.",
      ru: "Кнопка «Поделиться» в Safari → «На экран „Домой“» — всего два нажатия."
    },
    "m.sub.android": {
      ko: "브라우저 {dots} 메뉴 → '홈 화면에 추가' — 두 번만 누르면 돼요.",
      en: "Browser {dots} menu → 'Add to Home screen' — just two taps.",
      th: "เมนู {dots} ของเบราว์เซอร์ → 'เพิ่มไปยังหน้าจอโฮม' — แค่ 2 แตะ",
      vi: "Menu {dots} của trình duyệt → 'Thêm vào màn hình chính' — chỉ 2 chạm.",
      id: "Menu {dots} browser → 'Tambahkan ke layar utama' — cukup 2 ketukan.",
      km: "ម៉ឺនុយ {dots} របស់កម្មវិធីរុករក → 'បន្ថែមទៅអេក្រង់ដើម' — ចុចតែ 2 ដង",
      my: "ဘရောက်ဇာ {dots} မီနူး → 'ပင်မစခရင်သို့ထည့်ရန်' — နှစ်ချက်နှိပ်ရုံပါ",
      lo: "ເມນູ {dots} ຂອງບຣາວເຊີ → 'ເພີ່ມໄປທີ່ໜ້າຈໍຫຼັກ' — ພຽງ 2 ແຕະ",
      si: "බ්‍රව්සරයේ {dots} මෙනුව → 'මුල් තිරයට එක් කරන්න' — ස්පර්ශ දෙකක් පමණි",
      hi: "ब्राउज़र मेन्यू {dots} → 'होम स्क्रीन में जोड़ें' — बस दो टैप।",
      uz: "Brauzerdagi {dots} menyu → 'Asosiy ekranga qo'shish' — atigi 2 marta bosish.",
      ru: "Меню {dots} в браузере → «Добавить на главный экран» — всего два нажатия."
    },
    "m.sub.samsung": {
      ko: "삼성 인터넷 오른쪽 아래 {dots} 메뉴 → '페이지 추가' → '홈 화면' — 세 번이면 돼요.",
      en: "Samsung Internet: {dots} menu at the bottom right → 'Add page' → 'Home screen' — just three taps.",
      th: "Samsung Internet: เมนู {dots} มุมขวาล่าง → 'เพิ่มหน้า' → 'หน้าจอหลัก' — แค่ 3 แตะ",
      vi: "Samsung Internet: menu {dots} ở góc dưới bên phải → 'Thêm trang' → 'Màn hình chính' — chỉ 3 chạm.",
      id: "Samsung Internet: menu {dots} di kanan bawah → 'Tambahkan halaman' → 'Layar utama' — cukup 3 ketukan.",
      km: "Samsung Internet៖ ម៉ឺនុយ {dots} នៅខាងស្តាំខាងក្រោម → 'បន្ថែមទំព័រ' → 'អេក្រង់ដើម' — ចុចតែ 3 ដង",
      my: "Samsung Internet- ညာဘက်အောက် {dots} မီနူး → 'စာမျက်နှာထည့်ရန်' → 'ပင်မစခရင်' — သုံးချက်နှိပ်ရုံ",
      lo: "Samsung Internet: ເມນູ {dots} ຢູ່ລຸ່ມຂວາ → 'ເພີ່ມໜ້າ' → 'ໜ້າຈໍຫຼັກ' — ພຽງ 3 ແຕະ",
      si: "Samsung Internet: පහළ දකුණේ {dots} මෙනුව → 'පිටුව එක් කරන්න' → 'මුල් තිරය' — ස්පර්ශ තුනක් පමණි",
      hi: "Samsung Internet: नीचे दाएँ {dots} मेन्यू → 'पेज जोड़ें' → 'होम स्क्रीन' — बस तीन टैप।",
      uz: "Samsung Internet: pastki o'ngdagi {dots} menyu → 'Sahifa qo'shish' → 'Asosiy ekran' — atigi 3 marta bosish.",
      ru: "Samsung Internet: меню {dots} внизу справа → «Добавить страницу» → «На экран „Домой“» — всего три нажатия."
    },
    "m.sub.desktop": {
      ko: "주소창 오른쪽 설치 아이콘이나 {dots} 메뉴 → '앱 설치'를 누르면 돼요.",
      en: "Click the install icon in the address bar, or {dots} menu → 'Install app'.",
      th: "กดไอคอนติดตั้งข้างแถบที่อยู่ หรือเมนู {dots} → 'ติดตั้งแอป'",
      vi: "Bấm biểu tượng cài đặt bên phải thanh địa chỉ, hoặc menu {dots} → 'Cài đặt ứng dụng'.",
      id: "Klik ikon instal di bilah alamat, atau menu {dots} → 'Instal aplikasi'.",
      km: "ចុចរូបតំណាងដំឡើងខាងស្តាំរបារអាសយដ្ឋាន ឬម៉ឺនុយ {dots} → 'ដំឡើងកម្មវិធី'",
      my: "လိပ်စာဘားညာဘက်ရှိ ထည့်သွင်းရန် အိုင်ကွန် သို့မဟုတ် {dots} မီနူး → 'အက်ပ်ထည့်သွင်းရန်' ကို နှိပ်ပါ",
      lo: "ກົດໄອຄອນຕິດຕັ້ງທາງຂວາຂອງແຖບທີ່ຢູ່ ຫຼື ເມນູ {dots} → 'ຕິດຕັ້ງແອັບ'",
      si: "ලිපින තීරුවේ දකුණු පස ස්ථාපන නිරූපකය හෝ {dots} මෙනුව → 'යෙදුම ස්ථාපනය කරන්න' ක්ලික් කරන්න",
      hi: "एड्रेस बार के दाईं ओर इंस्टॉल आइकन या {dots} मेन्यू → 'ऐप इंस्टॉल करें' पर क्लिक करें।",
      uz: "Manzil satri o'ng tomonidagi o'rnatish belgisi yoki {dots} menyu → 'Ilovani o'rnatish'ni bosing.",
      ru: "Нажмите значок установки справа в адресной строке или меню {dots} → «Установить приложение»."
    },
    "step.ios1.t": {
      ko: "공유 버튼 누르기",
      en: "Tap the Share button",
      th: "แตะปุ่มแชร์",
      vi: "Nhấn nút Chia sẻ",
      id: "Ketuk tombol Bagikan",
      km: "ចុចប៊ូតុងចែករំលែក",
      my: "မျှဝေခလုတ်ကို နှိပ်ပါ",
      lo: "ແຕະປຸ່ມແບ່ງປັນ",
      si: "බෙදාගන්නා බොත්තම ඔබන්න",
      hi: "शेयर बटन दबाएँ",
      uz: "Ulashish tugmasini bosing",
      ru: "Нажмите «Поделиться»"
    },
    "step.ios1.s": {
      ko: "사파리 아래쪽(아이패드는 위쪽)의 공유 아이콘을 누르세요.",
      en: "Tap the Share icon at the bottom of Safari (top on iPad).",
      th: "แตะไอคอนแชร์ด้านล่างของ Safari (ด้านบนบน iPad)",
      vi: "Nhấn biểu tượng Chia sẻ ở thanh dưới của Safari (trên cùng nếu dùng iPad).",
      id: "Ketuk ikon Bagikan di bagian bawah Safari (atas pada iPad).",
      km: "ចុចរូបតំណាងចែករំលែកនៅផ្នែកខាងក្រោមនៃ Safari (ខាងលើលើ iPad)",
      my: "Safari အောက်ဘက်ရှိ (iPad တွင် အပေါ်ဘက်) မျှဝေအိုင်ကွန်ကို နှိပ်ပါ",
      lo: "ແຕະໄອຄອນແບ່ງປັນຢູ່ທາງລຸ່ມຂອງ Safari (ທາງເທິງໃນ iPad)",
      si: "Safari හි පතුලේ (iPad හි ඉහළ) බෙදාගන්නා නිරූපකය ඔබන්න",
      hi: "Safari के नीचे (iPad पर ऊपर) शेयर आइकन दबाएँ।",
      uz: "Safari'ning pastki qismidagi (iPad'da yuqoridagi) Ulashish belgisini bosing.",
      ru: "Нажмите значок «Поделиться» внизу Safari (сверху на iPad)."
    },
    "step.ios2.t": {
      ko: "'홈 화면에 추가' 선택",
      en: "Choose 'Add to Home Screen'",
      th: "เลือก 'เพิ่มไปยังหน้าจอโฮม'",
      vi: "Chọn 'Thêm vào Màn hình chính'",
      id: "Pilih 'Tambahkan ke Layar Utama'",
      km: "ជ្រើសរើស 'បន្ថែមទៅអេក្រង់ដើម'",
      my: "'ပင်မစခရင်သို့ထည့်ရန်' ကို ရွေးပါ",
      lo: "ເລືອກ 'ເພີ່ມໄປທີ່ໜ້າຈໍຫຼັກ'",
      si: "'මුල් තිරයට එක් කරන්න' තෝරන්න",
      hi: "'होम स्क्रीन में जोड़ें' चुनें",
      uz: "'Asosiy ekranga qo'shish'ni tanlang",
      ru: "Выберите «На экран „Домой“»"
    },
    "step.ios2.s": {
      ko: "목록을 내려 '홈 화면에 추가'를 누르고, 오른쪽 위 '추가'를 누르면 끝!",
      en: "Scroll down, tap 'Add to Home Screen', then 'Add' at the top right.",
      th: "เลื่อนลงมาแตะ 'เพิ่มไปยังหน้าจอโฮม' แล้วกด 'เพิ่ม' ที่มุมขวาบน",
      vi: "Cuộn xuống, nhấn 'Thêm vào Màn hình chính' rồi nhấn 'Thêm' ở góc trên bên phải.",
      id: "Gulir ke bawah, ketuk 'Tambahkan ke Layar Utama', lalu 'Tambah' di kanan atas.",
      km: "រំកិលចុះក្រោម ចុច 'បន្ថែមទៅអេក្រង់ដើម' រួចចុច 'បន្ថែម' នៅខាងស្តាំខាងលើ",
      my: "အောက်သို့ဆွဲပြီး 'ပင်မစခရင်သို့ထည့်ရန်' ကို နှိပ်ကာ ညာဘက်အပေါ်ရှိ 'ထည့်ရန်' ကို နှိပ်ပါ",
      lo: "ເລື່ອນລົງ ແຕະ 'ເພີ່ມໄປທີ່ໜ້າຈໍຫຼັກ' ແລ້ວກົດ 'ເພີ່ມ' ຢູ່ມຸມຂວາເທິງ",
      si: "පහළට ස්ක්‍රෝල් කර 'මුල් තිරයට එක් කරන්න' ඔබා, ඉහළ දකුණේ 'එක් කරන්න' ඔබන්න",
      hi: "नीचे स्क्रॉल करें, 'होम स्क्रीन में जोड़ें' दबाएँ, फिर ऊपर दाएँ 'जोड़ें' दबाएँ।",
      uz: "Pastga suring, 'Asosiy ekranga qo'shish'ni bosing, so'ng yuqori o'ngdagi 'Qo'shish'ni bosing.",
      ru: "Прокрутите вниз, нажмите «На экран „Домой“», затем «Добавить» справа вверху."
    },
    "step.and1.t": {
      ko: "{dots} 메뉴 누르기",
      en: "Tap the {dots} menu",
      th: "แตะเมนู {dots}",
      vi: "Nhấn menu {dots}",
      id: "Ketuk menu {dots}",
      km: "ចុចម៉ឺនុយ {dots}",
      my: "{dots} မီနူးကို နှိပ်ပါ",
      lo: "ແຕະເມນູ {dots}",
      si: "{dots} මෙනුව ඔබන්න",
      hi: "{dots} मेन्यू दबाएँ",
      uz: "{dots} menyuni bosing",
      ru: "Нажмите меню {dots}"
    },
    "step.and1.s": {
      ko: "크롬 오른쪽 위의 점 3개({dots}) 메뉴를 누르세요.",
      en: "Tap the three-dot menu ({dots}) at the top right of Chrome.",
      th: "แตะเมนูจุดสามจุด ({dots}) ที่มุมขวาบนของ Chrome",
      vi: "Nhấn menu ba chấm ({dots}) ở góc trên bên phải của Chrome.",
      id: "Ketuk menu tiga titik ({dots}) di kanan atas Chrome.",
      km: "ចុចម៉ឺនុយបីចំណុច ({dots}) នៅខាងស្តាំខាងលើនៃ Chrome",
      my: "Chrome ၏ ညာဘက်အပေါ်ရှိ အစက်သုံးစက်မီနူး ({dots}) ကို နှိပ်ပါ",
      lo: "ແຕະເມນູສາມຈຸດ ({dots}) ຢູ່ມຸມຂວາເທິງຂອງ Chrome",
      si: "Chrome හි ඉහළ දකුණේ තිත් තුනේ මෙනුව ({dots}) ඔබන්න",
      hi: "Chrome के ऊपर दाएँ तीन बिंदुओं वाला मेन्यू ({dots}) दबाएँ।",
      uz: "Chrome'ning yuqori o'ng burchagidagi uch nuqtali menyu ({dots}) ni bosing.",
      ru: "Нажмите меню из трёх точек ({dots}) в правом верхнем углу Chrome."
    },
    "step.and2.t": {
      ko: "'홈 화면에 추가' 또는 '앱 설치' 선택",
      en: "Choose 'Add to Home screen' or 'Install app'",
      th: "เลือก 'เพิ่มไปยังหน้าจอโฮม' หรือ 'ติดตั้งแอป'",
      vi: "Chọn 'Thêm vào màn hình chính' hoặc 'Cài đặt ứng dụng'",
      id: "Pilih 'Tambahkan ke layar utama' atau 'Instal aplikasi'",
      km: "ជ្រើសរើស 'បន្ថែមទៅអេក្រង់ដើម' ឬ 'ដំឡើងកម្មវិធី'",
      my: "'ပင်မစခရင်သို့ထည့်ရန်' သို့မဟုတ် 'အက်ပ်ထည့်သွင်းရန်' ကို ရွေးပါ",
      lo: "ເລືອກ 'ເພີ່ມໄປທີ່ໜ້າຈໍຫຼັກ' ຫຼື 'ຕິດຕັ້ງແອັບ'",
      si: "'මුල් තිරයට එක් කරන්න' හෝ 'යෙදුම ස්ථාපනය කරන්න' තෝරන්න",
      hi: "'होम स्क्रीन में जोड़ें' या 'ऐप इंस्टॉल करें' चुनें",
      uz: "'Asosiy ekranga qo'shish' yoki 'Ilovani o'rnatish'ni tanlang",
      ru: "Выберите «Добавить на главный экран» или «Установить приложение»"
    },
    "step.and2.s": {
      ko: "'추가'를 누르면 홈 화면에 월드피플 아이콘이 생겨요.",
      en: "Tap 'Add' and the WorldPeople icon appears on your Home screen.",
      th: "กด 'เพิ่ม' แล้วไอคอน WorldPeople จะอยู่บนหน้าจอโฮม",
      vi: "Nhấn 'Thêm' là biểu tượng WorldPeople xuất hiện trên màn hình chính.",
      id: "Ketuk 'Tambah' dan ikon WorldPeople muncul di layar utama.",
      km: "ចុច 'បន្ថែម' ហើយរូបតំណាង WorldPeople នឹងបង្ហាញនៅអេក្រង់ដើម",
      my: "'ထည့်ရန်' ကို နှိပ်လိုက်ရင် ပင်မစခရင်ပေါ်တွင် WorldPeople အိုင်ကွန် ပေါ်လာပါမည်",
      lo: "ກົດ 'ເພີ່ມ' ແລ້ວໄອຄອນ WorldPeople ຈະຢູ່ເທິງໜ້າຈໍຫຼັກ",
      si: "'එක් කරන්න' ඔබූ විට WorldPeople නිරූපකය මුල් තිරයේ දිස්වේ",
      hi: "'जोड़ें' दबाते ही होम स्क्रीन पर WorldPeople आइकन दिख जाएगा।",
      uz: "'Qo'shish'ni bossangiz, asosiy ekranda WorldPeople belgisi paydo bo'ladi.",
      ru: "Нажмите «Добавить» — значок WorldPeople появится на главном экране."
    },
    "step.sam1.t": {
      ko: "오른쪽 아래 {dots} 메뉴 누르기",
      en: "Tap the {dots} menu at the bottom right",
      th: "แตะเมนู {dots} ที่มุมขวาล่าง",
      vi: "Nhấn menu {dots} ở góc dưới bên phải",
      id: "Ketuk menu {dots} di kanan bawah",
      km: "ចុចម៉ឺនុយ {dots} នៅខាងស្តាំខាងក្រោម",
      my: "ညာဘက်အောက်က {dots} မီနူးကို နှိပ်ပါ",
      lo: "ແຕະເມນູ {dots} ຢູ່ລຸ່ມຂວາ",
      si: "පහළ දකුණේ {dots} මෙනුව ඔබන්න",
      hi: "नीचे दाएँ {dots} मेन्यू दबाएँ",
      uz: "Pastki o'ngdagi {dots} menyuni bosing",
      ru: "Нажмите меню {dots} внизу справа"
    },
    "step.sam1.s": {
      ko: "삼성 인터넷 오른쪽 아래의 점 3개({dots}) 또는 ≡ 메뉴를 누르세요.",
      en: "Tap the three dots ({dots}) or ≡ menu at the bottom right of Samsung Internet.",
      th: "แตะเมนูจุดสามจุด ({dots}) หรือ ≡ ที่มุมขวาล่างของ Samsung Internet",
      vi: "Nhấn menu ba chấm ({dots}) hoặc ≡ ở góc dưới bên phải của Samsung Internet.",
      id: "Ketuk menu tiga titik ({dots}) atau ≡ di kanan bawah Samsung Internet.",
      km: "ចុចម៉ឺនុយបីចំណុច ({dots}) ឬ ≡ នៅខាងស្តាំខាងក្រោមនៃ Samsung Internet",
      my: "Samsung Internet ၏ ညာဘက်အောက်ရှိ အစက်သုံးစက်မီနူး ({dots}) သို့မဟုတ် ≡ ကို နှိပ်ပါ",
      lo: "ແຕະເມນູສາມຈຸດ ({dots}) ຫຼື ≡ ຢູ່ລຸ່ມຂວາຂອງ Samsung Internet",
      si: "Samsung Internet හි පහළ දකුණේ තිත් තුනේ මෙනුව ({dots}) හෝ ≡ ඔබන්න.",
      hi: "Samsung Internet के नीचे दाएँ तीन बिंदुओं वाला मेन्यू ({dots}) या ≡ दबाएँ।",
      uz: "Samsung Internet'ning pastki o'ng qismidagi uch nuqtali menyu ({dots}) yoki ≡ ni bosing.",
      ru: "Нажмите меню из трёх точек ({dots}) или ≡ внизу справа в Samsung Internet."
    },
    "step.sam2.t": {
      ko: "'페이지 추가' → '홈 화면' 선택",
      en: "Choose 'Add page' → 'Home screen'",
      th: "เลือก 'เพิ่มหน้า' → 'หน้าจอหลัก'",
      vi: "Chọn 'Thêm trang' → 'Màn hình chính'",
      id: "Pilih 'Tambahkan halaman' → 'Layar utama'",
      km: "ជ្រើសរើស 'បន្ថែមទំព័រ' → 'អេក្រង់ដើម'",
      my: "'စာမျက်နှာထည့်ရန်' → 'ပင်မစခရင်' ကို ရွေးပါ",
      lo: "ເລືອກ 'ເພີ່ມໜ້າ' → 'ໜ້າຈໍຫຼັກ'",
      si: "'පිටුව එක් කරන්න' → 'මුල් තිරය' තෝරන්න",
      hi: "'पेज जोड़ें' → 'होम स्क्रीन' चुनें",
      uz: "'Sahifa qo'shish' → 'Asosiy ekran'ni tanlang",
      ru: "Выберите «Добавить страницу» → «На экран „Домой“»"
    },
    "step.sam2.s": {
      ko: "'페이지 추가'(또는 '현재 페이지 추가')를 누른 다음 '홈 화면' → '추가'를 누르면 끝!",
      en: "Tap 'Add page' (or 'Add current page'), then 'Home screen', then 'Add' — done!",
      th: "แตะ 'เพิ่มหน้า' (หรือ 'เพิ่มหน้าปัจจุบัน') แล้ว 'หน้าจอหลัก' → 'เพิ่ม' ก็เสร็จ!",
      vi: "Nhấn 'Thêm trang' (hoặc 'Thêm trang hiện tại'), rồi 'Màn hình chính' → 'Thêm' là xong!",
      id: "Ketuk 'Tambahkan halaman' (atau 'Tambahkan halaman saat ini'), lalu 'Layar utama' → 'Tambahkan' — selesai!",
      km: "ចុច 'បន្ថែមទំព័រ' (ឬ 'បន្ថែមទំព័របច្ចុប្បន្ន') រួច 'អេក្រង់ដើម' → 'បន្ថែម' គឺរួចរាល់!",
      my: "'စာမျက်နှာထည့်ရန်' (သို့မဟုတ် 'လက်ရှိစာမျက်နှာထည့်ရန်') ကို နှိပ်ပြီး 'ပင်မစခရင်' → 'ထည့်ရန်' ကို နှိပ်ပါ — ပြီးပါပြီ!",
      lo: "ແຕະ 'ເພີ່ມໜ້າ' (ຫຼື 'ເພີ່ມໜ້າປັດຈຸບັນ') ແລ້ວ 'ໜ້າຈໍຫຼັກ' → 'ເພີ່ມ' ກໍສຳເລັດ!",
      si: "'පිටුව එක් කරන්න' (හෝ 'වත්මන් පිටුව එක් කරන්න') ඔබා 'මුල් තිරය' → 'එක් කරන්න' ඔබන්න — අවසන්!",
      hi: "'पेज जोड़ें' (या 'मौजूदा पेज जोड़ें') दबाएँ, फिर 'होम स्क्रीन' → 'जोड़ें' — हो गया!",
      uz: "'Sahifa qo'shish' (yoki 'Joriy sahifani qo'shish') ni, so'ng 'Asosiy ekran' → 'Qo'shish'ni bosing — tayyor!",
      ru: "Нажмите «Добавить страницу» (или «Добавить текущую страницу»), затем «На экран „Домой“» → «Добавить» — готово!"
    },
    "step.desktop1.t": {
      ko: "설치 아이콘이나 {dots} 메뉴 누르기",
      en: "Click the install icon or {dots} menu",
      th: "กดไอคอนติดตั้งหรือเมนู {dots}",
      vi: "Bấm biểu tượng cài đặt hoặc menu {dots}",
      id: "Klik ikon instal atau menu {dots}",
      km: "ចុចរូបតំណាងដំឡើង ឬម៉ឺនុយ {dots}",
      my: "ထည့်သွင်းရန် အိုင်ကွန် သို့မဟုတ် {dots} မီနူးကို နှိပ်ပါ",
      lo: "ກົດໄອຄອນຕິດຕັ້ງ ຫຼື ເມນູ {dots}",
      si: "ස්ථාපන නිරූපකය හෝ {dots} මෙනුව ක්ලික් කරන්න",
      hi: "इंस्टॉल आइकन या {dots} मेन्यू पर क्लिक करें",
      uz: "O'rnatish belgisi yoki {dots} menyuni bosing",
      ru: "Нажмите значок установки или {dots}"
    },
    "step.desktop1.s": {
      ko: "주소창 오른쪽의 설치 아이콘을 누르거나, 오른쪽 위 {dots} 메뉴를 여세요.",
      en: "Click the install icon at the right of the address bar, or open the {dots} menu.",
      th: "กดไอคอนติดตั้งขวาของแถบที่อยู่ หรือเปิดเมนู {dots} ที่มุมขวาบน",
      vi: "Bấm biểu tượng cài đặt bên phải thanh địa chỉ, hoặc mở menu {dots} ở góc trên bên phải.",
      id: "Klik ikon instal di kanan bilah alamat, atau buka menu {dots} di kanan atas.",
      km: "ចុចរូបតំណាងដំឡើងខាងស្តាំរបារអាសយដ្ឋាន ឬបើកម៉ឺនុយ {dots} ខាងស្តាំខាងលើ",
      my: "လိပ်စာဘားညာဘက်ရှိ ထည့်သွင်းရန် အိုင်ကွန်ကို နှိပ်ပါ သို့မဟုတ် ညာဘက်အပေါ်ရှိ {dots} မီနူးကို ဖွင့်ပါ",
      lo: "ກົດໄອຄອນຕິດຕັ້ງທາງຂວາຂອງແຖບທີ່ຢູ່ ຫຼື ເປີດເມນູ {dots} ຢູ່ມຸມຂວາເທິງ",
      si: "ලිපින තීරුවේ දකුණේ ස්ථාපන නිරූපකය ක්ලික් කරන්න, නැතහොත් ඉහළ දකුණේ {dots} මෙනුව විවෘත කරන්න",
      hi: "एड्रेस बार के दाईं ओर इंस्टॉल आइकन क्लिक करें या ऊपर दाएँ {dots} मेन्यू खोलें।",
      uz: "Manzil satri o'ng tomonidagi o'rnatish belgisini bosing yoki yuqori o'ngdagi {dots} menyuni oching.",
      ru: "Нажмите значок установки справа в адресной строке или откройте меню {dots} справа вверху."
    },
    "step.desktop2.t": {
      ko: "'앱 설치' 선택",
      en: "Choose 'Install app'",
      th: "เลือก 'ติดตั้งแอป'",
      vi: "Chọn 'Cài đặt ứng dụng'",
      id: "Pilih 'Instal aplikasi'",
      km: "ជ្រើសរើស 'ដំឡើងកម្មវិធី'",
      my: "'အက်ပ်ထည့်သွင်းရန်' ကို ရွေးပါ",
      lo: "ເລືອກ 'ຕິດຕັ້ງແອັບ'",
      si: "'යෙදුම ස්ථාපනය කරන්න' තෝරන්න",
      hi: "'ऐप इंस्टॉल करें' चुनें",
      uz: "'Ilovani o'rnatish'ni tanlang",
      ru: "Выберите «Установить приложение»"
    },
    "step.desktop2.s": {
      ko: "설치를 누르면 바탕화면·작업표시줄에서 앱처럼 열 수 있어요.",
      en: "After installing, open WorldPeople from your desktop or taskbar.",
      th: "หลังติดตั้ง เปิด WorldPeople ได้จากเดสก์ท็อปหรือแถบงาน",
      vi: "Sau khi cài, mở WorldPeople từ màn hình nền hoặc thanh tác vụ.",
      id: "Setelah terpasang, buka WorldPeople dari desktop atau taskbar.",
      km: "បន្ទាប់ពីដំឡើង បើក WorldPeople ពីផ្ទៃតុ ឬរបារភារកិច្ច",
      my: "ထည့်သွင်းပြီးနောက် ဒက်စ်တော့ သို့မဟုတ် တာ့စ်ဘားမှ WorldPeople ကို ဖွင့်နိုင်ပါသည်",
      lo: "ຫຼັງຈາກຕິດຕັ້ງ ເປີດ WorldPeople ໄດ້ຈາກໜ້າຈໍ ຫຼື ແຖບວຽກ",
      si: "ස්ථාපනයෙන් පසු ඩෙස්ක්ටොප් හෝ ටාස්ක්බාර් එකෙන් WorldPeople විවෘත කරන්න",
      hi: "इंस्टॉल होने पर WorldPeople को डेस्कटॉप या टास्कबार से खोलें।",
      uz: "O'rnatgach, WorldPeople'ni ish stoli yoki vazifalar panelidan oching.",
      ru: "После установки открывайте WorldPeople с рабочего стола или панели задач."
    },
    "m.ok": {
      ko: "확인",
      en: "Got it",
      th: "รับทราบ",
      vi: "Đã hiểu",
      id: "Mengerti",
      km: "យល់ហើយ",
      my: "နားလည်ပါပြီ",
      lo: "ເຂົ້າໃຈແລ້ວ",
      si: "තේරුණා",
      hi: "समझ गया",
      uz: "Tushundim",
      ru: "Понятно"
    },
    "toast.installed": {
      ko: "홈 화면에 추가됐어요!",
      en: "Added to your Home screen!",
      th: "เพิ่มไปยังหน้าจอโฮมแล้ว!",
      vi: "Đã thêm vào màn hình chính!",
      id: "Ditambahkan ke layar utama!",
      km: "បន្ថែមទៅអេក្រង់ដើមហើយ!",
      my: "ပင်မစခရင်သို့ ထည့်ပြီးပါပြီ!",
      lo: "ເພີ່ມໄປທີ່ໜ້າຈໍຫຼັກແລ້ວ!",
      si: "මුල් තිරයට එක් කළා!",
      hi: "होम स्क्रीन में जुड़ गया!",
      uz: "Asosiy ekranga qo'shildi!",
      ru: "Добавлено на главный экран!"
    },
    "inapp.title": {
      ko: "브라우저에서 열고 홈 화면에 추가",
      en: "Open in your browser to add to Home screen",
      th: "เปิดในเบราว์เซอร์แล้วเพิ่มไปยังหน้าจอโฮม",
      vi: "Mở bằng trình duyệt rồi thêm vào màn hình chính",
      id: "Buka di browser lalu tambahkan ke layar utama",
      km: "បើកក្នុងកម្មវិធីរុករក រួចបន្ថែមទៅអេក្រង់ដើម",
      my: "ဘရောက်ဇာတွင် ဖွင့်ပြီး ပင်မစခရင်သို့ ထည့်ပါ",
      lo: "ເປີດໃນບຣາວເຊີແລ້ວເພີ່ມໄປທີ່ໜ້າຈໍຫຼັກ",
      si: "බ්‍රව්සරයේ විවෘත කර මුල් තිරයට එක් කරන්න",
      hi: "ब्राउज़र में खोलकर होम स्क्रीन में जोड़ें",
      uz: "Brauzerda ochib, asosiy ekranga qo'shing",
      ru: "Откройте в браузере и добавьте на главный экран"
    },
    "inapp.sub.android": {
      ko: "카카오톡·메신저 안에서는 바로 설치가 안 돼요. 아래 버튼을 누르면 크롬으로 열려요.",
      en: "In-app windows like KakaoTalk can't install apps. Tap the button below to open in Chrome.",
      th: "ในหน้าต่างแชทอย่าง KakaoTalk ติดตั้งแอปไม่ได้ แตะปุ่มด้านล่างเพื่อเปิดใน Chrome",
      vi: "Cửa sổ ứng dụng như KakaoTalk không cài đặt được. Nhấn nút bên dưới để mở bằng Chrome.",
      id: "Jendela dalam aplikasi seperti KakaoTalk tidak bisa memasang aplikasi. Ketuk tombol di bawah untuk membuka di Chrome.",
      km: "បង្អួចក្នុងកម្មវិធីដូចជា KakaoTalk មិនអាចដំឡើងបានទេ។ ចុចប៊ូតុងខាងក្រោមដើម្បីបើកក្នុង Chrome",
      my: "KakaoTalk လို အက်ပ်အတွင်းဝင်းဒိုးမှာ ထည့်သွင်းလို့မရပါ။ Chrome နဲ့ဖွင့်ရန် အောက်က ခလုတ်ကို နှိပ်ပါ",
      lo: "ໃນປ່ອງຕ່າງຂອງແອັບ ຢ່າງ KakaoTalk ຕິດຕັ້ງບໍ່ໄດ້. ແຕະປຸ່ມລຸ່ມນີ້ເພື່ອເປີດໃນ Chrome",
      si: "KakaoTalk වැනි යෙදුම් කවුළුවලින් ස්ථාපනය කළ නොහැක. Chrome හි විවෘත කිරීමට පහත බොත්තම ඔබන්න",
      hi: "KakaoTalk जैसी ऐप विंडो से ऐप इंस्टॉल नहीं हो सकता। Chrome में खोलने के लिए नीचे वाला बटन दबाएँ।",
      uz: "KakaoTalk kabi ilova oynalarida o'rnatib bo'lmaydi. Chrome'da ochish uchun quyidagi tugmani bosing.",
      ru: "Во встроенных окнах мессенджеров (KakaoTalk и др.) установка недоступна. Нажмите кнопку ниже, чтобы открыть в Chrome."
    },
    "inapp.sub.ios": {
      ko: "메신저 안에서는 홈 화면 추가가 안 돼요. Safari에서 열면 바로 추가할 수 있어요.",
      en: "In-app windows can't add to Home screen. Open in Safari and add it right away.",
      th: "ในหน้าต่างแชทเพิ่มไปยังหน้าจอโฮมไม่ได้ เปิดใน Safari แล้วเพิ่มได้เลย",
      vi: "Cửa sổ ứng dụng không thêm được vào màn hình chính. Hãy mở bằng Safari để thêm ngay.",
      id: "Jendela dalam aplikasi tidak bisa menambah ke layar utama. Buka di Safari lalu tambahkan.",
      km: "បង្អួចក្នុងកម្មវិធីមិនអាចបន្ថែមទៅអេក្រង់ដើមបានទេ។ បើកក្នុង Safari រួចបន្ថែមបានភ្លាម",
      my: "အက်ပ်အတွင်းဝင်းဒိုးမှာ ပင်မစခရင်သို့ မထည့်နိုင်ပါ။ Safari နဲ့ဖွင့်ပြီး ချက်ချင်းထည့်ပါ",
      lo: "ໃນປ່ອງຕ່າງຂອງແອັບ ເພີ່ມໄປທີ່ໜ້າຈໍຫຼັກບໍ່ໄດ້. ເປີດໃນ Safari ແລ້ວເພີ່ມໄດ້ເລີຍ",
      si: "යෙදුම් කවුළුවෙන් මුල් තිරයට එක් කළ නොහැක. Safari හි විවෘත කර වහාම එක් කරන්න",
      hi: "ऐप विंडो से होम स्क्रीन में नहीं जोड़ा जा सकता। Safari में खोलकर तुरंत जोड़ें।",
      uz: "Ilova oynalarida asosiy ekranga qo'shib bo'lmaydi. Safari'da ochib, darhol qo'shing.",
      ru: "Во встроенных окнах мессенджеров нельзя добавить на главный экран. Откройте в Safari и добавьте сразу."
    },
    "inapp.btn.android": {
      ko: "크롬에서 열기",
      en: "Open in Chrome",
      th: "เปิดใน Chrome",
      vi: "Mở trong Chrome",
      id: "Buka di Chrome",
      km: "បើកក្នុង Chrome",
      my: "Chrome ဖြင့် ဖွင့်ရန်",
      lo: "ເປີດໃນ Chrome",
      si: "Chrome හි විවෘත කරන්න",
      hi: "Chrome में खोलें",
      uz: "Chrome'da ochish",
      ru: "Открыть в Chrome"
    },
    "inapp.note.android": {
      ko: "크롬에서 열리면 「앱 추가」를 한 번만 누르면 홈 화면에 깔려요.",
      en: "Once Chrome opens, tap 'Add app' once and it's on your Home screen.",
      th: "พอเปิดใน Chrome แล้ว แตะ 'เพิ่มแอป' ครั้งเดียว ก็อยู่บนหน้าจอโฮม",
      vi: "Khi Chrome mở ra, chỉ cần nhấn 'Thêm ứng dụng' một lần là có trên màn hình chính.",
      id: "Setelah Chrome terbuka, ketuk 'Tambah aplikasi' sekali dan muncul di layar utama.",
      km: "ពេល Chrome បើកឡើង ចុច 'បន្ថែមកម្មវិធី' ម្តងគត់ ក៏នៅលើអេក្រង់ដើម",
      my: "Chrome ပွင့်လာရင် 'အက်ပ်ထည့်ရန်' ကို တစ်ချက်နှိပ်ရုံနဲ့ ပင်မစခရင်ပေါ် ရောက်ပါမည်",
      lo: "ເມື່ອ Chrome ເປີດແລ້ວ ແຕະ 'ເພີ່ມແອັບ' ພຽງເທື່ອດຽວ ກໍຢູ່ເທິງໜ້າຈໍຫຼັກ",
      si: "Chrome විවෘත වූ පසු 'යෙදුම එක් කරන්න' එක් වරක් ඔබන්න, මුල් තිරයේ දිස්වේ",
      hi: "Chrome खुलने पर 'ऐप जोड़ें' एक बार दबाएँ, होम स्क्रीन पर आ जाएगा।",
      uz: "Chrome ochilgach, 'Ilova qo'shish'ni bir marta bosing — asosiy ekranda paydo bo'ladi.",
      ru: "Когда откроется Chrome, нажмите «Добавить» один раз — и значок появится на главном экране."
    },
    "inapp.ios1.t": {
      ko: "Safari에서 열기",
      en: "Open in Safari",
      th: "เปิดใน Safari",
      vi: "Mở trong Safari",
      id: "Buka di Safari",
      km: "បើកក្នុង Safari",
      my: "Safari ဖြင့် ဖွင့်ရန်",
      lo: "ເປີດໃນ Safari",
      si: "Safari හි විවෘත කරන්න",
      hi: "Safari में खोलें",
      uz: "Safari'da ochish",
      ru: "Открыть в Safari"
    },
    "inapp.ios1.s": {
      ko: "아래 오른쪽 공유 버튼 [↑](또는 위 오른쪽 {dots} 메뉴)을 눌러 'Safari에서 열기'를 선택하세요.",
      en: "Tap the Share button [↑] at the bottom right (or the {dots} menu at the top right), then choose 'Open in Safari'.",
      th: "แตะปุ่มแชร์ [↑] ที่มุมขวาล่าง (หรือเมนู {dots} ที่มุมขวาบน) แล้วเลือก 'เปิดใน Safari'",
      vi: "Nhấn nút Chia sẻ [↑] ở góc dưới bên phải (hoặc menu {dots} ở góc trên bên phải) rồi chọn 'Mở trong Safari'.",
      id: "Ketuk tombol Bagikan [↑] di kanan bawah (atau menu {dots} di kanan atas), lalu pilih 'Buka di Safari'.",
      km: "ចុចប៊ូតុងចែករំលែក [↑] នៅខាងស្តាំខាងក្រោម (ឬម៉ឺនុយ {dots} នៅខាងស្តាំខាងលើ) រួចជ្រើស 'បើកក្នុង Safari'",
      my: "ညာဘက်အောက်ရှိ မျှဝေခလုတ် [↑] (သို့မဟုတ် ညာဘက်အပေါ်ရှိ {dots} မီနူး) ကို နှိပ်ပြီး 'Safari ဖြင့် ဖွင့်ရန်' ကို ရွေးပါ",
      lo: "ແຕະປຸ່ມແບ່ງປັນ [↑] ຢູ່ລຸ່ມຂວາ (ຫຼືເມນູ {dots} ຢູ່ມຸມຂວາເທິງ) ແລ້ວເລືອກ 'ເປີດໃນ Safari'",
      si: "පහළ දකුණේ බෙදාගන්නා බොත්තම [↑] (හෝ ඉහළ දකුණේ {dots} මෙනුව) ඔබා 'Safari හි විවෘත කරන්න' තෝරන්න",
      hi: "नीचे दाएँ शेयर बटन [↑] (या ऊपर दाएँ {dots} मेन्यू) दबाएँ, फिर 'Safari में खोलें' चुनें।",
      uz: "Pastki o'ngdagi Ulashish tugmasi [↑] (yoki yuqori o'ngdagi {dots} menyu) ni bosib, 'Safari'da ochish'ni tanlang.",
      ru: "Нажмите кнопку «Поделиться» [↑] внизу справа (или меню {dots} справа вверху) и выберите «Открыть в Safari»."
    }
  };

  /* ---------- storage keys ---------- */
  /* × is session-only (sessionStorage) so the bar keeps showing in the browser until the
     app is installed and actually opened from the home screen icon. */
  var K_DISMISS_S = "wp-pwa-dismissed";                 // sessionStorage — × pressed (this browser session only)
  var K_JUST_INSTALLED_S = "wp-pwa-just-installed";     // sessionStorage — appinstalled fired (this session only)
  var K_OPENED_FROM_ICON = "wp-pwa-opened-from-icon";   // localStorage  — set the first time the app runs from the home screen icon
  /* 2026-12-21 build: × hid the bar for 14 days and appinstalled hid it forever (localStorage) — cleared on load */
  var K_LEGACY_DISMISS = "wp-pwa-dismiss-until";
  var K_LEGACY_INSTALLED = "wp-pwa-installed";

  /* ---------- state ---------- */
  var deferredPrompt = null;
  var lang = "ko";
  var els = null;          // DOM refs once built
  var lastFocus = null;
  var toastTimer = 0;

  /* ---------- language ---------- */
  function norm(v) {
    if (!v) return "";
    var c = String(v).toLowerCase().replace(/_/g, "-").split("-")[0];
    return MAP[c] || "";
  }
  function detect() {
    /* same precedence as inquiry.js so the bar and 1초 문의 always match */
    var q = "";
    try { q = norm(new URLSearchParams(location.search).get("lang")); } catch (e) {}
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

  /* ---------- platform ---------- */
  function platform() {
    var ua = navigator.userAgent || "";
    var iOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (iOS) return "ios";
    if (/Android/i.test(ua)) return "android";
    if (/Mobi|Mobile/i.test(ua)) return "android";
    return "desktop";
  }

  /* the guide actually shown: ios (Safari) / samsung (Samsung Internet) / android (Chrome & co.) / desktop */
  function browserName() {
    var ua = navigator.userAgent || "";
    if (platform() === "ios") return "ios";
    if (/SamsungBrowser/i.test(ua)) return "samsung";
    return platform();
  }

  /* ---------- in-app browser detection & shared ?install=1 link ---------- */
  var IN_APP_RE = /KAKAOTALK|Line\/|FBAN|FBAV|FB_IAB|FB4A|FBIOS|Instagram|NAVER\(|NAVER inapp|NAVER\/|DaumApps|BAND\/|WhatsApp|MicroMessenger|; wv\)| wv;|GSA\/|Zalo|Telegram|BytedanceWebview|musical_ly|TikTok|Twitter|Threads|Shopee|Grab\//i;
  function inApp() {
    try { return IN_APP_RE.test(navigator.userAgent || ""); } catch (e) { return false; }
  }
  function isInstallLink() {
    try {
      var v = new URLSearchParams(location.search).get("install");
      return v === "1" || v === "true" || v === "yes" || v === "";
    } catch (e) {
      return /[?&]install(=1|=true|=yes)?(&|#|$)/.test(location.search || "");
    }
  }
  function intentUrl() {
    var host = location.hostname || "";
    if (!host || /^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/.test(host)) host = "worldpeople365.com";
    return "intent://" + host + "/?install=1#Intent;scheme=https;package=com.android.chrome;end";
  }

  /* ---------- inline SVG guide pictures (vector, lime on charcoal) ---------- */
  var ILL = {
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="#c8f542" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4"/><path d="M8 7.5 12 3.5l4 4"/><path d="M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="#c8f542" aria-hidden="true"><circle cx="12" cy="5.5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="18.5" r="1.9"/></svg>',
    homeadd: '<svg viewBox="0 0 24 24" fill="none" stroke="#c8f542" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="2.5" width="12.5" height="19" rx="3"/><path d="M6.6 12.2 9.75 9l3.15 3.2"/><path d="M7.4 11.4v3.8h4.7v-3.8"/><circle cx="18.2" cy="17.6" r="4.1" fill="#c8f542" stroke="#181a17" stroke-width="1.4"/><path d="M18.2 15.7v3.8M16.3 17.6h3.8" stroke="#181a17" stroke-width="1.7"/></svg>',
    install: '<svg viewBox="0 0 24 24" fill="none" stroke="#c8f542" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7v6"/><path d="M9.3 10.3 12 13l2.7-2.7"/><path d="M8 20h8"/></svg>',
    chrome: '<svg viewBox="0 0 24 24" fill="none" stroke="#181a17" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/></svg>',
    /* Samsung Internet: ⋮ sits at the bottom-right corner of the toolbar */
    sam: '<svg viewBox="0 0 24 24" fill="none" stroke="#c8f542" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="2.5" width="17" height="19" rx="3"/><circle cx="17.2" cy="18.4" r="1.15" fill="#c8f542" stroke="none"/><circle cx="17.2" cy="15.2" r="1.15" fill="#c8f542" stroke="none"/><circle cx="17.2" cy="12" r="1.15" fill="#c8f542" stroke="none"/></svg>'
  };
  function stepsFor(mode) {
    if (mode === "ios") {
      return [[ILL.share, "step.ios1.t", "step.ios1.s"], [ILL.homeadd, "step.ios2.t", "step.ios2.s"]];
    }
    if (mode === "samsung") {
      return [[ILL.sam, "step.sam1.t", "step.sam1.s"], [ILL.homeadd, "step.sam2.t", "step.sam2.s"]];
    }
    if (mode === "android") {
      return [[ILL.dots, "step.and1.t", "step.and1.s"], [ILL.homeadd, "step.and2.t", "step.and2.s"]];
    }
    return [[ILL.install, "step.desktop1.t", "step.desktop1.s"], [ILL.dots, "step.desktop2.t", "step.desktop2.s"]];
  }

  /* ---------- injected styles ---------- */
  var CSS = ""
    + ".wppwa-bar{position:relative;z-index:70;background:linear-gradient(90deg,#f5fae3 0%,#ffffff 58%);border-bottom:1px solid #DDE2E0;"
    + "font-family:\"Manrope\",\"Noto Sans KR\",\"Noto Sans Thai\",\"Noto Sans Lao\",\"Noto Sans Khmer\",\"Noto Sans Myanmar\",\"Noto Sans Sinhala\",\"Noto Sans Devanagari\",system-ui,sans-serif;color:#121615}"
    + ".wppwa-bar[hidden]{display:none!important}"
    + ".wppwa-in{max-width:1160px;margin:0 auto;padding:10px 20px;display:flex;align-items:center;gap:12px}"
    + ".wppwa-ic{width:44px;height:44px;border-radius:12px;flex:none;display:block;box-shadow:0 8px 16px -10px rgba(12,18,16,.6)}"
    + ".wppwa-t{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;line-height:1.35}"
    + ".wppwa-t1{font-size:14.5px;font-weight:800;letter-spacing:-.01em;overflow-wrap:anywhere}"
    + ".wppwa-t2{font-size:12px;font-weight:600;color:#57605D;overflow-wrap:anywhere}"
    + ".wppwa-cta{flex:none;border:0;border-radius:999px;background:#181a17;color:#c8f542;font:inherit;font-weight:800;font-size:13.5px;line-height:1.1;"
    + "padding:11px 18px;min-height:44px;cursor:pointer;white-space:nowrap;box-shadow:0 10px 20px -12px rgba(12,18,16,.65);transition:transform .15s,background .15s;"
    + "-webkit-tap-highlight-color:transparent}"
    + ".wppwa-cta:hover{background:#0b0d0b;transform:translateY(-1px)}"
    + ".wppwa-x{flex:none;width:36px;height:36px;border-radius:50%;border:1px solid #DDE2E0;background:#fff;color:#4B5551;font-size:18px;line-height:1;"
    + "cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;-webkit-tap-highlight-color:transparent}"
    + ".wppwa-x:hover{background:#F4F6F4}"
    + "@media (max-width:560px){.wppwa-in{padding:9px 12px;gap:9px}.wppwa-ic{width:38px;height:38px;border-radius:10px}"
    + ".wppwa-t1{font-size:13.5px}.wppwa-t2{display:none}.wppwa-cta{padding:10px 14px;font-size:13px;min-height:42px}.wppwa-x{width:34px;height:34px}}"
    /* modal */
    + ".wppwa-veil{position:fixed;inset:0;z-index:2147483200;background:rgba(12,16,15,.55);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);"
    + "display:flex;align-items:flex-end;justify-content:center;opacity:0;pointer-events:none;transition:opacity .2s;"
    + "font-family:\"Manrope\",\"Noto Sans KR\",\"Noto Sans Thai\",\"Noto Sans Lao\",\"Noto Sans Khmer\",\"Noto Sans Myanmar\",\"Noto Sans Sinhala\",\"Noto Sans Devanagari\",system-ui,sans-serif;color:#121615}"
    + ".wppwa-veil[data-open=\"1\"]{opacity:1;pointer-events:auto}"
    + "@media (min-width:641px){.wppwa-veil{align-items:center;padding:24px}}"
    + ".wppwa-sheet{width:100%;max-width:520px;max-height:92vh;overflow-y:auto;background:#fff;border:1px solid #DDE2E0;border-radius:24px;"
    + "box-shadow:0 40px 90px -30px rgba(12,18,16,.55);transform:translateY(16px);transition:transform .22s;box-sizing:border-box}"
    + ".wppwa-veil[data-open=\"1\"] .wppwa-sheet{transform:none}"
    + "@media (max-width:640px){.wppwa-sheet{border-radius:24px 24px 0 0;padding-bottom:env(safe-area-inset-bottom)}}"
    + ".wppwa-hd{display:flex;align-items:center;gap:14px;padding:20px 20px 0 22px}"
    + ".wppwa-hd img{width:60px;height:60px;border-radius:16px;flex:none;display:block;box-shadow:0 10px 22px -14px rgba(12,18,16,.65)}"
    + ".wppwa-hd h2{margin:0;font-size:19px;line-height:1.3;font-weight:800;letter-spacing:-.02em;flex:1;min-width:0;overflow-wrap:anywhere}"
    /* the site stylesheet draws a 26×3 px bar above every h2 — hide it inside our sheet */
    + ".wppwa-sheet h2::before,.wppwa-sheet h2::after{display:none!important;content:none!important}"
    + ".wppwa-hd .wppwa-x{margin-left:auto}"
    + ".wppwa-sub{margin:10px 22px 0;font-size:13.5px;line-height:1.6;color:#57605D;overflow-wrap:anywhere}"
    + ".wppwa-steps{padding:16px 22px 6px;display:flex;flex-direction:column;gap:10px}"
    + ".wppwa-step{display:flex;gap:14px;align-items:center;background:#F6FAEA;border:1px solid #DCE9BC;border-radius:18px;padding:12px 14px}"
    + ".wppwa-ill{width:64px;height:64px;flex:none;border-radius:16px;background:#181a17;display:flex;align-items:center;justify-content:center}"
    + ".wppwa-ill svg{width:38px;height:38px;display:block}"
    + ".wppwa-stx{min-width:0;flex:1}"
    + ".wppwa-stt{display:flex;align-items:center;gap:8px;font-size:14.5px;font-weight:800;line-height:1.35;overflow-wrap:anywhere}"
    + ".wppwa-num{flex:none;width:22px;height:22px;border-radius:50%;background:#c8f542;color:#181a17;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center}"
    /* inline ⋮ (three dots) drawn with CSS instead of a font glyph, so it looks the same on every phone/PC.
       It is an inline-block (an inline-flex's baseline is its first dot, which dropped the ⋮ below the text)
       whose 1em box is shifted so its middle sits at the middle of the glyphs (~.34em above the baseline). */
    + ".wppwa-dots{display:inline-block;position:relative;width:.34em;height:1em;vertical-align:-.16em;margin:0 .22em 0 .12em}"
    + ".wppwa-dots i{position:absolute;left:50%;top:50%;width:.28em;height:.28em;margin:-.14em 0 0 -.14em;border-radius:50%;background:currentColor}"
    + ".wppwa-dots i:first-child{top:14%}"
    + ".wppwa-dots i:last-child{top:86%}"
    + ".wppwa-sts{margin:3px 0 0;font-size:12.5px;line-height:1.55;color:#57605D;overflow-wrap:anywhere}"
    + ".wppwa-inapp{padding:16px 22px 4px}"
    + ".wppwa-inapp[hidden],.wppwa-steps[hidden]{display:none!important}"
    + ".wppwa-chrome{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;box-sizing:border-box;border-radius:999px;background:#c8f542;color:#181a17;"
    + "text-decoration:none;font-weight:800;font-size:16px;line-height:1.2;padding:15px 20px;min-height:54px;box-shadow:0 14px 26px -14px rgba(12,18,16,.55);"
    + "-webkit-tap-highlight-color:transparent;transition:transform .15s,background .15s}"
    + ".wppwa-chrome:hover{background:#b9e93a;transform:translateY(-1px)}"
    + ".wppwa-chrome svg{width:22px;height:22px;flex:none;display:block}"
    + ".wppwa-inapp-note{margin:12px 0 0;font-size:13px;line-height:1.55;color:#57605D;text-align:center;overflow-wrap:anywhere}"
    + ".wppwa-ft{padding:12px 22px calc(20px + env(safe-area-inset-bottom));display:flex;justify-content:flex-end}"
    + ".wppwa-ok{border:0;border-radius:999px;background:#181a17;color:#fff;font:inherit;font-weight:800;font-size:14.5px;padding:13px 26px;min-height:48px;cursor:pointer}"
    + ".wppwa-ok:hover{background:#0b0d0b}"
    + ".wppwa-toast{position:fixed;left:50%;top:14px;transform:translate(-50%,-14px);z-index:2147483300;background:#181a17;color:#c8f542;"
    + "font:800 13.5px/1.2 \"Manrope\",\"Noto Sans KR\",\"Noto Sans Thai\",\"Noto Sans Lao\",\"Noto Sans Khmer\",\"Noto Sans Myanmar\",\"Noto Sans Sinhala\",\"Noto Sans Devanagari\",system-ui,sans-serif;"
    + "padding:12px 18px;border-radius:999px;box-shadow:0 20px 40px -18px rgba(12,18,16,.65);opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;max-width:92vw;text-align:center}"
    + ".wppwa-toast[data-on=\"1\"]{opacity:1;transform:translate(-50%,0)}"
    + "body.wppwa-lock{overflow:hidden}"
    + "@media (prefers-reduced-motion:reduce){.wppwa-veil,.wppwa-sheet,.wppwa-cta,.wppwa-toast{transition:none!important}}";

  function ensureStyle() {
    if (document.getElementById("wppwa-css")) return;
    var st = document.createElement("style");
    st.id = "wppwa-css";
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- build banner + modal ---------- */
  function build() {
    if (els) return;
    ensureStyle();

    var bar = document.createElement("div");
    bar.className = "wppwa-bar";
    bar.id = "wppwa-bar";
    bar.setAttribute("role", "region");
    bar.hidden = true;
    bar.innerHTML =
      '<div class="wppwa-in">' +
        '<img class="wppwa-ic" id="wppwa-bic" alt="" width="44" height="44">' +
        '<div class="wppwa-t">' +
          '<strong class="wppwa-t1" data-wppwa-t="bar.title"></strong>' +
          '<span class="wppwa-t2" data-wppwa-t="bar.sub"></span>' +
        '</div>' +
        '<button type="button" class="wppwa-cta" id="wppwa-cta" data-wppwa-t="bar.cta"></button>' +
        '<button type="button" class="wppwa-x" id="wppwa-bx" aria-label="" data-wppwa-aria="close">&#215;</button>' +
      '</div>';

    /* right under the sticky header, in normal flow → never collides with the bottom-right 1초 문의 FAB */
    var anchor = document.querySelector("header.site-header");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(bar, anchor.nextSibling);
    else if (document.querySelector("main") && document.querySelector("main").parentNode) document.querySelector("main").parentNode.insertBefore(bar, document.querySelector("main"));
    else document.body.insertBefore(bar, document.body.firstChild);

    var veil = document.createElement("div");
    veil.className = "wppwa-veil";
    veil.id = "wppwa-veil";
    veil.setAttribute("data-open", "0");
    veil.setAttribute("aria-hidden", "true");
    veil.innerHTML =
      '<div class="wppwa-sheet" id="wppwa-sheet" role="dialog" aria-modal="true" aria-labelledby="wppwa-mtitle">' +
        '<div class="wppwa-hd">' +
          '<img id="wppwa-mic" alt="" width="60" height="60">' +
          '<h2 id="wppwa-mtitle"></h2>' +
          '<button type="button" class="wppwa-x" id="wppwa-mx" aria-label="" data-wppwa-aria="close">&#215;</button>' +
        '</div>' +
        '<p class="wppwa-sub" id="wppwa-msub"></p>' +
        '<div class="wppwa-inapp" id="wppwa-inapp" hidden>' +
          '<a class="wppwa-chrome" id="wppwa-chrome" href="' + intentUrl() + '" rel="noopener">' + ILL.chrome + '<span id="wppwa-chrome-lbl"></span></a>' +
          '<p class="wppwa-inapp-note" id="wppwa-inapp-note"></p>' +
        '</div>' +
        '<div class="wppwa-steps" id="wppwa-steps"></div>' +
        '<div class="wppwa-ft"><button type="button" class="wppwa-ok" id="wppwa-mok" data-wppwa-t="m.ok"></button></div>' +
      '</div>';
    document.body.appendChild(veil);

    var toast = document.createElement("div");
    toast.className = "wppwa-toast";
    toast.id = "wppwa-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);

    els = {
      bar: bar,
      bic: bar.querySelector("#wppwa-bic"),
      cta: bar.querySelector("#wppwa-cta"),
      bx: bar.querySelector("#wppwa-bx"),
      veil: veil,
      sheet: veil.querySelector("#wppwa-sheet"),
      mic: veil.querySelector("#wppwa-mic"),
      title: veil.querySelector("#wppwa-mtitle"),
      sub: veil.querySelector("#wppwa-msub"),
      inapp: veil.querySelector("#wppwa-inapp"),
      chrome: veil.querySelector("#wppwa-chrome"),
      chromeLbl: veil.querySelector("#wppwa-chrome-lbl"),
      inappNote: veil.querySelector("#wppwa-inapp-note"),
      steps: veil.querySelector("#wppwa-steps"),
      mx: veil.querySelector("#wppwa-mx"),
      ok: veil.querySelector("#wppwa-mok"),
      toast: toast
    };
    els.bic.src = ICON_URL;
    els.mic.src = ICON_URL;

    els.cta.addEventListener("click", onCta);
    els.bx.addEventListener("click", dismiss);
    els.mx.addEventListener("click", function () { closeModal(); });
    els.ok.addEventListener("click", function () { closeModal(); });
    veil.addEventListener("click", function (e) { if (e.target === veil) closeModal(); });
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
    document.addEventListener("click", function (e) {
      var trg = e.target && e.target.closest ? e.target.closest("[data-wppwa-open]") : null;
      if (trg) { e.preventDefault(); onCta(); }
    });
  }

  /* ---------- language application ---------- */
  function dotsSpan() {
    var sp = document.createElement("span");
    sp.className = "wppwa-dots";
    sp.setAttribute("aria-hidden", "true");
    sp.innerHTML = "<i></i><i></i><i></i>";
    return sp;
  }
  function setRich(el, key) {
    var s = t(key);
    el.textContent = "";
    var parts = s.split("{dots}");
    for (var i = 0; i < parts.length; i++) {
      if (i) el.appendChild(dotsSpan());
      if (parts[i]) el.appendChild(document.createTextNode(parts[i]));
    }
  }
  function applyLang() {
    if (!els) return;
    var ia = inApp();
    var ios = platform() === "ios";
    var mode = browserName();
    setRich(els.title, ia ? "inapp.title" : "m.title");
    if (ia) {
      els.steps.innerHTML = ios
        ? stepsHtml([[ILL.share, "inapp.ios1.t", "inapp.ios1.s"], [ILL.homeadd, "step.ios2.t", "step.ios2.s"]])
        : "";
    } else {
      els.steps.innerHTML = renderSteps(mode);
    }
    els.steps.hidden = ia && !ios;
    els.inapp.hidden = !(ia && !ios);
    setRich(els.chromeLbl, "inapp.btn.android");
    setRich(els.inappNote, "inapp.note.android");
    var nodes = [].slice.call(document.querySelectorAll("[data-wppwa-t]"));
    nodes.forEach(function (n) { setRich(n, n.getAttribute("data-wppwa-t")); });
    var arias = [].slice.call(document.querySelectorAll("[data-wppwa-aria]"));
    arias.forEach(function (n) { n.setAttribute("aria-label", t(n.getAttribute("data-wppwa-aria"))); });
    els.bar.setAttribute("aria-label", t("bar.title"));
    setRich(els.sub, ia ? (ios ? "inapp.sub.ios" : "inapp.sub.android") : ("m.sub." + mode));
    if (els.toast.getAttribute("data-on") === "1") els.toast.textContent = t("toast.installed");
  }
  function stepsHtml(list) {
    var html = "";
    for (var i = 0; i < list.length; i++) {
      html +=
        '<div class="wppwa-step">' +
          '<span class="wppwa-ill">' + list[i][0] + '</span>' +
          '<div class="wppwa-stx">' +
            '<strong class="wppwa-stt"><span class="wppwa-num" aria-hidden="true">' + (i + 1) + '</span>' +
            '<span data-wppwa-t="' + list[i][1] + '"></span></strong>' +
            '<p class="wppwa-sts" data-wppwa-t="' + list[i][2] + '"></p>' +
          '</div>' +
        '</div>';
    }
    return html;
  }
  function renderSteps(plat) {
    return stepsHtml(stepsFor(plat));
  }

  /* ---------- app-mode / dismissal state ---------- */
  function isStandalone() {
    try {
      if (navigator.standalone === true) return true;
      if (window.matchMedia) {
        if (matchMedia("(display-mode: standalone)").matches) return true;
        if (matchMedia("(display-mode: fullscreen)").matches) return true;
        if (matchMedia("(display-mode: minimal-ui)").matches) return true;
      }
    } catch (e) {}
    /* the manifest start_url is ./?source=pwa → the app was opened from the home screen icon */
    try { if (/(?:^|[?&])source=pwa(?:&|=|$)/.test(location.search || "")) return true; } catch (e) {}
    return false;
  }
  function isOpenedFromIcon() {
    /* remembered the first time the app ran from the home screen icon (standalone) */
    try { return localStorage.getItem(K_OPENED_FROM_ICON) === "1"; } catch (e) { return false; }
  }
  function isJustInstalled() {
    try { return sessionStorage.getItem(K_JUST_INSTALLED_S) === "1"; } catch (e) { return false; }
  }
  function isDismissed() {
    /* × hides the bar for this browser session only — never permanently */
    try { return sessionStorage.getItem(K_DISMISS_S) === "1"; } catch (e) { return false; }
  }
  function clearLegacyStorage() {
    /* the 12-21 build kept × hidden for 14 days and appinstalled hidden forever (localStorage).
       Drop those keys so the bar shows again in the browser until the app is opened from its icon. */
    try {
      localStorage.removeItem(K_LEGACY_DISMISS);
      localStorage.removeItem(K_LEGACY_INSTALLED);
    } catch (e) {}
  }
  function markOpenedFromIcon() {
    if (!isStandalone()) return;
    try { localStorage.setItem(K_OPENED_FROM_ICON, "1"); } catch (e) {}
  }
  function iosInApp() { return platform() === "ios" && inApp(); }
  function refresh() {
    if (!els) return;
    /* iOS in-app browser (Facebook/Messenger/Instagram/KakaoTalk …) has no Add-to-Home-Screen at all →
       never show the install bar there (the guide was a dead end). Safari on iOS still shows the guide. */
    var show = !isStandalone() && !isOpenedFromIcon() && !isJustInstalled() && !isDismissed() && !iosInApp();
    els.bar.hidden = !show;
  }
  function dismiss() {
    /* × = this session only. The sheet's 확인 (m.ok) and its × just close the guide. */
    try { sessionStorage.setItem(K_DISMISS_S, "1"); } catch (e) {}
    refresh();
  }
  function watchDisplayMode() {
    try {
      var mq = window.matchMedia("(display-mode: standalone)");
      if (!mq) return;
      var on = function () { markOpenedFromIcon(); refresh(); };
      if (mq.addEventListener) mq.addEventListener("change", on);
      else if (mq.addListener) mq.addListener(on);
    } catch (e) {}
  }
  function showToast() {
    if (!els) return;
    els.toast.textContent = t("toast.installed");
    els.toast.setAttribute("data-on", "1");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.setAttribute("data-on", "0"); }, 2800);
  }

  /* ---------- modal ---------- */
  function openModal() {
    build();
    applyLang();
    lastFocus = document.activeElement;
    els.veil.setAttribute("data-open", "1");
    els.veil.setAttribute("aria-hidden", "false");
    document.body.classList.add("wppwa-lock");
    setTimeout(function () { try { els.ok.focus({ preventScroll: true }); } catch (e) { try { els.ok.focus(); } catch (e2) {} } }, 40);
  }
  function closeModal() {
    if (!els || els.veil.getAttribute("data-open") !== "1") return;
    els.veil.setAttribute("data-open", "0");
    els.veil.setAttribute("aria-hidden", "true");
    document.body.classList.remove("wppwa-lock");
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ---------- CTA: native prompt when available, else the 2-step guide ---------- */
  function firePrompt() {
    var ev = deferredPrompt;
    if (!ev || typeof ev.prompt !== "function") return false;
    deferredPrompt = null;
    try {
      var res = ev.prompt();
      if (res && typeof res.catch === "function") {
        res.catch(function () { openModal(); });
      }
      if (ev.userChoice && typeof ev.userChoice.then === "function") {
        ev.userChoice.then(function (c) {
          if (c && c.outcome === "accepted") { /* appinstalled fires right after */ }
        }).catch(function () {});
      }
      return true;
    } catch (err) { return false; }
  }
  function onCta() {
    build();
    if (firePrompt()) return;
    openModal();
  }

  /* ---------- live language watch ---------- */
  function watchLang() {
    function rescan() {
      var l = detect();
      if (l !== lang) { lang = l; applyLang(); }
    }
    try {
      var obs = new MutationObserver(rescan);
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
      if (document.body) obs.observe(document.body, { attributes: true, attributeFilter: ["class", "data-store-lang"] });
    } catch (e) {}
    document.addEventListener("click", function () { setTimeout(rescan, 0); }, true);
    document.addEventListener("change", function () { setTimeout(rescan, 0); }, true);
  }

  /* ---------- ?install=1: auto-open prompt / modal (in-app → Chrome intent button) ---------- */
  var autoOpened = false;
  function autoInstall() {
    if (autoOpened || !isInstallLink()) return;
    autoOpened = true;
    if (isStandalone() || isOpenedFromIcon() || isJustInstalled()) return;
    if (iosInApp()) return; /* ?install=1 link opened inside an iPhone app → do not cover the page */
    if (inApp()) { openModal(); return; }
    if (firePrompt()) return;
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (deferredPrompt) {
        clearInterval(iv);
        if (!firePrompt() && els.veil.getAttribute("data-open") !== "1") openModal();
      } else if (tries >= 7) {
        clearInterval(iv);
        if (els.veil.getAttribute("data-open") !== "1" && !isStandalone()) openModal();
      }
    }, 100);
  }

  /* ---------- init ---------- */
  function init() {
    lang = detect();
    clearLegacyStorage();
    markOpenedFromIcon();
    build();
    applyLang();
    refresh();
    watchLang();
    watchDisplayMode();
    document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
    setTimeout(autoInstall, 0);
  }

  /* capture beforeinstallprompt as early as possible (the event can fire before DOMContentLoaded) */
  window.addEventListener("beforeinstallprompt", function (e) {
    try { e.preventDefault(); } catch (err) {}
    deferredPrompt = e;
  });
  window.addEventListener("appinstalled", function () {
    /* installed from the native prompt: hide for the rest of this session only.
       The bar still stays hidden for good once the app is opened from its icon (isStandalone). */
    try { sessionStorage.setItem(K_JUST_INSTALLED_S, "1"); } catch (e) {}
    deferredPrompt = null;
    closeModal();
    if (els) { els.bar.hidden = true; showToast(); }
    else { init(); refresh(); showToast(); }
  });

  window.WPPWA = {
    open: openModal,
    close: closeModal,
    prompt: onCta,
    hide: dismiss,
    refresh: refresh,
    lang: function () { return lang; },
    platform: platform,
    browser: browserName,
    standalone: isStandalone,
    inApp: inApp,
    installLink: isInstallLink,
    intentUrl: intentUrl
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
