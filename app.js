/* زتونة — app */
(function () {
  "use strict";

  var app = document.getElementById("app");
  var LS_DONE = "ztona.done.v1";
  var LS_THEME = "ztona.theme";
  var LS_REVIEW = "ztona.review";

  var state = {
    index: null,
    unit: null,
    done: {},
    review: false
  };

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; });
  }

  function mini(name) {
    var paths = {
      layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
      check: '<path d="M20 6L9 17l-5-5"/>',
      phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'
    };
    return '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="opacity:.75">' + (paths[name] || "") + "</svg>";
  }

  function loadDone() {
    try { state.done = JSON.parse(localStorage.getItem(LS_DONE) || "{}") || {}; }
    catch (e) { state.done = {}; }
  }
  function saveDone() {
    try { localStorage.setItem(LS_DONE, JSON.stringify(state.done)); } catch (e) {}
  }

  /* ---------- theme ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem(LS_THEME, t); } catch (e) {}
    var btn = document.getElementById("themeToggle");
    if (btn) {
      btn.innerHTML = t === "dark"
        ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/></svg>'
        : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8Z"/></svg>';
    }
  }
  function initTheme() {
    var t = null;
    try { t = localStorage.getItem(LS_THEME); } catch (e) {}
    if (!t) t = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    applyTheme(t);
    var btn = document.getElementById("themeToggle");
    if (btn) btn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
    });
  }

  /* ---------- review mode ---------- */
  function applyReview(on) {
    state.review = !!on;
    document.body.classList.toggle("review", state.review);
    var b = document.getElementById("reviewToggle");
    if (b) b.setAttribute("aria-pressed", state.review ? "true" : "false");
    try { localStorage.setItem(LS_REVIEW, state.review ? "1" : "0"); } catch (e) {}
  }
  function initReview() {
    var v = null;
    try { v = localStorage.getItem(LS_REVIEW); } catch (e) {}
    applyReview(v === "1");
    var b = document.getElementById("reviewToggle");
    if (b) b.addEventListener("click", function () { applyReview(!state.review); });
  }

  /* ---------- progress ---------- */
  function unitDoneCount(unit) {
    var c = 0;
    (unit.lessons || []).forEach(function (l) {
      if (state.done[unit.id + ":" + l.id]) c++;
    });
    return c;
  }
  function updateProgress(unit) {
    var chip = document.getElementById("progressChip");
    var ring = document.getElementById("ringFg");
    var txt = document.getElementById("progressText");
    if (!chip) return;
    if (!unit) { chip.hidden = true; return; }
    chip.hidden = false;
    var total = (unit.lessons || []).length || 1;
    var done = unitDoneCount(unit);
    var pct = Math.round((done / total) * 100);
    if (ring) ring.style.strokeDashoffset = String(97.4 - (97.4 * pct) / 100);
    if (txt) txt.textContent = ar(pct) + "٪";
  }

  /* ---------- home ---------- */
  function renderHome() {
    var idx = state.index;
    var totalLessons = 0;
    idx.units.forEach(function (u) { if (u.status === "ready") totalLessons += u.lessons || 0; });

    app.innerHTML = "";
    var hero = el("section", "hero reveal");
    hero.innerHTML =
      '<span class="kicker"><span class="dot"></span>كيمياء · ' + idx.grade + " · " + idx.year + "</span>" +
      '<h1>الزتونة اللي <em>تفضل في دماغك</em></h1>' +
      '<p class="lead">كل باب في صفحة: خلاصة مركزة تُحفظ، وشرح مبسط بالعامية، وأهم النقاط، والأخطاء الشائعة، وأسئلة سريعة بإجاباتها.</p>' +
      '<div class="hero-meta">' +
        '<span class="chip">' + mini("layers") + "<strong>" + ar(idx.units.length) + "</strong> أبواب</span>" +
        '<span class="chip">' + mini("check") + "<strong>" + ar(totalLessons) + "</strong> دروس جاهزة</span>" +
        '<span class="chip">' + mini("phone") + "يشتغل على الموبايل</span>" +
      "</div>";
    app.appendChild(hero);

    var head = el("div", "section-head");
    head.innerHTML = '<h2>الأبواب</h2><span>ابدأ من الباب الأول</span>';
    app.appendChild(head);

    var grid = el("div", "unit-grid");
    idx.units.forEach(function (u, i) {
      var ready = u.status === "ready";
      var card = el(ready ? "a" : "div", "unit-card reveal" + (ready ? "" : " is-soon"));
      card.style.transitionDelay = (i * 40) + "ms";
      if (ready) card.href = "#/unit/" + u.id;
      card.innerHTML =
        '<span class="num">' + u.label + "</span>" +
        "<h3>" + u.title + "</h3>" +
        "<p>" + u.summary + "</p>" +
        '<div class="meta">' +
          (ready
            ? '<span class="pill ready">جاهز</span><span>' + ar(u.lessons) + " دروس</span><span class=\"arrow\">افتح الباب ←</span>"
            : '<span class="pill soon">قريبًا</span><span>لسه مش منشور</span>') +
        "</div>";
      grid.appendChild(card);
    });
    app.appendChild(grid);

    var foot = el("div", "section-head");
    foot.innerHTML = '<h2 style="font-size:18px">إزاي تستخدمها؟</h2>';
    app.appendChild(foot);
    var how = el("div", "block reveal");
    how.innerHTML =
      '<ul class="klist">' +
        "<li>اقرا الزتونة الأول قبل أي حاجة، هي الخلاصة اللي المفروض تفضل معاك ليلة الامتحان.</li>" +
        "<li>بعدها ارجع للشرح بالعامية لو حاجة مش واضحة، وبعدها الأخطاء الشائعة عشان متقعش فيها.</li>" +
        "<li>اختبر نفسك بالأسئلة السريعة، ولو غلطت في سؤال ارجع للزتونة تاني.</li>" +
        "<li>فعّل «مراجعة سريعة» فوق عشان تشوف الزتونة والأسئلة بس، من غير الشرح.</li>" +
      "</ul>";
    app.appendChild(how);

    revealAll();
    updateProgress(null);
    document.title = "زتونة الكيمياء — تالتة ثانوي";
  }

  /* ---------- unit ---------- */
  function renderUnit(id) {
    var meta = (state.index.units || []).filter(function (u) { return String(u.id) === String(id); })[0];
    if (!meta || meta.status !== "ready") { renderHome(); return; }

    app.innerHTML = '<div class="loading"><div class="spinner"></div>جاري تحميل الباب…</div>';

    fetch(meta.file, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (unit) {
        state.unit = unit;
        paintUnit(unit);
      })
      .catch(function (e) {
        app.innerHTML = '<div class="empty">مش قادر أحمل محتوى الباب. جرّب تحديث الصفحة.<br><small>' + e.message + "</small></div>";
      });
  }

  function paintUnit(unit) {
    app.innerHTML = "";
    document.title = "زتونة · " + unit.title;

    var hero = el("section", "unit-hero reveal");
    hero.innerHTML =
      '<div class="breadcrumb"><a href="#/">الأبواب</a><span>›</span><span>' + unit.label + "</span></div>" +
      '<p class="part">' + unit.part + "</p>" +
      "<h1>" + unit.title + "</h1>" +
      '<p class="tagline">' + unit.tagline + "</p>";
    app.appendChild(hero);

    var nav = el("nav", "lesson-nav");
    nav.setAttribute("aria-label", "دروس الباب");
    unit.lessons.forEach(function (l, i) {
      var a = el("a", "");
      a.href = "#/unit/" + unit.id + "/" + l.id;
      a.dataset.lesson = l.id;
      if (state.done[unit.id + ":" + l.id]) a.classList.add("done");
      a.textContent = ar(i + 1) + ". " + shortTitle(l.title);
      nav.appendChild(a);
    });
    app.appendChild(nav);

    unit.lessons.forEach(function (l, i) { app.appendChild(buildLesson(unit, l, i)); });

    var tail = el("div", "section-head");
    tail.innerHTML = '<h2 style="font-size:18px">خلاص الباب</h2><span>راجع على الزتونة قبل ما تقفل</span>';
    app.appendChild(tail);
    var tip = el("div", "block reveal");
    tip.innerHTML = '<p style="margin:0;font-size:14px;color:var(--muted);line-height:1.9">لو حسّيت إن حاجة ناقصة أو مش مطابقة لكتابك، قول لمحمد يضيفها. الزتونة دي معمولة من كتاب الوزارة، وأي تعديل بيتم في دقايق.</p>';
    app.appendChild(tip);

    revealAll();
    updateProgress(unit);
    wireLessonNav(unit);
    wireQuizzes();
    wireDoneButtons(unit);
    scrollToHashLesson();
  }

  function shortTitle(t) {
    if (t.length <= 34) return t;
    var cut = t.slice(0, 34);
    var sp = cut.lastIndexOf(" ");
    return (sp > 12 ? cut.slice(0, sp) : cut) + "…";
  }

  function buildLesson(unit, l, i) {
    var key = unit.id + ":" + l.id;
    var sec = el("section", "lesson reveal");
    sec.id = "lesson-" + l.id;
    sec.dataset.lesson = l.id;

    var head = el("div", "lesson-head");
    head.innerHTML =
      '<div class="lesson-badge">' + ar(i + 1) + "</div>" +
      "<div>" +
        '<h2>' + l.title + "</h2>" +
        '<div class="range">' + l.num + " · " + l.range + "</div>" +
        (l.tagline ? '<p class="tagline">' + l.tagline + "</p>" : "") +
      "</div>";
    sec.appendChild(head);

    /* الزتونة */
    var z = el("div", "block ztona");
    z.innerHTML =
      '<div class="block-head">' + ico("spark") + "<h3>الزتونة</h3><p class=\"hint\">" + ar(l.ztona.length) + " نقطة تُحفظ</p></div>" +
      '<ol class="zlist">' + l.ztona.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ol>";
    sec.appendChild(z);

    /* الشرح */
    if (l.explain && l.explain.length) {
      var ex = el("div", "block explain");
      ex.innerHTML = '<div class="block-head">' + ico("book") + "<h3>الشرح بالعامية</h3></div>" +
        l.explain.map(function (b) { return "<h4>" + b.h + "</h4><p>" + b.p + "</p>"; }).join("");
      sec.appendChild(ex);
    }

    /* معادلات */
    if (l.equations && l.equations.length) {
      var eq = el("div", "block eq-block");
      eq.innerHTML = '<div class="block-head">' + ico("flask") + "<h3>المعادلات</h3><p class=\"hint\">" + ar(l.equations.length) + " معادلة</p></div>" +
        '<div class="eq-grid">' + l.equations.map(function (e) {
          return '<div class="eq"><div class="lbl">' + e.label + '</div><div class="formula">' + e.eq + "</div>" +
            (e.note ? '<div class="note">' + e.note + "</div>" : "") + "</div>";
        }).join("") + "</div>";
      sec.appendChild(eq);
    }

    /* خامات */
    if (l.ores && l.ores.length) {
      var or = el("div", "block ores-block");
      or.innerHTML = '<div class="block-head">' + ico("layers") + "<h3>خامات الحديد</h3></div>" +
        '<div class="table-wrap"><table><thead><tr><th>الخام</th><th>الصيغة</th><th>نسبة الحديد</th><th>أماكن وجوده في مصر</th></tr></thead><tbody>' +
        l.ores.map(function (o) {
          return "<tr><td>" + o.name + '</td><td class="ltr">' + o.formula + '</td><td class="ltr">' + o.pct + "</td><td>" + o.place + "</td></tr>";
        }).join("") + "</tbody></table></div>";
      sec.appendChild(or);
    }

    /* استخدامات */
    if (l.uses && l.uses.length) {
      var us = el("div", "block uses-block");
      us.innerHTML = '<div class="block-head">' + ico("gem") + "<h3>الأهمية الاقتصادية</h3></div>" +
        '<div class="uses">' + l.uses.map(function (u) {
          return '<div class="use"><span class="el">' + u.el + '</span><span class="txt">' + u.use + "</span></div>";
        }).join("") + "</div>";
      sec.appendChild(us);
    }

    /* أهم النقاط */
    if (l.keyPoints && l.keyPoints.length) {
      var kp = el("div", "block");
      kp.innerHTML = '<div class="block-head">' + ico("check") + "<h3>أهم النقاط</h3></div>" +
        '<ul class="klist">' + l.keyPoints.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
      sec.appendChild(kp);
    }

    /* أخطاء شائعة */
    if (l.mistakes && l.mistakes.length) {
      var ms = el("div", "block");
      ms.innerHTML = '<div class="block-head">' + ico("alert") + "<h3>أخطاء شائعة</h3></div>" +
        '<div class="mistakes">' + l.mistakes.map(function (m) {
          return '<div class="mis"><div class="w"><span class="mark x">✕</span><span>' + m.wrong + "</span></div>" +
            '<div class="r"><span class="mark v">✓</span><span>' + m.right + "</span></div></div>";
        }).join("") + "</div>";
      sec.appendChild(ms);
    }

    /* أسئلة */
    if (l.quiz && l.quiz.length) {
      var qz = el("div", "block");
      qz.innerHTML = '<div class="block-head">' + ico("quiz") + "<h3>أسئلة سريعة</h3><p class=\"hint\">اضغط السؤال تشوف إجابته</p></div>" +
        '<div class="quiz">' + l.quiz.map(function (q, qi) {
          return '<div class="q"><button type="button" aria-expanded="false">' +
            '<span class="qn">' + ar(qi + 1) + "</span><span>" + q.q + '</span><span class="caret">▾</span></button>' +
            '<div class="a"><div><p>' + q.a + "</p></div></div></div>";
        }).join("") + "</div>";
      sec.appendChild(qz);
    }

    /* mark done */
    var foot = el("div", "lesson-foot");
    var btn = el("button", "done-btn");
    btn.type = "button";
    btn.dataset.lesson = l.id;
    btn.setAttribute("aria-pressed", state.done[key] ? "true" : "false");
    btn.innerHTML = '<span class="tick">' + (state.done[key] ? "✓" : "○") + "</span>" + (state.done[key] ? "خلصت الدرس" : "علّم إنك خلصت");
    foot.appendChild(btn);
    var cnt = el("span", "count");
    cnt.textContent = ar(i + 1) + " من " + ar(unit.lessons.length);
    foot.appendChild(cnt);
    sec.appendChild(foot);

    return sec;
  }

  function ico(name) {
    var paths = {
      spark: '<path d="M12 3l1.9 5.2L19 10l-5.1 1.8L12 17l-1.9-5.2L5 10l5.1-1.8z"/>',
      book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v18H6.5A2.5 2.5 0 0 0 4 18.5z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H19"/>',
      flask: '<path d="M9 3h6M10 3v5.2L5.5 17A2 2 0 0 0 7.3 20h9.4a2 2 0 0 0 1.8-3L14 8.2V3"/>',
      layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
      gem: '<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l-3 6 6 12 6-12-3-6"/>',
      check: '<path d="M20 6L9 17l-5-5"/>',
      alert: '<path d="M12 3l9.5 17H2.5z"/><path d="M12 9v5M12 17.2v.1"/>',
      quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 3.4 2.5c-.6.2-.9.8-.9 1.5v.4"/><path d="M12 17v.1"/>'
    };
    return '<span class="block-ico"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (paths[name] || "") + "</svg></span>";
  }

  /* ---------- wiring ---------- */
  function revealAll() {
    var items = app.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (n) { n.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -40px 0px", threshold: 0 });
    items.forEach(function (n) { io.observe(n); });
    // safety net: nothing stays hidden even if the observer misses
    setTimeout(function () { items.forEach(function (n) { n.classList.add("in"); }); }, 1400);
  }

  function wireQuizzes() {
    app.querySelectorAll(".q > button").forEach(function (b) {
      b.addEventListener("click", function () {
        var q = b.parentElement;
        var open = q.classList.toggle("open");
        b.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });
  }

  function wireDoneButtons(unit) {
    app.querySelectorAll(".done-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var lid = b.dataset.lesson;
        var key = unit.id + ":" + lid;
        var on = !state.done[key];
        if (on) state.done[key] = true; else delete state.done[key];
        saveDone();
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.innerHTML = '<span class="tick">' + (on ? "✓" : "○") + "</span>" + (on ? "خلصت الدرس" : "علّم إنك خلصت");
        var link = app.querySelector('.lesson-nav a[data-lesson="' + lid + '"]');
        if (link) link.classList.toggle("done", on);
        updateProgress(unit);
      });
    });
  }

  function wireLessonNav(unit) {
    var links = Array.prototype.slice.call(app.querySelectorAll(".lesson-nav a"));
    if (!links.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.dataset.lesson;
        links.forEach(function (a) { a.classList.toggle("active", a.dataset.lesson === id); });
      });
    }, { rootMargin: "-120px 0px -60% 0px", threshold: 0 });
    app.querySelectorAll(".lesson").forEach(function (s) { io.observe(s); });
  }

  function scrollToHashLesson() {
    var parts = location.hash.split("/");
    var lid = parts[3];
    if (!lid) return;
    var target = document.getElementById("lesson-" + lid);
    if (target) setTimeout(function () { target.scrollIntoView({ behavior: "smooth", block: "start" }); }, 120);
  }

  /* ---------- router ---------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean);
    if (parts[0] === "unit" && parts[1]) renderUnit(parts[1]);
    else renderHome();
  }

  function boot() {
    initTheme();
    initReview();
    loadDone();
    fetch("units.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (idx) {
        state.index = idx;
        window.addEventListener("hashchange", route);
        route();
      })
      .catch(function (e) {
        app.innerHTML = '<div class="empty">مش قادر أحمّل المحتوى.<br><small>' + e.message + "</small></div>";
      });
  }

  boot();
})();
