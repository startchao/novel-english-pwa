"use strict";
(function () {
  /* ---------- 常數 ---------- */
  var LS_KEY = "novel-reader-share-v1"; // 沿用舊版，孩子原本的進度不會不見
  var LEVELS = [
    { n: 1, name: "L1 入門", note: "國一上・短句、每課約 250 字" },
    { n: 2, name: "L2 基礎", note: "國一下・英檢初級" },
    { n: 3, name: "L3 進階", note: "國二到國三" },
    { n: 4, name: "L4 中級", note: "高一・英檢中級" },
    { n: 5, name: "L5 中高級", note: "高二以上・多益閱讀" }
  ];
  var SRS_DAYS = [1, 3, 7, 14, 30]; // 記得了就把間隔往後推
  var TABS = [
    { id: "words", label: "單字" },
    { id: "sentences", label: "重點句" },
    { id: "story", label: "閱讀長文" },
    { id: "cards", label: "單字卡" },
    { id: "quiz", label: "小測驗" }
  ];
  var TYPE_LABELS = { meaning: "認字", listen: "聽音選字", cloze: "克漏字", reading: "閱讀理解", infer: "推論", guess: "猜字義", main: "主旨", order: "排序" };
  var SPEAKER_SVG =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var SPEAKER_SVG_SM = SPEAKER_SVG.replace('width="20" height="20"', 'width="18" height="18"');
  var WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

  /* ---------- 資料 ---------- */
  var CATALOG = [];
  var BOOKS = {};
  var LEGACY = {};

  /* ---------- 儲存 ---------- */
  function emptyStore() { return { words: {}, quizzes: {}, srs: {}, days: {}, readLessons: {} }; }
  function loadStore() {
    var s = emptyStore();
    try {
      var raw = window.localStorage.getItem(LS_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === "object") {
          Object.keys(s).forEach(function (k) { if (p[k] && typeof p[k] === "object") s[k] = p[k]; });
        }
      }
    } catch (e) {}
    return s;
  }
  var store = loadStore();
  function saveStore() { try { window.localStorage.setItem(LS_KEY, JSON.stringify(store)); } catch (e) {} }

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayStr(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today() { return dayStr(new Date()); }
  function addDays(str, n) {
    var p = str.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() + n);
    return dayStr(d);
  }
  function dayRec(str) {
    if (!store.days[str]) store.days[str] = { read: 0, lessons: 0, reviews: 0, quizzes: 0 };
    return store.days[str];
  }
  function goalMet(str) { var r = store.days[str]; return !!(r && r.lessons > 0); }
  function streak() {
    var d = today();
    if (!goalMet(d)) d = addDays(d, -1);
    var n = 0;
    while (goalMet(d)) { n++; d = addDays(d, -1); }
    return n;
  }
  function totalRead() {
    var t = 0;
    Object.keys(store.days).forEach(function (k) { t += store.days[k].read || 0; });
    return t;
  }

  function wordKey(book, lesson, word) { return book + ":" + lesson + ":" + word; }
  function quizKey(book, lesson) { return book + ":" + lesson; }

  /* 生詞本：每個字存一份自己的資料，複習時不用再查書 */
  function srsAdd(key, data) {
    if (!store.srs[key]) store.srs[key] = { en: data.en, zh: data.zh, ipa: data.ipa || "", ex: data.exEn || "", step: 0, due: today() };
  }
  function srsRemove(key) { delete store.srs[key]; }
  function srsDue() {
    var t = today();
    return Object.keys(store.srs).filter(function (k) { return store.srs[k].due <= t; });
  }
  // 舊版標「需要複習」的字，第一次打開新版時放進生詞本
  function migrateReview() {
    var changed = false;
    Object.keys(store.words).forEach(function (k) {
      if (store.words[k] !== "review" || store.srs[k]) return;
      var parts = k.split(":");
      var b = BOOKS[parts[0]];
      var l = b ? findLesson(b, +parts[1]) : null;
      // 舊版兩本書已下架，單字資料留在 legacy-words.json
      var list = l ? l.words : ((LEGACY[parts[0]] || {})[parts[1]] || []);
      var w = parts.slice(2).join(":");
      list.forEach(function (wd) { if (wd.en === w) { srsAdd(k, wd); changed = true; } });
    });
    if (changed) saveStore();
  }

  function toggleWordStatus(wd, target) {
    var k = wordKey(bookId, lessonN, wd.en);
    if (store.words[k] === target) {
      delete store.words[k];
      if (target === "review") srsRemove(k);
    } else {
      store.words[k] = target;
      if (target === "review") srsAdd(k, wd);
      else srsRemove(k);
    }
    saveStore();
  }
  function recordQuiz(score, total) {
    var k = quizKey(bookId, lessonN);
    var prev = store.quizzes[k];
    store.quizzes[k] = {
      bestScore: prev ? Math.max(prev.bestScore, score) : score,
      total: total,
      attempts: (prev ? prev.attempts : 0) + 1,
      lastScore: score
    };
    dayRec(today()).quizzes++;
    saveStore();
  }

  /* ---------- 狀態 ---------- */
  var view = "home"; // home | book | lesson | review | progress
  var bookId = null;
  var lessonN = null;
  var tab = "words";
  var hideZh = false;
  var peeked = {};
  var showZh = true;
  var cardIndex = 0;
  var cardFlipped = false;
  var selected = null; // { wd, key, gloss }
  var qPhase = "intro";
  var qList = [];
  var qIndex = 0;
  var qPicked = null;
  var qScore = 0;
  var autoSpokeKey = "";
  var SPEAKS = [];
  var rvList = [];
  var rvIndex = 0;
  var rvFlipped = false;
  var rvDone = 0;
  var ioMsg = "";

  function book() { return BOOKS[bookId]; }
  function findLesson(b, n) {
    for (var i = 0; i < b.lessons.length; i++) if (b.lessons[i].n === n) return b.lessons[i];
    return null;
  }
  function lesson() { return bookId && lessonN != null ? findLesson(book(), lessonN) : null; }

  function speak(text) {
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function speakBtn(text, label, small) {
    var i = SPEAKS.push(text) - 1;
    return '<button type="button" class="speak-btn' + (small ? " small" : "") + '" data-action="speak" data-i="' + i +
      '" aria-label="' + esc(label) + '">' + SPEAKER_SVG + "</button>";
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function statusButtons(wd) {
    var cur = store.words[wordKey(bookId, lessonN, wd.en)];
    return '<div class="status-row">' +
      '<button type="button" class="status-btn' + (cur === "learned" ? " on-learned" : "") +
      '" data-action="status" data-word="' + esc(wd.en) + '" data-target="learned" aria-pressed="' + (cur === "learned") + '">✓ 已學會</button>' +
      '<button type="button" class="status-btn' + (cur === "review" ? " on-review" : "") +
      '" data-action="status" data-word="' + esc(wd.en) + '" data-target="review" aria-pressed="' + (cur === "review") + '">↻ 放進生詞本</button>' +
      "</div>";
  }

  /* ---------- 統計 ---------- */
  function bookStats(b) {
    var totalWords = 0, learned = 0, passed = 0;
    b.lessons.forEach(function (l) {
      totalWords += l.words.length;
      l.words.forEach(function (wd) { if (store.words[wordKey(b.id, l.n, wd.en)] === "learned") learned++; });
      if (lessonPassed(b, l)) passed++;
    });
    return { totalWords: totalWords, learned: learned, passed: passed };
  }
  function lessonPassed(b, l) {
    var qz = store.quizzes[quizKey(b.id, l.n)];
    return !!(qz && qz.total > 0 && qz.bestScore / qz.total >= b.passLine);
  }
  // 推薦下一本：最低等級裡還沒讀完的書
  function recommendedId() {
    var sorted = CATALOG.slice().sort(function (a, b) { return a.level - b.level; });
    // 舊版選過高中線的孩子，從 L3 開始推薦
    var minLevel = 0;
    try { if (localStorage.getItem("reader-track") === "senior") minLevel = 3; } catch (e) {}
    if (minLevel) sorted = sorted.filter(function (c) { return c.level >= minLevel; }).concat(sorted.filter(function (c) { return c.level < minLevel; }));
    for (var i = 0; i < sorted.length; i++) {
      var b = BOOKS[sorted[i].id];
      if (!b) continue;
      var st = bookStats(b);
      if (st.passed < b.lessons.length) return b.id;
    }
    return null;
  }

  /* ---------- 首頁：今天＋書架 ---------- */
  function renderHome() {
    var html = '<div class="top-bar"><h1 class="font-display">英文閱讀書架</h1>' +
      '<button type="button" class="icon-btn" data-action="progress">進度備份</button></div>';
    var t = today();
    var rec = store.days[t] || { read: 0, lessons: 0 };
    var met = goalMet(t);
    html += '<section class="today"><h2 class="font-display">今天的目標：讀完 1 篇長文</h2>' +
      '<p class="goal' + (met ? " done" : "") + '">' + (met ? "今天完成了，做得好！" : "讀完長文後，按文章最下面的「我讀完了」。") + "</p>" +
      '<div class="stats">' +
      '<div class="stat"><p class="num font-display">' + streak() + '</p><p class="lbl">連續天數</p></div>' +
      '<div class="stat"><p class="num font-display">' + (rec.read || 0) + '</p><p class="lbl">今天讀了幾字</p></div>' +
      '<div class="stat"><p class="num font-display">' + totalRead() + '</p><p class="lbl">總共讀了幾字</p></div></div>';
    html += '<div class="week" aria-label="最近 7 天">';
    for (var i = 6; i >= 0; i--) {
      var d = addDays(t, -i);
      var p = d.split("-");
      var wd = new Date(+p[0], +p[1] - 1, +p[2]).getDay();
      html += '<div><p class="d">' + WEEKDAYS[wd] + '</p><p class="dot' + (goalMet(d) ? " on" : "") + (i === 0 ? " today-ring" : "") + '">' + (goalMet(d) ? "✓" : "") + "</p></div>";
    }
    html += "</div></section>";
    var due = srsDue().length;
    var all = Object.keys(store.srs).length;
    html += '<button type="button" class="review-card" data-action="review"><span class="n font-display">' + due + "</span>" +
      '<span class="t">生詞本：今天要複習的字<small>' + (all ? "生詞本共 " + all + " 個字" : "在單字頁按「放進生詞本」，字就會出現在這裡") + "</small></span><span>→</span></button>";

    var recId = recommendedId();
    LEVELS.forEach(function (lv) {
      var books = CATALOG.filter(function (c) { return c.level === lv.n; });
      html += '<div class="level-head"><h2 class="font-display">' + lv.name + "</h2><span>" + esc(lv.note) + "</span></div>";
      if (!books.length) { html += '<p class="empty-level">新故事準備中</p>'; return; }
      html += '<div class="book-list">';
      books.forEach(function (c) {
        var b = BOOKS[c.id];
        if (!b) {
          html += '<button type="button" class="book-btn" data-action="retry-books"><span class="book-main"><span class="t font-display">這本書沒有載入成功</span>' +
            '<span class="z">可能是網路不穩，點這裡重新載入</span></span></button>';
          return;
        }
        var st = bookStats(b);
        var pct = b.lessons.length ? (st.passed / b.lessons.length) * 100 : 0;
        html += '<button type="button" class="book-btn" data-action="open-book" data-book="' + esc(b.id) + '">' +
          thumb(b) +
          '<span class="book-main"><span class="t font-display">' + esc(b.title) +
          (b.id === recId ? '<span class="tag rec">推薦</span>' : "") +
          "</span>" +
          '<span class="z">' + esc(b.titleZh) + "・" + b.lessons.length + " 課・達標 " + st.passed + "</span>" +
          '<span class="bar"><i style="width:' + pct + '%"></i></span></span></button>';
      });
      html += "</div>";
    });
    html += '<section class="tip-card"><h2 class="font-display">把這個網站加到手機主畫面</h2>' +
      "<p>iPhone：用 Safari 開啟，點「分享」，選「加入主畫面」。<br />Android：用 Chrome 開啟，點右上角「⋮」，選「加到主畫面」。</p></section>";
    return html;
  }
  function thumb(b) {
    if (b.cover) return '<img class="book-thumb" src="' + esc(b.cover) + '" alt="" />';
    return '<span class="book-thumb font-display" style="background:' + esc(b.accent) + '">L' + b.level + "</span>";
  }

  /* ---------- 書本頁 ---------- */
  function renderBook() {
    var b = book();
    var st = bookStats(b);
    var html = '<div class="lesson-head"><button type="button" class="back-btn" data-action="home">← 書架</button></div>';
    html += '<section class="hero">' +
      (b.cover ? '<img src="' + esc(b.cover) + '" alt="" />' : '<div class="cover-fill font-display" style="background:' + esc(b.accent) + '">L' + b.level + "</div>") +
      '<div class="hero-body"><h1 class="font-display">' + esc(b.title) + "</h1>" +
      '<p class="sub">' + esc(b.titleZh) + "・" + esc(b.author) + "</p>" +
      '<p class="sub">' + esc(b.levelNote) + "</p>";
    if (b.blurb) html += '<p class="note-box">' + esc(b.blurb) + "</p>";
    html += '<div class="stats">' +
      '<div class="stat"><p class="num font-display">' + st.learned + ' <span class="of">/ ' + st.totalWords + '</span></p><p class="lbl">已學會單字</p></div>' +
      '<div class="stat"><p class="num font-display">' + st.passed + ' <span class="of">/ ' + b.lessons.length + '</span></p><p class="lbl">測驗達標課數</p></div>' +
      '<div class="stat"><p class="num font-display">' + srsDue().length + '</p><p class="lbl">今天要複習</p></div></div>' +
      '<div class="progress-track"><div class="progress-fill" style="width:' + (b.lessons.length ? (st.passed / b.lessons.length) * 100 : 0) + '%"></div></div>' +
      "</div></section>";
    html += '<h2 class="map-title font-display">課程地圖</h2><ol class="lesson-list">';
    b.lessons.forEach(function (l) {
      var lLearned = 0;
      l.words.forEach(function (wd) { if (store.words[wordKey(b.id, l.n, wd.en)] === "learned") lLearned++; });
      var qz = store.quizzes[quizKey(b.id, l.n)];
      var passed = lessonPassed(b, l);
      var read = store.readLessons[quizKey(b.id, l.n)];
      html += '<li><button type="button" class="lesson-btn" data-action="open-lesson" data-n="' + l.n + '">' +
        '<span class="lesson-badge font-display' + (passed ? " passed" : "") + '">' + (passed ? "✓" : l.n) + "</span>" +
        '<span class="lesson-main"><span class="t font-display">' + esc(l.title) + '</span><span class="z">' + esc(l.zhTitle) + "</span></span>" +
        '<span class="lesson-side"><span>' + (read ? "已讀 ✓" : "單字 " + lLearned + "/" + l.words.length) + "</span><span>" +
        (qz ? (passed ? "測驗達標 ✓" : "最佳 " + qz.bestScore + "/" + qz.total) : "尚未測驗") + "</span></span></button></li>";
    });
    html += "</ol>";
    return html;
  }

  /* ---------- 單課頁 ---------- */
  function renderLesson() {
    var b = book();
    var l = lesson();
    var html = '<div class="lesson-head"><button type="button" class="back-btn" data-action="back-book">← 課程</button>' +
      '<div><h1 class="font-display">第 ' + l.n + " 課・" + esc(l.title) + '</h1><p class="z">' + esc(l.zhTitle) + "</p></div></div>";
    html += '<div class="tabs" role="tablist">';
    TABS.forEach(function (tb) {
      var active = tb.id === tab;
      html += '<button type="button" role="tab" aria-selected="' + active + '" class="tab-btn' + (active ? " active" : "") +
        '" data-action="tab" data-tab="' + tb.id + '">' + tb.label + (tb.id === "quiz" && lessonPassed(b, l) ? " ✓" : "") + "</button>";
    });
    html += '</div><div class="tab-body">';
    if (tab === "words") html += renderWords(l);
    else if (tab === "sentences") html += renderSentences(l);
    else if (tab === "story") html += renderReading(l);
    else if (tab === "cards") html += renderCards(l);
    else if (tab === "quiz") html += renderQuiz(l);
    html += "</div>";
    return html;
  }

  function renderWords(l) {
    var html = '<label class="toggle-row"><input type="checkbox" id="hideZhToggle"' + (hideZh ? " checked" : "") +
      ' /><span style="font-weight:700">遮住中文自測</span><span class="hint">先猜意思，再點開來看</span></label>';
    html += '<ul class="stack stack-top">';
    l.words.forEach(function (wd) {
      var blurred = hideZh && !peeked[wd.en];
      html += '<li class="card"><div class="word-top"><div style="flex:1;min-width:0">' +
        '<p class="word-en font-display">' + esc(wd.en) + "</p>" +
        '<p class="word-meta"><span class="pos">' + esc(wd.pos) + "</span> " + esc(wd.ipa) + "</p></div>" +
        speakBtn(wd.en, "播放 " + wd.en + " 的發音") + "</div>" +
        '<button type="button" class="word-zh-btn" data-action="peek" data-word="' + esc(wd.en) + '">' +
        '<span class="word-zh' + (blurred ? " blurred" : "") + '">' + esc(wd.zh) + "</span>" +
        (hideZh ? '<span class="peek-hint">' + (blurred ? "（點一下偷看）" : "（點一下遮回去）") + "</span>" : "") + "</button>";
      if (wd.forms) html += '<p class="word-forms">' + esc(wd.forms) + "</p>";
      var exI = SPEAKS.push(wd.exEn) - 1;
      html += '<div class="ex-box"><p class="ex-en-row"><span class="ex-en font-display">' + esc(wd.exEn) + "</span>" +
        '<button type="button" class="ex-speak" data-action="speak" data-i="' + exI + '" aria-label="播放例句">' + SPEAKER_SVG_SM + "</button></p>" +
        '<p class="ex-zh' + (blurred ? " blurred-sm" : "") + '">' + esc(wd.exZh) + "</p></div>" +
        statusButtons(wd) + "</li>";
    });
    return html + "</ul>";
  }

  function renderSentences(l) {
    var html = '<ul class="stack">';
    l.sentences.forEach(function (sen) {
      html += '<li class="card"><div class="sentence-en"><p class="txt font-display">' + esc(sen.en) + "</p>" +
        speakBtn(sen.en, "播放句子") + "</div>" + '<p class="sentence-zh">' + esc(sen.zh) + "</p>";
      if (sen.breakdown) html += '<p class="breakdown"><span class="lbl">句型拆解｜</span>' + esc(sen.breakdown) + "</p>";
      html += "</li>";
    });
    return html + "</ul>";
  }

  /* 閱讀長文：本課單字用底線標出；有字表的書，其他字也能點 */
  var IRREGULAR = {
    choose: ["chose", "chosen", "choosing"], freeze: ["froze", "frozen", "freezing"], hang: ["hung", "hanging", "hangs"],
    stand: ["stood", "standing", "stands"], lie: ["lying", "lied"], eat: ["ate", "eating", "eats"], teach: ["taught"], "catch": ["caught"],
    fall: ["fell", "fallen", "falling"], win: ["won", "winning"], hide: ["hid", "hidden", "hiding"], leave: ["left", "leaving"], fix: ["fixes", "fixed", "fixing"], lose: ["lost", "losing", "loses"]
  };
  function inflect(base) {
    var f = {};
    f[base] = f[base + "s"] = f[base + "es"] = f[base + "ed"] = f[base + "ing"] = true;
    if (base.charAt(base.length - 1) === "e") { f[base.slice(0, -1) + "ing"] = true; f[base + "d"] = true; }
    if (base.charAt(base.length - 1) === "y" && base.length > 1 && "aeiou".indexOf(base.charAt(base.length - 2)) === -1) {
      f[base.slice(0, -1) + "ies"] = true; f[base.slice(0, -1) + "ied"] = true;
    }
    (IRREGULAR[base] || []).forEach(function (x) { f[x] = true; });
    return Object.keys(f);
  }
  function buildFormMap(words) {
    var map = {};
    function add(form, wi) { var k = form.toLowerCase(); if (!(k in map)) map[k] = wi; }
    words.forEach(function (item, wi) {
      var base = item.en.toLowerCase();
      add(base, wi);
      var parts = base.split(" ");
      if (parts.length === 1) inflect(base).forEach(function (x) { add(x, wi); });
      else { inflect(parts[0]).forEach(function (x) { add([x].concat(parts.slice(1)).join(" "), wi); }); add(base + "s", wi); }
    });
    return map;
  }
  function escapeRegExp(t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function glossText(text, gloss) {
    if (!gloss) return esc(text);
    return text.replace(/[A-Za-z][A-Za-z']*|[^A-Za-z]+/g, function (tok) {
      var k = tok.toLowerCase();
      if (/^[a-z]/.test(k) && Object.prototype.hasOwnProperty.call(gloss, k)) {
        return '<span class="g" data-action="gloss" data-w="' + esc(k) + '">' + esc(tok) + "</span>";
      }
      return esc(tok);
    });
  }
  function renderParaText(text, formMap, pattern, gloss) {
    var out = "", last = 0, m;
    pattern.lastIndex = 0;
    while ((m = pattern.exec(text)) !== null) {
      if (m.index > last) out += glossText(text.slice(last, m.index), gloss);
      var surface = m[0];
      var wi = formMap[surface.toLowerCase()];
      out += wi !== undefined
        ? '<button type="button" class="vocab" data-action="vocab" data-wi="' + wi + '">' + esc(surface) + "</button>"
        : esc(surface);
      last = m.index + surface.length;
      if (surface.length === 0) pattern.lastIndex++;
    }
    if (last < text.length) out += glossText(text.slice(last), gloss);
    return out;
  }
  function lessonWordCount(l) {
    var n = 0;
    l.reading.forEach(function (p) { n += p.en.split(/\s+/).filter(Boolean).length; });
    return n;
  }
  function renderReading(l) {
    var formMap = buildFormMap(l.words);
    var forms = Object.keys(formMap).sort(function (a, b) { return b.length - a.length; }).map(escapeRegExp);
    var pattern = new RegExp("\\b(" + forms.join("|") + ")\\b", "gi");
    var html = '<div class="card"><div class="reading-head"><h2 class="font-display">本課閱讀</h2>' +
      '<span class="reading-meta">約 ' + lessonWordCount(l) + " 字・" + l.reading.length + " 段</span></div>" +
      '<p class="reading-desc">有底線的是本課單字' + (l.gloss ? "，其他看不懂的字也可以點一下" : "，點一下看意思和發音") +
      "。先試著只讀英文，真的卡住再打開中文。</p>" +
      '<label class="reading-toggle"><input type="checkbox" id="showZhToggle"' + (showZh ? " checked" : "") + " /><span>顯示中文翻譯（逐段對照）</span></label>";
    l.reading.forEach(function (para, i) {
      html += '<div class="para"><div class="para-row"><p class="para-en font-display">' +
        renderParaText(para.en, formMap, pattern, l.gloss) + "</p>" + speakBtn(para.en, "朗讀第 " + (i + 1) + " 段") + "</div>";
      if (showZh) html += '<p class="para-zh">' + esc(para.zh) + "</p>";
      html += "</div>";
    });
    var done = store.readLessons[quizKey(bookId, l.n)];
    var todayDone = done === today();
    html += '<button type="button" class="done-read' + (todayDone ? " off" : "") + '" data-action="done-read"' + (todayDone ? " disabled" : "") + ">" +
      (todayDone ? "今天已經讀完這篇 ✓" : "我讀完了 ✓") + "</button>";
    return html + "</div>";
  }

  function renderCards(l) {
    var wd = l.words[cardIndex] || l.words[0];
    var html = '<p class="cards-count">第 ' + (cardIndex + 1) + " 張 / 共 " + l.words.length + " 張・點卡片翻面</p>" +
      '<button type="button" class="flashcard" data-action="card-flip">';
    if (!cardFlipped) {
      html += '<span class="flash-front"><span class="en font-display">' + esc(wd.en) + '</span><span class="meta">' + esc(wd.pos) + " " + esc(wd.ipa) +
        '</span><span class="cue">先在心裡說出意思，再點卡片看答案</span></span>';
    } else {
      html += '<span class="flash-back" style="display:block"><span class="zh font-display">' + esc(wd.zh) + "</span>" +
        '<span class="ex font-display" style="display:block">' + esc(wd.exEn) + '</span><span class="exz" style="display:block">' + esc(wd.exZh) + "</span>" +
        (wd.forms ? '<span class="forms" style="display:block">' + esc(wd.forms) + "</span>" : "") + "</span>";
    }
    html += "</button>";
    var si = SPEAKS.push(wd.en) - 1;
    return html + '<div class="cards-nav"><button type="button" class="nav-btn" data-action="card-prev">← 上一張</button>' +
      '<button type="button" class="nav-btn primary" data-action="speak" data-i="' + si + '">' + SPEAKER_SVG_SM + " 發音</button>" +
      '<button type="button" class="nav-btn" data-action="card-next">下一張 →</button></div>' +
      '<div class="cards-status">' + statusButtons(wd) + "</div>";
  }

  /* 測驗：題庫比要考的題數多時隨機抽題；選項每次打亂 */
  function buildQuiz(b, l) {
    var count = Math.min(b.quizCount || l.quiz.length, l.quiz.length);
    var picked = shuffle(l.quiz).slice(0, count);
    // 照題型原本的先後排，從認字到閱讀
    picked.sort(function (x, y) { return l.quiz.indexOf(x) - l.quiz.indexOf(y); });
    return picked.map(function (q) {
      var idx = shuffle(q.options.map(function (_, i) { return i; }));
      return { type: q.type, prompt: q.prompt, speak: q.speak, explain: q.explain,
        options: idx.map(function (i) { return q.options[i]; }), answer: idx.indexOf(q.answer) };
    });
  }
  function renderQuiz(l) {
    var b = book();
    var qz = store.quizzes[quizKey(bookId, l.n)];
    var count = Math.min(b.quizCount || l.quiz.length, l.quiz.length);
    if (qPhase === "intro") {
      var html = '<div class="card quiz-center"><p class="big font-display">本課小測驗</p>' +
        '<p class="desc">共 ' + count + " 題，答對 " + Math.ceil(count * b.passLine) + " 題以上達標。" +
        (l.quiz.length > count ? "題目每次從 " + l.quiz.length + " 題裡隨機抽出。" : "選項順序每次都不一樣。") + "</p>";
      if (qz && qz.attempts > 0) {
        html += '<p class="sub">已作答 ' + qz.attempts + " 次・最佳成績 " + qz.bestScore + "/" + qz.total + (lessonPassed(b, l) ? "・已達標 ✓" : "") + "</p>";
      }
      return html + '<button type="button" class="cta-btn" data-action="quiz-start">開始測驗</button></div>';
    }
    if (qPhase === "done") {
      var passed = qScore / qList.length >= b.passLine;
      return '<div class="card quiz-center"><p class="score-big font-display" style="color:' + (passed ? "var(--green)" : "var(--accent)") + '">' +
        qScore + " / " + qList.length + '</p><p style="font-weight:700;margin-top:0.5rem">' +
        (passed ? "達標了，做得好！" : "還差一點，先去複習單字再來挑戰。") + "</p>" +
        '<button type="button" class="cta-btn" data-action="quiz-start">再測一次</button></div>';
    }
    var q = qList[qIndex];
    var h = '<div class="card"><div class="quiz-top"><span class="type">' + esc(TYPE_LABELS[q.type] || "") + "</span>" +
      "<span>第 " + (qIndex + 1) + " 題 / 共 " + qList.length + " 題・目前 " + qScore + " 分</span></div>" +
      '<div class="quiz-progress"><div class="fill" style="width:' + (qIndex / qList.length) * 100 + '%"></div></div>' +
      '<p class="quiz-prompt font-display">' + esc(q.prompt) + "</p>";
    if (q.type === "listen" && q.speak) {
      var li = SPEAKS.push(q.speak) - 1;
      h += '<button type="button" class="listen-btn" data-action="speak" data-i="' + li + '">' + SPEAKER_SVG_SM + " 再聽一次</button>";
    }
    h += '<div class="quiz-opts">';
    q.options.forEach(function (opt, i) {
      var cls = "", suf = "";
      if (qPicked !== null) {
        if (i === q.answer) { cls = " correct"; suf = " ✓"; } else if (i === qPicked) { cls = " wrong"; suf = " ✗"; }
      }
      h += '<button type="button" class="quiz-opt' + cls + '" data-action="quiz-pick" data-i="' + i + '"' + (qPicked !== null ? " disabled" : "") + ">" + esc(opt) + suf + "</button>";
    });
    h += "</div>";
    if (qPicked !== null) {
      h += '<p class="quiz-explain">' + esc(q.explain) + '</p><button type="button" class="quiz-next" data-action="quiz-next">' +
        (qIndex === qList.length - 1 ? "看結果" : "下一題 →") + "</button>";
    }
    return h + "</div>";
  }

  /* ---------- 生詞本複習 ---------- */
  function renderReview() {
    var html = '<div class="lesson-head"><button type="button" class="back-btn" data-action="home">← 書架</button>' +
      '<div><h1 class="font-display">生詞本複習</h1><p class="z">記得的字會隔幾天再出現，不熟的明天再練</p></div></div>';
    if (!rvList.length || rvIndex >= rvList.length) {
      var all = Object.keys(store.srs).length;
      html += '<div class="card quiz-center" style="margin-top:1rem"><p class="big font-display">' +
        (rvDone ? "今天複習完了，共 " + rvDone + " 個字！" : "今天沒有要複習的字") + "</p>" +
        '<p class="desc">生詞本裡共 ' + all + " 個字。</p>" +
        '<button type="button" class="cta-btn" data-action="home">回書架</button></div>';
      return html;
    }
    var k = rvList[rvIndex];
    var w = store.srs[k];
    html += '<p class="cards-count" style="margin-top:1rem">第 ' + (rvIndex + 1) + " 個 / 共 " + rvList.length + " 個</p>" +
      '<button type="button" class="flashcard" data-action="rv-flip">';
    if (!rvFlipped) {
      html += '<span class="flash-front"><span class="en font-display">' + esc(w.en) + '</span><span class="meta">' + esc(w.ipa) +
        '</span><span class="cue">想一想意思，再點卡片看答案</span></span>';
    } else {
      html += '<span class="flash-back" style="display:block"><span class="zh font-display">' + esc(w.zh) + "</span>" +
        (w.ex ? '<span class="ex font-display" style="display:block">' + esc(w.ex) + "</span>" : "") + "</span>";
    }
    html += "</button>";
    var si = SPEAKS.push(w.en) - 1;
    html += '<div class="cards-nav"><button type="button" class="nav-btn" data-action="rv-again">還不熟</button>' +
      '<button type="button" class="nav-btn" data-action="speak" data-i="' + si + '">' + SPEAKER_SVG_SM + " 發音</button>" +
      '<button type="button" class="nav-btn primary" data-action="rv-good">記得了</button></div>';
    return html;
  }
  function reviewAnswer(good) {
    var k = rvList[rvIndex];
    var w = store.srs[k];
    if (!w) return;
    if (good) {
      if (w.step >= SRS_DAYS.length - 1) {
        // 最長間隔也記得，就算學會了
        srsRemove(k);
        if (store.words[k] === "review") store.words[k] = "learned";
      } else {
        w.due = addDays(today(), SRS_DAYS[w.step]);
        w.step++;
      }
    } else {
      w.step = 0;
      w.due = addDays(today(), 1);
    }
    dayRec(today()).reviews++;
    rvDone++;
    rvIndex++;
    rvFlipped = false;
    saveStore();
  }

  /* ---------- 進度備份 ---------- */
  function renderProgress() {
    var code = "";
    try { code = btoa(unescape(encodeURIComponent(JSON.stringify(store)))); } catch (e) {}
    return '<div class="lesson-head"><button type="button" class="back-btn" data-action="home">← 書架</button>' +
      '<div><h1 class="font-display">進度備份</h1><p class="z">換手機或清除瀏覽器資料前，先備份</p></div></div>' +
      '<section class="tip-card"><h2 class="font-display">1. 複製進度代碼</h2><p>按下面按鈕複製，貼到 LINE 或備忘錄存起來。</p>' +
      '<textarea class="io-box" id="exportBox" readonly>' + esc(code) + "</textarea>" +
      '<button type="button" class="cta-btn" data-action="copy-code">複製進度代碼</button></section>' +
      '<section class="tip-card"><h2 class="font-display">2. 貼上進度代碼還原</h2><p>在新手機把代碼貼進來，按「還原」。這會取代這支手機上的進度。</p>' +
      '<textarea class="io-box" id="importBox" placeholder="把進度代碼貼在這裡"></textarea>' +
      '<button type="button" class="cta-btn" data-action="import-code">還原</button>' +
      (ioMsg ? '<p class="msg">' + esc(ioMsg) + "</p>" : "") + "</section>";
  }

  /* ---------- 單字小卡 ---------- */
  function renderSheet() {
    var root = document.getElementById("sheet-root");
    if (!selected) { root.innerHTML = ""; return; }
    var wd = selected.wd;
    var inBook = !!store.srs[selected.key];
    var html = '<div class="sheet-backdrop" data-action="close-sheet"></div>' +
      '<div class="sheet" role="dialog" aria-label="單字 ' + esc(wd.en) + '"><div class="sheet-inner">' +
      '<div class="sheet-top"><div class="grow"><p class="word-en font-display">' + esc(wd.en) + "</p>" +
      (wd.pos || wd.ipa ? '<p class="word-meta"><span class="pos">' + esc(wd.pos || "") + "</span> " + esc(wd.ipa || "") + "</p>" : "") + "</div>" +
      '<button type="button" class="speak-btn" data-action="speak-word">' + SPEAKER_SVG + "</button>" +
      '<button type="button" class="close-btn" data-action="close-sheet" aria-label="關閉">✕</button></div>' +
      '<p style="margin-top:0.5rem;font-size:1.05rem;font-weight:700">' + esc(wd.zh) + "</p>";
    if (wd.forms) html += '<p class="word-forms">' + esc(wd.forms) + "</p>";
    if (wd.exEn) html += '<p class="font-display" style="margin-top:0.5rem;font-weight:600">' + esc(wd.exEn) + '</p><p style="font-size:0.875rem;color:var(--dim)">' + esc(wd.exZh) + "</p>";
    if (selected.gloss) {
      html += '<button type="button" class="add-btn' + (inBook ? " on" : "") + '" data-action="gloss-add">' + (inBook ? "已在生詞本 ✓" : "＋ 放進生詞本") + "</button>";
    } else {
      html += statusButtons(wd);
    }
    root.innerHTML = html + "</div></div>";
  }

  /* ---------- 主渲染 ---------- */
  function render(scrollTop) {
    SPEAKS = [];
    var app = document.getElementById("app");
    var b = book();
    app.style.setProperty("--accent", b && view !== "home" ? b.accent : "#e8622c");
    if (view === "home") app.innerHTML = renderHome();
    else if (view === "book") app.innerHTML = renderBook();
    else if (view === "lesson") app.innerHTML = renderLesson();
    else if (view === "review") app.innerHTML = renderReview();
    else if (view === "progress") app.innerHTML = renderProgress();
    renderSheet();
    if (scrollTop) window.scrollTo(0, 0);
    if (view === "lesson" && tab === "quiz" && qPhase === "playing") {
      var q = qList[qIndex];
      var key = bookId + ":" + lessonN + ":" + qIndex;
      if (q && q.type === "listen" && q.speak && qPicked === null && autoSpokeKey !== key) { autoSpokeKey = key; speak(q.speak); }
    }
  }
  function resetLessonUi() {
    tab = "words"; hideZh = false; peeked = {}; cardIndex = 0; cardFlipped = false; selected = null;
    qPhase = "intro"; qList = []; qIndex = 0; qPicked = null; qScore = 0; autoSpokeKey = "";
    var b = book();
    showZh = !(b && b.hideZhDefault);
  }

  /* ---------- 事件 ---------- */
  document.addEventListener("click", function (ev) {
    var el = ev.target;
    while (el && el !== document.body && !(el.getAttribute && el.getAttribute("data-action"))) el = el.parentNode;
    if (!el || !el.getAttribute) return;
    var action = el.getAttribute("data-action");
    if (!action) return;
    var l = lesson();
    switch (action) {
      case "home": view = "home"; bookId = null; lessonN = null; selected = null; ioMsg = ""; render(true); break;
      case "open-book":
        bookId = el.getAttribute("data-book"); lessonN = null; view = "book";
        try { window.localStorage.setItem("reader-book", bookId); } catch (e) {}
        render(true); break;
      case "back-book": lessonN = null; view = "book"; resetLessonUi(); render(true); break;
      case "open-lesson": lessonN = parseInt(el.getAttribute("data-n"), 10); view = "lesson"; resetLessonUi(); render(true); break;
      case "tab": tab = el.getAttribute("data-tab"); selected = null; render(false); break;
      case "speak": var t = SPEAKS[parseInt(el.getAttribute("data-i"), 10)]; if (t) speak(t); break;
      case "speak-word": if (selected) speak(selected.wd.en); break;
      case "status":
        if (l) {
          var w = el.getAttribute("data-word");
          l.words.forEach(function (wd) { if (wd.en === w) toggleWordStatus(wd, el.getAttribute("data-target")); });
          render(false);
        }
        break;
      case "peek":
        if (hideZh) { var pw = el.getAttribute("data-word"); if (peeked[pw]) delete peeked[pw]; else peeked[pw] = true; render(false); }
        break;
      case "vocab":
        if (l) {
          var vw = l.words[parseInt(el.getAttribute("data-wi"), 10)];
          if (vw) { selected = { wd: vw, key: wordKey(bookId, lessonN, vw.en), gloss: false }; renderSheet(); }
        }
        break;
      case "gloss":
        if (l && l.gloss) {
          var gw = el.getAttribute("data-w");
          selected = { wd: { en: gw, zh: l.gloss[gw] }, key: wordKey(bookId, lessonN, gw), gloss: true };
          renderSheet();
        }
        break;
      case "gloss-add":
        if (selected) {
          if (store.srs[selected.key]) srsRemove(selected.key); else srsAdd(selected.key, selected.wd);
          saveStore(); renderSheet();
        }
        break;
      case "close-sheet": selected = null; renderSheet(); if (view === "lesson") render(false); break;
      case "card-flip": cardFlipped = !cardFlipped; render(false); break;
      case "card-prev": if (l) { cardFlipped = false; cardIndex = (cardIndex - 1 + l.words.length) % l.words.length; render(false); } break;
      case "card-next": if (l) { cardFlipped = false; cardIndex = (cardIndex + 1) % l.words.length; render(false); } break;
      case "quiz-start":
        if (l) { qList = buildQuiz(book(), l); qPhase = "playing"; qIndex = 0; qPicked = null; qScore = 0; autoSpokeKey = ""; render(false); }
        break;
      case "quiz-pick":
        if (qPicked === null && qList[qIndex]) {
          qPicked = parseInt(el.getAttribute("data-i"), 10);
          if (qPicked === qList[qIndex].answer) qScore++;
          render(false);
        }
        break;
      case "quiz-next":
        if (qIndex === qList.length - 1) { recordQuiz(qScore, qList.length); qPhase = "done"; } else { qIndex++; qPicked = null; }
        render(false); break;
      case "done-read":
        if (l) {
          var key = quizKey(bookId, l.n);
          if (store.readLessons[key] !== today()) {
            store.readLessons[key] = today();
            var r = dayRec(today());
            r.read += lessonWordCount(l);
            r.lessons++;
            saveStore();
          }
          render(false);
        }
        break;
      case "review":
        view = "review"; rvList = shuffle(srsDue()); rvIndex = 0; rvFlipped = false; rvDone = 0; render(true); break;
      case "rv-flip": rvFlipped = !rvFlipped; render(false); break;
      case "rv-good": reviewAnswer(true); render(false); break;
      case "rv-again": reviewAnswer(false); render(false); break;
      case "retry-books":
        el.disabled = true;
        loadMissingBooks().then(function () { render(false); });
        break;
      case "progress": view = "progress"; ioMsg = ""; render(true); break;
      case "copy-code":
        var box = document.getElementById("exportBox");
        if (box) {
          box.select();
          var ok = false;
          try { if (navigator.clipboard) { navigator.clipboard.writeText(box.value); ok = true; } } catch (e) {}
          if (!ok) { try { ok = document.execCommand("copy"); } catch (e2) {} }
          ioMsg = ok ? "已複製，記得貼到別的地方存起來。" : "請長按上面的代碼，手動複製。";
          render(false);
        }
        break;
      case "import-code":
        var ib = document.getElementById("importBox");
        try {
          var parsed = JSON.parse(decodeURIComponent(escape(atob((ib.value || "").trim()))));
          if (!parsed || typeof parsed !== "object" || !parsed.words) throw new Error("bad");
          var s = emptyStore();
          Object.keys(s).forEach(function (k2) { if (parsed[k2] && typeof parsed[k2] === "object") s[k2] = parsed[k2]; });
          store = s; saveStore(); ioMsg = "還原完成！";
        } catch (e3) { ioMsg = "代碼看起來不完整，請再複製一次。"; }
        render(false); break;
    }
  });
  document.addEventListener("change", function (ev) {
    if (ev.target && ev.target.id === "hideZhToggle") { hideZh = ev.target.checked; peeked = {}; render(false); }
    else if (ev.target && ev.target.id === "showZhToggle") { showZh = ev.target.checked; render(false); }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && selected) { selected = null; renderSheet(); }
  });

  /* ---------- 載入書本 ---------- */
  function getJSON1(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); });
  }
  // 失敗時再試一次，第二次加時間參數繞過快取
  function getJSON(url) {
    return getJSON1(url).catch(function () {
      return new Promise(function (ok) { setTimeout(ok, 800); }).then(function () {
        return getJSON1(url + (url.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now());
      });
    });
  }
  function loadMissingBooks() {
    return Promise.all(CATALOG.filter(function (c) { return !BOOKS[c.id]; }).map(function (c) {
      return getJSON(c.file).then(function (b) { BOOKS[b.id] = b; }).catch(function () {});
    }));
  }
  document.getElementById("app").innerHTML = '<p style="padding:2rem 0;text-align:center;color:var(--dim)">載入中…</p>';
  getJSON("books/catalog.json").then(function (cat) {
    CATALOG = cat.books || [];
    return loadMissingBooks();
  }).then(function () {
    var needLegacy = Object.keys(store.words).some(function (k) { return store.words[k] === "review" && !store.srs[k] && !BOOKS[k.split(":")[0]]; });
    return needLegacy ? getJSON("books/legacy-words.json").then(function (d) { LEGACY = d || {}; }).catch(function () {}) : null;
  }).then(function () {
    migrateReview();
    render(false);
  }).catch(function () {
    document.getElementById("app").innerHTML = '<p style="padding:2rem 0;text-align:center">書本資料載入失敗，請連上網路後重新整理。</p>';
  });
})();
