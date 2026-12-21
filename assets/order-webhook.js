/*!
 * WorldPeople Order Webhook — FormSubmit → Google Apps Script 전환 셔틀(shim)
 * ---------------------------------------------------------------------------
 * 기존 페이지(buy/apply/charge/taxi/store-pick/1초 문의/리뷰/친구초대/스토어 등)는
 * https://formsubmit.co/... 로 fetch(...) 를 보낸다.
 * 이 스크립트 한 줄을 페이지에 포함하면, formsubmit.co 로 가는 모든 fetch 와
 * 숨은 iframe multipart form 제출(store-cart.js 사진 주문)을 가로채
 * 월드피플 전용 Google Apps Script 웹훅(JSON + 사진 base64 attachments)으로 보낸다.
 * 페이지 코드는 고칠 필요가 없다.
 *
 *   <script src="/assets/order-webhook.js"></script>   ← <head> 안, 다른 스크립트보다 먼저
 *
 * - 반환값: 페이지가 기대하는 FormSubmit AJAX 응답 { "success": "true" } 형태로 돌려준다.
 *   실패하면 HTTP 500 + { "success": "false", "error": ... } → 페이지의 기존 실패 처리·mailto 폴백이 그대로 동작.
 * - CORS 사전 요청(OPTIONS)을 피하려고 본문을 JSON 문자열로만 보낸다(= Content-Type: text/plain).
 * - 사진은 FileReader 로 base64(dataURL) 변환해 웹훅payload에 담는다(최대 8장).
 *   · 여러 장 → photo1, photo2, ... (buy.html 주소 사진은 photo1~photo3, 물건 사진은 item_photo1~item_photo5)
 *   · 1장 → 기존 필드명 photo (하위 호환). proof 등 별도 필드는 원래 필드명 유지.
 *   · 이미 JSON 본문에 photo1.. / attachments[] 가 들어 있으면 그대로 통과시킨다.
 */
(function () {
  'use strict';

  var WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbyIPvWdcNWAoL95NptSfte1NaHc68bt3XLojuezWhTfJimzhIaYLJs3MHYalfC-8fl9/exec';
  var TOKEN = 'wp365-order-2026';
  var MAX_ATTACHMENTS = 8;

  if (!window.fetch) return;
  var originalFetch = window.fetch.bind(window);

  function isFormSubmit(url) { return /formsubmit\.co/i.test(String(url || '')); }

  function fileToDataUrl(file) {
    return new Promise(function (resolve) {
      try {
        var fr = new FileReader();
        fr.onload = function () { resolve(String(fr.result || '')); };
        fr.onerror = function () { resolve(''); };
        fr.onabort = function () { resolve(''); };
        fr.readAsDataURL(file);
      } catch (e) { resolve(''); }
    });
  }

  var CC_BROTHER = 'cc151012@gmail.com';

  /* 2026-12-22: 동생분 메일 동시 수신(cc151012@gmail.com) 판단 — 오직 아래 2가지 신청서에만 붙인다.
     음식배달(food) · 마트/스토어 · 택배 · 유학 · 구매대행 · 문의/후기 등 다른 폼에는 절대 붙이지 않는다.
       ① 편의점 당일배달 — life/buy.html?type=today  (service·delivery_speed '편의점 당일배달', delivery_method 'today — …')
       ② 선불폰 충전     — life/charge.html          (form_name 'WorldPeople 선불폰 충전 신청서', service '선불폰 충전 (Phone top-up)') */
  function wantsBrotherCc(f) {
    var svc = String(f.service || '');
    var ds = String(f.delivery_speed || '');
    var dm = String(f.delivery_method || '');
    var fn = String(f.form_name || '');
    if (svc.indexOf('편의점 당일배달') >= 0 || ds.indexOf('편의점 당일배달') >= 0) return true;   /* ① today */
    if (/^today\s*[—–-]/.test(dm)) return true;                                                /* ① today */
    if (fn.indexOf('WorldPeople 선불폰 충전 신청서') >= 0 || svc.indexOf('Phone top-up') >= 0) return true;  /* ② charge */
    return false;
  }

  function buildPayload(fields, files) {
    var payload = {};
    Object.keys(fields || {}).forEach(function (k) {
      if (k === '_next') return;           // FormSubmit 전용 리다이렉트 주소는 웹훅으로 보내지 않는다
      if (fields[k] === undefined || fields[k] === null) return;
      payload[k] = fields[k];
    });
    payload.token = TOKEN;

    /* 2026-12-22: 동생분 메일 CC — today(편의점 당일배달)·charge(선불폰 충전) 신청서에만. */
    if (wantsBrotherCc(payload)) {
      var curCc = String(payload._cc || '');
      if (curCc.indexOf(CC_BROTHER) < 0) payload._cc = curCc ? (curCc + ',' + CC_BROTHER) : CC_BROTHER;
    }

    if (files && files.length) {
      /* 2026-12-22: 여러 장이면 photo1, photo2, ... / 1장이면 기존 필드명(photo) 하위 호환.
         각 항목은 File 또는 { key, file } (FormData 의 원래 필드명). */
      var jobs = files.slice(0, MAX_ATTACHMENTS).map(function (entry) {
        var f = (entry && entry.file) ? entry.file : entry;
        var key = (entry && entry.key) ? String(entry.key) : '';
        return fileToDataUrl(f).then(function (dataUrl) {
          if (!dataUrl) return null;
          return { key: key, data: dataUrl };
        });
      });
      return Promise.all(jobs).then(function (arr) {
        var ok = arr.filter(Boolean);
        if (ok.length === 1) {
          var only = ok[0];
          var legacyKey = /^(proof|transfer|receipt)/i.test(only.key) ? only.key : 'photo';
          payload[legacyKey] = only.data;
        } else {
          ok.forEach(function (it, i) { payload['photo' + (i + 1)] = it.data; });
        }
        return payload;
      });
    }
    return Promise.resolve(payload);
  }

  function postWebhook(payload) {
    return originalFetch(WEBHOOK_URL, {
      method: 'POST',
      body: JSON.stringify(payload),
      redirect: 'follow'
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = {};
        try { j = JSON.parse(t); } catch (e) {}
        return { httpOk: r.ok, status: r.status, json: j || {} };
      });
    });
  }

  function fakeResponse(obj, status) {
    var body = JSON.stringify(obj);
    try {
      return new Response(body, { status: status || 200, headers: { 'Content-Type': 'application/json' } });
    } catch (e) {
      return {
        ok: (status || 200) < 400,
        status: status || 200,
        json: function () { return Promise.resolve(obj); },
        text: function () { return Promise.resolve(body); }
      };
    }
  }

  function handleJsonString(bodyStr) {
    var obj = {};
    try { obj = JSON.parse(bodyStr) || {}; } catch (e) { obj = {}; }
    // 사진 dataURL 이 필드에 들어 있는 경우도 웹훅이 dataURL 필드를 첨부로 인식한다.
    return buildPayload(obj, null).then(postWebhook);
  }

  function handleFormData(fd) {
    var fields = {};
    var files = [];
    if (typeof fd.forEach === 'function') {
      fd.forEach(function (v, k) {
        if (typeof v === 'string') fields[k] = v;
        else if (v && typeof v === 'object' && typeof v.size === 'number') files.push({ key: k, file: v });
      });
    } else if (typeof fd.entries === 'function') {
      var it = fd.entries(), step;
      while (!(step = it.next()).done) {
        var k = step.value[0], v = step.value[1];
        if (typeof v === 'string') fields[k] = v;
        else if (v && typeof v.size === 'number') files.push({ key: k, file: v });
      }
    }
    return buildPayload(fields, files).then(postWebhook);
  }

  function handleUrlEncoded(str) {
    var fields = {};
    String(str).split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('=');
      var k = decodeURIComponent((i < 0 ? kv : kv.slice(0, i)).replace(/\+/g, ' '));
      var v = decodeURIComponent((i < 0 ? '' : kv.slice(i + 1)).replace(/\+/g, ' '));
      fields[k] = v;
    });
    return buildPayload(fields, null).then(postWebhook);
  }

  function routeFormSubmit(body) {
    if (body == null) return Promise.resolve({ httpOk: false, status: 400, json: { ok: false, error: 'empty_body' } });
    if (typeof body === 'string') {
      var t = body.replace(/^\s+/, '');
      return t.charAt(0) === '{' ? handleJsonString(body) : handleUrlEncoded(body);
    }
    if (typeof FormData !== 'undefined' && body instanceof FormData) return handleFormData(body);
    if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) return handleUrlEncoded(body.toString());
    if (typeof Blob !== 'undefined' && body instanceof Blob) {
      return body.text().then(handleJsonString);
    }
    return Promise.resolve({ httpOk: false, status: 400, json: { ok: false, error: 'unsupported_body' } });
  }

  window.fetch = function (input, init) {
    var url = (typeof input === 'string') ? input : ((input && input.url) || '');
    if (!isFormSubmit(url)) return originalFetch(input, init);

    var opts = init || {};
    return routeFormSubmit(opts.body).then(function (res) {
      var j = res.json || {};
      if (res.httpOk && (j.ok === true || j.success === true)) {
        return fakeResponse({ success: 'true', ok: true, sent: true, attachments: j.attachments || 0, order_no: j.order_no || '', at: j.at || '' }, 200);
      }
      return fakeResponse({ success: 'false', ok: false, error: j.error || ('webhook_' + (res.status || 0)), order_no: j.order_no || '',
        message: j.message || '', balance: (j.balance === undefined ? null : j.balance), need: (j.need === undefined ? null : j.need), short: (j.short === undefined ? null : j.short) }, 500);
    }).catch(function (err) {
      return fakeResponse({ success: 'false', ok: false, error: String(err) }, 503);
    });
  };

  /* store-cart.js 사진 주문: 숨은 iframe 으로 <form action="https://formsubmit.co/…" enctype="multipart/form-data"> 를
     programmatic form.submit() 하는 경우까지 가로챈다. 성공하면 FormSubmit 의 _next 처럼 같은 출처 페이지를
     iframe 에 불러와 페이지가 성공을 확인한다. */
  if (window.HTMLFormElement && HTMLFormElement.prototype && HTMLFormElement.prototype.submit) {
    var nativeSubmit = HTMLFormElement.prototype.submit;
    HTMLFormElement.prototype.submit = function () {
      var form = this;
      var action = form.getAttribute('action') || '';
      if (!isFormSubmit(action)) return nativeSubmit.apply(form, arguments);

      var fields = {};
      var files = [];
      var els = form.elements || [];
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (!el.name) continue;
        if (el.type === 'file') {
          if (el.files && el.files.length) {
            for (var f = 0; f < el.files.length; f++) files.push({ key: el.name, file: el.files[f] });
          }
        } else if (el.type === 'checkbox' || el.type === 'radio') {
          if (el.checked) fields[el.name] = el.value;
        } else {
          fields[el.name] = el.value;
        }
      }
      var nextUrl = fields._next || '';
      var frame = null;
      try { frame = form.target ? document.querySelector('iframe[name="' + form.target + '"]') : null; } catch (e) {}

      buildPayload(fields, files).then(postWebhook).then(function (res) {
        var ok = res.httpOk && res.json && (res.json.ok === true || res.json.success === true);
        if (!frame) return;
        try {
          if (ok) frame.src = nextUrl || (location.origin + '/robots.txt');
          else frame.src = 'about:blank';
        } catch (e) {}
      }).catch(function () {
        if (frame) { try { frame.src = 'about:blank'; } catch (e) {} }
      });
    };
  }

  window.WP_ORDER_WEBHOOK = { url: WEBHOOK_URL, token: TOKEN };
})();
