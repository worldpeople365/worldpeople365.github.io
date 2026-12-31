/* ============================================================================
 * 월드피플 명리원 — 유료 사주 결제 설정 (단일 설정 파일)
 * ----------------------------------------------------------------------------
 *  · 라이브 전환 때 이 파일만 고치면 됩니다.
 *  · mode: 'preview'  → 실제 GAS 전송·결제 이동 없음(검증용 페이로드만 표시)
 *          'live'     → 1초 문의(GAS inquiry_send) 실제 전송 + 월렛/Payhip 새 탭 이동
 *  · Payhip 상품 ID: payhip.products 에 실제 ID를 넣으면(예: 'AbCdEf123')
 *    payhip.live 가 자동으로 true 가 되어 버튼이 https://payhip.com/b/{ID} 로 열립니다.
 *    (ID가 PAYHIP_ID_ 로 시작하는 동안은 플레이스홀더로 간주)
 * ==========================================================================*/
window.WP_SAJU_CONFIG = {
  mode: 'live',

  /* ---------------- GA4 (worldpeople365.com 기존 측정 ID 와 동일) ---------------- */
  ga4: {
    id: 'G-848H20S2TC'
  },

  /* ---------------- 국내 결제 (worldpeople365.com) ---------------- */
  siteBase: 'https://worldpeople365.com',
  walletUrl: 'https://worldpeople365.com/life/wallet.html', // ?need=금액&lang=언어 으로 금액 프리필 + 충전 페이지 언어
  /* 충전 페이지(/life/wallet.html)가 지원하지 않는 언어는 영어(en)로 연다. (2026-12-31 지시: zh·ja·ne → ?lang=en) */
  walletLangMap: { zh: 'en', ja: 'en', ne: 'en' },
  contactUrl: 'https://worldpeople365.com/contact/',        // 1초 문의 페이지

  gas: {
    url: 'https://script.google.com/macros/s/AKfycbyIPvWdcNWAoL95NptSfte1NaHc68bt3XLojuezWhTfJimzhIaYLJs3MHYalfC-8fl9/exec',
    token: 'wp365-order-2026',
    action: 'inquiry_send',        // GAS v35 계약: { token, action, name, email, contact, inquiry_type, language, message, page, _honey }
    inquiryType: '유료 사주 주문'
  },

  bank: {
    bankNameKo: 'KEB하나은행',
    account: '053-8888-8888',
    holderKo: '박종일'
  },

  /* ---------------- 해외 결제 (Payhip · USD) ---------------- */
  payhip: {
    productUrlPattern: 'https://payhip.com/b/{id}',
    storeUrl: 'https://payhip.com/WorldPeopleMyeongri',   // 실제 Payhip 스토어 주소(2026-12-31 확인)
    /* ★ 실제 Payhip 상품을 만든 뒤 아래 ID만 교체하세요. 그 즉시 버튼이 열립니다. */
    products: {
      tier_light: 'PAYHIP_ID_TIER_LIGHT',
      tier_standard: 'PAYHIP_ID_TIER_STANDARD',
      tier_master: 'PAYHIP_ID_TIER_MASTER',
      series_01_web: 'PAYHIP_ID_SERIES_01_WEB',
      series_01_pdf: 'PAYHIP_ID_SERIES_01_PDF',
      series_02_web: 'PAYHIP_ID_SERIES_02_WEB',
      series_02_pdf: 'PAYHIP_ID_SERIES_02_PDF',
      series_03_web: 'PAYHIP_ID_SERIES_03_WEB',
      series_03_pdf: 'PAYHIP_ID_SERIES_03_PDF',
      series_04_web: 'PAYHIP_ID_SERIES_04_WEB',
      series_04_pdf: 'PAYHIP_ID_SERIES_04_PDF',
      series_05_web: 'PAYHIP_ID_SERIES_05_WEB',
      series_05_pdf: 'PAYHIP_ID_SERIES_05_PDF',
      series_06_web: 'PAYHIP_ID_SERIES_06_WEB',
      series_06_pdf: 'PAYHIP_ID_SERIES_06_PDF',
      bundle_web3: 'PAYHIP_ID_BUNDLE_WEB3',
      bundle_pdf3: 'PAYHIP_ID_BUNDLE_PDF3'
    }
  },

  /* ---------------- 상품 카탈로그 (KRW ↔ USD 매핑) ---------------- */
  /* USD 가격은 brief 확정: 9,900→$7.90 / 19,900→$14.90 / 39,000→$29.00 / 26,700→$19.90
     PDF 3개 묶음 53,700원 → $39.90 (같은 10% 할인, 정가 59,700원 → $44.70) */
  products: {
    tier_light:    { type: 'tier',   krw: 9900,  usd: 7.90,  payhip: 'tier_light' },
    tier_standard: { type: 'tier',   krw: 19900, usd: 14.90, payhip: 'tier_standard' },
    tier_master:   { type: 'tier',   krw: 39000, usd: 29.00, payhip: 'tier_master' },

    series_01: { type: 'series', web: { krw: 9900, usd: 7.90, payhip: 'series_01_web' }, pdf: { krw: 19900, usd: 14.90, payhip: 'series_01_pdf' } },
    series_02: { type: 'series', web: { krw: 9900, usd: 7.90, payhip: 'series_02_web' }, pdf: { krw: 19900, usd: 14.90, payhip: 'series_02_pdf' } },
    series_03: { type: 'series', web: { krw: 9900, usd: 7.90, payhip: 'series_03_web' }, pdf: { krw: 19900, usd: 14.90, payhip: 'series_03_pdf' } },
    series_04: { type: 'series', web: { krw: 9900, usd: 7.90, payhip: 'series_04_web' }, pdf: { krw: 19900, usd: 14.90, payhip: 'series_04_pdf' } },
    series_05: { type: 'series', web: { krw: 9900, usd: 7.90, payhip: 'series_05_web' }, pdf: { krw: 19900, usd: 14.90, payhip: 'series_05_pdf' } },
    series_06: { type: 'series', web: { krw: 9900, usd: 7.90, payhip: 'series_06_web' }, pdf: { krw: 19900, usd: 14.90, payhip: 'series_06_pdf' } },

    bundle_web3: { type: 'bundle', krw: 26700, usd: 19.90, payhip: 'bundle_web3' },
    bundle_pdf3: { type: 'bundle', krw: 53700, usd: 39.90, payhip: 'bundle_pdf3' }
  },

  /* 무료 맛보기 공개 범위 — 항상 1월(한 달)만 공개, 2~12월 잠금 (날짜에 따라 열리지 않음) */
  freePreview: { openMonths: [1] }
};