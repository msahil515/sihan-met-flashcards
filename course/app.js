/* M.Clin.Psy app: the DIMHANS course in one place (Sihan, 11 Dec 2026).
   Four tabs only: Home (papers + what's due), Notes, Books, Tools; one search box on top.
   Data: window.COURSE from data.js (built by build.py from the Notes syllabus book + books.json). */
(function () {
  "use strict";
  var C = window.COURSE, main = document.getElementById("main"), q = document.getElementById("q"),
      qx = document.getElementById("qx");
  var NOTES = "/sihan-met-flashcards/notes-app/", TEXTBOOKS = "https://msahil515.github.io/sihan-psych-notes/";
  var PAGE = {};
  C.pages.forEach(function (p) { PAGE[p.id] = p; });

  /* Dated items drop off the day after their date. The course calendar (item 11) adds more
     once DIMHANS gives the timetable; until then only dates that are actually known go here. */
  var DUE = [
    { date: "2026-12-14", t: "Report to DIMHANS. The course starts the same day",
      d: "Take your original marks cards and certificates, plus a set of photocopies." }
  ];
  var MILESTONES = [
    { t: "HOD's certificate on all 21 core tests", d: "You need it to sit the Year 1 exams", go: "#/p/y1prac" },
    { t: "Five psychodiagnostic records", d: "One child case, one neuropsychological. 100 marks, Year 1", go: "#/p/y1prac" },
    { t: "80% attendance in each year", d: "Counts every academic activity, or you can't sit that year's exam", go: "#/p/rules" }
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function ymd(d) {
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function niceDate(s) {
    var d = new Date(s + "T00:00:00");
    return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  }
  function pageName(p) { return p.year ? "Year " + p.year + " " + p.tag : p.tag; }
  function notesLink(slug, at) { return NOTES + "#/read/" + slug + (at ? "?at=" + at : ""); }
  function row(href, tag, title, sub, ext) {
    return '<a class="row" href="' + href + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" +
      (tag ? '<span class="tag">' + esc(tag) + "</span>" : "") +
      '<span class="rt">' + esc(title) + "</span>" + (sub ? '<span class="rs">' + esc(sub) + "</span>" : "") +
      '<span class="chev" aria-hidden="true">' + (ext ? "&#8599;" : "&#8250;") + "</span></a>";
  }

  /* ---------- Home ---------- */
  function home() {
    var today = ymd(new Date()), h = "";
    var due = DUE.filter(function (x) { return x.date >= today; });
    h += '<section class="card due"><h2>Coming up</h2><p class="offl" id="offl" hidden><i></i><span></span></p>';
    due.forEach(function (x) {
      h += '<div class="dueitem"><span class="when">' + esc(x.date === today ? "Today" : niceDate(x.date)) + "</span>" +
        "<b>" + esc(x.t) + "</b><p>" + esc(x.d) + "</p></div>";
    });
    h += '<div class="ms"><div class="msh">Year 1, dates come from DIMHANS</div>';
    MILESTONES.forEach(function (m) {
      h += '<a href="' + m.go + '"><b>' + esc(m.t) + "</b><span>" + esc(m.d) + "</span></a>";
    });
    h += "</div></section>";
    [1, 2].forEach(function (y) {
      h += '<section class="grp"><h2>Year ' + y + "</h2>";
      C.pages.forEach(function (p) { if (p.year === y) h += row("#/p/" + p.id, p.tag, p.title); });
      h += "</section>";
    });
    h += '<section class="grp">' + row("#/p/rules", "Rules", PAGE.rules.title) + "</section>";
    return h;
  }

  /* "Offline ready" (DIMHANS has no internet): asks the service worker whether every file the app needs is saved on this phone */
  function offline() {
    var el = document.getElementById("offl");
    if (!el || !("serviceWorker" in navigator)) return;
    function show(ok, text) { el.hidden = false; el.classList.toggle("ok", ok); el.lastChild.textContent = text; }
    show(false, "Saving for offline");
    navigator.serviceWorker.ready.then(function (reg) {
      if (!reg.active) return;
      var ch = new MessageChannel();
      ch.port1.onmessage = function (e) {
        if (!document.getElementById("offl")) return;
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
      h += '<a href="' + TEXTBOOKS + (e.tb ? "#book=" + e.tb : "") + '" target="_blank" rel="noopener"><b>' + esc(e.t) + "</b>" +
        (e.by ? " <span class=\"by\">" + esc(e.by) + "</span>" : "") +
        '<span class="ed">In Textbooks' + (e.ed ? ": " + esc(e.ed) : "") + "</span></a>";
    } else if (kind === "free") {
      h += '<a href="' + esc(e.url) + '" target="_blank" rel="noopener"><b>' + esc(e.t) + "</b>" +
        (e.by ? " <span class=\"by\">" + esc(e.by) + "</span>" : "") +
        '<span class="ed">Free' + (e.ed ? ": " + esc(e.ed) : "") + "</span></a>";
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
    var h = '<ul class="nl"><li><a href="' + notesLink("mclinpsy-syllabus", p.at) + '" target="_blank" rel="noopener"><b>This ' +
      (p.year ? "part" : "section") + " in the RCI syllabus</b><span>RCI Syllabus: M.Clin.Psy, Paper by Paper</span></a></li>";
    p.notes.forEach(function (n) {
      h += '<li><a href="' + notesLink(n.slug) + '" target="_blank" rel="noopener"><b>' + esc(n.t) + "</b><span>" + esc(n.d) + "</span></a></li>";
    });
    return h + "</ul>";
  }
  function paper(id, opts) {
    var p = PAGE[id];
    if (!p) return home();
    var hasBooks = !!C.books.papers[id], h = '<article class="paper">';
    h += '<div class="crumb"><a href="#/">Home</a> / ' + esc(pageName(p)) + "</div><h1>" + esc(p.title) + "</h1>";
    h += '<div class="jump"><a href="#u">Syllabus</a><a href="#n">Notes</a>' + (hasBooks ? '<a href="#b">Books</a>' : "") + "</div>";
    h += '<section id="u" class="syl">' + p.html + "</section>";
    h += '<section id="n"><h2 class="sh">Notes for this</h2>' + notesFor(p) + "</section>";
    if (hasBooks) h += '<section id="b"><h2 class="sh">Books for this</h2>' + booksFor(id, true) + "</section>";
    h += "</article>";
    setTimeout(function () {
      main.querySelectorAll(".jump a").forEach(function (a) {
        a.addEventListener("click", function (ev) {
          ev.preventDefault();
          var t = document.getElementById(a.getAttribute("href").slice(1));
          if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
      if (opts.u) spot(opts.u);
    }, 0);
    return h;
  }
  /* scroll to and flash the unit / test / book a search result pointed at */
  function spot(label) {
    var want = label.toLowerCase(), hit = null;
    main.querySelectorAll("p.unit, ol.tests li, li.bk").forEach(function (el) {
      if (hit) return;
      var k = el.classList.contains("bk") ? el.getAttribute("data-t") : (el.querySelector("b.u") || el).textContent;
      if (k.toLowerCase().replace(/:$/, "").trim() === want) hit = el;
    });
    if (hit) {
      hit.scrollIntoView({ block: "center" });
      hit.classList.add("flash");
      setTimeout(function () { hit.classList.remove("flash"); }, 2200);
    }
  }

  /* ---------- Notes tab ---------- */
  function notesTab() {
    var h = '<h1>Notes</h1><p class="lead">What to read for each paper. Everything opens in the Notes app.</p>';
    h += '<section class="grp">' + row(notesLink("mclinpsy-syllabus"), "Course", "RCI Syllabus: M.Clin.Psy, Paper by Paper",
      "All six papers, the 21 core tests, placements, records, thesis, marks and rules", true) + "</section>";
    C.pages.forEach(function (p) {
      if (!p.notes.length) return;
      h += '<section class="grp"><h2>' + esc(pageName(p)) + ": " + esc(p.title) + "</h2>" + notesFor(p) + "</section>";
    });
    h += '<p class="small">These are your Notes books from before the course, matched to each paper. Notes written for the course papers will show up here first as they go in.</p>';
    h += '<p><a class="btn" href="' + NOTES + '" target="_blank" rel="noopener">Open the Notes app</a></p>';
    return h;
  }

  /* ---------- Books tab ---------- */
  function booksTab(opts) {
    var h = "<h1>Books</h1><p class=\"lead\">" + esc(C.books.intro) + "</p>";
    C.pages.forEach(function (p) {
      if (!C.books.papers[p.id]) return;
      h += '<section class="grp bookgrp"><h2><a href="#/p/' + p.id + '">' + esc(pageName(p)) + ": " + esc(p.title) + "</a></h2>" + booksFor(p.id, true) + "</section>";
    });
    h += '<p><a class="btn" href="' + TEXTBOOKS + '" target="_blank" rel="noopener">Open the Textbooks app</a></p>';
    if (opts.b) setTimeout(function () { spot(opts.b); }, 0);
    return h;
  }

  /* ---------- Tools ---------- */
  var TOOLS = [
    { id: "log", t: "Logbook", d: "Cases, tests and therapy hours with your supervisor's sign-off, and your count of records and core tests" },
    { id: "tests", t: "Test cards: the 21 core tests", d: "How to give, score and read each one, the usual mistakes and the viva questions" },
    { id: "kn", t: "Kannada phrasebook", d: "What to say for the history, the MSE and the test room, and what patients mean, with the Dharwad way of saying it" },
    { id: "calc", t: "Age and quotient calculators", d: "Chronological age from date of birth, then ratio IQ, VSMS social quotient or developmental quotient" }
  ];
  function toolsTab() {
    var h = "<h1>Tools</h1>";
    h += '<section class="grp">' + TOOLS.map(function (t) { return row("#/tools/" + t.id, "", t.t, t.d); }).join("") + "</section>";
    return h;
  }
  /* item 2: one card per core test (same cards as the Notes book mclinpsy-tests, built into data.js) */
  var TESTS = C.tests || [], TGROUPS = C.testgroups || [], TEST = {};
  TESTS.forEach(function (t, i) { TEST[t.id] = i; });
  function testsList() {
    var h = '<div class="crumb"><a href="#/tools">Tools</a> / Test cards</div><h1>Test cards: the 21 core tests</h1>' +
      '<p class="lead">How to give, score and read each one, the usual mistakes, and the viva questions. You need the HOD\'s certificate on all 21 to sit the Year 1 exams.</p>';
    TGROUPS.forEach(function (g) {
      h += '<section class="grp"><h2>' + esc(g.g) + "</h2>" + g.ids.map(function (id) {
        var t = TESTS[TEST[id]];
        return t ? row("#/tools/tests/" + id, String(t.n), t.t, t.m) : "";
      }).join("") + "</section>";
    });
    return h;
  }
  function testCard(id) {
    if (!(id in TEST)) return testsList();
    var i = TEST[id], t = TESTS[i], prev = TESTS[i - 1], next = TESTS[i + 1];
    var h = '<article class="paper"><div class="crumb"><a href="#/tools">Tools</a> / <a href="#/tools/tests">Test cards</a> / ' + t.n + " of 21</div>" +
      "<h1>" + esc(t.n + ". " + t.t) + '</h1><section class="syl tcard">' + t.html + "</section>";
    h += '<nav class="tnav">' + (prev ? '<a href="#/tools/tests/' + prev.id + '"><span>Previous</span>' + esc(prev.n + ". " + prev.t) + "</a>" : "<i></i>") +
      (next ? '<a class="nx" href="#/tools/tests/' + next.id + '"><span>Next</span>' + esc(next.n + ". " + next.t) + "</a>" : "<i></i>") + "</nav>";
    h += '<p class="small">All 21 cards are also one book in Notes: <a href="' + notesLink("mclinpsy-tests", t.id) +
      '" target="_blank" rel="noopener">Test Cards: the 21 Core Tests</a></p></article>';
    return h;
  }
  /* item 4: the Kannada phrasebook (same lines as the Notes book mclinpsy-kannada, built into data.js from kannada.json) */
  var KN = C.kannada || { groups: [], secs: [] }, KNI = {};
  KN.secs.forEach(function (x, i) { KNI[x.id] = i; });
  function knList() {
    var h = '<div class="crumb"><a href="#/tools">Tools</a> / Kannada phrasebook</div><h1>Kannada phrasebook</h1><p class="lead">' + esc(KN.lead) + "</p>" +
      '<details class="knhow"><summary>How to use it (and how Dharwad Kannada differs)</summary><ul>' + KN.how + "</ul></details>";
    KN.groups.forEach(function (g) {
      h += '<section class="grp"><h2>' + esc(g.g) + "</h2>" + g.ids.map(function (id) {
        var x = KN.secs[KNI[id]];
        return x ? row("#/tools/kn/" + id, String(x.n), x.t, "") : "";
      }).join("") + "</section>";
    });
    return h + '<p class="small">Also one book in Notes: <a href="' + notesLink("mclinpsy-kannada") + '" target="_blank" rel="noopener">Kannada Phrasebook</a></p>';
  }
  function knSec(id, opts) {
    if (!(id in KNI)) return knList();
    var i = KNI[id], x = KN.secs[i], prev = KN.secs[i - 1], next = KN.secs[i + 1];
    var h = '<article class="paper"><div class="crumb"><a href="#/tools">Tools</a> / <a href="#/tools/kn">Kannada</a> / ' + esc(x.g) + "</div>" +
      "<h1>" + esc(x.t) + '</h1><section class="knsec">' + x.html + "</section>";
    h += '<nav class="tnav">' + (prev ? '<a href="#/tools/kn/' + prev.id + '"><span>Previous</span>' + esc(prev.t) + "</a>" : "<i></i>") +
      (next ? '<a class="nx" href="#/tools/kn/' + next.id + '"><span>Next</span>' + esc(next.t) + "</a>" : "<i></i>") + "</nav></article>";
    if (opts.f) setTimeout(function () {
      var el = document.getElementById(opts.f);
      if (!el) return;
      el.scrollIntoView({ block: "center" });
      el.classList.add("flash");
      setTimeout(function () { el.classList.remove("flash"); }, 2200);
    }, 0);
    return h;
  }
  /* item 3: the logbook (logbook.js, shared with the new look; stays on this phone) */
  function logbook(parts) {
    var v = window.LOGBOOK.view(parts);
    return '<div class="crumb"><a href="#/tools">Tools</a> / ' + (v.title === "Logbook" ? "Logbook" : '<a href="#/tools/log">Logbook</a> / ' + esc(v.title)) +
      "</div><h1>" + esc(v.title) + "</h1>" + (v.lead ? '<p class="lead">' + esc(v.lead) + "</p>" : "") + '<div class="lb">' + v.html + "</div>";
  }
  function calc() {
    var h = '<div class="crumb"><a href="#/tools">Tools</a> / Calculators</div><h1>Age and quotient calculators</h1>';
    h += '<section class="card calc"><h2>1. Chronological age</h2>' +
      '<label>Date of birth<input type="date" id="dob"></label>' +
      '<label>Date of testing<input type="date" id="dot"></label>' +
      '<div class="out" id="ca-out">Enter the date of birth.</div>' +
      '<p class="small">Worked the way most test manuals do it: test date minus birth date, borrowing 30 days for a month and 12 months for a year. Days are left out of the months total; check your test\'s manual for its own rule on rounding days.</p></section>';
    h += '<section class="card calc"><h2>2. Quotient</h2>' +
      '<label>Which one<select id="qt">' +
      '<option value="iq">Ratio IQ, from mental age (MA)</option>' +
      '<option value="sq">Social quotient (VSMS), from social age (SA)</option>' +
      '<option value="dq">Developmental quotient, from developmental age (DA)</option></select></label>' +
      '<div class="two"><label><span id="ae-l">Mental age</span>, years<input type="number" id="aey" min="0" max="30" inputmode="numeric"></label>' +
      '<label>and months<input type="number" id="aem" min="0" max="11" inputmode="numeric"></label></div>' +
      '<div class="two"><label>Chronological age, years<input type="number" id="cay" min="0" max="99" inputmode="numeric"></label>' +
      '<label>and months<input type="number" id="cam" min="0" max="11" inputmode="numeric"></label></div>' +
      '<div class="out" id="q-out">Fill in both ages.</div>' +
      '<p class="small" id="q-note"></p></section>';
    setTimeout(wireCalc, 0);
    return h;
  }
  function wireCalc() {
    var $ = function (id) { return document.getElementById(id); };
    var NAMES = { iq: ["Mental age", "MA", "Ratio IQ"], sq: ["Social age", "SA", "Social quotient"], dq: ["Developmental age", "DA", "Developmental quotient"] };
    var NOTE = {
      iq: "Ratio IQ = MA / CA x 100, the formula behind Binet-type tests such as the Binet-Kamat. ICD-10 IQ ranges for intellectual disability: mild 50 to 69, moderate 35 to 49, severe 20 to 34, profound under 20. An IQ alone never makes the diagnosis: adaptive functioning (the VSMS) has to be low too.",
      sq: "SQ = SA / CA x 100, as on Malin's Indian adaptation of the Vineland Social Maturity Scale.",
      dq: "DQ = DA / CA x 100, for developmental schedules such as Gesell's."
    };
    $("dot").value = ymd(new Date());
    function ca() {
      var b = $("dob").value, t = $("dot").value;
      if (!b || !t) { $("ca-out").textContent = "Enter the date of birth."; return; }
      var B = b.split("-").map(Number), T = t.split("-").map(Number);
      var y = T[0] - B[0], m = T[1] - B[1], d = T[2] - B[2];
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
    var seen = {};
    C.pages.forEach(function (p) {
      p.notes.forEach(function (n) {
        if (!seen[n.slug]) { seen[n.slug] = 1; NOTEIDX.push({ k: "note", slug: n.slug, t: n.t, x: n.d }); }
      });
    });
  })();
  function results(s) {
    var words = s.toLowerCase().split(/\s+/).filter(Boolean), out = [];
    C.search.concat(NOTEIDX).forEach(function (e) {
      var title = e.t.toLowerCase(), all = title + " " + (e.x || "").toLowerCase();
      if (!words.every(function (w) { return all.indexOf(w) >= 0; })) return;
      out.push({ e: e, score: words.every(function (w) { return title.indexOf(w) >= 0; }) ? 0 : 1 });
    });
    out.sort(function (a, b) { return a.score - b.score; });
    return out.slice(0, 40).map(function (r) { return r.e; });
  }
  function snippet(x, words) {
    if (!x) return "";
    var low = x.toLowerCase(), i = -1;
    words.some(function (w) { i = low.indexOf(w); return i >= 0; });
    var a = Math.max(0, i - 50), s = (a ? "..." : "") + x.slice(a, a + 140) + (a + 140 < x.length ? "..." : "");
    var h = esc(s);
    words.forEach(function (w) {
      if (w.length < 2) return;
      h = h.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>");
    });
    return h;
  }
  function searchView(s) {
    var words = s.toLowerCase().split(/\s+/).filter(Boolean), rs = results(s), h = "";
    var KIND = { page: "Paper", unit: "Syllabus", test: "Core test", book: "Book", note: "Notes", phrase: "Kannada" };
    h += '<h1 class="sr-h">' + rs.length + (rs.length === 40 ? "+" : "") + " found for “" + esc(s) + "”</h1><div class=\"sr\">";
    rs.forEach(function (e) {
      var href, ext = false, where = "";
      if (e.k === "note") { href = notesLink(e.slug); ext = true; where = "Notes app"; }
      else if (e.k === "book") { href = "#/books?b=" + encodeURIComponent(e.t); where = pageName(PAGE[e.p]); }
      else if (e.k === "test" && e.c in TEST) { href = "#/tools/tests/" + e.c; where = "Test cards"; }
      else if (e.k === "phrase") { href = "#/tools/kn/" + e.p + "?f=" + e.f; where = "Kannada phrasebook"; }
      else { href = "#/p/" + e.p + (e.k === "page" ? "" : "?u=" + encodeURIComponent(e.t)); where = pageName(PAGE[e.p]); }
      h += '<a class="hit" href="' + href + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" +
        '<span class="k">' + KIND[e.k] + " &middot; " + esc(where) + "</span><b>" + esc(e.t) + "</b>" +
        (e.x ? '<span class="x">' + snippet(e.x, words) + "</span>" : "") + "</a>";
    });
    h += "</div>";
    h += '<a class="btn wide" href="' + NOTES + "#/search/" + encodeURIComponent(s) + '" target="_blank" rel="noopener">Search all of Notes for “' + esc(s) + "” &#8599;</a>";
    return h;
  }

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
  var lastHash = null;
  function route() {
    var r = parse(), a = r.parts, tab = "home", h;
    if (a[0] === "p") h = paper(a[1], r.opts);
    else if (a[0] === "notes") { tab = "notes"; h = notesTab(); }
    else if (a[0] === "books") { tab = "books"; h = booksTab(r.opts); }
    else if (a[0] === "tools") { tab = "tools"; h = a[1] === "calc" ? calc() : a[1] === "log" ? logbook(a.slice(2)) : a[1] === "tests" ? (a[2] ? testCard(a[2]) : testsList()) :
      a[1] === "kn" ? (a[2] ? knSec(a[2], r.opts) : knList()) : toolsTab(); }
    else h = home();
    main.innerHTML = h;
    if (tab === "home" && a[0] !== "p") offline();
    document.querySelectorAll(".tabs a").forEach(function (t) { t.classList.toggle("on", t.getAttribute("data-t") === tab); });
    if (location.hash !== lastHash && !r.opts.u && !r.opts.b && !r.opts.f) window.scrollTo(0, 0);
    lastHash = location.hash;
    q.value = ""; qx.hidden = true;
  }
  var timer = null;
  q.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var s = q.value.trim();
      qx.hidden = !s;
      if (s.length < 2) { if (!s) route(); return; }
      main.innerHTML = searchView(s);
      window.scrollTo(0, 0);
    }, 140);
  });
  q.addEventListener("keydown", function (e) { if (e.key === "Escape") { q.value = ""; route(); } });
  qx.addEventListener("click", function () { q.value = ""; route(); q.focus(); });
  window.addEventListener("hashchange", route);
  /* tapping the tab you are already on still clears a search */
  document.querySelectorAll(".tabs a").forEach(function (t) {
    t.addEventListener("click", function () { if (t.getAttribute("href") === (location.hash || "#/")) route(); });
  });
  route();
})();
