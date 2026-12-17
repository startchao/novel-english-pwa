"use strict";
(function () {
  /* ---------- 常數 ---------- */
  var LS_KEY = "novel-reader-share-v1"; // 沿用舊版，孩子原本的進度不會不見
  var LEVELS = [
    { n: 1, name: "L1 入門", note: "國一上・短句、現在式", who: "剛開始讀英文故事", sample: "Mimi loves boxes. She sleeps in a box every day.", wpm: 60, color: "#3e9b7a" },
    { n: 2, name: "L2 基礎", note: "國一下・英檢初級", who: "會讀簡單短文，想讀長一點", sample: "When I was little, I wanted to know why cats sleep so much.", wpm: 70, color: "#3d8eb9" },
    { n: 3, name: "L3 進階", note: "國二到國三", who: "可以讀完一整頁英文", sample: "Nora had noticed something that nobody else had seen.", wpm: 80, color: "#6c3fc5" },
    { n: 4, name: "L4 中級", note: "高一・英檢中級", who: "想讀議題文章、準備英檢中級", sample: "While some students love the idea, others worry it could hurt their grades.", wpm: 90, color: "#c2407a" },
    { n: 5, name: "L5 中高級", note: "高二以上・多益閱讀", who: "想練多益和學測閱讀", sample: "Employees who wish to be reimbursed must submit receipts by Friday.", wpm: 100, color: "#2b5797" }
  ];
  var NAV = [
    { id: "home", label: "今天", icon: "☀️" },
    { id: "shelf", label: "書架", icon: "📚" },
    { id: "review", label: "生詞本", icon: "🃏" },
    { id: "me", label: "我的", icon: "🏅" }
  ];
  var TOPIC_ICONS = { "動物": "🐾", "家人": "👪", "校園": "🏫", "食物": "🍜", "飲食": "🍱", "天氣": "🌧️", "生日": "🎂", "失物招領": "🔎", "西洋棋": "♟️", "圍棋": "⚫", "棋類": "♟️", "遊戲": "🎮", "電競": "🎮", "K-pop": "🎤", "影片": "📹", "網路": "💬", "身體": "🫀", "科學": "🔬", "語言": "🔤", "生活": "🏠", "閱讀": "📖", "推理": "🕵️", "交通": "🚌", "朋友": "🧑‍🤝‍🧑", "社團": "🎪", "活動": "🎉", "節日": "🦃", "打工": "💼", "學習": "✏️", "健康": "😴", "科技": "🤖", "校外教學": "🗺️", "email": "📧", "公告": "📢", "廣告": "🛍️", "簡訊": "📱", "備忘錄": "📝", "徵才": "🧑‍💼", "顧客評論": "⭐", "網頁": "🌐", "行程表": "🗓️", "產品說明": "📦", "新聞稿": "📰", "報導": "📰" };
  // 徽章：每個都從進度算出來，舊的進度也會補發
  var BADGES = [
    { id: "first-read", icon: "🌱", name: "第一步", desc: "讀完第 1 篇" },
    { id: "streak-3", icon: "🔥", name: "三天不斷", desc: "連續 3 天讀英文" },
    { id: "streak-7", icon: "🔥", name: "一週全勤", desc: "連續 7 天讀英文" },
    { id: "streak-14", icon: "💪", name: "兩週全勤", desc: "連續 14 天讀英文" },
    { id: "streak-30", icon: "👑", name: "一個月全勤", desc: "連續 30 天讀英文" },
    { id: "ch-1", icon: "🎯", name: "接受挑戰", desc: "完成第 1 次今日挑戰" },
    { id: "ch-10", icon: "🏹", name: "挑戰常客", desc: "完成 10 次今日挑戰" },
    { id: "ch-30", icon: "🏆", name: "挑戰大師", desc: "完成 30 次今日挑戰" },
    { id: "three-stars", icon: "⭐", name: "三顆星", desc: "今日挑戰拿到 3 顆星" },
    { id: "perfect", icon: "💯", name: "全對", desc: "一次測驗全部答對" },
    { id: "week-5", icon: "📅", name: "本週達標", desc: "同一週有 5 天完成挑戰" },
    { id: "book-1", icon: "📗", name: "讀完一本", desc: "讀完一整本書的每一課" },
    { id: "book-3", icon: "📚", name: "小書蟲", desc: "讀完 3 本書" },
    { id: "explorer", icon: "🧭", name: "多讀多看", desc: "讀過 5 本不同的書" },
    { id: "words-1k", icon: "📄", name: "一千字", desc: "累積讀了 1,000 個英文字" },
    { id: "words-10k", icon: "📜", name: "一萬字", desc: "累積讀了 10,000 個英文字" },
    { id: "words-50k", icon: "🗞️", name: "五萬字", desc: "累積讀了 50,000 個英文字" },
    { id: "review-50", icon: "🃏", name: "複習 50 次", desc: "生詞本累積複習 50 次" },
    { id: "level-up", icon: "🚀", name: "升級了", desc: "把挑戰等級往上升一級" }
  ];
  var CH_SECONDS = 25; // 限時小測：每題 25 秒的總時間，在時間內完成可拿速度星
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
  function emptyStore() {
    return { words: {}, quizzes: {}, srs: {}, days: {}, readLessons: {}, profile: {}, badges: {},
      challenge: { days: {}, hist: [] } };
  }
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
  function normalize(s) {
    if (!s.challenge || typeof s.challenge !== "object") s.challenge = { days: {}, hist: [] };
    if (!s.challenge.days || typeof s.challenge.days !== "object") s.challenge.days = {};
    if (!Array.isArray(s.challenge.hist)) s.challenge.hist = [];
    return s;
  }
  var store = normalize(loadStore());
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
  var view = "home"; // home | shelf | book | lesson | review | me | progress | onboard | challenge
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

  /* ---------- 朗讀聲音 ---------- */
  var BAD_VOICE = /eloquence|speech\.synthesis\.voice|\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
  var GOOD_VOICE = /\b(ava|samantha|allison|susan|zoe|evan|nathan|tom|joelle|noelle|nicky|aaron|daniel|serena|kate|karen|moira|aria|jenny|guy|libby|sonia|ryan)\b/i;
  function voiceScore(v) {
    var n = (v.name + " " + v.voiceURI).toLowerCase(), sc = 0;
    if (/premium/.test(n)) sc += 40;
    if (/enhanced/.test(n)) sc += 30;
    if (/natural|neural|online/.test(n)) sc += 25;
    if (/google/.test(n)) sc += 15;
    if (GOOD_VOICE.test(n)) sc += 10;
    if (/^en[-_]us/i.test(v.lang)) sc += 6; else if (/^en[-_](gb|au|ca|ie|nz)/i.test(v.lang)) sc += 3;
    if (/compact/.test(n)) sc -= 2;
    return sc;
  }
  function englishVoices() {
    if (!("speechSynthesis" in window)) return [];
    var seen = {};
    return window.speechSynthesis.getVoices().filter(function (v) {
      if (!/^en/i.test(v.lang) || BAD_VOICE.test(v.name + " " + v.voiceURI)) return false;
      var k = v.name + "|" + v.lang; if (seen[k]) return false; seen[k] = true; return true;
    }).sort(function (a, b) { return voiceScore(b) - voiceScore(a); });
  }
  function pickVoice() {
    var list = englishVoices(), want = store.profile.voice;
    if (want) for (var i = 0; i < list.length; i++) if (list[i].voiceURI === want || list[i].name === want) return list[i];
    return list[0] || null;
  }
  function speechRate() { var r = parseFloat(store.profile.rate); return r >= 0.6 && r <= 1.2 ? r : 0.9; }
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener("voiceschanged", function () { if (view === "me") render(false); });
    } catch (e) {}
  }
  function splitSentences(text) {
    // 只在句尾標點後面接大寫字或引號開頭時切開，"Can you?" he asked. 不會被拆開
    var t = String(text), out = [], start = 0, re = /[.!?]+["\u201d')]*\s+(?=["\u201c(]?[A-Z])/g, m;
    while ((m = re.exec(t))) { if (/\b(Mr|Mrs|Ms|Dr|St|Jr|vs)$/.test(t.slice(start, m.index))) continue; out.push(t.slice(start, m.index + m[0].length).trim()); start = m.index + m[0].length; }
    out.push(t.slice(start).trim());
    return out.filter(Boolean);
  }
  function speak(text) {
    if (!("speechSynthesis" in window)) return;
    try {
      var syn = window.speechSynthesis, v = pickVoice(), rate = speechRate();
      syn.cancel();
      splitSentences(text).forEach(function (s) {
        var u = new SpeechSynthesisUtterance(s);
        if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US";
        u.rate = rate;
        u.pitch = 1;
        syn.speak(u);
      });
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
  // 推薦下一本：從挑戰等級開始，照建議順序找還沒讀完的書
  function recommendedId() {
    var lv = profileLevel();
    var sorted = CATALOG.slice().sort(function (a, b) {
      var ra = a.level >= lv ? a.level - lv : 10 + lv - a.level, rb = b.level >= lv ? b.level - lv : 10 + lv - b.level;
      return ra - rb || (a.order || 99) - (b.order || 99);
    });
    for (var i = 0; i < sorted.length; i++) {
      var b = BOOKS[sorted[i].id];
      if (!b) continue;
      if (bookReadCount(b) < b.lessons.length) return b.id;
    }
    return null;
  }

  /* ---------- 個人設定與書本資訊 ---------- */
  function profileLevel() { var p = store.profile || {}; return p.level >= 1 && p.level <= 5 ? p.level : 1; }
  function levelInfo(n) { return LEVELS[Math.max(1, Math.min(5, n)) - 1]; }
  function catEntry(id) { for (var i = 0; i < CATALOG.length; i++) if (CATALOG[i].id === id) return CATALOG[i]; return null; }
  function levelBooks(n) {
    return CATALOG.filter(function (c) { return c.level === n; })
      .sort(function (a, b) { return (a.order || 99) - (b.order || 99); });
  }
  function bookMeta(b) {
    if (b._meta) return b._meta;
    var w = 0, nw = 0;
    b.lessons.forEach(function (l) { w += lessonWordCount(l); nw += l.words.length; });
    var n = b.lessons.length || 1;
    var avg = Math.round(w / n / 10) * 10;
    var mins = Math.max(2, Math.round(w / n / levelInfo(b.level).wpm));
    b._meta = { avgWords: avg, avgNew: Math.round(nw / n), mins: mins };
    return b._meta;
  }
  function starsHtml(n) {
    var s = "";
    for (var i = 1; i <= 3; i++) s += i <= n ? "★" : "☆";
    return '<span class="stars" aria-label="難度 ' + n + ' 顆星">' + s + "</span>";
  }
  function lessonMins(b, l) { return Math.max(1, Math.round(lessonWordCount(l) / levelInfo(b.level).wpm)); }
  function topicChip(l) {
    if (!l.topic) return "";
    return '<span class="topic">' + (TOPIC_ICONS[l.topic] || "📖") + " " + esc(l.topic) + "</span>";
  }
  function bookReadCount(b) {
    var n = 0;
    b.lessons.forEach(function (l) { if (store.readLessons[quizKey(b.id, l.n)]) n++; });
    return n;
  }
  function greeting() {
    var h = new Date().getHours();
    return h < 5 ? "夜深了" : h < 11 ? "早安" : h < 14 ? "午安" : h < 18 ? "下午好" : "晚安";
  }

  /* ---------- 今日挑戰 ---------- */
  // 題目池：這一級的短文集先，接著是這一級的其他書；都照建議順序
  function challengePool(lv) {
    var books = levelBooks(lv).map(function (c) { return BOOKS[c.id]; }).filter(Boolean);
    books.sort(function (a, b) { return (a.kind === "shorts" ? 0 : 1) - (b.kind === "shorts" ? 0 : 1); });
    var pool = [];
    books.forEach(function (b) { b.lessons.forEach(function (l) { pool.push({ book: b.id, n: l.n }); }); });
    return pool;
  }
  function chDoneBefore(key) {
    var d = store.challenge.days;
    return Object.keys(d).some(function (k) { return d[k].book + ":" + d[k].n === key; });
  }
  function todayChallenge() {
    var t = today();
    var c = store.challenge.days[t];
    var lv = profileLevel();
    // 還沒開始就換了等級，題目跟著換
    if (c && !c.read && !c.done && c.level !== lv) { delete store.challenge.days[t]; c = null; }
    if (c && BOOKS[c.book] && findLesson(BOOKS[c.book], c.n)) return c;
    var pool = challengePool(lv);
    if (!pool.length) return null;
    var pick = null;
    for (var i = 0; i < pool.length && !pick; i++) {
      var k = pool[i].book + ":" + pool[i].n;
      if (!store.readLessons[k] && !chDoneBefore(k)) pick = pool[i];
    }
    if (!pick) {
      var h = 0;
      for (var j = 0; j < t.length; j++) h = (h * 31 + t.charCodeAt(j)) % 9973;
      pick = pool[h % pool.length];
    }
    c = { book: pick.book, n: pick.n, level: lv, read: false, done: false, stars: 0 };
    store.challenge.days[t] = c;
    saveStore();
    return c;
  }
  function weekStart(str) {
    var p = str.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    var back = (d.getDay() + 6) % 7; // 星期一開始
    return addDays(str, -back);
  }
  function weekChallengeDays(str) {
    var ws = weekStart(str), n = 0;
    for (var i = 0; i < 7; i++) { var c = store.challenge.days[addDays(ws, i)]; if (c && c.done) n++; }
    return n;
  }
  function totalStars() {
    var s = 0;
    Object.keys(store.challenge.days).forEach(function (k) { s += store.challenge.days[k].stars || 0; });
    return s;
  }
  // 逐步加深：同一級最近 5 次挑戰都 80% 以上，就建議升一級；最近 3 次都低於一半，建議先退一級
  function levelAdvice() {
    var lv = profileLevel();
    var h = store.challenge.hist.filter(function (x) { return x.level === lv; });
    var p = store.profile;
    if (p.adviceSnooze && p.adviceSnooze > today()) return null;
    if (lv < 5 && h.length >= 5 && h.slice(-5).every(function (x) { return x.pct >= 0.8; })) return "up";
    if (lv > 1 && h.length >= 3 && h.slice(-3).every(function (x) { return x.pct < 0.5; })) return "down";
    return null;
  }

  /* ---------- 徽章 ---------- */
  function longestStreak() {
    var ks = Object.keys(store.days).filter(goalMet).sort();
    var best = 0, run = 0, prev = null;
    ks.forEach(function (k) { run = prev && addDays(prev, 1) === k ? run + 1 : 1; best = Math.max(best, run); prev = k; });
    return best;
  }
  function earnedBadges() {
    var e = {};
    var reads = Object.keys(store.readLessons);
    if (reads.length) e["first-read"] = 1;
    var ls = longestStreak();
    [3, 7, 14, 30].forEach(function (n) { if (ls >= n) e["streak-" + n] = 1; });
    var cd = store.challenge.days, done = 0, three = false, weeks = {};
    Object.keys(cd).forEach(function (k) {
      if (!cd[k].done) return;
      done++;
      if (cd[k].stars >= 3) three = true;
      if (cd[k].score === cd[k].total && cd[k].total) e.perfect = 1;
      var w = weekStart(k); weeks[w] = (weeks[w] || 0) + 1;
    });
    [1, 10, 30].forEach(function (n) { if (done >= n) e["ch-" + n] = 1; });
    if (three) e["three-stars"] = 1;
    if (Object.keys(weeks).some(function (w) { return weeks[w] >= 5; })) e["week-5"] = 1;
    Object.keys(store.quizzes).forEach(function (k) { var q = store.quizzes[k]; if (q.total && q.bestScore === q.total) e.perfect = 1; });
    var full = 0, touched = {};
    Object.keys(BOOKS).forEach(function (id) {
      var b = BOOKS[id];
      if (b.lessons.length && bookReadCount(b) === b.lessons.length) full++;
    });
    reads.forEach(function (k) { touched[k.split(":")[0]] = 1; });
    if (full >= 1) e["book-1"] = 1;
    if (full >= 3) e["book-3"] = 1;
    if (Object.keys(touched).length >= 5) e.explorer = 1;
    var tr = totalRead();
    if (tr >= 1000) e["words-1k"] = 1;
    if (tr >= 10000) e["words-10k"] = 1;
    if (tr >= 50000) e["words-50k"] = 1;
    var rv = 0;
    Object.keys(store.days).forEach(function (k) { rv += store.days[k].reviews || 0; });
    if (rv >= 50) e["review-50"] = 1;
    if (store.profile.leveledUp) e["level-up"] = 1;
    return e;
  }
  var newBadges = [];
  function checkBadges() {
    var e = earnedBadges(), changed = false;
    BADGES.forEach(function (bd) {
      if (e[bd.id] && !store.badges[bd.id]) { store.badges[bd.id] = today(); newBadges.push(bd); changed = true; }
    });
    if (changed) saveStore();
  }

  /* ---------- 首頁：今天 ---------- */
  function navHtml(active) {
    var due = srsDue().length;
    var h = '<nav class="top-nav" aria-label="主選單">';
    NAV.forEach(function (n) {
      h += '<button type="button" class="nav-item' + (n.id === active ? " on" : "") + '" data-action="nav" data-to="' + n.id + '"' +
        (n.id === active ? ' aria-current="page"' : "") + '><span class="ni">' + n.icon +
        (n.id === "review" && due ? '<i class="pip">' + due + "</i>" : "") + "</span><span>" + n.label + "</span></button>";
    });
    return h + "</nav>";
  }
  function renderHome() {
    var p = store.profile;
    var t = today();
    var st = streak();
    var html = '<header class="greet"><div><p class="hello">' + greeting() + (p.name ? "，" + esc(p.name) : "") + '！</p>' +
      '<p class="lvl-line">' + esc(levelInfo(profileLevel()).note) + '</p></div>' +
      '<div class="chips"><span class="chip flame' + (goalMet(t) ? " lit" : "") + '" title="連續天數">🔥 ' + st + '</span>' +
      '<span class="chip star" title="挑戰星星">⭐ ' + totalStars() + "</span></div></header>";
    html += levelSwitch();

    var adv = levelAdvice();
    if (adv) {
      var to = profileLevel() + (adv === "up" ? 1 : -1);
      html += '<section class="advice ' + adv + '"><p>' + (adv === "up"
        ? "🚀 最近 5 次挑戰你都答對八成以上，要不要升到 <b>" + levelInfo(to).name + "</b> 試試看？"
        : "🙂 最近幾篇好像比較難，要不要先回 <b>" + levelInfo(to).name + "</b> 練穩一點？") + "</p>" +
        '<div class="row"><button type="button" class="pill primary" data-action="set-level" data-lv="' + to + '">' + (adv === "up" ? "升級挑戰" : "好，先回去") + "</button>" +
        '<button type="button" class="pill" data-action="snooze-advice">先不要</button></div></section>';
    }

    var c = todayChallenge();
    if (c) {
      var b = BOOKS[c.book], l = findLesson(b, c.n);
      var stepRead = c.read, stepQuiz = c.done;
      html += '<section class="challenge-card' + (c.done ? " done" : "") + '">' +
        '<p class="ch-label">今日挑戰・' + t.slice(5).replace("-", "/") + "</p>" +
        '<h2 class="font-display">' + esc(l.title) + "</h2>" +
        '<p class="ch-sub">' + esc(l.zhTitle) + "</p>" +
        '<p class="ch-meta">' + topicChip(l) + '<span class="topic">⏱ 約 ' + lessonMins(b, l) + ' 分鐘</span><span class="topic">' + esc(levelInfo(b.level).name) + "</span></p>" +
        '<ol class="ch-steps"><li class="' + (stepRead ? "ok" : "") + '"><span>' + (stepRead ? "✓" : "1") + "</span>讀短文</li>" +
        '<li class="' + (stepQuiz ? "ok" : "") + '"><span>' + (stepQuiz ? "✓" : "2") + "</span>限時小測</li>" +
        '<li class="' + (c.done ? "ok" : "") + '"><span>' + (c.done ? "✓" : "3") + "</span>拿星星</li></ol>";
      if (c.done) {
        html += '<p class="ch-stars">' + [1, 2, 3].map(function (i) { return '<span class="' + (i <= c.stars ? "on" : "") + '">★</span>'; }).join("") + "</p>" +
          '<p class="ch-msg">今天的挑戰完成了！明天會有新的一篇。</p>' +
          '<div class="row"><button type="button" class="pill" data-action="challenge">再看一次</button>' +
          '<button type="button" class="pill primary" data-action="extra-read">多讀一篇</button></div>';
      } else {
        html += '<button type="button" class="ch-go" data-action="challenge">' + (stepRead ? "繼續：開始小測 →" : "開始挑戰 →") + "</button>";
      }
      html += "</section>";
    }

    html += '<section class="today"><div class="today-top"><h2 class="font-display">這一週</h2><span class="dim">' +
      "本週挑戰 " + weekChallengeDays(t) + " / 5 天</span></div>" +
      '<div class="week-bar"><i style="width:' + Math.min(100, weekChallengeDays(t) * 20) + '%"></i></div><div class="week" aria-label="最近 7 天">';
    for (var i = 6; i >= 0; i--) {
      var d = addDays(t, -i);
      var pp = d.split("-");
      var wd = new Date(+pp[0], +pp[1] - 1, +pp[2]).getDay();
      var cd = store.challenge.days[d];
      html += '<div><p class="d">' + WEEKDAYS[wd] + '</p><p class="dot' + (goalMet(d) ? " on" : "") + (i === 0 ? " today-ring" : "") + '">' +
        (cd && cd.done ? "★" : goalMet(d) ? "✓" : "") + "</p></div>";
    }
    var rec = store.days[t] || { read: 0 };
    html += '</div><div class="stats"><div class="stat"><p class="num font-display">' + st + '</p><p class="lbl">連續天數</p></div>' +
      '<div class="stat"><p class="num font-display">' + (rec.read || 0) + '</p><p class="lbl">今天讀了幾字</p></div>' +
      '<div class="stat"><p class="num font-display">' + totalRead() + '</p><p class="lbl">總共讀了幾字</p></div></div></section>';

    // 繼續讀
    var last = p.last;
    if (last && BOOKS[last.book]) {
      var lb = BOOKS[last.book];
      var nl = findLesson(lb, last.n);
      if (nl && store.readLessons[quizKey(lb.id, nl.n)]) nl = findLesson(lb, nl.n + 1) || nl;
      if (nl) {
        html += '<button type="button" class="continue-card" data-action="open-lesson-of" data-book="' + esc(lb.id) + '" data-n="' + nl.n + '">' +
          thumb(lb) + '<span class="book-main"><span class="small dim">繼續讀</span><span class="t font-display">' + esc(lb.title) + "</span>" +
          '<span class="z">第 ' + nl.n + " 課・" + esc(nl.title) + "</span></span><span class=\"go\">→</span></button>";
      }
    }
    var due = srsDue().length, all = Object.keys(store.srs).length;
    html += '<button type="button" class="review-card" data-action="review"><span class="n font-display">' + due + "</span>" +
      '<span class="t">生詞本：今天要複習的字<small>' + (all ? "生詞本共 " + all + " 個字" : "讀文章時點字，按「放進生詞本」，字就會出現在這裡") + "</small></span><span>→</span></button>";
    html += '<div class="level-head"><h2 class="font-display">' + esc(levelInfo(profileLevel()).name) + ' 的書</h2><span>由上往下是建議閱讀順序</span></div>' +
      bookListHtml(profileLevel()) +
      '<button type="button" class="pill wide" data-action="nav" data-to="shelf">看其他等級的書 →</button>';
    return html;
  }
  // 首頁上方的等級切換，選錯了隨時可以換
  function levelSwitch() {
    var cur = profileLevel();
    var h = '<div class="lv-switch"><span class="lbl">挑戰等級</span><div class="lv-chips">';
    LEVELS.forEach(function (x) {
      h += '<button type="button" class="lv-chip' + (x.n === cur ? " on" : "") + '" style="--lc:' + x.color + '" data-action="set-level" data-lv="' + x.n + '"' +
        (x.n === cur ? ' aria-pressed="true"' : ' aria-pressed="false"') + ">L" + x.n + "</button>";
    });
    return h + "</div></div>";
  }
  function bookStars(id) { var c = catEntry(id); return c && c.stars ? c.stars : 1; }
  function thumb(b) {
    if (b.cover) return '<img class="book-thumb" src="' + esc(b.cover) + '" alt="" />';
    return '<span class="book-thumb font-display" style="background:' + esc(b.accent) + '">' + (b.kind === "shorts" ? "短" : "L" + b.level) + "</span>";
  }

  /* ---------- 書架 ---------- */
  var shelfLevel = 0;
  function renderShelf() {
    var lv = shelfLevel || profileLevel();
    var html = '<div class="top-bar"><h1 class="font-display">書架</h1></div>' +
      '<div class="lv-chips" role="tablist">';
    LEVELS.forEach(function (x) {
      html += '<button type="button" role="tab" class="lv-chip' + (x.n === lv ? " on" : "") + '" aria-selected="' + (x.n === lv) +
        '" data-action="shelf-level" data-lv="' + x.n + '" style="--lc:' + x.color + '">L' + x.n + "</button>";
    });
    var info = levelInfo(lv);
    html += "</div>" + '<section class="lv-info" style="--lc:' + info.color + '"><h2 class="font-display">' + info.name + "</h2><p>" + esc(info.note) + "・適合" + esc(info.who) + "</p>" +
      '<p class="legend">由上往下是建議閱讀順序。難度 ★☆☆ 是這一級裡比較容易的，★★★ 是這一級裡比較難的。' +
      (lv === profileLevel() ? "" : "") + "</p></section>";
    html += bookListHtml(lv);
    html += '<section class="tip-card"><h2 class="font-display">把這個網站加到手機主畫面</h2>' +
      "<p>iPhone：用 Safari 開啟，點「分享」，選「加入主畫面」。<br />Android：用 Chrome 開啟，點右上角「⋮」，選「加到主畫面」。</p></section>";
    return html;
  }

  function bookListHtml(lv) {
    var html = "";
    var books = levelBooks(lv);
    if (!books.length) return '<p class="empty-level">新故事準備中</p>';
    var recId = recommendedId();
    html += '<ol class="book-list">';
    books.forEach(function (c, i) {
      var b = BOOKS[c.id];
      if (!b) {
        html += '<li><button type="button" class="book-btn" data-action="retry-books"><span class="book-main"><span class="t font-display">這本書沒有載入成功</span>' +
          '<span class="z">可能是網路不穩，點這裡重新載入</span></span></button></li>';
        return;
      }
      var m = bookMeta(b);
      var rd = bookReadCount(b);
      var pct = b.lessons.length ? (rd / b.lessons.length) * 100 : 0;
      html += '<li><button type="button" class="book-btn" data-action="open-book" data-book="' + esc(b.id) + '">' +
        '<span class="order font-display">' + (i + 1) + "</span>" + thumb(b) +
        '<span class="book-main"><span class="t font-display">' + esc(b.title) +
        (b.id === recId ? '<span class="tag rec">推薦</span>' : "") + (b.kind === "shorts" ? '<span class="tag">短文集</span>' : "") + "</span>" +
        '<span class="z">' + esc(b.titleZh) + "</span>" +
        '<span class="meta-row">難度 ' + starsHtml(c.stars || 1) + "・" + b.lessons.length + (b.kind === "shorts" ? " 篇" : " 課") + "・每篇約 " + m.avgWords + " 字・" + m.avgNew + " 個生字・約 " + m.mins + " 分鐘</span>" +
        '<span class="bar"><i style="width:' + pct + '%"></i></span><span class="small dim">已讀 ' + rd + " / " + b.lessons.length + "</span></span></button></li>";
    });
    html += "</ol>";
    return html;
  }

  /* ---------- 我的：徽章、紀錄、設定 ---------- */
  function voiceCard() {
    var list = englishVoices(), cur = pickVoice(), rate = speechRate();
    var html = '<section class="tip-card"><h2 class="font-display">朗讀聲音</h2>';
    if (!list.length) return html + "<p>這台裝置沒有提供英文朗讀聲音。</p></section>";
    html += '<p>選一個聽起來最自然的聲音，按「試聽」比較看看。</p><div class="voice-list">';
    list.slice(0, 10).forEach(function (v, i) {
      var on = cur && v.voiceURI === cur.voiceURI && v.name === cur.name;
      html += '<button type="button" class="voice-opt' + (on ? " on" : "") + '" data-action="set-voice" data-vi="' + i + '">' +
        '<span class="vn">' + esc(v.name.replace(/\s*\(.*?\)\s*/g, " ").trim()) + (i === 0 ? ' <em>推薦</em>' : "") + '</span><span class="vl">' + esc(v.lang) + "</span></button>";
    });
    html += '</div><p class="ob-q">速度</p><div class="lv-chips">';
    [[0.75, "慢一點"], [0.9, "剛好"], [1, "正常"]].forEach(function (r) {
      html += '<button type="button" class="lv-chip' + (Math.abs(rate - r[0]) < 0.01 ? " on" : "") + '" data-action="set-rate" data-r="' + r[0] + '">' + r[1] + "</button>";
    });
    html += '</div><button type="button" class="pill" data-action="voice-test">▶ 試聽</button></section>';
    return html;
  }
  function renderMe() {
    var p = store.profile;
    var html = '<div class="top-bar"><h1 class="font-display">' + (p.name ? esc(p.name) + " 的紀錄" : "我的紀錄") + "</h1></div>";
    var got = BADGES.filter(function (b) { return store.badges[b.id]; }).length;
    var cdone = Object.keys(store.challenge.days).filter(function (k) { return store.challenge.days[k].done; }).length;
    html += '<section class="today"><div class="stats">' +
      '<div class="stat"><p class="num font-display">' + longestStreak() + '</p><p class="lbl">最長連續天數</p></div>' +
      '<div class="stat"><p class="num font-display">' + cdone + '</p><p class="lbl">完成挑戰</p></div>' +
      '<div class="stat"><p class="num font-display">' + totalStars() + '</p><p class="lbl">星星</p></div></div></section>';
    html += '<h2 class="map-title font-display">徽章 ' + got + " / " + BADGES.length + '</h2><div class="badge-grid">';
    BADGES.forEach(function (bd) {
      var on = store.badges[bd.id];
      html += '<div class="badge' + (on ? " on" : "") + '"><span class="bi">' + (on ? bd.icon : "🔒") + '</span><span class="bn">' + esc(bd.name) +
        '</span><span class="bd">' + esc(bd.desc) + "</span></div>";
    });
    html += "</div>";
    html += '<section class="tip-card"><h2 class="font-display">挑戰等級：' + levelInfo(profileLevel()).name + "</h2>" +
      "<p>今日挑戰會從這一級的短文和故事出題。答得很穩時，首頁會建議你升級。</p>" +
      '<button type="button" class="pill" data-action="onboard">改名字或等級</button></section>';
    html += voiceCard();
    html += '<section class="tip-card"><h2 class="font-display">進度備份</h2><p>換手機或清除瀏覽器資料前，先複製進度代碼存起來。</p>' +
      '<button type="button" class="pill" data-action="progress">進度備份與還原</button></section>';
    return html;
  }

  /* ---------- 第一次打開：名字與等級 ---------- */
  var obLevel = 0;
  function renderOnboard() {
    var p = store.profile;
    var lv = obLevel || p.level || 0;
    var html = '<section class="onboard"><p class="ob-wave">👋</p><h1 class="font-display">' + (p.level ? "改名字或等級" : "嗨！歡迎來到英文閱讀書架") + "</h1>" +
      "<p class=\"dim\">每天讀一篇英文短文，完成今日挑戰、收集星星和徽章。</p>" +
      '<label class="ob-name"><span>你的名字（可以用暱稱）</span><input id="nameInput" type="text" maxlength="12" value="' + esc(p.name || "") + '" placeholder="例如：小凱" /></label>' +
      '<p class="ob-q">讀讀看下面的句子，選一個「讀得懂，但有一點點挑戰」的等級：</p><div class="ob-levels">';
    LEVELS.forEach(function (x) {
      html += '<button type="button" class="ob-lv' + (x.n === lv ? " on" : "") + '" style="--lc:' + x.color + '" data-action="ob-level" data-lv="' + x.n + '">' +
        '<span class="ob-top"><b class="font-display">' + x.name + "</b><span>" + esc(x.note) + "</span></span>" +
        '<span class="ob-sample font-display">' + esc(x.sample) + "</span></button>";
    });
    html += '</div><button type="button" class="cta-btn wide" data-action="ob-save"' + (lv ? "" : " disabled") + ">" + (lv ? "開始！" : "先選一個等級") + "</button>" +
      (p.level ? '<button type="button" class="pill wide" data-action="nav" data-to="home">取消，回到今天</button>'
        : '<button type="button" class="pill wide" data-action="ob-skip">先逛逛，之後再選（先用 L1）</button>') + "</section>";
    return html;
  }

  /* ---------- 今日挑戰畫面 ---------- */
  var chPhase = "read"; // read | intro | playing | result
  var chQ = [], chI = 0, chPicked = null, chScore = 0, chStart = 0, chLimit = 0, chTimer = null, chUsed = 0, chResult = null;
  function stopTimer() { if (chTimer) { clearInterval(chTimer); chTimer = null; } }
  function buildChallengeQuiz(b, l) {
    var qs = buildQuiz(b, l);
    // 生詞本裡的字，最多加 2 題，讓舊字反覆出現
    var keys = srsDue().concat(Object.keys(store.srs)).filter(function (k, i, a) { return a.indexOf(k) === i; });
    var pool = l.words.map(function (w) { return w.zh; });
    Object.keys(store.srs).forEach(function (k) { pool.push(store.srs[k].zh); });
    shuffle(keys).slice(0, 2).forEach(function (k) {
      var w = store.srs[k];
      var wrong = shuffle(pool.filter(function (z) { return z && z !== w.zh; })).filter(function (z, i, a) { return a.indexOf(z) === i; }).slice(0, 3);
      if (wrong.length < 3) return;
      var opts = shuffle([w.zh].concat(wrong));
      qs.push({ type: "meaning", prompt: 'What does "' + w.en + '" mean?', options: opts, answer: opts.indexOf(w.zh),
        explain: w.en + " = " + w.zh + "（這是你生詞本裡的字）", srsKey: k });
    });
    return qs;
  }
  function startChallengeQuiz() {
    var b = book(), l = lesson();
    chQ = buildChallengeQuiz(b, l);
    chI = 0; chPicked = null; chScore = 0; chUsed = 0;
    chLimit = chQ.length * CH_SECONDS;
    chStart = Date.now();
    chPhase = "playing";
    stopTimer();
    chTimer = setInterval(tickTimer, 500);
  }
  function tickTimer() {
    var left = Math.max(0, chLimit - Math.floor((Date.now() - chStart) / 1000));
    var el = document.getElementById("chTime");
    var bar = document.getElementById("chTimeBar");
    if (!el || view !== "challenge" || chPhase !== "playing") { stopTimer(); return; }
    el.textContent = left > 0 ? "⏱ " + left + " 秒" : "⏱ 時間到，慢慢作答也可以";
    if (bar) bar.style.width = (left / chLimit) * 100 + "%";
    if (left === 0) { el.className = "ch-time over"; }
  }
  function finishChallenge() {
    stopTimer();
    chUsed = Math.round((Date.now() - chStart) / 1000);
    var c = todayChallenge();
    var total = chQ.length;
    var pct = total ? chScore / total : 0;
    var inTime = chUsed <= chLimit;
    var stars = 1 + (pct >= 0.6 ? 1 : 0) + (pct >= 0.8 && inTime ? 1 : 0);
    var first = !c.done;
    if (!c.done || stars > c.stars) { c.stars = Math.max(c.stars || 0, stars); }
    if (first) { c.score = chScore; c.total = total; c.inTime = inTime; c.secs = chUsed; }
    c.done = true;
    if (first) store.challenge.hist.push({ d: today(), level: c.level, pct: Math.round(pct * 100) / 100 });
    if (store.challenge.hist.length > 60) store.challenge.hist = store.challenge.hist.slice(-60);
    // 本課的小測驗也一起記，題目只算本課的題
    var own = chQ.filter(function (q) { return !q.srsKey; });
    var ownScore = 0;
    own.forEach(function (q) { if (q.got) ownScore++; });
    recordQuiz(ownScore, own.length);
    chResult = { score: chScore, total: total, stars: stars, inTime: inTime, secs: chUsed, first: first };
    chPhase = "result";
    saveStore();
  }
  function markRead(l) {
    var key = quizKey(bookId, l.n);
    if (store.readLessons[key] !== today()) {
      store.readLessons[key] = today();
      var r = dayRec(today());
      r.read += lessonWordCount(l);
      r.lessons++;
      saveStore();
    }
  }
  function renderChallenge() {
    var b = book(), l = lesson(), c = todayChallenge();
    var html = '<div class="lesson-head"><button type="button" class="back-btn" data-action="home">← 今天</button>' +
      '<div><p class="ch-label dark">今日挑戰</p><h1 class="font-display">' + esc(l.title) + '</h1><p class="z">' + esc(l.zhTitle) + "・" + esc(b.title) + "</p></div></div>";
    var steps = ["讀短文", "限時小測", "拿星星"];
    var at = chPhase === "read" ? 0 : chPhase === "result" ? 2 : 1;
    html += '<ol class="ch-steps inline">' + steps.map(function (s, i) {
      return '<li class="' + (i < at ? "ok" : i === at ? "now" : "") + '"><span>' + (i < at ? "✓" : i + 1) + "</span>" + s + "</li>";
    }).join("") + "</ol>";
    if (chPhase === "read") {
      return html + '<div class="tab-body">' + renderReading(l, true) + "</div>";
    }
    if (chPhase === "intro") {
      var n = buildQuizCount(b, l);
      return html + '<div class="card quiz-center"><p class="big font-display">限時小測</p>' +
        '<p class="desc">大約 ' + n + " 題，在 " + n * CH_SECONDS + " 秒內完成可以多拿一顆速度星。時間到也可以繼續答，不會扣分。</p>" +
        '<p class="desc">⭐ 讀完文章　⭐ 答對六成　⭐ 答對八成而且在時間內</p>' +
        '<button type="button" class="cta-btn" data-action="ch-start">開始 →</button>' +
        '<button type="button" class="pill" data-action="ch-reread">再看一次文章</button></div>';
    }
    if (chPhase === "result") {
      var r = chResult || { score: c.score, total: c.total, stars: c.stars, inTime: c.inTime, secs: c.secs, first: false };
      var msg = r.stars >= 3 ? "太強了！三顆星！" : r.stars === 2 ? "很棒！再快一點、再準一點就三顆星。" : "完成了！把不熟的字放進生詞本，明天會更好。";
      html += '<div class="card quiz-center result"><p class="ch-stars big">' + [1, 2, 3].map(function (i) {
        return '<span class="' + (i <= r.stars ? "on pop" : "") + '" style="animation-delay:' + (i * 0.18) + 's">★</span>';
      }).join("") + "</p>" +
        '<p class="score-big font-display">' + r.score + " / " + r.total + "</p>" +
        '<p style="font-weight:700">' + msg + "</p>" +
        '<p class="desc">用了 ' + r.secs + " 秒" + (r.inTime ? "，在時間內 ✓" : "") + "・連續 " + streak() + " 天 🔥</p>" +
        '<button type="button" class="cta-btn" data-action="home">回到今天</button>' +
        '<div class="row center"><button type="button" class="pill" data-action="ch-again">再測一次</button>' +
        '<button type="button" class="pill" data-action="extra-read">多讀一篇</button></div></div>';
      return html;
    }
    // playing
    var q = chQ[chI];
    var left = Math.max(0, chLimit - Math.floor((Date.now() - chStart) / 1000));
    var h = '<div class="card"><div class="quiz-top"><span class="type">' + esc(TYPE_LABELS[q.type] || "") + (q.srsKey ? "・生詞本" : "") + "</span>" +
      '<span id="chTime" class="ch-time' + (left === 0 ? " over" : "") + '">⏱ ' + (left > 0 ? left + " 秒" : "時間到，慢慢作答也可以") + "</span></div>" +
      '<div class="quiz-progress time"><div class="fill" id="chTimeBar" style="width:' + (left / chLimit) * 100 + '%"></div></div>' +
      '<p class="q-count">第 ' + (chI + 1) + " 題 / 共 " + chQ.length + " 題・答對 " + chScore + "</p>" +
      '<p class="quiz-prompt font-display">' + esc(q.prompt) + "</p>";
    if (q.type === "listen" && q.speak) {
      var li = SPEAKS.push(q.speak) - 1;
      h += '<button type="button" class="listen-btn" data-action="speak" data-i="' + li + '">' + SPEAKER_SVG_SM + " 再聽一次</button>";
    }
    h += '<div class="quiz-opts">';
    q.options.forEach(function (opt, i) {
      var cls = "", suf = "";
      if (chPicked !== null) { if (i === q.answer) { cls = " correct"; suf = " ✓"; } else if (i === chPicked) { cls = " wrong"; suf = " ✗"; } }
      h += '<button type="button" class="quiz-opt' + cls + '" data-action="ch-pick" data-i="' + i + '"' + (chPicked !== null ? " disabled" : "") + ">" + esc(opt) + suf + "</button>";
    });
    h += "</div>";
    if (chPicked !== null) {
      h += '<p class="quiz-explain">' + esc(q.explain) + '</p><button type="button" class="quiz-next" data-action="ch-next">' +
        (chI === chQ.length - 1 ? "看結果" : "下一題 →") + "</button>";
    }
    return html + h + "</div>";
  }
  function buildQuizCount(b, l) {
    var n = Math.min(b.quizCount || l.quiz.length, l.quiz.length);
    return n + Math.min(2, Object.keys(store.srs).length >= 1 ? Math.min(2, Object.keys(store.srs).length) : 0);
  }
  function openChallenge() {
    var c = todayChallenge();
    if (!c) return;
    bookId = c.book; lessonN = c.n; view = "challenge";
    resetLessonUi();
    chResult = null;
    chPhase = c.done ? "result" : c.read ? "intro" : "read";
  }
  // 多讀一篇：同一級題目池裡下一篇還沒讀過的
  function extraRead() {
    var pool = challengePool(profileLevel());
    var pick = null;
    for (var i = 0; i < pool.length && !pick; i++) if (!store.readLessons[pool[i].book + ":" + pool[i].n]) pick = pool[i];
    if (!pick) pick = pool[Math.floor(Math.random() * pool.length)];
    if (!pick) return;
    bookId = pick.book; lessonN = pick.n; view = "lesson"; resetLessonUi(); tab = "story";
    store.profile.last = { book: bookId, n: lessonN }; saveStore();
  }

  /* ---------- 徽章彈窗 ---------- */
  function renderBadgePop() {
    var root = document.getElementById("sheet-root");
    var many = newBadges.length > 1;
    var html = '<div class="pop-wrap"><div class="sheet-backdrop" data-action="close-badges"></div><div class="badge-pop" role="dialog" aria-label="得到新徽章">' +
      '<div class="confetti" aria-hidden="true">' + "<i></i>".repeat(14) + "</div>" +
      '<p class="bp-title font-display">' + (many ? "你得到 " + newBadges.length + " 個徽章！" : "新徽章！") + "</p><div class=\"bp-list\">";
    newBadges.slice(0, 8).forEach(function (bd) {
      html += '<div class="bp-item"><span class="bi">' + bd.icon + '</span><span><b>' + esc(bd.name) + "</b><br><small>" + esc(bd.desc) + "</small></span></div>";
    });
    root.innerHTML = html + '</div><button type="button" class="cta-btn wide" data-action="close-badges">太好了！</button></div></div>';
    bringIntoView(root.querySelector(".badge-pop"));
  }
  /* 預覽頁等被嵌在很高的框裡時，固定定位的彈窗可能在畫面外，讓它捲進來 */
  function bringIntoView(el) {
    try { if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" }); } catch (e) {}
  }

  /* ---------- 書本頁 ---------- */
  function renderBook() {
    var b = book();
    var st = bookStats(b);
    var html = '<div class="lesson-head"><button type="button" class="back-btn" data-action="nav" data-to="shelf">← 書架</button></div>';
    var ce = catEntry(b.id) || {};
    var m = bookMeta(b);
    html += '<section class="hero">' +
      (b.cover ? '<img src="' + esc(b.cover) + '" alt="" />' : '<div class="cover-fill font-display" style="background:' + esc(b.accent) + '">L' + b.level + "</div>") +
      '<div class="hero-body"><h1 class="font-display">' + esc(b.title) + "</h1>" +
      '<p class="sub">' + esc(b.titleZh) + "・" + esc(b.author) + "</p>" +
      '<p class="sub">' + esc(b.levelNote) + "</p>" +
      '<p class="meta-row big">' + esc(levelInfo(b.level).name) + "・建議第 " + (ce.order || 1) + " 本・難度 " + starsHtml(ce.stars || 1) + "・每篇約 " + m.mins + " 分鐘</p>";
    if (b.blurb) html += '<p class="note-box">' + esc(b.blurb) + "</p>";
    html += '<div class="stats">' +
      '<div class="stat"><p class="num font-display">' + st.learned + ' <span class="of">/ ' + st.totalWords + '</span></p><p class="lbl">已學會單字</p></div>' +
      '<div class="stat"><p class="num font-display">' + st.passed + ' <span class="of">/ ' + b.lessons.length + '</span></p><p class="lbl">測驗達標課數</p></div>' +
      '<div class="stat"><p class="num font-display">' + srsDue().length + '</p><p class="lbl">今天要複習</p></div></div>' +
      '<div class="progress-track"><div class="progress-fill" style="width:' + (b.lessons.length ? (st.passed / b.lessons.length) * 100 : 0) + '%"></div></div>' +
      "</div></section>";
    html += '<h2 class="map-title font-display">' + (b.kind === "shorts" ? "短文目錄（由淺到深）" : "課程地圖") + '</h2><ol class="lesson-list">';
    b.lessons.forEach(function (l) {
      var lLearned = 0;
      l.words.forEach(function (wd) { if (store.words[wordKey(b.id, l.n, wd.en)] === "learned") lLearned++; });
      var qz = store.quizzes[quizKey(b.id, l.n)];
      var passed = lessonPassed(b, l);
      var read = store.readLessons[quizKey(b.id, l.n)];
      html += '<li><button type="button" class="lesson-btn" data-action="open-lesson" data-n="' + l.n + '">' +
        '<span class="lesson-badge font-display' + (passed ? " passed" : "") + '">' + (passed ? "✓" : l.n) + "</span>" +
        '<span class="lesson-main"><span class="t font-display">' + esc(l.title) + '</span><span class="z">' + esc(l.zhTitle) + "</span>" +
        '<span class="lesson-meta">' + topicChip(l) + '<span class="topic">' + lessonWordCount(l) + " 字・約 " + lessonMins(b, l) + " 分</span></span></span>" +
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
      if (sen.breakdown) {
        var bd = Array.isArray(sen.breakdown)
          ? sen.breakdown.map(function (x) { return Array.isArray(x) ? '<span class="bd-chip"><b>' + esc(x[0]) + "</b> " + esc(x[1]) + "</span>" : esc(x); }).join("")
          : esc(sen.breakdown);
        html += '<p class="breakdown"><span class="lbl">句型拆解｜</span>' + bd + "</p>";
      }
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
  function renderReading(l, inChallenge) {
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
    if (inChallenge) return html + '<button type="button" class="done-read" data-action="ch-read-done">我讀完了，開始小測 →</button></div>';
    var done = store.readLessons[quizKey(bookId, l.n)];
    var todayDone = done === today();
    html += '<button type="button" class="done-read' + (todayDone ? " off" : "") + '" data-action="done-read"' + (todayDone ? " disabled" : "") + ">" +
      (todayDone ? "今天已經讀完這篇 ✓" : "我讀完了 ✓") + "</button>";
    if (todayDone) html += '<button type="button" class="quiz-next" data-action="tab" data-tab="quiz">去做小測驗 →</button>';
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
        (passed && findLesson(b, l.n + 1) ? '<button type="button" class="cta-btn" data-action="open-lesson" data-n="' + (l.n + 1) + '">下一課 →</button>' : "") +
        '<div class="row center"><button type="button" class="pill" data-action="quiz-start">再測一次</button></div></div>';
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
    var html = '<div class="lesson-head">' +
      '<div><h1 class="font-display">生詞本複習</h1><p class="z">記得的字會隔幾天再出現，不熟的明天再練</p></div></div>';
    if (!rvList.length || rvIndex >= rvList.length) {
      var all = Object.keys(store.srs).length;
      html += '<div class="card quiz-center" style="margin-top:1rem"><p class="big font-display">' +
        (rvDone ? "今天複習完了，共 " + rvDone + " 個字！" : "今天沒有要複習的字") + "</p>" +
        '<p class="desc">生詞本裡共 ' + all + " 個字。</p>" +
        '<button type="button" class="cta-btn" data-action="home">回到今天</button></div>';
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
    return '<div class="lesson-head"><button type="button" class="back-btn" data-action="nav" data-to="me">← 我的</button>' +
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
    if (!selected) {
      var quiet = view === "onboard" || (view === "challenge" && chPhase === "playing");
      if (newBadges.length && !quiet) renderBadgePop(); else root.innerHTML = "";
      return;
    }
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
    bringIntoView(root.querySelector(".sheet"));
  }

  /* ---------- 主渲染 ---------- */
  function render(scrollTop) {
    SPEAKS = [];
    var app = document.getElementById("app");
    if (!store.profile.level && view !== "progress") view = "onboard";
    if (view !== "challenge") stopTimer();
    var b = book();
    var useAccent = b && (view === "book" || view === "lesson" || view === "challenge");
    app.style.setProperty("--accent", useAccent ? b.accent : "#e8622c");
    checkBadges();
    var html = "", nav = "";
    if (view === "home") { html = renderHome(); nav = "home"; }
    else if (view === "shelf") { html = renderShelf(); nav = "shelf"; }
    else if (view === "book") { html = renderBook(); nav = "shelf"; }
    else if (view === "lesson") html = renderLesson();
    else if (view === "challenge") html = renderChallenge();
    else if (view === "review") { html = renderReview(); nav = "review"; }
    else if (view === "me") { html = renderMe(); nav = "me"; }
    else if (view === "progress") { html = renderProgress(); nav = "me"; }
    else if (view === "onboard") html = renderOnboard();
    app.innerHTML = (nav ? navHtml(nav) : "") + html;
    document.body.classList.toggle("has-nav", !!nav);
    renderSheet();
    if (scrollTop) window.scrollTo(0, 0);
    var q = null, key = "";
    if (view === "lesson" && tab === "quiz" && qPhase === "playing" && qPicked === null) { q = qList[qIndex]; key = bookId + ":" + lessonN + ":" + qIndex; }
    if (view === "challenge" && chPhase === "playing" && chPicked === null) { q = chQ[chI]; key = "ch:" + today() + ":" + chI; }
    if (q && q.type === "listen" && q.speak && autoSpokeKey !== key) { autoSpokeKey = key; speak(q.speak); }
  }
  function goReview() { view = "review"; rvList = shuffle(srsDue()); rvIndex = 0; rvFlipped = false; rvDone = 0; }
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
      case "nav":
        var to = el.getAttribute("data-to");
        selected = null; ioMsg = "";
        if (to === "review") goReview();
        else { view = to; if (to !== "book") { bookId = null; lessonN = null; } }
        render(true); break;
      case "shelf-level": shelfLevel = parseInt(el.getAttribute("data-lv"), 10); render(false); break;
      case "open-lesson-of":
        bookId = el.getAttribute("data-book"); lessonN = parseInt(el.getAttribute("data-n"), 10); view = "lesson"; resetLessonUi();
        store.profile.last = { book: bookId, n: lessonN }; saveStore(); render(true); break;
      case "challenge": openChallenge(); render(true); break;
      case "ch-read-done":
        if (l) { markRead(l); var cc = todayChallenge(); cc.read = true; saveStore(); chPhase = "intro"; render(true); }
        break;
      case "ch-reread": chPhase = "read"; render(true); break;
      case "ch-start": case "ch-again": if (l) { startChallengeQuiz(); render(true); } break;
      case "ch-pick":
        if (chPicked === null && chQ[chI]) {
          chPicked = parseInt(el.getAttribute("data-i"), 10);
          chQ[chI].got = chPicked === chQ[chI].answer;
          if (chQ[chI].got) chScore++;
          render(false);
        }
        break;
      case "ch-next":
        if (chI === chQ.length - 1) { finishChallenge(); render(true); } else { chI++; chPicked = null; render(false); }
        break;
      case "extra-read": extraRead(); render(true); break;
      case "set-level":
        var nl = parseInt(el.getAttribute("data-lv"), 10);
        if (nl > profileLevel()) store.profile.leveledUp = true;
        store.profile.level = nl; shelfLevel = 0; saveStore(); render(false); break;
      case "snooze-advice": store.profile.adviceSnooze = addDays(today(), 7); saveStore(); render(false); break;
      case "onboard": view = "onboard"; obLevel = 0; render(true); break;
      case "ob-level":
        var nin = document.getElementById("nameInput");
        if (nin) store.profile.name = nin.value.trim().slice(0, 12);
        obLevel = parseInt(el.getAttribute("data-lv"), 10); render(false);
        var sv = document.querySelector('[data-action="ob-save"]');
        try { if (sv && sv.scrollIntoView) sv.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {}
        break;
      case "ob-save":
        var ni = document.getElementById("nameInput");
        var lvv = obLevel || store.profile.level;
        if (lvv) {
          if (store.profile.level && lvv > store.profile.level) store.profile.leveledUp = true;
          store.profile.name = ni ? ni.value.trim().slice(0, 12) : "";
          store.profile.level = lvv; obLevel = 0; shelfLevel = 0; saveStore(); view = "home"; render(true);
        }
        break;
      case "ob-skip": store.profile.level = 1; saveStore(); view = "home"; render(true); break;
      case "close-badges": newBadges = []; renderSheet(); break;
      case "open-book":
        bookId = el.getAttribute("data-book"); lessonN = null; view = "book";
        try { window.localStorage.setItem("reader-book", bookId); } catch (e) {}
        render(true); break;
      case "back-book": lessonN = null; view = "book"; resetLessonUi(); render(true); break;
      case "open-lesson": lessonN = parseInt(el.getAttribute("data-n"), 10); view = "lesson"; resetLessonUi();
        store.profile.last = { book: bookId, n: lessonN }; saveStore(); render(true); break;
      case "tab": tab = el.getAttribute("data-tab"); selected = null; render(false); break;
      case "speak": var t = SPEAKS[parseInt(el.getAttribute("data-i"), 10)]; if (t) speak(t); break;
      case "speak-word": if (selected) speak(selected.wd.en); break;
      case "set-voice":
        var vv = englishVoices()[parseInt(el.getAttribute("data-vi"), 10)];
        if (vv) { store.profile.voice = vv.voiceURI || vv.name; saveStore(); render(false); speak("Hi! This is how I sound. Let's read a story together."); }
        break;
      case "set-rate": store.profile.rate = parseFloat(el.getAttribute("data-r")); saveStore(); render(false); speak("This is my reading speed."); break;
      case "voice-test": speak("Bowen looked at the old Go board. \"Can you teach me?\" he asked. Grandpa smiled and picked up a black stone."); break;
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
        if (l) { markRead(l); render(false); }
        break;
      case "review": goReview(); render(true); break;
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
          store = normalize(s); saveStore(); ioMsg = "還原完成！";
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
