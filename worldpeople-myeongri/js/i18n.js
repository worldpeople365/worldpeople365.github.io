/* ============================================================================
 * 월드피플 명리원 — 다국어 문안 (한국어 · English · ไทย · Tiếng Việt)
 * 모든 화면 문구는 여기서 관리합니다. 결과 문장은 계산 결과(일간·오행·세운)에
 * 따라 골라 쓰이므로, 문구만 바꾸면 사이트 전체 언어가 바뀝니다.
 * ==========================================================================*/
(function (global) {
  'use strict';

  var ELEM_KEYS = ['wood', 'fire', 'earth', 'metal', 'water'];

  var I18N = {
    /* ------------------------------- 한국어 ------------------------------- */
    ko: {
      code: 'ko',
      name: '한국어',
      htmlLang: 'ko',
      brand: { ko: '월드피플 명리원', en: 'WORLD PEOPLE · MYEONGRI', seal: '命理' },
      nav: { free: '무료 사주', report: '정밀 리포트', sub: '기도문 구독', dream: '꿈 해몽', guides: '사주 가이드' },
      hero: {
        eyebrow: '2027 정미년(丁未年) · K-사주',
        title: '운세를 보면, 나의 1년이 보인다',
        lead: '생년월일과 태어난 시간으로 사주 원국을 세우고, 2027년의 흐름을 짚어 드립니다.',
        sub: '한국 사람들이 신년마다 가장 먼저 찾는 그 운세 — 이제 네 개의 언어로.',
        badge1: '만세력 실제 계산',
        badge2: '5분이면 충분합니다',
        badge3: '무료로 먼저 확인'
      },
      form: {
        legend: '사주를 세울 생년월일시',
        date: '생년월일',
        time: '태어난 시간',
        noTime: '시간을 모릅니다',
        gender: '성별',
        male: '남성', female: '여성', none: '선택 안 함',
        submit: '무료로 사주 보기',
        hint: '양력 · 한국 표준시(KST) 기준으로 계산합니다',
        needDate: '생년월일을 입력해 주세요.',
        badDate: '날짜를 다시 확인해 주세요. (1900년 이후 출생 기준)',
        privacy: '입력한 정보는 서버로 전송되지 않고, 이 브라우저 안에서만 계산됩니다.'
      },
      result: {
        kicker: '사주 원국(四柱原局)',
        pillars: { year: '년주', month: '월주', day: '일주', hour: '시주' },
        noTime: '시간 미상',
        dmLabel: '일간 · 나의 중심',
        keywordLabel: '핵심 키워드',
        elementTitle: '오행 균형',
        elementSub: '타고난 다섯 기운의 분포',
        strongest: '가장 강한 기운',
        weakest: '보완이 필요한 기운',
        balanced: '다섯 기운이 고르게 자리한 드문 구조입니다. 어느 하나에 치우치지 않아 판단이 안정적입니다.',
        missing: '{el} 기운이 원국에 아예 없습니다. 의식적으로 채워 주면 흐름이 부드러워집니다.',
        y2027: '2027년 한 줄',
        y2027sub: '정미년(丁未) 세운과 나의 관계',
        lockedTitle: '여기서부터는 정밀 리포트에서',
        locked: [
          '2027년 12개월 월별 재물·직장·관계 흐름',
          '평생 대운(大運) 흐름과 전환점',
          '재물 그릇과 궁합 심층 분석',
          '나의 오행에 맞춘 개운(開運) 처방'
        ],
        lockedCta: '2027 전체 흐름 보기',
        again: '다른 생년월일로 보기',
        calcNote: '만세력·절기(節氣) 계산 기준'
      },
      pricing: {
        kicker: '정밀 리포트',
        title: '무료로 본 흐름을, 한 해 전체로',
        lead: '무료 결과는 맛보기입니다. 정밀 리포트에는 2027년 열두 달의 흐름과 개운 처방이 담깁니다.',
        popular: '가장 많이 선택',
        from: '부터',
        std: {
          name: '스탠다드',
          price: '19,000원', priceUsd: '$14.99',
          desc: '2027 신년운세 · 월별 흐름 전체',
          features: [
            '사주 원국 · 오행 정밀 분석 (10쪽 내외)',
            '2027년 총운 + 12개월 월별 흐름',
            '재물 · 직장 · 관계 · 건강 항목별 조언',
            '개운 팁(색·방위·숫자·행동)',
            'PDF 파일, 48시간 내 이메일 발송'
          ],
          cta: '스탠다드 신청'
        },
        pro: {
          name: '프리미엄',
          price: '39,000원', priceUsd: '$29.99',
          desc: '신년운세 + 평생 대운 · 재물 · 궁합 심층',
          features: [
            '스탠다드 전체 포함 (20쪽 내외)',
            '평생 대운 흐름과 인생 전환점',
            '재물 그릇 · 적성 · 직업 심층 분석',
            '궁합(배우자·가족) 심층 해설',
            '행운 배경화면 6종 (폰 · PC)',
            '2027 맞춤 기도문 카드 PDF',
            'PDF 파일, 72시간 내 이메일 발송'
          ],
          cta: '프리미엄 신청'
        },
        subTitle: '매일 한 편, 가족과 재물을 위한 기도문',
        subDesc: '매일 아침 한 통의 편지. 그날의 기도문과 1분 음성, 그리고 매달 새로 오는 행운 배경화면.',
        subPrice: '월 $4.99',
        subFeatures: [
          '매일 아침 테마별 기도문 (가족·재물·건강·자녀)',
          '1분 분량의 낭독 음성',
          '매달 새 행운 폰 배경화면 증정',
          '인쇄용 미니 기도 카드 (지갑·책상용)',
          '한 달 30일 · 자동 결제 없음'
        ],
        subCta: '구독 시작',
        note: '크몽에서는 「2027 신년운세·사주 PDF 리포트」만 판매합니다. 배경화면·기도문 구독은 이 사이트와 Payhip에서 제공됩니다.',
        pending: '결제 링크를 준비하고 있습니다. 등록이 끝나면 이 자리에서 바로 신청할 수 있습니다.',
        pendingDetail: '지금은 상담·예약만 받고 있습니다. 아래 문의 채널로 연락 주시면 순서대로 안내드립니다.',
        payLabel: '결제',
        kmong: '크몽에서 신청', payhip: 'Payhip에서 구매'
      },
      ads: { label: '광고' },
      footer: {
        disclaimer: '본 서비스는 전통 명리학(命理學)을 바탕으로 한 참고 자료이며, 미래를 단정하거나 의료·투자·법률 판단을 대신하지 않습니다. 모든 선택과 결정은 이용자 본인의 몫입니다.',
        minor: '만 19세 미만은 보호자의 동의 후 이용해 주세요.',
        privacy: '입력한 생년월일시는 서버에 저장되지 않습니다.',
        rights: '© 2026 World People Myeongri. All rights reserved.',
        contact: '문의',
        privacyLink: '개인정보처리방침',
        guidesLink: '사주·명리 가이드',
        dreamLink: '꿈 해몽',
        homeLink: 'WorldPeople 홈'
      },
      dreampromo: {
        kicker: '꿈 해몽 · 꿈풀이',
        title: '어젯밤 꿈, 무슨 뜻일까요?',
        text: '흰 고양이 꿈, 뱀 꿈, 이빨 빠지는 꿈, 태몽까지 — 전통 꿈 해몽과 현대 심리학으로 꿈 상징을 풀어 보았습니다. 같은 꿈도 사주의 일간과 오행에 따라 다르게 읽히기도 합니다.',
        cta: '꿈 해몽도 보기'
      },
      elements: { wood: '목(木)', fire: '화(火)', earth: '토(土)', metal: '금(金)', water: '수(水)' },
      elementPlain: { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' },
      animals: ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'],
      zodiacLabel: '띠',
      dm: [
        { name: '큰 나무', kw: ['곧은 의지', '성장', '개척'], line: '한번 세운 뜻을 굽히지 않고 위로 자라는 사람. 넓은 그늘을 내어 주지만, 휘어야 할 때를 아는 순간 더 멀리 갑니다.' },
        { name: '풀과 덩굴', kw: ['유연함', '생명력', '친화'], line: '부드러워 보이지만 어떤 자리에서도 살아남는 사람. 사람들 사이를 잇는 힘이 당신의 가장 큰 무기입니다.' },
        { name: '태양', kw: ['열정', '드러남', '환함'], line: '가만히 있어도 존재가 드러나는 사람. 그 빛이 누군가에게는 방향이 되고, 스스로에게는 책임이 됩니다.' },
        { name: '촛불과 별', kw: ['집중', '섬세', '온기'], line: '작은 불꽃 하나로 방 안의 공기를 바꾸는 사람. 넓게 비추기보다 깊이 밝히는 자리에서 빛납니다.' },
        { name: '큰 산', kw: ['신뢰', '무게', '포용'], line: '쉽게 흔들리지 않아 사람들이 기대는 사람. 다만 산은 움직이지 않으므로, 새 길은 스스로 열어야 합니다.' },
        { name: '기름진 밭', kw: ['실속', '준비', '포근함'], line: '보이지 않는 곳에서 다음 계절을 준비하는 사람. 당신이 돌본 것들이 때가 되면 반드시 열매로 돌아옵니다.' },
        { name: '원석과 칼', kw: ['결단', '의리', '강직'], line: '옳고 그름이 분명해 미움을 받아도 할 말을 하는 사람. 그 곧음이 오래 쌓이면 신뢰라는 이름이 됩니다.' },
        { name: '보석', kw: ['정교함', '품위', '완성도'], line: '디테일을 놓치지 않는 사람. 세공이 정교할수록 빛이 오래가듯, 당신의 결실은 서두르지 않을 때 완성됩니다.' },
        { name: '바다', kw: ['포용', '지혜', '흐름'], line: '큰물이 낮은 곳으로 흐르듯 사람을 품는 사람. 방향을 정하는 순간 그 넓이는 곧 추진력이 됩니다.' },
        { name: '이슬과 비', kw: ['감수성', '직관', '스며듦'], line: '소리를 내지 않고 스며들어 모든 것을 적시는 사람. 섬세한 감각이 곧 당신의 판단력입니다.' }
      ],
      relation: {
        bi: { title: '동료와 자립의 해', line: '나와 같은 기운이 들어오는 해입니다. 함께하는 사람이 늘고, 동시에 스스로 서야 할 자리가 생깁니다.' },
        sik: { title: '표현과 결실의 해', line: '안에 있던 것이 밖으로 나오는 해입니다. 말과 결과물로 자리를 넓히면 성과가 따라옵니다.' },
        jae: { title: '재물과 성취의 해', line: '내가 손에 쥐는 해입니다. 벌이는 일마다 성과로 이어지지만, 욕심이 앞서면 지키는 힘이 약해집니다.' },
        gwan: { title: '책임과 자리의 해', line: '나를 다스리는 기운이 들어오는 해입니다. 맡은 자리가 커지는 만큼 몸과 마음의 여유를 함께 챙겨야 합니다.' },
        in: { title: '귀인과 배움의 해', line: '나를 도와주는 기운이 들어오는 해입니다. 도움을 청하는 사람에게 문이 열리고, 배움이 곧 재산이 됩니다.' }
      },
      elemStrong: {
        wood: '추진력이 강해 시작이 빠릅니다. 다만 가지를 치듯 일을 줄이는 연습이 필요합니다.',
        fire: '열정과 표현이 앞섭니다. 속도를 조금 늦추면 그 열기가 오래갑니다.',
        earth: '중심이 단단해 쉽게 흔들리지 않습니다. 다만 변화를 미루지 마세요.',
        metal: '기준이 분명해 일이 깔끔합니다. 다만 사람에게까지 칼날을 세우지 않도록 하세요.',
        water: '지혜와 유연함이 넘칩니다. 생각이 많아질 때는 한 가지만 골라 움직이세요.'
      },
      elemWeak: {
        wood: '시작하는 힘이 약해질 수 있습니다. 새 일은 봄에, 아침에 여는 것이 좋습니다.',
        fire: '표현과 열정을 의식적으로 꺼내야 합니다. 사람을 만나고 말하는 자리를 늘려 보세요.',
        earth: '중심과 지속력이 흔들릴 수 있습니다. 생활의 리듬을 먼저 정돈하세요.',
        metal: '마무리와 결단이 늦어질 수 있습니다. 끝낼 일을 정해 두고 순서대로 닫으세요.',
        water: '쉬어 가는 힘이 부족합니다. 물과 가까운 곳에서 시간을 보내고 잠을 아끼지 마세요.'
      },
      stageLabel: '십이운성',
      tenGods: {
        bigyeon: '비견', geobje: '겁재', sipsin: '식신', sanggwan: '상관',
        pyeonjae: '편재', jeongjae: '정재', pyeongwan: '편관', jeonggwan: '정관',
        pyeonin: '편인', jeongin: '정인'
      },
      sinsal: { cheoneul: '천을귀인', dohwa: '도화', yeokma: '역마' }
    },

    /* -------------------------------- English ------------------------------ */
    en: {
      code: 'en',
      name: 'English',
      htmlLang: 'en',
      brand: { ko: 'World People Myeongri', en: 'K-SAJO · KOREAN FOUR PILLARS', seal: '命理' },
      nav: { free: 'Free reading', report: 'Full report', sub: 'Daily prayer', dream: 'Dreams', guides: 'Saju guides' },
      hero: {
        eyebrow: '2027 Jeongmi (丁未) · K-Saju',
        title: 'Read your chart. See your year.',
        lead: 'Your four pillars are cast from your birth date and hour. From there, we read the shape of 2027.',
        sub: 'The reading Koreans open first every New Year — now in four languages.',
        badge1: 'Real manseoryeok calculation',
        badge2: 'Takes about a minute',
        badge3: 'Free to start'
      },
      form: {
        legend: 'Your birth date and hour',
        date: 'Date of birth',
        time: 'Hour of birth',
        noTime: 'I do not know my hour',
        gender: 'Gender',
        male: 'Male', female: 'Female', none: 'Prefer not to say',
        submit: 'Read my chart — free',
        hint: 'Solar calendar, Korea Standard Time (KST)',
        needDate: 'Please enter your date of birth.',
        badDate: 'Please check the date (birth years from 1900).',
        privacy: 'Nothing you type leaves this browser. The reading is calculated on your device.'
      },
      result: {
        kicker: 'The four pillars (四柱原局)',
        pillars: { year: 'Year', month: 'Month', day: 'Day', hour: 'Hour' },
        noTime: 'hour unknown',
        dmLabel: 'Day master · your center',
        keywordLabel: 'Key words',
        elementTitle: 'Balance of the five elements',
        elementSub: 'The distribution you were born with',
        strongest: 'Strongest element',
        weakest: 'Element to restore',
        balanced: 'A rare chart: all five elements sit evenly, which makes your judgment steady.',
        missing: 'There is no {el} in your chart at all. Restoring it consciously smooths your path.',
        y2027: '2027 in one line',
        y2027sub: 'Jeongmi year against your day master',
        lockedTitle: 'The rest lives in the full report',
        locked: [
          'Month-by-month flow of 2027: money, work, relationships',
          'Your lifetime luck cycles and turning points',
          'Depth on wealth, aptitude and compatibility',
          'Remedies matched to your own elements'
        ],
        lockedCta: 'See the whole of 2027',
        again: 'Try another birth date',
        calcNote: 'Calculated from the manseoryeok and the 24 solar terms'
      },
      pricing: {
        kicker: 'Full report',
        title: 'Take the free glimpse and make it a whole year',
        lead: 'The free reading is only a taste. The full report carries all twelve months of 2027 and the remedies that follow.',
        popular: 'Most chosen',
        from: 'from',
        std: {
          name: 'Standard',
          price: '$14.99', priceUsd: '19,000 KRW',
          desc: '2027 New Year reading · all twelve months',
          features: [
            'Your four pillars and a close reading of the elements (about 10 pages)',
            '2027 overall flow plus twelve monthly sections',
            'Guidance on money, work, relationships and health',
            'Remedies: colour, direction, number, action',
            'PDF delivered by email within 48 hours'
          ],
          cta: 'Order Standard'
        },
        pro: {
          name: 'Premium',
          price: '$29.99', priceUsd: '39,000 KRW',
          desc: 'New Year reading + lifetime cycles, wealth, compatibility',
          features: [
            'Everything in Standard (about 20 pages)',
            'Lifetime luck cycles and turning points',
            'Depth on wealth, aptitude and career',
            'Compatibility reading for partner and family',
            'Six lucky wallpapers (phone and desktop)',
            '2027 prayer cards as a printable PDF',
            'PDF delivered by email within 72 hours'
          ],
          cta: 'Order Premium'
        },
        subTitle: 'One prayer a day, for family and means',
        subDesc: 'A letter each morning: that day\u2019s prayer, a one-minute voice, and a new lucky wallpaper every month.',
        subPrice: '$4.99 / month',
        subFeatures: [
          'A daily prayer by theme (family, wealth, health, children)',
          'One-minute spoken blessing',
          'A new lucky phone wallpaper every month',
          'Printable mini prayer cards for wallet or desk',
          '30 days · nothing auto-renews'
        ],
        subCta: 'Subscribe',
        note: 'On Kmong we sell only the 2027 New Year PDF report. Wallpapers and the prayer subscription are offered here and on Payhip.',
        pending: 'The payment link is being prepared. Once it is live you can order right here.',
        pendingDetail: 'For now we take enquiries only. Write to us below and we will guide you in order.',
        payLabel: 'Payment',
        kmong: 'Order on Kmong', payhip: 'Buy on Payhip'
      },
      ads: { label: 'Advertisement' },
      footer: {
        disclaimer: 'This service is a reference work grounded in traditional East Asian astrology (myeongrihak). It does not settle the future and does not replace medical, financial or legal advice. Every choice remains yours.',
        minor: 'Under 19s should use this with a guardian\u2019s consent.',
        privacy: 'Your birth data is never stored on a server.',
        rights: '© 2026 World People Myeongri. All rights reserved.',
        contact: 'Contact',
        privacyLink: 'Privacy Policy',
        guidesLink: 'Saju & myeongri guides',
        dreamLink: 'Dream interpretation',
        homeLink: 'WorldPeople Home'
      },
      dreampromo: {
        kicker: 'DREAM INTERPRETATION',
        title: 'What did last night\u2019s dream mean?',
        text: 'From a white cat and a snake to losing teeth and baby dreams — 36 dream symbols read through Korean folk dream-lore and modern psychology. The same dream can read differently against your saju elements.',
        cta: 'See dream readings'
      },
      elements: { wood: 'Wood 木', fire: 'Fire 火', earth: 'Earth 土', metal: 'Metal 金', water: 'Water 水' },
      elementPlain: { wood: 'Wood', fire: 'Fire', earth: 'Earth', metal: 'Metal', water: 'Water' },
      animals: ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'],
      zodiacLabel: 'Zodiac',
      dm: [
        { name: 'The tall tree', kw: ['resolve', 'growth', 'pioneering'], line: 'You grow upward and will not bend a decision once it is made. You cast shade for others; you travel further when you learn when to yield.' },
        { name: 'Grass and vine', kw: ['flexibility', 'vitality', 'warmth'], line: 'Soft to look at, impossible to uproot. Your gift is connecting people, and it is the strongest thing you own.' },
        { name: 'The sun', kw: ['passion', 'visibility', 'clarity'], line: 'Your presence shows without effort. That light becomes direction for others, and responsibility for you.' },
        { name: 'Candle and star', kw: ['focus', 'finesse', 'warmth'], line: 'One small flame changes the air of a room. You shine where you light deeply rather than widely.' },
        { name: 'The great mountain', kw: ['trust', 'weight', 'shelter'], line: 'People lean on you because you do not shake. But a mountain does not move, so you must open the new road yourself.' },
        { name: 'The rich field', kw: ['substance', 'preparation', 'comfort'], line: 'You prepare the next season where no one is watching. What you tend returns as harvest in its own time.' },
        { name: 'Ore and blade', kw: ['decisiveness', 'loyalty', 'integrity'], line: 'Right and wrong are plain to you, and you speak even when it costs you. That straightness becomes trust over time.' },
        { name: 'The jewel', kw: ['precision', 'dignity', 'finish'], line: 'You do not miss detail. The finer the setting, the longer the shine — your work completes when you refuse to hurry.' },
        { name: 'The sea', kw: ['inclusion', 'wisdom', 'flow'], line: 'Like great water you move to the low places and hold people. Once you choose a direction, your breadth turns into force.' },
        { name: 'Dew and rain', kw: ['sensitivity', 'intuition', 'permeation'], line: 'You soak everything without making a sound. That fine sense is, in fact, your judgment.' }
      ],
      relation: {
        bi: { title: 'A year of peers and standing alone', line: 'An element like your own arrives this year. More people gather around you, and at the same time you are asked to stand on your own.' },
        sik: { title: 'A year of expression and results', line: 'What was inside comes out. Widen your place with words and finished work, and results follow.' },
        jae: { title: 'A year of means and achievement', line: 'You take hold of what is yours. What you start turns into outcome — though greed weakens your grip on it.' },
        gwan: { title: 'A year of duty and position', line: 'An element that governs you arrives. Your seat grows larger, so keep room in body and mind as well.' },
        in: { title: 'A year of benefactors and learning', line: 'Support arrives. Doors open to those who ask for help, and what you learn becomes capital.' }
      },
      elemStrong: {
        wood: 'Strong drive: you start fast. Practise pruning the branches as well as growing them.',
        fire: 'Passion and expression lead. Slow the pace a little and the heat lasts longer.',
        earth: 'Your centre is firm and hard to shake. Do not postpone the change you already see.',
        metal: 'Clear standards make clean work. Keep the blade off the people around you.',
        water: 'Wisdom and flexibility overflow. When thought multiplies, choose one thing and move.'
      },
      elemWeak: {
        wood: 'The power to begin can weaken. Open new things in spring, in the morning.',
        fire: 'Bring expression and heat out on purpose. Make more room to meet people and speak.',
        earth: 'Centre and endurance may waver. Settle your daily rhythm first.',
        metal: 'Closures and decisions may slip. Name what must end and close it in order.',
        water: 'Rest is in short supply. Spend time near water and do not borrow from sleep.'
      },
      stageLabel: 'Stage',
      tenGods: {
        bigyeon: 'Peer', geobje: 'Rival', sipsin: 'Output', sanggwan: 'Expression',
        pyeonjae: 'Indirect wealth', jeongjae: 'Direct wealth', pyeongwan: 'Pressure', jeonggwan: 'Authority',
        pyeonin: 'Indirect resource', jeongin: 'Resource'
      },
      sinsal: { cheoneul: 'Heavenly noble', dohwa: 'Charm star', yeokma: 'Travel star' }
    },

    /* --------------------------------- ไทย -------------------------------- */
    th: {
      code: 'th',
      name: 'ไทย',
      htmlLang: 'th',
      brand: { ko: 'เวิลด์พีเพิล มยองรี', en: 'K-SAJO · ดวงจีนเกาหลี', seal: '命理' },
      nav: { free: 'ดูดวงฟรี', report: 'รายงานฉบับเต็ม', sub: 'คำอธิษฐานรายวัน', dream: 'ทำนายฝัน', guides: 'คู่มือซาจู' },
      hero: {
        eyebrow: 'ปี 2027 ปีมะแม (丁未) · K-Saju',
        title: 'ดูดวงชะตา แล้วเห็นปีของคุณ',
        lead: 'สร้างดวงจากวันและเวลาเกิดของคุณ แล้วอ่านแนวโน้มของปี 2027',
        sub: 'ดวงที่คนเกาหลีเปิดดูทุกต้นปี — ตอนนี้มีสี่ภาษา',
        badge1: 'คำนวณจากปฏิทินดวงจีนจริง',
        badge2: 'ใช้เวลาไม่ถึงสองนาที',
        badge3: 'เริ่มดูได้ฟรี'
      },
      form: {
        legend: 'วันและเวลาเกิดของคุณ',
        date: 'วันเกิด',
        time: 'เวลาเกิด',
        noTime: 'ไม่ทราบเวลาเกิด',
        gender: 'เพศ',
        male: 'ชาย', female: 'หญิง', none: 'ไม่ระบุ',
        submit: 'ดูดวงฟรี',
        hint: 'ใช้ปฏิทินสุริยคติ เวลามาตรฐานเกาหลี (KST)',
        needDate: 'กรุณากรอกวันเกิด',
        badDate: 'กรุณาตรวจสอบวันที่ (ปีเกิดตั้งแต่ 1900)',
        privacy: 'ข้อมูลที่กรอกไม่ถูกส่งไปยังเซิร์ฟเวอร์ คำนวณในเบราว์เซอร์นี้เท่านั้น'
      },
      result: {
        kicker: 'ดวงชะตาสี่เสา (四柱原局)',
        pillars: { year: 'ปี', month: 'เดือน', day: 'วัน', hour: 'ยาม' },
        noTime: 'ไม่ทราบยาม',
        dmLabel: 'ธาตุประจำวันเกิด · จุดศูนย์กลางของคุณ',
        keywordLabel: 'คำสำคัญ',
        elementTitle: 'ความสมดุลของธาตุทั้งห้า',
        elementSub: 'สัดส่วนธาตุที่คุณเกิดมาด้วย',
        strongest: 'ธาตุที่แข็งแรงที่สุด',
        weakest: 'ธาตุที่ควรเสริม',
        balanced: 'เป็นดวงที่หาได้ยาก ธาตุทั้งห้าสมดุลกัน จึงตัดสินใจได้มั่นคง',
        missing: 'ในดวงของคุณไม่มีธาตุ{el}เลย การเสริมธาตุนี้อย่างตั้งใจจะทำให้ทางเดินราบรื่นขึ้น',
        y2027: 'ปี 2027 ในหนึ่งบรรทัด',
        y2027sub: 'ปีมะแม (丁未) เทียบกับธาตุประจำตัว',
        lockedTitle: 'ส่วนที่เหลืออยู่ในรายงานฉบับเต็ม',
        locked: [
          'แนวโน้ม 12 เดือนของปี 2027 เรื่องเงิน งาน ความสัมพันธ์',
          'รอบดวงใหญ่ตลอดชีวิตและจุดเปลี่ยน',
          'วิเคราะห์เรื่องทรัพย์สิน ความถนัด และความเข้ากัน',
          'วิธีเสริมดวงให้ตรงกับธาตุของคุณ'
        ],
        lockedCta: 'ดูภาพรวมทั้งปี 2027',
        again: 'ดูวันเกิดอื่น',
        calcNote: 'คำนวณจากปฏิทินหมื่นปีและ 24 ฤดูกาล'
      },
      pricing: {
        kicker: 'รายงานฉบับเต็ม',
        title: 'จากที่เห็นฟรี ทำให้เป็นทั้งปี',
        lead: 'ผลฟรีเป็นเพียงตัวอย่าง รายงานฉบับเต็มมีแนวโน้มทั้ง 12 เดือนของปี 2027 และวิธีเสริมดวง',
        popular: 'เลือกมากที่สุด',
        from: 'เริ่มต้น',
        std: {
          name: 'สแตนดาร์ด',
          price: '$14.99', priceUsd: '19,000 วอน',
          desc: 'ดวงปีใหม่ 2027 · แนวโน้มรายเดือนทั้งปี',
          features: [
            'ดวงสี่เสาและวิเคราะห์ธาตุอย่างละเอียด (ประมาณ 10 หน้า)',
            'ภาพรวมปี 2027 พร้อมแนวโน้ม 12 เดือน',
            'คำแนะนำเรื่องเงิน งาน ความสัมพันธ์ สุขภาพ',
            'วิธีเสริมดวง: สี ทิศ ตัวเลข การกระทำ',
            'ส่งไฟล์ PDF ทางอีเมลภายใน 48 ชั่วโมง'
          ],
          cta: 'สั่งสแตนดาร์ด'
        },
        pro: {
          name: 'พรีเมียม',
          price: '$29.99', priceUsd: '39,000 วอน',
          desc: 'ดวงปีใหม่ + รอบชีวิต ทรัพย์สิน ความเข้ากัน',
          features: [
            'รวมทุกอย่างในสแตนดาร์ด (ประมาณ 20 หน้า)',
            'รอบดวงใหญ่ตลอดชีวิตและจุดเปลี่ยนสำคัญ',
            'วิเคราะห์ทรัพย์สิน ความถนัด และอาชีพ',
            'วิเคราะห์ความเข้ากันกับคู่ครองและครอบครัว',
            'วอลเปเปอร์มงคล 6 แบบ (มือถือและคอมพิวเตอร์)',
            'การ์ดคำอธิษฐานปี 2027 (PDF พิมพ์ได้)',
            'ส่งไฟล์ PDF ทางอีเมลภายใน 72 ชั่วโมง'
          ],
          cta: 'สั่งพรีเมียม'
        },
        subTitle: 'คำอธิษฐานวันละบท เพื่อครอบครัวและทรัพย์',
        subDesc: 'จดหมายทุกเช้า: คำอธิษฐานของวันนั้น เสียงอ่านหนึ่งนาที และวอลเปเปอร์มงคลใหม่ทุกเดือน',
        subPrice: '$4.99 ต่อเดือน',
        subFeatures: [
          'คำอธิษฐานตามหัวข้อทุกวัน (ครอบครัว ทรัพย์ สุขภาพ บุตร)',
          'เสียงอ่านคำอวยพรหนึ่งนาที',
          'วอลเปเปอร์มือถืองดงามใหม่ทุกเดือน',
          'การ์ดคำอธิษฐานขนาดพกพา พิมพ์ได้',
          '30 วัน · ไม่ตัดเงินอัตโนมัติ'
        ],
        subCta: 'สมัครสมาชิก',
        note: 'บน Kmong เราจำหน่ายเฉพาะรายงาน PDF ดวงปีใหม่ 2027 เท่านั้น ส่วนวอลเปเปอร์และสมาชิกคำอธิษฐานมีให้ที่นี่และบน Payhip',
        pending: 'กำลังเตรียมลิงก์ชำระเงิน เมื่อเปิดใช้งานแล้วจะสั่งซื้อได้ตรงนี้',
        pendingDetail: 'ตอนนี้รับสอบถามก่อน หากสนใจติดต่อช่องทางด้านล่าง เราจะแนะนำตามลำดับ',
        payLabel: 'ชำระเงิน',
        kmong: 'สั่งซื้อบน Kmong', payhip: 'ซื้อบน Payhip'
      },
      ads: { label: 'โฆษณา' },
      footer: {
        disclaimer: 'บริการนี้เป็นเอกสารอ้างอิงจากโหราศาสตร์จีนดั้งเดิม (มยองรีฮัก) ไม่ได้ชี้ขาดอนาคต และไม่ใช้แทนคำแนะนำทางการแพทย์ การเงิน หรือกฎหมาย การตัดสินใจทุกอย่างเป็นของคุณ',
        minor: 'ผู้มีอายุต่ำกว่า 19 ปีควรใช้โดยได้รับความยินยอมจากผู้ปกครอง',
        privacy: 'ข้อมูลวันเวลาเกิดของคุณไม่ถูกเก็บไว้บนเซิร์ฟเวอร์',
        rights: '© 2026 World People Myeongri. สงวนลิขสิทธิ์',
        contact: 'ติดต่อ',
        privacyLink: 'นโยบายความเป็นส่วนตัว',
        guidesLink: 'คู่มือซาจูและมยองรี',
        dreamLink: 'ทำนายฝัน',
        homeLink: 'หน้าแรก WorldPeople'
      },
      dreampromo: {
        kicker: 'ทำนายฝัน',
        title: 'ฝันเมื่อคืนหมายถึงอะไร?',
        text: 'แมวขาว งู ฟันหลุด ไปจนถึงฝันตั้งครรภ์ — อ่านสัญลักษณ์ความฝัน 36 แบบด้วยตำนานความฝันเกาหลีและจิตวิทยาสมัยใหม่ และเชื่อมกับธาตุในดวงชะตา',
        cta: 'ดูคำทำนายฝัน'
      },
      elements: { wood: 'ไม้ 木', fire: 'ไฟ 火', earth: 'ดิน 土', metal: 'ทอง 金', water: 'น้ำ 水' },
      elementPlain: { wood: 'ไม้', fire: 'ไฟ', earth: 'ดิน', metal: 'ทอง', water: 'น้ำ' },
      animals: ['ชวด', 'ฉลู', 'ขาล', 'เถาะ', 'มะโรง', 'มะเส็ง', 'มะเมีย', 'มะแม', 'วอก', 'ระกา', 'จอ', 'กุน'],
      zodiacLabel: 'ปีนักษัตร',
      dm: [
        { name: 'ต้นไม้ใหญ่', kw: ['ยืนหยัด', 'เติบโต', 'บุกเบิก'], line: 'คุณเติบโตขึ้นข้างบนและไม่ยอมดัดความคิดเมื่อตัดสินแล้ว คุณให้ร่มเงากับผู้อื่น และจะไปได้ไกลขึ้นเมื่อรู้ว่าเมื่อไรควรอ่อนให้' },
        { name: 'หญ้าและเถาวัลย์', kw: ['ยืดหยุ่น', 'มีชีวิตชีวา', 'เป็นมิตร'], line: 'ดูอ่อนโยนแต่ถอนรากไม่ขึ้น คุณมีพรสวรรค์ในการเชื่อมคน และนั่นคือพลังที่แข็งแรงที่สุดของคุณ' },
        { name: 'ดวงอาทิตย์', kw: ['แรงกล้า', 'เปิดเผย', 'ชัดเจน'], line: 'การมีอยู่ของคุณปรากฏโดยไม่ต้องพยายาม แสงนั้นเป็นทิศทางให้ผู้อื่น และเป็นความรับผิดชอบของคุณ' },
        { name: 'เทียนและดาว', kw: ['จดจ่อ', 'ละเอียดอ่อน', 'อบอุ่น'], line: 'เปลวไฟเล็ก ๆ เปลี่ยนบรรยากาศของทั้งห้อง คุณเปล่งประกายที่สุดเมื่อส่องลึก มากกว่าส่องกว้าง' },
        { name: 'ภูเขาใหญ่', kw: ['น่าเชื่อถือ', 'หนักแน่น', 'ที่พึ่ง'], line: 'ผู้คนพึ่งพาคุณเพราะคุณไม่หวั่นไหว แต่ภูเขาไม่เคลื่อนที่ คุณจึงต้องเปิดทางใหม่ด้วยตัวเอง' },
        { name: 'ทุ่งอุดม', kw: ['เป็นรูปธรรม', 'เตรียมพร้อม', 'อบอุ่น'], line: 'คุณเตรียมฤดูกาลถัดไปในที่ที่ไม่มีใครเห็น สิ่งที่คุณดูแลจะกลับมาเป็นผลเก็บเกี่ยวตามเวลา' },
        { name: 'แร่และคมดาบ', kw: ['เด็ดขาด', 'ซื่อสัตย์', 'มั่นคง'], line: 'คุณเห็นผิดชอบชัดเจนและกล้าพูดแม้ต้องแลกมา สิ่งนั้นจะกลายเป็นความเชื่อถือเมื่อเวลาผ่านไป' },
        { name: 'อัญมณี', kw: ['ประณีต', 'สง่างาม', 'สมบูรณ์'], line: 'คุณไม่พลาดรายละเอียด ตัวเรือนยิ่งละเอียด ประกายยิ่งอยู่นาน งานของคุณจะสมบูรณ์เมื่อคุณไม่รีบ' },
        { name: 'ทะเล', kw: ['โอบรับ', 'ปัญญา', 'การไหล'], line: 'เหมือนน้ำใหญ่ที่ไหลสู่ที่ต่ำและโอบอุ้มผู้คน เมื่อคุณเลือกทิศทาง ความกว้างนั้นจะกลายเป็นแรงขับ' },
        { name: 'น้ำค้างและฝน', kw: ['อ่อนไหว', 'หยั่งรู้', 'ซึมซาบ'], line: 'คุณชโลมทุกสิ่งโดยไม่ส่งเสียง ความละเอียดอ่อนนั้นคือวิจารณญาณของคุณเอง' }
      ],
      relation: {
        bi: { title: 'ปีแห่งเพื่อนพ้องและยืนด้วยตัวเอง', line: 'ธาตุเช่นเดียวกับคุณเข้ามาในปีนี้ ผู้คนรายล้อมมากขึ้น และในขณะเดียวกันคุณถูกขอให้ยืนด้วยลำแข้งของตัวเอง' },
        sik: { title: 'ปีแห่งการแสดงออกและผลลัพธ์', line: 'สิ่งที่อยู่ข้างในจะออกมาข้างนอก ขยายพื้นที่ด้วยคำพูดและงานที่เสร็จสมบูรณ์ แล้วผลลัพธ์จะตามมา' },
        jae: { title: 'ปีแห่งทรัพย์และความสำเร็จ', line: 'คุณได้จับสิ่งที่ควรเป็นของคุณ สิ่งที่เริ่มจะกลายเป็นผล แต่ความโลภจะทำให้การรักษาอ่อนแรงลง' },
        gwan: { title: 'ปีแห่งหน้าที่และตำแหน่ง', line: 'ธาตุที่ควบคุมคุณเข้ามา ที่นั่งของคุณใหญ่ขึ้น จึงต้องเผื่อที่ให้ร่างกายและใจด้วย' },
        in: { title: 'ปีแห่งผู้เกื้อหนุนและการเรียนรู้', line: 'แรงสนับสนุนเข้ามา ประตูเปิดให้คนที่กล้าขอความช่วยเหลือ และสิ่งที่เรียนรู้จะกลายเป็นทุน' }
      },
      elemStrong: {
        wood: 'แรงขับแข็งแกร่ง เริ่มเร็ว ฝึกลดกิ่งบ้าง ไม่ใช่แค่โตอย่างเดียว',
        fire: 'แรงกล้าและการแสดงออกนำหน้า ลดความเร็วลงเล็กน้อย ความร้อนจะอยู่นานขึ้น',
        earth: 'ศูนย์กลางของคุณมั่นคงและสั่นยาก อย่าผลัดการเปลี่ยนแปลงที่คุณเห็นอยู่แล้ว',
        metal: 'มาตรฐานชัดเจนทำงานสะอาด แต่อย่าตั้งคมมีดกับคนรอบตัว',
        water: 'ปัญญาและความยืดหยุ่นล้นเหลือ เมื่อคิดมาก ให้เลือกสักอย่างแล้วลงมือ'
      },
      elemWeak: {
        wood: 'พลังในการเริ่มอาจอ่อนลง เปิดสิ่งใหม่ในฤดูใบไม้ผลิ ตอนเช้า',
        fire: 'ต้องดึงการแสดงออกและความร้อนออกมาอย่างตั้งใจ เพิ่มโอกาสพบปะและพูดคุย',
        earth: 'ศูนย์กลางและความอดทนอาจสั่นคลอน จัดจังหวะชีวิตประจำวันให้ลงตัวก่อน',
        metal: 'การปิดงานและการตัดสินใจอาจล่าช้า ระบุสิ่งที่จะจบแล้วปิดตามลำดับ',
        water: 'การพักผ่อนมีน้อย ใช้เวลาอยู่ใกล้น้ำ และอย่ายืมเวลานอน'
      },
      stageLabel: 'ระยะชีวิต',
      tenGods: {
        bigyeon: 'มิตร', geobje: 'คู่แข่ง', sipsin: 'ผลผลิต', sanggwan: 'การแสดงออก',
        pyeonjae: 'ทรัพย์ทางอ้อม', jeongjae: 'ทรัพย์ตรง', pyeongwan: 'แรงกดดัน', jeonggwan: 'อำนาจ',
        pyeonin: 'ผู้เกื้อหนุนทางอ้อม', jeongin: 'ผู้เกื้อหนุน'
      },
      sinsal: { cheoneul: 'เทพผู้คุ้มครอง', dohwa: 'ดาวเสน่ห์', yeokma: 'ดาวเดินทาง' }
    },

    /* ------------------------------ Tiếng Việt ----------------------------- */
    vi: {
      code: 'vi',
      name: 'Tiếng Việt',
      htmlLang: 'vi',
      brand: { ko: 'World People Mệnh Lý', en: 'K-SAJO · TỨ TRỤ HÀN QUỐC', seal: '命理' },
      nav: { free: 'Xem miễn phí', report: 'Bản đầy đủ', sub: 'Lời nguyện hằng ngày', dream: 'Giải mộng', guides: 'Hướng dẫn saju' },
      hero: {
        eyebrow: '2027 Đinh Mùi (丁未) · K-Saju',
        title: 'Xem lá số, thấy cả một năm',
        lead: 'Lá số được lập từ ngày giờ sinh của bạn, rồi từ đó đọc ra dáng hình của năm 2027.',
        sub: 'Lá số mà người Hàn mở đầu mỗi năm mới — nay có trong bốn ngôn ngữ.',
        badge1: 'Tính bằng lịch vạn niên thật',
        badge2: 'Chỉ mất khoảng một phút',
        badge3: 'Xem trước miễn phí'
      },
      form: {
        legend: 'Ngày giờ sinh của bạn',
        date: 'Ngày sinh',
        time: 'Giờ sinh',
        noTime: 'Tôi không biết giờ sinh',
        gender: 'Giới tính',
        male: 'Nam', female: 'Nữ', none: 'Không chọn',
        submit: 'Xem lá số miễn phí',
        hint: 'Dương lịch · giờ chuẩn Hàn Quốc (KST)',
        needDate: 'Vui lòng nhập ngày sinh.',
        badDate: 'Vui lòng kiểm tra lại ngày (năm sinh từ 1900).',
        privacy: 'Thông tin bạn nhập không rời khỏi trình duyệt này.'
      },
      result: {
        kicker: 'Tứ trụ (四柱原局)',
        pillars: { year: 'Năm', month: 'Tháng', day: 'Ngày', hour: 'Giờ' },
        noTime: 'không rõ giờ',
        dmLabel: 'Nhật chủ · trung tâm của bạn',
        keywordLabel: 'Từ khóa',
        elementTitle: 'Cân bằng ngũ hành',
        elementSub: 'Phân bố ngũ hành bạn sinh ra vốn có',
        strongest: 'Hành mạnh nhất',
        weakest: 'Hành cần bù đắp',
        balanced: 'Một lá số hiếm: ngũ hành đều nhau nên phán đoán của bạn rất vững.',
        missing: 'Trong lá số không có hành {el}. Bù đắp có ý thức sẽ làm đường đi êm hơn.',
        y2027: 'Năm 2027 trong một dòng',
        y2027sub: 'Năm Đinh Mùi đối chiếu nhật chủ',
        lockedTitle: 'Phần còn lại nằm trong bản đầy đủ',
        locked: [
          'Dòng chảy 12 tháng năm 2027: tiền bạc, công việc, quan hệ',
          'Vận lớn cả đời và các bước ngoặt',
          'Phân tích sâu về tài lộc, sở trường và hợp duyên',
          'Cách hóa giải theo đúng ngũ hành của bạn'
        ],
        lockedCta: 'Xem toàn bộ năm 2027',
        again: 'Xem ngày sinh khác',
        calcNote: 'Tính theo lịch vạn niên và 24 tiết khí'
      },
      pricing: {
        kicker: 'Bản đầy đủ',
        title: 'Từ cái nhìn miễn phí, thành cả một năm',
        lead: 'Kết quả miễn phí chỉ là nếm thử. Bản đầy đủ mang cả mười hai tháng của 2027 và cách hóa giải.',
        popular: 'Được chọn nhiều nhất',
        from: 'từ',
        std: {
          name: 'Tiêu chuẩn',
          price: '$14.99', priceUsd: '19.000 KRW',
          desc: 'Vận hạn năm mới 2027 · dòng chảy từng tháng',
          features: [
            'Tứ trụ và phân tích ngũ hành chi tiết (khoảng 10 trang)',
            'Tổng vận 2027 và 12 phần theo tháng',
            'Lời khuyên về tiền bạc, công việc, quan hệ, sức khỏe',
            'Cách hóa giải: màu sắc, phương hướng, con số, hành động',
            'Gửi file PDF qua email trong 48 giờ'
          ],
          cta: 'Đặt bản Tiêu chuẩn'
        },
        pro: {
          name: 'Cao cấp',
          price: '$29.99', priceUsd: '39.000 KRW',
          desc: 'Vận năm mới + vận lớn cả đời, tài lộc, hợp duyên',
          features: [
            'Gồm toàn bộ bản Tiêu chuẩn (khoảng 20 trang)',
            'Vận lớn cả đời và các bước ngoặt',
            'Phân tích sâu tài lộc, sở trường, nghề nghiệp',
            'Luận hợp duyên với bạn đời và gia đình',
            '6 hình nền may mắn (điện thoại và máy tính)',
            'Thiệp lời nguyện 2027 (PDF in được)',
            'Gửi file PDF qua email trong 72 giờ'
          ],
          cta: 'Đặt bản Cao cấp'
        },
        subTitle: 'Mỗi ngày một lời nguyện cho gia đình và tài lộc',
        subDesc: 'Mỗi sáng một lá thư: lời nguyện của ngày, một phút giọng đọc, và hình nền may mắn mới mỗi tháng.',
        subPrice: '$4.99 / tháng',
        subFeatures: [
          'Lời nguyện hằng ngày theo chủ đề (gia đình, tài lộc, sức khỏe, con cái)',
          'Một phút giọng đọc chúc phúc',
          'Hình nền điện thoại may mắn mới mỗi tháng',
          'Thiệp nguyện nhỏ in được, để ví hoặc bàn làm việc',
          '30 ngày · không tự động trừ tiền'
        ],
        subCta: 'Đăng ký',
        note: 'Trên Kmong chúng tôi chỉ bán báo cáo PDF vận hạn 2027. Hình nền và gói lời nguyện có ở trang này và trên Payhip.',
        pending: 'Đang chuẩn bị liên kết thanh toán. Khi hoàn tất, bạn có thể đặt ngay tại đây.',
        pendingDetail: 'Hiện chúng tôi nhận tư vấn trước. Hãy liên hệ kênh bên dưới, chúng tôi sẽ hướng dẫn theo thứ tự.',
        payLabel: 'Thanh toán',
        kmong: 'Đặt trên Kmong', payhip: 'Mua trên Payhip'
      },
      ads: { label: 'Quảng cáo' },
      footer: {
        disclaimer: 'Dịch vụ này là tài liệu tham khảo dựa trên mệnh lý học truyền thống, không định đoạt tương lai và không thay thế lời khuyên y tế, tài chính hay pháp lý. Mọi lựa chọn là của bạn.',
        minor: 'Người dưới 19 tuổi nên dùng khi có sự đồng ý của người giám hộ.',
        privacy: 'Dữ liệu ngày giờ sinh của bạn không được lưu trên máy chủ.',
        rights: '© 2026 World People Myeongri. Bảo lưu mọi quyền.',
        contact: 'Liên hệ',
        privacyLink: 'Chính sách quyền riêng tư',
        guidesLink: 'Hướng dẫn saju – myeongri',
        dreamLink: 'Giải mộng',
        homeLink: 'Trang chủ WorldPeople'
      },
      dreampromo: {
        kicker: 'GIẢI MỘNG',
        title: 'Giấc mơ đêm qua có ý nghĩa gì?',
        text: 'Từ mèo trắng, rắn, rụng răng đến giấc mơ thai nghén — 36 biểu tượng giấc mơ được giải thích bằng truyền thống Hàn Quốc và tâm lý học hiện đại, gắn với ngũ hành trong saju.',
        cta: 'Xem giải mộng'
      },
      elements: { wood: 'Mộc 木', fire: 'Hỏa 火', earth: 'Thổ 土', metal: 'Kim 金', water: 'Thủy 水' },
      elementPlain: { wood: 'Mộc', fire: 'Hỏa', earth: 'Thổ', metal: 'Kim', water: 'Thủy' },
      animals: ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'],
      zodiacLabel: 'Con giáp',
      dm: [
        { name: 'Cây lớn', kw: ['ý chí', 'tăng trưởng', 'mở đường'], line: 'Bạn vươn lên và không bẻ cong quyết định đã chọn. Bạn cho người khác bóng mát; bạn đi xa hơn khi biết lúc nào nên nhún.' },
        { name: 'Cỏ và dây leo', kw: ['mềm dẻo', 'sức sống', 'gần gũi'], line: 'Trông mềm mại nhưng không gì nhổ bật được. Khả năng nối người với người là vũ khí mạnh nhất của bạn.' },
        { name: 'Mặt trời', kw: ['nhiệt huyết', 'hiển lộ', 'sáng rõ'], line: 'Sự hiện diện của bạn tự hiện ra. Ánh sáng ấy thành phương hướng cho người khác, và thành trách nhiệm cho bạn.' },
        { name: 'Nến và sao', kw: ['tập trung', 'tinh tế', 'ấm áp'], line: 'Một ngọn lửa nhỏ đổi cả không khí căn phòng. Bạn tỏa sáng khi chiếu sâu, chứ không phải khi chiếu rộng.' },
        { name: 'Núi lớn', kw: ['tin cậy', 'vững vàng', 'che chở'], line: 'Người ta dựa vào bạn vì bạn không lay. Nhưng núi không tự đi, nên đường mới bạn phải tự mở.' },
        { name: 'Ruộng màu mỡ', kw: ['thực chất', 'chuẩn bị', 'êm ái'], line: 'Bạn chuẩn bị mùa sau ở nơi không ai nhìn. Điều bạn chăm sẽ trở lại thành quả đúng lúc.' },
        { name: 'Quặng và lưỡi dao', kw: ['quyết đoán', 'nghĩa khí', 'chính trực'], line: 'Bạn phân biệt rõ đúng sai và dám nói dù phải trả giá. Sự ngay thẳng ấy sẽ thành chữ tín theo thời gian.' },
        { name: 'Bảo ngọc', kw: ['chính xác', 'phong thái', 'hoàn thiện'], line: 'Bạn không bỏ sót chi tiết. Khung càng tinh thì ánh càng bền — việc của bạn hoàn tất khi bạn không vội.' },
        { name: 'Biển', kw: ['bao dung', 'trí tuệ', 'dòng chảy'], line: 'Như nước lớn chảy về chỗ thấp và ôm lấy người. Khi bạn chọn hướng, độ rộng ấy thành sức đẩy.' },
        { name: 'Sương và mưa', kw: ['nhạy cảm', 'trực giác', 'thấm vào'], line: 'Bạn thấm vào mọi thứ mà không gây tiếng động. Cảm nhận tinh tế ấy chính là phán đoán của bạn.' }
      ],
      relation: {
        bi: { title: 'Năm của đồng nghiệp và tự lập', line: 'Hành giống bạn đi vào năm nay. Người ở cạnh bạn nhiều lên, đồng thời bạn được yêu cầu tự đứng vững.' },
        sik: { title: 'Năm của biểu đạt và kết quả', line: 'Điều ở trong sẽ bước ra ngoài. Mở rộng chỗ đứng bằng lời nói và việc đã xong, kết quả sẽ theo sau.' },
        jae: { title: 'Năm của tài lộc và thành tựu', line: 'Bạn nắm lấy phần của mình. Việc bạn khởi sẽ thành quả — nhưng lòng tham làm tay giữ yếu đi.' },
        gwan: { title: 'Năm của trách nhiệm và vị trí', line: 'Hành khắc bạn đi vào. Ghế của bạn lớn hơn, nên hãy để chỗ cho thân và tâm nữa.' },
        in: { title: 'Năm của quý nhân và học hỏi', line: 'Sự nâng đỡ đi vào. Cửa mở cho người dám xin giúp, và điều học được thành vốn.' }
      },
      elemStrong: {
        wood: 'Sức bật mạnh, khởi đầu nhanh. Hãy tập tỉa bớt cành chứ không chỉ vươn thêm.',
        fire: 'Nhiệt huyết và biểu đạt dẫn đường. Chậm lại một chút, hơi nóng sẽ bền hơn.',
        earth: 'Tâm bạn vững, khó lay. Đừng trì hoãn thay đổi mà bạn đã thấy.',
        metal: 'Tiêu chuẩn rõ nên việc gọn. Đừng hướng lưỡi dao vào người xung quanh.',
        water: 'Trí tuệ và mềm dẻo tràn đầy. Khi nghĩ nhiều, hãy chọn một việc rồi bước.'
      },
      elemWeak: {
        wood: 'Sức khởi đầu có thể yếu đi. Mở việc mới vào mùa xuân, buổi sáng.',
        fire: 'Phải chủ động mang biểu đạt và nhiệt ra ngoài. Tăng chỗ gặp gỡ và nói chuyện.',
        earth: 'Tâm thế và sức bền có thể chao. Hãy ổn định nhịp sống trước.',
        metal: 'Việc khép lại và quyết định có thể chậm. Đặt tên việc cần kết và đóng theo thứ tự.',
        water: 'Thiếu chỗ nghỉ. Hãy ở gần nước và đừng vay giấc ngủ.'
      },
      stageLabel: 'Giai đoạn',
      tenGods: {
        bigyeon: 'Ngang hàng', geobje: 'Cạnh tranh', sipsin: 'Sản xuất', sanggwan: 'Biểu đạt',
        pyeonjae: 'Tài gián tiếp', jeongjae: 'Tài chính', pyeongwan: 'Áp lực', jeonggwan: 'Quyền',
        pyeonin: 'Trợ gián tiếp', jeongin: 'Trợ lực'
      },
      sinsal: { cheoneul: 'Quý nhân', dohwa: 'Sao duyên', yeokma: 'Sao di chuyển' }
    }
  };

  // 세운 십성 → 관계 묶음 (비겁/식상/재성/관성/인성)
  var RELATION_GROUP = {
    bigyeon: 'bi', geobje: 'bi',
    sipsin: 'sik', sanggwan: 'sik',
    pyeonjae: 'jae', jeongjae: 'jae',
    pyeongwan: 'gwan', jeonggwan: 'gwan',
    pyeonin: 'in', jeongin: 'in'
  };

  I18N.ELEM_KEYS = ELEM_KEYS;
  I18N.RELATION_GROUP = RELATION_GROUP;
  global.SAJU_I18N = I18N;
})(typeof window !== 'undefined' ? window : globalThis);
