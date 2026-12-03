/* Shared code for the home page and the tracker pages.
   Data comes from the same files the rest of the site already keeps up to date:
     admissions/watch.json   the colleges on the radar (dates off the official notices)
     news/news.json          the news board (refreshed 8 AM and 3 PM IST)
     progress/index.html     the progress board's TASKS list (the bot edits it in place) */
(function () {
  "use strict";
  var BASE = "/sihan-met-flashcards/";
  var DAY = 864e5, HOUR = 36e5, MIN = 6e4, SOON = 7 * DAY;

  /* ---- every page: the slim bar's menu on the phone, and the page's own brain region lit up top ----
     Dark only, like the launch page, so there is no day / night switch. */
  // the brain view that shows each region best (same as the home scroll)
  var VIEW = { amyg: [0.2, 0.08], pfc: [-0.55, 0.12], wern: [-0.02, 0.05], hipp: [0.34, 0.12] };
  document.addEventListener("DOMContentLoaded", function () {
    var nav = document.getElementById("lnav"), tog = nav && nav.querySelector(".tog");
    if (tog) {
      tog.onclick = function () { var o = nav.classList.toggle("open"); tog.setAttribute("aria-expanded", String(o)); };
      nav.querySelectorAll(".links a").forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("open"); }); });
    }
    var cv = document.querySelector("canvas.ph-brain"), reg = cv && cv.getAttribute("data-reg");
    if (!cv || !window.Brain || !VIEW[reg]) return;
    var B = Brain.create(cv);
    B.set({ cx: 0.46, cy: 0.5, scale: 0.95, labelSide: 1 });
    B.view(VIEW[reg][0], VIEW[reg][1]);
    B.focus(reg, 1);
    B.draw();
    document.fonts.ready.then(B.draw);
    addEventListener("resize", B.draw);
    // breathe only while it's on screen
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) B.start(); else B.stop(); }); }).observe(cv);
  });

  /* ---- time, always shown in IST ---- */
  var fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
  function parts(d) {
    var o = {};
    fmt.formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    o.dayPeriod = (o.dayPeriod || "").toUpperCase();
    return o;
  }
  function istKey(d) { var p = parts(d); return p.year + p.month + p.day; }
  // "Today, 5:00 PM" / "Mon 7 Dec, 11:00 AM" / "Sun 28 Mar 2027" (year only when it isn't this year)
  function when(iso, allday) {
    var d = new Date(iso), now = new Date(), p = parts(d), np = parts(now);
    var day;
    if (istKey(d) === istKey(now)) day = "Today";
    else if (istKey(d) === istKey(new Date(now.getTime() + DAY))) day = "Tomorrow";
    else day = p.weekday + " " + p.day + " " + p.month + (p.year !== np.year ? " " + p.year : "");
    return allday ? day : day + ", " + p.hour + ":" + p.minute + " " + p.dayPeriod;
  }
  function shortDay(iso) { var p = parts(new Date(iso)); return p.day + " " + p.month; }
  // Time left as one loud number and a unit: {n: "4", u: "days"}
  function left(ms) {
    if (ms <= 0) return { n: "0", u: "min" };
    if (ms < HOUR) { var m = Math.max(1, Math.floor(ms / MIN)); return { n: String(m), u: "min" }; }
    if (ms < 2 * DAY) { var h = Math.floor(ms / HOUR); return { n: String(h), u: h === 1 ? "hour" : "hours" }; }
    var dd = Math.floor(ms / DAY); return { n: String(dd), u: "days" };
  }
  function stateOf(ms) { return ms <= 0 ? "stop" : ms <= SOON ? "warn" : "go"; }

  /* ---- colleges ---- */
  var STATE_WORD = { go: "Open", warn: "Closing soon", stop: "Closed", idle: "Not out yet" };
  function collegeState(c, now) {
    now = now || Date.now();
    var ev = (c.events || []).slice().sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
    var next = null;
    for (var i = 0; i < ev.length; i++) if (new Date(ev[i].at).getTime() > now) { next = ev[i]; break; }
    if (c.closed) return { s: "stop", word: "Closed", text: c.closed, events: ev };
    if (!ev.length) return { s: "idle", word: STATE_WORD.idle, text: c.idle || "Notice not out yet", events: ev };
    if (!next) return { s: "stop", word: "Closed", text: "All dates have passed", events: ev };
    var ms = new Date(next.at).getTime() - now, s = stateOf(ms), word;
    if (next.kind === "apply") word = s === "warn" ? "Closing soon" : "Open";
    else word = (s === "warn" ? "Soon: " : "Booked: ") + next.label.toLowerCase();
    return { s: s, word: word, next: next, ms: ms, events: ev };
  }
  // Every deadline across the radar, for "Closing soon" on home
  function deadlines(colleges, now) {
    now = now || Date.now();
    var out = [];
    colleges.forEach(function (c) {
      if (c.closed) return;
      (c.events || []).forEach(function (e) {
        if (e.kind !== "apply") return;
        var ms = new Date(e.at).getTime() - now;
        if (ms > -2 * DAY) out.push({ c: c, e: e, ms: ms });
      });
    });
    return out.sort(function (a, b) { return a.ms - b.ms; });
  }
  // The next exam or interview Sihan is sitting
  function nextExam(colleges, now) {
    now = now || Date.now();
    var best = [];
    colleges.forEach(function (c) {
      if (c.you !== "sitting" || c.closed) return;
      (c.events || []).forEach(function (e) {
        if ((e.kind === "exam" || e.kind === "interview") && new Date(e.at).getTime() > now) best.push({ c: c, e: e });
      });
    });
    return best.sort(function (a, b) { return new Date(a.e.at) - new Date(b.e.at); });
  }

  /* ---- data ---- */
  function getJSON(path) {
    return fetch(BASE + path, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(path + " answered " + r.status);
      return r.json();
    });
  }
  // The progress board keeps its list inline as `var TASKS = [ ... ];` so the bot can edit it in place.
  function getTasks() {
    return fetch(BASE + "progress/index.html", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("progress board answered " + r.status);
      return r.text();
    }).then(function (t) {
      var i = t.indexOf("var TASKS = ["), j = t.indexOf("\n];", i);
      if (i < 0 || j < 0) throw new Error("progress board list not found");
      return new Function("return " + t.slice(i + 12, j + 3) + ";")();
    });
  }
  function group(tasks, start) {
    for (var i = 0; i < tasks.length; i++) if (tasks[i].group.indexOf(start) === 0) return { g: tasks[i], i: i };
    return { g: { group: start, items: [] }, i: -1 };
  }
  // Links inside TASKS are written relative to /progress/; make them work from any page
  function fixLinks(el, from) {
    el.querySelectorAll("a[href]").forEach(function (a) {
      var h = a.getAttribute("href");
      if (/^(https?:|mailto:|tel:|#|\/)/.test(h)) return;
      var u = new URL(h, location.origin + BASE + from);
      a.setAttribute("href", u.pathname + u.search + u.hash);
    });
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }
  function plain(html) { var d = document.createElement("div"); d.innerHTML = html; return d.textContent; }

  /* ---- answer sheet for "Waiting on you" (home and progress share it) ----
     Same storage keys and the same WhatsApp message as the old progress board, so picks carry over. */
  var AKEY = "progress-answers-v2", NKEY = "progress-notes-v1";
  function load(k) { try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } }
  function optLabel(o) { return typeof o === "string" ? o : o.l; }
  // items: the Waiting on you list, each with .num set to its number on the board
  // withNotes: show the notes box under each question (the progress page does, home doesn't)
  function answerSheet(host, items, withNotes) {
    var ANS = load(AKEY), NOTES = load(NKEY);
    function saveAns() { try { localStorage.setItem(AKEY, JSON.stringify(ANS)); } catch (e) {} }
    function saveNotes() { try { localStorage.setItem(NKEY, JSON.stringify(NOTES)); } catch (e) {} }
    function noteValue(k) { var v = NOTES[k]; return typeof v === "string" ? v : v && typeof v === "object" && typeof v.text === "string" ? v.text : ""; }
    function validAns(it) { var a = ANS[it.k]; return a && Number.isInteger(a.o) && a.o >= 0 && it.opts[a.o] !== undefined && a.label === optLabel(it.opts[a.o]) && typeof a.x === "string"; }
    var qs = items.filter(function (it) { return it.opts; });
    var refreshBar = function () {};

    var ol = document.createElement("ol");
    ol.className = "qs";
    host.appendChild(ol);
    items.forEach(function (it) {
      var li = document.createElement("li");
      li.className = "q";
      li.innerHTML = '<span class="qn">' + it.num + '</span><h3>' + it.t + "</h3>" +
        (withNotes || !it.opts ? '<div class="n">' + (it.n || "") + (it.link ? ' <a href="' + it.link + '">' + (it.linkText || "Open") + "</a>" : "") + "</div>" : "");
      ol.appendChild(li);
      if (!it.opts) return;
      var box = document.createElement("div");
      box.className = "opts";
      box.setAttribute("role", "group");
      box.setAttribute("aria-label", plain(it.t));
      it.opts.forEach(function (o, j) {
        var b = document.createElement("button"), l = String.fromCharCode(97 + j);
        b.type = "button"; b.className = "opt";
        b.innerHTML = '<span class="bub" data-l="' + l + '">' + l + "</span>";
        b.appendChild(document.createTextNode(optLabel(o)));
        b.onclick = function () {
          var a = ANS[it.k];
          if (a && a.o === j) delete ANS[it.k]; else ANS[it.k] = { o: j, x: "", label: optLabel(o) };
          saveAns(); paint();
        };
        box.appendChild(b);
      });
      var input = document.createElement("input");
      input.className = "field";
      input.oninput = function () { if (ANS[it.k]) { ANS[it.k].x = input.value; saveAns(); refreshBar(); } };
      li.appendChild(box); li.appendChild(input);
      if (withNotes) {
        var lab = document.createElement("label");
        lab.className = "field-l"; lab.textContent = "Notes (optional)";
        var notes = document.createElement("textarea");
        notes.className = "field"; notes.rows = 1; notes.value = noteValue(it.k);
        notes.setAttribute("aria-label", plain(it.t) + ": notes (optional)");
        notes.oninput = function () { NOTES[it.k] = notes.value; saveNotes(); refreshBar(); };
        lab.appendChild(notes);
        li.appendChild(lab);
      }
      function paint() {
        var a = validAns(it) ? ANS[it.k] : null, o = a ? it.opts[a.o] : null;
        [].forEach.call(box.children, function (b, j) { b.setAttribute("aria-pressed", String(!!a && a.o === j)); });
        input.style.display = o && o.ask ? "block" : "none";
        if (o && o.ask) { input.placeholder = o.ask; input.setAttribute("aria-label", plain(it.t) + ": " + o.ask); input.value = a.x || ""; }
        refreshBar();
      }
      paint();
    });
    if (!qs.length) return;

    var bar = document.createElement("div");
    bar.className = "sendbar";
    bar.innerHTML = '<p class="sum"></p><pre class="prev"></pre><div class="rowb"><a class="btn wa" target="_blank" rel="noopener">Send on WhatsApp</a><button class="btn ghost cp" type="button">Copy</button></div>';
    host.appendChild(bar);
    var sum = bar.querySelector(".sum"), prev = bar.querySelector(".prev"), wa = bar.querySelector(".wa"), cp = bar.querySelector(".cp");
    function picked() { return qs.filter(validAns); }
    function noted() { return qs.filter(function (it) { return noteValue(it.k).trim(); }); }
    function code(it) { return it.num + String.fromCharCode(97 + ANS[it.k].o); }
    function text() {
      var ps = picked(), ns = noted(), lines = [];
      if (ps.length) {
        lines.push("Waiting on you answers: " + ps.map(code).join(" "));
        ps.forEach(function (it) {
          var a = ANS[it.k], x = (a.x || "").trim();
          lines.push(it.num + ". " + plain(it.t) + ": " + optLabel(it.opts[a.o]) + (x ? " (" + x + ")" : ""));
        });
      }
      if (ns.length) {
        if (!ps.length) lines.push("Notes only, no option selected");
        ns.forEach(function (it) { lines.push(it.num + ". " + plain(it.t) + (validAns(it) ? " notes: " : " notes (no option selected): ") + noteValue(it.k).trim()); });
      }
      return lines.join("\n");
    }
    refreshBar = function () {
      var ps = picked(), ns = noted(), on = !!(ps.length || ns.length);
      sum.innerHTML = ps.length ? ps.length + " of " + qs.length + " filled in: <b>" + ps.map(code).join(" ") + "</b>" + (ns.length ? ", notes on " + ns.length : "")
        : ns.length ? "Notes only, on " + ns.length + " of " + qs.length
        : "Pick an answer on any question you can. Nothing is sent until you press Send on WhatsApp.";
      prev.textContent = on ? text() : "";
      prev.hidden = !on;
      wa.classList.toggle("off", !on); cp.classList.toggle("off", !on);
      if (on) wa.href = "https://wa.me/?text=" + encodeURIComponent(text()); else wa.removeAttribute("href");
    };
    cp.onclick = function () {
      var t = text(); if (!t) return;
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { cp.textContent = "Copied"; setTimeout(function () { cp.textContent = "Copy"; }, 1800); });
    };
    refreshBar();
  }

  /* ---- everything the home page needs, in one go (the a/b/c home versions use this) ---- */
  function homeData() {
    var now = Date.now(), out = { exam: null, then: [], closing: [], colleges: [], waiting: [], owed: 0, watch: 0, tally: null, news: null };
    var dates = getJSON("admissions/watch.json").then(function (w) {
      var ex = nextExam(w.colleges, now);
      if (ex.length) {
        out.exam = { c: ex[0].c, e: ex[0].e, at: new Date(ex[0].e.at).getTime(), name: (ex[0].c.short || ex[0].c.name) + " " + ex[0].e.label.toLowerCase(),
          when: when(ex[0].e.at, ex[0].e.allday), detail: ex[0].e.detail || "", link: (ex[0].c.links || [])[0] || null };
        out.then = ex.slice(1, 3).map(function (x) { return { label: x.e.label, when: when(x.e.at, x.e.allday), left: left(new Date(x.e.at).getTime() - now) }; });
      }
      out.closing = deadlines(w.colleges, now).filter(function (x) { return x.ms <= SOON; }).map(function (x) {
        return { id: x.c.id, name: x.c.short || x.c.name, label: x.e.label, ms: x.ms, st: stateOf(x.ms), left: left(x.ms), when: when(x.e.at, x.e.allday), detail: x.e.detail || "" };
      });
      out.tally = { warn: 0, go: 0, idle: 0, stop: 0 };
      out.colleges = w.colleges.map(function (c) { var st = collegeState(c, now); out.tally[st.s]++; return { c: c, st: st }; });
    });
    var tasks = getTasks().then(function (t) {
      out.waiting = group(t, "Waiting on you").g.items;
      out.owed = group(t, "Still owed").g.items.length;
      out.watch = group(t, "Live watch").g.items.length;
    });
    var news = getJSON("news/news.json").then(function (n) {
      var feed = (n.feed || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      out.news = { top: feed[0] || null, checked: n.last_refreshed ? when(n.last_refreshed) : "" };
    }).catch(function () {});
    return Promise.all([dates, tasks, news]).then(function () { return out; });
  }
  var APPS = [
    { id: "tests", name: "Tests", what: "Every mock and past paper", icon: BASE + "tests-app/icon.svg", url: BASE + "tests-app/" },
    { id: "namelock", name: "Name Lock", what: "Who said what, and the interview world", icon: BASE + "name-lock/app/icons/icon-180.png", url: BASE + "name-lock/app/index.html" },
    { id: "library", name: "Library", what: "All your notes and reading", icon: BASE + "notes-app/icons/icon-192.png", url: BASE + "notes-app/" },
    { id: "textbooks", name: "Textbook Library", what: "Pinel, Schultz, Eysenck, Final Textbook", icon: "https://msahil515.github.io/sihan-psych-notes/icon-192.png", url: "https://msahil515.github.io/sihan-psych-notes/" }
  ];

  window.CR = {
    BASE: BASE, DAY: DAY, HOUR: HOUR, MIN: MIN, SOON: SOON,
    when: when, shortDay: shortDay, parts: parts, left: left, stateOf: stateOf,
    collegeState: collegeState, deadlines: deadlines, nextExam: nextExam, STATE_WORD: STATE_WORD,
    getJSON: getJSON, getTasks: getTasks, group: group, fixLinks: fixLinks, esc: esc, plain: plain, answerSheet: answerSheet, homeData: homeData, APPS: APPS
  };
})();
