/* The Big Fat Quiz 2026: the engine. One player, marked as they go.
   Questions live in questions.js. You shouldn't need to edit this file. */
(async function () {
  "use strict";

  /*@CRYPTO*/
  // AES-GCM, key from PBKDF2-SHA256 of the link code. Blob = base64(salt[16] | iv[12] | ciphertext).
  async function tcq_open(blob, token) {
    try {
      var bin = atob(blob), raw = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) raw[i] = bin.charCodeAt(i);
      var salt = raw.slice(0, 16), iv = raw.slice(16, 28), ct = raw.slice(28);
      var base = await crypto.subtle.importKey("raw", new TextEncoder().encode(token), "PBKDF2", false, ["deriveKey"]);
      var key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations:150000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      var obj = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv }, key, ct)));
      return obj && obj.v === 1 ? obj : null;
    } catch (e) { return null; }
  }
  /*@END*/

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  /* ───────── which version is this? ───────── */

  var DEVICE = "tcq.device";
  async function tryKey(k) {
    if (!k || !/^[a-z0-9]{8,64}$/.test(k) || !(window.crypto && crypto.subtle)) return null;
    var blobs = window.QUIZ_SEALED || [];
    for (var i = 0; i < blobs.length; i++) { var o = await tcq_open(blobs[i], k); if (o) return o; }
    return null;
  }
  var payload = null;
  var urlKey = new URLSearchParams(location.hash.replace(/^#/, "")).get("k");
  if (urlKey) {
    payload = await tryKey(urlKey);
    if (payload) store.set(DEVICE, urlKey);
    // take the code out of the address bar, so a shared link is the plain one
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
  }
  if (!payload) payload = await tryKey(store.get(DEVICE));
  var mode = payload ? payload.m : "public";

  var Q = window.QUIZ;
  var ROUNDS = Q.rounds.slice();
  var ENDING = Q.ending, BONUS = Q.bonus || null, REVEAL = null;
  if (payload) {
    ROUNDS[ROUNDS.length - 1] = payload.round;
    if (payload.ending) ENDING = payload.ending;
    if (payload.bonus) BONUS = payload.bonus;
    REVEAL = payload.reveal || null;
  }

  var KEY = "tcq.progress." + mode;
  var SOUND_KEY = "tcq.sound";

  var CARDS = ["#bcd3a3", "#f0c79a", "#eeb4ae", "#b7cee0", "#efd987", "#e9dcbd"];
  var SMALL_PRINT = [
    "Not transferable. Valid for one answer only.",
    "No conferring. You're on your own for this one.",
    "Issued subject to the conditions of the quizmaster.",
    "Please keep your ticket until the end of the line."
  ];
  var TICK = '<svg class="tick" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M14 52 C 22 58, 30 68, 38 84 C 52 52, 70 28, 94 8"/></svg>';
  var CROSS = '<svg class="cross" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M18 16 C 40 40, 62 62, 84 86"/><path pathLength="1" d="M84 14 C 62 38, 40 62, 16 84"/></svg>';

  var $ = function (s) { return document.querySelector(s); };
  var appEl = $("#app"), screenEl = $("#screen"), trayEl = $("#tray"), stripEl = $("#strip"), hostEl = $("#host");
  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ───────── state ───────── */

  var soundOn = store.get(SOUND_KEY) !== "0";
  var slides = [], TOTAL = 0;
  var state = load();
  function load() {
    try { var s = JSON.parse(store.get(KEY)); if (s && s.picks) return s; } catch (e) {}
    return { slide: 0, picks: {} };
  }
  function save() { store.set(KEY, JSON.stringify(state)); }
  function qid(ri, qi) { return ri + "." + qi; }
  function rightIndex(q) {
    for (var i = 0; i < q.options.length; i++) if (String(q.options[i]).trim().toLowerCase() === String(q.a).trim().toLowerCase()) return i;
    return -1;
  }
  function roundScore(ri) {
    var r = ROUNDS[ri], n = 0;
    r.questions.forEach(function (q, qi) { if (state.picks[qid(ri, qi)] === rightIndex(q)) n++; });
    return n;
  }
  function score() { var n = 0; for (var ri = 0; ri < ROUNDS.length; ri++) n += roundScore(ri); return n; }

  /* ───────── helpers ───────── */

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function shortName(r) { return r.short || String(r.title).replace(/^(the|a)\s+/i, ""); }
  function ticketDate() {
    var d = new Date(), m = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][d.getMonth()];
    return ("0" + d.getDate()).slice(-2) + " " + m + " " + String(d.getFullYear()).slice(-2);
  }
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  /* ───────── slides ───────── */

  function buildSlides() {
    var s = [{ type: "title" }], qn = 0;
    ROUNDS.forEach(function (r, ri) {
      s.push({ type: "round", r: r, ri: ri });
      r.questions.forEach(function (q, qi) { s.push({ type: "question", r: r, ri: ri, q: q, qi: qi, qn: ++qn }); });
      if (ri < ROUNDS.length - 1) s.push({ type: "scores", ri: ri });
    });
    s.push({ type: "final" });
    if (BONUS) s.push({ type: "bonus" });
    s.push({ type: "ending" });
    slides = s;
    TOTAL = qn;
    if (!(state.slide >= 0 && state.slide < slides.length)) state.slide = 0;
  }
  function answered(sl) { return sl.type === "question" && state.picks[qid(sl.ri, sl.qi)] != null; }

  /* ───────── split-flap boards ───────── */

  var FLAP_CHARS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'!?,.-:/";

  function flapRowHTML(cols) {
    var h = '<div class="frow">';
    for (var i = 0; i < cols; i++) h += '<span class="cell"><span class="c">&nbsp;</span></span>';
    return h + "</div>";
  }
  function fit(text, cols, align) {
    text = String(text).toUpperCase().slice(0, cols);
    var pad = cols - text.length;
    if (align === "centre") { var l = Math.floor(pad / 2); return new Array(l + 1).join(" ") + text + new Array(pad - l + 1).join(" "); }
    if (align === "right") return new Array(pad + 1).join(" ") + text;
    return text + new Array(pad + 1).join(" ");
  }
  // flip one row of cells to `text`, starting after `delay` ms.
  // Returns the time (ms from now) the row finishes: 0 if nothing moves.
  function flapTo(rowEl, text, delay, noisy) {
    if (!rowEl) return 0;
    var cells = rowEl.querySelectorAll(".cell");
    var longest = 0;
    text = fit(text, cells.length);
    for (var i = 0; i < cells.length; i++) {
      (function (cell, target, start) {
        var cur = cell.firstChild.textContent;
        if (cur === " ") cur = " ";
        if (reduceMotion || cur === target) { setCh(cell, target); return; }
        var steps = 4 + Math.floor(Math.random() * 7), stepMs = 55;
        longest = Math.max(longest, start + steps * stepMs);
        for (var s = 1; s <= steps; s++) {
          (function (s) {
            later(function () {
              setCh(cell, s === steps ? target : FLAP_CHARS[1 + Math.floor(Math.random() * (FLAP_CHARS.length - 1))]);
              cell.classList.remove("f"); void cell.offsetWidth; cell.classList.add("f");
            }, start + s * stepMs);
          })(s);
        }
      })(cells[i], text[i], delay + i * 22);
    }
    if (noisy !== false && longest) later(function () { clatter(longest - delay); }, delay);
    return longest;
  }
  function setCh(cell, ch) { cell.firstChild.textContent = ch === " " ? " " : ch; }

  /* ───────── scenery ───────── */

  // the route map along the top. On a phone the station names give way to one caption line.
  function routeHTML(current, cap) {
    var names = ROUNDS.map(shortName).concat(["Final score"]);
    var n = names.length - 1;
    var pct = function (i) { return (i / n) * 100; };
    return '<div class="route"><div class="line"><div class="track"></div><div class="done" style="width:' + pct(Math.max(0, current)) + '%"></div>' +
      names.map(function (nm, i) {
        var cls = i < current ? "past" : i === current ? "here" : "";
        return '<div class="stn ' + cls + '" style="left:' + pct(i) + '%"><div class="dot"></div><div class="nm">' + esc(nm) + "</div></div>";
      }).join("") + "</div>" + (cap ? '<div class="route-cap">' + esc(cap) + "</div>" : "") + "</div>";
  }
  function whereText(sl) {
    return sl.type === "question" ? "Round " + (sl.ri + 1) + " · " + "Question " + (sl.qi + 1) + " of " + sl.r.questions.length
      : sl.type === "round" ? "Round " + (sl.ri + 1) + " of " + ROUNDS.length
      : sl.type === "ending" ? "End of the line"
      : sl.type === "bonus" ? "Bonus ticket"
      : sl.type === "final" ? "Terminus" : "Between stations";
  }

  var LEAF = "M0,0 Q12,-4 18,-16 Q26,-8 40,-20 Q50,-10 62,-18 Q72,-8 84,-10 Q90,-4 100,0 Q90,4 84,10 Q72,8 62,18 Q50,10 40,20 Q26,8 18,16 Q12,4 0,0Z";
  var HOLLY = '<svg class="holly" viewBox="-110 -80 220 150" aria-hidden="true">' +
    '<g fill="#2f5a33" stroke="#1d3a21" stroke-width="3">' +
    '<path transform="rotate(200)" d="' + LEAF + '"/><path transform="rotate(-25)" d="' + LEAF + '"/><path transform="rotate(95) scale(.8)" d="' + LEAF + '"/>' +
    '</g><g stroke="#1d3a21" stroke-width="2" fill="none"><path transform="rotate(200)" d="M6,0H92"/><path transform="rotate(-25)" d="M6,0H92"/><path transform="rotate(95) scale(.8)" d="M6,0H92"/></g>' +
    '<g fill="#b3261e" stroke="#5c120e" stroke-width="2"><circle cx="-10" cy="-6" r="13"/><circle cx="12" cy="-10" r="13"/><circle cx="2" cy="12" r="13"/></g>' +
    '<g fill="#fff" opacity=".55"><circle cx="-14" cy="-11" r="3.5"/><circle cx="8" cy="-15" r="3.5"/><circle cx="-2" cy="7" r="3.5"/></g></svg>';

  // the canopy: a valance of pointed boards and warm festoon lights, redrawn to fit the screen
  var hung = 0;
  function hangFestoon() {
    var el = $("#festoon");
    if (!el) return;
    var W = document.documentElement.clientWidth || innerWidth;
    // aim for a canopy about 9% of the screen's height (58px on a phone held upright)
    var tall = W < 700 ? Math.max(40, Math.min(58, innerHeight * 0.07)) : Math.max(44, Math.min(84, innerHeight * 0.09));
    var swag = 240, n = Math.max(2, Math.round(100 * W / (swag * tall))), bulbs = 5, svg = "";
    if (n === hung) return;
    hung = n;
    var teeth = "";
    for (var t = 0; t < n * 8; t++) { var tx = t * 30; teeth += "M" + (tx + 2) + " 0H" + (tx + 28) + "V40L" + (tx + 15) + " 56L" + (tx + 2) + " 40Z"; }
    svg += '<path class="valance" d="' + teeth + '"/>';
    for (var i = 0; i < n; i++) {
      var x0 = i * swag, x1 = x0 + swag;
      svg += '<path d="M' + x0 + ',44 Q' + (x0 + swag / 2) + ',72 ' + x1 + ',44" />';
      for (var b = 1; b <= bulbs; b++) {
        var u = b / (bulbs + 1), x = x0 + swag * u, y = 44 + 2 * u * (1 - u) * 28;
        var cls = (i * bulbs + b) % 7 === 3 ? "bulb amber" : "bulb";
        var delay = ((i * 37 + b * 53) % 40) / 10;
        svg += '<g class="' + cls + '" style="animation-delay:-' + delay + 's"><circle class="glow" cx="' + x + '" cy="' + (y + 13) + '" r="28"/>' +
          '<circle class="glow" cx="' + x + '" cy="' + (y + 13) + '" r="15"/>' +
          '<rect class="cap" x="' + (x - 4) + '" y="' + (y - 1) + '" width="8" height="6"/>' +
          '<ellipse class="glass" cx="' + x + '" cy="' + (y + 13) + '" rx="7" ry="10"/></g>';
      }
    }
    el.innerHTML = '<svg viewBox="0 0 ' + n * swag + ' 100" preserveAspectRatio="xMidYMin meet" aria-hidden="true">' + svg + "</svg>";
  }

  /* ───────── rendering ───────── */

  function render() {
    clearTimers();
    hangFestoon();
    stopConfetti();
    appEl.classList.remove("hush", "lit");
    var sl = slides[state.slide];
    var html = "";

    if (sl.type === "title") {
      var started = Object.keys(state.picks).length > 0;
      html = '<div class="platform title">' +
        (Q.special ? '<div class="plate">' + (Q.specialCy ? esc(Q.specialCy) + " · " : "") + esc(Q.special) + "</div>" : "") +
        '<div class="nameboard">' + HOLLY + HOLLY.replace('class="holly"', 'class="holly r"') +
        (Q.showNameCy ? '<div class="cy">' + esc(Q.showNameCy) + "</div>" : "") +
        '<div class="en">' + esc(Q.showName) + "</div></div>" +
        '<div class="board flaps" style="--cols:' + TITLE_COLS + '"><div class="board-head"><span>' + esc(Q.boardHead) + '</span><span class="cy">' + esc(Q.boardHeadCy) + "</span></div>" +
        flapRowHTML(TITLE_COLS) + "</div>" +
        (Q.welcome ? '<p class="welcome">' + esc(Q.welcome) + "</p>" : "") +
        '<div class="actions">' +
        (started
          ? '<button type="button" class="btn" data-act="resume">Carry on</button><button type="button" class="btn quiet" data-act="restart">Start again</button>'
          : '<button type="button" class="btn" data-act="start">All aboard</button>') +
        "</div></div>";
    }

    else if (sl.type === "round") {
      html = '<div class="platform round">' +
        '<div class="plate">Rownd ' + (sl.ri + 1) + " · Round " + (sl.ri + 1) + "</div>" +
        '<div class="nameboard"><div class="en">' + esc(sl.r.title) + "</div></div>" +
        routeHTML(sl.ri, "") +
        '<div class="announce">' + (sl.r.subtitle ? "<b>" + esc(sl.r.subtitle) + ".</b> " : "") + esc(sl.r.rules || "") + "</div>" +
        "</div>";
    }

    else if (sl.type === "question") {
      html = routeHTML(sl.ri, whereText(sl)) + ticketHTML(sl);
    }

    else if (sl.type === "scores" || sl.type === "final") {
      var fin = sl.type === "final";
      var upto = fin ? ROUNDS.length - 1 : sl.ri;
      var nextR = !fin && ROUNDS[sl.ri + 1];
      var rows = "";
      for (var i = 0; i <= upto; i++) rows += flapRowHTML(SCORE_COLS);
      html = routeHTML(fin ? ROUNDS.length : sl.ri + 1, fin ? "Terminus" : "Your score so far") +
        '<div class="centre' + (fin ? " final" : "") + '"><div class="board flaps scoreboard" style="--cols:' + SCORE_COLS + '"><div class="board-head"><span>' + (fin ? "Final score" : "Your score") +
        '</span><span class="cy">' + (fin ? "Sgôr terfynol" : "after Round " + (sl.ri + 1)) + "</span></div>" + rows +
        '<div class="total">' + flapRowHTML(SCORE_COLS) + "</div></div>" +
        (fin ? '<div class="board-foot verdict">' + esc(verdict(score(), TOTAL)) + "</div>" : "") +
        (nextR ? '<div class="board-foot">Next stop: <b>' + esc(nextR.title) + "</b></div>" : "") +
        "</div>";
    }

    else if (sl.type === "bonus") {
      html = routeHTML(ROUNDS.length, "Bonus ticket") + bonusHTML(false);
    }

    else if (sl.type === "ending" && REVEAL) {
      html = revealHTML();
    }

    else if (sl.type === "ending") {
      html = routeHTML(ROUNDS.length, "End of the line") +
        '<div class="centre ending"><div class="board flaps" style="--cols:' + endCols() + '"><div class="board-head"><span>' + esc(ENDING.head) + '</span><span class="cy">' + esc(ENDING.headCy || "") + "</span></div>" +
        ENDING.lines.map(function () { return flapRowHTML(endCols()); }).join("") +
        '</div><div class="board-foot">' + esc(ENDING.foot || "") + "</div>" +
        (ENDING.announce ? '<div class="board-foot plain">' + esc(ENDING.announce) + "</div>" : "") + "</div>";
    }

    screenEl.innerHTML = html;
    renderTray(sl, false);
    renderStrip(sl);
    afterRender(sl);
    renderHost();
  }

  // boards are only as wide as their words, so the letters stay big on a phone
  var TITLE_COLS = 16, SCORE_COLS = 15;
  function endCols() {
    var n = 0;
    ENDING.lines.forEach(function (l) { n = Math.max(n, String(l).length); });
    return Math.max(12, n + 2);
  }

  function verdict(n, of) {
    var p = of ? n / of : 0;
    var line = p === 1 ? "Full marks. The Flying Scotsman would be proud."
      : p >= 0.8 ? "First class travel."
      : p >= 0.6 ? "Standard class. Perfectly respectable."
      : p >= 0.4 ? "Delayed, but you got there in the end."
      : "Rail replacement bus service. Better luck on quiz night.";
    return n + " out of " + of + ". " + line;
  }

  function afterRender(sl) {
    if (sl.type === "title") {
      flapTo(screenEl.querySelector(".frow"), fit(Q.flap || "", TITLE_COLS, "centre"), 400);
    } else if (sl.type === "round") {
      announceChime();
    } else if (sl.type === "scores" || sl.type === "final") {
      fillScores(sl);
    } else if (sl.type === "ending") {
      if (REVEAL) playReveal(); else playEnding();
    }
  }

  function ticketHTML(sl) {
    var q = sl.q, r = sl.r, picked = state.picks[qid(sl.ri, sl.qi)], right = rightIndex(q);
    var done = picked != null;
    var card = r.card || CARDS[sl.ri % CARDS.length];
    var short = q.options.every(function (o) { return String(o).length <= 11; });
    var opts = '<div class="opts' + (short ? " short" : "") + '">' + q.options.map(function (o, i) {
      var cls = "opt" + (i === right ? " right" : "") + (i === picked ? " picked" : "");
      return '<button type="button" class="' + cls + '" data-pick="' + i + '"' + (done ? " disabled" : "") + '><span class="l">' + "ABCD"[i] + '</span><span class="v">' + esc(o) + "</span>" +
        (i === right ? TICK : i === picked ? CROSS : "") + "</button>";
    }).join("") + "</div>";
    return '<div class="ticket-wrap q-wrap' + (done ? " answered" + (picked === right ? " got" : " missed") : "") + '">' +
      '<div class="ticket" style="--card:' + esc(card) + '">' +
      '<div class="tk-head"><span class="no">No. ' + ("000" + sl.qn).slice(-4) + "</span><span>" + esc(r.title) + '</span><span class="date">' + ticketDate() + "</span></div>" +
      '<div class="tk-q' + (String(q.q).length > 120 ? " long" : "") + '">' + esc(q.q) + "</div>" +
      opts +
      '<div class="tk-end"><div class="tk-foot' + (q.note ? " has-note" : "") + '">' + esc(SMALL_PRINT[sl.qn % SMALL_PRINT.length]) + "</div>" +
      (q.note ? '<div class="tk-note"><b>Guard\'s note:</b> ' + esc(q.note) + "</div>" : "") +
      '<div class="stamp"><div class="k">Inspected</div><div class="a">' + (picked === right ? "Correct" : "Not quite") + "</div></div></div>" +
      "</div>" +
      "</div>";
  }

  // the Welsh round's tickets, along the bottom of its questions and the last screen
  function renderTray(sl, animateLast) {
    var ri = ROUNDS.length - 1, r = ROUNDS[ri];
    var show = r.tray && ((sl.type === "question" && sl.ri === ri) || (sl.type === "ending" && !REVEAL));
    if (!show) { trayEl.hidden = true; return; }
    var upto = sl.type === "ending" ? r.questions.length : sl.qi + (answered(sl) ? 1 : 0);
    var stubs = [];
    for (var i = 0; i < upto; i++) {
      var q = r.questions[i], got = state.picks[qid(ri, i)] === rightIndex(q);
      var tilt = ((i * 37) % 7) - 3;
      stubs.push('<div class="stub' + (got ? " gold" : "") + (animateLast && i === upto - 1 ? " new" : "") + (got ? "" : " miss") + '" style="--tilt:' + tilt + 'deg"><div class="w">' + esc(q.a) + '</div><div class="e">' + esc(String(q.en || "").toLowerCase()) + "</div></div>");
    }
    trayEl.hidden = false;
    trayEl.classList.toggle("at-end", sl.type === "ending");
    trayEl.innerHTML = '<div class="lbl">' + esc(r.tray) + "</div>" + stubs.join("");
  }

  function renderStrip(sl) {
    var on = sl.type !== "title";
    stripEl.classList.toggle("hide", !on);
    if (!on) return;
    $("#where").textContent = whereText(sl);
    var go = $("#go");
    var last = state.slide === slides.length - 1;
    go.hidden = last;
    var b = state.bonus || {};
    go.disabled = (sl.type === "question" && !answered(sl)) || (sl.type === "bonus" && b.tr == null);
    go.textContent = sl.type === "question" ? (answered(sl) ? "Next" : "Pick an answer")
      : sl.type === "bonus" ? (b.tr != null ? "Next" : b.solved ? "Pick a meaning" : "Your move")
      : sl.type === "final" ? (BONUS ? "Bonus round" : "One more board") : "Next";
    $("#again").hidden = !last;
    var cells = stripEl.querySelectorAll(".sc .cell"), txt = fit(String(score()), 3, "right");
    for (var k = 0; k < cells.length; k++) setCh(cells[k], txt[k]);
    $("#of").textContent = "/ " + TOTAL;
  }

  function fillScores(sl) {
    var fin = sl.type === "final";
    var upto = fin ? ROUNDS.length - 1 : sl.ri;
    var rows = screenEl.querySelectorAll(".scoreboard > .frow");
    var t = 300;
    for (var i = 0; i <= upto; i++) {
      var r = ROUNDS[i];
      var line = fit(shortName(r), SCORE_COLS - 5) + fit(roundScore(i) + "/" + r.questions.length, 5, "right");
      t = Math.max(flapTo(rows[i], line, t, i === 0), t) - 300;
    }
    var tot = fit("TOTAL", SCORE_COLS - 5) + fit(score() + "/" + countUpTo(upto), 5, "right");
    var end = flapTo(screenEl.querySelector(".scoreboard .total .frow"), tot, t + 500, false);
    if (fin) later(function () { chime(); confetti(reduceMotion ? 60 : 200); }, Math.max(end, t + 500) + 300);
  }
  function countUpTo(ri) { var n = 0; for (var i = 0; i <= ri; i++) n += ROUNDS[i].questions.length; return n; }

  // the last board: the station chime, then the next service flaps up a line at a time
  function playEnding() {
    var rows = screenEl.querySelectorAll(".ending .frow");
    later(announceChime, 700);
    var t = 2400;
    ENDING.lines.forEach(function (line, i) {
      t = Math.max(flapTo(rows[i], fit(line, endCols(), "centre"), t, true), t) + 900;
    });
    later(function () {
      var e = screenEl.querySelector(".ending");
      if (e) e.classList.add("done");
      if (ENDING.announce) later(function () { chime(); confetti(reduceMotion ? 60 : 220); }, 1400);
    }, t);
  }

  /* ───────── the bonus puzzle: put the golden tickets in order, then say what it means ───────── */

  function norm(w) { return String(w).trim().toLowerCase(); }
  function bstate() {
    var N = BONUS.words.length;
    if (!state.bonus || !state.bonus.slots || state.bonus.slots.length !== N) {
      state.bonus = { slots: [], locked: [], tries: 0, solved: false, tr: null };
      for (var i = 0; i < N; i++) state.bonus.slots.push(null);
    }
    return state.bonus;
  }
  // the tickets, in the order they were collected (the round's question order)
  function bonusTickets() {
    var ri = ROUNDS.length - 1;
    return ROUNDS[ri].questions.map(function (q, i) {
      return { w: q.a, en: q.en || "", got: state.picks[qid(ri, i)] === rightIndex(q) };
    });
  }
  function slotRight(b, T, s) { return b.slots[s] != null && norm(T[b.slots[s]].w) === norm(BONUS.words[s]); }

  var bonusMsg = "", bonusIn = -1, bonusShake = false, bonusFlash = false;
  function bonusHTML(quiet) {
    var b = bstate(), T = bonusTickets(), placed = {};
    b.slots.forEach(function (t) { if (t != null) placed[t] = 1; });
    function stub(i, attrs, cls) {
      var gold = T[i].got || b.solved;
      return '<button type="button" class="stub tk' + (gold ? " gold" : "") + cls + '" ' + attrs + '><span class="w">' + esc(T[i].w) +
        '</span><span class="e">' + esc(T[i].en.toLowerCase()) + "</span></button>";
    }
    var rail = b.slots.map(function (t, s) {
      if (t == null) return '<span class="slot" aria-hidden="true"></span>';
      var lock = b.solved || b.locked.indexOf(s) >= 0;
      return stub(t, (lock ? 'disabled aria-disabled="true"' : 'data-unplace="' + s + '" aria-label="Take back ' + esc(T[t].w) + '"') + ' style="--i:' + s + '"',
        (lock ? " locked" : "") + (s === bonusIn ? " in" : ""));
    }).join("");
    var pool = T.map(function (t, i) { return placed[i] ? "" : stub(i, 'data-place="' + i + '"', ""); }).join("");
    var tr = "";
    if (b.solved) {
      var right = rightIndex(BONUS), done = b.tr != null;
      tr = '<div class="ticket tr-ticket' + (done ? " answered" + (b.tr === right ? " got" : " missed") : "") + '" style="--card:#e9dcbd">' +
        '<div class="tk-head"><span>' + esc(BONUS.trHead || "") + '</span><span class="date">' + esc(BONUS.trHeadCy || "") + "</span></div>" +
        '<div class="tk-q">' + esc(BONUS.askEn) + "</div>" +
        '<div class="opts">' + BONUS.options.map(function (o, i) {
          var cls = "opt" + (i === right ? " right" : "") + (i === b.tr ? " picked" : "");
          return '<button type="button" class="' + cls + '" data-tr="' + i + '"' + (done ? " disabled" : "") + '><span class="l">' + "ABCD"[i] + '</span><span class="v">' + esc(o) + "</span>" +
            (done && i === right ? TICK : done && i === b.tr ? CROSS : "") + "</button>";
        }).join("") + "</div></div>";
    }
    var msg = bonusMsg || (b.solved ? (b.tr != null && b.tr !== rightIndex(BONUS) ? BONUS.missed : BONUS.solved) : "");
    var cls = "bonus" + (b.solved ? " solved" : "") + (quiet ? " just" : "") + (bonusFlash ? " flash" : "") + (b.tr != null && !quiet ? " sinking sunk dawn" : "");
    return '<div class="' + cls + '">' +
      '<div class="bonus-head"><span>' + esc(BONUS.head) + '</span><span class="cy">' + esc(BONUS.headCy || "") + "</span></div>" +
      '<div class="bonus-title">' + esc(BONUS.title) + "</div>" +
      '<p class="bonus-ask">' + esc(BONUS.ask) + "</p>" +
      '<div class="rail' + (bonusShake ? " shake" : "") + '" aria-label="Your sentence">' + rail + "</div>" +
      '<div class="sink"><span>' + esc(BONUS.a) + "</span></div>" +
      '<p class="bonus-msg" aria-live="polite">' + esc(msg) + "</p>" +
      (pool ? '<div class="pool" aria-label="Your tickets">' + pool + "</div>" : "") +
      (!b.solved && b.tries >= 2 ? '<button type="button" class="btn quiet showme" data-act="showme">Show me</button>' : "") +
      tr + "</div>";
  }
  function refreshBonus() {
    var el = screenEl.querySelector(".bonus");
    if (!el) return;
    var tmp = document.createElement("div");
    tmp.innerHTML = bonusHTML(true);
    el.parentNode.replaceChild(tmp.firstChild, el);
    bonusIn = -1; bonusShake = false; bonusFlash = false;
    renderStrip(slides[state.slide]);
  }
  function bonusPlace(i) {
    var b = bstate();
    if (b.solved) return;
    var s = b.slots.indexOf(null);
    if (s < 0 || b.slots.indexOf(i) >= 0) return;
    b.slots[s] = i; save();
    punch();
    bonusMsg = ""; bonusIn = s;
    refreshBonus();
    if (b.slots.indexOf(null) < 0) later(bonusCheck, 500);
  }
  function bonusUnplace(s) {
    var b = bstate();
    if (b.solved || b.locked.indexOf(s) >= 0 || b.slots[s] == null) return;
    b.slots[s] = null; save();
    bonusMsg = "";
    refreshBonus();
  }
  function bonusCheck() {
    var b = bstate(), T = bonusTickets(), ok = true;
    for (var s = 0; s < b.slots.length; s++) if (!slotRight(b, T, s)) ok = false;
    if (ok) { bonusSolve(); return; }
    // keep the ones in the right place, hand the rest back
    b.tries++;
    for (s = 0; s < b.slots.length; s++) {
      if (slotRight(b, T, s)) { if (b.locked.indexOf(s) < 0) b.locked.push(s); }
      else b.slots[s] = null;
    }
    save();
    thud();
    bonusMsg = BONUS.hints[Math.min(b.tries, BONUS.hints.length) - 1] || "";
    bonusShake = true;
    refreshBonus();
  }
  function bonusShowMe() {
    var b = bstate(), T = bonusTickets(), used = {};
    b.slots = BONUS.words.map(function (w) {
      for (var i = 0; i < T.length; i++) if (!used[i] && norm(T[i].w) === norm(w)) { used[i] = 1; return i; }
      return null;
    });
    bonusSolve();
  }
  function bonusSolve() {
    var b = bstate();
    b.solved = true; save();
    bonusMsg = ""; bonusFlash = true;
    chime();
    refreshBonus();
    later(function () {
      var t = screenEl.querySelector(".tr-ticket");
      if (t) t.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    }, 1300);
  }
  function bonusTranslate(i) {
    var b = bstate();
    if (!b.solved || b.tr != null) return;
    b.tr = i; save();
    var right = i === rightIndex(BONUS);
    if (right) punch(); else thud();
    bonusMsg = "";
    refreshBonus();
    later(sink, right ? 1100 : 2600);
  }
  // the moment: everything but the sentence falls away, the lights dim, and the meaning arrives on its own
  function sink() {
    var el = screenEl.querySelector(".bonus");
    if (!el) return;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    el.classList.add("sinking");
    if (REVEAL) appEl.classList.add("hush");
    later(function () { el.classList.add("sunk"); }, 1200);
    later(function () { el.classList.add("dawn"); }, 2400);
    later(function () { if (slides[state.slide].type === "bonus") go(state.slide + 1); }, REVEAL ? 9000 : 6000);
  }

  /* ───────── the reveal (Dad's link only: every word of it comes from the sealed file) ───────── */

  function revealCols() {
    var n = 0;
    REVEAL.lines.forEach(function (l) { n = Math.max(n, String(l).length); });
    return Math.max(12, n + 2);
  }
  function revealHTML() {
    var R = REVEAL, k = R.ticket, cols = revealCols();
    return '<div class="reveal">' +
      '<div class="board flaps" style="--cols:' + cols + '"><div class="board-head"><span>' + esc(R.head) + '</span><span class="cy">' + esc(R.headCy || "") + "</span></div>" +
      R.lines.map(function () { return flapRowHTML(cols); }).join("") + "</div>" +
      '<div class="rv-sub">' + esc(R.sub || "") + "</div>" +
      '<div class="gold-ticket"><div class="gk"><span>' + esc(k.kicker) + "</span><span>" + esc(k.no || "") + "</span></div>" +
      '<div class="gt">' + esc(k.title) + "</div>" +
      "<dl>" + k.rows.map(function (r) { return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>" +
      '<div class="gfoot"><span>' + esc(k.foot || "") + '</span><div class="gstamp"><span class="k">' + esc(k.stamp[0]) + '</span><span class="a">' + esc(k.stamp[1]) + "</span></div></div></div>" +
      '<div class="rv-after">' + R.after.map(function (p, i) { return '<p' + (i === 0 ? ' class="big"' : "") + ">" + esc(p) + "</p>"; }).join("") + "</div>" +
      "</div>";
  }
  function playReveal() {
    var el = screenEl.querySelector(".reveal");
    if (!el) return;
    appEl.classList.add("lit");
    stripEl.classList.add("hide");
    var cols = revealCols(), rows = el.querySelectorAll(".board .frow");
    function on(node, fn) { if (!node) return; node.classList.add("on"); node.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" }); if (fn) fn(); }
    later(announceChime, 600);
    var t = 2600;
    REVEAL.lines.forEach(function (line, i) { t = Math.max(flapTo(rows[i], fit(line, cols, "centre"), t, true), t) + 800; });
    later(function () { on(el.querySelector(".rv-sub")); }, t + 300);
    later(function () { on(el.querySelector(".gold-ticket"), punch); }, t + 1900);
    later(function () { on(el.querySelector(".gstamp"), thud); }, t + 3300);
    later(function () { chime(); confetti(reduceMotion ? 60 : 280); }, t + 3700);
    var after = el.querySelectorAll(".rv-after p"), at = t + 5200;
    for (var i = 0; i < after.length; i++) (function (p, ms) { later(function () { on(p); }, ms); })(after[i], at + i * 2300);
    later(function () { el.classList.add("done"); stripEl.classList.remove("hide"); }, at + after.length * 2300);
  }

  /* ───────── answering and moving ───────── */

  function pick(i) {
    var sl = slides[state.slide];
    if (sl.type !== "question" || answered(sl) || i < 0 || i >= sl.q.options.length) return;
    state.picks[qid(sl.ri, sl.qi)] = i;
    save();
    var got = i === rightIndex(sl.q);
    // redraw the question in its answered state, without re-issuing the ticket
    var wrap = screenEl.querySelector(".q-wrap");
    var tmp = document.createElement("div");
    tmp.innerHTML = ticketHTML(sl);
    var fresh = tmp.firstChild;
    fresh.classList.add("just");
    wrap.parentNode.replaceChild(fresh, wrap);
    if (got) punch(); else thud();
    renderTray(sl, true);
    renderStrip(sl);
    var row = stripEl.querySelector(".sc .frow");
    flapTo(row, fit(String(score()), 3, "right"), 0, false);
    renderHost();
    later(function () {
      $("#go").focus({ preventScroll: true });
      var note = fresh.querySelector(".tk-end, .sign-note");
      if (note) note.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    }, 450);
  }

  function go(i) {
    state.slide = Math.max(0, Math.min(slides.length - 1, i));
    save();
    render();
    window.scrollTo(0, 0);
  }
  function next() {
    var sl = slides[state.slide];
    if (sl.type === "question" && !answered(sl)) return;
    if (sl.type === "title") { resume(); return; }
    if (state.slide < slides.length - 1) go(state.slide + 1);
  }
  function prev() { if (state.slide > 0) go(state.slide - 1); }
  // carry on from the first question not yet answered
  function resume() {
    for (var i = 1; i < slides.length; i++) {
      if (slides[i].type === "question" && !answered(slides[i])) {
        var j = i;
        if (slides[i - 1].type === "round") j = i - 1;
        go(j); return;
      }
    }
    go(BONUS && !(state.bonus && state.bonus.tr != null) ? slides.length - 2 : slides.length - 1);
  }
  function restart() {
    if (!confirm("Start again from the beginning? Your answers so far will be cleared.")) return;
    state = { slide: 0, picks: {} };
    save();
    go(1);
  }

  /* ───────── sound (made in sounds.js, no audio files) ───────── */

  var actx = null, master = null;
  function ac() {
    if (!soundOn) return null;
    if (!actx) {
      try {
        actx = new (window.AudioContext || window.webkitAudioContext)();
        master = actx.createDynamicsCompressor();     // a gentle limiter so stacked sounds never clip
        master.threshold.value = -6; master.knee.value = 6; master.ratio.value = 8;
        master.attack.value = 0.003; master.release.value = 0.2;
        master.connect(actx.destination);
      } catch (e) { return null; }
    }
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  function play(name, extra) {
    var c = ac(), S = window.YIQSound;
    if (!c || !S || !S[name]) return;
    S[name](c, master, c.currentTime + 0.01, extra);
  }
  function clatter(ms) { play("clatter", ms); }
  function punch() { play("punch"); }
  function thud() { play("thud"); }
  function announceChime() { play("announce"); }
  function chime() { play("chime"); }
  function setSound(on) {
    soundOn = on;
    store.set(SOUND_KEY, on ? "1" : "0");
    var b = $("#snd");
    b.textContent = on ? "Sound on" : "Sound off";
    b.setAttribute("aria-pressed", on ? "true" : "false");
  }

  /* ───────── confetti: punched ticket chads ───────── */

  var cv = $("#confetti"), cx = cv.getContext("2d"), parts = [], raf = 0;
  var CHAD = CARDS.concat(["#f1e6cc", "#b3261e"]);
  function sizeCanvas() {
    var dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function confetti(n) {
    sizeCanvas();
    var W = innerWidth, H = innerHeight, k = Math.max(0.6, W / 1920), r = Math.random;
    parts = [];
    for (var i = 0; i < n; i++) {
      parts.push({
        x: r() * W, y: -20 - r() * H * (i < n * 0.5 ? 0.25 : 0.9),
        s: (8 + r() * 9) * k, vy: (1.6 + r() * 2) * k, vx: (r() - 0.5) * 0.8 * k,
        rot: r() * 6.28, vr: -0.08 + r() * 0.16, sw: r() * 6.28, sws: 0.01 + r() * 0.03,
        c: CHAD[(r() * CHAD.length) | 0], round: r() < 0.65
      });
    }
    cancelAnimationFrame(raf);
    (function tick() {
      cx.clearRect(0, 0, W, H);
      var alive = 0;
      parts.forEach(function (p) {
        p.sw += p.sws; p.x += p.vx + Math.sin(p.sw) * 0.7 * k; p.y += p.vy; p.rot += p.vr;
        if (p.y > H + 30) return;
        alive++;
        if (p.y < -30) return;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.scale(1, Math.abs(Math.cos(p.rot * 1.3)) * 0.8 + 0.2);
        cx.fillStyle = p.c;
        if (p.round) { cx.beginPath(); cx.arc(0, 0, p.s / 2, 0, 6.28); cx.fill(); }
        else cx.fillRect(-p.s * 0.7, -p.s * 0.35, p.s * 1.4, p.s * 0.7);
        cx.restore();
      });
      if (alive) raf = requestAnimationFrame(tick); else cx.clearRect(0, 0, W, H);
    })();
  }
  function stopConfetti() { cancelAnimationFrame(raf); parts = []; cx.clearRect(0, 0, cv.width, cv.height); }

  /* ───────── preview tools (Andy & Izzy's link only) ───────── */

  function renderHost() {
    if (mode !== "preview" || hostEl.hidden) return;
    var sl = slides[state.slide];
    var jumps = slides.map(function (s, i) { return s.type === "round" ? '<button type="button" data-jump="' + i + '">R' + (s.ri + 1) + "</button>" : ""; }).join("");
    hostEl.innerHTML =
      '<button type="button" class="close" data-host="close">Close</button>' +
      "<h3>Preview tools</h3>" +
      '<p class="muted">Preview link: progress is kept apart from any other link. Only this link shows this panel.</p>' +
      '<div class="muted">Slide ' + (state.slide + 1) + " of " + slides.length + (sl.type === "question" ? " · answer: <b>" + esc(sl.q.a) + "</b>" : "") + "</div>" +
      "<h3>Jump to</h3>" +
      '<div class="btns"><button type="button" data-jump="0">Title</button>' + jumps +
      '<button type="button" data-jump="' + slides.findIndex(function (x) { return x.type === "final"; }) + '">Final score</button>' +
      (BONUS ? '<button type="button" data-jump="' + (slides.length - 2) + '">Bonus</button>' : "") +
      '<button type="button" data-jump="' + (slides.length - 1) + '">Ending</button></div>' +
      "<h3>Answers</h3>" +
      '<div class="btns"><button type="button" data-host="fill">Answer everything (mostly right)</button><button type="button" data-host="reset">Clear all answers</button>' +
      (BONUS ? '<button type="button" data-host="unbonus">Reset the bonus</button>' : "") + "</div>";
  }
  hostEl.addEventListener("click", function (e) {
    var b = e.target.closest("[data-host],[data-jump]");
    if (!b) return;
    if (b.dataset.jump != null) { go(+b.dataset.jump); return; }
    var a = b.dataset.host;
    if (a === "close") toggleHost(false);
    else if (a === "reset") { state = { slide: state.slide, picks: {} }; save(); render(); }
    else if (a === "unbonus") { delete state.bonus; save(); render(); }
    else if (a === "fill") {
      slides.forEach(function (s) {
        if (s.type === "question") { var r = rightIndex(s.q); state.picks[qid(s.ri, s.qi)] = s.qn % 5 === 0 ? (r + 1) % s.q.options.length : r; }
      });
      save(); render();
    }
  });
  function toggleHost(on) {
    if (mode !== "preview") return;
    hostEl.hidden = on == null ? !hostEl.hidden : !on;
    renderHost();
  }

  /* ───────── input ───────── */

  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    ac(); // browsers only allow sound after a key press or click
    var k = e.key;
    var n = "1234".indexOf(k), l = "abcd".indexOf(k.toLowerCase());
    if (n >= 0 || (l >= 0 && k.length === 1)) { pick(n >= 0 ? n : l); e.preventDefault(); return; }
    switch (k) {
      case "ArrowRight": case "Enter": case " ": case "PageDown":
        if (e.target.closest && e.target.closest("button") && k !== "ArrowRight") return; // let the button handle it
        next(); break;
      case "ArrowLeft": case "PageUp": prev(); break;
      case "h": case "H": toggleHost(); break;
      case "Escape": toggleHost(false); break;
      default: return;
    }
    e.preventDefault();
  });

  appEl.addEventListener("click", function (e) {
    ac();
    var b = e.target.closest("[data-pick],[data-act],[data-place],[data-unplace],[data-tr]");
    if (!b || b.disabled) return;
    if (b.dataset.pick != null) { pick(+b.dataset.pick); return; }
    if (b.dataset.place != null) { bonusPlace(+b.dataset.place); return; }
    if (b.dataset.unplace != null) { bonusUnplace(+b.dataset.unplace); return; }
    if (b.dataset.tr != null) { bonusTranslate(+b.dataset.tr); return; }
    var a = b.dataset.act;
    if (a === "start") go(1);
    else if (a === "resume") resume();
    else if (a === "restart") restart();
    else if (a === "next") next();
    else if (a === "back") prev();
    else if (a === "again") restart();
    else if (a === "showme") bonusShowMe();
  });
  $("#snd").addEventListener("click", function () { setSound(!soundOn); ac(); });

  var resizing = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizing);
    resizing = setTimeout(function () { hangFestoon(); if (parts.length) sizeCanvas(); }, 120);
  });

  /* ───────── start ───────── */

  buildSlides();
  hangFestoon();
  setSound(soundOn);
  if (mode === "preview") {
    // a tappable badge, since phones have no H key
    var tools = document.createElement("button");
    tools.type = "button"; tools.id = "tools"; tools.textContent = "Preview · tools";
    tools.addEventListener("click", function () { toggleHost(); });
    document.body.appendChild(tools);
  }
  render();

  // for testing from the browser console
  window.TCQ = { go: go, next: next, prev: prev, pick: pick, mode: function () { return mode; }, slides: function () { return slides; }, state: function () { return state; } };
})();
