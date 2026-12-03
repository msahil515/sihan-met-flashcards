/* Control room: shared code for the tracker pages. Loaded in <head> so the theme is set before first paint.
   Data comes from the same files the rest of the site already keeps up to date:
     admissions/watch.json   the colleges on the radar (dates off the official notices)
     news/news.json          the news board (refreshed 8 AM and 3 PM IST)
     progress/index.html     the progress board's TASKS list (the bot edits it in place) */
(function () {
  "use strict";
  var BASE = "/sihan-met-flashcards/";
  var DAY = 864e5, HOUR = 36e5, MIN = 6e4, SOON = 7 * DAY;
  var root = document.documentElement;
  if (location.pathname.indexOf("/revamp-preview/") >= 0) root.classList.add("is-preview");

  /* ---- day / night ---- */
  var TKEY = "cr-theme";
  function setTheme(t) {
    root.setAttribute("data-theme", t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = t === "day" ? "#e8ebee" : "#191b1f";
    var b = document.getElementById("cr-theme");
    if (b) b.textContent = t === "day" ? "Night mode" : "Day mode";
  }
  var saved = null;
  try { saved = localStorage.getItem(TKEY); } catch (e) {}
  setTheme(saved === "day" ? "day" : "night");
  document.addEventListener("DOMContentLoaded", function () {
    setTheme(root.getAttribute("data-theme"));
    var b = document.getElementById("cr-theme");
    if (b) b.addEventListener("click", function () {
      var t = root.getAttribute("data-theme") === "day" ? "night" : "day";
      try { localStorage.setItem(TKEY, t); } catch (e) {}
      setTheme(t);
    });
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

  window.CR = {
    BASE: BASE, DAY: DAY, HOUR: HOUR, MIN: MIN, SOON: SOON,
    when: when, shortDay: shortDay, parts: parts, left: left, stateOf: stateOf,
    collegeState: collegeState, deadlines: deadlines, nextExam: nextExam, STATE_WORD: STATE_WORD,
    getJSON: getJSON, getTasks: getTasks, group: group, fixLinks: fixLinks, esc: esc, plain: plain
  };
})();
