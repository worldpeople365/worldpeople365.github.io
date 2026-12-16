/* ============================================================================
 *  그림 보고 한글 단어 맞추기 — 콘텐츠 데이터
 *  WORLD PEOPLE 365 · 태국·베트남인을 위한 한국어 놀이 (프로토타입)
 *  - 3개 카테고리 × 12단어 = 36단어
 *  - 언어: th(ไทย) · vi(Tiếng Việt) · en(English) · ko(한국어)
 * ==========================================================================*/
(function (root) {
  "use strict";

  var LANGS = ["th", "vi", "en", "ko"];
  var LANG_LABEL = { th: "ไทย", vi: "Tiếng Việt", en: "EN", ko: "한국어" };
  var LANG_NAME = { th: "ภาษาไทย", vi: "Tiếng Việt", en: "English", ko: "한국어" };

  var CATEGORIES = [
    { id: "life",  num: "01", emoji: "🏪", accent: "gold"  },
    { id: "food",  num: "02", emoji: "🍜", accent: "coral" },
    { id: "drama", num: "03", emoji: "💕", accent: "rose"  }
  ];

  /* ---------------------------------------------------------------- UI 문자열 */
  var UI = {
    th: {
      brandAria: "หน้าแรก",
      soundOff: "ปิดเสียง",
      soundOn: "เปิดเสียง",
      brandSub: "เกมคำเกาหลี",
      eyebrow: "เกมคำศัพท์เกาหลี · K-Culture",
      title: 'ดูภาพ แล้ว<span class="gold">ต่อคำเกาหลี</span>',
      lead: "ดูภาพและความหมาย แล้วแตะพยางค์ที่ปนกันตามลำดับให้เป็นคำศัพท์ 36 คำที่ใช้ได้จริงในชีวิตประจำวัน",
      step1: "ดูภาพ · อ่านความหมาย",
      step2: "แตะพยางค์เรียงตามลำดับ",
      step3: "ตอบถูก รับคะแนน + คอมโบ!",
      pick: "เลือกหมวดหมู่แล้วเริ่มเล่นได้เลย",
      words: "{n} ข้อ",
      cats: {
        life:  { name: "ชีวิตในเกาหลี · งานพาร์ทไทม์", desc: "ร้านสะดวกซื้อ เงินเดือน เงินชดเชย… คำจำเป็นสำหรับการทำงานและใช้ชีวิตในเกาหลี", short: "ชีวิตในเกาหลี" },
        food:  { name: "อาหาร · คาเฟ่", desc: "หมูสามชั้นย่าง ต๊อกบกกี อเมริกาโน่… สั่งอาหารและดื่มแบบคนเกาหลี", short: "อาหาร · คาเฟ่" },
        drama: { name: "K-Drama · ประโยครัก", desc: "สวัสดี ฉันรักเธอ สู้ ๆ… ประโยคที่ได้ยินทุกวันในซีรีส์เกาหลี", short: "K-Drama · รัก" }
      },
      question: "ข้อ {n} / {total}",
      meaning: "ความหมาย",
      hintBtn: "ใบ้",
      hintToast: "เปิดพยางค์แรกให้แล้ว (+5 คะแนน)",
      clearBtn: "เลือกใหม่",
      wrongToast: "ยังไม่ถูกนะ! ลองเรียงลำดับใหม่อีกครั้ง",
      back: "กลับไปเลือกหมวด",
      winCorrect: "ถูกต้อง!",
      pron: "การออกเสียง",
      example: "ตัวอย่างในชีวิตจริง",
      next: "ข้อต่อไป →",
      finish: "ดูผลลัพธ์ →",
      combo: "คอมโบ",
      pts: "คะแนน",
      hintChip: "ใช้คำใบ้",
      resultEyebrow: "ผลลัพธ์",
      totalScore: "คะแนนรวม",
      clean: "ตอบถูกในครั้งแรก",
      bestCombo: "คอมโบสูงสุด",
      hintsUsed: "จำนวนคำใบ้",
      rate: "อัตราคะแนนที่ทำได้",
      review: "ทบทวนคำที่ตอบผิด",
      reviewEmpty: "ไม่มีคำที่ตอบผิด — เพอร์เฟกต์! 🎉",
      hintedTitle: "คำที่ใช้คำใบ้ช่วย",
      retryWrong: "ลองใหม่เฉพาะคำที่ผิด",
      retrySame: "เล่นหมวดนี้อีกครั้ง",
      goHome: "เลือกหมวดอื่น",
      promoHead: "อยากรู้เรื่องชีวิตในเกาหลีเพิ่มไหม?",
      sajuBadge: "ฟรี · 4 ภาษา",
      sajuTitle: "ดูดวงซาจูเกาหลีฟรี · ปี 2027",
      sajuDesc: "ดวงที่คนเกาหลีดูทุกปีใหม่ — ใช้แค่วันเกิด ดูได้ใน 2 นาที",
      sajuCta: "ไปดูดวงฟรี →",
      jobBadge: "PDF 26 หน้า · ไทย/เกาหลี/เวียดนาม · $7.99",
      jobTitle: "แพ็กเริ่มต้นหางานเกาหลี",
      jobDesc: "วิธีเขียนเรซูเม่ · 50 ประโยคในที่ทำงาน · คู่มือพาร์ทไทม์สำหรับนักศึกษา",
      jobCta: "ดูรายละเอียด PDF →",
      footer: "© WORLD PEOPLE 365 · เกมภาษาเกาหลีที่ทำเพื่อเพื่อนชาวไทยและเวียดนาม",
      grades: [
        { title: "ต้นกล้าเกาหลี 🌱", desc: "ก้าวแรกได้ดีมาก! เล่นอีกรอบจะจำได้แม่นขึ้น" },
        { title: "นักผจญภัยเกาหลี ✨", desc: "คุณรู้คำศัพท์ในชีวิตจริงเยอะเลย!" },
        { title: "เซียนเกาหลี 🥇", desc: "เกือบเต็มแล้ว! อีกไม่นานก็ดูซีรีส์เกาหลีแบบไม่ต้องมีซับ" },
        { title: "อัจฉริยะเกาหลี! 🏆", desc: "เพอร์เฟกต์! เพื่อนคนเกาหลีต้องทึ่งแน่ ๆ" }
      ]
    },

    vi: {
      brandAria: "Trang chủ",
      soundOff: "Tắt âm",
      soundOn: "Bật âm",
      brandSub: "Trò chơi tiếng Hàn",
      eyebrow: "Trò chơi từ tiếng Hàn · K-Culture",
      title: 'Nhìn hình, <span class="gold">ghép chữ Hàn</span>',
      lead: "Nhìn hình và nghĩa, rồi chạm các âm tiết xáo trộn theo đúng thứ tự để hoàn thành 36 từ thông dụng trong đời sống tại Hàn Quốc.",
      step1: "Xem hình · đọc nghĩa",
      step2: "Chạm âm tiết theo thứ tự",
      step3: "Đúng là có điểm + combo!",
      pick: "Chọn chủ đề để bắt đầu",
      words: "{n} câu",
      cats: {
        life:  { name: "Đời sống Hàn · Việc làm thêm", desc: "Cửa hàng tiện lợi, tiền lương, trợ cấp thôi việc… từ cần thiết khi sống và làm việc tại Hàn Quốc", short: "Đời sống Hàn" },
        food:  { name: "Đồ ăn · Cà phê", desc: "Thịt ba chỉ nướng, bánh gạo cay, americano… gọi món và thưởng thức như người Hàn", short: "Đồ ăn · Cà phê" },
        drama: { name: "K-Drama · Câu nói yêu thương", desc: "Xin chào, anh yêu em, cố lên… những câu nghe mỗi ngày trong phim Hàn", short: "K-Drama · Yêu thương" }
      },
      question: "Câu {n} / {total}",
      meaning: "Nghĩa",
      hintBtn: "Gợi ý",
      hintToast: "Đã mở âm tiết đầu (+5 điểm)",
      clearBtn: "Chọn lại",
      wrongToast: "Chưa đúng! Hãy xem lại thứ tự và thử lại nhé",
      back: "Quay lại chọn chủ đề",
      winCorrect: "Chính xác!",
      pron: "Phiên âm",
      example: "Ví dụ thực tế",
      next: "Câu tiếp theo →",
      finish: "Xem kết quả →",
      combo: "Combo",
      pts: "điểm",
      hintChip: "Dùng gợi ý",
      resultEyebrow: "Kết quả",
      totalScore: "Tổng điểm",
      clean: "Đúng ngay lần đầu",
      bestCombo: "Combo cao nhất",
      hintsUsed: "Số lần gợi ý",
      rate: "Tỷ lệ điểm",
      review: "Ôn lại từ làm sai",
      reviewEmpty: "Không có từ nào sai — hoàn hảo! 🎉",
      hintedTitle: "Từ đúng nhờ gợi ý",
      retryWrong: "Làm lại từ sai",
      retrySame: "Chơi lại chủ đề này",
      goHome: "Chọn chủ đề khác",
      promoHead: "Khám phá thêm về đời sống ở Hàn Quốc",
      sajuBadge: "MIỄN PHÍ · 4 ngôn ngữ",
      sajuTitle: "Tử vi Hàn Quốc (Saju) miễn phí · 2027",
      sajuDesc: "Vận hạn người Hàn xem mỗi dịp năm mới — chỉ cần ngày sinh, xem trong 2 phút",
      sajuCta: "Xem tử vi miễn phí →",
      jobBadge: "PDF 26 trang · Hàn/Thái/Việt · $7.99",
      jobTitle: "Bộ khởi đầu xin việc tại Hàn Quốc",
      jobDesc: "Hướng dẫn viết CV · 50 câu giao tiếp nơi làm việc · Cẩm nang làm thêm cho du học sinh",
      jobCta: "Xem chi tiết PDF →",
      footer: "© WORLD PEOPLE 365 · Trò chơi tiếng Hàn dành cho bạn bè Thái Lan & Việt Nam",
      grades: [
        { title: "Mầm non tiếng Hàn 🌱", desc: "Bước đầu tuyệt vời! Chơi thêm một lượt nữa là nhớ ngay." },
        { title: "Nhà khám phá tiếng Hàn ✨", desc: "Bạn biết khá nhiều từ trong đời sống rồi đấy!" },
        { title: "Cao thủ tiếng Hàn 🥇", desc: "Suýt hoàn hảo — sắp xem phim Hàn không cần phụ đề rồi!" },
        { title: "Thiên tài tiếng Hàn! 🏆", desc: "Hoàn hảo! Bạn bè Hàn Quốc sẽ phải bất ngờ đấy." }
      ]
    },

    en: {
      brandAria: "Home",
      soundOff: "Mute sound",
      soundOn: "Unmute sound",
      brandSub: "Build the Korean Word",
      eyebrow: "Korean word game · K-culture",
      title: 'See the picture.<br><span class="gold">Build the Korean word.</span>',
      lead: "Look at the picture and meaning, then tap the mixed-up syllables in order to build 36 useful words for real life in Korea.",
      step1: "See the picture · read the meaning",
      step2: "Tap syllables in order",
      step3: "Correct = points + combo!",
      pick: "Pick a category to start",
      words: "{n} words",
      cats: {
        life:  { name: "Korea Life & Part-time Work", desc: "Convenience store, salary, severance pay… must-know words for working and living in Korea", short: "Korea Life" },
        food:  { name: "Food & Cafe", desc: "Grilled pork belly, tteokbokki, americano… order and eat like a local", short: "Food & Cafe" },
        drama: { name: "K-Drama & Love Phrases", desc: "Hello, I love you, fighting… the lines you hear in every K-drama", short: "K-Drama & Love" }
      },
      question: "Question {n} / {total}",
      meaning: "Meaning",
      hintBtn: "Hint",
      hintToast: "First syllable revealed (+5 pts)",
      clearBtn: "Clear",
      wrongToast: "Not quite! Check the order and try again",
      back: "Back to categories",
      winCorrect: "Correct!",
      pron: "Pronunciation",
      example: "Example",
      next: "Next question →",
      finish: "See results →",
      combo: "Combo",
      pts: "pts",
      hintChip: "Hint used",
      resultEyebrow: "Result",
      totalScore: "Total score",
      clean: "First-try correct",
      bestCombo: "Best combo",
      hintsUsed: "Hints used",
      rate: "Score rate",
      review: "Review missed words",
      reviewEmpty: "No missed words — perfect! 🎉",
      hintedTitle: "Solved with a hint",
      retryWrong: "Retry missed words",
      retrySame: "Play this category again",
      goHome: "Choose another category",
      promoHead: "More for your life in Korea",
      sajuBadge: "FREE · 4 languages",
      sajuTitle: "Free K-Saju · 2027 New Year Fortune",
      sajuDesc: "The fortune reading Koreans check every New Year — just your birth date, about 2 minutes",
      sajuCta: "See my free reading →",
      jobBadge: "26-page PDF · KR/TH/VI · $7.99",
      jobTitle: "Korea Job Starter Pack",
      jobDesc: "Résumé guide · 50 work phrases · student part-time guide",
      jobCta: "Get the PDF →",
      footer: "© WORLD PEOPLE 365 · Korean word play made with our Thai & Vietnamese friends",
      grades: [
        { title: "Hangul Sprout 🌱", desc: "Great first step! One more round will make it stick." },
        { title: "Hangul Explorer ✨", desc: "You know quite a few real-life words!" },
        { title: "Hangul Master 🥇", desc: "Almost perfect — you're close to following K-dramas without subtitles!" },
        { title: "Hangul Genius! 🏆", desc: "Perfect! You'll amaze your Korean friends." }
      ]
    },

    ko: {
      brandAria: "처음으로",
      soundOff: "소리 끄기",
      soundOn: "소리 켜기",
      brandSub: "한글 놀이",
      eyebrow: "K-컬처 한국어 놀이터",
      title: '그림 보고 <span class="gold">한글 단어 맞추기</span>',
      lead: "그림과 뜻을 보고, 흩어진 음절 블록을 순서대로 눌러 단어를 완성하세요. 한국 생활에 바로 쓰는 36개 단어!",
      step1: "그림 보고 뜻 읽기",
      step2: "음절 블록 순서대로 탭",
      step3: "맞히면 점수 + 콤보!",
      pick: "카테고리를 골라 바로 시작하세요",
      words: "{n}문제",
      cats: {
        life:  { name: "한국 생활·알바 필수", desc: "편의점, 월급, 퇴직금… 일하고 살아가는 데 꼭 쓰는 말", short: "한국 생활·알바" },
        food:  { name: "음식·카페", desc: "삼겹살, 떡볶이, 아메리카노… 주문하고 먹을 때 바로 쓰는 말", short: "음식·카페" },
        drama: { name: "K-드라마·사랑 표현", desc: "안녕하세요, 사랑해, 화이팅… 드라마에서 매일 듣는 그 말", short: "K-드라마·사랑" }
      },
      question: "문제 {n} / {total}",
      meaning: "뜻",
      hintBtn: "힌트",
      hintToast: "첫 글자를 공개했어요 (+5점)",
      clearBtn: "다시 고르기",
      wrongToast: "아쉬워요! 순서를 다시 확인해 보세요",
      back: "카테고리로 돌아가기",
      winCorrect: "정답이에요!",
      pron: "발음",
      example: "실생활 예문",
      next: "다음 문제 →",
      finish: "결과 보기 →",
      combo: "콤보",
      pts: "점",
      hintChip: "힌트 사용",
      resultEyebrow: "결과",
      totalScore: "총점",
      clean: "한 번에 맞힌 단어",
      bestCombo: "최고 콤보",
      hintsUsed: "힌트 사용",
      rate: "점수 달성률",
      review: "틀린 단어 복습",
      reviewEmpty: "틀린 단어가 없어요. 완벽해요! 🎉",
      hintedTitle: "힌트로 맞힌 단어",
      retryWrong: "틀린 단어만 다시 풀기",
      retrySame: "이 카테고리 다시 도전",
      goHome: "다른 카테고리 고르기",
      promoHead: "한국 생활, 더 알아볼까요?",
      sajuBadge: "무료 · 4개 언어",
      sajuTitle: "무료 K-사주 · 2027 신년운세",
      sajuDesc: "한국 사람들이 신년마다 찾는 그 운세 — 생년월일만 넣으면 2분이면 충분해요",
      sajuCta: "무료로 사주 보러 가기 →",
      jobBadge: "26쪽 PDF · 한·태·베 · $7.99",
      jobTitle: "한국 취업 스타터 팩",
      jobDesc: "이력서 작성 가이드 · 직장에서 쓰는 50개 표현 · 유학생 아르바이트 가이드",
      jobCta: "PDF 보러 가기 →",
      footer: "© WORLD PEOPLE 365 · 태국·베트남 친구들과 함께 만든 한국어 놀이",
      grades: [
        { title: "한국어 새싹 🌱", desc: "첫걸음이 좋아요! 한 번 더 하면 더 잘 기억나요." },
        { title: "한국어 고수 ✨", desc: "실생활 단어를 제법 많이 알아요!" },
        { title: "한국어 달인 🥇", desc: "거의 다 맞혔어요. 드라마 대사를 알아들을 날이 가까워요!" },
        { title: "한국어 천재! 🏆", desc: "완벽해요! 한국 친구를 놀라게 할 실력이에요." }
      ]
    }
  };

  /* ------------------------------------------------------------------ 단어 36 */
  var WORDS = [
    /* ================= 01. 한국 생활·알바 필수 (life) ================= */
    {
      id: "life-01", cat: "life", ko: "편의점", syl: ["편", "의", "점"], rom: ["pyeon", "ui", "jeom"], emoji: "🏪",
      meaning: { ko: "24시간 불을 밝힌 동네 작은 가게", en: "convenience store", th: "ร้านสะดวกซื้อ", vi: "cửa hàng tiện lợi" },
      ex: {
        ko: "편의점에서 삼각김밥을 샀어요.",
        en: "I bought a triangle kimbap at the convenience store.",
        th: "ฉันซื้อข้าวปั้นสามเหลี่ยมที่ร้านสะดวกซื้อ",
        vi: "Tôi đã mua cơm nắm ở cửa hàng tiện lợi."
      }
    },
    {
      id: "life-02", cat: "life", ko: "월급", syl: ["월", "급"], rom: ["wol", "geup"], emoji: "💰",
      meaning: { ko: "한 달 동안 일하고 받는 돈", en: "monthly salary", th: "เงินเดือน", vi: "tiền lương" },
      ex: {
        ko: "이번 달 월급을 받았어요.",
        en: "I got my salary this month.",
        th: "เดือนนี้ฉันได้รับเงินเดือนแล้ว",
        vi: "Tháng này tôi đã nhận lương."
      }
    },
    {
      id: "life-03", cat: "life", ko: "퇴직금", syl: ["퇴", "직", "금"], rom: ["toe", "jik", "geum"], emoji: "🧾",
      meaning: { ko: "일을 그만둘 때 받는 목돈", en: "severance pay", th: "เงินชดเชยเมื่อออกจากงาน", vi: "trợ cấp thôi việc" },
      ex: {
        ko: "일을 오래 하면 퇴직금을 받을 수 있어요.",
        en: "If you work long enough, you can receive severance pay.",
        th: "ถ้าทำงานนานก็จะได้รับเงินชดเชยเมื่อออกจากงาน",
        vi: "Làm việc lâu năm sẽ được nhận trợ cấp thôi việc."
      }
    },
    {
      id: "life-04", cat: "life", ko: "지하철", syl: ["지", "하", "철"], rom: ["ji", "ha", "cheol"], emoji: "🚇",
      meaning: { ko: "도시 지하를 달리는 전철", en: "subway", th: "รถไฟใต้ดิน", vi: "tàu điện ngầm" },
      ex: {
        ko: "지하철 2호선을 타고 회사에 가요.",
        en: "I take subway line 2 to work.",
        th: "ฉันนั่งรถไฟใต้ดินสาย 2 ไปทำงาน",
        vi: "Tôi đi tàu điện ngầm tuyến số 2 đến công ty."
      }
    },
    {
      id: "life-05", cat: "life", ko: "알바", syl: ["알", "바"], rom: ["al", "ba"], emoji: "💼",
      meaning: { ko: "잠깐씩 시간을 내서 하는 일", en: "part-time job", th: "งานพาร์ทไทม์", vi: "việc làm thêm" },
      ex: {
        ko: "주말에 카페 알바를 해요.",
        en: "I work a part-time job at a cafe on weekends.",
        th: "วันหยุดฉันทำงานพาร์ทไทม์ที่คาเฟ่",
        vi: "Cuối tuần tôi làm thêm ở quán cà phê."
      }
    },
    {
      id: "life-06", cat: "life", ko: "출근", syl: ["출", "근"], rom: ["chul", "geun"], emoji: "🏢",
      meaning: { ko: "일하러 직장에 나가는 일", en: "going to work", th: "ไปทำงาน", vi: "đi làm" },
      ex: {
        ko: "아침 8시에 출근해요.",
        en: "I go to work at 8 a.m.",
        th: "ฉันไปทำงานตอน 8 โมงเช้า",
        vi: "Tôi đi làm lúc 8 giờ sáng."
      }
    },
    {
      id: "life-07", cat: "life", ko: "신분증", syl: ["신", "분", "증"], rom: ["sin", "bun", "jeung"], emoji: "🪪",
      meaning: { ko: "이름과 사진이 적힌 신원 확인 카드", en: "ID card", th: "บัตรประจำตัว", vi: "thẻ căn cước / giấy tờ tùy thân" },
      ex: {
        ko: "신분증을 보여 주세요.",
        en: "Please show your ID card.",
        th: "กรุณาแสดงบัตรประจำตัว",
        vi: "Xin hãy xuất trình giấy tờ tùy thân."
      }
    },
    {
      id: "life-08", cat: "life", ko: "비자", syl: ["비", "자"], rom: ["bi", "ja"], emoji: "🛂",
      meaning: { ko: "외국에서 머물 수 있게 허락하는 증명", en: "visa", th: "วีซ่า", vi: "thị thực (visa)" },
      ex: {
        ko: "비자를 새로 신청했어요.",
        en: "I applied for a new visa.",
        th: "ฉันยื่นขอวีซ่าใหม่แล้ว",
        vi: "Tôi đã xin visa mới."
      }
    },
    {
      id: "life-09", cat: "life", ko: "근로계약서", syl: ["근", "로", "계", "약", "서"], rom: ["geun", "ro", "gye", "yak", "seo"], emoji: "📄",
      meaning: { ko: "일하는 조건을 적어 회사와 나누는 종이", en: "employment contract", th: "สัญญาจ้างงาน", vi: "hợp đồng lao động" },
      ex: {
        ko: "일을 시작하기 전에 근로계약서를 써요.",
        en: "We sign the employment contract before starting work.",
        th: "ก่อนเริ่มงานต้องเขียนสัญญาจ้างงาน",
        vi: "Trước khi bắt đầu làm việc, chúng ta ký hợp đồng lao động."
      }
    },
    {
      id: "life-10", cat: "life", ko: "병원", syl: ["병", "원"], rom: ["byeong", "won"], emoji: "🏥",
      meaning: { ko: "아플 때 가서 진찰을 받는 곳", en: "hospital", th: "โรงพยาบาล", vi: "bệnh viện" },
      ex: {
        ko: "머리가 아파서 병원에 갔어요.",
        en: "I went to the hospital because I had a headache.",
        th: "ฉันปวดหัวเลยไปโรงพยาบาล",
        vi: "Tôi bị đau đầu nên đã đi bệnh viện."
      }
    },
    {
      id: "life-11", cat: "life", ko: "휴대폰", syl: ["휴", "대", "폰"], rom: ["hyu", "dae", "pon"], emoji: "📱",
      meaning: { ko: "손에 들고 다니는 전화기", en: "mobile phone", th: "โทรศัพท์มือถือ", vi: "điện thoại di động" },
      ex: {
        ko: "휴대폰 번호를 알려 주세요.",
        en: "Please tell me your mobile phone number.",
        th: "ขอเบอร์โทรศัพท์มือถือหน่อย",
        vi: "Hãy cho tôi biết số điện thoại di động."
      }
    },
    {
      id: "life-12", cat: "life", ko: "안전모", syl: ["안", "전", "모"], rom: ["an", "jeon", "mo"], emoji: "⛑️",
      meaning: { ko: "머리를 지키려고 공사장에서 쓰는 모자", en: "safety helmet", th: "หมวกนิรภัย", vi: "mũ bảo hộ" },
      ex: {
        ko: "공사장에서는 안전모를 꼭 써야 해요.",
        en: "You must wear a safety helmet at the construction site.",
        th: "ในไซต์งานต้องสวมหมวกนิรภัยเสมอ",
        vi: "Ở công trường bắt buộc phải đội mũ bảo hộ."
      }
    },

    /* ======================= 02. 음식·카페 (food) ======================= */
    {
      id: "food-01", cat: "food", ko: "삼겹살", syl: ["삼", "겹", "살"], rom: ["sam", "gyeop", "sal"], emoji: "🥓",
      meaning: { ko: "돼지 뱃살을 구워 먹는 한국의 대표 요리", en: "grilled pork belly", th: "หมูสามชั้นย่าง", vi: "thịt ba chỉ nướng" },
      ex: {
        ko: "금요일 밤에 친구들과 삼겹살을 먹어요.",
        en: "On Friday night, I eat grilled pork belly with friends.",
        th: "คืนวันศุกร์ฉันกินหมูสามชั้นย่างกับเพื่อน ๆ",
        vi: "Tối thứ Sáu tôi ăn thịt ba chỉ nướng cùng bạn bè."
      }
    },
    {
      id: "food-02", cat: "food", ko: "커피", syl: ["커", "피"], rom: ["keo", "pi"], emoji: "☕",
      meaning: { ko: "아침마다 마시는 갈색 음료", en: "coffee", th: "กาแฟ", vi: "cà phê" },
      ex: {
        ko: "아침에 커피 한 잔을 마셔요.",
        en: "I drink a cup of coffee in the morning.",
        th: "ตอนเช้าฉันดื่มกาแฟหนึ่งแก้ว",
        vi: "Buổi sáng tôi uống một ly cà phê."
      }
    },
    {
      id: "food-03", cat: "food", ko: "물", syl: ["물"], rom: ["mul"], emoji: "💧",
      meaning: { ko: "목이 마를 때 마시는 투명한 것", en: "water", th: "น้ำ", vi: "nước" },
      ex: {
        ko: "물 한 잔 주세요.",
        en: "A glass of water, please.",
        th: "ขอน้ำหนึ่งแก้ว",
        vi: "Cho tôi một ly nước."
      }
    },
    {
      id: "food-04", cat: "food", ko: "김치", syl: ["김", "치"], rom: ["gim", "chi"], emoji: "🥬",
      meaning: { ko: "배추를 매콤하게 절인 한국의 반찬", en: "kimchi (spicy fermented cabbage)", th: "กิมจิ", vi: "kim chi" },
      ex: {
        ko: "김치가 매워요.",
        en: "The kimchi is spicy.",
        th: "กิมจิเผ็ด",
        vi: "Kim chi này cay quá."
      }
    },
    {
      id: "food-05", cat: "food", ko: "치킨", syl: ["치", "킨"], rom: ["chi", "kin"], emoji: "🍗",
      meaning: { ko: "시켜 먹기 좋은 한국식 튀김 닭", en: "Korean fried chicken", th: "ไก่ทอด", vi: "gà rán" },
      ex: {
        ko: "오늘 저녁에 치킨을 시킬까요?",
        en: "Shall we order fried chicken for dinner tonight?",
        th: "เย็นนี้สั่งไก่ทอดไหม",
        vi: "Tối nay đặt gà rán nhé?"
      }
    },
    {
      id: "food-06", cat: "food", ko: "떡볶이", syl: ["떡", "볶", "이"], rom: ["tteok", "bok", "i"], romFull: "tteokbokki", emoji: "🍢",
      meaning: { ko: "매콤한 고추장 양념에 떡을 볶은 길거리 음식", en: "tteokbokki (spicy rice cakes)", th: "ต๊อกบกกี", vi: "bánh gạo cay" },
      ex: {
        ko: "분식집에서 떡볶이를 먹었어요.",
        en: "I ate tteokbokki at a snack shop.",
        th: "ฉันกินต๊อกบกกีที่ร้านอาหารว่าง",
        vi: "Tôi đã ăn bánh gạo cay ở quán ăn vặt."
      }
    },
    {
      id: "food-07", cat: "food", ko: "비빔밥", syl: ["비", "빔", "밥"], rom: ["bi", "bim", "bap"], emoji: "🍚",
      meaning: { ko: "밥에 나물과 고추장을 비벼 먹는 음식", en: "bibimbap (mixed rice)", th: "ข้าวยำเกาหลี (บิบิมบับ)", vi: "cơm trộn" },
      ex: {
        ko: "비빔밥에 고추장을 넣고 비벼요.",
        en: "Add gochujang to the bibimbap and mix it.",
        th: "ใส่โคชูจังลงในข้าวยำแล้วคลุกให้เข้ากัน",
        vi: "Cho tương ớt vào cơm trộn rồi trộn đều."
      }
    },
    {
      id: "food-08", cat: "food", ko: "아메리카노", syl: ["아", "메", "리", "카", "노"], rom: ["a", "me", "ri", "ka", "no"], emoji: "🧊",
      meaning: { ko: "에스프레소에 물을 더한 진한 커피", en: "americano", th: "อเมริกาโน่", vi: "cà phê Americano" },
      ex: {
        ko: "아이스 아메리카노 한 잔 주세요.",
        en: "One iced Americano, please.",
        th: "ขออเมริกาโน่เย็นหนึ่งแก้ว",
        vi: "Cho tôi một ly Americano đá."
      }
    },
    {
      id: "food-09", cat: "food", ko: "라면", syl: ["라", "면"], rom: ["ra", "myeon"], emoji: "🍜",
      meaning: { ko: "뜨거운 물에 끓여 먹는 한국식 인스턴트 면", en: "ramyeon (instant noodles)", th: "รามยอน (บะหมี่กึ่งสำเร็จรูป)", vi: "mì gói" },
      ex: {
        ko: "라면에 계란을 넣어서 끓였어요.",
        en: "I cooked ramyeon with an egg.",
        th: "ฉันต้มรามยอนใส่ไข่",
        vi: "Tôi nấu mì gói với trứng."
      }
    },
    {
      id: "food-10", cat: "food", ko: "소주", syl: ["소", "주"], rom: ["so", "ju"], emoji: "🍶",
      meaning: { ko: "삼겹살과 함께 마시는 투명한 술", en: "soju", th: "โซจู", vi: "rượu soju" },
      ex: {
        ko: "회식에서 소주를 한 잔 마셨어요.",
        en: "I had a glass of soju at the company dinner.",
        th: "ฉันดื่มโซจูหนึ่งแก้วในงานเลี้ยงบริษัท",
        vi: "Tôi đã uống một ly soju trong buổi tiệc công ty."
      }
    },
    {
      id: "food-11", cat: "food", ko: "포장", syl: ["포", "장"], rom: ["po", "jang"], emoji: "🥡",
      meaning: { ko: "가게 음식을 가져가려고 싸는 것", en: "takeout", th: "ห่อกลับบ้าน", vi: "đóng gói mang về" },
      ex: {
        ko: "커피 두 잔 포장해 주세요.",
        en: "Two coffees to take out, please.",
        th: "ขอห่อกาแฟสองแก้วกลับบ้าน",
        vi: "Hãy đóng gói hai ly cà phê mang về."
      }
    },
    {
      id: "food-12", cat: "food", ko: "배달", syl: ["배", "달"], rom: ["bae", "dal"], emoji: "🛵",
      meaning: { ko: "주문한 음식을 집으로 가져다주는 것", en: "delivery", th: "ส่งอาหารถึงบ้าน", vi: "giao hàng" },
      ex: {
        ko: "비가 와서 배달을 시켰어요.",
        en: "It rained, so I ordered delivery.",
        th: "ฝนตกเลยสั่งส่งอาหาร",
        vi: "Trời mưa nên tôi đặt giao hàng."
      }
    },

    /* ==================== 03. K-드라마·사랑 표현 (drama) ==================== */
    {
      id: "drama-01", cat: "drama", ko: "안녕하세요", syl: ["안", "녕", "하", "세", "요"], rom: ["an", "nyeong", "ha", "se", "yo"], emoji: "👋",
      meaning: { ko: "만날 때와 헤어질 때 쓰는 정중한 인사", en: "hello", th: "สวัสดีครับ / สวัสดีค่ะ", vi: "xin chào" },
      ex: {
        ko: "안녕하세요, 처음 뵙겠습니다.",
        en: "Hello, nice to meet you.",
        th: "สวัสดีครับ/ค่ะ ยินดีที่ได้รู้จัก",
        vi: "Xin chào, rất vui được gặp bạn."
      }
    },
    {
      id: "drama-02", cat: "drama", ko: "사랑해", syl: ["사", "랑", "해"], rom: ["sa", "rang", "hae"], emoji: "❤️",
      meaning: { ko: "마음이 가득 찬 사람에게 하는 말", en: "I love you", th: "ฉันรักเธอ", vi: "anh yêu em / em yêu anh" },
      ex: {
        ko: "엄마, 사랑해요!",
        en: "Mom, I love you!",
        th: "แม่ครับ/ค่ะ ฉันรักแม่นะ!",
        vi: "Mẹ ơi, con yêu mẹ!"
      }
    },
    {
      id: "drama-03", cat: "drama", ko: "화이팅", syl: ["화", "이", "팅"], rom: ["hwa", "i", "ting"], emoji: "💪",
      meaning: { ko: "힘내라고 응원할 때 크게 외치는 말", en: "you can do it! / fighting!", th: "สู้ ๆ นะ", vi: "cố lên!" },
      ex: {
        ko: "시험 잘 봐요, 화이팅!",
        en: "Good luck on your exam — fighting!",
        th: "สอบให้ดีนะ สู้ ๆ!",
        vi: "Thi tốt nhé, cố lên!"
      }
    },
    {
      id: "drama-04", cat: "drama", ko: "보고 싶어", syl: ["보", "고", "싶", "어"], rom: ["bo", "go", "sip", "eo"], emoji: "🥺",
      meaning: { ko: "떨어져 있는 사람이 그립다고 말하는 표현", en: "I miss you", th: "คิดถึง", vi: "nhớ bạn / nhớ anh..." },
      ex: {
        ko: "보고 싶어요, 빨리 만나요.",
        en: "I miss you — let's meet soon.",
        th: "คิดถึงนะ เจอกันเร็ว ๆ",
        vi: "Nhớ bạn lắm, hẹn sớm gặp nhé."
      }
    },
    {
      id: "drama-05", cat: "drama", ko: "고마워", syl: ["고", "마", "워"], rom: ["go", "ma", "wo"], emoji: "🙏",
      meaning: { ko: "친한 사람에게 가볍게 하는 감사 인사", en: "thanks", th: "ขอบคุณ (แบบกันเอง)", vi: "cảm ơn (thân mật)" },
      ex: {
        ko: "도와줘서 정말 고마워!",
        en: "Thanks a lot for helping!",
        th: "ขอบคุณมากที่ช่วยนะ!",
        vi: "Cảm ơn bạn đã giúp nhé!"
      }
    },
    {
      id: "drama-06", cat: "drama", ko: "미안해", syl: ["미", "안", "해"], rom: ["mi", "an", "hae"], emoji: "😢",
      meaning: { ko: "잘못했을 때 친구에게 하는 사과", en: "sorry", th: "ขอโทษ (แบบกันเอง)", vi: "xin lỗi (thân mật)" },
      ex: {
        ko: "늦어서 미안해.",
        en: "Sorry that I'm late.",
        th: "ขอโทษที่มาสายนะ",
        vi: "Xin lỗi vì đến muộn nhé."
      }
    },
    {
      id: "drama-07", cat: "drama", ko: "괜찮아", syl: ["괜", "찮", "아"], rom: ["gwaen", "chan", "a"], emoji: "😊",
      meaning: { ko: "걱정하는 사람을 안심시키는 말", en: "it's okay", th: "ไม่เป็นไร", vi: "không sao đâu" },
      ex: {
        ko: "괜찮아, 내가 도와줄게.",
        en: "It's okay, I'll help you.",
        th: "ไม่เป็นไร เดี๋ยวฉันช่วย",
        vi: "Không sao đâu, tôi sẽ giúp bạn."
      }
    },
    {
      id: "drama-08", cat: "drama", ko: "대박", syl: ["대", "박"], rom: ["dae", "bak"], emoji: "🎉",
      meaning: { ko: "놀랄 만큼 좋은 일을 보고 외치는 말", en: "awesome! / jackpot!", th: "สุดยอด!", vi: "đỉnh thật! / tuyệt vời!" },
      ex: {
        ko: "와, 이거 진짜 대박!",
        en: "Wow, this is awesome!",
        th: "ว้าว นี่มันสุดยอดจริง ๆ!",
        vi: "Ồ, cái này đỉnh thật!"
      }
    },
    {
      id: "drama-09", cat: "drama", ko: "진짜", syl: ["진", "짜"], rom: ["jin", "jja"], emoji: "🤔",
      meaning: { ko: "놀라거나 확인할 때 자주 쓰는 말", en: "really? / for real", th: "จริงเหรอ? / จริง ๆ", vi: "thật à? / thật sự" },
      ex: {
        ko: "진짜? 내일 쉰다고?",
        en: "Really? We're off tomorrow?",
        th: "จริงเหรอ พรุ่งนี้ได้หยุดเหรอ",
        vi: "Thật à? Mai được nghỉ hả?"
      }
    },
    {
      id: "drama-10", cat: "drama", ko: "오빠", syl: ["오", "빠"], rom: ["op", "pa"], emoji: "😘",
      meaning: { ko: "여자가 나이 많은 남자를 친근하게 부르는 말", en: "oppa (older brother / boyfriend)", th: "โอปป้า (พี่ชาย / แฟน)", vi: "anh ơi / oppa" },
      ex: {
        ko: "오빠, 나 좀 도와줘.",
        en: "Oppa, help me please.",
        th: "โอปป้า ช่วยฉันหน่อย",
        vi: "Anh ơi, giúp em với."
      }
    },
    {
      id: "drama-11", cat: "drama", ko: "첫사랑", syl: ["첫", "사", "랑"], rom: ["cheot", "sa", "rang"], emoji: "💕",
      meaning: { ko: "처음으로 마음이 설레었던 사람", en: "first love", th: "รักแรก", vi: "mối tình đầu" },
      ex: {
        ko: "그 드라마는 첫사랑 이야기예요.",
        en: "That drama is a story about first love.",
        th: "ละครเรื่องนั้นเป็นเรื่องราวของรักแรก",
        vi: "Bộ phim đó là câu chuyện về mối tình đầu."
      }
    },
    {
      id: "drama-12", cat: "drama", ko: "설레다", syl: ["설", "레", "다"], rom: ["seol", "le", "da"], emoji: "💓",
      meaning: { ko: "기대나 사랑 때문에 가슴이 두근대는 것", en: "to feel flutters", th: "ใจเต้นตึกตัก (รู้สึกหวั่นไหว)", vi: "rung động / xao xuyến" },
      ex: {
        ko: "여행을 앞두고 마음이 설레다.",
        en: "My heart flutters ahead of the trip.",
        th: "ก่อนออกเดินทาง ใจฉันก็เต้นตึกตัก",
        vi: "Trước chuyến đi, lòng tôi rộn ràng."
      }
    }
  ];

  /* 결과 화면 배너 링크 (실제 공개 주소) */
  var LINKS = {
    saju: "https://worldpeople365.github.io/worldpeople-myeongri/",
    job: "https://payhip.com/b/2AzBM"
  };

  root.HG_DATA = {
    LANGS: LANGS,
    LANG_LABEL: LANG_LABEL,
    LANG_NAME: LANG_NAME,
    CATEGORIES: CATEGORIES,
    UI: UI,
    WORDS: WORDS,
    LINKS: LINKS
  };
})(typeof window !== "undefined" ? window : globalThis);
