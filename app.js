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


  function countUp(scope) {
    var nodes = scope.querySelectorAll("[data-count]");
    nodes.forEach(function (n) {
      var target = parseInt(n.getAttribute("data-count"), 10) || 0;
      var start = null;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / 700);
        var val = Math.round(target * (1 - Math.pow(1 - p, 3)));
        n.textContent = ar(val);
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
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
    var total = (unit.lessons || []).length || 1;
    var done = unitDoneCount(unit);
    var pct = Math.round((done / total) * 100);
    // الدايرة بتظهر بس لما يبقى فيه تقدم فعلي — صفر% كانت بتبان كأنها عنصر لسه محمّلش
    chip.hidden = pct === 0;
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
        '<span class="chip">' + mini("layers") + "<strong data-count=\"" + idx.units.length + "\">٠</strong> أبواب</span>" +
        '<span class="chip">' + mini("check") + "<strong data-count=\"" + totalLessons + "\">٠</strong> دروس جاهزة</span>" +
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
    countUp(hero);
    document.title = "زتونة الكيمياء — تالتة ثانوي";
  }

  /* ---------- خلط ترتيب الاختيارات ----------
     الاختيارات بتتخلط مرة واحدة عند تحميل الباب، وبمفتاح ثابت للمتصفح،
     فترتيب السؤال ما بيتغيرش لا في نفس الجلسة ولا لما الطالب يرجع تاني.
     الإجابة الصح بتفضل مربوطة بنصها: بنعيد ترتيب o و owhy مع بعض، و a بيتحدث،
     وبنحتفظ بـ _perm (الترتيب الجديد ← مكانه في الأصل) عشان نرقّي أي إجابات محفوظة قديمة. */
  var LS_SEED = "ztona.shuffle.seed";
  function shuffleSeed() {
    var v = null;
    try { v = localStorage.getItem(LS_SEED); } catch (e) {}
    if (!v) {
      v = String(Date.now()) + ":" + Math.random().toString(36).slice(2);
      try { localStorage.setItem(LS_SEED, v); } catch (e) {}
    }
    return v;
  }
  function hashStr(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffleUnit(unit) {
    if (!unit || unit._shuffled) return unit;
    var seed = shuffleSeed();
    (unit.lessons || []).forEach(function (l) {
      if (!l.exam || !l.exam.length) return;
      var rand = makeRng(hashStr("ztona|" + seed + "|" + unit.id + "|" + l.id));
      l.exam.forEach(function (item) {
        if (!item || !item.o || item.o.length < 2) return;
        var n = item.o.length;
        var perm = [];
        for (var k = 0; k < n; k++) perm.push(k);
        for (var i = n - 1; i > 0; i--) {
          var j = Math.floor(rand() * (i + 1));
          var tmp = perm[i]; perm[i] = perm[j]; perm[j] = tmp;
        }
        var o = perm.map(function (k) { return item.o[k]; });
        var why = item.owhy ? perm.map(function (k) { return item.owhy[k]; }) : item.owhy;
        var na = perm.indexOf(item.a);
        item.o = o;
        if (item.owhy) item.owhy = why;
        item.a = na < 0 ? 0 : na;
        item._perm = perm;
      });
    });
    unit._shuffled = true;
    return unit;
  }
  /* ترقية إجابة محفوظة من قبل الخلط: أرقامها كانت على الترتيب الأصلي */
  function migrateExamRecord(rec, lesson) {
    if (!rec || rec.v === 2 || !rec.answers) return rec;
    var fixed = {};
    Object.keys(rec.answers).forEach(function (k) {
      var qi = parseInt(k, 10);
      var item = lesson.exam[qi];
      var pick = rec.answers[k];
      if (!item || !item._perm) { fixed[k] = pick; return; }
      var inv = [];
      item._perm.forEach(function (orig, npos) { inv[orig] = npos; });
      var npos = inv[pick];
      fixed[k] = npos === undefined ? pick : npos;
    });
    rec.answers = fixed;
    rec.v = 2;
    return rec;
  }

  /* ---------- unit ---------- */
  function renderUnit(id) {
    var meta = (state.index.units || []).filter(function (u) { return String(u.id) === String(id); })[0];
    if (!meta || meta.status !== "ready") { renderHome(); return; }

    app.innerHTML = '<div class="loading"><div class="spinner"></div>جاري تحميل الباب…</div>';

    fetch(meta.file, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (unit) {
        state.unit = shuffleUnit(unit);
        paintUnit(state.unit);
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
    tip.innerHTML = '<p style="margin:0;font-size:14px;color:var(--muted);line-height:1.9">الزتونة دي معمولة من كتاب الوزارة، وبتتحدّث باب باب. لو حاجة مش مطابقة لكتابك، راجع صفحة الدرس تاني قبل ما تحفظها.</p>';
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
    var sec = el("section", "lesson");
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

    /* الزتونة — كل نقطة: رسمة → النقطة → القاعدة جت منين → مثال محلول → اشرحها بكلامك */
    var figs = l.figures || [];
    var figByPoint = {};
    var orphans = [];
    /* ممكن يكون لنفس النقطة أكتر من مخطط — بنعرضهم كلهم، ومفيش مخطط بيتشال أبدًا */
    figs.forEach(function (f, fi) {
      var pt = parseInt(f.point, 10);
      if (!pt || pt < 1 || pt > l.ztona.length) { orphans.push({ n: fi + 1, f: f }); return; }
      (figByPoint[pt] = figByPoint[pt] || []).push({ n: fi + 1, f: f });
    });

    var z = el("div", "block ztona");
    var orphanHtml = orphans.map(function (fg) {
      return '<figure class="fig zp-fig" id="fig-' + fg.f.id + '">' +
        '<figcaption class="fig-head"><span class="fig-num">مخطط ' + ar(fg.n) + '</span>' +
        '<span class="fig-title">' + fg.f.title + '</span></figcaption>' +
        '<div class="fig-canvas">' + fg.f.svg + '</div>' +
        '<p class="fig-cap">' + fg.f.caption + '</p></figure>';
    }).join("");
    var zh = '<div class="block-head">' + ico("spark") + "<h3>الزتونة</h3><p class=\"hint\">" + ar(l.ztona.length) + " نقطة تُحفظ</p></div><ol class=\"zlist\">";
    zh += l.ztona.map(function (t, ti) {
      var rich = typeof t === "object" && t !== null;
      var txt = rich ? t.t : t;
      var figHtml = (figByPoint[ti + 1] || []).map(function (fg) {
        return '<figure class="fig zp-fig" id="fig-' + fg.f.id + '">' +
          '<figcaption class="fig-head"><span class="fig-num">مخطط ' + ar(fg.n) + '</span>' +
          '<span class="fig-title">' + fg.f.title + '</span></figcaption>' +
          '<div class="fig-canvas">' + fg.f.svg + '</div>' +
          '<p class="fig-cap">' + fg.f.caption + '</p></figure>';
      }).join("");
      var extra = "";
      if (rich) {
        if (t.why) extra += '<div class="zp-why"><span class="zp-lbl">' + ico("spark") + 'القاعدة جت منين؟</span><p>' + t.why + '</p></div>';
        if (t.ex) {
          extra += '<details class="zp-ex"><summary>مثال محلول على نمط الامتحان</summary><div class="zp-body">' +
            '<p class="zp-q">' + t.ex.q + '</p><ol>' + (t.ex.steps || []).map(function (s) { return "<li>" + s + "</li>"; }).join("") + '</ol>' +
            '<p class="zp-a">الإجابة: ' + t.ex.a + '</p></div></details>';
        }
        if (t.ask) {
          extra += '<div class="zp-ask"><span class="zp-lbl">اشرحها بكلامك</span><p class="zp-q">' + t.ask + '</p>' +
            '<textarea class="ask-box" rows="2" data-k="' + l.id + ':' + (ti + 1) + '" placeholder="اكتب الفكرة بأسلوبك…"></textarea>' +
            (t.ans ? '<details class="zp-ans"><summary>شوف إجابة نموذجية</summary><div class="zp-body"><p>' + t.ans + '</p></div></details>' : '') +
            '</div>';
        }
      }
      return '<li class="zpoint' + (rich ? ' rich' : '') + '"><div class="zp-head"><span class="zp-num">' + ar(ti + 1) + '</span><p class="zp-text">' + txt + '</p></div>' + figHtml + extra + "</li>";
    }).join("");
    zh += "</ol>" + orphanHtml;
    z.innerHTML = zh;
    sec.appendChild(z);

    z.querySelectorAll(".ask-box").forEach(function (ta) {
      var k = "ztona.ask.v1:" + ta.getAttribute("data-k");
      try { var v = localStorage.getItem(k); if (v) ta.value = v; } catch (e) {}
      ta.addEventListener("input", function () { try { localStorage.setItem(k, ta.value); } catch (e) {} });
    });

    /* الشرح */
    if (l.explain && l.explain.length) {
      var ex = el("div", "block explain");
      ex.innerHTML = '<div class="block-head">' + ico("book") + "<h3>الشرح بالعامية</h3></div>" +
        l.explain.map(function (b) {
          var inner = "<h4>" + b.h + "</h4>" + (b.flag ? '<p class="ex-flag">' + b.flag + "</p>" : "") + "<p>" + b.p + "</p>";
          /* الفقرة اللي فيها علامة بتتقفل في كارت لوحدها عشان العلامة تبان تابعة ليها */
          return b.flag ? '<div class="ex-note">' + inner + "</div>" : inner;
        }).join("");
      sec.appendChild(ex);
    }

    /* معادلات */
    if (l.equations && l.equations.length) {
      var eq = el("div", "block eq-block");
      eq.innerHTML = '<div class="block-head">' + ico("flask") + "<h3>المعادلات</h3><p class=\"hint\">" + ar(l.equations.length) + " معادلة</p></div>" +
        '<div class="eq-grid">' + l.equations.map(function (e) {
          var toks = e.eq.split(" ").map(function (tk, ti) {
            return '<span class="tok" style="--t:' + (ti * 55) + 'ms">' + tk + "</span>";
          }).join(" ");
          return '<div class="eq"><div class="lbl">' + e.label + '</div><div class="formula">' + toks + "</div>" +
            (e.note ? '<div class="note">' + e.note + "</div>" : "") + "</div>";
        }).join("") + "</div>";
      sec.appendChild(eq);
    }

    /* خامات */
    if (l.ores && l.ores.length) {
      var or = el("div", "block ores-block");
      or.innerHTML = '<div class="block-head">' + ico("layers") + "<h3>خامات الحديد</h3></div>" +
        '<div class="table-wrap"><table class="ores-3"><thead><tr><th>الخام</th><th>الصيغة</th><th>نسبة الحديد</th></tr></thead><tbody>' +
        l.ores.map(function (o) {
          return '<tr><td data-label="الخام">' + o.name + '</td><td class="ltr formula-cell" data-label="الصيغة">' + o.formula + '</td><td class="ltr pct-cell" data-label="نسبة الحديد">' + o.pct + "</td></tr>";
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

    /* تمرين التوصيل (جدول الكتاب) */
    if (l.match && l.match.elements && l.match.elements.length) {
      var mt = el("div", "block match-block");
      var h = '<div class="block-head">' + ico("check") + "<h3>" + (l.match.title || "تمرين توصيل") + "</h3>" +
        (l.match.note ? '<p class="hint">' + l.match.note + "</p>" : "") + "</div>";
      h += '<div class="match-table">';
      h += '<div class="match-row match-head"><span class="c1">العنصر</span><span class="c2">التركيب الإلكتروني</span></div>';
      h += l.match.elements.map(function (m, mi) {
        var opts = '<option value="">— اختر —</option>' + l.match.structures.map(function (st) {
          return '<option value="' + st.k + '">' + st.k + ") " + st.v + "</option>";
        }).join("");
        return '<div class="match-row" data-ans="' + m.ans + '"><span class="c1"><b>' + m.n + "</b> " + m.el +
          ' <span class="ltr z">' + m.z + '</span></span><span class="c2"><select class="match-sel" aria-label="تركيب ' + m.el + '">' + opts + "</select></span></div>";
      }).join("");
      h += "</div>";
      h += '<button class="btn match-check" type="button">صحّح التوصيل</button><p class="match-out" role="status"></p>';
      h += '<div class="match-uses"><h4>عمود التركيب الإلكتروني (ب) زي ما هو في الكتاب</h4><ul class="use-list struct-list">' +
        l.match.structures.map(function (st) { return '<li><span class="r">' + st.k + "</span> <span class=\"ltr\">" + st.v + "</span></li>"; }).join("") + "</ul></div>";
      h += '<div class="match-uses"><h4>عمود الاستخدامات (ج) زي ما هو في الكتاب</h4><ol class="use-list">' +
        l.match.uses.map(function (u) { return '<li><span class="r">' + u.r + "</span> " + u.t + "</li>"; }).join("") + "</ol></div>";
      mt.innerHTML = h;
      mt.querySelector(".match-check").addEventListener("click", function () {
        var rows = mt.querySelectorAll(".match-row[data-ans]"), ok = 0;
        for (var i = 0; i < rows.length; i++) {
          var sel = rows[i].querySelector("select");
          var good = sel.value === rows[i].getAttribute("data-ans");
          rows[i].classList.toggle("is-ok", good);
          rows[i].classList.toggle("is-bad", !good && sel.value !== "");
          if (good) ok++;
        }
        var out = mt.querySelector(".match-out");
        out.textContent = "صح " + ar(ok) + " من " + ar(rows.length) + (ok === rows.length ? " — تمام" : "");
      });
      sec.appendChild(mt);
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
    var examLink = el("a", "done-btn exam-btn");
    examLink.href = "#/unit/" + unit.id + "/" + l.id + "/exam";
    var exRec = loadExams()[unit.id + ":" + l.id];
    examLink.innerHTML = exRec && exRec.submitted
      ? '<span class="tick">🎯</span> امتحانك: ' + ar(exRec.score) + " من " + ar(exRec.total)
      : '<span class="tick">✎</span> امتحن نفسك';
    foot.appendChild(examLink);

    var cnt = el("span", "count");
    cnt.textContent = ar(i + 1) + " من " + ar(unit.lessons.length);
    foot.appendChild(cnt);
    sec.appendChild(foot);

    var revN = 0;
    sec.querySelectorAll(".block, .fig").forEach(function (n) {
      if (revN >= 3) return;
      n.classList.add("reveal");
      n.style.transitionDelay = revN * 60 + "ms";
      revN++;
    });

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
  /* الأنيميشن تحسين اختياري: من غير JS كل حاجة ظاهرة، والكلاس ده بيقول للـCSS إن JS شغال */
  function markAnimOn() { document.documentElement.classList.add("anim-on"); }

  /* المخططات: بنأجل رسم الخطوط للمخططات اللي تحت الشاشة بس، ولو أي مخطط ماوصلش
     ليه observer بنشيل التأجيل فيظهر كامل */
  function wireFigures() {
    var targets = Array.prototype.slice.call(app.querySelectorAll(".fig"))
      .map(function (n) { return { el: n, cls: "anim" }; })
      .concat(Array.prototype.slice.call(app.querySelectorAll(".eq .formula"))
        .map(function (n) { return { el: n, cls: "will-anim" }; }));
    if (!targets.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -20px 0px", threshold: 0 });
    targets.forEach(function (t) {
      if (t.el.getBoundingClientRect().top > window.innerHeight * 0.95) {
        t.el.classList.add(t.cls);
        io.observe(t.el);
      }
    });
    /* شبكة أمان: أي عنصر اتأجل ومجاش عليه observer يرجع ظاهر فورًا */
    setTimeout(function () {
      targets.forEach(function (t) {
        if (!t.el.classList.contains("in")) t.el.classList.remove(t.cls);
      });
    }, 800);
  }

  function revealAll() {
    var items = app.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (n) { n.classList.add("in"); });
      wireFigures();
      wireTables();
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -40px 0px", threshold: 0 });
    items.forEach(function (n) { io.observe(n); });
    // safety net: nothing stays hidden even if the observer misses
    setTimeout(function () {
      items.forEach(function (n) {
        if (n.classList.contains("in")) return;
        n.style.transition = "none";
        n.classList.add("in");
      });
    }, 1400);
    wireFigures();
    wireTables();
  }

  // أي جدول لسه أوسع من الكارت: ظل + إشارة "اسحب" عشان مفيش نص يتقص من غير ما يعرف
  function wireTables() {
    app.querySelectorAll(".table-wrap").forEach(function (w) {
      w.classList.remove("is-scrollable");
      var hint = w.nextElementSibling;
      if (!(hint && hint.classList && hint.classList.contains("table-hint"))) {
        hint = document.createElement("p");
        hint.className = "table-hint";
        hint.textContent = "الجدول أوسع من الشاشة — اسحب لليسار تشوف باقي الأعمدة.";
        w.parentNode.insertBefore(hint, w.nextSibling);
      }
      if (w.scrollWidth - w.clientWidth > 2) w.classList.add("is-scrollable");
    });
    var narrow = window.matchMedia("(max-width:560px)").matches;
    app.querySelectorAll(".table-wrap table").forEach(function (t) {
      t.classList.toggle("stacked", narrow && !t.classList.contains("ores-3"));
      if (narrow && !t.dataset.labelled) {
        var heads = [].slice.call(t.querySelectorAll("thead th")).map(function (h) { return h.textContent.trim(); });
        t.querySelectorAll("tbody tr").forEach(function (tr) {
          [].slice.call(tr.children).forEach(function (td, i) {
            if (heads[i] && !td.getAttribute("data-label")) td.setAttribute("data-label", heads[i]);
          });
        });
        t.dataset.labelled = "1";
      }
    });
  }

  window.addEventListener("resize", function () { if (window.__zt) clearTimeout(window.__zt); window.__zt = setTimeout(wireTables, 180); });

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
    var hashLid = (location.hash.split("/")[3] || "");
    var startLink = links.filter(function (a) { return a.dataset.lesson === hashLid; })[0] || links[0];
    if (startLink) startLink.classList.add("active");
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
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (target) setTimeout(function () { target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); }, 140);
  }


  function renderExamRoute(unitId, lessonId) {
    if (state.unit && String(state.unit.id) === String(unitId)) { renderExam(state.unit, lessonId); return; }
    var meta = (state.index.units || []).filter(function (u) { return String(u.id) === String(unitId); })[0];
    if (!meta) { renderHome(); return; }
    app.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل…</div>';
    fetch(meta.file, { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (unit) {
      state.unit = shuffleUnit(unit);
      renderExam(state.unit, lessonId);
    });
  }

  /* ---------- router ---------- */
  function route() {
    stopTick();
    var h = location.hash.replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean);
    if (parts[0] === "unit" && parts[1] && parts[2] && parts[3] === "exam") renderExamRoute(parts[1], parts[2]);
    else if (parts[0] === "unit" && parts[1]) renderUnit(parts[1]);
    else renderHome();
  }

  /* ================= الامتحان ================= */
  var LS_EXAM = "ztona.exam.v1";
  var examTick = null;

  function loadExams() {
    try { return JSON.parse(localStorage.getItem(LS_EXAM) || "{}") || {}; } catch (e) { return {}; }
  }
  function saveExams(o) {
    try { localStorage.setItem(LS_EXAM, JSON.stringify(o)); } catch (e) {}
  }
  function mmss(ms) {
    if (ms < 0) ms = 0;
    var s = Math.round(ms / 1000);
    var m = Math.floor(s / 60);
    var r = s % 60;
    return ar(m) + ":" + (r < 10 ? "٠" : "") + ar(r);
  }
  function stopTick() { if (examTick) { clearInterval(examTick); examTick = null; } }

  /* قفزة فورية لأول الصفحة — من غير smooth عشان متبقاش بطيئة */
  function jumpTop() {
    var de = document.documentElement;
    de.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    /* مرة تانية بعد أول فريم: المتصفح أحيانًا يزحزح الصفحة شوية بعد إعادة الرسم */
    requestAnimationFrame(function () {
      window.scrollTo(0, 0);
      de.style.removeProperty("scroll-behavior");
    });
  }

  function examKey(unit, lessonId) { return unit.id + ":" + lessonId; }

  function gradeExam(rec, lesson, now) {
    var correct = 0;
    lesson.exam.forEach(function (item, i) {
      if (rec.answers[i] === item.a) correct++;
    });
    rec.score = correct;
    rec.total = lesson.exam.length;
    rec.submitted = true;
    rec.finishedAt = now;
    rec.timeUsed = Math.min(now, rec.endsAt) - rec.startedAt;
    return rec;
  }

  function renderExam(unit, lessonId) {
    stopTick();
    var lesson = (unit.lessons || []).filter(function (l) { return l.id === lessonId; })[0];
    if (!lesson || !lesson.exam) { location.hash = "#/unit/" + unit.id; return; }

    var key = examKey(unit, lessonId);
    var all = loadExams();
    var rec = all[key];
    var now = Date.now();

    if (rec) {
      var before = JSON.stringify(rec.answers || {}) + "|" + rec.v;
      rec = migrateExamRecord(rec, lesson);
      if (JSON.stringify(rec.answers || {}) + "|" + rec.v !== before) { all[key] = rec; saveExams(all); }
    }

    if (rec && !rec.submitted && now >= rec.endsAt) {
      rec = gradeExam(rec, lesson, rec.endsAt);
      all[key] = rec; saveExams(all);
    }

    app.innerHTML = "";
    document.title = "امتحان · " + lesson.title;

    var top = el("div", "exam-top");
    top.innerHTML =
      '<a class="back-link" href="#/unit/' + unit.id + '">→ ارجع للباب</a>' +
      '<div class="exam-title">' +
        '<span class="exam-kicker">نموذج امتحان · ' + lesson.num + "</span>" +
        "<h1>" + lesson.title + "</h1>" +
        "<p>" + ar(lesson.exam.length) + " سؤال اختياري · " + ar(20) + " دقيقة</p>" +
      "</div>";
    app.appendChild(top);

    if (!rec) return examIntro(unit, lesson, key);
    if (rec.submitted) return examResult(unit, lesson, rec, key);
    return examRun(unit, lesson, rec, key);
  }

  function examIntro(unit, lesson, key) {
    var card = el("div", "block exam-intro reveal");
    card.innerHTML =
      '<div class="block-head">' + ico("quiz") + "<h3>قبل ما تبدأ</h3></div>" +
      '<ul class="klist">' +
        "<li>" + ar(lesson.exam.length) + " سؤال اختياري، كل سؤال ٤ اختيارات وإجابة واحدة صح.</li>" +
        "<li>المؤقت " + ar(20) + " دقيقة، والامتحان بيتسلم لوحده لما الوقت يخلص.</li>" +
        "<li>تقدر تتنقل بين الأسئلة وتغيّر إجابتك لحد آخر لحظة.</li>" +
        "<li>إجاباتك بتتحفظ، فلو قفلت الصفحة وترجع تكمل من نفس المكان.</li>" +
      "</ul>" +
      '<div class="exam-actions"><button type="button" class="btn-primary" id="startExam">ابدأ الامتحان</button></div>';
    app.appendChild(card);
    revealAll();
    document.getElementById("startExam").addEventListener("click", function () {
      var all = loadExams();
      var now = Date.now();
      all[key] = { startedAt: now, endsAt: now + 20 * 60 * 1000, answers: {}, submitted: false, v: 2 };
      saveExams(all);
      renderExam(state.unit, lesson.id);
      jumpTop();
    });
  }

  function examRun(unit, lesson, rec, key) {
    var bar = el("div", "timerbar");
    bar.innerHTML =
      '<div class="tb-clock"><span class="tb-lbl">الوقت المتبقي</span><strong id="examClock">' + mmss(rec.endsAt - Date.now()) + "</strong></div>" +
      '<div class="tb-progress"><div class="tb-bar" id="examBar"></div></div>' +
      '<div class="tb-count"><span id="answeredCount">٠</span> / ' + ar(lesson.exam.length) + "</div>";
    app.appendChild(bar);

    var nav = el("div", "qnav");
    nav.innerHTML = lesson.exam.map(function (_, i) {
      return '<button type="button" class="qdot" data-goto="' + i + '">' + ar(i + 1) + "</button>";
    }).join("");
    app.appendChild(nav);

    var list = el("div", "exam-list");
    lesson.exam.forEach(function (item, i) {
      var card = el("article", "qx");
      card.id = "qx-" + i;
      card.innerHTML =
        '<div class="qx-h"><span class="qx-n">' + ar(i + 1) + "</span><p>" + item.q + "</p></div>" +
        '<div class="opts">' + item.o.map(function (op, oi) {
          return '<button type="button" class="opt" data-q="' + i + '" data-o="' + oi + '">' +
            '<span class="opt-k">' + ["أ", "ب", "ج", "د"][oi] + "</span><span>" + op + "</span></button>";
        }).join("") + "</div>";
      list.appendChild(card);
    });
    app.appendChild(list);

    var foot = el("div", "exam-foot");
    foot.innerHTML =
      '<button type="button" class="btn-primary" id="submitExam">سلّم الامتحان</button>' +
      '<span class="exam-note" id="examNote">لسه فيه أسئلة مش متجاوبة</span>';
    app.appendChild(foot);

    function paint() {
      var answered = 0;
      lesson.exam.forEach(function (item, i) {
        var pick = rec.answers[i];
        var card = document.getElementById("qx-" + i);
        if (card) {
          card.querySelectorAll(".opt").forEach(function (b) {
            b.classList.toggle("sel", String(rec.answers[i]) === b.dataset.o);
          });
          card.classList.toggle("answered", pick !== undefined);
        }
        var dot = app.querySelector('.qdot[data-goto="' + i + '"]');
        if (dot) dot.classList.toggle("done", pick !== undefined);
        if (pick !== undefined) answered++;
      });
      var c = document.getElementById("answeredCount");
      if (c) c.textContent = ar(answered);
      var barEl = document.getElementById("examBar");
      if (barEl) barEl.style.transform = "scaleX(" + (answered / lesson.exam.length) + ")";
      var note = document.getElementById("examNote");
      if (note) {
        var left = lesson.exam.length - answered;
        note.textContent = left === 0 ? "جاوبت كل الأسئلة ✓" : "باقي " + ar(left) + " سؤال";
        note.classList.toggle("ok", left === 0);
      }
    }

    app.querySelectorAll(".opt").forEach(function (b) {
      b.addEventListener("click", function () {
        rec.answers[b.dataset.q] = parseInt(b.dataset.o, 10);
        var all = loadExams();
        all[key] = rec; saveExams(all);
        paint();
      });
    });

    app.querySelectorAll(".qdot").forEach(function (d) {
      d.addEventListener("click", function () {
        var t = document.getElementById("qx-" + d.dataset.goto);
        if (t) t.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });

    function tick() {
      var left = rec.endsAt - Date.now();
      var clock = document.getElementById("examClock");
      if (clock) {
        clock.textContent = mmss(left);
        clock.parentElement.classList.toggle("warn", left <= 5 * 60 * 1000 && left > 60 * 1000);
        clock.parentElement.classList.toggle("danger", left <= 60 * 1000);
      }
      if (left <= 0) {
        stopTick();
        var all = loadExams();
        all[key] = gradeExam(rec, lesson, rec.endsAt);
        saveExams(all);
        renderExam(state.unit, lesson.id);
      }
    }
    stopTick();
    examTick = setInterval(tick, 1000);
    tick();
    paint();

    document.getElementById("submitExam").addEventListener("click", function () {
      var unanswered = lesson.exam.filter(function (_, i) { return rec.answers[i] === undefined; }).length;
      if (unanswered > 0 && !window.confirm("لسه فيه " + unanswered + " سؤال مش متجاوب. تسلّم برضه؟")) return;
      stopTick();
      var all = loadExams();
      all[key] = gradeExam(rec, lesson, Date.now());
      saveExams(all);
      renderExam(state.unit, lesson.id);
      jumpTop();
    });
  }

  function examResult(unit, lesson, rec, key) {
    jumpTop();
    var pct = Math.round((rec.score / rec.total) * 100);
    var wrong = [];
    lesson.exam.forEach(function (item, i) {
      if (rec.answers[i] !== item.a) wrong.push(i);
    });
    var grade = pct >= 85 ? "ممتاز" : pct >= 70 ? "جيد جدًا" : pct >= 50 ? "محتاج مراجعة" : "راجع الدرس تاني";
    var gradeCls = pct >= 70 ? "good" : pct >= 50 ? "mid" : "low";

    var res = el("div", "result reveal");
    res.innerHTML =
      '<div class="res-ring ' + gradeCls + '">' +
        '<strong>' + ar(rec.score) + "</strong><span>من " + ar(rec.total) + "</span>" +
      "</div>" +
      '<div class="res-body">' +
        '<p class="res-grade ' + gradeCls + '">' + grade + "</p>" +
        '<div class="res-chips">' +
          '<span class="chip">النسبة <strong>' + ar(pct) + "٪</strong></span>" +
          '<span class="chip">الوقت <strong>' + mmss(rec.timeUsed) + "</strong></span>" +
          '<span class="chip">غلط <strong>' + ar(wrong.length) + "</strong></span>" +
        "</div>" +
        '<div class="exam-actions">' +
          (wrong.length ? '<a class="btn-primary" href="#review">شوف غلطاتك</a>' : "") +
          '<button type="button" class="btn-ghost" id="retryExam">أعد الامتحان</button>' +
          '<a class="btn-ghost" href="#/unit/' + unit.id + '">ارجع للدرس</a>' +
        "</div>" +
      "</div>";
    app.appendChild(res);

    if (wrong.length) {
      var rv = el("section", "review");
      rv.id = "review";
      rv.innerHTML = '<h2 class="rev-title">غلطاتك بالتفصيل <span>(' + ar(wrong.length) + ")</span></h2>" +
        wrong.map(function (i) {
          var item = lesson.exam[i];
          var picked = rec.answers[i];
          var pickTxt = picked === undefined ? "مش جاوبت" : item.o[picked];
          var owhy = item.owhy && picked !== undefined ? item.owhy[picked] : "";
          return '<article class="rev">' +
            '<div class="rev-q"><span class="qx-n">' + ar(i + 1) + "</span><p>" + item.q + "</p></div>" +
            '<div class="rev-line bad"><span class="mark x">✕</span><span><b>إجابتك:</b> ' + pickTxt + "</span></div>" +
            (owhy ? '<p class="rev-why-opt"><b>إجابتك غلط لأن:</b> ' + owhy + "</p>" : "") +
            '<div class="rev-line good"><span class="mark v">✓</span><span><b>الصح:</b> ' + item.o[item.a] + "</span></div>" +
            '<p class="rev-why">' + item.why + "</p>" +
            '<a class="rev-link" href="#/unit/' + unit.id + '#' + lesson.id + '">راجع الدرس</a>' +
            "</article>";
        }).join("");
      app.appendChild(rv);
    } else {
      var ok = el("div", "block reveal");
      ok.innerHTML = '<div class="block-head">' + ico("check") + "<h3>كل الإجابات صح</h3></div>" +
        '<p style="margin:0;color:var(--muted);font-size:14px">مفيش غلطات. جرّب تعيد الامتحان بسرعة أكبر، أو ارجع للباب اللي بعده.</p>';
      app.appendChild(ok);
    }

    revealAll();
    var retry = document.getElementById("retryExam");
    if (retry) retry.addEventListener("click", function () {
      var all = loadExams();
      delete all[key];
      saveExams(all);
      renderExam(state.unit, lesson.id);
      jumpTop();
    });
  }

  function boot() {
    markAnimOn();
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
