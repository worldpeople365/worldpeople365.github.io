/* WorldPeople — home language switch (2026-12-20)
   The first screen (hero + life-service tiles + studio/guide/contact headings)
   speaks 11 languages: ไทย · Tiếng Việt · English · Bahasa Indonesia · ខ្មែរ ·
   မြန်မာ · ລາວ · हिन्दी · O'zbekcha · Русский · 한국어.
   Thai is the default; a language the visitor already chose (localStorage
   'wp-lang', also read by the /life/ pages) or their browser language wins.
   Choosing a language updates <html lang="..."> and stores wp-lang so 구매대행
   and 택배 open in the same language. */
(function () {
  "use strict";

  var LANGS = ["th", "vi", "en", "id", "km", "my", "lo", "hi", "uz", "ru", "ko"];
  var DEFAULT_LANG = "th";
  var MAP = { ko: "ko", en: "en", th: "th", vi: "vi", id: "id", in: "id", hi: "hi", km: "km", my: "my", lo: "lo", uz: "uz", ru: "ru" };

  var T = {
  "kicker": {
    "th": "บริการช่วยเหลือชีวิตในเกาหลี · ชาวต่างชาติยินดีต้อนรับ",
    "vi": "Dịch vụ đời sống tại Hàn · Chào mừng người nước ngoài",
    "en": "Korea life service · foreigners welcome",
    "id": "Layanan hidup di Korea · Warga asing dipersilakan",
    "km": "សេវាជីវិតនៅកូរ៉េ · ស្វាគមន៍ជនបរទេស",
    "my": "ကိုရီးယားနေ့စဉ်ဘဝ ဝန်ဆောင်မှု · နိုင်ငံခြားသားများ ကြိုဆိုပါသည်",
    "lo": "ບໍລິການຊີວິດໃນເກົາຫຼີ · ຍິນດີຕ້ອນຮັບຄົນຕ່າງຊາດ",
    "hi": "कोरिया में रोज़मर्रा की सेवाएँ · विदेशी मेहमानों का स्वागत है",
    "uz": "Koreyada kundalik xizmatlar · Chet elliklar xush kelibsiz",
    "ru": "Сервисы для жизни в Корее · Иностранцам мы рады",
    "ko": "한국 생활 대행 · 외국인 손님 환영"
  },
  "h1": {
    "th": "ส่งแค่รูป <span class=\"hl\">เราจัดการให้</span>",
    "vi": "Chỉ cần gửi ảnh, <span class=\"hl\">chúng tôi làm hết.</span>",
    "en": "Just send a photo. <span class=\"hl\">We do the rest.</span>",
    "id": "Cukup kirim foto. <span class=\"hl\">Sisanya kami urus.</span>",
    "km": "គ្រាន់តែផ្ញើរូបថត <span class=\"hl\">យើងធ្វើឱ្យទាំងអស់</span>",
    "my": "ဓာတ်ပုံပဲ ပို့လိုက်ပါ <span class=\"hl\">ကျန်တာ ကျွန်ုပ်တို့လုပ်ပေးမည်</span>",
    "lo": "ສົ່ງພຽງຮູບມາ <span class=\"hl\">ພວກເຮົາເຮັດໃຫ້ທັງໝົດ</span>",
    "hi": "बस फ़ोटो भेजिए, <span class=\"hl\">बाकी हम कर देंगे।</span>",
    "uz": "Shunchaki rasm yuboring — <span class=\"hl\">qolganini biz qilamiz.</span>",
    "ru": "Просто пришлите фото — <span class=\"hl\">остальное сделаем мы.</span>",
    "ko": "사진만 보내면, <span class=\"hl\">다 해 드려요.</span>"
  },
  "sub": {
    "th": "ฝากซื้อของจากเว็บช้อปปิ้งเกาหลี และจองส่งพัสดุที่ร้านสะดวกซื้อ — ไม่ต้องพิมพ์ภาษาเกาหลี ส่งแค่ไม่กี่รูปก็เสร็จ ราคาบอกเป็นตัวเลขก่อนทุกครั้ง",
    "vi": "Mua hộ hàng trên trang mua sắm Hàn Quốc và gửi bưu kiện tại cửa hàng tiện lợi — không cần gõ tiếng Hàn. Giá báo rõ trước.",
    "en": "Buy-for-me from Korean online shops and parcel booking at convenience stores — no Korean keyboard needed. Exact price first.",
    "id": "Titip beli dari toko online Korea dan pemesanan paket di minimarket — tanpa perlu mengetik bahasa Korea. Harga pasti kami kabari lebih dulu.",
    "km": "ទិញជំនួសពីហាង online កូរ៉េ និងកក់ផ្ញើកញ្ចប់នៅហាងទំនិញ ២៤ ម៉ោង — មិនចាំបាច់វាយភាសាកូរ៉េ។ យើងប្រាប់តម្លៃជាលេខឱ្យដឹងមុន។",
    "my": "ကိုရီးယား online ဆိုင်များမှ ဝယ်ပေးခြင်းနှင့် ဆိုင်များတွင် ပါဆယ်ဘွတ်ကင်လုပ်ခြင်း — ကိုရီးယားစာ မလိုအပ်ပါ။ တန်ဖိုးကို ဂဏန်းနဲ့ အရင်ပြောပြသည်။",
    "lo": "ຝາກຊື້ຈາກເວັບຊື້ຂອງເກົາຫຼີ ແລະ ຈອງສົ່ງພັດສະດຸຢູ່ຮ້ານສະດວກຊື້ — ບໍ່ຕ້ອງພິມພາສາເກົາຫຼີ. ບອກລາຄາເປັນໂຕເລກໃຫ້ກ່ອນ.",
    "hi": "कोरियाई ऑनलाइन शॉपिंग से खरीद सहायता और कन्वीनियंस स्टोर पर पार्सल बुकिंग — कोरियाई टाइप किए बिना। कीमत पहले ही आँकड़ों में बता देंगे।",
    "uz": "Koreya onlayn do'konlaridan xarid yordami va do'konda posilka band qilish — koreyscha klaviatura kerak emas. Narxni avval raqam bilan aytamiz.",
    "ru": "Покупка под заказ в корейских интернет-магазинах и бронирование посылок в магазинах у дома — без корейской клавиатуры. Цену называем цифрами заранее.",
    "ko": "한국 쇼핑몰 구매대행과 편의점 택배 예약 — 한글 입력 없이 사진 몇 장이면 끝. 가격은 미리 숫자로 알려 드려요."
  },
  "buy.tag": {
    "th": "ช้อปปิ้งออนไลน์ · เติมเงินมือถือ",
    "vi": "Mua sắm · Nạp điện thoại",
    "en": "Shopping · Phone top-up",
    "id": "Belanja online · Isi pulsa",
    "km": "ទិញទំនិញអនឡាញ · បញ្ចូលលុយទូរស័ព្ទ",
    "my": "အွန်လိုင်းဈေးဝယ် · ဖုန်းငွေဖြည့်",
    "lo": "ຊື້ຂອງອອນລາຍ · ເຕີມເງິນມືຖື",
    "hi": "ऑनलाइन शॉपिंग · फ़ोन रीचार्ज",
    "uz": "Onlayn xarid · Telefon hisobini to'ldirish",
    "ru": "Онлайн-покупки · Пополнение телефона",
    "ko": "온라인 쇼핑 · 선불폰 충전"
  },
  "buy.title": {
    "th": "ฝากซื้อของ",
    "vi": "Mua hộ",
    "en": "Buy for me",
    "id": "Titip beli",
    "km": "ទិញជំនួស",
    "my": "ဝယ်ပေးမှု",
    "lo": "ຝາກຊື້",
    "hi": "खरीद सहायता",
    "uz": "Xarid yordami",
    "ru": "Покупка под заказ",
    "ko": "구매대행"
  },
  "buy.price": {
    "th": "ชิ้นละ 2,000 วอน",
    "vi": "2.000 won / món",
    "en": "₩2,000 per item",
    "id": "₩2.000 per barang",
    "km": "2,000 វ៉ុន / ការបញ្ជាទិញ",
    "my": "တစ်မှာယူမှု ဝမ် ၂,၀၀၀",
    "lo": "2,000 ວອນ / ອໍເດີ້",
    "hi": "₩2,000 प्रति ऑर्डर",
    "uz": "Har bir buyurtma uchun 2 000 von",
    "ru": "2 000 вон за заказ",
    "ko": "건당 2,000원"
  },
  "buy.priceSub": {
    "th": "ฟรีเมื่อสินค้า 30,000 วอนขึ้นไป · ค่าส่งคิดตามจริง",
    "vi": "Miễn phí khi hàng từ 30.000 won · phí giao hàng theo thực tế",
    "en": "Free when the item is ₩30,000 or more · delivery at actual cost",
    "id": "Gratis jika harga barang ₩30.000 ke atas · ongkir sesuai biaya nyata",
    "km": "ឥតគិតថ្លៃពី 30,000 វ៉ុនឡើងទៅ · ថ្លៃដឹកគិតតាមពិត",
    "my": "ပစ္စည်းတန်ဖိုး ဝမ် ၃၀,၀၀၀ နှင့်အထက် အခမဲ့ · ပို့ခကို အမှန်အတိုင်း",
    "lo": "ຟຣີຕັ້ງແຕ່ 30,000 ວອນຂຶ້ນໄປ · ຄ່າສົ່ງຄິດຕາມຈິງ",
    "hi": "₩30,000 या अधिक के सामान पर मुफ़्त · डिलीवरी असल खर्च पर",
    "uz": "Mahsulot 30 000 vondan boshlab bepul · yetkazish haqiqiy narxda",
    "ru": "Бесплатно при сумме товара от 30 000 вон · доставка по фактической стоимости",
    "ko": "상품가 3만 원 이상이면 무료 · 배송비는 실제 금액 그대로"
  },
  "buy.p1": {
    "th": "ส่งแค่รูปก็พอ — รูปสินค้า ชื่อผู้รับ เบอร์โทร และที่อยู่เกาหลี",
    "vi": "Chỉ cần gửi ảnh — ảnh món hàng, tên người nhận, số điện thoại và địa chỉ tại Hàn",
    "en": "Just send a photo — the item, the receiver's name, phone number and Korean address",
    "id": "Cukup kirim foto — foto barang, nama penerima, nomor telepon dan alamat Korea",
    "km": "គ្រាន់តែផ្ញើរូបថត — រូបទំនិញ ឈ្មោះអ្នកទទួល លេខទូរស័ព្ទ និងអាសយដ្ឋានកូរ៉េ",
    "my": "ဓာတ်ပုံပဲ ပို့ပါ — ပစ္စည်းဓာတ်ပုံ၊ လက်ခံမည့်သူအမည်၊ ဖုန်းနံပါတ်နှင့် ကိုရီးယားလိပ်စာ",
    "lo": "ສົ່ງພຽງຮູບກໍ່ພໍ — ຮູບສິນຄ້າ, ຊື່ຜູ້ຮັບ, ເບີໂທ ແລະ ທີ່ຢູ່ເກົາຫຼີ",
    "hi": "बस फ़ोटो भेजें — सामान की फ़ोटो, पाने वाले का नाम, फ़ोन नंबर और कोरियाई पता",
    "uz": "Faqat rasm yuboring — mahsulot rasmi, qabul qiluvchining ismi, telefon raqami va Koreya manzili",
    "ru": "Просто пришлите фото — товар, имя получателя, номер телефона и корейский адрес",
    "ko": "사진만 보내면 OK — 사고 싶은 물건 사진, 받는 분 이름·전화번호·주소"
  },
  "buy.p2": {
    "th": "เราสั่งซื้อแทนและส่งถึงหน้าบ้านผู้รับให้",
    "vi": "Chúng tôi đặt hàng giúp và giao đến tận cửa nhà người nhận",
    "en": "We order it for you and deliver to the receiver's door",
    "id": "Kami pesankan dan antar sampai depan rumah penerima",
    "km": "យើងបញ្ជាទិញជំនួស ហើយដឹកដល់មុខផ្ទះអ្នកទទួល",
    "my": "ကျွန်ုပ်တို့ မှာယူပြီး လက်ခံမည့်သူ အိမ်တံခါးရှေ့အထိ ပို့ပေးသည်",
    "lo": "ພວກເຮົາສັ່ງຊື້ໃຫ້ ແລະ ສົ່ງຮອດໜ້າບ້ານຜູ້ຮັບ",
    "hi": "हम ऑर्डर करके पाने वाले के घर तक पहुँचा देते हैं",
    "uz": "Biz buyurtma qilib, qabul qiluvchining uy eshigigacha yetkazamiz",
    "ru": "Мы оформим заказ и доставим до двери получателя",
    "ko": "저희가 대신 주문하고, 받는 분 집 앞까지 보내 드려요"
  },
  "buy.p3": {
    "th": "เติมเงินมือถือราคาตามจริง · ไม่มีค่าธรรมเนียม",
    "vi": "Nạp tiền điện thoại trả trước đúng giá · phí 0 won",
    "en": "Prepaid phone top-up at list price · 0 fee",
    "id": "Isi pulsa prabayar sesuai harga asli · biaya 0",
    "km": "បញ្ចូលលុយទូរស័ព្ទក៏តតម្លៃដើមដដែល · គ្មានថ្លៃសេវា",
    "my": "ဖုန်းငွေဖြည့်လည်း မူရင်းစျေးအတိုင်း · ဝန်ဆောင်ခ ၀",
    "lo": "ເຕີມເງິນມືຖືກໍ່ລາຄາເຕັມຄືເກົ່າ · ບໍ່ມີຄ່າບໍລິການ",
    "hi": "प्रीपेड फ़ोन रीचार्ज भी असली कीमत पर · शुल्क 0",
    "uz": "Oldindan to'lovli telefonni to'ldirish ham ortig'i bilan · xizmat haqi 0",
    "ru": "Пополнение предоплатного телефона по номиналу · комиссия 0",
    "ko": "선불폰 충전도 정가 그대로 · 수수료 0원"
  },
  "buy.cta": {
    "th": "สมัครฝากซื้อ",
    "vi": "Đặt mua hộ",
    "en": "Order buy-for-me",
    "id": "Pesan titip beli",
    "km": "ដាក់ពាក្យទិញជំនួស",
    "my": "ဝယ်ပေးမှု လျှောက်ရန်",
    "lo": "ສະໝັກຝາກຊື້",
    "hi": "खरीद सहायता के लिए आवेदन करें",
    "uz": "Xarid yordamiga ariza berish",
    "ru": "Оформить покупку под заказ",
    "ko": "구매대행 신청하기"
  },
  "buy.more": {
    "th": "ดูราคาและขั้นตอน",
    "vi": "Xem giá và quy trình",
    "en": "Prices & steps",
    "id": "Lihat harga & langkah",
    "km": "មើលតម្លៃ និងជំហាន",
    "my": "စျေးနှုန်းနှင့် အဆင့်များ ကြည့်ရန်",
    "lo": "ເບິ່ງລາຄາ ແລະ ຂັ້ນຕອນ",
    "hi": "कीमत और तरीका देखें",
    "uz": "Narx va bosqichlar",
    "ru": "Цены и этапы",
    "ko": "요금과 순서 보기"
  },
  "parcel.tag": {
    "th": "Emart24 · 7-Eleven",
    "vi": "Emart24 · 7-Eleven",
    "en": "Emart24 · 7-Eleven",
    "id": "Emart24 · 7-Eleven",
    "km": "Emart24 · 7-Eleven",
    "my": "Emart24 · 7-Eleven",
    "lo": "Emart24 · 7-Eleven",
    "hi": "Emart24 · 7-Eleven",
    "uz": "Emart24 · 7-Eleven",
    "ru": "Emart24 · 7-Eleven",
    "ko": "이마트24 · 세븐일레븐"
  },
  "parcel.title": {
    "th": "ส่งพัสดุร้านสะดวกซื้อ",
    "vi": "Gửi bưu kiện tiện lợi",
    "en": "Convenience store parcel",
    "id": "Paket minimarket",
    "km": "កញ្ចប់នៅហាងទំនិញ ២៤ ម៉ោង",
    "my": "ဆိုင်မှ ပါဆယ်",
    "lo": "ພັດສະດຸຮ້ານສະດວກຊື້",
    "hi": "कन्वीनियंस स्टोर पार्सल",
    "uz": "Do'kon posilkasi",
    "ru": "Посылка в магазине у дома",
    "ko": "편의점 택배"
  },
  "parcel.price": {
    "th": "ทั่วประเทศ 7,000 วอน",
    "vi": "7.000 won toàn quốc",
    "en": "₩7,000 nationwide",
    "id": "₩7.000 seluruh Korea",
    "km": "ទូទាំងប្រទេស 7,000 វ៉ុន",
    "my": "တစ်နိုင်ငံလုံး ဝမ် ၇,၀၀၀",
    "lo": "ທົ່ວປະເທດ 7,000 ວອນ",
    "hi": "पूरे देश में ₩7,000",
    "uz": "Butun Koreya bo'ylab 7 000 von",
    "ru": "7 000 вон по всей стране",
    "ko": "전국 7,000원"
  },
  "parcel.priceSub": {
    "th": "ราคาเดียวทั้งประเทศ · เชจู/เกาะ 10,000 วอน · รวมค่าส่ง",
    "vi": "Giá cố định · Jeju/hải đảo 10.000 won · đã gồm phí gửi",
    "en": "Flat rate · Jeju & islands ₩10,000 · delivery included",
    "id": "Harga tetap · Jeju & pulau kecil ₩10.000 · sudah termasuk ongkir",
    "km": "តម្លៃតែមួយ · កោះជេជូ/កោះឆ្ងាយ 10,000 វ៉ុន · រួមថ្លៃដឹក",
    "my": "တစ်နှုန်းတည်း · ဂျေဂျူးနှင့် ကျွန်းများ ဝမ် ၁၀,၀၀၀ · ပို့ခပါပြီး",
    "lo": "ລາຄາດຽວ · ເຈຈູ/ເກາະຫ່າງໄກ 10,000 ວອນ · ລວມຄ່າສົ່ງ",
    "hi": "एक ही दाम · जेजू व द्वीप क्षेत्र ₩10,000 · डिलीवरी शामिल",
    "uz": "Yagona narx · Jeju va orollar 10 000 von · yetkazish kiritilgan",
    "ru": "Единая цена · Чеджу и острова 10 000 вон · доставка включена",
    "ko": "정찰제 · 제주·도서산간 10,000원 · 택배비 포함"
  },
  "parcel.p1": {
    "th": "ส่งแค่รูปก็พอ — ชื่อผู้ส่ง-ผู้รับ เบอร์โทร และที่อยู่เกาหลี",
    "vi": "Chỉ cần gửi ảnh — tên người gửi, người nhận, số điện thoại và địa chỉ tại Hàn",
    "en": "Just send photos — sender & receiver names, phone numbers and Korean address",
    "id": "Cukup kirim foto — nama pengirim & penerima, nomor telepon dan alamat Korea",
    "km": "គ្រាន់តែផ្ញើរូបថត — ឈ្មោះអ្នកផ្ញើ-អ្នកទទួល លេខទូរស័ព្ទ និងអាសយដ្ឋានកូរ៉េ",
    "my": "ဓာတ်ပုံပဲ ပို့ပါ — ပို့သူ/လက်ခံသူ အမည်၊ ဖုန်းနံပါတ်နှင့် ကိုရီးယားလိပ်စာ",
    "lo": "ສົ່ງພຽງຮູບກໍ່ພໍ — ຊື່ຜູ້ສົ່ງ-ຜູ້ຮັບ, ເບີໂທ ແລະ ທີ່ຢູ່ເກົາຫຼີ",
    "hi": "बस फ़ोटो भेजें — भेजने वाले व पाने वाले का नाम, फ़ोन नंबर और कोरियाई पता",
    "uz": "Faqat rasm yuboring — jo'natuvchi va qabul qiluvchining ismi, telefon raqami va Koreya manzili",
    "ru": "Просто пришлите фото — имена отправителя и получателя, телефоны и корейский адрес",
    "ko": "사진만 보내면 OK — 보내는 분·받는 분 이름, 전화번호, 주소"
  },
  "parcel.p2": {
    "th": "เราส่งเลขจอง (บาร์โค้ด) ให้ — ที่ร้านกดเลขจองก็เสร็จ",
    "vi": "Chúng tôi gửi mã đặt chỗ (mã vạch) — ra cửa hàng bấm số là xong",
    "en": "We send your booking number (barcode) — type it on the store kiosk and you're done",
    "id": "Kami kirim nomor pemesanan (barcode) — cukup ketik di mesin toko, selesai",
    "km": "យើងផ្ញើលេខកក់ (បារកូដ) ឱ្យ — ចុចលេខនៅម៉ាស៊ីនហាងគ្រាន់តែចប់",
    "my": "ဘွတ်ကင်နံပါတ် (ဘားကုဒ်) ပို့ပေးမည် — ဆိုင်စက်မှာ နံပါတ်နှိပ်လိုက်ရုံ",
    "lo": "ພວກເຮົາສົ່ງເລກຈອງ (ບາໂຄດ) ໃຫ້ — ຢູ່ຮ້ານກົດເລກຈອງກໍ່ຈົບ",
    "hi": "हम बुकिंग नंबर (बारकोड) भेजेंगे — दुकान की मशीन पर नंबर डालिए, काम ख़त्म",
    "uz": "Band qilish raqamini (shtrix-kod) yuboramiz — do'kon qurilmasida raqamni bossangiz bas",
    "ru": "Мы пришлём номер брони (штрихкод) — введите его на терминале в магазине, и всё",
    "ko": "예약번호(바코드)를 보내 드려요 — 매장 기기에 번호만 누르면 끝"
  },
  "parcel.p3": {
    "th": "ไม่ต้องพิมพ์ภาษาเกาหลี ไม่ต้องสมัครสมาชิก · ไม่เกิน 20 กก.",
    "vi": "Không cần gõ tiếng Hàn, không cần đăng ký · dưới 20 kg",
    "en": "No Korean keyboard, no sign-up · up to 20 kg",
    "id": "Tanpa papan ketik Korea, tanpa daftar · maks. 20 kg",
    "km": "មិនត្រូវការក្តារចុចកូរ៉េ មិនត្រូវចុះឈ្មោះ · មិនលើស 20 គីឡូក្រាម",
    "my": "ကိုရီးယားကီးဘုတ် မလို၊ စာရင်းသွင်းမလို · ၂၀ ကီလိုဂရမ်အထိ",
    "lo": "ບໍ່ຕ້ອງຄີບອດເກົາຫຼີ ບໍ່ຕ້ອງສະໝັກສະມາຊິກ · ບໍ່ເກີນ 20 ກິໂລກຣາມ",
    "hi": "कोरियाई कीबोर्ड या साइन-अप की ज़रूरत नहीं · 20 किलो तक",
    "uz": "Koreyscha klaviatura va ro'yxatdan o'tish kerak emas · 20 kg gacha",
    "ru": "Без корейской клавиатуры и регистрации · до 20 кг",
    "ko": "한글 자판·회원가입 없이 · 20kg 이하"
  },
  "parcel.cta": {
    "th": "จองส่งพัสดุ",
    "vi": "Đặt gửi bưu kiện",
    "en": "Book a parcel",
    "id": "Pesan kirim paket",
    "km": "កក់ផ្ញើកញ្ចប់",
    "my": "ပါဆယ် ဘွတ်ကင်လုပ်ရန်",
    "lo": "ຈອງສົ່ງພັດສະດຸ",
    "hi": "पार्सल बुक करें",
    "uz": "Posilka band qilish",
    "ru": "Забронировать посылку",
    "ko": "택배 예약 신청하기"
  },
  "parcel.more": {
    "th": "ดูราคาและขั้นตอนที่ร้าน",
    "vi": "Xem giá và các bước tại cửa hàng",
    "en": "Prices & store steps",
    "id": "Lihat harga & langkah di toko",
    "km": "តម្លៃ និងជំហាននៅហាង",
    "my": "စျေးနှုန်းနှင့် ဆိုင်အဆင့်များ",
    "lo": "ລາຄາ ແລະ ຂັ້ນຕອນຢູ່ຮ້ານ",
    "hi": "कीमत और दुकान के चरण",
    "uz": "Narx va do'kondagi qadamlar",
    "ru": "Цены и шаги в магазине",
    "ko": "가격과 매장 순서"
  },
  "note": {
    "th": "ชำระโดยโอนเงินเท่านั้น · ลบรูปภายใน 7 วันหลังส่งเลขจอง/ยืนยันออเดอร์ · ออเดอร์เกิน 1,000,000 วอน หรือ 10 ชิ้นขึ้นไป ตรวจสอบตัวตนก่อนอนุมัติ · รองรับ 11 ภาษา",
    "vi": "Chỉ thanh toán bằng chuyển khoản · Ảnh được xoá trong vòng 7 ngày sau khi gửi mã đặt chỗ/xác nhận đơn · Đơn trên 1.000.000 won hoặc từ 10 kiện được duyệt sau khi xác minh · 11 ngôn ngữ",
    "en": "Bank transfer only · Photos deleted within 7 days after we send your booking number or order confirmation · Orders over ₩1,000,000 or 10+ parcels are approved after ID check · 11 languages supported",
    "id": "Hanya pembayaran transfer bank · Foto dihapus dalam 7 hari setelah kami kirim nomor pemesanan/konfirmasi · Pesanan di atas ₩1.000.000 atau 10 paket ke atas diproses setelah verifikasi · Mendukung 11 bahasa",
    "km": "បង់ប្រាក់តាមធនាគារតែប៉ុណ្ណោះ · រូបថតលុបចោលក្នុងរយៈពេល 7 ថ្ងៃក្រោយផ្ញើលេខកក់/បញ្ជាក់ការបញ្ជាទិញ · ការបញ្ជាទិញលើស 1,000,000 វ៉ុន ឬ 10 ដងឡើង ត្រូវផ្ទៀងផ្ទាត់អត្តសញ្ញាណមុន · គាំទ្រ 11 ភាសា",
    "my": "ငွေလွှဲဖြင့်သာ ပေးချေရမည် · ဘွတ်ကင်နံပါတ်/အတည်ပြုချက် ပို့ပြီး ၇ ရက်အတွင်း ဓာတ်ပုံဖျက်ပစ်မည် · ဝမ် ၁,၀၀၀,၀၀၀ နှင့်အထက် သို့မဟုတ် ၁၀ ခုနှင့်အထက် မှာယူမှု အတည်ပြုပြီးမှ ဆောင်ရွက်မည် · ဘာသာစကား ၁၁ မျိုး ပံ့ပိုးသည်",
    "lo": "ຈ່າຍທາງໂອນເງິນທະນາຄານຢ່າງດຽວ · ລຶບຮູບພາຍໃນ 7 ມື້ຫຼັງສົ່ງເລກຈອງ/ຢືນຢັນອໍເດີ້ · ອໍເດີ້ 1,000,000 ວອນຂຶ້ນໄປ ຫຼື 10 ລາຍການຂຶ້ນໄປ ກວດສອບຕົວຕົນກ່ອນ · ຮອງຮັບ 11 ພາສາ",
    "hi": "भुगतान केवल बैंक ट्रांसफ़र से · बुकिंग नंबर/ऑर्डर पुष्टि भेजने के 7 दिन के भीतर फ़ोटो मिटा दी जाती हैं · 10,00,000 KRW से अधिक या 10+ ऑर्डर पहचान जाँच के बाद · 11 भाषाएँ उपलब्ध",
    "uz": "To'lov faqat bank o'tkazmasi orqali · Band qilish raqami/buyurtma tasdig'i yuborilgach rasmlar 7 kun ichida o'chiriladi · 1 000 000 vondan yoki 10 tadan ko'p buyurtma shaxsni tekshirgandan keyin · 11 tilda",
    "ru": "Оплата только банковским переводом · Фото удаляем в течение 7 дней после отправки номера брони/подтверждения заказа · Заказы от 1 000 000 вон или от 10 шт. — после проверки личности · Поддержка 11 языков",
    "ko": "결제는 계좌이체만 · 접수 사진은 예약번호(주문 확인)를 보낸 뒤 7일 안에 파기 · 100만 원 이상 주문·10건 이상은 본인 확인 후 진행 · 11개 언어 지원 (한국어 · ไทย · Tiếng Việt · English 외 7개)"
  },
  "svc.kicker": {
    "th": "รวมไว้ที่เดียว",
    "vi": "Tất cả trong một",
    "en": "All in one place",
    "id": "Semua di satu tempat",
    "km": "ជីវិតនៅកូរ៉េ នៅកន្លែងតែមួយ",
    "my": "ကိုရီးယားနေ့စဉ်ဘဝ အားလုံး တစ်နေရာတည်း",
    "lo": "ຊີວິດໃນເກົາຫຼີ ຢູ່ບ່ອນດຽວ",
    "hi": "कोरिया की ज़िंदगी, एक ही जगह",
    "uz": "Koreyadagi hayot bir joyda",
    "ru": "Всё для жизни в Корее в одном месте",
    "ko": "한국 생활 한곳에"
  },
  "svc.title": {
    "th": "เราดูแลเรื่องนี้ให้ด้วย",
    "vi": "Những việc chúng tôi làm thêm cho bạn",
    "en": "More we do for you",
    "id": "Ini juga kami bantu",
    "km": "យើងជួយរឿងនេះដែរ",
    "my": "ဒါတွေလည်း ကျွန်ုပ်တို့ လုပ်ပေးသည်",
    "lo": "ອັນນີ້ກໍ່ພວກເຮົາເຮັດໃຫ້",
    "hi": "ये भी हम आपके लिए करते हैं",
    "uz": "Bularni ham biz qilamiz",
    "ru": "Это мы тоже делаем для вас",
    "ko": "이것도 다 해 드려요"
  },
  "svc.sub": {
    "th": "ร้านค้า เรียนต่อ-ตั้งถิ่นฐาน จองคิวตรวจคนเข้าเมือง เดินทาง-ที่พัก — แตะสิ่งที่ต้องการได้เลย",
    "vi": "Cửa hàng, du học & định cư, đặt lịch xuất nhập cảnh, di chuyển & lưu trú — bấm vào thứ bạn cần.",
    "en": "Store, study & settle, immigration visit booking and travel — tap what you need.",
    "id": "Toko, kuliah & menetap, pendaftaran kunjungan imigrasi, tiket & penginapan — tinggal ketuk yang Anda butuhkan.",
    "km": "ហាង សិក្សា-តាំងទីលំនៅ កក់ជួបអន្តោប្រវេសន៍ សំបុត្រ-កន្លែងស្នាក់នៅ — ចុចអ្វីដែលអ្នកត្រូវការ។",
    "my": "ဆိုင်၊ ပညာသင်နှင့် အခြေချနေထိုင်ရေး၊ လူဝင်မှုကြီးကြပ်ရေး ချိန်းဆိုမှု၊ လက်မှတ်နှင့် တည်းခိုရာ — လိုတာကို နှိပ်လိုက်ပါ။",
    "lo": "ຮ້ານ, ຮຽນຕໍ່-ຕັ້ງຖິ່ນຖານ, ຈອງຄິວກົມຄົນເຂົ້າເມືອງ, ປີ້-ບ່ອນພັກ — ກົດສິ່ງທີ່ຕ້ອງການໄດ້ເລີຍ.",
    "hi": "स्टोर, पढ़ाई-बसना, विज़िट-बुकिंग सहायता और टिकट-ठहरने की जगह — जो चाहिए उसे दबाइए।",
    "uz": "Do'kon, o'qish va joylashish, migratsiya idorasiga tashrif band qilish, transport va turar joy — kerakligini bosing.",
    "ru": "Магазин, учёба и обустройство, запись на визит в миграционную службу, билеты и жильё — нажмите то, что нужно.",
    "ko": "스토어, 유학·정착, 출입국 예약, 교통·숙소까지 — 필요할 때 바로 눌러 보세요."
  },
  "svc.store.t": {
    "th": "ร้านค้า WorldPeople",
    "vi": "Cửa hàng WorldPeople",
    "en": "WorldPeople Store",
    "id": "Toko WorldPeople",
    "km": "ហាង WorldPeople",
    "my": "WorldPeople ဆိုင်",
    "lo": "ຮ້ານ WorldPeople",
    "hi": "WorldPeople स्टोर",
    "uz": "WorldPeople do'koni",
    "ru": "Магазин WorldPeople",
    "ko": "월드피플 스토어"
  },
  "svc.store.d": {
    "th": "อาหารเกาหลี · ฮาลาล · เอเชียมาร์ท · ของใช้ในบ้าน · ความงาม · เครื่องนอน · ห้องครัว",
    "vi": "Thực phẩm Hàn · Halal · chợ châu Á · đồ gia dụng · mỹ phẩm · chăn ga · nhà bếp",
    "en": "Korean groceries · Halal · Asian mart · household · beauty · bedding · kitchen",
    "id": "Bahan makanan Korea · Halal · Asian mart · perlengkapan rumah · kecantikan · alas tidur · dapur",
    "km": "អាហារកូរ៉េ · ហាឡាល់ · ផ្សារអាស៊ី · គ្រឿងប្រើប្រាស់ក្នុងផ្ទះ · សម្ផស្ស · គ្រែក្រាល · ផ្ទះបាយ",
    "my": "ကိုရီးယားစားသောက်ကုန် · ဟာလာလ် · အာရှစူပါမားကတ် · အိမ်သုံးပစ္စည်း · အလှကုန် · အိပ်ရာခင်း · မီးဖိုချောင်",
    "lo": "ອາຫານເກົາຫຼີ · ຮາລານ · ຕະຫຼາດອາຊີ · ເຄື່ອງໃຊ້ໃນເຮືອນ · ຄວາມງາມ · ເຄື່ອງນອນ · ຫ້ອງຄົວ",
    "hi": "कोरियाई किराना · हलाल · एशियन मार्ट · घर का सामान · सौंदर्य · बिस्तर · रसोई",
    "uz": "Koreya oziq-ovqatlari · Halol · Osiyo marketi · uy jihozlari · go'zallik · ko'rpa-to'seklar · oshxona",
    "ru": "Корейские продукты · Халяль · Азиатский маркет · товары для дома · красота · постельное бельё · кухня",
    "ko": "한국 식료품 · 할랄 · 아시아마트 · 생활용품 · 뷰티 · 침구 · 주방"
  },
  "svc.store.go": {
    "th": "เข้าชมร้านค้า",
    "vi": "Xem cửa hàng",
    "en": "Browse the store",
    "id": "Lihat toko",
    "km": "មើលហាង",
    "my": "ဆိုင်ကြည့်ရန်",
    "lo": "ເບິ່ງຮ້ານ",
    "hi": "स्टोर देखें",
    "uz": "Do'konni ko'rish",
    "ru": "Перейти в магазин",
    "ko": "스토어 둘러보기"
  },
  "svc.study.t": {
    "th": "เรียนต่อ · ตั้งถิ่นฐานในเกาหลี",
    "vi": "Du học · Định cư tại Hàn",
    "en": "Study & settle in Korea",
    "id": "Kuliah & menetap di Korea",
    "km": "សិក្សា · តាំងទីលំនៅនៅកូរ៉េ",
    "my": "ကိုရီးယားတွင် ပညာသင်နှင့် အခြေချနေထိုင်ရေး",
    "lo": "ຮຽນຕໍ່ · ຕັ້ງຖິ່ນຖານໃນເກົາຫຼີ",
    "hi": "कोरिया में पढ़ाई व बसना",
    "uz": "Koreyada o'qish va joylashish",
    "ru": "Учёба и жизнь в Корее",
    "ko": "유학 · 정착 대행"
  },
  "svc.study.d": {
    "th": "สำหรับนักเรียนไทย: เรียนภาษา D-4/มหาวิทยาลัย D-2 รับที่สนามบิน เปิดบัญชี ขึ้นทะเบียนคนต่างด้าว",
    "vi": "Cho du học sinh Thái: hỗ trợ nhập học D-4/D-2, đón sân bay, mở tài khoản, thẻ cư trú (ARC)",
    "en": "For Thai students: D-4/D-2 admission support, airport pickup, bank account and ARC, all the way",
    "id": "Untuk pelajar Thailand: dukungan penerimaan D-4/D-2, jemputan bandara, rekening bank, dan pendaftaran orang asing (ARC) sampai selesai",
    "km": "សម្រាប់និស្សិតថៃ៖ ជួយដាក់ពាក្យ D-4/D-2 យកពីព្រលានយន្តហោះ បើកគណនីធនាគារ និងចុះឈ្មោះជនបរទេស (ARC)",
    "my": "ထိုင်းကျောင်းသားများအတွက် D-4/D-2 ကျောင်းဝင်လျှောက်လွှာ၊ လေဆိပ်ကြိုဆိုခြင်း၊ ဘဏ်စာရင်းဖွင့်ခြင်းနှင့် နိုင်ငံခြားသားမှတ်ပုံတင် (ARC) အထိ",
    "lo": "ສຳລັບນັກສຶກສາໄທ: ຊ່ວຍສະໝັກ D-4/D-2, ຮັບທີ່ສະໜາມບິນ, ເປີດບັນຊີທະນາຄານ ແລະ ລົງທະບຽນຄົນຕ່າງດ້າວ (ARC)",
    "hi": "थाई छात्रों के लिए: D-4/D-2 दाख़िले में मदद, एयरपोर्ट पिकअप, बैंक खाता और ARC तक, हर कदम पर साथ",
    "uz": "Tailand talabalari uchun: D-4/D-2 qabulga yordam, aeroportdan kutib olish, bank hisobi va ARC — oxirigacha birga",
    "ru": "Для студентов из Таиланда: помощь с поступлением D-4/D-2, встреча в аэропорту, банковский счёт и ARC — до конца",
    "ko": "태국 학생 한국 유학(D-4·D-2) 입학 지원부터 공항 픽업·통장·외국인등록 동행까지"
  },
  "svc.study.go": {
    "th": "ดูบริการเรียนต่อ",
    "vi": "Xem dịch vụ du học",
    "en": "See study support",
    "id": "Lihat layanan kuliah",
    "km": "មើលសេវាសិក្សា",
    "my": "ပညာသင်ဝန်ဆောင်မှု ကြည့်ရန်",
    "lo": "ເບິ່ງບໍລິການຮຽນຕໍ່",
    "hi": "पढ़ाई सेवा देखें",
    "uz": "O'qish xizmatini ko'rish",
    "ru": "Услуги для учёбы",
    "ko": "유학 대행 보기"
  },
  "svc.visit.t": {
    "th": "ผู้ช่วยจองคิวตรวจคนเข้าเมือง (ฟรี)",
    "vi": "Trợ giúp đặt lịch xuất nhập cảnh (miễn phí)",
    "en": "Visit-booking helper (free)",
    "id": "Bantuan isi pendaftaran kunjungan (gratis)",
    "km": "ជំនួយបំពេញការកក់ជួប (ឥតគិតថ្លៃ)",
    "my": "ချိန်းဆိုမှု ဖြည့်စွက်အကူအညီ (အခမဲ့)",
    "lo": "ຕົວຊ່ວຍປ້ອນການຈອງຄິວ (ຟຣີ)",
    "hi": "विज़िट-बुकिंग फ़ॉर्म सहायता (मुफ़्त)",
    "uz": "Tashrif band qilish yordamchisi (bepul)",
    "ru": "Помощь с записью на визит (бесплатно)",
    "ko": "출입국 방문예약 도우미"
  },
  "svc.visit.d": {
    "th": "เรากรอกหน้าจอจองคิว HiKorea · สำนักงานเขต · Government24 ให้ฟรี",
    "vi": "Chúng tôi nhập giúp màn hình đặt lịch HiKorea · UBND phường · Government24 miễn phí",
    "en": "We fill in your HiKorea · jumin center · Government24 visit booking screen for free",
    "id": "Kami isi layar pendaftaran kunjungan HiKorea · kelurahan (jumin center) · Government24 untuk Anda, gratis",
    "km": "យើងបំពេញអេក្រង់កក់ជួប HiKorea · ការិយាល័យសង្កាត់ · Government24 ជូនដោយឥតគិតថ្លៃ",
    "my": "HiKorea · ရပ်ကွက်ရုံး · Government24 ချိန်းဆိုမှု မျက်နှာပြင်ကို အခမဲ့ ဖြည့်ပေးသည်",
    "lo": "ພວກເຮົາປ້ອນໜ້າຈອງຄິວ HiKorea · ຫ້ອງການເຂດ · Government24 ໃຫ້ຟຣີ",
    "hi": "हम HiKorea · जुमिन सेंटर · Government24 की विज़िट बुकिंग स्क्रीन मुफ़्त में भर देते हैं",
    "uz": "HiKorea · jumin markazi · Government24 tashrif band qilish ekranini bepul to'ldirib beramiz",
    "ru": "Бесплатно заполним за вас экран записи на визит HiKorea · жумин-центр · Government24",
    "ko": "하이코리아 · 주민센터 · 정부24 방문예약 화면 입력을 무료로 도와드려요"
  },
  "svc.visit.go": {
    "th": "ใช้ผู้ช่วยฟรี",
    "vi": "Dùng trợ giúp miễn phí",
    "en": "Use the free helper",
    "id": "Pakai bantuan gratis",
    "km": "ប្រើជំនួយឥតគិតថ្លៃ",
    "my": "အခမဲ့အကူအညီ သုံးရန်",
    "lo": "ໃຊ້ຕົວຊ່ວຍຟຣີ",
    "hi": "मुफ़्त सहायता लें",
    "uz": "Bepul yordamchidan foydalanish",
    "ru": "Воспользоваться бесплатной помощью",
    "ko": "무료 도우미 신청"
  },
  "svc.travel.t": {
    "th": "เดินทาง · ที่พัก",
    "vi": "Di chuyển · Lưu trú",
    "en": "Transport & stays",
    "id": "Tiket & penginapan",
    "km": "សំបុត្រ · កន្លែងស្នាក់នៅ",
    "my": "လက်မှတ်နှင့် တည်းခိုရာ",
    "lo": "ປີ້ · ບ່ອນພັກ",
    "hi": "टिकट व ठहरने की जगह",
    "uz": "Transport · Turar joy",
    "ru": "Билеты · Жильё",
    "ko": "교통 · 숙소 예약처"
  },
  "svc.travel.d": {
    "th": "เว็บจองทางการ 16 แห่ง สำหรับ KTX รถทัวร์ เครื่องบิน ที่พัก พร้อมวิธีกดหน้าจอภาษาเกาหลี · ค่าบริการ 0 วอน",
    "vi": "16 trang đặt chỗ chính thức cho KTX, xe khách, máy bay, khách sạn kèm hướng dẫn màn hình tiếng Hàn · phí 0 won",
    "en": "16 official booking sites for KTX, buses, flights and stays, with Korean-screen step guide · 0 fee",
    "id": "16 situs pemesanan resmi KTX, bus, pesawat, dan penginapan, lengkap dengan panduan langkah layar bahasa Korea · biaya 0",
    "km": "គេហទំព័រកក់ផ្លូវការ 16 សម្រាប់ KTX រថយន្តក្រុង យន្តហោះ និងកន្លែងស្នាក់នៅ ជាមួយការណែនាំអេក្រង់កូរ៉េ · ថ្លៃ 0 វ៉ុន",
    "my": "KTX · ဘတ်စ်ကား · လေကြောင်းလိုင်း · တည်းခိုရာ တရားဝင်ဘွတ်ကင်ဆိုက် ၁၆ ခုနှင့် ကိုရီးယားမျက်နှာပြင် အဆင့်လိုက်လမ်းညွှန် · ဝန်ဆောင်ခ ၀",
    "lo": "ເວັບຈອງທາງການ 16 ແຫ່ງ ສຳລັບ KTX, ລົດເມ, ສາຍການບິນ ແລະ ບ່ອນພັກ ພ້ອມວິທີກົດໜ້າຈໍພາສາເກົາຫຼີ · ຄ່າບໍລິການ 0 ວອນ",
    "hi": "KTX, बस, एयरलाइन और ठहरने की जगह की 16 आधिकारिक बुकिंग साइटें और कोरियाई स्क्रीन का चरण-दर-चरण गाइड · शुल्क 0",
    "uz": "KTX, avtobus, aviakompaniya va turar joyning 16 rasmiy band qilish sayti va koreyscha ekran bo'yicha qadam-baqadam qo'llanma · xizmat haqi 0",
    "ru": "16 официальных сайтов бронирования KTX, автобусов, авиации и жилья с пошаговой инструкцией по корейскому экрану · сбор 0",
    "ko": "KTX · 버스 · 항공 · 숙소 공식 예약처 16곳과 한국어 화면 순서 안내 · 수수료 0원"
  },
  "svc.travel.go": {
    "th": "ดูเว็บจอง",
    "vi": "Xem trang đặt chỗ",
    "en": "See booking links",
    "id": "Lihat tautan pemesanan",
    "km": "មើលគេហទំព័រកក់",
    "my": "ဘွတ်ကင်လင့်ခ်များ ကြည့်ရန်",
    "lo": "ເບິ່ງເວັບຈອງ",
    "hi": "बुकिंग लिंक देखें",
    "uz": "Band qilish havolalarini ko'rish",
    "ru": "Ссылки на бронирование",
    "ko": "예약처 보기"
  },
  "studio.title": {
    "th": "บริการของสตูดิโอ",
    "vi": "Dịch vụ studio",
    "en": "Studio services",
    "id": "Layanan studio",
    "km": "សេវាស្ទូឌីយោ",
    "my": "စတူဒီယို ဝန်ဆောင်မှုများ",
    "lo": "ບໍລິການສະຕູດິໂອ",
    "hi": "स्टूडियो सेवाएँ",
    "uz": "Studiya xizmatlari",
    "ru": "Услуги студии",
    "ko": "스튜디오 서비스"
  },
  "studio.sub": {
    "th": "สินค้า ภาพถ่ายติดบัตร หนังสือภาพ คอนเทนต์หลายภาษา และดนตรี 10 ชั่วโมง — ผลิตโดย WorldPeople",
    "vi": "Hàng hóa, ảnh thẻ, sách ảnh, nội dung đa ngôn ngữ và nhạc 10 giờ — do WorldPeople tự làm.",
    "en": "Goods, ID photos, photo books, multilingual content and 10-hour music — made by WorldPeople.",
    "id": "Barang cetak, foto ID, buku foto, konten multibahasa, dan musik 10 jam — dibuat langsung oleh WorldPeople.",
    "km": "ទំនិញ រូបថតអត្តសញ្ញាណ សៀវភៅរូបថត ខ្លឹមសារពហុភាសា និងតន្ត្រី 10 ម៉ោង — ផលិតដោយ WorldPeople។",
    "my": "ပစ္စည်းများ၊ ဓာတ်ပုံ၊ ဓာတ်ပုံစာအုပ်၊ ဘာသာစကားစုံ အကြောင်းအရာနှင့် ၁၀ နာရီ တေးဂီတ — WorldPeople ကိုယ်တိုင် ဖန်တီးသည်။",
    "lo": "ສິນຄ້າ, ຮູບຕິດບັດ, ປຶ້ມຮູບ, ເນື້ອຫາຫຼາຍພາສາ ແລະ ດົນຕີ 10 ຊົ່ວໂມງ — ຜະລິດໂດຍ WorldPeople.",
    "hi": "गुड्स, आईडी फ़ोटो, फ़ोटो बुक, बहुभाषी कंटेंट और 10 घंटे का संगीत — सब WorldPeople ख़ुद बनाता है।",
    "uz": "Buyumlar, ID-rasm, foto kitob, ko'p tilli kontent va 10 soatlik musiqa — hammasini WorldPeople o'zi tayyorlaydi.",
    "ru": "Товары, фото на документы, фотокниги, мультиязычный контент и 10-часовая музыка — всё делаем сами в WorldPeople.",
    "ko": "굿즈, 증명사진, 사진책, 다국어 콘텐츠, 10시간 음악 — 월드피플이 직접 만드는 것들."
  },
  "studio.goods.t": {
    "th": "สินค้า · สติกเกอร์และเสื้อยืด",
    "vi": "Hàng hóa · Sticker & Áo thun",
    "en": "Goods · Stickers & T-shirts",
    "id": "Barang · Stiker & Kaos",
    "km": "ទំនិញ · ស្ទីកគ័រ និងអាវ",
    "my": "ပစ္စည်းများ · စတီကာနှင့် တီရှပ်အင်္ကျီ",
    "lo": "ສິນຄ້າ · ສະຕິກເກີ ແລະ ເສື້ອຍືດ",
    "hi": "गुड्स · स्टिकर और टी-शर्ट",
    "uz": "Buyumlar · Stikerlar va futbolkalar",
    "ru": "Товары · Стикеры и футболки",
    "ko": "굿즈 · 스티커 & 티셔츠"
  },
  "studio.goods.d": {
    "th": "สติกเกอร์อาชีพ 30 แบบ · เสื้อยืดสองหน้า 15 แบบ · สมุดระบายสี — เริ่ม 3.55 ดอลลาร์",
    "vi": "30 sticker nghề nghiệp · 15 áo thun hai mặt · sách tô màu — từ $3.55",
    "en": "30 job stickers · 15 double-sided T-shirts · coloring books — from $3.55",
    "id": "30 stiker profesi · 15 kaos dua sisi · buku mewarnai — mulai $3,55",
    "km": "ស្ទីកគ័រមុខរបរ 30 ប្រភេទ · អាវពីរជាន់ 15 ប្រភេទ · សៀវភៅលំអង — ចាប់ពី $3.55",
    "my": "အလုပ်အကိုင် စတီကာ ၃၀ မျိုး · နှစ်ဖက်ပုံနှိပ် တီရှပ် ၁၅ မျိုး · အရောင်ခြယ်စာအုပ် — $3.55 မှစ၍",
    "lo": "ສະຕິກເກີອາຊີບ 30 ແບບ · ເສື້ອຍືດສອງດ້ານ 15 ແບບ · ປຶ້ມລະບາຍສີ — ເລີ່ມ $3.55",
    "hi": "30 पेशा-आधारित स्टिकर · 15 दोनों तरफ़ छपी टी-शर्ट · रंग भरने की किताबें — $3.55 से",
    "uz": "30 kasb stikeri · 15 ikki tomonlama futbolka · bo'yash kitoblari — $3.55 dan",
    "ru": "30 стикеров профессий · 15 двусторонних футболок · раскраски — от $3,55",
    "ko": "직업 스티커 30종 · 양면 티셔츠 15종 · 컬러링북 — $3.55부터"
  },
  "studio.goods.go": {
    "th": "ดูสินค้า",
    "vi": "Xem hàng hóa",
    "en": "See goods",
    "id": "Lihat barang",
    "km": "មើលទំនិញ",
    "my": "ပစ္စည်းများ ကြည့်ရန်",
    "lo": "ເບິ່ງສິນຄ້າ",
    "hi": "गुड्स देखें",
    "uz": "Buyumlarni ko'rish",
    "ru": "Смотреть товары",
    "ko": "굿즈 보기"
  },
  "studio.idphoto.t": {
    "th": "รูปติดบัตรชุดสูท AI",
    "vi": "Ảnh thẻ vest AI",
    "en": "AI suit ID photo",
    "id": "Foto ID jas AI",
    "km": "រូបថតអត្តសញ្ញាណពាក់អាវឈុត AI",
    "my": "AI ဝတ်စုံ ဓာတ်ပုံ",
    "lo": "ຮູບຕິດບັດໃສ່ຊຸດ AI",
    "hi": "AI सूट आईडी फ़ोटो",
    "uz": "AI kostyumli ID-rasm",
    "ru": "AI-фото на документы в костюме",
    "ko": "AI 정장 증명사진"
  },
  "studio.idphoto.d": {
    "th": "เซลฟี่ 1 รูป → รูปชุดสูทสำหรับวีซ่า หนังสือเดินทาง และเรซูเม่ · 48 ชั่วโมง · เริ่ม 3.90 ดอลลาร์",
    "vi": "Một ảnh selfie → ảnh mặc vest cho visa, hộ chiếu, CV · 48 giờ · từ $3.90",
    "en": "One selfie → suit photo for visa, passport and resume · 48 hours · from $3.90",
    "id": "Satu selfie → foto berjas untuk visa, paspor, dan CV · 48 jam · mulai $3,90",
    "km": "Selfie មួយរូប → រូបពាក់អាវឈុតសម្រាប់ទិដ្ឋាការ លិខិតឆ្លងដែន និង CV · 48 ម៉ោង · ចាប់ពី $3.90",
    "my": "Selfie တစ်ပုံ → ဗီဇာ၊ နိုင်ငံကူးလက်မှတ်၊ CV အတွက် ဝတ်စုံဓာတ်ပုံ · ၄၈ နာရီ · $3.90 မှစ၍",
    "lo": "ເຊວຟີ 1 ຮູບ → ຮູບໃສ່ຊຸດສຳລັບວີຊາ ໜັງສືຜ່ານແດນ ແລະ CV · 48 ຊົ່ວໂມງ · ເລີ່ມ $3.90",
    "hi": "एक सेल्फ़ी → वीज़ा, पासपोर्ट और रिज़्यूमे के लिए सूट फ़ोटो · 48 घंटे · $3.90 से",
    "uz": "Bitta selfi → viza, pasport va rezyume uchun kostyumli rasm · 48 soat · $3.90 dan",
    "ru": "Одно селфи → фото в костюме для визы, паспорта и резюме · 48 часов · от $3,90",
    "ko": "셀카 한 장 → 비자·여권·이력서용 정장 사진 · 48시간 · $3.90부터"
  },
  "studio.idphoto.go": {
    "th": "ดูรูปติดบัตร",
    "vi": "Xem ảnh thẻ",
    "en": "See ID photos",
    "id": "Lihat foto ID",
    "km": "មើលរូបថតអត្តសញ្ញាណ",
    "my": "ဓာတ်ပုံကြည့်ရန်",
    "lo": "ເບິ່ງຮູບຕິດບັດ",
    "hi": "आईडी फ़ोटो देखें",
    "uz": "ID-rasmlarni ko'rish",
    "ru": "Смотреть фото на документы",
    "ko": "증명사진 보기"
  },
  "studio.showcase.t": {
    "th": "โชว์เคส",
    "vi": "Showcase",
    "en": "Showcase",
    "id": "Showcase",
    "km": "ការបង្ហាញ",
    "my": "ပြခန်း",
    "lo": "ໂຊເຄສ",
    "hi": "शोकेस",
    "uz": "Showcase",
    "ru": "Витрина работ",
    "ko": "쇼케이스"
  },
  "studio.showcase.d": {
    "th": "YouTube Shorts · หนังสือ Amazon KDP · สินค้า รวมไว้ในหน้าเดียว",
    "vi": "YouTube Shorts · sách Amazon KDP · hàng hóa — tất cả trên một màn hình",
    "en": "YouTube Shorts · Amazon KDP books · goods — all on one screen",
    "id": "YouTube Shorts · buku Amazon KDP · barang — semua dalam satu layar",
    "km": "YouTube Shorts · សៀវភៅ Amazon KDP · ទំនិញ — ក្នុងអេក្រង់តែមួយ",
    "my": "YouTube Shorts · Amazon KDP စာအုပ် · ပစ္စည်းများ — မျက်နှာပြင်တစ်ခုတည်းတွင်",
    "lo": "YouTube Shorts · ປຶ້ມ Amazon KDP · ສິນຄ້າ — ໃນໜ້າດຽວ",
    "hi": "YouTube Shorts · Amazon KDP किताबें · गुड्स — एक ही स्क्रीन पर",
    "uz": "YouTube Shorts · Amazon KDP kitoblari · buyumlar — bitta ekranda",
    "ru": "YouTube Shorts · книги Amazon KDP · товары — всё на одном экране",
    "ko": "유튜브 쇼츠 · 아마존 KDP 책 · 굿즈를 한 화면에"
  },
  "studio.showcase.go": {
    "th": "ดูโชว์เคส",
    "vi": "Xem showcase",
    "en": "See showcase",
    "id": "Lihat showcase",
    "km": "មើលការបង្ហាញ",
    "my": "ပြခန်းကြည့်ရန်",
    "lo": "ເບິ່ງໂຊເຄສ",
    "hi": "शोकेस देखें",
    "uz": "Showcase ni ko'rish",
    "ru": "Смотреть витрину",
    "ko": "쇼케이스 보기"
  },
  "studio.photobook.t": {
    "th": "สมุดภาพ · โฟโต้บุ๊ก",
    "vi": "Sách ảnh · Photobook",
    "en": "Photo books",
    "id": "Buku foto · Photobook",
    "km": "សៀវភៅរូបថត · Photobook",
    "my": "ဓာတ်ပုံစာအုပ် · Photobook",
    "lo": "ປຶ້ມຮູບ · ໂຟໂຕບຸ໊ກ",
    "hi": "फ़ोटो बुक · फ़ोटोबुक",
    "uz": "Foto kitob · Fotobook",
    "ru": "Фотокниги",
    "ko": "사진책 · 포토북"
  },
  "studio.photobook.d": {
    "th": "สมุดภาพ 30–80 หน้าจากรูปของคุณเอง · เริ่ม 60,000 วอน · 5 วัน",
    "vi": "Sách ảnh 30–80 trang làm từ ảnh của bạn · từ 60.000 won · 5 ngày",
    "en": "30–80 page photo book made from your own photos · from ₩60,000 · 5 days",
    "id": "Buku foto 30–80 halaman dari foto Anda sendiri · mulai ₩60.000 · 5 hari",
    "km": "សៀវភៅរូបថត 30–80 ទំព័រពីរូបថតរបស់អ្នក · ចាប់ពី 60,000 វ៉ុន · 5 ថ្ងៃ",
    "my": "သင့်ဓာတ်ပုံများနှင့် ပြုလုပ်သော ၃၀–၈၀ စာမျက်နှာ ဓာတ်ပုံစာအုပ် · ဝမ် ၆၀,၀၀၀ မှစ၍ · ၅ ရက်",
    "lo": "ປຶ້ມຮູບ 30–80 ໜ້າຈາກຮູບຂອງທ່ານເອງ · ເລີ່ມ 60,000 ວອນ · 5 ມື້",
    "hi": "आपकी अपनी तस्वीरों से 30–80 पन्नों की फ़ोटो बुक · ₩60,000 से · 5 दिन",
    "uz": "O'z rasmlaringizdan 30–80 betlik foto kitob · 60 000 vondan · 5 kun",
    "ru": "Фотокнига на 30–80 страниц из ваших фото · от 60 000 вон · 5 дней",
    "ko": "내 사진으로 만드는 30~80쪽 사진책 · 60,000원부터 · 5일"
  },
  "studio.photobook.go": {
    "th": "ดูสมุดภาพ",
    "vi": "Xem sách ảnh",
    "en": "See photo books",
    "id": "Lihat buku foto",
    "km": "មើលសៀវភៅរូបថត",
    "my": "ဓာတ်ပုံစာအုပ် ကြည့်ရန်",
    "lo": "ເບິ່ງປຶ້ມຮູບ",
    "hi": "फ़ोटो बुक देखें",
    "uz": "Foto kitobni ko'rish",
    "ru": "Смотреть фотокниги",
    "ko": "사진책 보기"
  },
  "studio.multi.t": {
    "th": "คอนเทนต์หลายภาษา",
    "vi": "Nội dung đa ngôn ngữ",
    "en": "Multilingual content",
    "id": "Konten multibahasa",
    "km": "ខ្លឹមសារពហុភាសា",
    "my": "ဘာသာစကားစုံ အကြောင်းအရာ",
    "lo": "ເນື້ອຫາຫຼາຍພາສາ",
    "hi": "बहुभाषी कंटेंट",
    "uz": "Ko'p tilli kontent",
    "ru": "Мультиязычный контент",
    "ko": "다국어 콘텐츠"
  },
  "studio.multi.d": {
    "th": "การ์ดข่าวความปลอดภัยและร้านค้าภาษาไทย-เวียดนาม พร้อมวิดีโอ 60 วินาที · เริ่ม 59,000 วอน",
    "vi": "Card news an toàn và cửa hàng bằng tiếng Thái, tiếng Việt kèm video 60 giây · từ 59.000 won",
    "en": "Thai and Vietnamese safety and shop card news and 60-second videos · from ₩59,000",
    "id": "Card news keselamatan dan toko dalam bahasa Thailand & Vietnam plus video 60 detik · mulai ₩59.000",
    "km": "កាតព័ត៌មានសុវត្ថិភាព និងហាងជាភាសាថៃ-វៀតណាម និងវីដេអូ 60 វិនាទី · ចាប់ពី 59,000 វ៉ុន",
    "my": "ထိုင်း-ဗီယက်နမ် ဘာသာဖြင့် ဘေးကင်းရေးနှင့် ဆိုင်ကတ်သတင်းနှင့် ၆၀ စက္ကန့် ဗီဒီယို · ဝမ် ၅၉,၀၀၀ မှစ၍",
    "lo": "ຄາດຂ່າວຄວາມປອດໄພ ແລະ ຮ້ານຄ້າ ພາສາໄທ-ຫວຽດນາມ ແລະ ວິດີໂອ 60 ວິນາທີ · ເລີ່ມ 59,000 ວອນ",
    "hi": "थाई-वियतनामी में सुरक्षा व दुकान कार्ड न्यूज़ और 60 सेकंड का वीडियो · ₩59,000 से",
    "uz": "Tay va vetnam tillarida xavfsizlik va do'kon kartochkalari hamda 60 soniyalik video · 59 000 vondan",
    "ru": "Карточки по безопасности и для магазинов на тайском и вьетнамском и 60-секундные видео · от 59 000 вон",
    "ko": "태국어·베트남어 안전·매장 카드뉴스와 60초 영상 · 59,000원부터"
  },
  "studio.multi.go": {
    "th": "ดูแพ็กเกจ",
    "vi": "Xem gói",
    "en": "See packages",
    "id": "Lihat paket",
    "km": "មើលកញ្ចប់",
    "my": "ပက်ကေ့ချ် ကြည့်ရန်",
    "lo": "ເບິ່ງແພັກເກດ",
    "hi": "पैकेज देखें",
    "uz": "Paketlarni ko'rish",
    "ru": "Смотреть пакеты",
    "ko": "패키지 보기"
  },
  "studio.bgm.t": {
    "th": "BGM 10 ชั่วโมง",
    "vi": "Nhạc nền 10 giờ",
    "en": "10-hour BGM",
    "id": "BGM 10 jam",
    "km": "BGM 10 ម៉ោង",
    "my": "၁၀ နာရီ BGM",
    "lo": "BGM 10 ຊົ່ວໂມງ",
    "hi": "10 घंटे का BGM",
    "uz": "10 soatlik BGM",
    "ru": "10-часовой BGM",
    "ko": "10시간 BGM"
  },
  "studio.bgm.d": {
    "th": "เพลง 10 ชั่วโมงไม่มีโฆษณา 6 ชุด สำหรับนอน สมาธิ คาเฟ่ และคลับ",
    "vi": "6 bản nhạc 10 giờ không quảng cáo cho ngủ, thiền, quán cà phê và club",
    "en": "6 ad-free 10-hour tracks for sleep, meditation, café and club",
    "id": "6 lagu 10 jam tanpa iklan untuk tidur, meditasi, kafe, dan klub",
    "km": "តន្ត្រី 10 ម៉ោងគ្មានពាណិជ្ជកម្ម 6 បទ សម្រាប់ដេក សមាធិ ហាងកាហ្វេ និងក្លឹប",
    "my": "ကြော်ငြာမပါ ၁၀ နာရီ အိပ်စက်ခြင်း · တရားထိုင်ခြင်း · ကော်ဖီဆိုင် · ကလပ် တေးဂီတ ၆ ပုဒ်",
    "lo": "ດົນຕີ 10 ຊົ່ວໂມງບໍ່ມີໂຄສະນາ 6 ຊຸດ ສຳລັບນອນ ສະມາທິ ຮ້ານກາເຟ ແລະ ຄລັບ",
    "hi": "बिना विज्ञापन 10 घंटे का नींद, ध्यान, कैफ़े और क्लब संगीत — 6 ट्रैक",
    "uz": "Reklamasiz 10 soatlik uyqu, meditatsiya, kafe va klub musiqasi — 6 ta trek",
    "ru": "6 треков по 10 часов без рекламы для сна, медитации, кафе и клуба",
    "ko": "광고 없는 10시간 수면·명상·카페·클럽 음악 6편"
  },
  "studio.bgm.go": {
    "th": "ดูเพลง",
    "vi": "Xem nhạc",
    "en": "See music",
    "id": "Lihat musik",
    "km": "មើលតន្ត្រី",
    "my": "တေးဂီတ ကြည့်ရန်",
    "lo": "ເບິ່ງດົນຕີ",
    "hi": "संगीत देखें",
    "uz": "Musiqani ko'rish",
    "ru": "Слушать музыку",
    "ko": "음악 보기"
  },
  "guide.kicker": {
    "th": "คู่มือฟรี",
    "vi": "Hướng dẫn miễn phí",
    "en": "Free guides",
    "id": "Panduan gratis",
    "km": "មគ្គុទ្ទេសក៍ឥតគិតថ្លៃ",
    "my": "အခမဲ့ လမ်းညွှန်များ",
    "lo": "ຄູ່ມືຟຣີ",
    "hi": "मुफ़्त गाइड",
    "uz": "Bepul qo'llanmalar",
    "ru": "Бесплатные гайды",
    "ko": "무료 가이드"
  },
  "guide.title": {
    "th": "อ่านก่อน ใช้ชีวิตในเกาหลีง่ายขึ้น",
    "vi": "Đọc trước để sống ở Hàn dễ hơn",
    "en": "Read first, live easier in Korea",
    "id": "Baca dulu, hidup di Korea lebih mudah",
    "km": "អានមុន ទើបរស់នៅកូរ៉េងាយស្រួល",
    "my": "အရင်ဖတ်ထားပါ ကိုရီးယားမှာ နေထိုင်ရပိုလွယ်မည်",
    "lo": "ອ່ານກ່ອນ ໃຊ້ຊີວິດໃນເກົາຫຼີງ່າຍຂຶ້ນ",
    "hi": "पहले पढ़िए, कोरिया में ज़िंदगी आसान बनाइए",
    "uz": "Avval o'qing — Koreyada yashash osonroq bo'ladi",
    "ru": "Прочитайте заранее — жить в Корее станет проще",
    "ko": "한국 생활, 미리 읽고 시작하세요"
  },
  "guide.sub": {
    "th": "เงินเดือน-ประกันสังคม-ภาษีปลายปี ธนาคาร-โอนเงินต่างประเทศ โรงพยาบาล-ประกันสุขภาพ วีซ่า-เข้าประเทศ มารยาทในชีวิตประจำวัน — คู่มือฟรีใน 한국어 · English · ไทย · Tiếng Việt",
    "vi": "Lương, bảo hiểm, quyết toán thuế, ngân hàng, chuyển tiền, bệnh viện, bảo hiểm y tế, visa, phép tắc hằng ngày — hướng dẫn miễn phí bằng tiếng Hàn, Anh, Thái, Việt.",
    "en": "Salary, insurance and year-end tax, banking and remittance, hospitals and health insurance, visas, everyday etiquette — free guides in Korean, English, Thai and Vietnamese.",
    "id": "Gaji, jaminan sosial & pajak akhir tahun, bank & transfer, rumah sakit & asuransi kesehatan, visa & masuk Korea, etika sehari-hari — panduan gratis dalam bahasa Korea, Inggris, Thailand, dan Vietnam.",
    "km": "ប្រាក់ខែ · ការធានារ៉ាប់រង · ពន្ធចុងឆ្នាំ ធនាគារ · ផ្ញើប្រាក់ មន្ទីរពេទ្យ · ធានារ៉ាប់រងសុខភាព ទិដ្ឋាការ · ចូលប្រទេស មរយាទប្រចាំថ្ងៃ — មគ្គុទ្ទេសក៍ឥតគិតថ្លៃ ជាភាសាកូរ៉េ អង់គ្លេស ថៃ និងវៀតណាម។",
    "my": "လစာ · လူမှုဖူလုံရေး · နှစ်ကုန်အခွန် ဘဏ် · နိုင်ငံခြားငွေလွှဲ ဆေးရုံ · ကျန်းမာရေးအာမခံ ဗီဇာ · ဝင်ရောက်ခြင်း နေ့စဉ်အမူအကျင့် — ကိုရီးယား၊ အင်္ဂလိပ်၊ ထိုင်း၊ ဗီယက်နမ် ဘာသာဖြင့် အခမဲ့ လမ်းညွှန်။",
    "lo": "ເງິນເດືອນ · ປະກັນສັງຄົມ · ພາສີປາຍປີ ທະນາຄານ · ໂອນເງິນ ໂຮງໝໍ · ປະກັນສຸຂະພາບ ວີຊາ · ເຂົ້າເມືອງ ມາລະຍາດໃນຊີວິດປະຈຳວັນ — ຄູ່ມືຟຣີ ພາສາເກົາຫຼີ ອັງກິດ ໄທ ແລະ ຫວຽດນາມ.",
    "hi": "वेतन · सामाजिक बीमा · सालाना टैक्स, बैंक · विदेशी रेमिटेंस, अस्पताल · स्वास्थ्य बीमा, वीज़ा · प्रवेश, रोज़मर्रा के शिष्टाचार — कोरियाई, अंग्रेज़ी, थाई और वियतनामी में मुफ़्त गाइड।",
    "uz": "Ish haqi · ijtimoiy sug'urta · yillik soliq, bank · pul o'tkazmalari, shifoxona · tibbiy sug'urta, viza · kirish, kundalik odob — koreys, ingliz, tay va vetnam tillarida bepul qo'llanmalar.",
    "ru": "Зарплата, страховые взносы и годовой налог, банк и переводы, больница и медстраховка, виза и въезд, бытовой этикет — бесплатные гайды на корейском, английском, тайском и вьетнамском.",
    "ko": "급여·4대보험·연말정산, 은행·해외송금, 병원·건강보험, 비자·입국, 생활 에티켓 — 한국어·English·ไทย·Tiếng Việt로 정리한 무료 가이드."
  },
  "guide.c1": {
    "th": "เงินเดือน-ประกัน-ภาษี",
    "vi": "Lương & thuế",
    "en": "Salary & tax",
    "id": "Gaji & pajak",
    "km": "ប្រាក់ខែ · ពន្ធ",
    "my": "လစာ · အခွန်",
    "lo": "ເງິນເດືອນ · ພາສີ",
    "hi": "वेतन और टैक्स",
    "uz": "Ish haqi va soliq",
    "ru": "Зарплата и налоги",
    "ko": "급여·4대보험·연말정산"
  },
  "guide.c2": {
    "th": "ธนาคาร-โอนเงิน",
    "vi": "Ngân hàng & chuyển tiền",
    "en": "Banking & remittance",
    "id": "Bank & transfer",
    "km": "ធនាគារ · ផ្ញើប្រាក់",
    "my": "ဘဏ် · ငွေလွှဲ",
    "lo": "ທະນາຄານ · ໂອນເງິນ",
    "hi": "बैंक और रेमिटेंस",
    "uz": "Bank va pul o'tkazmasi",
    "ru": "Банк и переводы",
    "ko": "은행·송금"
  },
  "guide.c3": {
    "th": "โรงพยาบาล-ประกัน",
    "vi": "Bệnh viện & bảo hiểm",
    "en": "Hospitals & insurance",
    "id": "Rumah sakit & asuransi",
    "km": "មន្ទីរពេទ្យ · ធានារ៉ាប់រង",
    "my": "ဆေးရုံ · အာမခံ",
    "lo": "ໂຮງໝໍ · ປະກັນ",
    "hi": "अस्पताल और बीमा",
    "uz": "Shifoxona va sug'urta",
    "ru": "Больница и страховка",
    "ko": "병원·건강보험"
  },
  "guide.c4": {
    "th": "วีซ่า-เข้าประเทศ",
    "vi": "Visa & nhập cảnh",
    "en": "Visa & entry",
    "id": "Visa & masuk",
    "km": "ទិដ្ឋាការ · ចូលប្រទេស",
    "my": "ဗီဇာ · ဝင်ရောက်ခြင်း",
    "lo": "ວີຊາ · ເຂົ້າເມືອງ",
    "hi": "वीज़ा और प्रवेश",
    "uz": "Viza va kirish",
    "ru": "Виза и въезд",
    "ko": "비자·입국"
  },
  "guide.c5": {
    "th": "มารยาทในเกาหลี",
    "vi": "Phép tắc hằng ngày",
    "en": "Everyday etiquette",
    "id": "Etika sehari-hari",
    "km": "មរយាទប្រចាំថ្ងៃ",
    "my": "နေ့စဉ် အမူအကျင့်",
    "lo": "ມາລະຍາດປະຈຳວັນ",
    "hi": "रोज़मर्रा के शिष्टाचार",
    "uz": "Kundalik odob",
    "ru": "Бытовой этикет",
    "ko": "생활 에티켓"
  },
  "guide.cta": {
    "th": "ดูคู่มือทั้งหมด",
    "vi": "Xem tất cả hướng dẫn",
    "en": "See all guides",
    "id": "Lihat semua panduan",
    "km": "មើលមគ្គុទ្ទេសក៍ទាំងអស់",
    "my": "လမ်းညွှန်အားလုံး ကြည့်ရန်",
    "lo": "ເບິ່ງຄູ່ມືທັງໝົດ",
    "hi": "सभी गाइड देखें",
    "uz": "Barcha qo'llanmalarni ko'rish",
    "ru": "Все гайды",
    "ko": "가이드 전체 보기"
  },
  "contact.title": {
    "th": "มีอะไรสงสัยถามมาได้เลย",
    "vi": "Cứ hỏi chúng tôi bất cứ điều gì",
    "en": "Ask us anything",
    "id": "Tanya apa saja",
    "km": "សួរអ្វីក៏បាន",
    "my": "ဘာမဆို မေးနိုင်ပါသည်",
    "lo": "ສົງໄສຫຍັງ ຖາມໄດ້ເລີຍ",
    "hi": "कुछ भी पूछिए",
    "uz": "Savolingizni bering",
    "ru": "Спрашивайте что угодно",
    "ko": "무엇이든 물어보세요"
  },
  "contact.sub": {
    "th": "ถ้าสงสัยเรื่องราคาหรือกำหนดการ ส่งอีเมลมาที่ <a href=\"mailto:pash1111111111@gmail.com\">pash1111111111@gmail.com</a> — เราตอบกลับภายใน 1 วันทำการ หรือกดปุ่ม <strong>สอบถาม 1 วินาที</strong> ที่มุมขวาล่างก็ได้ รายละเอียดช่องทางติดต่อเพิ่มเติมอยู่ใน<a href=\"/contact/\">หน้าติดต่อ</a>",
    "vi": "Nếu bạn thắc mắc về giá hoặc lịch, hãy gửi email đến <a href=\"mailto:pash1111111111@gmail.com\">pash1111111111@gmail.com</a> — chúng tôi trả lời trong vòng một ngày làm việc. Bạn cũng có thể bấm nút <strong>Hỏi nhanh 1 giây</strong> ở góc dưới bên phải. Thông tin liên hệ chi tiết hơn ở <a href=\"/contact/\">trang liên hệ</a>.",
    "en": "If you have a question about prices or scheduling, email <a href=\"mailto:pash1111111111@gmail.com\">pash1111111111@gmail.com</a> — we reply within one business day. You can also send it straight from the <strong>1-second inquiry</strong> button at the bottom right. More contact details are on the <a href=\"/contact/\">contact page</a>.",
    "id": "Jika ada pertanyaan tentang harga atau jadwal, email ke <a href=\"mailto:pash1111111111@gmail.com\">pash1111111111@gmail.com</a> — kami balas dalam satu hari kerja. Anda juga bisa langsung mengirim lewat tombol <strong>Tanya cepat 1 detik</strong> di kanan bawah. Kontak lebih lengkap ada di <a href=\"/contact/\">halaman kontak</a>.",
    "km": "ប្រសិនបើចង់សួរអំពីតម្លៃ ឬកាលវិភាគ សូមផ្ញើអ៊ីមែលមក <a href=\"mailto:pash1111111111@gmail.com\">pash1111111111@gmail.com</a> — យើងឆ្លើយក្នុងរយៈពេលមួយថ្ងៃធ្វើការ។ ឬចុចប៊ូតុង <strong>សួរត្រឹម 1 វិនាទី</strong> នៅជ្រុងខាងក្រោមស្តាំ។ ព័ត៌មានទំនាក់ទំនងលម្អិតនៅ<a href=\"/contact/\">ទំព័រទំនាក់ទំនង</a>។",
    "my": "စျေးနှုန်း သို့မဟုတ် ရက်ချိန်း သိလိုပါက <a href=\"mailto:pash1111111111@gmail.com\">pash1111111111@gmail.com</a> သို့ အီးမေးလ်ပို့ပါ — အလုပ်ရက် တစ်ရက်အတွင်း ပြန်ဖြေပါမည်။ ညာဘက်အောက် <strong>၁ စက္ကန့် မေးခွန်း</strong> ခလုတ်နှိပ်ပြီး တိုက်ရိုက်ပို့လည်း ရသည်။ ဆက်သွယ်ရန်အသေးစိတ်က <a href=\"/contact/\">ဆက်သွယ်ရာ စာမျက်နှာ</a> တွင် ရှိသည်။",
    "lo": "ຖ້າຢາກຮູ້ລາຄາ ຫຼື ກຳນົດການ ສົ່ງອີເມວມາທີ່ <a href=\"mailto:pash1111111111@gmail.com\">pash1111111111@gmail.com</a> — ພວກເຮົາຕອບພາຍໃນ 1 ວັນທຳການ. ຫຼື ກົດປຸ່ມ <strong>ຖາມ 1 ວິນາທີ</strong> ຢູ່ມຸມຂວາລຸ່ມ. ລາຍລະອຽດຕິດຕໍ່ເພີ່ມເຕີມຢູ່<a href=\"/contact/\">ໜ້າຕິດຕໍ່</a>.",
    "hi": "कीमत या समय के बारे में सवाल हो तो <a href=\"mailto:pash1111111111@gmail.com\">pash1111111111@gmail.com</a> पर ईमेल भेजिए — कामकाजी दिन में एक दिन के भीतर जवाब देते हैं। नीचे दाईं ओर <strong>1 सेकंड पूछताछ</strong> बटन से सीधे भी भेज सकते हैं। ज़्यादा जानकारी <a href=\"/contact/\">संपर्क पेज</a> पर है।",
    "uz": "Narx yoki muddat haqida savolingiz bo'lsa, <a href=\"mailto:pash1111111111@gmail.com\">pash1111111111@gmail.com</a> manziliga xat yuboring — bir ish kuni ichida javob beramiz. O'ng pastdagi <strong>1 soniyalik savol</strong> tugmasi orqali ham to'g'ridan-to'g'ri yuborish mumkin. Batafsil aloqa <a href=\"/contact/\">aloqa sahifasida</a>.",
    "ru": "Если есть вопросы по цене или срокам, напишите на <a href=\"mailto:pash1111111111@gmail.com\">pash1111111111@gmail.com</a> — ответим в течение одного рабочего дня. Можно также отправить сообщение кнопкой <strong>«Вопрос за 1 секунду»</strong> в правом нижнем углу. Подробные контакты — на <a href=\"/contact/\">странице контактов</a>.",
    "ko": "가격이나 일정이 궁금하면 <a href=\"mailto:pash1111111111@gmail.com\">pash1111111111@gmail.com</a>로 메일을 보내 주세요 — 영업일 기준 하루 안에 답장합니다. 오른쪽 아래 <strong>1초 문의</strong> 버튼으로 바로 보내셔도 됩니다. 더 자세한 연락처는 <a href=\"/contact/\">문의 페이지</a>에 있어요."
  },
  "contact.btn": {
    "th": "เปิดสอบถาม 1 วินาที · Quick inquiry",
    "vi": "Mở hỏi nhanh 1 giây · Quick inquiry",
    "en": "Open 1-second inquiry · Quick inquiry",
    "id": "Buka tanya cepat 1 detik · Quick inquiry",
    "km": "បើកសួរ 1 វិនាទី · Quick inquiry",
    "my": "၁ စက္ကန့် မေးခွန်း ဖွင့်ရန် · Quick inquiry",
    "lo": "ເປີດຖາມ 1 ວິນາທີ · Quick inquiry",
    "hi": "1 सेकंड पूछताछ खोलें · Quick inquiry",
    "uz": "1 soniyalik savolni ochish · Quick inquiry",
    "ru": "Открыть «Вопрос за 1 секунду» · Quick inquiry",
    "ko": "1초 문의 열기 · Quick inquiry"
  },
  "nav.home": {
    "th": "หน้าแรก",
    "vi": "Trang chủ",
    "en": "Home",
    "id": "Beranda",
    "km": "ទំព័រដើម",
    "my": "ပင်မစာမျက်နှာ",
    "lo": "ໜ້າຫຼັກ",
    "hi": "होम",
    "uz": "Bosh sahifa",
    "ru": "Главная",
    "ko": "홈"
  },
  "nav.buy": {
    "th": "ฝากซื้อ",
    "vi": "Mua hộ",
    "en": "Buy for me",
    "id": "Titip beli",
    "km": "ទិញជំនួស",
    "my": "ဝယ်ပေးမှု",
    "lo": "ຝາກຊື້",
    "hi": "खरीद सहायता",
    "uz": "Xarid yordami",
    "ru": "Покупка под заказ",
    "ko": "구매대행"
  },
  "nav.parcel": {
    "th": "พัสดุ",
    "vi": "Bưu kiện",
    "en": "Parcel",
    "id": "Paket",
    "km": "កញ្ចប់",
    "my": "ပါဆယ်",
    "lo": "ພັດສະດຸ",
    "hi": "पार्सल",
    "uz": "Posilka",
    "ru": "Посылка",
    "ko": "택배"
  },
  "nav.store": {
    "th": "ร้านค้า",
    "vi": "Cửa hàng",
    "en": "Store",
    "id": "Toko",
    "km": "ហាង",
    "my": "ဆိုင်",
    "lo": "ຮ້ານ",
    "hi": "स्टोर",
    "uz": "Do'kon",
    "ru": "Магазин",
    "ko": "스토어"
  },
  "nav.study": {
    "th": "เรียนต่อ",
    "vi": "Du học",
    "en": "Study",
    "id": "Kuliah",
    "km": "សិក្សា",
    "my": "ပညာသင်ရေး",
    "lo": "ຮຽນຕໍ່",
    "hi": "पढ़ाई",
    "uz": "O'qish",
    "ru": "Учёба",
    "ko": "유학"
  },
  "nav.life": {
    "th": "บริการชีวิต",
    "vi": "Dịch vụ đời sống",
    "en": "Life services",
    "id": "Layanan hidup",
    "km": "សេវាជីវិត",
    "my": "နေ့စဉ်ဝန်ဆောင်မှု",
    "lo": "ບໍລິການຊີວິດ",
    "hi": "रोज़मर्रा सेवा",
    "uz": "Kundalik xizmatlar",
    "ru": "Сервисы для жизни",
    "ko": "생활대행"
  },
  "nav.guides": {
    "th": "คู่มือ",
    "vi": "Hướng dẫn",
    "en": "Guides",
    "id": "Panduan",
    "km": "មគ្គុទ្ទេសក៍",
    "my": "လမ်းညွှန်",
    "lo": "ຄູ່ມື",
    "hi": "गाइड",
    "uz": "Qo'llanmalar",
    "ru": "Гайды",
    "ko": "가이드"
  },
  "nav.goods": {
    "th": "สินค้า",
    "vi": "Hàng hóa",
    "en": "Goods",
    "id": "Barang",
    "km": "ទំនិញ",
    "my": "ပစ္စည်းများ",
    "lo": "ສິນຄ້າ",
    "hi": "गुड्स",
    "uz": "Buyumlar",
    "ru": "Товары",
    "ko": "굿즈"
  },
  "nav.contact": {
    "th": "ติดต่อ",
    "vi": "Liên hệ",
    "en": "Contact",
    "id": "Kontak",
    "km": "ទំនាក់ទំនង",
    "my": "ဆက်သွယ်ရန်",
    "lo": "ຕິດຕໍ່",
    "hi": "संपर्क",
    "uz": "Aloqa",
    "ru": "Контакты",
    "ko": "문의"
  },
  "nav.menu": {
    "th": "เมนู",
    "vi": "Menu",
    "en": "Menu",
    "id": "Menu",
    "km": "ម៉ឺនុយ",
    "my": "မီနူး",
    "lo": "ເມນູ",
    "hi": "मेन्यू",
    "uz": "Menyu",
    "ru": "Меню",
    "ko": "Menu"
  },
  "foot.about": {
    "th": "WorldPeople · ชีวิตในเกาหลี",
    "vi": "WorldPeople · Đời sống tại Hàn",
    "en": "WorldPeople · Life in Korea",
    "id": "WorldPeople · Hidup di Korea",
    "km": "WorldPeople · ជីវិតនៅកូរ៉េ",
    "my": "WorldPeople · ကိုရီးယားနေ့စဉ်ဘဝ",
    "lo": "WorldPeople · ຊີວິດໃນເກົາຫຼີ",
    "hi": "WorldPeople · कोरिया में ज़िंदगी",
    "uz": "WorldPeople · Koreyadagi hayot",
    "ru": "WorldPeople · Жизнь в Корее",
    "ko": "WorldPeople · 월드피플"
  },
  "foot.aboutText": {
    "th": "ฝากซื้อ · จองพัสดุร้านสะดวกซื้อ · แพลตฟอร์มชีวิตสำหรับชาวต่างชาติในเกาหลี<br>\n        ฝากซื้อออนไลน์ จองส่งพัสดุ ร้านค้า เรียนต่อ-ตั้งถิ่นฐาน และบริการชีวิต ครบในที่เดียว",
    "vi": "Mua hộ · Đặt gửi bưu kiện tiện lợi · Nền tảng đời sống cho người nước ngoài tại Hàn Quốc.<br>\n        Mua hộ online, đặt gửi bưu kiện, cửa hàng, du học & định cư và dịch vụ đời sống trong một nơi.",
    "en": "Buy-for-me · convenience store parcel booking · life platform for foreigners in Korea.<br>\n        Online shopping proxy, convenience store parcel booking, store, study & settlement and life services in one place.",
    "id": "Titip beli · Pesan paket minimarket · Platform hidup untuk warga asing di Korea.<br>\n        Titip beli online, pemesanan paket, toko, kuliah & menetap, dan layanan hidup dalam satu tempat.",
    "km": "ទិញជំនួស · កក់កញ្ចប់នៅហាង · វេទិកាជីវិតសម្រាប់ជនបរទេសនៅកូរ៉េ<br>\n        ទិញជំនួសអនឡាញ កក់កញ្ចប់ ហាង សិក្សា-តាំងទីលំនៅ និងសេវាជីវិត នៅកន្លែងតែមួយ។",
    "my": "ဝယ်ပေးမှု · ဆိုင်မှ ပါဆယ်ဘွတ်ကင် · ကိုရီးယားရှိ နိုင်ငံခြားသားများအတွက် နေ့စဉ်ဘဝ ပလက်ဖောင်း<br>\n        အွန်လိုင်းဝယ်ပေးမှု၊ ပါဆယ်ဘွတ်ကင်၊ ဆိုင်၊ ပညာသင်နှင့် အခြေချနေထိုင်ရေး၊ နေ့စဉ်ဝန်ဆောင်မှုများ တစ်နေရာတည်း။",
    "lo": "ຝາກຊື້ · ຈອງພັດສະດຸຮ້ານສະດວກຊື້ · ແພລັດຟອມຊີວິດສຳລັບຄົນຕ່າງຊາດໃນເກົາຫຼີ<br>\n        ຝາກຊື້ອອນລາຍ, ຈອງພັດສະດຸ, ຮ້ານ, ຮຽນຕໍ່-ຕັ້ງຖິ່ນຖານ ແລະ ບໍລິການຊີວິດ ຢູ່ບ່ອນດຽວ.",
    "hi": "खरीद सहायता · कन्वीनियंस स्टोर पार्सल बुकिंग · कोरिया में विदेशियों के लिए जीवन प्लेटफ़ॉर्म<br>\n        ऑनलाइन खरीद सहायता, पार्सल बुकिंग, स्टोर, पढ़ाई-बसना और रोज़मर्रा की सेवाएँ एक जगह।",
    "uz": "Xarid yordami · Do'kon posilkasi bandligi · Koreyadagi chet elliklar uchun hayot platformasi<br>\n        Onlayn xarid yordami, posilka bandligi, do'kon, o'qish va joylashish hamda kundalik xizmatlar bir joyda.",
    "ru": "Покупка под заказ · Бронь посылок в магазинах · Платформа для жизни иностранцев в Корее.<br>\n        Покупки под заказ, бронирование посылок, магазин, учёба и обустройство, сервисы для жизни — в одном месте.",
    "ko": "한국 구매대행 · 편의점 택배 대행 · 외국인 생활 플랫폼.<br>\n        온라인 쇼핑 구매대행, 편의점 택배 예약, 스토어, 유학·정착, 생활 대행을 한곳에서."
  },
  "foot.nav.h": {
    "th": "ไปที่",
    "vi": "Đi tới",
    "en": "Quick links",
    "id": "Tautan cepat",
    "km": "ទៅកាន់",
    "my": "သွားရန်",
    "lo": "ໄປທີ່",
    "hi": "त्वरित लिंक",
    "uz": "Tezkor havolalar",
    "ru": "Быстрые ссылки",
    "ko": "바로가기"
  },
  "foot.buy": {
    "th": "ฝากซื้อ · เติมเงินมือถือ",
    "vi": "Mua hộ · Nạp điện thoại",
    "en": "Buy for me · Phone top-up",
    "id": "Titip beli · Isi pulsa",
    "km": "ទិញជំនួស · បញ្ចូលលុយទូរស័ព្ទ",
    "my": "ဝယ်ပေးမှု · ဖုန်းငွေဖြည့်",
    "lo": "ຝາກຊື້ · ເຕີມເງິນມືຖື",
    "hi": "खरीद सहायता · फ़ोन रीचार्ज",
    "uz": "Xarid yordami · Telefon to'ldirish",
    "ru": "Покупка под заказ · Пополнение телефона",
    "ko": "구매대행 · 선불폰 충전"
  },
  "foot.parcel": {
    "th": "จองพัสดุร้านสะดวกซื้อ",
    "vi": "Đặt gửi bưu kiện tiện lợi",
    "en": "Convenience store parcel booking",
    "id": "Pesan paket minimarket",
    "km": "កក់កញ្ចប់នៅហាង",
    "my": "ဆိုင်မှ ပါဆယ်ဘွတ်ကင်",
    "lo": "ຈອງພັດສະດຸຮ້ານສະດວກຊື້",
    "hi": "कन्वीनियंस स्टोर पार्सल बुकिंग",
    "uz": "Do'konda posilka bandligi",
    "ru": "Бронь посылки в магазине",
    "ko": "편의점 택배 예약"
  },
  "foot.life": {
    "th": "บริการชีวิตในเกาหลี",
    "vi": "Dịch vụ đời sống",
    "en": "Life services",
    "id": "Layanan hidup",
    "km": "សេវាជីវិត",
    "my": "နေ့စဉ်ဝန်ဆောင်မှု",
    "lo": "ບໍລິການຊີວິດ",
    "hi": "रोज़मर्रा सेवाएँ",
    "uz": "Kundalik xizmatlar",
    "ru": "Сервисы для жизни",
    "ko": "생활 대행 안내"
  },
  "foot.store": {
    "th": "ร้านค้า WorldPeople",
    "vi": "Cửa hàng WorldPeople",
    "en": "WorldPeople Store",
    "id": "Toko WorldPeople",
    "km": "ហាង WorldPeople",
    "my": "WorldPeople ဆိုင်",
    "lo": "ຮ້ານ WorldPeople",
    "hi": "WorldPeople स्टोर",
    "uz": "WorldPeople do'koni",
    "ru": "Магазин WorldPeople",
    "ko": "월드피플 스토어"
  },
  "foot.study": {
    "th": "เรียนต่อ · ตั้งถิ่นฐาน",
    "vi": "Du học · Định cư",
    "en": "Study & settlement",
    "id": "Kuliah · Menetap",
    "km": "សិក្សា · តាំងទីលំនៅ",
    "my": "ပညာသင်နှင့် အခြေချနေထိုင်ရေး",
    "lo": "ຮຽນຕໍ່ · ຕັ້ງຖິ່ນຖານ",
    "hi": "पढ़ाई · बसना",
    "uz": "O'qish · Joylashish",
    "ru": "Учёба · Обустройство",
    "ko": "유학 · 정착 대행"
  },
  "foot.visit": {
    "th": "ผู้ช่วยจองคิวตรวจคนเข้าเมือง",
    "vi": "Trợ giúp đặt lịch xuất nhập cảnh",
    "en": "Visit-booking helper",
    "id": "Bantuan pendaftaran kunjungan",
    "km": "ជំនួយការកក់ជួប",
    "my": "ချိန်းဆိုမှု အကူအညီ",
    "lo": "ຕົວຊ່ວຍຈອງຄິວ",
    "hi": "विज़िट-बुकिंग सहायता",
    "uz": "Tashrif band qilish yordamchisi",
    "ru": "Помощь с записью на визит",
    "ko": "출입국 방문예약 도우미"
  },
  "foot.transport": {
    "th": "เดินทาง · ที่พัก",
    "vi": "Di chuyển · Lưu trú",
    "en": "Transport & stays",
    "id": "Tiket · Penginapan",
    "km": "សំបុត្រ · កន្លែងស្នាក់នៅ",
    "my": "လက်မှတ်နှင့် တည်းခိုရာ",
    "lo": "ປີ້ · ບ່ອນພັກ",
    "hi": "टिकट · ठहरने की जगह",
    "uz": "Transport · Turar joy",
    "ru": "Билеты · Жильё",
    "ko": "교통 · 숙소 예약처"
  },
  "foot.guides": {
    "th": "คู่มือ",
    "vi": "Hướng dẫn",
    "en": "Guides",
    "id": "Panduan",
    "km": "មគ្គុទ្ទេសក៍",
    "my": "လမ်းညွှန်",
    "lo": "ຄູ່ມື",
    "hi": "गाइड",
    "uz": "Qo'llanmalar",
    "ru": "Гайды",
    "ko": "가이드"
  },
  "foot.contact": {
    "th": "ติดต่อ",
    "vi": "Liên hệ",
    "en": "Contact",
    "id": "Kontak",
    "km": "ទំនាក់ទំនង",
    "my": "ဆက်သွယ်ရန်",
    "lo": "ຕິດຕໍ່",
    "hi": "संपर्क",
    "uz": "Aloqa",
    "ru": "Контакты",
    "ko": "문의"
  },
  "foot.studio.h": {
    "th": "สตูดิโอ",
    "vi": "Studio",
    "en": "Studio",
    "id": "Studio",
    "km": "ស្ទូឌីយោ",
    "my": "စတူဒီယို",
    "lo": "ສະຕູດິໂອ",
    "hi": "स्टूडियो",
    "uz": "Studiya",
    "ru": "Студия",
    "ko": "스튜디오"
  },
  "foot.goods": {
    "th": "สินค้า · สติกเกอร์และเสื้อยืด",
    "vi": "Hàng hóa · Sticker & Áo thun",
    "en": "Goods · Stickers & T-shirts",
    "id": "Barang · Stiker & Kaos",
    "km": "ទំនិញ · ស្ទីកគ័រ និងអាវ",
    "my": "ပစ္စည်းများ · စတီကာနှင့် တီရှပ်",
    "lo": "ສິນຄ້າ · ສະຕິກເກີ ແລະ ເສື້ອຍືດ",
    "hi": "गुड्स · स्टिकर और टी-शर्ट",
    "uz": "Buyumlar · Stikerlar va futbolkalar",
    "ru": "Товары · Стикеры и футболки",
    "ko": "굿즈 · 스티커 & 티셔츠"
  },
  "foot.idphoto": {
    "th": "รูปติดบัตรชุดสูท AI",
    "vi": "Ảnh thẻ vest AI",
    "en": "AI suit ID photo",
    "id": "Foto ID jas AI",
    "km": "រូបថតអត្តសញ្ញាណឈុត AI",
    "my": "AI ဝတ်စုံ ဓာတ်ပုံ",
    "lo": "ຮູບຕິດບັດຊຸດ AI",
    "hi": "AI सूट आईडी फ़ोटो",
    "uz": "AI kostyumli ID-rasm",
    "ru": "AI-фото в костюме",
    "ko": "AI 정장 증명사진"
  },
  "foot.showcase": {
    "th": "โชว์เคส",
    "vi": "Showcase",
    "en": "Showcase",
    "id": "Showcase",
    "km": "ការបង្ហាញ",
    "my": "ပြခန်း",
    "lo": "ໂຊເຄສ",
    "hi": "शोकेस",
    "uz": "Showcase",
    "ru": "Витрина работ",
    "ko": "쇼케이스"
  },
  "foot.photobook": {
    "th": "ผลิตสมุดภาพ",
    "vi": "Làm sách ảnh",
    "en": "Photo book production",
    "id": "Pembuatan buku foto",
    "km": "ផលិតសៀវភៅរូបថត",
    "my": "ဓာတ်ပုံစာအုပ် ပြုလုပ်ခြင်း",
    "lo": "ຜະລິດປຶ້ມຮູບ",
    "hi": "फ़ोटो बुक निर्माण",
    "uz": "Foto kitob tayyorlash",
    "ru": "Изготовление фотокниг",
    "ko": "사진책 제작"
  },
  "foot.multi": {
    "th": "คอนเทนต์หลายภาษา",
    "vi": "Nội dung đa ngôn ngữ",
    "en": "Multilingual content",
    "id": "Konten multibahasa",
    "km": "ខ្លឹមសារពហុភាសា",
    "my": "ဘာသာစကားစုံ အကြောင်းအရာ",
    "lo": "ເນື້ອຫາຫຼາຍພາສາ",
    "hi": "बहुभाषी कंटेंट",
    "uz": "Ko'p tilli kontent",
    "ru": "Мультиязычный контент",
    "ko": "다국어 콘텐츠"
  },
  "foot.bgm": {
    "th": "BGM 10 ชั่วโมง",
    "vi": "Nhạc nền 10 giờ",
    "en": "10-hour BGM",
    "id": "BGM 10 jam",
    "km": "BGM 10 ម៉ោង",
    "my": "၁၀ နာရီ BGM",
    "lo": "BGM 10 ຊົ່ວໂມງ",
    "hi": "10 घंटे का BGM",
    "uz": "10 soatlik BGM",
    "ru": "10-часовой BGM",
    "ko": "10시간 BGM"
  },
  "foot.privacy": {
    "th": "นโยบายความเป็นส่วนตัว",
    "vi": "Chính sách riêng tư",
    "en": "Privacy policy",
    "id": "Kebijakan privasi",
    "km": "គោលនយោបាយឯកជនភាព",
    "my": "ကိုယ်ရေးကိုယ်တာ မူဝါဒ",
    "lo": "ນະໂຍບາຍຄວາມເປັນສ່ວນຕົວ",
    "hi": "गोपनीयता नीति",
    "uz": "Maxfiylik siyosati",
    "ru": "Политика конфиденциальности",
    "ko": "개인정보처리방침"
  }
};

  var HTML_KEYS = { "h1": 1, "contact.sub": 1, "foot.aboutText": 1 };

  function getSaved() {
    try { return localStorage.getItem("wp-lang"); } catch (e) { return null; }
  }
  function setSaved(l) {
    try { localStorage.setItem("wp-lang", l); } catch (e) {}
  }
  function detect() {
    /* 1) a language the visitor picked on this site before (wp-lang, also read
          by the /life/ pages)  2) the browser / device language  3) Thai. */
    var saved = getSaved();
    if (saved && LANGS.indexOf(saved) >= 0) return saved;
    var prefs = [];
    try {
      if (navigator && navigator.languages && navigator.languages.length) prefs = navigator.languages;
      else if (navigator && navigator.language) prefs = [navigator.language];
    } catch (e) {}
    for (var i = 0; i < prefs.length; i++) {
      var c = String(prefs[i] || "").toLowerCase().split("-")[0];
      if (MAP[c]) return MAP[c];
    }
    return DEFAULT_LANG;
  }

  var nodes = [].slice.call(document.querySelectorAll("[data-hx]"));
  var buttons = [].slice.call(document.querySelectorAll(".hx-lang-btn"));

  function apply(lang, save) {
    if (LANGS.indexOf(lang) < 0) lang = DEFAULT_LANG;
    document.documentElement.lang = lang;
    for (var i = 0; i < LANGS.length; i++) document.body.classList.remove("hx-" + LANGS[i]);
    document.body.classList.add("hx-" + lang);
    nodes.forEach(function (el) {
      var k = el.getAttribute("data-hx");
      var row = T[k];
      if (!row) return;
      var v = row[lang] != null ? row[lang] : row.ko;
      if (v == null) return;
      if (HTML_KEYS[k]) el.innerHTML = v; else el.textContent = v;
    });
    buttons.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-hx-lang") === lang ? "true" : "false");
    });
    if (save) setSaved(lang);
  }

  function run() {
    apply(detect(), false);
    buttons.forEach(function (b) {
      b.addEventListener("click", function () { apply(b.getAttribute("data-hx-lang"), true); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
