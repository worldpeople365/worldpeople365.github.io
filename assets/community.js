/* ============================================================
   WorldPeople — 커뮤니티 (/community/) · 2026-12-24 초안 v1 (0크레딧 · 로컬 전용)
   ------------------------------------------------------------
   · 게시판 5개: free(자유) · tips(꿀팁) · food(맛집) · market(중고/나눔) · meetup(모임/풋살) + all(전체)
   · GAS v29 계약(별도 문서 work/community-draft-1224/GAS_V29_CONTRACT.md):
       GET  ?action=community_list&cat=all&limit=30&cid=…          → {ok, posts:[…], next_before}
       GET  ?action=community_list&id=CM-…&cid=…                   → {ok, post:{…}, comments:[…]}
       POST action:community_post    {cat,nick,country,title,body,photo(0|1 dataURL),lang,cid,_honey}
       POST action:community_comment {post_id,nick,country,text,lang,cid,_honey}
       POST action:community_like    {post_id,on:1|0,cid}
       POST action:community_report  {post_id,reason,detail,lang,cid}
     GAS 웹훅은 Content-Type 헤더 없이 JSON 문자열(text/plain)로 POST → CORS 사전요청 없음.
   · GAS v29 가 아직 배포 전이면 GET community_list 가 posts 를 돌려주지 않는다
     (v28 은 모르는 GET action 에 {ok:true,status:'ready'} 를 준다) → 그때만 아래 DEMO_SEED_POSTS 로
     미리보기 피드를 채우고, 쓰기·댓글·좋아요·신고는 이 브라우저 안에서만 처리한다(서버로 안 보냄).
     ⚠️ GAS v29 배포 전에 이 페이지가 라이브에 올라가면 POST 가 v28 일반 주문 메일 경로로 떨어지므로
        반드시 GAS v29 배포 후에 push 할 것.
   ============================================================ */
(function () {
  'use strict';

  var GAS_URL = 'https://script.google.com/macros/s/AKfycbyIPvWdcNWAoL95NptSfte1NaHc68bt3XLojuezWhTfJimzhIaYLJs3MHYalfC-8fl9/exec';
  var GAS_TOKEN = 'wp365-order-2026';
  var REQ_TIMEOUT = 20000;

  var LANGS = ['ko', 'en', 'th', 'vi'];
  var LANG_NAME = { ko: '한국어', en: 'English', th: 'ไทย', vi: 'Tiếng Việt' };
  var CATS = ['free', 'tips', 'food', 'market', 'meetup'];
  var CAT_EMOJI = { free: '💬', tips: '💡', food: '🍜', market: '🛍️', meetup: '⚽' };
  var FLAG = { th: '🇹🇭', vn: '🇻🇳', kr: '🇰🇷', other: '🌏' };

  var LS = {
    nick: 'wp_community_nick_v1',
    country: 'wp_community_country_v1',
    cid: 'wp_community_cid_v1',
    likes: 'wp_community_likes_v1',
    reported: 'wp_community_reported_v1',
    last: 'wp_community_last_v1',
    lang: 'wp-lang'
  };

  var COOLDOWN_MS = 60000;              /* 글쓰기 쿨다운 60초 (서버도 같은 한도) */
  var COMMENT_COOLDOWN_MS = 3000;       /* 댓글 연속 전송 방지(로컬) */
  var MAX_PHOTO_CHARS = 45000;          /* Google Sheets 셀 한도 50,000자 보호 — 넘으면 단계적으로 더 줄인다 */
  var PHOTO_STEPS = [[1280, 0.8], [1080, 0.72], [900, 0.64], [760, 0.56], [640, 0.5], [520, 0.45]];

  /* 개인정보·광고 가드 (클라이언트 1차 · 서버 GAS v29 도 같은 정규식으로 한 번 더 막는다) */
  var CONTACT_RE = /(?:(?:^|[^\d])(?:\+?82[-. ]?)?0?1[016789][-. ]?\d{3,4}[-. ]?\d{4}(?:[^\d]|$))|(?:\b\d{2,6}[- ]\d{2,6}[- ]\d{4,8}\b)|(?:\b\d{10,14}\b)|(?:https?:\/\/|www\.)|(?:\b[a-z0-9-]+\.(?:com|net|kr|me|ly|co\.kr)\b)/i;
  var PROFANE_RE = /(씨발|시발|ㅅㅂ|개새끼|병신|꺼져|fuck|shit|bitch|asshole|motherfucker|เหี้ย|ไอ้สัตว์|quái vật|địt|lồn|cặc|đéo)/i;

  /* ============================================================
     ⚠️ DEMO_SEED_POSTS — 로컬 미리보기 전용 "샘플 글" (가짜 데이터!)
     GAS v29(community_list)가 아직 없을 때만 피드를 채우는 용도. 실제 서비스 데이터가 아니다.
     GAS v29 배포 후에는 community_list 응답의 실제 글만 쓰이므로 이 배열은 지워도 된다.
     (사진 2장은 community/img/seed-*.jpg — 미리보기용 샘플 이미지)
     ============================================================ */
  var DEMO_SEED_POSTS = [
    { id: 'seed-1', cat: 'tips', country: 'th', nick: 'พลอย', minAgo: 6, likes: 14,
      title: 'ต่อวีซ่า D-10 ที่สำนักงานตรวจคนเข้าเมือง 대구 ต้องจองคิวก่อนไหมคะ?',
      body: 'เดือนหน้าวีซ่าหมดอายุ ต้องไปต่อ D-10 ค่ะ ใครเพิ่งไปมาแล้วช่วยบอกหน่อยนะคะ ต้องจองคิวก่อนไหม ต้องเตรียมเอกสารอะไรบ้าง 🙏',
      comments: [
        { nick: 'มิน', country: 'th', minAgo: 4, text: 'ต้องจองคิวก่อนค่ะ จองในเว็บ Hi Korea แล้วปริ้นต์ใบจองไปด้วยนะคะ' },
        { nick: '현수', country: 'kr', minAgo: 2, text: '신청서는 현장에 있어요. 여권·외국인등록증·거주지 증빙 챙겨 가세요!' }
      ] },
    { id: 'seed-2', cat: 'food', country: 'th', nick: 'ลุงชัย', minAgo: 28, likes: 21,
      title: 'ร้านอาหารไทยอร่อย ๆ แถวอันซาน 🍜',
      body: 'ร้าน "ซอยไทย" ใกล้สถานีอันซาน ราคาไม่แพง ต้มยำรสชาติเหมือนบ้านเราเลย แนะนำมื้อกลางวัน คนเยอะนิดนึง ใครมีร้านอร่อย ๆ อื่นมาแชร์กันได้นะครับ',
      comments: [
        { nick: 'นก', country: 'th', minAgo: 12, text: 'เคยกินเหมือนกันค่ะ อร่อยมาก 👍' }
      ] },
    { id: 'seed-3', cat: 'food', country: 'vn', nick: 'Minh Anh', minAgo: 52, likes: 33,
      photo: '/community/img/seed-pho.jpg',
      title: 'Quán phở ngon gần Daegu mà giá chỉ 9.000₩',
      body: 'Quán nhỏ gần cổng trường đại học. Nước dùng thơm, thịt nhiều, chủ quán dễ thương. Buổi trưa đông nên đi trước 12h nhé mọi người 🍜',
      comments: [
        { nick: 'Hải', country: 'vn', minAgo: 30, text: 'Địa chỉ ở đâu vậy bạn? Cho mình xin với 🙏' },
        { nick: 'Minh Anh', country: 'vn', minAgo: 22, text: 'Gần cổng ĐH Yeungnam ấy, mình nhắn chỉ rõ cho bạn nha!' }
      ] },
    { id: 'seed-4', cat: 'market', country: 'vn', nick: 'Thu Hà', minAgo: 80, likes: 7,
      title: 'Bán nồi cơm điện Cuckoo 1.8L — 45.000₩ (dùng 6 tháng)',
      body: 'Mình chuyển nhà nên bán lại nồi cơm điện Cuckoo 1.8L, còn rất mới, nấu ngon. Ai cần thì để lại bình luận nhé (đừng ghi số điện thoại trong bài nha mọi người).',
      comments: [
        { nick: 'Bảo', country: 'vn', minAgo: 60, text: 'Còn không bạn? Mình ở Dalseong-gun này.' }
      ] },
    { id: 'seed-5', cat: 'market', country: 'kr', nick: '동네형', minAgo: 130, likes: 9,
      title: '이불커버 2장 나눔합니다 (논공읍)',
      body: '이사하면서 안 쓰게 된 싱글 이불커버 2장 나눔해요. 깨끗하게 세탁해 두었고 직접 가지러 오시면 됩니다. 댓글로 답 달면 시간 맞춰 드릴게요!',
      comments: [
        { nick: 'หนิง', country: 'th', minAgo: 100, text: 'ยังมีไหมคะ? ไปรับได้ค่ะ 🙏' }
      ] },
    { id: 'seed-6', cat: 'meetup', country: 'th', nick: 'พงศ์', minAgo: 190, likes: 18,
      title: '⚽ เสาร์นี้ฟุตซอลกันไหมครับ (ซูวอน)',
      body: 'ตอนนี้มีกันอยู่ 6 คน หาอีก 3-4 คนครับ เสาร์นี้ 18:00 น. สนามในซูวอน ค่าสนามหารกันคนละไม่เกิน 5,000 วอน มือใหม่ก็เล่นได้นะครับ 😄',
      comments: [
        { nick: 'แบงค์', country: 'th', minAgo: 150, text: 'ไปด้วยคนครับ!' },
        { nick: '현수', country: 'kr', minAgo: 120, text: '저도 갈게요! 자리 남았나요?' }
      ] },
    { id: 'seed-7', cat: 'meetup', country: 'vn', nick: 'Hải', minAgo: 300, likes: 11,
      title: 'Chủ nhật này đá bóng giao lưu — còn 2 slot',
      body: 'Sân gần Daegu Seongseo. Anh em nào rảnh ra giao lưu cho vui nhé, 9h sáng chủ nhật. Có bóng và áo tập hết rồi, chỉ cần mang giày đến thôi.',
      comments: [
        { nick: 'Tuấn', country: 'vn', minAgo: 250, text: 'Cho mình 1 slot với nhé!' }
      ] },
    { id: 'seed-8', cat: 'tips', country: 'kr', nick: '월드피플', minAgo: 420, likes: 26,
      photo: '/community/img/seed-emart24.jpg',
      title: '이마트24 편의점 택배 — 예약번호만 넣으면 끝!',
      body: '편의점 택배 처음 보내 봤는데, 사진만 보내서 예약했더니 문자로 온 예약번호를 매장 기계에 입력만 하니까 바로 접수됐어요. 포장은 집에서 미리 해 가세요! 오전에 보내면 하루 더 빨라요.',
      comments: [
        { nick: 'พลอย', country: 'th', minAgo: 380, text: 'สะดวกมากเลยค่ะ ขอบคุณสำหรับข้อมูล 🙏' },
        { nick: '민지', country: 'kr', minAgo: 350, text: '오전에 보내면 진짜 하루 빨라요 👍' }
      ] },
    { id: 'seed-9', cat: 'free', country: 'th', nick: 'น้องพลอย', minAgo: 520, likes: 24,
      title: 'คิดถึงบ้าน... ใครรู้สึกเหมือนกันบ้างไหม 😢',
      body: 'ทำงานมาสามเดือนแล้ว ยังปรับกับอากาศหนาวไม่ค่อยได้เลย ใครมีวิธีคลายเหงาบ้างคะ? อยากคุยกับคนไทยด้วยกันบ้าง 💛',
      comments: [
        { nick: 'ลุงชัย', country: 'th', minAgo: 480, text: 'สู้ ๆ นะครับ ทุกคนผ่านช่วงนี้กันทั้งนั้น' },
        { nick: 'พงศ์', country: 'th', minAgo: 460, text: 'เสาร์นี้มาเล่นฟุตซอลกับพวกเราสิครับ หายเหงาแน่นอน 😄' }
      ] },
    { id: 'seed-10', cat: 'free', country: 'vn', nick: 'Bảo', minAgo: 780, likes: 16,
      title: 'Mùa đông đầu tiên ở Hàn Quốc ❄️',
      body: 'Mình mới sang tháng 11, lần đầu thấy tuyết luôn! Mọi người hay mua áo ấm ở đâu vậy ạ? Giá học sinh sinh viên càng tốt nha 😅',
      comments: [
        { nick: 'Thu Hà', country: 'vn', minAgo: 700, text: 'Thử ra chợ đồ cũ hoặc mấy shop quanh trường đại học xem, rẻ mà ấm lắm!' }
      ] }
  ];

  /* ---------- i18n (KO/EN/TH/VI) ---------- */
  var I18N = {
    ko: {
      docTitle: '월드피플 커뮤니티 | WorldPeople', back: '홈',
      heroTitle: '💬 월드피플 커뮤니티', heroSub: '한국 생활, 같이 물어보고 나눠요',
      safety: '서로 존중해 주세요 · 전화번호/계좌/불법 광고는 삭제됩니다',
      tabAll: '전체', cat_free: '자유', cat_tips: '부동산', cat_food: '구인구직', cat_market: '중고/나눔', cat_meetup: '모임/풋살',
      like: '좋아요', comment: '댓글', report: '신고', reported: '신고됨',
      writeFab: '글쓰기', sheetWriteTitle: '✏️ 글쓰기', detailTitle: '글 보기',
      lblCategory: '게시판', lblNick: '닉네임', phNick: '예: 민트, Minh, พลอย', lblCountry: '국가',
      lblTitle: '제목', phTitle: '한 줄 제목', lblBody: '내용', phBody: '궁금한 것, 부동산, 일자리, 나눔… 자유롭게 적어 주세요',
      lblPhoto: '사진 1장 (선택)', btnPhotoCam: '사진 찍기', btnPhotoGal: '앨범에서 고르기', btnPhotoRemove: '빼기',
      photoHint: '사진은 자동으로 줄여서 올라가요 (최대 1280px)', btnSubmit: '올리기', btnSubmitting: '올리는 중…', btnSend: '보내기',
      rewardHint: '🎁 로그인/전화번호 연결 시 글 1개 +50P 적립!', lblPointPhone: '회원 전화번호 (선택)', phPointPhone: '010-1234-5678',
      rewardSub: '회원이면 본문 20자 이상 글 1개에 +50P · 하루 5개까지', postedReward: '✅ 올렸어요! +50P 적립 🎁', postedDailyCap: '✅ 올렸어요! 오늘 +P 적립(5개)은 마쳤어요',
      errCat: '게시판을 골라 주세요', errNick: '닉네임을 2~20자로 적어 주세요', errTitle: '제목을 2~60자로 적어 주세요',
      errBody: '내용을 5~1000자로 적어 주세요', errPhoto: '사진이 너무 크거나 읽을 수 없어요. 다른 사진으로 골라 주세요',
      errRate: '방금 올리셨어요. 잠시 후 다시 올릴 수 있어요', errBlocked: '전화번호·계좌번호·링크는 개인정보 보호를 위해 올릴 수 없어요',
      errProfane: '욕설·비방 표현은 올릴 수 없어요', errNet: '연결이 불안정해요. 잠시 후 다시 시도해 주세요',
      errTooFast: '방금 올리셨어요. {s}초 뒤에 다시 올릴 수 있어요',
      posted: '✅ 올렸어요!', postedLocal: '✅ 올렸어요! (미리보기라 이 기기에만 보여요)',
      commentsN: '댓글 {n}', noComments: '아직 댓글이 없어요. 첫 댓글을 남겨 보세요!', phComment: '한 줄 댓글', phCommentNick: '닉네임',
      commentPosted: '댓글을 남겼어요', errComment: '댓글을 1~200자로 적어 주세요', errCommentNick: '닉네임을 2~20자로 적어 주세요',
      reportTitle: '🚩 신고하기', reportSub: '신고하면 운영자가 바로 확인해요',
      reasonSpam: '스팸·광고', reasonAbuse: '욕설·비방', reasonPersonal: '전화번호·계좌 등 개인정보', reasonFraud: '사기·허위 정보', reasonOther: '기타',
      reportDetailPh: '자세한 내용 (선택)', btnCancel: '취소', btnReport: '신고 보내기', reportedMsg: '🚩 신고 접수됐어요. 확인 후 조치할게요.',
      errReportReason: '신고할 내용을 골라 주세요',
      demoNote: '미리보기용 샘플 글 · GAS v29 연결 후에는 실제 글만 보여요',
      empty: '아직 글이 없어요. 첫 글을 써 보세요!', loading: '불러오는 중…', loadMore: '더 보기', loadFail: '글을 불러오지 못했어요',
      tJustNow: '방금 전', tMin: '{n}분 전', tHour: '{n}시간 전', tDay: '{n}일 전'
    },
    en: {
      docTitle: 'WorldPeople Community | WorldPeople', back: 'Home',
      heroTitle: '💬 WorldPeople Community', heroSub: 'Ask and share about life in Korea',
      safety: 'Be kind · Phone numbers, bank accounts and spam ads are removed',
      tabAll: 'All', cat_free: 'Free', cat_tips: 'Real estate', cat_food: 'Jobs', cat_market: 'Market', cat_meetup: 'Meetup/Futsal',
      like: 'Like', comment: 'Comment', report: 'Report', reported: 'Reported',
      writeFab: 'Write', sheetWriteTitle: '✏️ Write a post', detailTitle: 'Post',
      lblCategory: 'Board', lblNick: 'Nickname', phNick: 'e.g. Mint, Minh, พลอย', lblCountry: 'Country',
      lblTitle: 'Title', phTitle: 'One-line title', lblBody: 'Body', phBody: 'Questions, real estate, jobs, giveaways… write freely',
      lblPhoto: '1 photo (optional)', btnPhotoCam: 'Take a photo', btnPhotoGal: 'Choose from gallery', btnPhotoRemove: 'Remove',
      photoHint: 'Photos are resized automatically (max 1280px)', btnSubmit: 'Post', btnSubmitting: 'Posting…', btnSend: 'Send',
      rewardHint: '🎁 Link your member phone and get +50P per post!', lblPointPhone: 'Member phone (optional)', phPointPhone: '010-1234-5678',
      rewardSub: 'Members get +50P per post (20+ chars, max 5 a day)', postedReward: '✅ Posted! +50P added 🎁', postedDailyCap: '✅ Posted! Daily reward limit (5) reached',
      errCat: 'Choose a board', errNick: 'Nickname must be 2–20 characters', errTitle: 'Title must be 2–60 characters',
      errBody: 'Body must be 5–1000 characters', errPhoto: "This photo is too large or unreadable. Try another one",
      errRate: 'You just posted. Please try again shortly', errBlocked: 'Phone numbers, bank accounts and links cannot be posted',
      errProfane: 'Insults and abusive words cannot be posted', errNet: 'Connection is unstable. Please try again shortly',
      errTooFast: 'You just posted. Try again in {s}s',
      posted: '✅ Posted!', postedLocal: '✅ Posted! (preview: visible on this device only)',
      commentsN: 'Comments {n}', noComments: 'No comments yet. Be the first!', phComment: 'One-line comment', phCommentNick: 'Nickname',
      commentPosted: 'Comment added', errComment: 'Comment must be 1–200 characters', errCommentNick: 'Nickname must be 2–20 characters',
      reportTitle: '🚩 Report', reportSub: 'Our team will check it right away',
      reasonSpam: 'Spam / ads', reasonAbuse: 'Insults / abuse', reasonPersonal: 'Phone / bank info', reasonFraud: 'Scam / false info', reasonOther: 'Other',
      reportDetailPh: 'Details (optional)', btnCancel: 'Cancel', btnReport: 'Send report', reportedMsg: '🚩 Reported. We will review it soon.',
      errReportReason: 'Choose a reason',
      demoNote: 'Preview sample posts · live posts only after GAS v29 is connected',
      empty: 'No posts yet. Write the first one!', loading: 'Loading…', loadMore: 'Load more', loadFail: 'Could not load posts',
      tJustNow: 'just now', tMin: '{n} min ago', tHour: '{n} h ago', tDay: '{n} d ago'
    },
    th: {
      docTitle: 'ชุมชน WorldPeople | WorldPeople', back: 'หน้าแรก',
      heroTitle: '💬 ชุมชน WorldPeople', heroSub: 'ถามและแบ่งปันเรื่องการใช้ชีวิตในเกาหลี',
      safety: 'เคารพกันนะคะ · เบอร์โทร เลขบัญชี และโฆษณาผิดกฎจะถูกลบ',
      tabAll: 'ทั้งหมด', cat_free: 'พูดคุย', cat_tips: 'อสังหาริมทรัพย์', cat_food: 'สมัครงาน', cat_market: 'มือสอง/แบ่งปัน', cat_meetup: 'พบปะ/ฟุตซอล',
      like: 'ถูกใจ', comment: 'คอมเมนต์', report: 'รายงาน', reported: 'รายงานแล้ว',
      writeFab: 'เขียน', sheetWriteTitle: '✏️ เขียนโพสต์', detailTitle: 'ดูโพสต์',
      lblCategory: 'กระดาน', lblNick: 'ชื่อเล่น', phNick: 'เช่น มินต์, Minh, พลอย', lblCountry: 'ประเทศ',
      lblTitle: 'หัวข้อ', phTitle: 'หัวข้อสั้น ๆ', lblBody: 'เนื้อหา', phBody: 'คำถาม อสังหาริมทรัพย์ งาน แบ่งปัน… เขียนได้เลย',
      lblPhoto: 'รูป 1 รูป (ไม่บังคับ)', btnPhotoCam: 'ถ่ายรูป', btnPhotoGal: 'เลือกรูปจากอัลบั้ม', btnPhotoRemove: 'เอา',
      photoHint: 'รูปจะถูกย่อขนาดอัตโนมัติ (สูงสุด 1280px)', btnSubmit: 'โพสต์', btnSubmitting: 'กำลังโพสต์…', btnSend: 'ส่ง',
      rewardHint: '🎁 เชื่อมต่อเบอร์สมาชิก รับ +50P ต่อ 1 โพสต์!', lblPointPhone: 'เบอร์โทรสมาชิก (ไม่บังคับ)', phPointPhone: '010-1234-5678',
      rewardSub: 'สมาชิกได้ +50P ต่อโพสต์ (เนื้อหา 20 ตัวอักษรขึ้นไป · วันละ 5 โพสต์)', postedReward: '✅ โพสต์แล้ว! รับ +50P 🎁', postedDailyCap: '✅ โพสต์แล้ว! วันนี้ครบ 5 โพสต์ที่ได้คะแนนแล้ว',
      errCat: 'เลือกกระดานก่อนนะคะ', errNick: 'ชื่อเล่น 2–20 ตัวอักษร', errTitle: 'หัวข้อ 2–60 ตัวอักษร',
      errBody: 'เนื้อหา 5–1000 ตัวอักษร', errPhoto: 'รูปใหญ่เกินไปหรืออ่านไม่ได้ ลองเลือกรูปอื่นนะคะ',
      errRate: 'เพิ่งโพสต์ไป รอสักครู่แล้วลองใหม่นะคะ', errBlocked: 'ไม่สามารถลงเบอร์โทร เลขบัญชี หรือลิงก์ได้',
      errProfane: 'ไม่สามารถลงคำหยาบหรือคำดูถูกได้', errNet: 'การเชื่อมต่อไม่เสถียร ลองใหม่อีกครั้งนะคะ',
      errTooFast: 'เพิ่งโพสต์ไป รออีก {s} วินาที',
      posted: '✅ โพสต์แล้ว!', postedLocal: '✅ โพสต์แล้ว! (ตัวอย่าง: เห็นเฉพาะเครื่องนี้)',
      commentsN: 'คอมเมนต์ {n}', noComments: 'ยังไม่มีความคิดเห็น มาเป็นคนแรกกันเลย!', phComment: 'ความคิดเห็นสั้น ๆ', phCommentNick: 'ชื่อเล่น',
      commentPosted: 'ส่งความคิดเห็นแล้ว', errComment: 'ความคิดเห็น 1–200 ตัวอักษร', errCommentNick: 'ชื่อเล่น 2–20 ตัวอักษร',
      reportTitle: '🚩 รายงาน', reportSub: 'ทีมงานจะตรวจสอบโดยเร็ว',
      reasonSpam: 'สแปม/โฆษณา', reasonAbuse: 'คำหยาบ/ดูถูก', reasonPersonal: 'เบอร์โทร/เลขบัญชี', reasonFraud: 'หลอกลวง/ข้อมูลเท็จ', reasonOther: 'อื่น ๆ',
      reportDetailPh: 'รายละเอียด (ไม่บังคับ)', btnCancel: 'ยกเลิก', btnReport: 'ส่งรายงาน', reportedMsg: '🚩 ได้รับรายงานแล้ว ทีมงานจะตรวจสอบค่ะ',
      errReportReason: 'เลือกเหตุผลก่อนนะคะ',
      demoNote: 'โพสต์ตัวอย่างสำหรับดูตัวอย่าง · จะแสดงโพสต์จริงเมื่อเชื่อมต่อ GAS v29',
      empty: 'ยังไม่มีโพสต์ มาเขียนโพสต์แรกกันเลย!', loading: 'กำลังโหลด…', loadMore: 'ดูเพิ่มเติม', loadFail: 'โหลดโพสต์ไม่สำเร็จ',
      tJustNow: 'เมื่อสักครู่', tMin: '{n} นาทีที่แล้ว', tHour: '{n} ชั่วโมงที่แล้ว', tDay: '{n} วันที่แล้ว'
    },
    vi: {
      docTitle: 'Cộng đồng WorldPeople | WorldPeople', back: 'Trang chủ',
      heroTitle: '💬 Cộng đồng WorldPeople', heroSub: 'Hỏi và chia sẻ chuyện sống ở Hàn Quốc',
      safety: 'Tôn trọng nhau nhé · Số điện thoại, số tài khoản, quảng cáo trái phép sẽ bị xóa',
      tabAll: 'Tất cả', cat_free: 'Tự do', cat_tips: 'Bất động sản', cat_food: 'Việc làm', cat_market: 'Đồ cũ/Cho tặng', cat_meetup: 'Giao lưu/Futsal',
      like: 'Thích', comment: 'Bình luận', report: 'Báo cáo', reported: 'Đã báo cáo',
      writeFab: 'Viết bài', sheetWriteTitle: '✏️ Viết bài', detailTitle: 'Xem bài',
      lblCategory: 'Chuyên mục', lblNick: 'Biệt danh', phNick: 'VD: Mint, Minh, พลอย', lblCountry: 'Quốc gia',
      lblTitle: 'Tiêu đề', phTitle: 'Tiêu đề ngắn gọn', lblBody: 'Nội dung', phBody: 'Câu hỏi, bất động sản, việc làm, cho tặng… viết thoải mái nhé',
      lblPhoto: '1 ảnh (không bắt buộc)', btnPhotoCam: 'Chụp ảnh', btnPhotoGal: 'Chọn từ thư viện', btnPhotoRemove: 'Bỏ',
      photoHint: 'Ảnh sẽ được tự động thu nhỏ (tối đa 1280px)', btnSubmit: 'Đăng', btnSubmitting: 'Đang đăng…', btnSend: 'Gửi',
      rewardHint: '🎁 Liên kết SĐT thành viên nhận +50P cho mỗi bài!', lblPointPhone: 'SĐT thành viên (không bắt buộc)', phPointPhone: '010-1234-5678',
      rewardSub: 'Thành viên nhận +50P mỗi bài (nội dung từ 20 ký tự · tối đa 5 bài/ngày)', postedReward: '✅ Đã đăng! Đã cộng +50P 🎁', postedDailyCap: '✅ Đã đăng! Hôm nay đã đủ 5 bài nhận thưởng',
      errCat: 'Chọn chuyên mục nhé', errNick: 'Biệt danh 2–20 ký tự', errTitle: 'Tiêu đề 2–60 ký tự',
      errBody: 'Nội dung 5–1000 ký tự', errPhoto: 'Ảnh quá lớn hoặc không đọc được. Thử ảnh khác nhé',
      errRate: 'Bạn vừa đăng. Vui lòng thử lại sau ít phút', errBlocked: 'Không được đăng số điện thoại, số tài khoản hoặc đường link',
      errProfane: 'Không được đăng từ ngữ thô tục, xúc phạm', errNet: 'Kết nối chưa ổn định. Vui lòng thử lại',
      errTooFast: 'Bạn vừa đăng. Thử lại sau {s} giây',
      posted: '✅ Đã đăng!', postedLocal: '✅ Đã đăng! (xem trước: chỉ hiển thị trên máy này)',
      commentsN: 'Bình luận {n}', noComments: 'Chưa có bình luận. Hãy là người đầu tiên!', phComment: 'Bình luận một dòng', phCommentNick: 'Biệt danh',
      commentPosted: 'Đã gửi bình luận', errComment: 'Bình luận 1–200 ký tự', errCommentNick: 'Biệt danh 2–20 ký tự',
      reportTitle: '🚩 Báo cáo', reportSub: 'Quản trị viên sẽ kiểm tra ngay',
      reasonSpam: 'Spam/quảng cáo', reasonAbuse: 'Chửi bới/xúc phạm', reasonPersonal: 'SĐT/tài khoản', reasonFraud: 'Lừa đảo/tin sai', reasonOther: 'Khác',
      reportDetailPh: 'Chi tiết (không bắt buộc)', btnCancel: 'Hủy', btnReport: 'Gửi báo cáo', reportedMsg: '🚩 Đã nhận báo cáo. Chúng tôi sẽ kiểm tra sớm.',
      errReportReason: 'Chọn lý do nhé',
      demoNote: 'Bài mẫu xem trước · sẽ chỉ hiển thị bài thật sau khi kết nối GAS v29',
      empty: 'Chưa có bài nào. Hãy viết bài đầu tiên!', loading: 'Đang tải…', loadMore: 'Xem thêm', loadFail: 'Không tải được bài',
      tJustNow: 'vừa xong', tMin: '{n} phút trước', tHour: '{n} giờ trước', tDay: '{n} ngày trước'
    }
  };

  /* ---------- state ---------- */
  var state = {
    lang: 'ko', cat: 'all',
    posts: [], commentsByPost: {}, liked: loadSet(LS.likes), reported: loadSet(LS.reported),
    demo: false, loading: false, nextBefore: null, demoLoaded: false,
    detailId: null, reportId: null, commentsFetched: {},
    wCat: '', wCountry: '', wPhoto: '', photoBusy: false,
    submitting: false, commentSending: false, lastCommentAt: 0
  };

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function t(k) {
    var d = I18N[state.lang] || I18N.ko;
    if (d[k] != null) return d[k];
    return I18N.ko[k] != null ? I18N.ko[k] : k;
  }
  function tf(k, n) { return t(k).replace('{n}', n).replace('{s}', n); }
  function getLS(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function setLS(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function loadSet(k) {
    try {
      var a = JSON.parse(localStorage.getItem(k) || '[]');
      var o = {}; if (Array.isArray(a)) a.forEach(function (x) { o[x] = true; });
      return o;
    } catch (e) { return {}; }
  }
  function saveSet(k, o) {
    try { localStorage.setItem(k, JSON.stringify(Object.keys(o))); } catch (e) {}
  }
  function getCid() {
    var c = getLS(LS.cid);
    if (!c || !/^[a-f0-9]{16}$/.test(c)) {
      c = '';
      try {
        var a = new Uint8Array(8);
        (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.floor(Math.random() * 256); });
        for (var i = 0; i < a.length; i++) c += ('0' + a[i].toString(16)).slice(-2);
      } catch (e) { c = ('0000000000000000' + Math.floor(Math.random() * 1e16).toString(16)).slice(-16); }
      setLS(LS.cid, c);
    }
    return c;
  }
  function defaultCountry() {
    return state.lang === 'th' ? 'th' : state.lang === 'vi' ? 'vn' : state.lang === 'ko' ? 'kr' : 'other';
  }
  function myCountry() { return getLS(LS.country) || defaultCountry(); }
  function toMs(v) {
    if (typeof v === 'number') return v;
    var s = String(v || '').trim();
    if (!s) return Date.now();
    var n = Date.parse(s.replace(' ', 'T') + '+09:00');
    if (isNaN(n)) n = Date.parse(s);
    return isNaN(n) ? Date.now() : n;
  }
  function timeAgo(ts) {
    var d = Date.now() - ts;
    if (d < 60000) return t('tJustNow');
    var m = Math.floor(d / 60000);
    if (m < 60) return tf('tMin', m);
    var h = Math.floor(m / 60);
    if (h < 24) return tf('tHour', h);
    return tf('tDay', Math.floor(h / 24));
  }
  function findPost(id) {
    for (var i = 0; i < state.posts.length; i++) if (state.posts[i].id === id) return state.posts[i];
    return null;
  }

  /* ---------- DOM refs ---------- */
  var elTabs = $('#tabs'), elFeed = $('#feed'), elFeedMsg = $('#feedMsg'), elDemoNote = $('#demoNote'),
      elToast = $('#toast'), elWriteFab = $('#writeFab'),
      elLangBtn = $('#langBtn'), elLangLabel = $('#langLabel'), elLangMenu = $('#langMenu'),
      detailWrap = $('#detailWrap'), detailBody = $('#detailBody'), commentForm = $('#commentForm'),
      cNick = $('#cNick'), cText = $('#cText'), cSend = $('#cSend'), cErr = $('#cErr'), cHoney = $('#cHoney'),
      writeWrap = $('#writeWrap'), writeForm = $('#writeForm'),
      wHoney = $('#wHoney'), wCatPick = $('#wCatPick'), wFlagPick = $('#wFlagPick'),
      wNick = $('#wNick'), wTitle = $('#wTitle'), wBody = $('#wBody'), wCount = $('#wCount'), wPhone = $('#wPhone'),
      wPhoto = $('#wPhoto'), wPhotoCam = $('#wPhotoCam'), wPhotoBtn = $('#wPhotoBtn'), wPhotoPrev = $('#wPhotoPrev'), wPhotoImg = $('#wPhotoImg'), wPhotoDel = $('#wPhotoDel'),
      wErr = $('#wErr'), wCool = $('#wCool'), wSubmit = $('#wSubmit'), wSubmitTxt = $('#wSubmitTxt'),
      reportWrap = $('#reportWrap'), reportForm = $('#reportForm'), reportReasons = $('#reportReasons'), rDetail = $('#rDetail'), rErr = $('#rErr'), rSubmit = $('#rSubmit');
  if (!elTabs || !elFeed) return;

  var SHEETS = { detail: detailWrap, write: writeWrap, report: reportWrap };

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    elToast.textContent = msg;
    elToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { elToast.hidden = true; }, 2600);
  }

  /* ---------- language ---------- */
  function applyLang(lang, save) {
    if (LANGS.indexOf(lang) < 0) lang = 'ko';
    state.lang = lang;
    document.documentElement.lang = lang;
    document.body.className = 'lang-' + lang + (document.body.classList.contains('no-scroll') ? ' no-scroll' : '');
    document.title = t('docTitle');
    $all('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $all('[data-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-ph'))); });
    elLangLabel.textContent = LANG_NAME[lang];
    $all('button[data-lang]', elLangMenu).forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-lang') === lang ? 'true' : 'false'); });
    if (save) setLS(LS.lang, lang);
    renderTabs();
    renderFeed();
    if (state.detailId) renderDetail();
    updateCount();
  }
  function initLang() {
    var q = null;
    try { q = new URLSearchParams(location.search).get('lang'); } catch (e) {}
    var init = '';
    if (q && LANGS.indexOf(q) >= 0) init = q;
    if (!init) { var sv = getLS(LS.lang); if (sv && LANGS.indexOf(sv) >= 0) init = sv; }
    if (!init) {
      var prefs = [];
      try { prefs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || '']; } catch (e) {}
      for (var i = 0; i < prefs.length && !init; i++) {
        var bl = String(prefs[i] || '').toLowerCase().split('-')[0];
        if (LANGS.indexOf(bl) >= 0) init = bl;
      }
    }
    if (!init) init = 'en';
    applyLang(init, false);
  }

  /* ---------- tabs ---------- */
  function renderTabs() {
    var tabs = ['all'].concat(CATS);
    elTabs.innerHTML = tabs.map(function (c) {
      var label = c === 'all' ? t('tabAll') : t('cat_' + c);
      return '<button class="tab" type="button" role="tab" data-cat="' + c + '" aria-selected="' + (state.cat === c ? 'true' : 'false') + '">' + esc(label) + '</button>';
    }).join('');
  }

  /* ---------- feed ---------- */
  function normalizePost(p) {
    p = p || {};
    var cc = p.comments;
    var count = (typeof cc === 'number') ? cc : (p.comment_count != null ? Number(p.comment_count) : 0);
    return {
      id: String(p.id || ('p-' + Date.now())),
      cat: CATS.indexOf(p.cat) >= 0 ? p.cat : 'free',
      country: FLAG[p.country] ? p.country : 'other',
      nick: String(p.nick || ''), ts: toMs(p.ts),
      title: String(p.title || ''), body: String(p.body || ''),
      photo: typeof p.photo === 'string' ? p.photo : '',
      likes: Number(p.likes || 0), liked: !!p.liked, commentCount: count
    };
  }
  function commentCountOf(p) {
    var list = state.commentsByPost[p.id];
    if (list && list.length) return list.length;
    return p.commentCount || 0;
  }
  function visiblePosts() {
    var list = state.posts.filter(function (p) { return state.cat === 'all' || p.cat === state.cat; });
    list.sort(function (a, b) { return b.ts - a.ts; });
    return list;
  }
  function cardHtml(p) {
    var liked = !!state.liked[p.id], reported = !!state.reported[p.id];
    return '<article class="card" tabindex="0" data-open="' + esc(p.id) + '" aria-label="' + esc(p.title) + '">'
      + '<div class="card-top">'
        + '<span class="flag flag-' + esc(p.country) + '" aria-hidden="true">' + (FLAG[p.country] || '🌏') + '</span>'
        + '<span class="nick">' + esc(p.nick) + '</span>'
        + '<span class="time">' + esc(timeAgo(p.ts)) + '</span>'
        + '<span class="cat cat-' + esc(p.cat) + '">' + esc((CAT_EMOJI[p.cat] || '') + ' ' + t('cat_' + p.cat)) + '</span>'
      + '</div>'
      + '<h3>' + esc(p.title) + '</h3>'
      + '<p class="body">' + esc(p.body) + '</p>'
      + (p.photo ? '<div class="shot"><img src="' + esc(p.photo) + '" alt="" loading="lazy" decoding="async"></div>' : '')
      + '<div class="acts">'
        + '<button class="act' + (liked ? ' liked' : '') + '" type="button" data-act="like" data-id="' + esc(p.id) + '" aria-pressed="' + (liked ? 'true' : 'false') + '">'
          + '<span class="ic" aria-hidden="true">' + (liked ? '❤️' : '🤍') + '</span><span>' + (p.likes || 0) + '</span><span class="sr-only"> ' + esc(t('like')) + '</span></button>'
        + '<button class="act" type="button" data-act="comment" data-id="' + esc(p.id) + '">'
          + '<span class="ic" aria-hidden="true">💬</span><span>' + commentCountOf(p) + '</span><span class="sr-only"> ' + esc(t('comment')) + '</span></button>'
        + '<button class="act report' + (reported ? ' reported' : '') + '" type="button" data-act="report" data-id="' + esc(p.id) + '">'
          + '<span class="ic" aria-hidden="true">🚩</span><span>' + esc(reported ? t('reported') : t('report')) + '</span></button>'
      + '</div></article>';
  }
  function renderFeed() {
    if (state.loading && !state.posts.length) {
      elFeed.innerHTML = '';
      elFeedMsg.hidden = false; elFeedMsg.textContent = t('loading');
      elDemoNote.hidden = true;
      return;
    }
    var list = visiblePosts();
    var html = list.map(cardHtml).join('');
    if (!list.length) {
      elFeed.innerHTML = '';
      elFeedMsg.hidden = false; elFeedMsg.textContent = t('empty');
    } else {
      elFeedMsg.hidden = true; elFeedMsg.textContent = '';
      elFeed.innerHTML = html + (state.nextBefore && state.cat === 'all'
        ? '<button class="more-btn" type="button" id="moreBtn">' + esc(t('loadMore')) + '</button>' : '');
    }
    elDemoNote.hidden = !state.demo;
  }

  /* ---------- GAS ---------- */
  function gasFetch(url, opts, timeoutMs) {
    opts = opts || {};
    var ctrl = null;
    try { if (typeof AbortController !== 'undefined') { ctrl = new AbortController(); opts.signal = ctrl.signal; } } catch (e0) {}
    var tId = 0;
    if (ctrl) tId = setTimeout(function () { try { ctrl.abort(); } catch (e1) {} }, timeoutMs || REQ_TIMEOUT);
    function done() { if (tId) { clearTimeout(tId); tId = 0; } }
    return fetch(url, opts).then(function (r) {
      return r.text().then(function (txt) { done(); return { status: r.status, text: txt }; }, function (e2) { done(); throw e2; });
    }, function (err) { done(); throw err; });
  }
  function parseJ(out) { try { return JSON.parse(out && out.text) || {}; } catch (e) { return {}; } }
  function postGAS(payload) {
    return gasFetch(GAS_URL, { method: 'POST', body: JSON.stringify(payload), redirect: 'follow', credentials: 'omit', cache: 'no-store' })
      .then(function (out) { return parseJ(out); })
      .catch(function () { return { ok: false, error: 'network' }; });
  }

  function useDemo() {
    var now = Date.now();
    state.demo = true;
    state.loading = false;
    state.nextBefore = null;
    state.posts = DEMO_SEED_POSTS.map(function (s) {
      var liked = !!state.liked[s.id];
      return {
        id: s.id, cat: s.cat, country: s.country, nick: s.nick, title: s.title, body: s.body,
        photo: s.photo || '', ts: now - (s.minAgo || 0) * 60000, likes: (s.likes || 0) + (liked ? 1 : 0), liked: liked,
        commentCount: (s.comments || []).length
      };
    });
    DEMO_SEED_POSTS.forEach(function (s) {
      state.commentsByPost[s.id] = (s.comments || []).map(function (c, i) {
        return { id: s.id + '-c' + (i + 1), nick: c.nick, country: c.country, text: c.text, ts: now - (c.minAgo || 0) * 60000 };
      });
    });
    state.demoLoaded = true;
    renderFeed();
  }

  function loadPosts(before) {
    if (state.loading) return;
    state.loading = true;
    if (!before) renderFeed();
    var url = GAS_URL + '?action=community_list&cat=all&limit=30'
      + (before ? '&before=' + encodeURIComponent(before) : '')
      + '&cid=' + encodeURIComponent(getCid()) + '&_=' + Date.now();
    gasFetch(url, { method: 'GET', redirect: 'follow', credentials: 'omit', cache: 'no-store' }, 15000).then(function (out) {
      var j = parseJ(out);
      state.loading = false;
      if (j && j.ok === true && Array.isArray(j.posts)) {
        state.demo = false;
        var list = j.posts.map(normalizePost);
        state.posts = before ? state.posts.concat(list) : list;
        state.nextBefore = j.next_before || null;
        list.forEach(function (p) {
          if (Array.isArray(p.comment_list)) { state.commentsByPost[p.id] = p.comment_list; state.commentsFetched[p.id] = true; }
        });
        renderFeed();
      } else if (before) {
        state.nextBefore = null; renderFeed();
      } else {
        /* v28 이하: GET community_list 미지원 → {ok:true, status:'ready'} → 미리보기 샘플 */
        useDemo();
      }
    }).catch(function () {
      state.loading = false;
      if (!before) useDemo(); else { state.nextBefore = null; renderFeed(); }
    });
  }

  function fetchComments(id) {
    if (state.commentsFetched[id]) return;
    state.commentsFetched[id] = true;
    var url = GAS_URL + '?action=community_list&id=' + encodeURIComponent(id) + '&cid=' + encodeURIComponent(getCid()) + '&_=' + Date.now();
    gasFetch(url, { method: 'GET', redirect: 'follow', credentials: 'omit', cache: 'no-store' }, 15000).then(function (out) {
      var j = parseJ(out);
      if (j && j.ok === true && j.post) {
        var p = findPost(id);
        if (p) { var np = normalizePost(j.post); p.likes = np.likes; p.liked = np.liked || p.liked; }
        state.commentsByPost[id] = Array.isArray(j.comments) ? j.comments.map(function (c) {
          return { id: String(c.id || ''), nick: String(c.nick || ''), country: c.country || 'other', text: String(c.text || ''), ts: toMs(c.ts) };
        }) : [];
        if (state.detailId === id) renderDetail();
        renderFeed();
      }
    }).catch(function () { state.commentsFetched[id] = false; });
  }

  /* ---------- like ---------- */
  function toggleLike(id) {
    var p = findPost(id); if (!p) return;
    var to = !state.liked[id];
    if (to) state.liked[id] = true; else delete state.liked[id];
    p.liked = to;
    p.likes = Math.max(0, (p.likes || 0) + (to ? 1 : -1));
    saveSet(LS.likes, state.liked);
    renderFeed();
    if (state.detailId) renderDetail();
    if (state.demo) return;
    postGAS({ token: GAS_TOKEN, action: 'community_like', post_id: id, on: to ? 1 : 0, cid: getCid() }).then(function (res) {
      if (res && res.ok === true) {
        if (typeof res.likes === 'number') { p.likes = res.likes; }
        renderFeed(); if (state.detailId) renderDetail();
      } else {
        /* 실패 → 되돌림 */
        if (to) delete state.liked[id]; else state.liked[id] = true;
        p.liked = !to;
        p.likes = Math.max(0, (p.likes || 0) + (to ? -1 : 1));
        saveSet(LS.likes, state.liked);
        renderFeed(); if (state.detailId) renderDetail();
      }
    });
  }

  /* ---------- detail sheet ---------- */
  function openSheet(name) {
    var w = SHEETS[name]; if (!w) return;
    w.hidden = false;
    document.body.classList.add('no-scroll');
    if (name === 'write') startCooldownWatch();
  }
  function closeSheet(name) {
    var w = SHEETS[name]; if (!w) return;
    w.hidden = true;
    if (name === 'detail') state.detailId = null;
    if (name === 'report') state.reportId = null;
    if (name === 'write') { stopCooldownWatch(); state.photoBusy = false; }
    var anyOpen = Object.keys(SHEETS).some(function (k) { return !SHEETS[k].hidden; });
    if (!anyOpen) document.body.classList.remove('no-scroll');
  }
  function openDetail(id, focusComment) {
    var p = findPost(id); if (!p) return;
    state.detailId = id;
    if (!cNick.value) cNick.value = getLS(LS.nick) || '';
    showCErr('');
    renderDetail();
    openSheet('detail');
    if (!state.demo) fetchComments(id);
    if (focusComment) setTimeout(function () { try { cText.focus(); } catch (e) {} }, 240);
  }
  function renderDetail() {
    var p = findPost(state.detailId); if (!p) return;
    var list = (state.commentsByPost[p.id] || []).slice().sort(function (a, b) { return a.ts - b.ts; });
    var liked = !!state.liked[p.id], reported = !!state.reported[p.id];
    var cm = list.map(function (c) {
      return '<div class="cmt">'
        + '<span class="cflag flag-' + esc(c.country) + '" aria-hidden="true">' + (FLAG[c.country] || '🌏') + '</span>'
        + '<div class="cmain"><div class="cmeta"><span class="cnick">' + esc(c.nick) + '</span><span class="ctime">' + esc(timeAgo(c.ts)) + '</span></div>'
        + '<p class="ctext">' + esc(c.text) + '</p></div></div>';
    }).join('');
    detailBody.innerHTML = ''
      + '<div class="d-top">'
        + '<span class="flag flag-' + esc(p.country) + '" aria-hidden="true">' + (FLAG[p.country] || '🌏') + '</span>'
        + '<span class="nick">' + esc(p.nick) + '</span>'
        + '<span class="time">' + esc(timeAgo(p.ts)) + '</span>'
        + '<span class="cat cat-' + esc(p.cat) + '">' + esc((CAT_EMOJI[p.cat] || '') + ' ' + t('cat_' + p.cat)) + '</span>'
      + '</div>'
      + '<h2 class="d-title" id="dTitle">' + esc(p.title) + '</h2>'
      + '<p class="d-body">' + esc(p.body) + '</p>'
      + (p.photo ? '<div class="d-shot"><img src="' + esc(p.photo) + '" alt=""></div>' : '')
      + '<div class="d-acts">'
        + '<button class="act' + (liked ? ' liked' : '') + '" type="button" data-act="like" data-id="' + esc(p.id) + '" aria-pressed="' + (liked ? 'true' : 'false') + '">'
          + '<span class="ic" aria-hidden="true">' + (liked ? '❤️' : '🤍') + '</span><span>' + (p.likes || 0) + '</span><span class="sr-only"> ' + esc(t('like')) + '</span></button>'
        + '<button class="act report' + (reported ? ' reported' : '') + '" type="button" data-act="report" data-id="' + esc(p.id) + '">'
          + '<span class="ic" aria-hidden="true">🚩</span><span>' + esc(reported ? t('reported') : t('report')) + '</span></button>'
      + '</div>'
      + '<h3 class="cmt-h" id="cmtHead">' + esc(tf('commentsN', list.length || p.commentCount || 0)) + '</h3>'
      + (list.length ? '<div class="cmt-list">' + cm + '</div>' : '<p class="cmt-empty">' + esc(t('noComments')) + '</p>');
  }
  function showCErr(msg) {
    if (!msg) { cErr.hidden = true; cErr.textContent = ''; return; }
    cErr.textContent = msg; cErr.hidden = false;
  }
  function addCommentLocal(postId, c) {
    if (!state.commentsByPost[postId]) state.commentsByPost[postId] = [];
    state.commentsByPost[postId].push(c);
    var p = findPost(postId);
    if (p) p.commentCount = state.commentsByPost[postId].length;
    renderDetail();
    renderFeed();
  }
  function submitComment(e) {
    e.preventDefault();
    var id = state.detailId; if (!id) return;
    if (state.commentSending) return;
    var nick = cNick.value.trim(), text = cText.value.trim();
    if (nick.length < 2 || nick.length > 20) { showCErr(t('errCommentNick')); try { cNick.focus(); } catch (e2) {} return; }
    if (text.length < 1 || text.length > 200) { showCErr(t('errComment')); try { cText.focus(); } catch (e3) {} return; }
    if (CONTACT_RE.test(text)) { showCErr(t('errBlocked')); return; }
    if (PROFANE_RE.test(text)) { showCErr(t('errProfane')); return; }
    if (cHoney.value) { cText.value = ''; showCErr(''); return; }     /* 봇 → 조용히 무시 */
    var now = Date.now();
    if (now - state.lastCommentAt < COMMENT_COOLDOWN_MS) return;      /* 연속 탭 방지 */
    setLS(LS.nick, nick);
    showCErr('');
    var co = myCountry();
    if (state.demo) {
      state.lastCommentAt = now;
      addCommentLocal(id, { id: 'local-c-' + now, nick: nick, country: co, text: text, ts: now });
      cText.value = '';
      toast(t('commentPosted'));
      return;
    }
    state.commentSending = true; cSend.disabled = true;
    postGAS({ token: GAS_TOKEN, action: 'community_comment', post_id: id, nick: nick, country: co, text: text, lang: state.lang, cid: getCid(), _honey: '' })
      .then(function (res) {
        state.commentSending = false; cSend.disabled = false;
        if (res && res.ok === true) {
          state.lastCommentAt = Date.now();
          var c = res.comment || {};
          addCommentLocal(id, {
            id: String(c.id || ('c-' + Date.now())), nick: String(c.nick || nick),
            country: c.country || co, text: String(c.text || text), ts: toMs(c.ts || Date.now())
          });
          cText.value = '';
          toast(t('commentPosted'));
        } else {
          var er = res && res.error;
          showCErr(er === 'rate_limited' ? t('errRate') : er === 'contact_blocked' ? t('errBlocked')
            : er === 'profanity_blocked' ? t('errProfane') : er === 'not_found' ? t('loadFail')
            : er === 'text_invalid' ? t('errComment') : er === 'nickname_invalid' ? t('errCommentNick') : t('errNet'));
        }
      }, function () { state.commentSending = false; cSend.disabled = false; showCErr(t('errNet')); });
  }

  /* ---------- report ---------- */
  function openReport(id) {
    state.reportId = id;
    rErr.hidden = true; rErr.textContent = '';
    rDetail.value = '';
    $all('input[name="rReason"]', reportForm).forEach(function (r) { r.checked = false; });
    openSheet('report');
  }
  function markReported(id) {
    state.reported[id] = true;
    saveSet(LS.reported, state.reported);
    renderFeed();
    if (state.detailId) renderDetail();
  }
  function submitReport(e) {
    e.preventDefault();
    var id = state.reportId; if (!id) return;
    var picked = $('input[name="rReason"]:checked', reportForm);
    if (!picked) { rErr.textContent = t('errReportReason'); rErr.hidden = false; return; }
    rErr.hidden = true;
    var payload = {
      token: GAS_TOKEN, action: 'community_report', post_id: id, reason: picked.value,
      detail: rDetail.value.trim().slice(0, 200), lang: state.lang, cid: getCid(), _honey: ''
    };
    markReported(id);
    closeSheet('report');
    toast(t('reportedMsg'));
    if (state.demo) return;
    postGAS(payload).then(function (res) {
      if (!res || res.ok !== true) { /* 이미 접수됐거나 실패해도 UI 는 신고됨 유지(중복 신고 방지) */ }
    });
  }

  /* ---------- write sheet ---------- */
  function showWErr(msg) {
    if (!msg) { wErr.hidden = true; wErr.textContent = ''; return; }
    wErr.textContent = msg; wErr.hidden = false;
  }
  function updateCount() {
    if (wCount && wBody) wCount.textContent = wBody.value.length + ' / 1000';
  }
  function syncCatPick() {
    $all('button[data-cat]', wCatPick).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cat') === state.wCat ? 'true' : 'false'); });
  }
  function syncFlagPick() {
    $all('button[data-country]', wFlagPick).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-country') === state.wCountry ? 'true' : 'false'); });
  }
  var coolTimer = null;
  function tickCooldown() {
    var last = Number(getLS(LS.last) || 0);
    var left = COOLDOWN_MS - (Date.now() - last);
    if (left > 0) {
      wCool.hidden = false; wCool.textContent = tf('errTooFast', Math.ceil(left / 1000));
      if (!state.submitting) wSubmit.disabled = true;
    } else {
      wCool.hidden = true; wCool.textContent = '';
      if (!state.submitting) wSubmit.disabled = false;
    }
  }
  function startCooldownWatch() { stopCooldownWatch(); tickCooldown(); coolTimer = setInterval(tickCooldown, 500); }
  function stopCooldownWatch() { if (coolTimer) { clearInterval(coolTimer); coolTimer = null; } }

  function openWrite() {
    showWErr('');
    if (!wNick.value) wNick.value = getLS(LS.nick) || '';
    state.wCountry = state.wCountry || getLS(LS.country) || defaultCountry();
    state.wCat = (state.cat !== 'all') ? state.cat : '';
    syncCatPick(); syncFlagPick(); updateCount();
    openSheet('write');
  }
  function setSubmitBusy(b) {
    wSubmit.disabled = b;
    wSubmitTxt.textContent = b ? t('btnSubmitting') : t('btnSubmit');
  }
  function resetWrite() {
    state.wCat = '';
    state.wPhoto = '';
    wTitle.value = ''; wBody.value = ''; wPhoto.value = ''; wPhotoCam.value = '';
    if (wPhone) wPhone.value = '';
    wPhotoPrev.hidden = true; wPhotoImg.removeAttribute('src');
    wHoney.value = '';
    showWErr(''); updateCount(); syncCatPick();
  }
  function showPhotoPreview() {
    if (state.wPhoto) { wPhotoImg.src = state.wPhoto; wPhotoPrev.hidden = false; }
    else { wPhotoPrev.hidden = true; wPhotoImg.removeAttribute('src'); }
  }

  /* 사진 1장 → canvas 로 1280px·JPEG 0.8 1차 압축.
     Google Sheets 셀 한도(50,000자)를 넘으면(45,000자 초과) 그때만 해상도·품질을 단계적으로 낮춰 재압축한다. */
  function loadImg(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { try { URL.revokeObjectURL(url); } catch (e) {} resolve(img); };
      img.onerror = function () { try { URL.revokeObjectURL(url); } catch (e) {} reject(new Error('decode')); };
      img.src = url;
    });
  }
  function encodeJpeg(img, maxSide, q) {
    var w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    var scale = Math.min(1, maxSide / Math.max(w0, h0));
    var cw = Math.max(1, Math.round(w0 * scale)), ch = Math.max(1, Math.round(h0 * scale));
    var c = document.createElement('canvas'); c.width = cw; c.height = ch;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch);   /* 투명 PNG → 흰 배경 */
    ctx.drawImage(img, 0, 0, cw, ch);
    return { dataUrl: c.toDataURL('image/jpeg', q), w: cw, h: ch };
  }
  function compressPhoto(file) {
    return loadImg(file).then(function (img) {
      var last = null;
      for (var i = 0; i < PHOTO_STEPS.length; i++) {
        last = encodeJpeg(img, PHOTO_STEPS[i][0], PHOTO_STEPS[i][1]);
        if (last.dataUrl.length <= MAX_PHOTO_CHARS) return last;
      }
      if (last && last.dataUrl.length <= MAX_PHOTO_CHARS) return last;
      throw new Error('too_large');
    });
  }

  function submitPost(e) {
    e.preventDefault();
    if (state.submitting) return;
    if (state.photoBusy) { showWErr(t('errPhoto')); return; }
    var cat = state.wCat || '';
    var nick = wNick.value.trim(), title = wTitle.value.trim(), body = wBody.value.trim();
    function fail(focusEl, key) { showWErr(t(key)); try { focusEl.focus(); } catch (e2) {} }
    if (CATS.indexOf(cat) < 0) return fail($('button[data-cat]', wCatPick), 'errCat');
    if (nick.length < 2 || nick.length > 20) return fail(wNick, 'errNick');
    if (title.length < 2 || title.length > 60) return fail(wTitle, 'errTitle');
    if (body.length < 5 || body.length > 1000) return fail(wBody, 'errBody');
    if (CONTACT_RE.test(title + '\n' + body)) { showWErr(t('errBlocked')); try { wBody.focus(); } catch (e3) {} return; }
    if (PROFANE_RE.test(title + '\n' + body)) { showWErr(t('errProfane')); try { wBody.focus(); } catch (e3) {} return; }
    if (wHoney.value) { closeSheet('write'); resetWrite(); return; }   /* 허니팟에 채워진 봇 → 조용히 성공 처리 */
    showWErr('');
    setLS(LS.nick, nick); setLS(LS.country, state.wCountry);

    var pointPhone = wPhone ? wPhone.value.trim() : '';
    var payload = {
      token: GAS_TOKEN, action: 'community_post', cat: cat, nick: nick, country: state.wCountry,
      title: title, body: body, photo: state.wPhoto || '', lang: state.lang, cid: getCid(), _honey: ''
    };
    if (pointPhone) payload.wallet_point_phone = pointPhone;   /* 🎁 회원 전화번호(선택) — 서버가 「회원」 시트와 대조해 +50P */
    var photo = state.wPhoto || '';

    function finish(post, reward) {
      state.submitting = false; setSubmitBusy(false);
      state.posts.unshift(post);
      if (!state.commentsByPost[post.id]) state.commentsByPost[post.id] = [];
      state.cat = 'all';                       /* 새 글은 전체 탭 맨 위에 보이게 */
      setLS(LS.last, String(Date.now()));
      renderTabs(); renderFeed();
      closeSheet('write');
      resetWrite();
      var msg = state.demo ? t('postedLocal') : t('posted');
      if (reward && reward.credited) msg = t('postedReward');
      else if (reward && reward.reason === 'daily_cap') msg = t('postedDailyCap');
      toast(msg);
    }

    if (state.demo) {
      finish({
        id: 'local-' + Date.now(), cat: cat, country: state.wCountry, nick: nick, title: title, body: body,
        photo: photo, ts: Date.now(), likes: 0, liked: false, commentCount: 0
      });
      return;
    }

    state.submitting = true; setSubmitBusy(true);
    postGAS(payload).then(function (res) {
      if (res && res.ok === true) {
        var p = normalizePost(res.post || {});
        if (!res.post) {
          p = { id: 'p-' + Date.now(), cat: cat, country: state.wCountry, nick: nick, title: title, body: body, photo: photo, ts: Date.now(), likes: 0, liked: false, commentCount: 0 };
        }
        finish(p, res.reward || null);
      } else {
        state.submitting = false; setSubmitBusy(false);
        var er = res && res.error;
        if (er === 'rate_limited') showWErr(res.retry_after ? tf('errTooFast', res.retry_after) : t('errRate'));
        else if (er === 'contact_blocked') showWErr(t('errBlocked'));
        else if (er === 'profanity_blocked') showWErr(t('errProfane'));
        else if (er === 'bad_category') showWErr(t('errCat'));
        else if (er === 'photo_too_large' || er === 'invalid_photo') showWErr(t('errPhoto'));
        else if (er === 'nickname_invalid') showWErr(t('errNick'));
        else if (er === 'title_invalid') showWErr(t('errTitle'));
        else if (er === 'body_invalid') showWErr(t('errBody'));
        else showWErr(t('errNet'));
      }
    }, function () {
      state.submitting = false; setSubmitBusy(false); showWErr(t('errNet'));
    });
  }

  /* ---------- events ---------- */
  elTabs.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-cat]'); if (!b) return;
    state.cat = b.getAttribute('data-cat');
    renderTabs();
    renderFeed();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e2) {}
  });

  elFeed.addEventListener('click', function (e) {
    var more = e.target.closest('#moreBtn');
    if (more) { loadPosts(state.nextBefore); return; }
    var act = e.target.closest('[data-act]');
    if (act) {
      e.stopPropagation();
      var id = act.getAttribute('data-id'), a = act.getAttribute('data-act');
      if (a === 'like') toggleLike(id);
      else if (a === 'comment') openDetail(id, true);
      else if (a === 'report') openReport(id);
      return;
    }
    var card = e.target.closest('[data-open]');
    if (card) openDetail(card.getAttribute('data-open'));
  });
  elFeed.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var card = e.target.closest('[data-open]');
    if (card && e.target === card) { e.preventDefault(); openDetail(card.getAttribute('data-open')); }
  });

  detailBody.addEventListener('click', function (e) {
    var act = e.target.closest('[data-act]'); if (!act) return;
    var id = act.getAttribute('data-id'), a = act.getAttribute('data-act');
    if (a === 'like') toggleLike(id);
    else if (a === 'report') openReport(id);
  });
  commentForm.addEventListener('submit', submitComment);

  elWriteFab.addEventListener('click', openWrite);

  wCatPick.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-cat]'); if (!b) return;
    state.wCat = b.getAttribute('data-cat'); syncCatPick();
  });
  wFlagPick.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-country]'); if (!b) return;
    state.wCountry = b.getAttribute('data-country'); syncFlagPick();
  });
  wBody.addEventListener('input', updateCount);

  function onWPhotoChange() {
    var inp = this;
    var f = inp.files && inp.files[0];
    if (!f) return;
    if (!/^image\//.test(f.type || '')) { showWErr(t('errPhoto')); inp.value = ''; return; }
    state.photoBusy = true;
    showWErr('');
    compressPhoto(f).then(function (out) {
      state.photoBusy = false;
      state.wPhoto = out.dataUrl;
      showPhotoPreview();
      inp.setAttribute('data-w', out.w); inp.setAttribute('data-h', out.h);
    }, function () {
      state.photoBusy = false; state.wPhoto = ''; showPhotoPreview(); inp.value = '';
      showWErr(t('errPhoto'));
    });
  }
  wPhoto.addEventListener('change', onWPhotoChange);
  wPhotoCam.addEventListener('change', onWPhotoChange);
  wPhotoDel.addEventListener('click', function () {
    state.wPhoto = ''; wPhoto.value = ''; wPhotoCam.value = ''; showPhotoPreview(); showWErr('');
  });
  writeForm.addEventListener('submit', submitPost);

  reportForm.addEventListener('submit', submitReport);

  elLangBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = elLangMenu.hidden;
    elLangMenu.hidden = !open;
    elLangBtn.setAttribute('aria-expanded', String(open));
  });
  elLangMenu.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-lang]'); if (!b) return;
    applyLang(b.getAttribute('data-lang'), true);
    elLangMenu.hidden = true; elLangBtn.setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('click', function (e) {
    if (!elLangMenu.hidden && !elLangMenu.contains(e.target) && e.target !== elLangBtn && !elLangBtn.contains(e.target)) {
      elLangMenu.hidden = true; elLangBtn.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!elLangMenu.hidden) { elLangMenu.hidden = true; elLangBtn.setAttribute('aria-expanded', 'false'); return; }
    ['report', 'write', 'detail'].some(function (k) { if (!SHEETS[k].hidden) { closeSheet(k); return true; } return false; });
  });
  $all('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () { closeSheet(b.getAttribute('data-close')); });
  });

  /* ---------- boot ---------- */
  window.WPCommunity = { state: state, openDetail: openDetail, openWrite: openWrite, reload: function () { state.demoLoaded = false; loadPosts(); } };
  initLang();
  loadPosts();
})();
