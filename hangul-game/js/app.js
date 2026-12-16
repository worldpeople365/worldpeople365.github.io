/* ============================================================================
 *  그림 보고 한글 단어 맞추기 — 게임 로직
 *  WORLD PEOPLE 365 · 프로토타입 (로컬 검수용)
 * ==========================================================================*/
(function () {
  "use strict";

  var D = window.HG_DATA;
  var LANGS = D.LANGS;
  var CATEGORIES = D.CATEGORIES;
  var UI = D.UI;
  var WORDS = D.WORDS;
  var LINKS = D.LINKS;

  var WORD_BY_ID = {};
  WORDS.forEach(function (w) { WORD_BY_ID[w.id] = w; });

  /* ------------------------------------------------------------------ state */
  var state = {
    lang: "th",
    screen: "home",
    cat: "life",
    queue: [],
    idx: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    hintsUsed: 0,
    results: [],          // [{ id, wrong, hinted, pts }]
    current: null,        // { word, tiles, slots, locked, hinted, wrong, solved, pts, lastPlaced }
    soundOn: true,
    busy: false,
    toastTimer: null
  };

  var screenHome, screenPlay, screenResult, siteFoot;

  /* ------------------------------------------------------------------ utils */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch];
    });
  }
  function fz(str, vars) {
    return String(str).replace(/\{(\w+)\}/g, function (_, k) {
      return vars && vars[k] !== undefined ? vars[k] : "{" + k + "}";
    });
  }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function u() { return UI[state.lang]; }
  function highlight(sentence, word) {
    var i = sentence.indexOf(word);
    if (i < 0) return esc(sentence);
    return esc(sentence.slice(0, i)) + "<mark>" + esc(word) + "</mark>" + esc(sentence.slice(i + word.length));
  }
  function ptsLabel(pts) {
    var l = state.lang;
    if (l === "ko") return "+" + pts + "점";
    if (l === "en") return "+" + pts + " pts";
    if (l === "th") return "+" + pts + " คะแนน";
    return "+" + pts + " điểm";
  }
  function detectLang() {
    try {
      var saved = localStorage.getItem("hg_lang");
      if (saved && LANGS.indexOf(saved) >= 0) return saved;
    } catch (e) {}
    var n = (navigator.language || "th").toLowerCase();
    if (n.indexOf("vi") === 0) return "vi";
    if (n.indexOf("ko") === 0) return "ko";
    if (n.indexOf("en") === 0) return "en";
    return "th";
  }

  /* ------------------------------------------------------------------ sound */
  var audioCtx = null;
  function ensureAudio() {
    if (audioCtx) return audioCtx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { audioCtx = new AC(); } catch (e) { audioCtx = null; }
    return audioCtx;
  }
  function beep(freq, delay, dur, type, vol) {
    if (!state.soundOn) return;
    var ac = ensureAudio(); if (!ac) return;
    try {
      if (ac.state === "suspended") ac.resume();
      var t0 = ac.currentTime + delay;
      var o = ac.createOscillator();
      var g = ac.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.07, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) {}
  }
  function sfx(kind) {
    if (!state.soundOn) return;
    if (kind === "tap") beep(740, 0, 0.06, "triangle", 0.035);
    else if (kind === "hint") beep(880, 0, 0.14, "sine", 0.05);
    else if (kind === "correct") {
      beep(523.25, 0, 0.16, "triangle", 0.07);
      beep(659.25, 0.08, 0.16, "triangle", 0.07);
      beep(783.99, 0.16, 0.2, "triangle", 0.07);
      beep(1046.5, 0.24, 0.36, "triangle", 0.055);
    } else if (kind === "wrong") {
      beep(220, 0, 0.16, "sawtooth", 0.03);
      beep(164.81, 0.1, 0.22, "sawtooth", 0.03);
    } else if (kind === "win") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
        beep(f, i * 0.11, 0.34, "triangle", 0.055);
      });
    }
  }

  /* --------------------------------------------------------------- confetti */
  var fxCanvas, fxCtx, fxParts = [], fxRaf = null, fxDpr = 1;
  var FX_COLORS = ["#ecd9a8", "#c6a25a", "#9b3a34", "#ece7d9", "#63b88f", "#6289ae", "#e0796a"];

  function initFx() {
    fxCanvas = document.getElementById("fx");
    if (!fxCanvas || !fxCanvas.getContext) return;
    fxCtx = fxCanvas.getContext("2d");
    resizeFx();
    window.addEventListener("resize", resizeFx);
  }
  function resizeFx() {
    if (!fxCanvas) return;
    fxDpr = Math.min(2, window.devicePixelRatio || 1);
    fxCanvas.width = Math.floor(window.innerWidth * fxDpr);
    fxCanvas.height = Math.floor(window.innerHeight * fxDpr);
    fxCanvas.style.width = window.innerWidth + "px";
    fxCanvas.style.height = window.innerHeight + "px";
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
  }
  function confettiBurst(x, y) {
    if (!fxCtx) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var n = 120;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 2.5 + Math.random() * 9.5;
      fxParts.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 4.5,
        g: 0.2 + Math.random() * 0.12,
        w: 5 + Math.random() * 7,
        h: 6 + Math.random() * 10,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.42,
        color: FX_COLORS[i % FX_COLORS.length],
        round: Math.random() < 0.35,
        life: 1,
        decay: 0.008 + Math.random() * 0.008
      });
    }
    if (!fxRaf) fxRaf = requestAnimationFrame(fxTick);
  }
  function fxTick() {
    fxRaf = null;
    if (!fxCtx) return;
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    var alive = [];
    for (var i = 0; i < fxParts.length; i++) {
      var p = fxParts[i];
      p.vy += p.g; p.vx *= 0.992; p.vy *= 0.992;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= p.decay;
      if (p.life > 0 && p.y < window.innerHeight + 40) {
        alive.push(p);
        fxCtx.save();
        fxCtx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
        fxCtx.translate(p.x, p.y);
        fxCtx.rotate(p.rot);
        fxCtx.fillStyle = p.color;
        if (p.round) {
          fxCtx.beginPath();
          fxCtx.arc(0, 0, p.w * 0.5, 0, Math.PI * 2);
          fxCtx.fill();
        } else {
          fxCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (0.55 + 0.45 * Math.abs(Math.cos(p.rot))));
        }
        fxCtx.restore();
      }
    }
    fxParts = alive;
    if (fxParts.length) fxRaf = requestAnimationFrame(fxTick);
  }

  /* ------------------------------------------------------------------ toast */
  function showToast(text, kind) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = text;
    el.className = "toast show " + (kind || "");
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      var cur = document.getElementById("toast");
      if (cur) cur.classList.remove("show");
    }, 2300);
  }

  /* ------------------------------------------------------------ home screen */
  function renderHome() {
    var t = u();
    var catsHtml = CATEGORIES.map(function (c) {
      var cu = t.cats[c.id];
      var count = WORDS.filter(function (w) { return w.cat === c.id; }).length;
      return '' +
        '<button class="cat-card accent-' + c.accent + '" type="button" data-cat="' + c.id + '">' +
          '<span class="cat-art" aria-hidden="true">' + c.emoji + '</span>' +
          '<span class="cat-body">' +
            '<span class="cat-kicker">' + c.num + ' · ' + esc(fz(t.words, { n: count })) + '</span>' +
            '<strong class="cat-name">' + esc(cu.name) + '</strong>' +
            '<span class="cat-desc">' + esc(cu.desc) + '</span>' +
          '</span>' +
          '<span class="cat-go" aria-hidden="true">→</span>' +
        '</button>';
    }).join("");

    screenHome.innerHTML = '' +
      '<div class="wrap home-wrap">' +
        '<section class="home-hero">' +
          '<p class="eyebrow">' + esc(t.eyebrow) + '</p>' +
          '<h1 class="hero-title">' + t.title + '</h1>' +
          '<p class="hero-lead">' + esc(t.lead) + '</p>' +
          '<div class="demo" aria-hidden="true">' +
            '<span class="demo-emoji">🥓</span>' +
            '<span class="demo-eq">=</span>' +
            '<span class="demo-tiles"><i>삼</i><i>겹</i><i>살</i></span>' +
          '</div>' +
          '<ol class="steps">' +
            '<li><span class="step-n">1</span><span class="step-ico" aria-hidden="true">🖼️</span><span class="step-tx">' + esc(t.step1) + '</span></li>' +
            '<li><span class="step-n">2</span><span class="step-ico" aria-hidden="true">🧩</span><span class="step-tx">' + esc(t.step2) + '</span></li>' +
            '<li><span class="step-n">3</span><span class="step-ico" aria-hidden="true">⭐</span><span class="step-tx">' + esc(t.step3) + '</span></li>' +
          '</ol>' +
        '</section>' +
        '<section class="cat-sec">' +
          '<h2 class="sec-title">' + esc(t.pick) + '</h2>' +
          '<div class="cats">' + catsHtml + '</div>' +
        '</section>' +
        '<p class="home-note"><span>ไทย</span><i>·</i><span>Tiếng Việt</span><i>·</i><span>English</span><i>·</i><span lang="ko">한국어</span></p>' +
      '</div>';

    Array.prototype.forEach.call(screenHome.querySelectorAll(".cat-card"), function (btn) {
      btn.addEventListener("click", function () { startCategory(btn.getAttribute("data-cat")); });
    });
  }

  /* ------------------------------------------------------------ play screen */
  function slotsHTML() {
    var c = state.current;
    var dis = c.solved ? " disabled" : "";
    return c.slots.map(function (ti, pos) {
      if (ti === null) {
        return '<span class="slot empty" aria-hidden="true"><span class="slot-dot"></span></span>';
      }
      var locked = c.locked[pos];
      return '<button type="button" class="slot filled' + (locked ? " locked" : "") + '" data-slot="' + pos + '"' + dis +
        ' aria-label="' + esc(c.tiles[ti].s) + '" lang="ko"><span class="slot-ch">' + esc(c.tiles[ti].s) + '</span></button>';
    }).join("");
  }
  function bankHTML() {
    var c = state.current;
    return c.tiles.map(function (tile, i) {
      return '<button type="button" class="tile' + (tile.used ? " used" : "") + '" data-tile="' + i + '" lang="ko"' +
        (tile.used || c.solved ? " disabled" : "") + '><span class="tile-ch">' + esc(tile.s) + '</span></button>';
    }).join("");
  }

  function renderPlay() {
    var t = u();
    var c = state.current;
    if (!c) return;
    var w = c.word;
    var cat = CATEGORIES.filter(function (x) { return x.id === state.cat; })[0] || CATEGORIES[0];
    var catUI = t.cats[state.cat] || t.cats.life;
    var total = state.queue.length;
    var pct = Math.round(((state.idx + 1) / total) * 100);

    screenPlay.innerHTML = '' +
      '<div class="wrap play-wrap">' +
        '<div class="play-top">' +
          '<button class="icon-btn back-btn" id="backBtn" type="button" aria-label="' + esc(t.back) + '" title="' + esc(t.back) + '">←</button>' +
          '<div class="play-progress">' +
            '<div class="pp-row">' +
              '<span class="pp-cat">' + cat.emoji + ' ' + esc(catUI.short) + '</span>' +
              '<span class="pp-count">' + esc(fz(t.question, { n: state.idx + 1, total: total })) + '</span>' +
            '</div>' +
            '<div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + (state.idx + 1) + '">' +
              '<i style="width:' + pct + '%"></i>' +
            '</div>' +
          '</div>' +
          '<div class="hud-pills">' +
            '<span class="pill pill-score" id="scorePill">⭐ <b>' + state.score + '</b></span>' +
            '<span class="pill pill-combo' + (state.combo >= 2 ? " hot" : "") + '" id="comboPill">🔥 <b>x' + state.combo + '</b></span>' +
          '</div>' +
        '</div>' +

        '<article class="stage-card" id="stageCard">' +
          '<div class="pic-wrap">' +
            '<span class="pic-ring" aria-hidden="true"></span>' +
            '<span class="pic-emoji" role="img" aria-label="' + esc(w.meaning[state.lang]) + '">' + w.emoji + '</span>' +
          '</div>' +
          '<div class="hint-block">' +
            '<span class="mini-label">' + esc(t.meaning) + '</span>' +
            '<p class="hint-text" lang="' + state.lang + '">' + esc(w.meaning[state.lang]) + '</p>' +
          '</div>' +
          '<div class="slots" id="slots">' + slotsHTML() + '</div>' +
          '<div class="bank" id="bank">' + bankHTML() + '</div>' +
          '<div class="controls">' +
            '<button class="ghost-btn" id="hintBtn" type="button"' + (c.hinted ? " disabled" : "") + '>💡 ' + esc(t.hintBtn) + '</button>' +
            '<button class="ghost-btn" id="clearBtn" type="button">↺ ' + esc(t.clearBtn) + '</button>' +
          '</div>' +
        '</article>' +

        '<div class="toast" id="toast" role="status" aria-live="polite"></div>' +
      '</div>';

    var last = c.lastPlaced;
    if (last >= 0 && !c.solved) {
      var el = screenPlay.querySelector('[data-slot="' + last + '"]');
      if (el) el.classList.add("pop");
    }
  }

  function updateSlotsAndBank() {
    var c = state.current; if (!c) return;
    var slotsEl = document.getElementById("slots");
    var bankEl = document.getElementById("bank");
    if (slotsEl) slotsEl.innerHTML = slotsHTML();
    if (bankEl) bankEl.innerHTML = bankHTML();
    if (slotsEl && c.lastPlaced >= 0 && !c.solved) {
      var el = slotsEl.querySelector('[data-slot="' + c.lastPlaced + '"]');
      if (el) el.classList.add("pop");
    }
    var hintBtn = document.getElementById("hintBtn");
    if (hintBtn) hintBtn.disabled = c.hinted || c.solved;
  }

  function updatePills(popWhich) {
    var sp = document.getElementById("scorePill");
    var cp = document.getElementById("comboPill");
    if (sp) sp.querySelector("b").textContent = String(state.score);
    if (cp) {
      cp.querySelector("b").textContent = "x" + state.combo;
      cp.classList.toggle("hot", state.combo >= 2);
    }
    if (popWhich === "score" && sp) { sp.classList.remove("pop"); void sp.offsetWidth; sp.classList.add("pop"); }
    if (popWhich === "combo" && cp) { cp.classList.remove("pop"); void cp.offsetWidth; cp.classList.add("pop"); }
  }

  function getResult(id) {
    for (var i = 0; i < state.results.length; i++) {
      if (state.results[i].id === id) return state.results[i];
    }
    var rec = { id: id, wrong: 0, hinted: false, pts: 0 };
    state.results.push(rec);
    return rec;
  }

  /* ------------------------------------------------------------ game actions */
  function startCategory(catId) {
    state.cat = catId;
    state.queue = WORDS.filter(function (w) { return w.cat === catId; });
    beginRound();
  }
  function startWrongRound() {
    var ids = state.results.filter(function (r) { return r.wrong > 0; }).map(function (r) { return r.id; });
    var words = ids.map(function (id) { return WORD_BY_ID[id]; }).filter(Boolean);
    if (!words.length) return;
    state.queue = words;
    beginRound();
  }
  function beginRound() {
    state.idx = 0; state.score = 0; state.combo = 0; state.bestCombo = 0; state.hintsUsed = 0; state.results = [];
    state.busy = false; state.screen = "play";
    loadQuestion();
  }
  function loadQuestion() {
    var w = state.queue[state.idx];
    var n = w.syl.length;
    var order = w.syl.map(function (_, i) { return i; });
    var guard = 0;
    do { shuffle(order); guard++; } while (n > 1 && order.every(function (v, i) { return v === i; }) && guard < 30);
    state.current = {
      word: w,
      tiles: order.map(function (orig) { return { s: w.syl[orig], orig: orig, used: false }; }),
      slots: Array.apply(null, Array(n)).map(function () { return null; }),
      locked: Array.apply(null, Array(n)).map(function () { return false; }),
      hinted: false, wrong: 0, solved: false, pts: 0, lastPlaced: -1
    };
    state.busy = false;
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function onTile(i) {
    var c = state.current;
    if (!c || c.solved || state.busy) return;
    var tile = c.tiles[i];
    if (!tile || tile.used) return;
    var pos = c.slots.indexOf(null);
    if (pos < 0) return;
    c.slots[pos] = i; tile.used = true; c.lastPlaced = pos;
    sfx("tap");
    updateSlotsAndBank();
    if (c.slots.indexOf(null) < 0) {
      state.busy = true;
      setTimeout(function () { state.busy = false; checkAnswer(); }, 280);
    }
  }

  function onSlot(pos) {
    var c = state.current;
    if (!c || c.solved || state.busy) return;
    if (c.slots[pos] === null || c.locked[pos]) return;
    for (var k = pos; k < c.slots.length; k++) {
      if (c.slots[k] !== null && !c.locked[k]) {
        c.tiles[c.slots[k]].used = false;
        c.slots[k] = null;
      }
    }
    c.lastPlaced = -1;
    sfx("tap");
    updateSlotsAndBank();
  }

  function clearSelection() {
    var c = state.current;
    if (!c || c.solved || state.busy) return;
    var changed = false;
    for (var k = 0; k < c.slots.length; k++) {
      if (c.slots[k] !== null && !c.locked[k]) {
        c.tiles[c.slots[k]].used = false; c.slots[k] = null; changed = true;
      }
    }
    c.lastPlaced = -1;
    if (changed) { sfx("tap"); updateSlotsAndBank(); }
  }

  function useHint() {
    var c = state.current;
    if (!c || c.solved || c.hinted || state.busy) return;
    var tileIdx = -1;
    for (var i = 0; i < c.tiles.length; i++) if (c.tiles[i].orig === 0) { tileIdx = i; break; }
    if (tileIdx < 0) return;
    // 고른 타일은 모두 타일 통으로 되돌린다
    for (var k = 0; k < c.slots.length; k++) {
      if (c.slots[k] !== null && !c.locked[k]) { c.tiles[c.slots[k]].used = false; c.slots[k] = null; }
    }
    c.tiles[tileIdx].used = true;
    c.slots[0] = tileIdx; c.locked[0] = true;
    c.hinted = true; c.lastPlaced = 0;
    state.hintsUsed += 1;
    var rec = getResult(c.word.id); rec.hinted = true;
    sfx("hint");
    updateSlotsAndBank();
    showToast(u().hintToast, "info");
    if (c.slots.indexOf(null) < 0) {
      state.busy = true;
      setTimeout(function () { state.busy = false; checkAnswer(); }, 340);
    }
  }

  function checkAnswer() {
    var c = state.current;
    if (!c || c.solved) return;
    var ok = true;
    for (var pos = 0; pos < c.slots.length; pos++) {
      var ti = c.slots[pos];
      if (ti === null || c.tiles[ti].orig !== pos) { ok = false; break; }
    }
    if (ok) handleCorrect(); else handleWrong();
  }

  function handleWrong() {
    var c = state.current; if (!c) return;
    c.wrong += 1;
    state.combo = 0;
    getResult(c.word.id).wrong = c.wrong;
    sfx("wrong");
    try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) {}
    showToast(u().wrongToast, "bad");
    var card = document.getElementById("stageCard");
    if (card) { card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake"); }
    var slotsEl = document.getElementById("slots");
    if (slotsEl) slotsEl.classList.add("wrong");
    updatePills("combo");
    state.busy = true;
    setTimeout(function () {
      for (var k = 0; k < c.slots.length; k++) {
        if (c.slots[k] !== null && !c.locked[k]) { c.tiles[c.slots[k]].used = false; c.slots[k] = null; }
      }
      c.lastPlaced = -1;
      state.busy = false;
      if (card) card.classList.remove("shake");
      updateSlotsAndBank();
    }, 680);
  }

  function handleCorrect() {
    var c = state.current; if (!c) return;
    var w = c.word;
    c.solved = true;
    var pts = c.hinted ? 5 : 10 + Math.min(state.combo, 5) * 2;
    c.pts = pts;
    state.score += pts;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    var rec = getResult(w.id);
    rec.pts = pts; rec.wrong = c.wrong; rec.hinted = c.hinted;
    sfx("correct");
    try { if (navigator.vibrate) navigator.vibrate([14, 40, 14]); } catch (e) {}
    updateSlotsAndBank();
    updatePills(c.hinted ? null : (state.combo >= 2 ? "combo" : "score"));
    renderWinOverlay(false);
    confettiBurst(window.innerWidth / 2, Math.min(window.innerHeight * 0.38, 340));
  }

  function renderWinOverlay(silent) {
    var old = document.getElementById("winBackdrop");
    if (old) old.remove();
    var c = state.current; if (!c) return;
    var w = c.word; var t = u();
    var isLast = state.idx === state.queue.length - 1;
    var chips = '<span class="chip chip-pts">' + esc(ptsLabel(c.pts)) + '</span>';
    if (state.combo >= 2) chips += '<span class="chip chip-combo">🔥 ' + esc(t.combo) + ' x' + state.combo + '</span>';
    if (c.hinted) chips += '<span class="chip chip-hint">💡 ' + esc(t.hintChip) + '</span>';

    var wordHtml = w.syl.map(function (s, i) {
      return '<span class="ws"><b>' + esc(s) + '</b><i>' + esc(w.rom[i]) + '</i></span>';
    }).join("");

    var wrap = document.createElement("div");
    wrap.className = "win-backdrop";
    wrap.id = "winBackdrop";
    wrap.innerHTML = '' +
      '<div class="win-card" role="dialog" aria-modal="true" aria-labelledby="winRibbon">' +
        '<div class="win-ribbon" id="winRibbon">' + esc(t.winCorrect) + ' <span aria-hidden="true">✨</span></div>' +
        '<div class="win-emoji" aria-hidden="true">' + w.emoji + '</div>' +
        '<div class="win-word" lang="ko" aria-label="' + esc(w.ko) + '">' + wordHtml + '</div>' +
        '<div class="win-romfull"><span class="mini-label">' + esc(t.pron) + '</span> ' + esc(w.romFull || w.rom.join("")) + '</div>' +
        '<div class="win-chips">' + chips + '</div>' +
        '<div class="win-mean"><span class="mini-label">' + esc(t.meaning) + '</span><strong lang="' + state.lang + '">' + esc(w.meaning[state.lang]) + '</strong></div>' +
        '<div class="win-ex">' +
          '<span class="mini-label">' + esc(t.example) + '</span>' +
          '<p class="ex-ko" lang="ko">' + highlight(w.ex.ko, w.ko) + '</p>' +
          (state.lang !== "ko" ? '<p class="ex-tr" lang="' + state.lang + '">' + esc(w.ex[state.lang]) + '</p>' : '') +
        '</div>' +
        '<button class="btn primary btn-next" id="nextBtn" type="button">' + esc(isLast ? t.finish : t.next) + '</button>' +
      '</div>';
    screenPlay.appendChild(wrap);

    if (silent) {
      wrap.classList.add("show");
    } else {
      requestAnimationFrame(function () {
        wrap.classList.add("show");
        var nb = wrap.querySelector("#nextBtn");
        if (nb) { try { nb.focus({ preventScroll: true }); } catch (e) { nb.focus(); } }
      });
    }
  }

  function nextQuestion() {
    var c = state.current;
    if (!c || !c.solved) return;
    if (state.idx + 1 >= state.queue.length) { showResult(); return; }
    state.idx += 1;
    loadQuestion();
  }

  /* ---------------------------------------------------------- result screen */
  function computeResult() {
    var total = state.results.length;
    var clean = state.results.filter(function (r) { return r.wrong === 0 && !r.hinted; }).length;
    var ratio = total ? clean / total : 0;
    var tier = ratio >= 0.9 ? 3 : ratio >= 0.65 ? 2 : ratio >= 0.4 ? 1 : 0;
    return { total: total, clean: clean, ratio: ratio, tier: tier, maxScore: maxScoreFor(total) };
  }
  function maxScoreFor(n) {
    var s = 10 * n;
    for (var k = 1; k < n; k++) s += 2 * Math.min(k, 5);
    return s;
  }
  var TIER_ICON = ["🌱", "✨", "🥇", "🏆"];

  function reviewItemHtml(w) {
    return '<li class="review-item">' +
      '<span class="ri-emoji" aria-hidden="true">' + w.emoji + '</span>' +
      '<span class="ri-body">' +
        '<span class="ri-top"><span class="ri-word" lang="ko">' + esc(w.ko) + '</span>' +
        '<span class="ri-rom">' + esc(w.rom.join(" · ")) + '</span></span>' +
        '<span class="ri-mean" lang="' + state.lang + '">' + esc(w.meaning[state.lang]) + '</span>' +
      '</span>' +
    '</li>';
  }

  function renderResult() {
    var t = u();
    var res = computeResult();
    var g = t.grades[res.tier] || t.grades[0];
    var catUI = t.cats[state.cat] || t.cats.life;
    var wrongList = state.results.filter(function (r) { return r.wrong > 0; })
      .map(function (r) { return WORD_BY_ID[r.id]; }).filter(Boolean);
    var hintedList = state.results.filter(function (r) { return r.hinted && r.wrong === 0; })
      .map(function (r) { return WORD_BY_ID[r.id]; }).filter(Boolean);

    var reviewHtml;
    if (wrongList.length) {
      reviewHtml = reviewListBlock(t.review, wrongList, wrongList.length);
    } else {
      reviewHtml = '<h3 class="review-head">' + esc(t.review) + ' <span class="cnt ok">0</span></h3>' +
        '<p class="review-empty">' + esc(t.reviewEmpty) + '</p>';
    }
    var hintedHtml = "";
    if (hintedList.length) {
      hintedHtml = '<h4 class="review-sub">💡 ' + esc(t.hintedTitle) + ' · ' + hintedList.length + '</h4>' +
        '<ul class="review-list">' + hintedList.map(reviewItemHtml).join("") + '</ul>';
    }

    var actions =
      (wrongList.length ? '<button class="btn primary" id="retryWrongBtn" type="button">↺ ' + esc(t.retryWrong) + '</button>' : '') +
      '<button class="btn ' + (wrongList.length ? "ghost" : "primary") + '" id="retrySameBtn" type="button">🔁 ' + esc(t.retrySame) + '</button>' +
      '<button class="btn ghost" id="goHomeBtn" type="button">🏠 ' + esc(t.goHome) + '</button>';

    screenResult.innerHTML = '' +
      '<div class="wrap result-wrap">' +
        '<section class="result-hero">' +
          '<div class="grade-medal" aria-hidden="true">' + TIER_ICON[res.tier] + '</div>' +
          '<p class="grade-eyebrow">' + esc(t.resultEyebrow) + ' · ' + esc(catUI.short) + '</p>' +
          '<h2 class="grade-title">' + esc(g.title) + '</h2>' +
          '<p class="grade-desc">' + esc(g.desc) + '</p>' +
        '</section>' +

        '<section class="score-card">' +
          '<div class="score-main">' +
            '<span>' + esc(t.totalScore) + '</span>' +
            '<strong>' + state.score + '</strong>' +
            '<em>/ ' + res.maxScore + '</em>' +
          '</div>' +
          '<div class="stat-grid">' +
            '<div class="stat"><span>' + esc(t.clean) + '</span><b>' + res.clean + ' / ' + res.total + '</b></div>' +
            '<div class="stat"><span>' + esc(t.bestCombo) + '</span><b>x ' + state.bestCombo + '</b></div>' +
            '<div class="stat"><span>' + esc(t.hintsUsed) + '</span><b>' + state.hintsUsed + '</b></div>' +
            '<div class="stat"><span>' + esc(t.rate) + '</span><b>' + Math.round(res.maxScore ? (state.score / res.maxScore) * 100 : 0) + '%</b></div>' +
          '</div>' +
        '</section>' +

        '<section class="review-card">' +
          reviewHtml + hintedHtml +
        '</section>' +

        '<div class="result-actions">' + actions + '</div>' +

        '<section class="promo" aria-label="' + esc(t.promoHead) + '">' +
          '<h3 class="promo-head">' + esc(t.promoHead) + '</h3>' +
          '<a class="promo-card promo-saju" data-link="saju" href="' + LINKS.saju + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="promo-ico" aria-hidden="true">🔮</span>' +
            '<span class="promo-body">' +
              '<span class="promo-badge">' + esc(t.sajuBadge) + '</span>' +
              '<strong class="promo-title">' + esc(t.sajuTitle) + '</strong>' +
              '<span class="promo-desc">' + esc(t.sajuDesc) + '</span>' +
              '<span class="promo-cta">' + esc(t.sajuCta) + ' <span aria-hidden="true">↗</span></span>' +
            '</span>' +
          '</a>' +
          '<a class="promo-card promo-job" data-link="job" href="' + LINKS.job + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="promo-ico" aria-hidden="true">📄</span>' +
            '<span class="promo-body">' +
              '<span class="promo-badge">' + esc(t.jobBadge) + '</span>' +
              '<strong class="promo-title">' + esc(t.jobTitle) + '</strong>' +
              '<span class="promo-desc">' + esc(t.jobDesc) + '</span>' +
              '<span class="promo-cta">' + esc(t.jobCta) + ' <span aria-hidden="true">↗</span></span>' +
            '</span>' +
          '</a>' +
        '</section>' +
      '</div>';
  }
  function reviewListBlock(title, list, count) {
    return '<h3 class="review-head">' + esc(title) + ' <span class="cnt">' + count + '</span></h3>' +
      '<ul class="review-list">' + list.map(reviewItemHtml).join("") + '</ul>';
  }

  function showResult() {
    state.screen = "result";
    state.current = null;
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
    var res = computeResult();
    sfx("win");
    if (res.tier >= 2) confettiBurst(window.innerWidth / 2, window.innerHeight * 0.28);
    if (res.tier >= 3) setTimeout(function () { confettiBurst(window.innerWidth * 0.3, window.innerHeight * 0.36); }, 280);
  }

  /* ---------------------------------------------------------------- routing */
  function goHome() {
    state.screen = "home";
    state.current = null;
    state.queue = [];
    state.results = [];
    state.score = 0; state.combo = 0; state.bestCombo = 0; state.hintsUsed = 0; state.idx = 0;
    state.busy = false;
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function setLang(lang) {
    if (LANGS.indexOf(lang) < 0) return;
    state.lang = lang;
    try { localStorage.setItem("hg_lang", lang); } catch (e) {}
    render();
  }

  function toggleSound() {
    state.soundOn = !state.soundOn;
    updateChrome();
    if (state.soundOn) sfx("tap");
  }

  function updateChrome() {
    var t = u();
    document.documentElement.lang = state.lang;
    document.body.className = "lang-" + state.lang + " screen-" + state.screen;
    document.title = (state.lang === "ko" ? "한글 놀이 · 그림 보고 한글 단어 맞추기" : "Hangul Play · " + t.brandSub) + " | WORLD PEOPLE 365";
    Array.prototype.forEach.call(document.querySelectorAll(".lang-btn"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-lang") === state.lang ? "true" : "false");
    });
    var sb = document.getElementById("soundBtn");
    if (sb) {
      sb.textContent = state.soundOn ? "🔊" : "🔇";
      sb.setAttribute("aria-pressed", state.soundOn ? "true" : "false");
      sb.setAttribute("aria-label", state.soundOn ? t.soundOff : t.soundOn);
      sb.title = state.soundOn ? t.soundOff : t.soundOn;
    }
    var brand = document.getElementById("brandBtn");
    if (brand) brand.setAttribute("aria-label", t.brandAria);
    var foot = document.getElementById("siteFoot");
    if (foot) foot.innerHTML = '<p>' + esc(t.footer) + '</p>';
  }

  function render() {
    updateChrome();
    screenHome.hidden = state.screen !== "home";
    screenPlay.hidden = state.screen !== "play";
    screenResult.hidden = state.screen !== "result";

    if (state.screen === "home") {
      screenPlay.innerHTML = ""; screenResult.innerHTML = "";
      renderHome();
    } else if (state.screen === "play") {
      screenResult.innerHTML = "";
      renderPlay();
      if (state.current && state.current.solved) renderWinOverlay(true);
    } else if (state.screen === "result") {
      screenPlay.innerHTML = "";
      renderResult();
    }
  }

  /* ------------------------------------------------------------------- init */
  function init() {
    screenHome = document.getElementById("screen-home");
    screenPlay = document.getElementById("screen-play");
    screenResult = document.getElementById("screen-result");
    siteFoot = document.getElementById("siteFoot");

    state.lang = detectLang();
    initFx();

    Array.prototype.forEach.call(document.querySelectorAll(".lang-btn"), function (b) {
      b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
    });
    document.getElementById("soundBtn").addEventListener("click", toggleSound);
    document.getElementById("brandBtn").addEventListener("click", goHome);

    screenPlay.addEventListener("click", function (e) {
      var tile = e.target.closest ? e.target.closest("[data-tile]") : null;
      if (tile) { onTile(Number(tile.getAttribute("data-tile"))); return; }
      var slot = e.target.closest ? e.target.closest("[data-slot]") : null;
      if (slot) { onSlot(Number(slot.getAttribute("data-slot"))); return; }
      var btn = e.target.closest ? e.target.closest("button") : null;
      if (!btn) return;
      if (btn.id === "hintBtn") useHint();
      else if (btn.id === "clearBtn") clearSelection();
      else if (btn.id === "backBtn") goHome();
      else if (btn.id === "nextBtn") nextQuestion();
    });

    screenResult.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("button") : null;
      if (!btn) return;
      if (btn.id === "retryWrongBtn") startWrongRound();
      else if (btn.id === "retrySameBtn") startCategory(state.cat);
      else if (btn.id === "goHomeBtn") goHome();
    });

    render();

    // 검수용 훅 (로컬 테스트 스크립트에서만 사용)
    window.__hg = {
      state: state,
      startCategory: startCategory,
      startWrongRound: startWrongRound,
      setLang: setLang,
      goHome: goHome,
      current: function () { return state.current; },
      wordById: function (id) { return WORD_BY_ID[id]; }
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
