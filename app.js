(function () {
  "use strict";
  var KEY = "antifraud-quiz-settings-v1";
  var ROUND = 10;
  var $ = function (id) { return document.getElementById(id); };

  var settings = { size: 1, sound: true, host: false };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && typeof saved === "object") {
      if (saved.size >= 1 && saved.size <= 3) settings.size = saved.size | 0;
      settings.sound = saved.sound !== false;
      settings.host = saved.host === true;
    }
  } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) {} }

  var questions = [], idx = 0, score = 0, answered = false;

  function show(name) {
    ["screenStart", "screenQuiz", "screenEnd"].forEach(function (s) { $(s).hidden = (s !== name); });
    $("main").focus();
    window.scrollTo(0, 0);
  }

  function applySettings() {
    document.body.className = "size-" + settings.size;
    $("btnSize").textContent = settings.size >= 3 ? "字恢復標準" : "字更大";
    $("btnSound").textContent = settings.sound ? "🔊 聲音：開" : "🔇 聲音：關";
    $("btnSound").setAttribute("aria-pressed", String(settings.sound));
    $("btnHost").textContent = settings.host ? "👥 主持模式：開" : "👥 主持模式：關";
    $("btnHost").setAttribute("aria-pressed", String(settings.host));
    $("hostHint").hidden = !settings.host;
  }

  /* ---- 聲音（Web Audio，無外部檔案） ---- */
  var ctx = null;
  function tone(freqs, dur) {
    if (!settings.sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = ctx || new AC();
      var t = ctx.currentTime;
      freqs.forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * dur);
        g.gain.exponentialRampToValueAtTime(0.18, t + i * dur + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (i + 1) * dur);
        o.connect(g); g.connect(ctx.destination);
        o.start(t + i * dur); o.stop(t + (i + 1) * dur + 0.05);
      });
    } catch (e) {}
  }

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function validQ(q) {
    return q && typeof q.text === "string" && Array.isArray(q.options) && q.options.length >= 2 &&
      typeof q.answer === "number" && q.answer >= 0 && q.answer < q.options.length;
  }

  function startRound() {
    var bank = (window.QUESTIONS || []).filter(validQ);
    if (!bank.length) { alert("題庫是空的或格式有誤，請檢查 questions.js"); return; }
    questions = shuffle(bank).slice(0, ROUND);
    idx = 0; score = 0;
    show("screenQuiz");
    renderQ();
  }

  function renderQ() {
    var q = questions[idx];
    answered = false;
    $("progText").textContent = "第 " + (idx + 1) + " / " + questions.length + " 題";
    $("scoreText").textContent = "答對 " + score + " 題";
    $("qText").textContent = q.text;
    $("feedback").hidden = true;
    var box = $("opts");
    box.innerHTML = "";
    q.options.forEach(function (label, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.dataset.i = i;
      var n = document.createElement("span");
      n.className = "n"; n.textContent = i + 1; n.setAttribute("aria-hidden", "true");
      b.appendChild(n);
      b.appendChild(document.createTextNode(label));
      b.addEventListener("click", function () { choose(i); });
      box.appendChild(b);
    });
  }

  function choose(i) {
    if (answered) return;
    answered = true;
    var q = questions[idx];
    var ok = i === q.answer;
    if (ok) score++;
    $("scoreText").textContent = "答對 " + score + " 題";
    Array.prototype.forEach.call($("opts").children, function (b, k) {
      b.disabled = true;
      if (k === q.answer) b.classList.add("correct");
      else if (k === i) b.classList.add("wrong");
      else b.classList.add("dim");
    });
    var fb = $("feedback");
    fb.className = "feedback " + (ok ? "good" : "soft");
    $("fbTitle").textContent = ok
      ? "🎉 答對了！您很有警覺心！"
      : "💛 沒關係，很多人一開始也會這樣想。正確答案是「" + q.options[q.answer] + "」";
    $("fbWhy").textContent = q.why || "";
    $("btnNext").textContent = idx + 1 >= questions.length ? "看結果" : "下一題";
    fb.hidden = false;
    if (ok) tone([523, 659, 784], 0.14); else tone([392, 440], 0.18);
    $("btnNext").focus();
    fb.scrollIntoView({ block: "nearest" });
  }

  function next() {
    idx++;
    if (idx >= questions.length) return finish();
    renderQ();
    window.scrollTo(0, 0);
  }

  function finish() {
    show("screenEnd");
    var total = questions.length;
    $("resultText").textContent = "您答對了 " + score + " / " + total + " 題";
    var r = score / total, m;
    if (r >= 0.9) m = "太棒了！您是防詐達人，也請把這些方法告訴身邊的朋友。";
    else if (r >= 0.6) m = "很不錯！再多練習幾次，會更有把握。";
    else m = "沒關係，今天學到了就很有收穫。遇到可疑的事，多問一句家人就對了。";
    $("resultMsg").textContent = m;
    var sl = window.SLOGANS && window.SLOGANS.length ? window.SLOGANS : ["陌生來電不轉帳，先掛再問家人"];
    $("slogan").textContent = "📌 " + sl[Math.floor(Math.random() * sl.length)];
    if (r >= 0.6) tone([523, 659, 784, 1047], 0.15);
    $("resultText").focus();
  }

  function buildCard() {
    var ol = $("cardList");
    ol.innerHTML = "";
    (window.SLOGANS || []).forEach(function (s) {
      var li = document.createElement("li"); li.textContent = s; ol.appendChild(li);
    });
  }
  function doPrint() { buildCard(); window.print(); }

  $("btnStart").addEventListener("click", startRound);
  $("btnAgain").addEventListener("click", startRound);
  $("btnNext").addEventListener("click", next);
  $("btnPrint").addEventListener("click", doPrint);
  $("btnPrint2").addEventListener("click", doPrint);
  $("btnSize").addEventListener("click", function () { settings.size = settings.size >= 3 ? 1 : settings.size + 1; applySettings(); save(); });
  $("btnSound").addEventListener("click", function () { settings.sound = !settings.sound; applySettings(); save(); if (settings.sound) tone([660], 0.12); });
  $("btnHost").addEventListener("click", function () { settings.host = !settings.host; applySettings(); save(); });
  $("btnClear").addEventListener("click", function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    settings = { size: 1, sound: true, host: false };
    applySettings();
    $("clearMsg").textContent = "已清除本機儲存的設定，並恢復預設值。";
  });

  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if ($("screenQuiz").hidden) return;
    if (!answered && e.key >= "1" && e.key <= "9") {
      var i = Number(e.key) - 1;
      if (i < questions[idx].options.length) choose(i);
    }
  });

  buildCard();
  applySettings();
})();
