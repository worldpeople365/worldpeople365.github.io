/* ============================================================================
 * 월드피플 명리원 / WORLD PEOPLE MYEONGRI
 * 사주(四柱) 계산 엔진 — 만세력 · 천간지지 · 오행 · 띠 · 세운
 * ----------------------------------------------------------------------------
 * 계산 기준 (설명 가능한 근거)
 *  · 일주(日柱) : 율리우스일(JDN). (JDN + 49) mod 60 → 60갑자 인덱스.
 *    검증: 2000-01-01 = 戊午 (index 54), 1900-01-01 = 甲戌.
 *  · 년주(年柱) : 태양 황경 315° (입춘)에서 해가 바뀜. (연도 - 4) mod 60.
 *  · 월주(月柱) : 태양 황경 30° 구간 = 12절(節).
 *    인월(寅) 시작 = 황경 315°, 월 천간은 五虎遁.
 *  · 시주(時柱) : 2시간 12시진, 시 천간은 五鼠遁.
 *  · 태양 황경 : Meeus, Astronomical Algorithms (2nd ed.) ch.25 저정밀식.
 *    정밀도 ~0.01° (시간 오차 약 15분) → 1900~2100년 절기 경계 판정에 충분.
 *  · 시각은 입력값을 그대로 '한국 표준시(KST, UTC+9)'로 해석.
 *    경도 보정(서울 -32분)과 야자시(23시 이후 일주 변경) 규칙은 적용하지 않음.
 * ==========================================================================*/
(function (global) {
  'use strict';

  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var STEMS_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var STEMS_ROMAJA = ['Gap', 'Eul', 'Byeong', 'Jeong', 'Mu', 'Gi', 'Gyeong', 'Sin', 'Im', 'Gye'];
  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var BRANCHES_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BRANCHES_ROMAJA = ['Ja', 'Chuk', 'In', 'Myo', 'Jin', 'Sa', 'O', 'Mi', 'Sin', 'Yu', 'Sul', 'Hae'];

  // 오행: 0 목 1 화 2 토 3 금 4 수
  var ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];

  // 지장간(支藏干) — [정기, 중기, 여기]
  var HIDDEN_STEMS = [
    [8], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 6, 4],
    [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0]
  ];

  // 십성(十星)
  var TEN_GOD_IDS = {
    bigyeon: 'bigyeon', geobje: 'geobje',
    sipsin: 'sipsin', sanggwan: 'sanggwan',
    pyeonjae: 'pyeonjae', jeongjae: 'jeongjae',
    pyeongwan: 'pyeongwan', jeonggwan: 'jeonggwan',
    pyeonin: 'pyeonin', jeongin: 'jeongin'
  };

  // 신살 표 (일간/일지/년지 기준)
  var CHEONEUL = { // 천을귀인 — 일간 기준 지지
    0: [1, 7], 1: [0, 8], 2: [11, 9], 3: [11, 9], 4: [1, 7],
    5: [0, 8], 6: [6, 2], 7: [6, 2], 8: [3, 5], 9: [3, 5]
  };
  // 도화·역마 — 년지(삼합국) 기준 지지
  var DOHWA_BY_BRANCH = { 2: 3, 6: 3, 10: 3, 8: 9, 0: 9, 4: 9, 5: 6, 9: 6, 1: 6, 11: 0, 3: 0, 7: 0 };
  var YEOKMA_BY_BRANCH = { 2: 8, 6: 8, 10: 8, 8: 2, 0: 2, 4: 2, 5: 11, 9: 11, 1: 11, 11: 5, 3: 5, 7: 5 };

  // 12운성 (일간 기준)
  var TWELVE_STAGES = ['jangsaeng', 'mokyok', 'gwandae', 'geonnok', 'jewang', 'soe', 'byeong', 'sa', 'myo', 'jeol', 'tae', 'yang'];
  var STAGE_START = { 0: 11, 1: 6, 2: 2, 3: 9, 4: 2, 5: 9, 6: 5, 7: 0, 8: 8, 9: 3 }; // 장생 지지

  // 팔괘 — 오행 보완 안내에 사용
  var TRIGRAM_BY_ELEM = { 0: '震', 1: '離', 2: '坤', 3: '兌', 4: '坎' };

  /* ---------------------------- 천문 계산 ---------------------------- */

  function toJulianDay(y, m, d, hour, minute) {
    var day = d + (hour * 60 + minute) / 1440;
    var a = Math.floor((14 - m) / 12);
    var y2 = y + 4800 - a;
    var m2 = m + 12 * a - 3;
    return day + Math.floor((153 * m2 + 2) / 5) + 365 * y2 +
      Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
  }

  // 태양 겉보기 황경 (도) — Meeus ch.25
  function solarLongitude(jd) {
    var T = (jd - 2451545.0) / 36525.0;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    var Mr = M * Math.PI / 180;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr) +
      (0.019993 - 0.000101 * T) * Math.sin(2 * Mr) +
      0.000289 * Math.sin(3 * Mr);
    var trueLong = L0 + C;
    var omega = 125.04 - 1934.136 * T;
    var apparent = trueLong - 0.00569 - 0.00478 * Math.sin(omega * Math.PI / 180);
    return ((apparent % 360) + 360) % 360;
  }

  /* ---------------------------- 기둥 세우기 ---------------------------- */

  function tenGod(dayStem, targetStem) {
    var de = STEM_ELEM[dayStem];
    var te = STEM_ELEM[targetStem];
    var samePolarity = (dayStem % 2) === (targetStem % 2);
    if (te === de) return samePolarity ? 'bigyeon' : 'geobje';
    if (te === (de + 1) % 5) return samePolarity ? 'sipsin' : 'sanggwan';   // 내가 생(生)
    if (te === (de + 2) % 5) return samePolarity ? 'pyeonjae' : 'jeongjae'; // 내가 극(克)
    if (de === (te + 2) % 5) return samePolarity ? 'pyeongwan' : 'jeonggwan'; // 나를 극
    return samePolarity ? 'pyeonin' : 'jeongin';                             // 나를 생
  }

  function twelveStage(dayStem, branch) {
    var start = STAGE_START[dayStem];
    var forward = dayStem % 2 === 0; // 양간 순행, 음간 역행
    var diff = forward ? ((branch - start) + 12) % 12 : ((start - branch) + 12) % 12;
    return TWELVE_STAGES[diff];
  }

  // 태양 황경 → 월지 인덱스 (0=인월)
  function monthIndexFromLongitude(lon) {
    var rel = ((lon - 315) % 360 + 360) % 360;
    return Math.floor(rel / 30) % 12;
  }

  function computeSaju(input) {
    var y = input.year, m = input.month, d = input.day;
    var hasTime = input.hasTime !== false && input.hour !== null && input.hour !== undefined;
    var hour = hasTime ? input.hour : 12;
    var minute = hasTime ? (input.minute || 0) : 0;

    // 입력 시각을 KST로 보고 UT로 환산 (JD는 UT 기준)
    var jdUT = toJulianDay(y, m, d, hour, minute) - 9 / 24;
    var lon = solarLongitude(jdUT);

    // 연주 — 입춘(황경 315°) 기준. 3월 이후는 항상 그해, 1~2월은 입춘 전이면 전년.
    var sajuYear = m > 2 ? y : (lon >= 315 ? y : y - 1);
    var yearIdx = ((sajuYear - 4) % 60 + 60) % 60;
    var yearStem = yearIdx % 10;
    var yearBranch = yearIdx % 12;

    // 월주
    var mIdx = monthIndexFromLongitude(lon);
    var monthBranch = (2 + mIdx) % 12;
    var monthStemBase = ((yearStem % 5) * 2 + 2) % 10; // 五虎遁: 甲己→丙(2), 乙庚→戊(4)…
    var monthStem = (monthStemBase + mIdx) % 10;

    // 일주 — JDN 기준
    var jdn = Math.floor(toJulianDay(y, m, d, 12, 0));
    var dayIdx = ((jdn + 49) % 60 + 60) % 60;
    var dayStem = dayIdx % 10;
    var dayBranch = dayIdx % 12;

    // 시주
    var hourBranch = 0, hourStem = 0;
    if (hasTime) {
      hourBranch = Math.floor(((hour + 1) % 24) / 2);
      var hourStemBase = ((dayStem % 5) * 2) % 10; // 五鼠遁
      hourStem = (hourStemBase + hourBranch) % 10;
    }

    // 오행 분포
    var score = [0, 0, 0, 0, 0];
    var pillars = hasTime ? 4 : 3;
    var weightsByLen = { 1: [1.0], 2: [0.7, 0.3], 3: [0.6, 0.3, 0.1] };

    function addPillar(stem, branch) {
      score[STEM_ELEM[stem]] += 1.0;
      score[BRANCH_ELEM[branch]] += 0.8;
      var hs = HIDDEN_STEMS[branch];
      var ws = weightsByLen[hs.length] || [1];
      var hiddenTotal = 0.5;
      for (var i = 0; i < hs.length; i++) score[STEM_ELEM[hs[i]]] += hiddenTotal * ws[i];
    }
    addPillar(yearStem, yearBranch);
    addPillar(monthStem, monthBranch);
    addPillar(dayStem, dayBranch);
    if (hasTime) addPillar(hourStem, hourBranch);

    var total = score.reduce(function (a, b) { return a + b; }, 0);
    var pct = score.map(function (v) { return Math.round((v / total) * 1000) / 10; });
    // 반올림 오차 보정 (합계 100.0)
    var sumPct = pct.reduce(function (a, b) { return a + b; }, 0);
    var maxIdx = score.indexOf(Math.max.apply(null, score));
    pct[maxIdx] = Math.round((pct[maxIdx] + (100 - sumPct)) * 10) / 10;

    var maxVal = Math.max.apply(null, score);
    var minVal = Math.min.apply(null, score);
    var strongest = score.indexOf(maxVal);
    var weakest = score.indexOf(minVal);
    var missing = [];
    for (var e = 0; e < 5; e++) if (score[e] === 0) missing.push(e);

    // 신살
    var sals = [];
    var dayBranchForSal = dayBranch;
    var cheon = CHEONEUL[dayStem] || [];
    var branches = [yearBranch, monthBranch, dayBranch];
    if (hasTime) branches.push(hourBranch);
    for (var b = 0; b < branches.length; b++) {
      if (cheon.indexOf(branches[b]) >= 0 && sals.indexOf('cheoneul') < 0) sals.push('cheoneul');
    }
    var dohwaTarget = DOHWA_BY_BRANCH[yearBranch];
    if (branches.slice(1).indexOf(dohwaTarget) >= 0 && sals.indexOf('dohwa') < 0) sals.push('dohwa');
    var yeokmaTarget = YEOKMA_BY_BRANCH[yearBranch];
    if (branches.slice(1).indexOf(yeokmaTarget) >= 0 && sals.indexOf('yeokma') < 0) sals.push('yeokma');

    // 오행 과다 판정 (35% 이상)
    var dominant = [];
    for (var k = 0; k < 5; k++) if (pct[k] >= 35) dominant.push(k);

    // 2027 세운 (丁未)
    var seun = computeSeun(2027, dayStem, dayBranch);

    return {
      input: { year: y, month: m, day: d, hour: hasTime ? hour : null, minute: hasTime ? minute : null, gender: input.gender || 'unspecified', hasTime: hasTime },
      solar: { longitude: Math.round(lon * 1000) / 1000, sajuYear: sajuYear },
      pillars: {
        year: makePillar(yearStem, yearBranch, dayStem),
        month: makePillar(monthStem, monthBranch, dayStem),
        day: makePillar(dayStem, dayBranch, dayStem),
        hour: hasTime ? makePillar(hourStem, hourBranch, dayStem) : null
      },
      dayMaster: { stem: dayStem, branch: dayBranch, element: STEM_ELEM[dayStem], polarity: dayStem % 2 === 0 ? 'yang' : 'yin' },
      elements: { score: score, pct: pct, strongest: strongest, weakest: weakest, dominating: dominant, missing: missing, total: total },
      zodiac: { branch: yearBranch, animal: ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'][yearBranch] },
      tenGods: countTenGods(dayStem, hasTime ? [yearStem, monthStem, hourStem] : [yearStem, monthStem]),
      sinsal: sals,
      seun: seun,
      trigram: TRIGRAM_BY_ELEM[weakest]
    };
  }

  function makePillar(stem, branch, dayStem) {
    var hidden = HIDDEN_STEMS[branch].map(function (s) {
      return { stem: s, ko: STEMS_KO[s], element: STEM_ELEM[s], tenGod: tenGod(dayStem, s) };
    });
    return {
      stem: stem, branch: branch,
      stemHanja: STEMS[stem], branchHanja: BRANCHES[branch],
      stemKo: STEMS_KO[stem], branchKo: BRANCHES_KO[branch],
      stemRomaja: STEMS_ROMAJA[stem], branchRomaja: BRANCHES_ROMAJA[branch],
      stemElement: STEM_ELEM[stem], branchElement: BRANCH_ELEM[branch],
      tenGod: tenGod(dayStem, stem),
      branchTenGod: tenGod(dayStem, HIDDEN_STEMS[branch][0]),
      hidden: hidden,
      stage: twelveStage(dayStem, branch)
    };
  }

  function countTenGods(dayStem, stems) {
    var out = {};
    stems.forEach(function (s) {
      var g = tenGod(dayStem, s);
      out[g] = (out[g] || 0) + 1;
    });
    return out;
  }

  // 세운 계산 — 해당 연도의 년주와 월운 간지
  function computeSeun(year, dayStem, dayBranch) {
    var idx = ((year - 4) % 60 + 60) % 60;
    var stem = idx % 10;
    var branch = idx % 12;
    var relation = tenGod(dayStem, stem);      // 세운 천간이 일간에 대해 갖는 십성
    var branchRelation = tenGod(dayStem, HIDDEN_STEMS[branch][0]);
    // 월운: 五虎遁
    var base = ((stem % 5) * 2 + 2) % 10;
    var months = [];
    for (var i = 0; i < 12; i++) {
      var ms = (base + i) % 10;
      var mb = (2 + i) % 12;
      months.push({ monthStem: ms, monthBranch: mb, ganji: STEMS[ms] + BRANCHES[mb], relation: tenGod(dayStem, ms), branchRelation: tenGod(dayStem, HIDDEN_STEMS[mb][0]) });
    }
    return { year: year, stem: stem, branch: branch, ganji: STEMS[stem] + BRANCHES[branch], relation: relation, branchRelation: branchRelation, months: months };
  }

  var api = {
    computeSaju: computeSaju,
    computeSeun: computeSeun,
    solarLongitude: solarLongitude,
    toJulianDay: toJulianDay,
    STEMS: STEMS, STEMS_KO: STEMS_KO, STEMS_ROMAJA: STEMS_ROMAJA,
    BRANCHES: BRANCHES, BRANCHES_KO: BRANCHES_KO, BRANCHES_ROMAJA: BRANCHES_ROMAJA,
    ELEMENTS: ELEMENTS, STEM_ELEM: STEM_ELEM, BRANCH_ELEM: BRANCH_ELEM,
    HIDDEN_STEMS: HIDDEN_STEMS, TWELVE_STAGES: TWELVE_STAGES, TEN_GOD_IDS: TEN_GOD_IDS
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SajuEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
