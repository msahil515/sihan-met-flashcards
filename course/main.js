/* M.Clin.Psy app, in the prep site's look (Sihan, 12 Dec 2026: "this is a very shitty looking ai. The dashboard in the
   met prep was relatively better"). Home is only what he studies from (Sihan, 27 Dec: "I dont need all the paper list and
   course specs on the front opening screen"): search, Continue reading, patient shortcuts, then the topics. The papers,
   marks, practicals, thesis and rules are on one page, Exams (#/exams), opened from the topics. Four tabs only: Home, Notes,
   Books, Tools; search opens full screen from the top bar. Same routes and data as before (app.js), so links into the
   app keep working. Data: window.COURSE from data.js (built by build.py). */
(function () {
  "use strict";
  var C = window.COURSE, main = document.getElementById("main");
  var NOTES = "/sihan-met-flashcards/notes-app/", TEXTBOOKS = "/sihan-psych-notes/";
  var DAY = 864e5, HOUR = 36e5, MIN = 6e4, FKEY = "yf-key";
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var PAGE = {};
  C.pages.forEach(function (p) { PAGE[p.id] = p; });
  var $ = function (id) { return document.getElementById(id); };

  /* Each paper's colour (as rgb, so its glow can fade) and the short name its section leads with. Grey for the pages that are not papers. */
  var LOOK = {
    y1p1: ["255,123,71", "Psychosocial foundations and psychopathology"],
    y1p2: ["255,96,84", "Psychiatry"],
    y1p3: ["90,200,250", "Statistics and research"],
    y2p1: ["185,140,255", "Biology and neuropsychology"],
    y2p2: ["48,209,88", "Behavioral medicine"],
    y2p3: ["255,179,64", "Psychotherapy and counseling"],
    y1prac: ["210,210,215", "Year 1 practical"], y2prac: ["210,210,215", "Year 2 practical"],
    thesis: ["210,210,215", "Thesis"], rules: ["210,210,215", "Rules"]
  };
  var PAPERS = ["y1p1", "y1p2", "y1p3", "y2p1", "y2p2", "y2p3"], REST = ["y1prac", "y2prac", "thesis", "rules"];
  var TABC = { home: "255,123,71", notes: "255,214,10", books: "90,200,250", tools: "185,140,255" };
  /* Home: the covers fanned on each topic's tile (front one first), and the four shortcuts */
  var TILE = {
    symptoms: ["fish-psychopathology", "sims-symptoms", "mclinpsy-perception"], diagnosis: ["icd11-cddr", "dsm5tr-exam-cut", "mclinpsy-icd11"],
    psychiatry: ["kaplan-sadock-pocket", "ahuja-text", "tripathi-text"], cases: ["mclinpsy-workup", "mclinpsy-casewriting", "mclinpsy-proforma", "mclinpsy-kannada"],
    testing: ["mclinpsy-tests", "mclinpsy-scales", "assessment"], therapy: ["counselling-sharf", "mclinpsy-therapy", "therapy"],
    brain: ["pinel-biopsychology", "mclinpsy-pathways", "pinel-figures"], research: ["singh-research-methods", "mclinpsy-thesis", "statistics"],
    exams: ["mclinpsy-oldpapers", "mclinpsy-viva", "mclinpsy-y1p2"], law: ["key-acts-law", "who-prevention", "india-mental-health"],
    general: ["schultz-personality", "baron-social-psychology", "cognitive-eysenck-keane"]
  };
  var QUICK = [
    { t: "Case workup", c: "255,179,64", u: NOTES + "#/read/mclinpsy-workup", ext: true, i: '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 13.5h7M8.5 17h4"/>' },
    { t: "Test cards", c: "48,209,88", u: "#/tools/tests", i: '<rect x="3.5" y="7" width="12" height="13.5" rx="2"/><path d="M8 4h10.5a2 2 0 0 1 2 2v11M6.8 13.8l2 2 3.6-4"/>' },
    { t: "Kannada", c: "255,96,84", u: "#/tools/kn", i: '<path d="M4 5h16v11h-8.5L7 20v-4H4z"/><path d="M8 9h8M8 12h5"/>' },
    { t: "Logbook", c: "90,200,250", u: "#/tools/log", i: '<path d="M6.5 3.5H19v17H6.5A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5zM8.5 3.5v17M12 8h4M12 11.5h4"/>' }
  ];
  function col(rgb) { return "--c:rgb(" + rgb + ");--cr:" + rgb; }

  /* What Home counts down to: the next real date in the course calendar (item 11, calendar.js), to the start of that
     day in India. With no real date ahead it shows the day of the course. */
  var DUE = [];
  function dues() {
    var up = window.CAL ? window.CAL.upcoming() : [];
    DUE = up.filter(function (e) { return !e.w; }).map(function (e) {
      var from = e.d + "T00:00:00+05:30";
      return { from: from, to: new Date(Date.parse(from) + DAY).toISOString(), to_: "go", on: e.on, eb: "Next up: " + e.t,
        tomorrow: "Tomorrow.", today: "Today.", d: e.n || "From your course calendar." };
    });
  }
  var START = Date.parse("2026-12-14T00:00:00+05:30");

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function ymd(d) {
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function istDay(t) { return Math.floor((t + 5.5 * HOUR) / DAY); }
  function pageName(p) { return p.year ? "Year " + p.year + ", " + p.tag : p.tag; }
  function notesLink(slug, at) { return NOTES + "#/read/" + slug + (at ? "?at=" + at : ""); }
  function row(href, rgb, title, sub, ext) {
    return '<a class="row" style="' + col(rgb) + '" href="' + href + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + "><i></i>" +
      '<span class="t">' + esc(title) + "</span>" + (sub ? '<span class="s">' + esc(sub) + "</span>" : "") +
      '<span class="go" aria-hidden="true">' + (ext ? "&#8599;" : "&#8250;") + "</span></a>";
  }

  /* the units of a paper in order, with its Part A / Part B headings, read off the syllabus html */
  function unitsOf(p) {
    var out = [], re = /<h3>([^<]*)<\/h3>|<b class="u">([^<]*?):?<\/b>([^<]*)/g, m;
    while ((m = re.exec(p.html))) {
      if (m[1] != null) { out.push({ part: m[1] }); continue; }
      var k = m[2].match(/^Unit ([IVXL]+),?\s*(.*)$/) || [null, "", m[2]], name = k[2];
      if (!name) name = m[3].trim().split(/[;.]/)[0];   // a unit with no name: its first topic
      out.push({ u: m[2], n: k[1], name: name.charAt(0).toUpperCase() + name.slice(1) });
    }
    return out;
  }
  /* hours, marks and how it's examined, off the paper's meta line */
  function meta(p) {
    var m = (p.html.match(/<div class="paper-meta">([\s\S]*?)<\/div>/) || [])[1] || "";
    var exam = m.split(" · ").filter(function (s) { return /^examined by/.test(s); })[0] || "";
    return { hrs: (m.match(/(\d+) hours?/) || [])[1], mk: m.match(/(\d+) final \+ (\d+) internal = (\d+)/),
      exam: exam && exam.charAt(0).toUpperCase() + exam.slice(1) };
  }

  /* ---------- Home ---------- */
  function home() {
    var h = '<section class="hero" id="top"><div class="hb" id="hb" aria-hidden="true"></div><div class="box in-w">' +
      '<p class="when" id="h-eb">&nbsp;</p><h1 id="h-h">&nbsp;</h1><p class="when" id="h-w"></p>' +
      '<div class="clock" id="clock" role="timer" aria-live="off" hidden><span><b id="k-d"></b><i id="k-dl">days</i></span><span><b id="k-h"></b>hours</span>' +
      '<span><b id="k-m"></b>min</span><span><b id="k-s"></b>sec</span></div></div></section>';
    h += '<div class="in-w front">' + '<div id="duty">' + dutyHTML() + "</div>" + contHTML() + backupCard("", "") +
      '<h2 class="fh">With a patient</h2><nav class="quick" aria-label="With a patient">' + QUICK.map(function (x) {
        return '<a style="' + col(x.c) + '" href="' + x.u + '"' + (x.ext ? ' target="_blank" rel="noopener"' : "") + '><svg viewBox="0 0 24 24" aria-hidden="true">' + x.i + "</svg><span>" + x.t + "</span></a>";
      }).join("") + '</nav><h2 class="fh">What are you studying?</h2><nav class="tiles" aria-label="Topics">' + C.topics.map(tile).join("") + "</nav>" +
      '<div class="offl-end"><p class="offl" id="offl" hidden><i></i><span></span></p><p class="offl-all"><a href="#/tools/offline">Save everything offline &#8250;</a></p></div></div>';
    return h;
  }
  /* one topic on Home: its colour, its name and the covers he knows it by. Exams is a page of its own */
  function tile(t) {
    return '<a class="tile" style="' + col(t.c) + '" href="#/' + (t.id === "exams" ? "exams" : "t/" + t.id) + '"><b>' + esc(t.t) + '</b><span class="fan" aria-hidden="true">' +
      (TILE[t.id] || []).map(cover).join("") + "</span></a>";
  }
  function cover(k) { return COVERS.indexOf(k) < 0 ? "" : '<img src="covers/' + k + '.webp" alt="" width="240" height="360" decoding="async">'; }

  /* ---------- one topic: its notes, then its books, as covers ---------- */
  function topicPage(t) {
    var h = '<div class="tp" style="' + col(t.c) + '"><header class="ph"><div class="in-w"><a class="back" href="#/">&#8249; Home</a><h1 class="big">' + esc(t.t) + '.</h1></div></header><div class="in-w body">';
    if (t.books.length) h += '<h2 class="fh">Books</h2><ul class="cvs cvs-b">' + t.books.map(function (b) {
      var u = TEXTBOOKS + "#book=";
      return '<li><a class="cv" href="' + u + (b.n || b.r) + '">' + cover(b.n || b.r) + "<b>" + esc(b.t) + "</b>" + (b.by ? "<span>" + esc(b.by) + "</span>" : "") + '</a><span class="pair">' +
        (b.n ? '<a href="' + u + b.n + '">Our notes</a>' : "") + (b.r ? '<a href="' + u + b.r + '">Real book</a>' : "") + "</span></li>";
    }).join("") + "</ul>";
    if (t.notes.length) h += '<h2 class="fh">Notes</h2><ul class="cvs">' + t.notes.map(function (x) {
      return '<li><a class="cv" href="' + notesLink(x.slug) + '" target="_blank" rel="noopener">' + cover(x.slug) + "<b>" + esc(x.t) + "</b></a></li>";
    }).join("") + "</ul>";
    if (t.free.length) h += '<h2 class="fh">Free online</h2><ul class="bl">' + t.free.map(function (e) { return bookItem(e, "free"); }).join("") + "</ul>";
    if (t.get.length) h += '<a class="oth" href="#/books?g=' + t.id + '">Books to get &#8250;</a>';
    return h + "</div></div>";
  }

  /* ---------- Exams: everything about the course itself ---------- */
  function exams() {
    var t = C.topics.filter(function (x) { return x.id === "exams"; })[0];
    return '<header class="ph" style="' + col(t.c) + '"><div class="in-w"><a class="back" href="#/">&#8249; Home</a><h1 class="big">Exams.</h1>' +
      '<p class="lead2"><b>The six papers, practicals, thesis and rules.</b></p></div></header><div class="in-w body"><div class="folds">' + PAPERS.map(paperSec).join("") +
      fold("exams", "sec-notes", t.c, "Essay answers, old papers and viva", "All the exam notes in one list", t.notes.length, '<div class="nl">' +
        t.notes.map(function (x) { return row(notesLink(x.slug), t.c, x.t, x.d, true); }).join("") + "</div>") + "</div></div>" + rest();
  }
  function paperSec(id) {
    var p = PAGE[id], L = LOOK[id], M = meta(p), us = unitsOf(p);
    var n = us.filter(function (u) { return u.u; }).length;
    var h = '<div class="pgrid"><div>' + (L[1] !== p.title ? '<p class="full">' + esc(p.title) + "</p>" : "") +
      '<div class="specs">' + spec(n, n === 1 ? "unit" : "units");
    if (M.hrs) h += spec(M.hrs, "hour paper");
    if (M.mk) h += spec(M.mk[3], "marks: " + M.mk[1] + " final, " + M.mk[2] + " internal");
    h += "</div>" + (M.exam ? '<p class="exam">' + esc(M.exam) + ".</p>" : "") +
      '<div class="acts"><a class="btn" href="#/p/' + id + '">Open ' + esc(p.tag) + '</a><a class="btn ghost" href="#/p/' + id + '?s=n">Notes</a>' +
      (C.books.papers[id] ? '<a class="btn ghost" href="#/p/' + id + '?s=b">Books</a>' : "") + "</div></div>";
    h += '<ol class="units" aria-label="Units">' + us.map(function (u) {
      if (u.part) return '<li class="part">' + esc(u.part) + "</li>";
      return '<li><a href="#/p/' + id + "?u=" + encodeURIComponent(u.u) + '"><span>' + esc(u.n) + "</span>" + esc(u.name) + "</a></li>";
    }).join("") + "</ol></div>";
    return fold("exams", "sec-" + id, L[0], L[1], pageName(p), n, h);
  }
  /* one fold: a row that opens in place, one at a time per page. The open one is remembered until the app is closed */
  function fold(tab, id, rgb, title, sub, n, body) {
    return '<details class="fold" name="f-' + tab + '" id="' + id + '" style="' + col(rgb) + '"><summary><i></i><span class="t">' + esc(title) +
      '</span><span class="s">' + esc(sub) + "</span>" + (n ? '<b class="fn">' + n + "</b>" : "") + '</summary><div class="fb">' + body + "</div></details>";
  }
  function openFold(id, go) {
    var d = $(id);
    if (!d || d.tagName !== "DETAILS") return;
    d.open = true;
    if (go) d.scrollIntoView({ block: "start", behavior: "instant" });
  }
  main.addEventListener("toggle", function (e) {
    var d = e.target;
    if (!d.classList || !d.classList.contains("fold")) return;
    var k = "fold:" + d.getAttribute("name");
    try {
      if (d.open) sessionStorage.setItem(k, d.id);
      else if (sessionStorage.getItem(k) === d.id) sessionStorage.removeItem(k);
    } catch (x) { /* private mode */ }
    // the one above closed and pulled this one up out of sight
    if (d.open && d.getBoundingClientRect().top < 60) d.scrollIntoView({ block: "start", behavior: "instant" });
  }, true);

  /* Continue reading: the last page in Notes and in Textbooks, the later one first (both apps keep their place in this
     browser's storage: Notes nfe:last + nfe:place, Textbooks pn-last) */
  function stored(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  /* what he's posted to today, off the weekly posting in the course calendar */
  var dutyDay;
  function dutyHTML() {
    dutyDay = new Date().getDate();
    var w = CAL.duty();
    if (!w) return "";
    return '<a class="duty" href="#/tools/cal"><small>' + esc(w.day + ", " + w.name) + "</small><b>" + esc(w.now || "Nothing set for today") + "</b>" +
      (w.hol ? "<span>Public holiday today: " + esc(w.hol) + ". Check if it's on.</span>" : "") +
      (w.next ? "<span>Tomorrow: " + esc(w.next) + "</span>" : "") + "</a>";
  }
  function contHTML() {
    var out = [], slug = localStorage.getItem("nfe:last"), pl = (stored("nfe:place") || {})[slug] || {}, tb = stored("pn-last"), B = {};
    if (slug && C.names[slug]) out.push({ at: pl.t || 0, href: notesLink(slug), ext: true, cv: slug, k: "Notes", t: C.names[slug],
      s: [pl.s, pl.p && pl.n ? "page " + pl.p + " of " + pl.n : ""].filter(Boolean).join(", ") });
    C.topics.forEach(function (t) { (t.books || []).forEach(function (b) { if (b.n) B[b.n] = b.t; if (b.r) B[b.r] = b.t; }); });
    if (tb && tb.book) out.push({ at: tb.at || 0, href: TEXTBOOKS + "#book=" + tb.book + "&resume", cv: tb.book, k: "Textbooks", t: B[tb.book] || tb.b || "Your last book",
      s: tb.t || "Chapter " + tb.num });
    if (!out.length) return "";
    out.sort(function (a, b) { return b.at - a.at; });
    return '<div class="conts">' + out.map(function (x, i) {
      return '<a class="cont' + (i ? " cont2" : "") + '" href="' + esc(x.href) + '"' + (x.ext ? ' target="_blank" rel="noopener"' : "") + ">" + cover(x.cv) + "<div><small>" +
        (i ? "" : "Continue reading, ") + x.k + "</small><b>" + esc(x.t) + "</b>" + (x.s ? "<span>" + esc(x.s) + "</span>" : "") + "</div></a>";
    }).join("") + "</div>";
  }

  /* the logbook backup reminder, on Home and on Tools (logbook.js says when it's due) */
  function backupCard(a, z) {
    var due = LOGBOOK.due();
    if (!due) return "";
    return a + '<div class="bk-card" id="bk-card"><h3>Back up your logbook</h3><p>' + due.n + (due.n === 1 ? " entry is" : " entries are") +
      " only on this phone" + (due.last ? ". Last backup: " + esc(due.last) : " and there's no backup yet") + ". Lose the phone and they're gone.</p>" +
      '<div class="acts">' + (LOGBOOK.canShare() ? '<button type="button" class="btn" data-bk="share">Send to Drive or WhatsApp</button>' : "") +
      '<button type="button" class="btn ghost" data-bk="save">Save to Downloads</button></div></div>' + z;
  }
  function backupDot() { var t = document.querySelector('.tabbar a[data-t="tools"]'); if (t) t.classList.toggle("dot", !!LOGBOOK.due()); }
  main.addEventListener("click", function (e) {
    var b = e.target.closest("[data-bk]");
    if (!b) return;
    var how = b.getAttribute("data-bk");
    LOGBOOK.backup(how).then(function () {
      $("bk-card").innerHTML = "<h3>Backed up</h3><p>" + (how === "share" ? "Sent. I'll remind you again in a week if you add more." :
        "It's in this phone's Downloads. Copy it to your Drive too, so it's safe if you lose the phone.") + "</p>";
      backupDot();
    }, function () {});   // closed the share sheet: the reminder stays
  });
  function spec(n, u) {
    return '<div class="spec"><div class="n" data-count="' + n + '">' + n + '</div><div class="u">' + esc(u) + "</div></div>";
  }
  function rest() {
    function stat(n, suf, u, go) {
      return '<a class="stat" href="' + go + '"><span class="n" data-count="' + n + '" data-suf="' + suf + '">' + n + suf + '</span><span class="u">' + esc(u) + "</span></a>";
    }
    return '<section class="sec" id="sec-rest"><div class="in-w"><h2 class="rv">The rest of the course.</h2>' +
      '<p class="lead2 rv"><b>Two practicals, the thesis and the rules.</b> And the three things Year 1 can\'t go without.</p>' +
      '<div class="stats rv">' +
      stat(21, "", "core tests. The HOD's certificate on all of them, or no Year 1 exams", "#/p/y1prac?u=The 21 core tests") +
      stat(5, "", "psychodiagnostic records. One child case, one neuropsychological; 100 marks", "#/p/y1prac") +
      stat(80, "%", "attendance in each year, counting every academic activity, or no exam that year", "#/p/rules") + "</div>" +
      '<div class="rows rv">' + REST.map(function (id) {
        var p = PAGE[id];
        return row("#/p/" + id, LOOK[id][0], LOOK[id][1], p.title);
      }).join("") + "</div></div></section>";
  }

  /* the countdown: to whatever's next, else the day of the course */
  var ticker = 0;
  function tick() {
    var h1 = $("h-h");
    if (!h1) { clearInterval(ticker); return; }
    if (new Date().getDate() !== dutyDay) $("duty").innerHTML = dutyHTML();   /* left open past midnight */
    var now = Date.now(), next = null, eb, line, when, ms = 0;
    DUE.some(function (x) { if (Date.parse(x.to) > now) { next = x; return true; } return false; });
    if (next && Date.parse(next.from) > now) {
      ms = Date.parse(next.from) - now;
      // the headline counts calendar days in India (no reporting time is known); the clock runs to the start of that day
      var d = Math.floor(ms / DAY), cal = istDay(Date.parse(next.from)) - istDay(now);
      eb = next.eb; line = cal > 1 ? cal + " days to " + next.to_ + "." : next.tomorrow; when = "<b>" + esc(next.on) + ".</b> " + esc(next.d);
      $("k-d").textContent = d; $("k-dl").textContent = d === 1 ? "day" : "days"; $("k-h").textContent = pad(Math.floor(ms % DAY / HOUR));
      $("k-m").textContent = pad(Math.floor(ms % HOUR / MIN)); $("k-s").textContent = pad(Math.floor(ms % MIN / 1000));
      $("clock").setAttribute("aria-label", d + " days " + Math.floor(ms % DAY / HOUR) + " hours to go");
    } else if (next) {
      eb = next.eb.replace(/^Next up/, "Today"); line = next.today; when = "<b>Today.</b> " + esc(next.d);
    } else {
      eb = "DIMHANS Dharwad";
      line = "Day " + (Math.floor((now - START) / DAY) + 1) + ".";
      when = "";
    }
    $("clock").hidden = !ms;
    if (h1.textContent !== line) h1.textContent = line;
    if ($("h-eb").textContent !== eb) $("h-eb").textContent = eb;
    if ($("h-w").innerHTML !== when) $("h-w").innerHTML = when;
  }

  /* the brain of points of light behind the countdown, made once and moved into each new Home */
  var B = null, canvas = null, bio = null;
  function brainLayout() {
    if (!B) return;
    B.set({ cx: innerWidth > 700 ? 0.82 : 0.8, cy: 0.5, scale: innerWidth > 700 ? 1 : 0.85 });
  }
  function mountBrain() {
    var hb = $("hb");
    if (!window.Brain || !hb) return;
    if (!B) { canvas = document.createElement("canvas"); B = Brain.create(canvas); B.view(-0.3, 0.14); }
    hb.appendChild(canvas);
    brainLayout();
    if (bio) bio.disconnect();
    bio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) B.start(); else B.stop(); }); });
    bio.observe(hb);
  }
  function unmountBrain() { if (bio) bio.disconnect(); if (B) B.stop(); }
  addEventListener("resize", function () { if ($("hb")) { brainLayout(); B && B.draw(); } });

  /* "Offline ready": asks the service worker whether every file the app needs is saved on this phone */
  function offline() {
    var el = $("offl");
    if (!el || !("serviceWorker" in navigator)) return;
    function show(ok, text) { el.hidden = false; el.classList.toggle("ok", ok); el.lastChild.textContent = text; }
    var all = OFFL.line();
    if (all) { show(all[0], all[1]); return; }
    show(false, "Saving for offline");
    navigator.serviceWorker.ready.then(function (reg) {
      if (!reg.active) return;
      var ch = new MessageChannel();
      ch.port1.onmessage = function (e) {
        if (!$("offl") || OFFL.line()) return;
        if (e.data && e.data.ready) show(true, "Offline ready: saved on this phone");
        else show(false, "Not saved for offline yet. Open once on wifi");
      };
      reg.active.postMessage("ready?", [ch.port2]);
    });
  }

  /* ---------- one paper: units, then its notes, then its books ---------- */
  function bookItem(e, kind) {
    var h = '<li class="bk" data-t="' + esc(e.t) + '">';
    if (kind === "have") {
      h += '<a href="' + TEXTBOOKS + (e.tb ? "#book=" + e.tb : "") + '"><b>' + esc(e.t) + "</b>" +
        (e.by ? ' <span class="by">' + esc(e.by) + "</span>" : "") +
        '<span class="ed">In Textbooks' + (e.ed ? ": " + esc(e.ed) : "") + " &#8250;</span></a>";
    } else if (kind === "free") {
      h += '<a href="' + esc(e.url) + '" target="_blank" rel="noopener"><b>' + esc(e.t) + "</b>" +
        (e.by ? ' <span class="by">' + esc(e.by) + "</span>" : "") +
        '<span class="ed">Free' + (e.ed ? ": " + esc(e.ed) : "") + " &#8599;</span></a>";
    } else {
      h += "<b>" + esc(e.t) + "</b>" + (e.by ? ' <span class="by">' + esc(e.by) + "</span>" : "") +
        '<span class="ed">' + esc(e.ed) + "</span>";
    }
    if (e.note) h += '<span class="note">' + esc(e.note) + "</span>";
    return h + "</li>";
  }
  function booksFor(id, withRefs) {
    var b = C.books.papers[id], p = PAGE[id], h = "";
    if (!b) return "";
    if (b.get && b.get.length) h += '<h3 class="bh">Get these</h3><ul class="bl">' + b.get.map(function (e) { return bookItem(e, "get"); }).join("") + "</ul>";
    if (b.have && b.have.length) h += '<h3 class="bh">Already in Textbooks</h3><ul class="bl">' + b.have.map(function (e) { return bookItem(e, "have"); }).join("") + "</ul>";
    if (b.free && b.free.length) h += '<h3 class="bh">Free online</h3><ul class="bl">' + b.free.map(function (e) { return bookItem(e, "free"); }).join("") + "</ul>";
    if (b.note) h += '<p class="small">' + esc(b.note) + "</p>";
    if (withRefs && p.refs.length) {
      h += '<details class="refs"><summary>RCI\'s full list for this paper (' + p.refs.length +
        " titles, as RCI prints them)</summary><ul>" + p.refs.map(function (r) { return "<li>" + r + "</li>"; }).join("") + "</ul></details>";
    }
    return h;
  }
  function notesFor(p) {
    var rgb = LOOK[p.id][0];
    var h = '<div class="nl">' + row(notesLink("mclinpsy-syllabus", p.at), rgb, "This " + (p.year ? "part" : "section") + " in the RCI syllabus",
      "RCI Syllabus: M.Clin.Psy, Paper by Paper", true);
    p.notes.forEach(function (n) { h += row(notesLink(n.slug, n.at), rgb, n.t, n.d, true); });
    return h + "</div>";
  }
  function paper(id, opts) {
    var p = PAGE[id], L = LOOK[id], hasBooks = !!C.books.papers[id];
    var h = '<div style="' + col(L[0]) + '"><header class="ph"><div class="in-w"><a class="back" href="#/exams">&#8249; Exams</a>' +
      '<p class="eyebrow"><i></i><span><b>' + esc(pageName(p)) + ".</b></span></p><h1>" + esc(L[1]) + ".</h1>" +
      (L[1] !== p.title ? '<p class="full">' + esc(p.title) + "</p>" : "") + "</div></header>" +
      '<nav class="pjump" aria-label="Parts of this page"><div class="in-w"><div class="jumps"><button type="button" data-go="u">Syllabus</button>' +
      '<button type="button" data-go="n">Notes</button>' + (hasBooks ? '<button type="button" data-go="b">Books</button>' : "") + "</div></div></nav>" +
      '<div class="in-w body"><section id="u" class="syl">' + p.html + "</section>" +
      '<section id="n"><h2 class="sh">Notes for this.</h2>' + notesFor(p) + (vivaRows(id) ? '<div class="nl">' + vivaRows(id) + "</div>" : "") + "</section>" +
      (hasBooks ? '<section id="b"><h2 class="sh">Books for this.</h2>' + booksFor(id, true) + "</section>" : "") + "</div></div>";
    setTimeout(function () {
      if (opts.u) spot(opts.u);
      else if (opts.s && $(opts.s)) $(opts.s).scrollIntoView({ block: "start" });
    }, 0);
    return h;
  }
  /* scroll to and light up the unit / test / book a link pointed at */
  function spot(label) {
    var want = label.toLowerCase(), hit = null;
    main.querySelectorAll("p.unit, ol.tests li, li.bk, .syl h3").forEach(function (el) {
      if (hit) return;
      var k = el.classList.contains("bk") ? el.getAttribute("data-t") : (el.querySelector("b.u") || el).textContent;
      if (k.toLowerCase().replace(/:$/, "").trim() === want) hit = el;
    });
    if (hit) {
      if (hit.closest("details.fold")) hit.closest("details.fold").open = true;
      hit.scrollIntoView({ block: "center" });
      hit.classList.add("flash");
      setTimeout(function () { hit.classList.remove("flash"); }, 2200);
    }
  }

  /* ---------- tab pages ---------- */
  function tabHead(rgb, title, lead) {
    return '<header class="ph" style="' + col(rgb) + '"><div class="in-w"><h1 class="big">' + title + '</h1><p class="lead2">' + lead + "</p></div></header>";
  }
  /* folded by what he's studying (topics.json); paper numbers only under Exams. Same names and order in both tabs */
  function notesTab(opts) {
    var h = tabHead(TABC.notes, "Notes.", "<b>Pick what you're studying.</b>") + '<div class="in-w body"><div class="folds">';
    C.topics.forEach(function (t) {
      var ours = (t.books || []).filter(function (b) { return b.n; }), n = t.notes.length + ours.length;
      if (!n) return;
      h += fold("notes", "n-" + t.id, t.c, t.t, t.d, n, '<div class="nl">' + t.notes.map(function (x) { return row(notesLink(x.slug), t.c, x.t, x.d, true); }).join("") +
        ours.map(function (b) { return row(TEXTBOOKS + "#book=" + b.n, t.c, b.t, "Our notes" + (b.by ? " on " + b.by : "") + ", chapter by chapter. Opens in Textbooks"); }).join("") + "</div>" +
        (t.id === "exams" ? '<h3 class="bh">Syllabus, notes and books for each paper</h3>' + paperRows(t.c) : other("books", t)));
    });
    return h + '</div><div class="acts th-acts" style="' + col(TABC.notes) + '"><a class="btn" href="' + NOTES + '" target="_blank" rel="noopener">Open the Notes app</a></div></div>';
  }
  function paperRows(rgb) {
    return '<div class="nl">' + C.pages.map(function (p) { return row("#/p/" + p.id, rgb, LOOK[p.id][1], pageName(p)); }).join("") + "</div>";
  }
  /* the same topic in the other tab */
  function other(tab, t) {
    var n = tab === "books" ? t.books.length + t.get.length + t.free.length : t.notes.length;
    return n ? '<a class="oth" href="#/' + tab + "?g=" + t.id + '">' + esc(t.t) + " in " + (tab === "books" ? "Books" : "Notes") + " &#8250;</a>" : "";
  }
  /* one card per book: our notes and the real book side by side */
  function pairItem(b) {
    return '<li class="bk" data-t="' + esc(b.t) + '"><b>' + esc(b.t) + "</b>" + (b.by ? ' <span class="by">' + esc(b.by) + "</span>" : "") +
      (b.note ? '<span class="note">' + esc(b.note) + "</span>" : "") + '<span class="pair">' +
      (b.n ? '<a href="' + TEXTBOOKS + "#book=" + b.n + '">Our notes</a>' : "") + (b.r ? '<a href="' + TEXTBOOKS + "#book=" + b.r + '">Real book</a>' : "") + "</span></li>";
  }
  function booksTab(opts) {
    var h = tabHead(TABC.books, "Books.", "<b>Pick what you're studying.</b>") + '<div class="in-w body"><div class="folds">';
    C.topics.forEach(function (t) {
      var n = t.books.length + t.get.length + t.free.length, b = "";
      if (t.id === "exams") { h += fold("books", "b-exams", t.c, t.t, "The book list for each paper, with RCI's own", 0, paperRows(t.c)); return; }
      if (!n) return;
      if (t.books.length) b += '<h3 class="bh">In Textbooks</h3><ul class="bl">' + t.books.map(pairItem).join("") + "</ul>";
      if (t.free.length) b += '<h3 class="bh">Free online</h3><ul class="bl">' + t.free.map(function (e) { return bookItem(e, "free"); }).join("") + "</ul>";
      if (t.get.length) b += '<h3 class="bh">To get</h3><ul class="bl">' + t.get.map(function (e) { return bookItem(e, "get"); }).join("") + "</ul>";
      h += fold("books", "b-" + t.id, t.c, t.t, t.db || t.d, n, b + other("notes", t));
    });
    h += '</div><p class="small">' + esc(C.books.intro) + '</p><div class="acts th-acts" style="' + col(TABC.books) + '"><a class="btn" href="' + TEXTBOOKS + '">Open the Textbooks app</a></div></div>';
    if (opts.b) setTimeout(function () { spot(opts.b); }, 0);
    return h;
  }
  var TOOLS = [
    { g: "With a patient", l: [
      { id: "hx", t: "Case history tick list", d: "What to ask next, a few words a line. Tick as you go" },
      { u: "/sihan-met-flashcards/dx/", t: "ICD-11 Diagnosis", d: "Add symptoms as you hear them and it shows which ICD-11 requirements are met, not met or still to ask, what else it could be, and a summary to copy. Also why one medicine is picked over another. Adults and children. Works offline once opened" },
      { id: "maps", t: "ICD-11 Maps and audio", d: "A picture for every group and every disorder. Tap a group and its types branch out, tap a type for WHO's full list of symptoms, specifiers and codes. 94 disorders have a map with audio. For a viva, send viva on WhatsApp" },
      { u: "/sihan-met-flashcards/cases/", t: "ICD-11 Cases", d: "Learn ICD-11 with hardly any reading: a short story, pick the answer, see what decides it. 110 cases on psychosis, mood, anxiety, OCD and trauma. The ones you get wrong come back. Works offline once opened" },
      { id: "tests", t: "Test cards: the 21 core tests", d: "How to give, score and read each one, the usual mistakes and the viva questions" },
      { n: ["mclinpsy-scales"], t: "Rating scale cards: 32 scales", d: "HAM-D, Y-BOCS, PANSS, AUDIT, CIWA-Ar and the rest of your PDF, plus DIVA-5: how to give and score each one, cut-offs, mistakes and viva questions. Opens in Notes" },
      { id: "calc", t: "Age and quotient calculators", d: "Chronological age from date of birth, then ratio IQ, VSMS social quotient or developmental quotient" },
      { id: "kn", t: "Kannada phrasebook", d: "What to say for the history, the MSE and the test room, and what patients mean, with the Dharwad way of saying it" },
      { n: ["mclinpsy-proforma"], t: "DIMHANS IDD proforma in Kannada", d: "The 7-page child work-up in the form's order: what to say, what to write, what to ask next and what to watch for. Opens in Notes" },
      { n: ["mclinpsy-proforma", "pf-miles"], t: "Milestones and reflexes on one page", d: "The 20 on the DIMHANS form with the Kannada line and what counts, the ones it leaves out, and when each reflex comes and goes. Opens in Notes" },
      { n: ["mclinpsy-workup", "wk-idd"], t: "DIMHANS IDD proforma, filled in", d: "All 7 pages filled in for a made-up 12-year-old, with what to ask and why each line is written that way. Opens in Notes" },
      { n: ["final-assessment-11", "a11-hmse"], t: "HMSE: Hindi Mental State Examination", d: "Every item with its points, cut-offs, scores by schooling, and the original Hindi form. Opens in Notes" },
      { id: "geno", t: "Genogram maker", d: "Add the family members one by one and it draws the genogram: generations, illness, deaths, who lives together, how they get on, and the key. Save it as a picture" },
      { n: ["mclinpsy-workup", "wk-geno"], t: "Genogram guide", d: "All the symbols on one page, what to ask the family in order, and one example from the history to the finished drawing. Opens in Notes" },
      { id: "tk", t: "Therapy kit", d: "Session plans for each therapy, and the format for your 5 therapy records with two worked records" }] },
    { g: "Exams and thesis", l: [
      { id: "viva", t: "Viva practice", d: "What the examiners ask on each paper and when you present a case. Say it out loud, then check" },
      { id: "th", t: "Thesis kit", d: "RCI's rules and a month-by-month plan, 40 topic ideas, finding papers, methods and ethics, SPSS step by step, writing it up" }] },
    { g: "Course admin", l: [
      { id: "log", t: "Logbook", d: "Cases, tests and therapy hours with your supervisor's sign-off, and your count of records and core tests" },
      { id: "cal", t: "Course calendar", d: "Your weekly posting, then exams, records due, internals and the thesis steps in date order, with reminders on your phone's calendar" },
      { id: "ru", t: "Course rules", d: "Attendance, the minimum cases and hours, internal marks, the pass mark, resits and attempts, with an attendance and a pass-mark calculator" },
      { id: "files", t: "Your files", d: "Every file you've sent me on WhatsApp, sorted by type. Books and your documents open with the passphrase. Needs internet, unless you've saved everything offline" },
      { id: "offline", t: "Save everything offline", d: "One tap on wifi saves this app, every Notes book, Textbooks and your files on this device. After that it updates itself once a day" }]
      .concat(DriveSync.on ? [{ id: "sync", t: "Sync phone and tab", d: "Sign in once with Google on each device. Your place, marks, viva marks and calendar match on both, and patient data too, locked with a passphrase" }] : [], [
      { u: "/sihan-met-flashcards/downloads/", t: "Downloads", d: "The Tests and Psych Arcade APKs, the textbook PDFs, and the links to open every app. Needs internet" }]) }
  ];
  /* the maps are their own pages; in a frame they stay in this app, and back comes out here */
  window.MAPS_HOME = "#/tools";
  function mapsView(g) { return '<iframe class="mapf" title="ICD-11 maps" src="/sihan-met-flashcards/icd-map/' + (g ? "#" + esc(g) : "") + '"></iframe>'; }
  function toolsTab() {
    return tabHead(TABC.tools, "Tools.", "<b>For the ward, the exams and the paperwork.</b>") + '<div class="in-w body">' + backupCard("", "") +
      TOOLS.map(function (g) {
        return '<section class="grp tgrp"><h2 class="tg-h">' + esc(g.g) + '</h2><div class="rows">' + g.l.map(function (t) {
          return row(t.id ? "#/tools/" + t.id : t.n ? notesLink(t.n[0], t.n[1]) : t.u, TABC.tools, t.t, t.d, !t.id);
        }).join("") + "</div></section>";
      }).join("") + "</div>";
  }
  /* item 2: one card per core test (same cards as the Notes book mclinpsy-tests, built into data.js) */
  var TESTS = C.tests || [], TGROUPS = C.testgroups || [], TEST = {};
  TESTS.forEach(function (t, i) { TEST[t.id] = i; });
  function testsList() {
    var h = '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools">&#8249; Tools</a>' +
      '<h1 class="big">Test cards.</h1><p class="lead2"><b>All 21 core tests.</b> How to give, score and read each one, the usual mistakes and the viva questions.</p></div></header><div class="in-w body">';
    TGROUPS.forEach(function (g) {
      h += '<section class="grp tgrp"><p class="eyebrow"><i></i><span><b>' + esc(g.g) + '.</b></span></p><div class="rows">' + g.ids.map(function (id) {
        var t = TESTS[TEST[id]];
        return t ? row("#/tools/tests/" + id, TABC.tools, t.n + ". " + t.t, t.m) : "";
      }).join("") + "</div></section>";
    });
    return h + "</div></div>";
  }
  function testCard(id) {
    if (!(id in TEST)) return testsList();
    var i = TEST[id], t = TESTS[i], prev = TESTS[i - 1], next = TESTS[i + 1];
    var h = '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools/tests">&#8249; Test cards</a>' +
      '<p class="eyebrow"><i></i><span><b>Core test ' + t.n + " of 21.</b></span></p><h1>" + esc(t.t) + ".</h1></div></header>" +
      '<div class="in-w body"><section class="syl tcard">' + t.html + "</section>" +
      '<div class="rows tnav">' + (next ? row("#/tools/tests/" + next.id, TABC.tools, "Next: " + next.n + ". " + next.t, "") : "") +
      (prev ? row("#/tools/tests/" + prev.id, TABC.tools, "Previous: " + prev.n + ". " + prev.t, "") : "") +
      row(notesLink("mclinpsy-tests", t.id), TABC.tools, "All 21 cards as one book in Notes", "Test Cards: the 21 Core Tests", true) + "</div></div></div>";
    return h;
  }
  /* item 8: the Therapy kit (the Notes book mclinpsy-therapy is the source; build.py lists its parts and plans in data.js) */
  var TK = C.therapy || [];
  function tkList() {
    var h = '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools">&#8249; Tools</a>' +
      '<h1 class="big">Therapy kit.</h1><p class="lead2"><b>For the therapy room and your 5 records.</b> Each plan opens in Notes: who it suits, the measures, ' +
      "what you do each session, what to say, and what to write in the record.</p></div></header><div class=\"in-w body\">";
    TK.forEach(function (part) {
      h += '<section class="grp tgrp"><p class="eyebrow"><i></i><span><b>' + esc(part.t) + '.</b> ' + esc(part.d) + '</span></p><div class="rows">' +
        part.plans.map(function (x) { return row(notesLink("mclinpsy-therapy", x.id), TABC.tools, x.t, "", true); }).join("") + "</div></section>";
    });
    return h + '<div class="rows">' + row(notesLink("mclinpsy-therapy"), TABC.tools, "The whole kit as one book in Notes", "Therapy Kit", true) + "</div></div></div>";
  }
  /* item 9: the Thesis kit (the Notes book mclinpsy-thesis is the source; build.py lists its parts and sections in data.js) */
  var TH = C.thesis || [];
  function thList() {
    var h = '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools">&#8249; Tools</a>' +
      '<h1 class="big">Thesis kit.</h1><p class="lead2"><b>From topic to bound copy.</b> Each section opens in Notes: RCI\'s rules and your timeline, ' +
      "a topic that works at DIMHANS, papers, methods and ethics, SPSS on a practice dataset, and writing it up.</p></div></header><div class=\"in-w body\">";
    TH.forEach(function (part) {
      h += '<section class="grp tgrp"><p class="eyebrow"><i></i><span><b>' + esc(part.t) + '.</b> ' + esc(part.d) + '</span></p><div class="rows">' +
        part.secs.map(function (x) { return row(notesLink("mclinpsy-thesis", x.id), TABC.tools, x.t, "", true); }).join("") + "</div></section>";
    });
    return h + '<div class="rows">' + row(notesLink("mclinpsy-thesis"), TABC.tools, "The whole kit as one book in Notes", "Thesis Kit", true) + "</div></div></div>";
  }
  /* item 10: Course rules, what RCI leaves out (the Notes book mclinpsy-rules is the source; build.py lists its parts in data.js),
     plus two calculators: days you can still miss at 80% attendance, and the final marks you need for 50% of a head */
  var RU = C.rules || [], RUKEY = "mclinpsy-rules-calc";
  var HEADS = { paper: [70, 30, "a theory paper"], p1: [70, 30, "the Year 1 practical"], p2: [140, 60, "the Year 2 practical"], th: [70, 30, "the thesis"] };
  function ruList() {
    var h = '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools">&#8249; Tools</a>' +
      '<h1 class="big">Course rules.</h1><p class="lead2"><b>What RCI leaves out.</b> Two calculators first, then each section opens in Notes. Where RCI is silent, ' +
      "the rule is RGUHS's old M.Phil one until RGUHS posts the M.Clin.Psy ordinance.</p></div></header><div class=\"in-w body\">";
    h += '<section class="calc"><h2>1. Attendance</h2>' +
      '<label>Working days in this year (the department sets this)<input type="number" id="ru-tot" min="1" max="366" inputmode="numeric"></label>' +
      '<label>Days missed so far this year<input type="number" id="ru-abs" min="0" max="366" inputmode="numeric"></label>' +
      '<div class="out" id="ru-aout">Enter the working days in the year.</div>' +
      "<p class=\"small\">RCI: at least 80% in each year, counting all academic activities, to sit that year's exam. Casual leave: at most 15 days a year, 30 over the two years. " +
      "Count casual leave as missed unless DIMHANS tells you it does not count. Both numbers stay on this phone.</p></section>";
    h += '<section class="calc"><h2>2. Pass mark</h2>' +
      '<label>Which head<select id="ru-head"><option value="paper">A theory paper (70 final + 30 internal)</option>' +
      '<option value="p1">Year 1 practical (70 + 30)</option><option value="p2">Year 2 practical (140 + 60)</option>' +
      '<option value="th">Research thesis (70 + 30)</option></select></label>' +
      '<label>Your internal marks<input type="number" id="ru-int" min="0" max="60" inputmode="numeric"></label>' +
      '<div class="out" id="ru-pout">Enter your internal marks.</div>' +
      "<p class=\"small\">RGUHS's M.Phil rule: at least 50% of each head's total (internal plus final) in every paper, practical, record set and the thesis. " +
      "RCI's M.Clin.Psy document sets no pass mark, so ask whether RGUHS also wants a minimum in the final alone. The records are all internal: 50 of 100 to pass.</p></section>";
    RU.forEach(function (part) {
      h += '<section class="grp tgrp"><p class="eyebrow"><i></i><span><b>' + esc(part.t) + '.</b> ' + esc(part.d) + '</span></p><div class="rows">' +
        part.secs.map(function (x) { return row(notesLink("mclinpsy-rules", x.id), TABC.tools, x.t, "", true); }).join("") + "</div></section>";
    });
    setTimeout(wireRules, 0);
    return h + '<div class="rows">' + row(notesLink("mclinpsy-rules"), TABC.tools, "The whole book in Notes", "Course Rules: What RCI Leaves Out", true) + "</div></div></div>";
  }
  function wireRules() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(RUKEY)) || {}; } catch (e) {}
    if (saved.tot) $("ru-tot").value = saved.tot;
    if (saved.abs !== undefined && saved.abs !== "") $("ru-abs").value = saved.abs;
    function whole(id) { var v = $(id).value; return v === "" ? null : Math.floor(+v); }
    function att() {
      var t = whole("ru-tot"), a = whole("ru-abs") || 0, o = $("ru-aout");
      try { localStorage.setItem(RUKEY, JSON.stringify({ tot: $("ru-tot").value, abs: $("ru-abs").value })); } catch (e) { /* private mode */ }
      if (!t || t < 1) { o.textContent = "Enter the working days in the year."; return; }
      if (a > t) { o.textContent = "Days missed can't be more than the working days."; return; }
      var max = Math.floor(t / 5), left = max - a;
      o.innerHTML = left >= 0 ?
        "<b>You can miss " + left + " more day" + (left === 1 ? "" : "s") + " this year</b><span>80% of " + t + " = at least " + (t - max) +
          " days present, so at most " + max + " missed. You have missed " + a + ".</span>" :
        "<b>Short by " + (-left) + " day" + (left === -1 ? "" : "s") + "</b><span>At most " + max + " of " + t + " can be missed and you have missed " + a +
          ". Below 80% you can't sit this year's exam: talk to the HoD now.</span>";
    }
    function pass() {
      var hd = HEADS[$("ru-head").value], i = whole("ru-int"), o = $("ru-pout");
      if (i === null) { o.textContent = "Enter your internal marks."; return; }
      if (i < 0 || i > hd[1]) { o.textContent = "Internal marks for " + hd[2] + " go from 0 to " + hd[1] + "."; return; }
      var half = (hd[0] + hd[1]) / 2, need = Math.max(0, half - i);
      o.innerHTML = "<b>You need " + need + " of " + hd[0] + " in the final</b><span>" + i + " internal + " + need + " final = " + half + " of " + (hd[0] + hd[1]) +
        " (50%). That is " + Math.round(need / hd[0] * 100) + "% of the final alone; the safe plan is " + hd[0] / 2 + " of " + hd[0] + " in the final by itself.</span>";
    }
    ["ru-tot", "ru-abs"].forEach(function (id) { $(id).addEventListener("input", att); });
    ["ru-head", "ru-int"].forEach(function (id) { $(id).addEventListener("input", pass); });
    att(); pass();
  }
  /* item 4: the Kannada phrasebook (same lines as the Notes book mclinpsy-kannada, built into data.js from kannada.json) */
  var KN = C.kannada || { groups: [], secs: [] }, KNI = {};
  KN.secs.forEach(function (x, i) { KNI[x.id] = i; });
  function knList() {
    var h = '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools">&#8249; Tools</a>' +
      '<h1 class="big">Kannada.</h1><p class="lead2"><b>For the ward and the test room.</b> What to say at each step of a workup, and what patients mean.</p></div></header><div class="in-w body">' +
      '<details class="knhow"><summary>How to use it (and how Dharwad Kannada differs)</summary><ul>' + KN.how + "</ul></details>";
    KN.groups.forEach(function (g) {
      h += '<section class="grp tgrp"><p class="eyebrow"><i></i><span><b>' + esc(g.g) + '.</b></span></p><div class="rows">' + g.ids.map(function (id) {
        var x = KN.secs[KNI[id]];
        return x ? row("#/tools/kn/" + id, TABC.tools, x.t, x.n + " lines") : "";
      }).join("") + "</div></section>";
    });
    return h + '<div class="rows">' + row(notesLink("mclinpsy-kannada"), TABC.tools, "The whole phrasebook as one book in Notes", "Kannada Phrasebook", true) + "</div></div></div>";
  }
  function knSec(id, opts) {
    if (!(id in KNI)) return knList();
    var i = KNI[id], x = KN.secs[i], prev = KN.secs[i - 1], next = KN.secs[i + 1];
    var h = '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools/kn">&#8249; Kannada</a>' +
      '<p class="eyebrow"><i></i><span><b>' + esc(x.g) + ".</b></span></p><h1>" + esc(x.t) + ".</h1></div></header>" +
      '<div class="in-w body"><section class="knsec">' + x.html + "</section>" +
      '<div class="rows tnav">' + (next ? row("#/tools/kn/" + next.id, TABC.tools, "Next: " + next.t, "") : "") +
      (prev ? row("#/tools/kn/" + prev.id, TABC.tools, "Previous: " + prev.t, "") : "") + "</div></div></div>";
    if (opts.f) setTimeout(function () {
      var el = $(opts.f);
      if (!el) return;
      el.scrollIntoView({ block: "center" });
      el.classList.add("flash");
      setTimeout(function () { el.classList.remove("flash"); }, 2200);
    }, 0);
    return h;
  }
  /* item 7: viva practice (same sets as the Notes book mclinpsy-viva, built into data.js from viva.json + the test cards).
     A set page lists every question (tap to see the answer); Practise is a drill: say it out loud, show the answer, then
     Knew it or Again. Again ones come back at the end of the round. Marks stay on this phone: id -> 1 knew, 0 again. */
  var VV = C.viva || { sets: [], how: [] }, VS = {}, VKEY = "mclinpsy-viva";
  VV.sets.forEach(function (s, i) { VS[s.id] = i; });
  function vmarks() { try { return JSON.parse(localStorage.getItem(VKEY)) || {}; } catch (e) { return {}; } }
  function vsave(m) { try { localStorage.setItem(VKEY, JSON.stringify(m)); } catch (e) { /* private mode: marks just don't stick */ } }
  function vitems(s) { return s.groups.reduce(function (a, g) { return a.concat(g.items.map(function (it) { it.g = g.t; return it; })); }, []); }
  function vcount(s, m) {
    var c = { k: 0, miss: 0 };
    vitems(s).forEach(function (it) { if (m[it.id] === 1) c.k++; else if (m[it.id] === 0) c.miss++; });
    return c;
  }
  function vsub(s, m) {
    var c = vcount(s, m);
    return s.n + " questions" + (c.k ? " · " + c.k + " known" : "") + (c.miss ? " · " + c.miss + " to go again" : "");
  }
  function vans(it) {
    return '<p class="va">' + esc(it.a) + "</p>" +
      (it.push ? '<p class="vp"><b>If they push:</b> <i>' + esc(it.push[0]) + "</i> " + esc(it.push[1]) + "</p>" : "") +
      (it.trap ? '<p class="vt"><b>Trap:</b> ' + esc(it.trap) + "</p>" : "") +
      (it.more ? '<a class="vm" href="' + notesLink(it.more[0], it.more[1]) + '" target="_blank" rel="noopener">More depth: ' + esc(it.more[2]) + " &#8599;</a>" : "");
  }
  function vivaList() {
    var m = vmarks(), h = '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools">&#8249; Tools</a>' +
      '<h1 class="big">Viva.</h1><p class="lead2"><b>What the examiners ask,</b> for each paper and for presenting your cases. Say the answer out loud, then check it.</p></div></header><div class="in-w body">' +
      '<details class="knhow"><summary>How to practise</summary><ul>' + VV.how.map(function (x) { return "<li><b>" + esc(x[0]) + ".</b> " + esc(x[1]) + "</li>"; }).join("") + "</ul></details>";
    [1, 2].forEach(function (yr) {
      h += '<section class="grp tgrp"><p class="eyebrow"><i></i><span><b>Year ' + yr + '.</b></span></p><div class="rows">' +
        VV.sets.filter(function (s) { return s.year === yr; }).map(function (s) { return row("#/tools/viva/" + s.id, TABC.tools, s.t, vsub(s, m)); }).join("") + "</div></section>";
    });
    return h + '<div class="rows">' + row(notesLink("mclinpsy-viva"), TABC.tools, "Every set as one book in Notes", "Viva Practice", true) + "</div></div></div>";
  }
  function vivaSet(id, opts) {
    if (!(id in VS)) return vivaList();
    var s = VV.sets[VS[id]], m = vmarks(), c = vcount(s, m);
    var h = '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools/viva">&#8249; Viva</a>' +
      '<p class="eyebrow"><i></i><span><b>Year ' + s.year + ", " + s.n + " questions.</b></span></p><h1>" + esc(s.t) + '.</h1><p class="full">' + esc(s.intro) + "</p>" +
      '<div class="acts vacts"><a class="btn" href="#/tools/viva/' + id + '/go">Practise all ' + s.n + "</a>" +
      (c.miss ? '<a class="btn ghost" href="#/tools/viva/' + id + '/go?m=miss">Go again on the ' + c.miss + " you missed</a>" : "") + "</div>" +
      (c.k || c.miss ? '<p class="small">' + c.k + " known, " + c.miss + ' to go again. <button type="button" class="vclear" data-vclear="' + id + '">Clear my marks</button></p>' : "") +
      '</div></header><div class="in-w body">';
    s.groups.forEach(function (g) {
      h += '<section class="grp tgrp"><p class="eyebrow"><i></i><span><b>' + esc(g.t) + '.</b></span></p>' + g.items.map(function (it) {
        return '<details class="vq' + (m[it.id] === 1 ? " vk" : m[it.id] === 0 ? " vx" : "") + '" id="' + it.id + '"><summary>' + esc(it.q) + "</summary>" + vans(it) + "</details>";
      }).join("") + "</section>";
    });
    h += '<div class="rows tnav">' + row(notesLink("mclinpsy-viva", "v-" + id), TABC.tools, "This set in Notes", "Viva Practice", true) + "</div></div></div>";
    if (opts.f) setTimeout(function () {
      var el = $(opts.f);
      if (!el) return;
      el.open = true;
      el.scrollIntoView({ block: "center" });
      el.classList.add("flash");
      setTimeout(function () { el.classList.remove("flash"); }, 2200);
    }, 0);
    return h;
  }
  var vd = null;  // the drill in progress: set, queue, position, first-time tallies
  function vivaDrill(id, opts) {
    if (!(id in VS)) return vivaList();
    var s = VV.sets[VS[id]], m = vmarks(), its = vitems(s);
    if (opts.m === "miss") its = its.filter(function (it) { return m[it.id] === 0; });
    if (!its.length) its = vitems(s);
    for (var i = its.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = its[i]; its[i] = its[j]; its[j] = t; }
    vd = { s: s, q: its, i: 0, total: its.length, knew: 0, again: {}, open: false };
    setTimeout(vdraw, 0);
    return '<div style="' + col(TABC.tools) + '"><header class="ph vdh"><div class="in-w"><a class="back" href="#/tools/viva/' + id + '">&#8249; ' + esc(s.t) + "</a>" +
      '<div class="vbar" aria-hidden="true"><i id="vbar"></i></div><p class="eyebrow"><i></i><span id="vpos"></span></p></div></header>' +
      '<div class="in-w body"><section class="vcard" id="vcard" aria-live="polite"></section></div></div>';
  }
  function vdraw() {
    var box = $("vcard");
    if (!box || !vd) return;
    var done = vd.i >= vd.q.length, n = Object.keys(vd.again).length;
    $("vbar").style.width = Math.round(100 * Math.min(vd.i, vd.q.length) / vd.q.length) + "%";
    if (done) {
      $("vpos").innerHTML = "<b>Round done.</b>";
      box.innerHTML = '<h2 class="vdone">You knew ' + vd.knew + " of " + vd.total + " first time.</h2>" +
        '<p class="small">' + (n ? "The " + n + " you marked Again stay in your missed pile until you get them." : "Nothing left in your missed pile for this set.") + "</p>" +
        '<div class="acts vacts">' + (n ? '<button type="button" class="btn" data-vd="miss">Go again on the ' + n + "</button>" : "") +
        '<a class="btn' + (n ? " ghost" : "") + '" href="#/tools/viva/' + vd.s.id + '">Back to the set</a></div>';
      return;
    }
    var it = vd.q[vd.i];
    $("vpos").innerHTML = "<b>Question " + Math.min(vd.i + 1, vd.q.length) + " of " + vd.q.length + ".</b> " + esc(it.g);
    box.innerHTML = '<h2 class="vqq">' + esc(it.q) + "</h2>" +
      (vd.open ? '<div class="vbody">' + vans(it) + '</div><div class="acts vacts"><button type="button" class="btn ghost" data-vd="again">Again</button>' +
        '<button type="button" class="btn" data-vd="knew">Knew it</button></div>'
        : '<p class="small">Say your answer out loud first, the way you would to the examiner.</p><div class="acts vacts"><button type="button" class="btn" data-vd="show">Show the answer</button></div>');
  }
  main.addEventListener("click", function (e) {
    var b = e.target.closest("[data-vd],[data-vclear]");
    if (!b) return;
    if (b.hasAttribute("data-vclear")) {
      var s = VV.sets[VS[b.getAttribute("data-vclear")]], m = vmarks();
      vitems(s).forEach(function (it) { delete m[it.id]; });
      vsave(m); draw(parse());
      return;
    }
    var a = b.getAttribute("data-vd");
    if (!vd) return;
    if (a === "show") { vd.open = true; vdraw(); return; }
    if (a === "miss") {
      var miss = vd.q.filter(function (it) { return vd.again[it.id]; }).filter(function (it, i, arr) { return arr.indexOf(it) === i; });
      vd = { s: vd.s, q: miss, i: 0, total: miss.length, knew: 0, again: {}, open: false };
      vdraw(); window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    var it = vd.q[vd.i], mk = vmarks(), first = vd.q.indexOf(it) === vd.i;
    if (a === "knew") { mk[it.id] = 1; if (first) vd.knew++; delete vd.again[it.id]; }
    else { mk[it.id] = 0; vd.again[it.id] = 1; if (first) vd.q.push(it); }
    vsave(mk);
    vd.i++; vd.open = false; vdraw();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  /* the viva sets for a paper page (Year 2 Paper I has its theory set and the neuro case set) */
  function vivaRows(pid) {
    var m = vmarks();
    return VV.sets.filter(function (s) { return s.p === pid; }).map(function (s) {
      return row("#/tools/viva/" + s.id, LOOK[pid][0], "Viva practice: " + s.t, vsub(s, m));
    }).join("");
  }
  /* item 3: the logbook (logbook.js, shared with the old look; stays on this phone) */
  function logbook(parts) {
    var v = window.LOGBOOK.view(parts), list = v.title === "Logbook";
    return '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w">' +
      (list ? '<a class="back" href="#/tools">&#8249; Tools</a>' : '<a class="back" href="#/tools/log">&#8249; Logbook</a>') +
      '<h1 class="big">' + esc(v.title) + '.</h1>' + (v.lead ? '<p class="lead2">' + esc(v.lead) + "</p>" : "") +
      '</div></header><div class="in-w body lb">' + v.html + "</div></div>";
  }
  function calendar(parts) {
    var v = window.CAL.view(parts), list = v.title === "Course calendar";
    return '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w">' +
      (list ? '<a class="back" href="#/tools">&#8249; Tools</a>' : '<a class="back" href="#/tools/cal">&#8249; Calendar</a>') +
      '<h1 class="big">' + esc(v.title) + '.</h1>' + (v.lead ? '<p class="lead2">' + esc(v.lead) + "</p>" : "") +
      '</div></header><div class="in-w body lb">' + v.html + "</div></div>";
  }
  /* genogram maker (geno.js) */
  function geno(parts) {
    var v = window.GENO.view(parts);
    return '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w">' +
      (v.list ? '<a class="back" href="#/tools">&#8249; Tools</a>' : '<a class="back" href="#/tools/geno">&#8249; All genograms</a>') +
      '<h1 class="big">' + esc(v.title) + '.</h1>' + (v.lead ? '<p class="lead2">' + esc(v.lead) + "</p>" : "") +
      '</div></header><div class="in-w body lb gn">' + v.html + "</div></div>";
  }
  /* case history tick list (Sihan, 31 Dec: "realize instantly what the next thing to do is"). Few words, nothing else on
     the page. Only the ticks are kept, on this device, so a locked screen doesn't lose the place.
     The icon at the end of a line opens how to ask it in Kannada and how to report it (HXD, from hx.py), one line at a time. */
  /* [heading, lines, what belongs under it]. Headings and order follow the DIMHANS Out-Patient Brief Work-Up form and its
     Physical Examination Chart (1 Jan); the lines under them come from Sihan's own case history format */
  var HX = [
    ["Details", ["Top of the form: date, unit, hospital number", "Name, age, sex", "Marital status", "Education, years studied", "Occupation", "Monthly income", "Religion, language", "Place: urban or rural"], "Who the patient is"],
    ["Source of referral", ["Who sent them here?"], ""],
    ["Informants", ["Name, relationship", "Contact number", "How long they've known the patient", "Reliable? Enough information?"], "Who is telling you, and how far to trust it"],
    ["Chief complaints", ["Patient: what brings you here?", "Family: what have you seen?", "Since when? (each one)"], "Their words, oldest first"],
    ["HOPI", ["Last completely well", "Onset: sudden or slow", "Course: constant or in episodes", "Precipitating factors", "Each complaint in detail", "Low or very high mood", "Voices, suspicion", "Suicidal thoughts, self-harm", "Harm to others", "Fits, head injury, fever", "Biological: sleep, appetite, weight", "Social: work, self-care", "Legal: police or court case", "Treatment: medicines, dose, how long", "Temple or healer visits", "Negative history"], "This episode only, from the first change till today"],
    ["Past history", ["Same problem before?", "Fully well in between?", "Past admissions, medicines, ECT", "Past suicide attempts", "Medical: BP, sugar, thyroid, surgery", "Drug allergies"], "Earlier episodes and other illnesses"],
    ["Family history", ["Genogram: grandparents, parents, siblings", "Parents related by blood?", "Mental illness, suicide, alcohol", "Who's at home, any conflict", "What the family thinks caused it"], "About relatives, not the patient"],
    ["Personal history", ["Birth, milestones", "Childhood: night terrors, sleep walking, breath holding", "Childhood: inattention, fighting, bullying", "Childhood health: infections, fits, chorea", "School", "Work history", "Menstrual history, for women", "Sexual history, in private", "Marriage", "Children", "Habits: alcohol, tobacco, other drugs, last use"], "Their life in order, from birth"],
    ["Premorbid personality", ["With family, friends, work", "Hobbies, interests", "Usual mood", "Character", "Well adjusted?"], "What they were like before they fell ill"],
    ["MSE", ["General appearance, behaviour", "Psychomotor activity", "Speech", "Thought", "Perception", "Mood, affect", "Orientation, attention, memory", "General information, abstract thinking", "Judgment", "Insight"], "Only what you see and hear today"],
    ["Physical examination chart", ["Conscious, cooperative, oriented", "Built, nourishment, height, weight, BMI", "P I C K L E", "Pupils, fundus", "Vitals: PR, RR, BP, temperature, SpO2", "CVS, RS, PA, genito-urinary", "Neurological examination, tremor", "Identification marks", "Injuries, reports, other details"], "From the doctor's notes"],
    ["Before they go", ["Anything I missed?", "See patient and family separately", "Any suicide or violence risk: tell your senior before they leave"], ""]
  ];
  var HXKEY = "mclinpsy-hx", hxOn = [];   /* the ticked lines, in the order they were ticked */
  try { hxOn = JSON.parse(localStorage.getItem(HXKEY)) || []; } catch (e) { /* private mode */ }
  var HXF = [["Inter", '"Inter", system-ui, sans-serif'], ["Cabin", '"Cabin", sans-serif'], ["Literata", '"Literata", serif'], ["Phone font", "system-ui, sans-serif"]], HXS = [13, 14, 15, 16, 18, 20, 22];
  var hxLook = { f: 0, s: 2 };   /* font and size, as places in HXF and HXS */
  try { hxLook = Object.assign(hxLook, JSON.parse(localStorage.getItem(HXKEY + "-look"))); } catch (e) { /* private mode */ }
  function hxLooks() {
    var d = main.querySelector(".hx");
    d.style.setProperty("--hf", HXF[hxLook.f][1]); d.style.setProperty("--hs", HXS[hxLook.s] + "px");
    d.querySelectorAll("[data-hxf]").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.hxf === hxLook.f); });
    d.querySelectorAll("[data-hxs]").forEach(function (b) { b.disabled = !HXS[hxLook.s + +b.dataset.hxs]; });
  }
  function hxHow(t) {
    var x = HXD[t], go = x.links ? '<div class="hx-go">' + x.links.map(function (l) { return '<a href="' + notesLink("mclinpsy-workup", l[1]) + '" target="_blank" rel="noopener">' + esc(l[0]) + " &#8250;</a>"; }).join("") + "</div>" : "";
    return (x.say.length ? "" : go) + x.ask.map(function (q) {
      return '<div class="hx-q"><h3>Ask' + (q.who ? " <span>" + esc(q.who) + "</span>" : "") + '</h3><p class="k" lang="kn">' + esc(q.kn) + "</p><p>" + esc(q.ro) + "</p>" +
        (q.dwro ? '<p class="d"><b>Dharwad:</b> ' + esc(q.dwro) + "</p>" : "") + "</div>";
    }).join("") + (x.see ? '<p class="see">' + esc(x.see) + "</p>" : "") +
      (x.say.length ? '<div class="hx-q"><h3>Report</h3>' + x.say.map(function (s) { return "<p>\u201c" + esc(s) + "\u201d</p>"; }).join('<p class="or">or</p>') + "</div>" : "") +
      /* the MSE ones: the words to write, and the way into the full guide */
      (x.words ? '<div class="hx-q"><h3>' + esc(x.head) + "</h3><dl>" + x.words.map(function (w) { return "<dt>" + esc(w[0]) + "</dt><dd>" + esc(w[1]) + "</dd>"; }).join("") + "</dl></div>" : "") +
      (x.short ? '<div class="hx-q"><h3>Short forms</h3><dl>' + x.short.map(function (w) { return "<dt>" + esc(w[0]) + "</dt><dd>" + esc(w[1]) + "</dd>"; }).join("") + "</dl></div>" : "") + (x.say.length ? go : "");
  }
  function hxOpen(b) {   /* b = the icon to open; none = close */
    main.querySelectorAll(".hx-how").forEach(function (d) { d.remove(); });
    main.querySelectorAll("[data-hxi]").forEach(function (i) { i.setAttribute("aria-expanded", i === b); });
    if (!b) return;
    b.parentNode.insertAdjacentHTML("afterend", '<div class="hx-how">' + hxHow(b.dataset.hxi) + "</div>");
    var r = b.parentNode.getBoundingClientRect(), over = b.parentNode.nextSibling.getBoundingClientRect().bottom - innerHeight + 90;
    var by = r.top < 110 ? r.top - 110 : Math.min(over, r.top - 110);   /* show the whole box, but never push its line off the top */
    if (r.top < 110 || over > 0) window.scrollBy({ top: by, behavior: still ? "instant" : "smooth" });
  }
  function hxView() {
    return '<div class="hx" style="' + col(TABC.tools) + '"><div class="hx-top"><div class="in-w"><a class="back" href="#/tools">&#8249; Tools</a>' +
      '<span><button type="button" id="hx-aa" aria-expanded="false" aria-label="Font and text size">Aa</button><button type="button" id="hx-new">New patient</button></span></div>' +
      '<div class="in-w hx-look" hidden><div>' + HXF.map(function (f, i) { return '<button type="button" data-hxf="' + i + '" style="font-family:' + esc(f[1]) + '">' + f[0] + "</button>"; }).join("") + "</div>" +
      '<div><button type="button" data-hxs="-1" aria-label="Smaller text">A&#8722;</button><button type="button" data-hxs="1" aria-label="Bigger text">A+</button></div></div></div><div class="in-w body"><h1 class="hx-t">Case history</h1>' +
      HX.map(function (g) {
        return "<section>" + (HXD[g[0]] ? '<div class="hx-r hx-h"><h2>' + esc(g[0]) + '</h2><button type="button" class="hx-i" data-hxi="' + esc(g[0]) + '" aria-expanded="false">How to report</button></div>' : "<h2>" + esc(g[0]) + "</h2>") + (g[2] ? '<p class="hx-s">' + esc(g[2]) + "</p>" : "") + g[1].map(function (t) {
          return '<div class="hx-r"><button type="button" class="hx-l" role="checkbox" aria-checked="' + (hxOn.indexOf(t) >= 0) + '" data-hx="' + esc(t) + '"><i></i><span>' + esc(t) + '</span></button><button type="button" class="hx-i" data-hxi="' + esc(t) + '" aria-expanded="false" aria-label="How to ask and report: ' + esc(t) + '">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 9.5h8M8 12.7h5"/></svg></button></div>';
        }).join("") + "</section>";
      }).join("") + "</div></div>";
  }
  /* the next line = the first unticked one after the last tick; at the end, the first one that was skipped */
  function hxNext(jump) {
    var l = [].slice.call(main.querySelectorAll(".hx-l")), at = -1, n;
    l.forEach(function (b, i) {
      b.setAttribute("aria-checked", hxOn.indexOf(b.dataset.hx) >= 0);
      b.classList.remove("next");
      if (b.dataset.hx === hxOn[hxOn.length - 1]) at = i;
    });
    function open(b) { return b.getAttribute("aria-checked") === "false"; }
    n = l.slice(at + 1).filter(open)[0] || l.filter(open)[0];
    if (!n) return;
    n.classList.add("next");
    var y = n.getBoundingClientRect().top;
    if (jump || y < 110 || y > innerHeight * .6) window.scrollTo({ top: scrollY + y - innerHeight * .35, behavior: jump || still ? "instant" : "smooth" });
  }
  main.addEventListener("click", function (e) {
    var b = e.target.closest("[data-hx]"), i, c = e.target.closest("[data-hxi], [data-hxf], [data-hxs], #hx-aa");
    if (c && c.dataset.hxi) return hxOpen(c.getAttribute("aria-expanded") === "true" ? null : c);
    if (c && c.id) { i = main.querySelector(".hx-look"); i.hidden = !i.hidden; c.setAttribute("aria-expanded", !i.hidden); return; }
    if (c) {
      if (c.dataset.hxf) hxLook.f = +c.dataset.hxf; else hxLook.s += +c.dataset.hxs;
      try { localStorage.setItem(HXKEY + "-look", JSON.stringify(hxLook)); } catch (x) { /* private mode */ }
      return hxLooks();
    }
    if (b) { i = hxOn.indexOf(b.dataset.hx); if (i >= 0) hxOn.splice(i, 1); else hxOn.push(b.dataset.hx); }
    else if (e.target.id === "hx-new" && (!hxOn.length || confirm("Clear all the ticks?"))) { hxOn = []; window.scrollTo({ top: 0, behavior: "instant" }); }
    else return;
    try { localStorage.setItem(HXKEY, JSON.stringify(hxOn)); } catch (x) { /* private mode */ }
    hxOpen();
    hxNext();
  });
  function calc() {
    var h = '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools">&#8249; Tools</a>' +
      '<h1 class="big">Calculators.</h1><p class="lead2"><b>Age first,</b> then ratio IQ, SQ or DQ.</p></div></header><div class="in-w body">';
    h += '<section class="calc"><h2>1. Chronological age</h2>' +
      '<label>Date of birth<input type="date" id="dob"></label>' +
      '<label>Date of testing<input type="date" id="dot"></label>' +
      '<div class="out" id="ca-out">Enter the date of birth.</div>' +
      '<p class="small">Worked the way most test manuals do it: test date minus birth date, borrowing 30 days for a month and 12 months for a year. Days are left out of the months total; check your test\'s manual for its own rule on rounding days.</p></section>';
    h += '<section class="calc"><h2>2. Quotient</h2>' +
      '<label>Which one<select id="qt">' +
      '<option value="iq">Ratio IQ, from mental age (MA)</option>' +
      '<option value="sq">Social quotient (VSMS), from social age (SA)</option>' +
      '<option value="dq">Developmental quotient, from developmental age (DA)</option></select></label>' +
      '<div class="two"><label><span id="ae-l">Mental age</span>, years<input type="number" id="aey" min="0" max="30" inputmode="numeric"></label>' +
      '<label>and months<input type="number" id="aem" min="0" max="11" inputmode="numeric"></label></div>' +
      '<div class="two"><label>Chronological age, years<input type="number" id="cay" min="0" max="99" inputmode="numeric"></label>' +
      '<label>and months<input type="number" id="cam" min="0" max="11" inputmode="numeric"></label></div>' +
      '<div class="out" id="q-out">Fill in both ages.</div>' +
      '<p class="small" id="q-note"></p></section></div></div>';
    setTimeout(wireCalc, 0);
    return h;
  }
  function wireCalc() {
    var NAMES = { iq: ["Mental age", "MA", "Ratio IQ"], sq: ["Social age", "SA", "Social quotient"], dq: ["Developmental age", "DA", "Developmental quotient"] };
    var NOTE = {
      iq: "Ratio IQ = MA / CA x 100, the formula behind Binet-type tests such as the Binet-Kamat. ICD-10 IQ ranges for intellectual disability: mild 50 to 69, moderate 35 to 49, severe 20 to 34, profound under 20. An IQ alone never makes the diagnosis: adaptive functioning (the VSMS) has to be low too.",
      sq: "SQ = SA / CA x 100, as on Malin's Indian adaptation of the Vineland Social Maturity Scale. Older than 15? Enter 15 years 0 months: the scale stops there.",
      dq: "DQ = DA / CA x 100, for developmental schedules such as Gesell's."
    };
    $("dot").value = ymd(new Date());
    function ca() {
      var b = $("dob").value, t = $("dot").value;
      if (!b || !t) { $("ca-out").textContent = "Enter the date of birth."; return; }
      var Bd = b.split("-").map(Number), T = t.split("-").map(Number);
      var y = T[0] - Bd[0], m = T[1] - Bd[1], d = T[2] - Bd[2];
      if (d < 0) { d += 30; m -= 1; }
      if (m < 0) { m += 12; y -= 1; }
      if (y < 0) { $("ca-out").textContent = "The testing date is before the date of birth."; return; }
      $("ca-out").innerHTML = "<b>" + y + " years " + m + " months " + d + " days</b><span>= " + (y * 12 + m) + " months (plus " + d + " days)</span>";
      $("cay").value = y; $("cam").value = m;
      quot();
    }
    function quot() {
      var k = $("qt").value, n = NAMES[k];
      $("ae-l").textContent = n[0];
      $("q-note").textContent = NOTE[k];
      var ay = +$("aey").value || 0, am = +$("aem").value || 0, cy = +$("cay").value || 0, cm = +$("cam").value || 0;
      var a = ay * 12 + am, c = cy * 12 + cm;
      if (($("aey").value === "" && $("aem").value === "") || !c) { $("q-out").textContent = "Fill in both ages."; return; }
      if (am > 11 || cm > 11) { $("q-out").textContent = "Months go from 0 to 11."; return; }
      var v = Math.round(a / c * 100), band = "";
      if (k === "iq" && v < 70) band = v >= 50 ? "mild range" : v >= 35 ? "moderate range" : v >= 20 ? "severe range" : "profound range";
      $("q-out").innerHTML = "<b>" + n[2] + " = " + v + (band ? " (" + band + ")" : "") + "</b><span>" + n[1] + " " + ay + " y " + am + " m = " + a +
        " months; CA " + cy + " y " + cm + " m = " + c + " months; " + a + " / " + c + " x 100 = " + (a / c * 100).toFixed(1) + "</span>";
    }
    ["dob", "dot"].forEach(function (id) { $(id).addEventListener("input", ca); });
    ["qt", "aey", "aem", "cay", "cam"].forEach(function (id) { $(id).addEventListener("input", quot); });
    quot();
  }

  /* ---------- search: units, core tests, books, Notes books; then all of Notes ---------- */
  var NOTEIDX = [];
  (function () {
    var div = document.createElement("div");
    C.search.forEach(function (e) {
      if (e.k !== "test" || !(e.c in TEST)) return;
      div.innerHTML = TESTS[TEST[e.c]].html;
      e.x = "Test card. " + div.textContent.replace(/\s+/g, " ").trim();
    });
    (C.viva || { sets: [] }).sets.forEach(function (s) {
      NOTEIDX.push({ k: "vivaset", p: s.p, v: s.id, t: "Viva practice: " + s.t, x: s.n + " questions" });
      s.groups.forEach(function (g) { g.items.forEach(function (it) { NOTEIDX.push({ k: "viva", p: s.p, v: s.id, f: it.id, t: it.q, x: it.a }); }); });
    });
    (C.therapy || []).forEach(function (part) {
      part.plans.forEach(function (x) { NOTEIDX.push({ k: "tk", p: "y2prac", a: x.id, t: x.t, x: part.t }); });
    });
    (C.thesis || []).forEach(function (part) {
      part.secs.forEach(function (x) { NOTEIDX.push({ k: "th", p: "thesis", a: x.id, t: x.t, x: part.t }); });
    });
    (C.rules || []).forEach(function (part) {
      part.secs.forEach(function (x) { NOTEIDX.push({ k: "ru", p: "rules", a: x.id, t: x.t, x: part.t }); });
    });
    var seen = {};
    C.pages.forEach(function (p) {
      p.notes.forEach(function (n) {
        if (!seen[n.slug]) { seen[n.slug] = 1; NOTEIDX.push({ k: "note", p: p.id, slug: n.slug, t: n.t, x: n.d }); }
      });
    });
  })();
  function results(s) {
    var words = s.toLowerCase().split(/\s+/).filter(Boolean), out = [];
    C.search.concat(NOTEIDX).forEach(function (e) {
      var title = e.t.toLowerCase(), all = title + " " + (e.x || "").toLowerCase();
      if (!words.every(function (w) { return all.indexOf(w) >= 0; })) return;
      // a viva question ranks just behind the syllabus, tests and books that match the same way
      out.push({ e: e, score: (words.every(function (w) { return title.indexOf(w) >= 0; }) ? 0 : 1) + (e.k === "viva" ? 0.5 : 0) });
    });
    out.sort(function (a, b) { return a.score - b.score; });
    return out.slice(0, 40).map(function (r) { return r.e; });
  }
  function snippet(x, words) {
    if (!x) return "";
    var low = x.toLowerCase(), i = -1;
    words.some(function (w) { i = low.indexOf(w); return i >= 0; });
    var a = Math.max(0, i - 50), s = (a ? "..." : "") + x.slice(a, a + 140) + (a + 140 < x.length ? "..." : "");
    return mark(s, words);
  }
  function mark(s, words) {
    var re = words.filter(function (w) { return w.length > 1; }).map(function (w) { return esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); });
    return re.length ? esc(s).replace(new RegExp("(" + re.join("|") + ")", "ig"), "<mark>$1</mark>") : esc(s);
  }
  /* The app's own things answer at once; Notes and Textbooks, every word, come from allsearch.js as they load. */
  var sd = $("sd"), q = $("q"), sdres = $("sdres");
  var KIND = { page: "Paper", unit: "Syllabus", test: "Core test", book: "Book", note: "Notes", phrase: "Kannada", vivaset: "Viva", viva: "Viva question", tk: "Therapy kit", th: "Thesis kit", ru: "Course rules" };
  var AS = { w: null, id: 0, res: null, only: "", all: {}, key: null };
  function hitRow(href, ext, rgb, title, sub, lines) {
    return '<a class="hit" style="' + col(rgb) + '" href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + "><i></i><b>" + esc(title) + "</b><span>" + sub + "</span></a>" + (lines || "");
  }
  function appHit(e, words) {
    var href, ext = false, P = PAGE[e.p];
    if (e.k === "note") { href = notesLink(e.slug); ext = true; }
    else if (e.k === "tk") { href = notesLink("mclinpsy-therapy", e.a); ext = true; }
    else if (e.k === "th") { href = notesLink("mclinpsy-thesis", e.a); ext = true; }
    else if (e.k === "ru") { href = notesLink("mclinpsy-rules", e.a); ext = true; }
    else if (e.k === "book") href = e.tb ? TEXTBOOKS + "#book=" + e.tb : "#/books?b=" + encodeURIComponent(e.t);
    else if (e.k === "test" && e.c in TEST) href = "#/tools/tests/" + e.c;
    else if (e.k === "phrase") href = "#/tools/kn/" + e.p + "?f=" + e.f;
    else if (e.k === "vivaset") href = "#/tools/viva/" + e.v;
    else if (e.k === "viva") href = "#/tools/viva/" + e.v + "?f=" + e.f;
    else href = "#/p/" + e.p + (e.k === "page" ? "" : "?u=" + encodeURIComponent(e.t));
    return hitRow(href, ext, LOOK[e.p] ? LOOK[e.p][0] : "161,161,166", e.t, KIND[e.k] + " &middot; " +
      esc(e.tb ? "Textbooks" : e.k === "note" ? "Notes app" : e.k === "phrase" ? "Kannada phrasebook" : e.k === "tk" || e.k === "th" || e.k === "ru" ? "Notes app" : e.v ? VV.sets[VS[e.v]].t : pageName(P)) +
      (e.x ? " &middot; " + snippet(e.x, words) : ""));
  }
  function lines(r, words, href, ext) {
    return r.l.map(function (x) {
      return '<a class="hl" href="' + esc(href(x.n)) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + mark(x.s, words) + "</a>";
    }).join("");
  }
  function times(r) { return r.c ? r.c + (r.c === 1 ? " match" : " matches") : "In the title"; }
  function searchList(s) {
    if (s.length < 2) return '<p class="sd-none">Type anything: a symptom, a test, a book. It looks through this app, every Notes book and every textbook.</p>';
    var words = s.toLowerCase().split(/\s+/).filter(Boolean), app = results(s), R = AS.res && AS.res.q === words.join(" ") ? AS.res : null, st = R ? R.st : {};
    var enc = encodeURIComponent, h = "";
    var parts = [
      { k: "app", t: "This app", n: app.length, l: app.map(function (e) { return appHit(e, words); }) },
      { k: "notes", t: "Notes", n: R ? R.notes.n : 0, wait: st.notes, l: (R ? R.notes.l : []).map(function (r) {
        var to = function (n) { return NOTES + "#/read/" + r.k + "?f=" + enc(r.f) + "&n=" + n; };
        return hitRow(r.l.length ? to(r.l[0].n) : notesLink(r.k), true, TABC.notes, r.t, times(r), lines(r, words, to, true));
      }) },
      { k: "books", t: "Textbooks", n: R ? R.books.n + R.books.named.length : 0, wait: st.books, l: (R ? R.books.named : []).map(function (b) {
        return hitRow(TEXTBOOKS + "#book=" + b.k, false, TABC.books, b.t, "The whole book");
      }).concat((R ? R.books.l : []).map(function (r) {
        var to = function (n) { return TEXTBOOKS + "#book=" + r.k + "&ch=" + enc(r.ch) + (r.f ? "&f=" + enc(r.f) + "&n=" + n : ""); };
        return hitRow(to(r.l.length ? r.l[0].n : 0), false, TABC.books, r.t, esc(r.b) + " &middot; " + times(r), lines(r, words, to));
      })) }];
    h += '<div class="sd-chips" role="group" aria-label="Where to look">' + [{ k: "", t: "All" }].concat(parts).map(function (p) {
      return '<button type="button" data-only="' + p.k + '" aria-pressed="' + (AS.only === p.k) + '">' + p.t + (p.k ? " <span>" + (p.k !== "app" && p.wait !== "ready" ? "..." : p.n) + "</span>" : "") + "</button>";
    }).join("") + "</div>";
    parts.forEach(function (p) {
      if (AS.only && AS.only !== p.k) return;
      var max = AS.only || AS.all[p.k] ? 1e3 : p.k === "app" ? 4 : 5, wait = p.k !== "app" && p.wait !== "ready";
      if (!p.l.length && !wait && !AS.only && p.k === "app") return;
      h += "<h4>" + p.t + "</h4>" + p.l.slice(0, max).join("");
      if (p.l.length > max) h += '<button type="button" class="sd-more" data-all="' + p.k + '">Show ' + (p.l.length < p.n ? "the first " : "all ") + p.l.length + "</button>";
      if (wait) h += '<p class="sd-none">' + (p.wait === "failed" ? "Couldn't load " + p.t + ". Try again on wifi; once it has loaded it works offline."
        : "Getting " + p.t + " ready. The first time can take a minute on slow internet.") + "</p>";
      else if (!p.l.length) h += '<p class="sd-none">Nothing for that.</p>';
      if (p.k === "books" && !wait && st.real !== "ready") h += '<p class="sd-none">' + (st.real === "locked" ?
        'The real books are locked, so only our notes were searched. <a href="#/tools/files">Type your passphrase once in Your files</a>.' :
        st.real === "failed" ? "Couldn't load " + R.left + " of the real books. Try again on wifi." : "Still opening " + R.left + " of the real books.") + "</p>";
    });
    return h;
  }
  function look() {
    var s = q.value.trim(), t = s.toLowerCase().split(/\s+/).filter(Boolean).join(" ");
    AS.all = {};
    sdres.innerHTML = searchList(s); sdres.scrollTop = 0;
    if (t.length > 1) AS.w.postMessage({ q: t, id: ++AS.id });
  }
  function startWorker() {
    var key = localStorage.getItem(FKEY);
    if (AS.w && AS.key === key) return;
    if (AS.w) AS.w.terminate();   // unlocked or locked since: start over
    AS.key = key; AS.res = null;
    AS.w = new Worker("allsearch.js");
    AS.w.onmessage = function (e) {
      if (e.data.id !== AS.id || sd.hidden) return;
      var y = sdres.scrollTop;
      AS.res = e.data; sdres.innerHTML = searchList(q.value.trim()); sdres.scrollTop = y;
    };
    AS.w.postMessage({ key: key });
  }
  /* Search is a place in the history (#/search/words), so Back from a result comes back to the results */
  function showSearch(s) {
    startWorker();
    sd.hidden = false; document.documentElement.classList.add("sd-open");
    q.value = s; look();
    if (!s) setTimeout(function () { q.focus(); }, 30);
  }
  function openSearch() {
    history.pushState({ sd: 1 }, "", "#/search/");
    AS.only = ""; showSearch("");
  }
  function hideSearch() { sd.hidden = true; document.documentElement.classList.remove("sd-open"); }
  function closeSearch() {
    if (sd.hidden) return;
    hideSearch();
    if (history.state && history.state.sd) history.back(); else location.replace("#/");
  }
  var qt = null;
  q.addEventListener("input", function () {
    clearTimeout(qt);
    qt = setTimeout(function () { history.replaceState(history.state, "", "#/search/" + encodeURIComponent(q.value.trim())); look(); }, 160);
  });
  q.addEventListener("keydown", function (e) { if (e.key === "Enter") q.blur(); });   // puts the keyboard away
  $("srch").addEventListener("click", openSearch);
  $("sdx").addEventListener("click", closeSearch);
  sd.addEventListener("click", function (e) {
    var b = e.target.closest("[data-only],[data-all]"), a = e.target.closest("a");
    if (e.target === sd) closeSearch();
    else if (b) {
      if (b.hasAttribute("data-only")) { AS.only = b.getAttribute("data-only"); sdres.scrollTop = 0; } else AS.all[b.getAttribute("data-all")] = 1;
      sdres.innerHTML = searchList(q.value.trim());
    } else if (a && a.getAttribute("href").charAt(0) === "#") hideSearch();
  });
  addEventListener("popstate", function () { if (!/^#\/search/.test(location.hash)) hideSearch(); });
  addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeSearch();
    else if (e.key === "/" && sd.hidden && !/input|select|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
  });

  /* ---------- Your files (Sihan, 12 Dec: "put in all of the PDFs and every resource that I give you") ----------
     Every file he sent on WhatsApp, kept in msahil515/sihan-files by ~/bin/sihan-files-sync (runs every 15 min) and read
     from raw.githubusercontent.com. index.json: free files (papers, notices) are plain links; locked ones (books, coaching
     material, his documents, photos) are AES-GCM pieces under b/<id>/, and their list is the encrypted index.lock.
     The passphrase goes through PBKDF2 here, on the phone, and opens the files' key (index.lock.key); "Remember" keeps that key in localStorage. */
  var FILES = "https://raw.githubusercontent.com/msahil515/sihan-files/main/";
  var yf = { idx: null, key: null, locked: null };
  function b64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function fdate(iso) { return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
  function fsize(n) { return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB"; }
  function filesView() {
    setTimeout(loadFiles, 0);
    return '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools">&#8249; Tools</a>' +
      '<h1 class="big">Your files.</h1><p class="lead2"><b>Every file you\'ve sent me on WhatsApp,</b> sorted by type, newest first. ' +
      "New ones land here by themselves. Needs internet, unless you\'ve <a href=\"#/tools/offline\">saved everything offline</a>.</p></div></header>" +
      '<div class="in-w body" id="yf"><p class="small">Loading your files...</p></div></div>';
  }
  function loadFiles() {
    fetch(FILES + "index.json", { cache: "no-cache" }).catch(function () {
      return caches.open(OFFL.FCACHE).then(function (c) { return c.match(FILES + "index.json"); });   // no internet: the saved list
    }).then(function (r) {
      if (!r || !r.ok) throw new Error(r && r.status);
      return r.json();
    }).then(openSaved).then(OFFL.saved).then(function (s) { yf.saved = s; renderFiles(); }).catch(function () {
      if ($("yf")) $("yf").innerHTML = '<p class="small">Couldn\'t load your files. They need internet: try again on wifi or data.</p>';
    });
  }
  /* opens the locked list with the key this device remembers; resolves to it, or null when it needs the passphrase */
  function openSaved(idx) {
    yf.idx = idx;
    var saved = localStorage.getItem(FKEY);
    return (yf.key ? openIndex(yf.key) : saved ? aesKey(b64(saved)).then(openIndex).catch(function () { localStorage.removeItem(FKEY); }) : Promise.resolve())
      .then(function () { return yf.locked; });
  }
  function aesKey(raw) { return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]); }
  function openIndex(key) {
    var L = yf.idx.lock;
    return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(L.iv) }, key, b64(L.ct)).then(function (pt) {
      yf.locked = JSON.parse(new TextDecoder().decode(pt));
      yf.key = key;
    });
  }
  function unlock() {
    var inp = $("yf-pass"), msg = $("yf-msg"), L = yf.idx && yf.idx.lock;
    var p = (inp ? inp.value : "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).join(" ");
    if (!p || !L) return;
    msg.textContent = "Checking...";
    crypto.subtle.importKey("raw", new TextEncoder().encode(p), "PBKDF2", false, ["deriveBits"]).then(function (k) {
      return crypto.subtle.deriveBits({ name: "PBKDF2", salt: b64(L.salt), iterations: L.iter, hash: "SHA-256" }, k, 256);
    }).then(aesKey).then(function (k) {
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(L.kiv) }, k, b64(L.key));
    }).then(function (bits) {
      return aesKey(bits).then(openIndex).then(function () {
        if ($("yf-rem") && $("yf-rem").checked) localStorage.setItem(FKEY, btoa(String.fromCharCode.apply(null, new Uint8Array(bits))));
        if ($("offl-lock")) OFFL.check(); else renderFiles();
      });
    }).catch(function () {
      if ($("yf-msg")) $("yf-msg").textContent = "That passphrase doesn't match. Check the one I sent you on WhatsApp.";
    });
  }
  function lockBox(L) {
    if (yf.locked) return '<p class="small yf-on">The ' + L.ok + ' locked files are open on this phone. <button type="button" data-yf-lock>Lock them again</button></p>';
    return '<section class="calc yf-lock"><h2>' + L.ok + " locked files</h2>" +
      '<p class="small">Books, coaching material, your documents, photos and videos. Type the passphrase I sent you on WhatsApp.</p>' +
      '<label>Passphrase<input type="text" id="yf-pass" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label>' +
      '<label class="yf-rem"><input type="checkbox" id="yf-rem" checked> Remember on this phone</label>' +
      '<button type="button" class="btn" data-yf-unlock>Unlock</button><p class="small" id="yf-msg" aria-live="polite"></p></section>';
  }
  function fileRow(f) {
    var n = f.dates.length, sub = "Sent " + fdate(f.dates[0]) + (n > 1 ? ", and " + (n - 1) + " more time" + (n > 2 ? "s" : "") : "") +
      " · " + f.ext.toUpperCase() + ", " + fsize(f.size);
    var href = f.free ? OFFL.freeURL(f) : "#", link = f.free && !(yf.saved && yf.saved.has(href));   // a saved free file opens from this device
    return '<a class="row" href="' + href + '"' + (link ? ' target="_blank" rel="noopener"' : ' data-yf="' + f.id + '"') + "><i></i>" +
      '<span class="t">' + esc(f.title) + '</span><span class="s" id="yfs-' + f.id + '">' + esc(sub) + "</span>" +
      '<span class="go" aria-hidden="true">' + (link ? "&#8599;" : "&#8250;") + "</span></a>";
  }
  function renderFiles() {
    var box = $("yf"), idx = yf.idx;
    if (!box || !idx) return;
    var all = idx.free.map(function (f) { f.free = true; return f; }).concat(yf.locked || []), h = lockBox(idx.lock);
    idx.types.forEach(function (t) {
      var its = all.filter(function (f) { return f.type === t.k; }).sort(function (a, b) { return a.dates[0] < b.dates[0] ? 1 : -1; });
      var ok = its.filter(function (f) { return !f.missing; }), gone = its.filter(function (f) { return f.missing; });
      if (!its.length) return;
      h += '<section class="grp tgrp"><p class="eyebrow"><i></i><span><b>' + esc(t.t) + ".</b>" + (ok.length ? " " + ok.length : "") + "</span></p>" +
        (ok.length ? '<div class="rows">' + ok.map(fileRow).join("") + "</div>" : "");
      if (gone.length) h += '<details class="knhow yf-gone"><summary>' + gone.length + " not saved</summary><p>WhatsApp no longer has " +
        (gone.length > 1 ? "these, so I couldn't keep them. Send them again and they land here." : "this one, so I couldn't keep it. Send it again and it lands here.") +
        "</p><ul>" + gone.map(function (f) { return "<li>" + esc(f.title) + " <span>sent " + fdate(f.dates[0]) + "</span></li>"; }).join("") + "</ul></details>";
      h += "</section>";
    });
    box.innerHTML = h;
  }
  function openLocked(id) {
    var f = yf.idx.free.concat(yf.locked || []).filter(function (x) { return x.id === id; })[0], s = $("yfs-" + id), parts = [], n = 0;
    if (!f || !(f.free || yf.key) || f.busy) return;
    f.busy = true;
    function piece(u, saved) {   // the saved copy first; if it doesn't open (the file has changed since), the live one
      return (saved ? caches.open(OFFL.FCACHE).then(function (c) { return c.match(u); }) : fetch(u)).then(function (r) {
        if (!r && saved) return piece(u, false);
        if (!r.ok) throw new Error(r.status);
        return r.arrayBuffer().then(function (buf) {
          return crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(buf, 0, 12) }, yf.key, new Uint8Array(buf, 12));
        }).catch(function (e) { if (saved) return piece(u, false); throw e; });
      });
    }
    function next() {
      if (f.free) return caches.open(OFFL.FCACHE).then(function (c) { return c.match(OFFL.freeURL(f)); }).then(function (r) { return r.arrayBuffer(); }).then(function (b) { parts.push(b); });
      if (n === f.chunks) return Promise.resolve();
      if (s) s.textContent = "Opening..." + (f.chunks > 1 ? " part " + (n + 1) + " of " + f.chunks : "");
      return piece(FILES + "b/" + id + "/" + n, true).then(function (pt) { parts.push(pt); n++; return next(); });
    }
    next().then(function () {
      var url = URL.createObjectURL(new Blob(parts, { type: f.mime }));
      f.busy = false;
      if (/^(image|video)\//.test(f.mime)) { viewer(f, url); if (s) s.textContent = "Open. Tap to see it again."; }
      else { save(url, f.name); if (s) s.textContent = "Saved to your Downloads as " + f.name + ". Tap to save it again."; }
    }, function () {
      f.busy = false;
      if (s) s.textContent = "Couldn't open it. Check your internet and tap again.";
    });
  }
  function save(url, name) {
    var a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }
  function viewer(f, url) {
    var v = document.createElement("div");
    v.className = "yf-view";
    v.innerHTML = (/^video\//.test(f.mime) ? '<video src="' + url + '" controls playsinline></video>' : '<img src="' + url + '" alt="">') +
      '<div class="acts"><button type="button" class="btn" data-a="save">Save to phone</button><button type="button" class="btn ghost" data-a="x">Close</button></div>';
    v.addEventListener("click", function (e) {
      var a = e.target.closest("[data-a]");
      if (!a) return;
      if (a.getAttribute("data-a") === "save") save(url, f.name);
      else { v.remove(); URL.revokeObjectURL(url); }
    });
    document.body.appendChild(v);
  }
  main.addEventListener("click", function (e) {
    var t = e.target.closest("[data-yf],[data-yf-unlock],[data-yf-lock]");
    if (!t) return;
    e.preventDefault();
    if (t.hasAttribute("data-yf")) openLocked(t.getAttribute("data-yf"));
    else if (t.hasAttribute("data-yf-unlock")) unlock();
    else { yf.key = yf.locked = null; localStorage.removeItem(FKEY); renderFiles(); }
  });
  main.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.id === "yf-pass") unlock(); });

  /* ---------- Save everything offline (offline.js does the saving) ---------- */
  OFFL.locked = openSaved;
  function offlineView() {
    setTimeout(OFFL.check, 0);
    return '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools">&#8249; Tools</a>' +
      '<h1 class="big">Save everything offline.</h1><p class="lead2"><b>Tap once on wifi.</b> It takes about 1.4 GB of space, most of it your files. ' +
      "If it stops, tap again and it carries on. After that it updates by itself.</p></div></header>" +
      '<div class="in-w body">' + OFFL.view() + '<div id="offl-lock"></div>' +
      '<p class="small">Do this on each device you use. After the first save, the first time you open this app each day on wifi it gets whatever is new or changed, for all the apps, and the search with them. ' +
      'Leave the app open for a few minutes while it runs. It waits if you\'re on mobile data. Links to other websites and the Downloads page still need internet.</p></div></div>';
  }
  /* the locked files need the passphrase once before they can be saved */
  OFFL.onpaint = function () {
    if ($("offl") && OFFL.line()) offline();
    var box = $("offl-lock"), need = OFFL.state.needKey && !yf.locked && yf.idx && !OFFL.state.busy;
    if (box && need !== !!box.innerHTML) box.innerHTML = need ? lockBox(yf.idx.lock) : "";
  };
  main.addEventListener("click", function (e) { if (e.target.closest("[data-offl]")) OFFL.save(); });

  /* ---------- Sync phone and tab (drive-sync.js does the syncing) ---------- */
  var dsCode = null, dsMsg = "";
  function syncView() {
    setTimeout(syncPaint, 0);
    return '<div style="' + col(TABC.tools) + '"><header class="ph"><div class="in-w"><a class="back" href="#/tools">&#8249; Tools</a>' +
      '<h1 class="big">Sync phone and tab.</h1><p class="lead2"><b>Sign in once on each device,</b> with the same Google account.</p></div></header>' +
      '<div class="in-w body" id="ds"></div></div>';
  }
  function syncPaint() {
    var box = $("ds"), D = DriveSync, h;
    if (!box || document.activeElement && /^ds-(pass|secret)$/.test(document.activeElement.id)) return;   /* he is typing */
    if (!D.signedIn() && !D.hasSecret()) {
      h = '<section class="calc"><h2>Paste your client secret</h2><p>The one you made in Google Cloud and sent on WhatsApp. It starts with GOCSPX- and each device asks for it once.</p>' +
        '<label>Client secret<input type="text" id="ds-secret" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label>' +
        '<p><button type="button" class="btn" data-ds="secret">Use this secret</button></p></section>';
    } else if (!D.signedIn()) {
      h = dsCode ? '<section class="calc"><h2>Your code: ' + esc(dsCode.code) + '</h2><p>Open Google\'s page, type this code and pick your account. Then come back here.</p>' +
          '<div class="acts"><a class="btn" href="' + esc(dsCode.url) + '" target="_blank" rel="noopener">Open Google\'s page</a><button type="button" class="btn ghost" data-ds="copy">Copy the code</button></div></section>'
        : '<button type="button" class="btn" data-ds="in">Sign in with Google</button>';
    } else {
      h = '<p class="offl-msg">' + (D.busy ? "Syncing" : D.last() ? "Last synced " + new Date(D.last()).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "Not synced yet") + ".</p>" +
        '<div class="acts"><button type="button" class="btn" data-ds="now"' + (D.busy ? " disabled" : "") + '>Sync now</button><button type="button" class="btn ghost" data-ds="out">Sign out</button></div>' +
        '<section class="calc" style="margin-top:22px"><h2>Patient data</h2><p>' +
        (D.need === "wrong" ? "This passphrase doesn\'t match the one on your other device, so the logbook, genograms and saved cases aren\'t syncing."
          : D.hasPass() ? "The logbook, genograms and ICD-11 Diagnosis cases sync too, locked with your passphrase."
          : "The logbook, genograms and ICD-11 Diagnosis cases stay on this device until you set a passphrase. Use the same one on both devices.") + "</p>" +
        (D.hasPass() && D.need !== "wrong" ? "" : '<label>Passphrase, 10 characters or more<input type="text" id="ds-pass" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label>' +
          '<p><button type="button" class="btn" data-ds="pass">Use this passphrase</button></p>') + "</section>";
    }
    box.innerHTML = h + '<p class="offl-msg" role="status">' + esc(dsMsg || D.err) + "</p>" +
      '<p class="small">This covers Notes, Textbooks, ICD-11 Diagnosis and this app. They sync when you open or leave them and every 3 minutes while open, whenever there\'s internet. ' +
      "A page that\'s already open shows the new things the next time you open it. It keeps its files in a folder called Study sync in your Drive and can\'t see anything else there. Don\'t change or delete that folder. Write the passphrase down: nobody can reset it.</p>";
  }
  DriveSync.onchange = syncPaint;
  main.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ds]"), a = b && b.getAttribute("data-ds"), D = DriveSync;
    if (!b) return;
    dsMsg = "";
    if (a === "secret") {
      var t = $("ds-secret").value;
      b.disabled = true;
      D.setSecret(t).catch(function (x) { dsMsg = navigator.onLine ? x.message : "No internet. Try again when you\'re online."; })
        .then(function () { var i = $("ds-secret"); if (i) i.blur(); syncPaint(); if (dsMsg && $("ds-secret")) $("ds-secret").value = t; });
    } else if (a === "in") {
      b.disabled = true;
      D.signIn(function (code, url) { dsCode = { code: code, url: url }; syncPaint(); })
        .catch(function (x) { dsMsg = navigator.onLine ? x.message : "No internet. Try again when you\'re online."; })
        .then(function () { dsCode = null; syncPaint(); });
    } else if (a === "copy") navigator.clipboard.writeText(dsCode.code).then(function () { b.textContent = "Copied"; });
    else if (a === "now") { if (!navigator.onLine) dsMsg = "No internet. It syncs by itself when you\'re back online."; D.now(true); syncPaint(); }
    else if (a === "out") { if (confirm("Sign out on this device? Nothing on it is deleted, it just stops syncing.")) D.signOut(); }
    else if (a === "pass") {
      var v = $("ds-pass").value.trim();
      if (v.length < 10) dsMsg = "Use 10 characters or more."; else { $("ds-pass").blur(); D.setPass(v); }
      syncPaint();
    }
  });

  /* ---------- reveal and count up as things scroll in ---------- */
  var rio = null;
  function countUp(el) {
    var to = +el.getAttribute("data-count"), suf = el.getAttribute("data-suf") || "", t0 = 0;
    if (still || !to) return;
    function step(ts) {
      if (!t0) t0 = ts;
      var f = Math.min(1, (ts - t0) / 900);
      el.textContent = Math.round(to * (1 - Math.pow(1 - f, 3))) + suf;
      if (f < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function reveal() {
    if (rio) rio.disconnect();
    rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        e.target.querySelectorAll("[data-count]").forEach(countUp);
        rio.unobserve(e.target);
      });
    }, { threshold: 0.12 });
    main.querySelectorAll(".rv").forEach(function (el) { rio.observe(el); });
  }

  /* ---------- S Pen marking (marks.js, the same file as in Notes and Textbooks) ----------
     Sihan, 27 Dec: "Add the pen feature", "All of the apps". On the pages that are read: a paper, a test card, a Kannada
     section and a viva set. Each page keeps its marks as mc:<route>. Notes books opened from here have their own pen. */
  var root = document.documentElement, mkPanel = $("mkPanel"), toastT = 0;
  function toast(t) {
    $("toast").textContent = t; $("toast").hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { $("toast").hidden = true; }, 4000);
  }
  var MKPAGES = {};   // route -> its name in the Marks list, in the app's own order
  (function () {
    var i = 0;
    function add(k, t) { MKPAGES["mc:" + k] = { t: t, i: i++ }; }
    C.pages.forEach(function (p) { add("p/" + p.id, pageName(p) + ": " + LOOK[p.id][1]); });
    TESTS.forEach(function (t) { add("tools/tests/" + t.id, "Test card: " + t.t); });
    KN.secs.forEach(function (x) { add("tools/kn/" + x.id, "Kannada: " + x.t); });
    VV.sets.forEach(function (s) { add("tools/viva/" + s.id, "Viva: " + s.t); });
  })();
  function attachMarks(a) {
    var slug = "mc:" + a.join("/"), art = main.querySelector(".body"), can = slug in MKPAGES;
    mkPanel.hidden = true;
    root.classList.toggle("can-mark", can);
    if (!can) return;
    art.parentNode.classList.add("mk-page");
    Marks.attach({
      slug: slug, doc: document, win: window, art: art, area: ".mk-page", night: "html", names: ["this app", "This page"],
      fs: function () { return parseFloat(getComputedStyle(art).fontSize); },
      toast: toast,
      openList: function () { mkPanel.hidden = false; Marks.list(); },
      go: function (r) {
        mkPanel.hidden = true;
        if (r) window.scrollTo({ top: scrollY + r.top - innerHeight * .3, behavior: "instant" });
      },
      where: function (n) {
        var sec = "";
        art.querySelectorAll("h2,h3,summary").forEach(function (h) { if (h.compareDocumentPosition(n) & 20) sec = h.textContent; });
        return { sec: sec, page: "" };
      },
      book: "mc:",
      title: function (s) { return MKPAGES[s]; },
      open: function (s) { location.hash = "#/" + s.slice(3); }
    });
  }
  document.querySelector(".mk-btn").addEventListener("click", function () { Marks.toggle(); });
  mkPanel.addEventListener("click", function (e) { if (e.target === mkPanel || e.target.closest("#mkClose")) mkPanel.hidden = true; });
  addEventListener("keydown", function (e) { if (e.key === "Escape") mkPanel.hidden = true; });
  // an opened answer, a turned tab or a loaded font moves the words, so the pen lines move with them
  function layMarks() { if (root.classList.contains("can-mark")) Marks.layout(); }
  main.addEventListener("toggle", layMarks, true);
  addEventListener("resize", layMarks);
  if (document.fonts) document.fonts.ready.then(layMarks);

  /* ---------- router ---------- */
  function parse() {
    var h = location.hash.replace(/^#/, "") || "/", i = h.indexOf("?"), opts = {};
    if (i >= 0) {
      h.slice(i + 1).split("&").forEach(function (kv) {
        var p = kv.split("="); opts[p[0]] = decodeURIComponent(p[1] || "");
      });
      h = h.slice(0, i);
    }
    return { parts: h.split("/").filter(Boolean), opts: opts };
  }
  var lastHash = null, fromPaper = null, homeY = 0;
  function route() {
    var r = parse(), a = r.parts;
    if (a[0] === "search") {   // over whatever page is open; Home if the app was opened on it
      if (lastHash === null) { draw({ parts: [], opts: {} }); lastHash = "#/"; }
      showSearch(decodeURIComponent(location.hash.replace(/^#\/search\/?/, "")));
      return;
    }
    if (location.hash === lastHash && !r.opts.u && !r.opts.b && !r.opts.s && !r.opts.f && !r.opts.g) return;   // closed the search: the page under it is still there
    draw(r);
    lastHash = location.hash;
  }
  function draw(r) {
    clearInterval(ticker);
    if ($("hb")) homeY = scrollY;
    var a = r.parts, tab = "home", h, back = fromPaper, isHome = false, isExams = false;
    fromPaper = null;
    if (a[0] === "p" && PAGE[a[1]]) { h = paper(a[1], r.opts); fromPaper = a[1]; }
    else if (a[0] === "notes") { tab = "notes"; h = notesTab(r.opts); }
    else if (a[0] === "books") { tab = "books"; h = booksTab(r.opts); }
    else if (a[0] === "tools") { tab = "tools"; h = a[1] === "calc" ? calc() : a[1] === "hx" ? hxView() : a[1] === "files" ? filesView() : a[1] === "offline" ? offlineView() : a[1] === "sync" && DriveSync.on ? syncView() : a[1] === "maps" ? mapsView(a[2]) : a[1] === "log" ? logbook(a.slice(2)) : a[1] === "cal" ? calendar(a.slice(2)) : a[1] === "geno" ? geno(a.slice(2)) : a[1] === "tests" ? (a[2] ? testCard(a[2]) : testsList()) :
      a[1] === "kn" ? (a[2] ? knSec(a[2], r.opts) : knList()) :
      a[1] === "tk" ? tkList() :
      a[1] === "th" ? thList() :
      a[1] === "ru" ? ruList() :
      a[1] === "viva" ? (a[3] === "go" ? vivaDrill(a[2], r.opts) : a[2] ? vivaSet(a[2], r.opts) : vivaList()) : toolsTab(); }
    else if (a[0] === "t" && C.topics.some(function (t) { return t.id === a[1]; })) h = topicPage(C.topics.filter(function (t) { return t.id === a[1]; })[0]);
    else if (a[0] === "exams") { h = exams(); isExams = true; }
    else { h = home(); isHome = true; }
    main.innerHTML = h;
    document.documentElement.classList.toggle("at-home", isHome);
    document.querySelectorAll(".tabbar a").forEach(function (t) {
      if (t.getAttribute("data-t") === tab) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current");
    });
    if (isHome) { dues(); mountBrain(); tick(); ticker = setInterval(tick, 1000); offline(); }
    else unmountBrain();
    reveal(); backupDot(); attachMarks(a);
    // back on Exams from a paper: land on that paper, not the top
    if (isExams && back) {
      if ($("sec-" + back)) openFold("sec-" + back, true); else $("sec-rest").scrollIntoView({ block: "start", behavior: "instant" });
    }
    else if ((tab === "notes" || tab === "books") && !r.opts.b) {
      var was = null;
      try { was = sessionStorage.getItem("fold:f-" + tab); } catch (e) { /* private mode */ }
      window.scrollTo({ top: 0, behavior: "instant" });
      if (r.opts.g) openFold(tab.charAt(0) + "-" + r.opts.g, true); else if (was) openFold(was, true);
    }
    else if (location.hash !== lastHash && !r.opts.u && !r.opts.b && !r.opts.s && !r.opts.f) window.scrollTo({ top: 0, behavior: "instant" });
    if (main.querySelector(".hx")) { hxLooks(); hxNext(hxOn.length > 0); }
    if (isHome && /^#\/(t\/|exams)/.test(lastHash)) window.scrollTo({ top: homeY, behavior: "instant" });   // back from a topic: the tile he tapped
  }
  main.addEventListener("click", function (e) {
    var b = e.target.closest("[data-go]");
    if (!b) return;
    var t = $(b.getAttribute("data-go"));
    if (t) openFold(t.id);
    if (t) t.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  });
  window.addEventListener("hashchange", route);
  /* tapping the tab you're already on goes back to its top */
  document.querySelectorAll(".tabbar a").forEach(function (t) {
    t.addEventListener("click", function () { if (t.getAttribute("href") === (location.hash || "#/")) window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" }); });
  });
  route();
})();
