/* M.Clin.Psy app, course item 11: the course calendar (17 Dec 2026).
   One list of every date that matters. Two kinds:
   - working dates: the plan the Thesis kit and Course rules already give (thesis steps, records due, exams). They are
     estimates from the course start (14 Dec 2026) and say so; tap one to put in the real date once DIMHANS or RGUHS
     gives it.
   - real dates: the ones he adds himself (internals, postings, deadlines) or sets on a working one.
   Home counts down to the next real date (main.js reads CAL.upcoming()). Reminders: "Put on phone calendar" saves an
   .ics file with alarms, which the phone's own calendar app keeps and rings with no internet.
   The weekly posting (31 Dec 2026) is the same seven days over and over: WEEK below, or his own once he edits it. Home
   shows today's line (main.js reads CAL.duty()). His edit is kept as set.week, so Drive sync carries it like the rest.
   Everything stays in this phone's localStorage under one key; nothing is sent anywhere.
   main.js calls CAL.view(parts) and wraps it in its own header, the same way as the logbook. */
(function () {
  "use strict";
  var KEY = "mclinpsy-cal-v1", DAY = 864e5;
  var THESIS = "/sihan-met-flashcards/notes-app/#/read/mclinpsy-thesis?at=rul-4",
    RULES = "/sihan-met-flashcards/notes-app/#/read/mclinpsy-rules?at=ex-1";
  /* kind: label, colour (rgb), days before to remind by default */
  var KINDS = {
    exam: ["Exam", "255,96,84", 14], rec: ["Records due", "255,179,64", 14], int: ["Internal", "255,214,10", 3],
    post: ["Posting", "48,209,88", 1], th: ["Thesis", "185,140,255", 7], course: ["Course", "210,210,215", 1], other: ["Other", "90,200,250", 1]
  };
  var REMIND = [[1, "The day before"], [3, "3 days before"], [7, "A week before"], [14, "2 weeks before"], [30, "A month before"]];
  /* The working dates, word for word from the Thesis kit's "Your timeline, month by month" and Course rules' "What has
     to be in before each exam". A date of YYYY-MM means "some time that month". src: where the date comes from. */
  var PRESETS = [
    { id: "p-start", d: "2026-12-14", k: "course", real: 1, t: "Course starts at DIMHANS", n: "Year 1 classes and clinical placement begin." },
    { id: "p-topic", d: "2027-01-15", k: "th", t: "Thesis: topic agreed with your guide", n: "Narrow to one question, count eligible patients, check the tools exist in Kannada.", src: THESIS },
    { id: "p-proto", d: "2027-02-15", k: "th", t: "Thesis: protocol draft to your guide", n: "Email the tool authors for permission now; replies are slow.", src: THESIS },
    { id: "p-dept", d: "2027-03-15", k: "th", t: "Thesis: protocol approved by the department", n: "Then to the ethics committee (IEC) by its deadline.", src: THESIS },
    { id: "p-iec", d: "2027-05-15", k: "th", t: "Thesis: ethics committee approval", n: "Register on CTRI straight after, if it's an intervention study.", src: THESIS },
    { id: "p-syn", d: "2027-06", k: "th", t: "Thesis: synopsis upload to RGUHS", n: "Month 6 of the RGUHS timeline. The exact day is on RGUHS's calendar of events.", src: THESIS },
    { id: "p-ctri", d: "2027-06-20", k: "th", t: "Thesis: CTRI number in hand", n: "And the centre permission letter. Pilot 21 to 30 Jun.", src: THESIS },
    { id: "p-data", d: "2027-07-01", k: "th", t: "Thesis: data collection starts", n: "Screening log from day one. Enter data every week.", src: THESIS },
    { id: "p-wk13", d: "2027-09-30", k: "th", t: "Thesis: week-13 recruitment check", n: "On the kit's worked example, about 36 enrolled by now. Far behind? Act now.", src: THESIS },
    { id: "p-rec1", d: "2027-10", k: "rec", t: "Five psychodiagnostic records due", n: "Two months before the Year 1 exam (RGUHS M.Phil rule). DIMHANS will likely want them earlier: ask its date.", src: RULES },
    { id: "p-y1", d: "2027-12", k: "exam", t: "Year 1 exams and practical viva", n: "Estimate from the course start; RGUHS held the old M.Phil Part I in November in 2024 and 2025. Needs 80% attendance and the HoD's certificate on all 21 core tests.", src: RULES },
    { id: "p-dend", d: "2028-03-09", k: "th", t: "Thesis: data collection ends", n: "Finish cleaning, lock the data file, start the analysis.", src: THESIS },
    { id: "p-anal", d: "2028-04-15", k: "th", t: "Thesis: analysis done", n: "Then write Results, Discussion and Introduction.", src: THESIS },
    { id: "p-draft", d: "2028-04-30", k: "th", t: "Thesis: first full draft to your guide", n: "", src: THESIS },
    { id: "p-final", d: "2028-06-30", k: "th", t: "Thesis: final draft", n: "Collect appendix items a to g.", src: THESIS },
    { id: "p-plag", d: "2028-07-10", k: "th", t: "Thesis: plagiarism check and fixes", n: "Then the certificates signed: guide, co-guide, HoD seal.", src: THESIS },
    { id: "p-bind", d: "2028-07-25", k: "th", t: "Thesis: binding", n: "Three hardbound copies and a pen drive, in RCI's format.", src: THESIS },
    { id: "p-sub", d: "2028-07-31", k: "th", t: "Thesis: submit (your target)", n: "A month of spare time before the working due date.", src: THESIS },
    { id: "p-due", d: "2028-08-31", k: "th", t: "Thesis due to the university", n: "About three months before the Year 2 exam (RGUHS M.Phil rule).", src: THESIS },
    { id: "p-rec2", d: "2028-10", k: "rec", t: "Five therapy records due", n: "Two months before the Year 2 exam (RGUHS M.Phil rule). Ask DIMHANS for its own date.", src: RULES },
    { id: "p-y2", d: "2028-12", k: "exam", t: "Year 2 exams and practical viva", n: "Estimate from the course start; RGUHS notifies the real dates. Ask when the thesis viva is.", src: RULES }
  ];
  /* Unit B, as he gave it on 31 Dec 2026. Sunday first; "" = nothing set. to: the last day, "" until he knows it. */
  var WEEK = { name: "Unit B", days: ["", "Follow-up OPD", "Fresh case OPD", "Rounds", "Follow-up OPD", "Fresh case OPD", "Rounds"], n: "", to: "" };
  /* Public holidays 2027 for RGUHS and its affiliated colleges: RGUHS circular RGUHSB/EST/GEN/90/2026, posted
     21 Dec 2026. Kept out of the main list and out of Home's countdown. */
  var HOLSRC = "https://rguhs.ac.in/uploads/notifications/1797927066144-662902222.pdf";
  var HOLS = [
    ["2027-01-15", "Makara Sankranti"],
    ["2027-01-26", "Republic Day"],
    ["2027-03-06", "Maha Shivaratri"],
    ["2027-03-10", "Khutub-e-Ramzan (Eid al-Fitr)"],
    ["2027-03-26", "Good Friday"],
    ["2027-04-07", "Ugadi"],
    ["2027-04-14", "Ambedkar Jayanti"],
    ["2027-05-01", "Labour Day"],
    ["2027-05-17", "Bakrid"],
    ["2027-06-16", "Last day of Moharram"],
    ["2027-09-04", "Ganesh Chaturthi (Varasiddhi Vinayaka Vrata)"],
    ["2027-09-29", "Mahalaya Amavasya"],
    ["2027-10-02", "Gandhi Jayanti"],
    ["2027-10-15", "Valmiki Jayanti"],
    ["2027-10-28", "Naraka Chaturdashi"],
    ["2027-10-30", "Deepavali"],
    ["2027-11-01", "Kannada Rajyotsava"],
    ["2027-11-16", "Kanakadasa Jayanti"]
  ].map(function (h) { return { id: "h-" + h[0], d: h[0], k: "course", t: "Holiday: " + h[1], name: h[1], n: "", r: 1, fix: true }; });
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var WDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function $(id) { return document.getElementById(id); }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.own)) return { own: d.own, set: d.set || {}, hide: d.hide || {} };
    } catch (e) {}
    return { own: [], set: {}, hide: {} };
  }
  function store(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; }
  }
  /* days since 1970 for a YYYY-MM-DD (month-only dates count from the 1st), and for today on this phone */
  function dayNo(s) { var p = s.split("-").map(Number); return Math.round(Date.UTC(p[0], p[1] - 1, p[2] || 1) / DAY); }
  function today() { var n = new Date(); return Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAY); }
  function nice(s) {
    var p = s.split("-").map(Number);
    if (!p[2]) return MON[p[1] - 1] + " " + p[0];
    return WD[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()] + " " + p[2] + " " + MON[p[1] - 1] + (p[0] !== new Date().getFullYear() ? " " + p[0] : "");
  }
  function until(e, t) {
    if (e.m) return "";
    var n = dayNo(e.d) - t;
    return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n < 0 ? "" : "In " + n + " days";
  }

  /* every entry, presets with his changes on top, as { id, d, t, k, n, r, w (working), m (month only), own, hid, fix } */
  function all(d) {
    var out = PRESETS.map(function (p) {
      var s = d.set[p.id], e = { id: p.id, d: p.d, t: p.t, k: p.k, n: p.n, src: p.src, r: KINDS[p.k][2], w: !p.real, fix: !!p.real, hid: !!d.hide[p.id] };
      if (s) { e.d = s.d; e.w = false; e.r = s.r || e.r; if (s.n) e.n = s.n; e.was = p.d; }
      e.m = !/-\d\d-\d\d$/.test(e.d);
      return e;
    });
    d.own.forEach(function (o) {
      out.push({ id: o.id, d: o.d, t: o.t, k: KINDS[o.k] ? o.k : "other", n: o.n || "", r: o.r || 1, own: true, w: false, m: false });
    });
    return out.sort(function (a, b) { return dayNo(a.d) - dayNo(b.d) || (a.m ? 1 : 0) - (b.m ? 1 : 0); });
  }
  /* a month-only date is "done" once its month is over */
  function done(e, t) {
    if (!e.m) return dayNo(e.d) < t;
    var p = e.d.split("-").map(Number);
    return Math.round(Date.UTC(p[0], p[1], 1) / DAY) <= t;
  }

  /* ---------- the weekly posting ---------- */
  function week(d) {
    var w = d.set.week;
    return w && Array.isArray(w.days) && w.days.length === 7 ? w : WEEK;
  }
  function over(w, t) { return !!w.to && dayNo(w.to) < t; }
  function wdOf(t) { return new Date(t * DAY).getUTCDay(); }
  function weekBox(d, t) {
    var w = week(d), now = wdOf(t);
    return '<section class="lb-box cal-week"><h2>' + esc(w.name) + ", every week</h2>" +
      (over(w, t) ? '<p class="small">This posting ended on ' + esc(nice(w.to)) + ". Tap Change to put in the next one.</p>" : "") +
      "<ul>" + [1, 2, 3, 4, 5, 6, 0].map(function (i) {
        return "<li" + (i === now && !over(w, t) ? ' class="on"' : "") + "><span>" + WDAY[i] + "</span><b>" + (esc(w.days[i]) || "Not set") + "</b></li>";
      }).join("") + "</ul>" + (w.n ? '<p class="small">' + esc(w.n) + "</p>" : "") +
      (w.to && !over(w, t) ? '<p class="small">Until ' + esc(nice(w.to)) + ".</p>" : "") +
      '<div class="lb-acts"><a class="btn ghost" href="#/tools/cal/week">Change</a></div></section>';
  }
  function weekForm() {
    var w = week(load());
    var h = '<section class="calc lb-form"><label>Posting<input id="w-name" maxlength="40" autocomplete="off" value="' + esc(w.name) + '"></label>' +
      [1, 2, 3, 4, 5, 6, 0].map(function (i) {
        return "<label>" + WDAY[i] + '<input id="w-' + i + '" maxlength="60" autocomplete="off" value="' + esc(w.days[i]) + '"' + (i ? "" : ' placeholder="e.g. Off, or duty"') + "></label>";
      }).join("") +
      '<label>Note<input id="w-n" maxlength="160" autocomplete="off" placeholder="e.g. OPD 9 to 1, rounds at 8.30" value="' + esc(w.n) + '"></label>' +
      '<label>Last day, if you know it<input type="date" id="w-to" value="' + esc(w.to) + '"></label>' +
      '<p class="lb-err" id="c-err" role="alert" hidden></p><div class="lb-acts"><button type="button" class="btn" id="w-save">Save</button>' +
      '<a class="btn ghost" href="#/tools/cal">Cancel</a></div></section>';
    setTimeout(function () {
      $("w-save").addEventListener("click", function () {
        var d = load(), p = $("c-err"), name = $("w-name").value.trim();
        p.hidden = true;
        if (!name) { p.textContent = "Write the posting's name."; p.hidden = false; return; }
        d.set.week = { name: name, days: WDAY.map(function (x, i) { return $("w-" + i).value.trim(); }), n: $("w-n").value.trim(), to: $("w-to").value };
        if (!store(d)) { p.textContent = "Couldn't save on this phone. Is the storage full?"; p.hidden = false; return; }
        location.replace("#/tools/cal");
      });
    }, 0);
    return { title: "Your week", lead: "New unit or new days? Change them here and Home follows.", html: h };
  }

  /* ---------- the list ---------- */
  function item(e, t) {
    var K = KINDS[e.k], tag = e.w ? "Working date" : until(e, t), href = e.fix ? "" : "#/tools/cal/edit/" + esc(e.id);
    var hol = e.name ? null : HOLS.filter(function (h) { return h.d === e.d; })[0];
    var x = [hol ? "Public holiday: " + hol.name + "." : "", e.n && !/[.!?]$/.test(e.n) ? e.n + "." : e.n, e.was ? "Was a working date: " + nice(e.was) + "." : ""].filter(Boolean).join(" ");
    return "<" + (href ? 'a href="' + href + '"' : "div") + ' class="lb-item cal-item' + (e.w ? " cal-w" : "") + '" style="--c:rgb(' + K[1] + ");--cr:" + K[1] + '">' +
      '<span class="lb-k">' + esc(e.name ? "Holiday" : K[0]) + '</span><span class="lb-d">' + esc(nice(e.d)) + "</span><b>" + esc(e.name || e.t) + "</b>" +
      '<span class="lb-x">' + esc(x) + "</span>" + (tag ? '<span class="lb-s' + (e.w ? "" : " ok") + '">' + esc(tag) + "</span>" : "") +
      "</" + (href ? "a" : "div") + ">";
  }
  function listView() {
    var d = load(), t = today(), es = all(d), up = [], past = [], hid = [];
    es.forEach(function (e) { (e.hid ? hid : done(e, t) ? past : up).push(e); });
    var h = '<div class="lb-add"><a class="btn" href="#/tools/cal/add">+ Add a date</a></div>';
    h += weekBox(d, t);
    if (!d.own.length && !Object.keys(d.set).filter(function (k) { return k !== "week"; }).length)
      h += '<p class="lb-priv"><b>Dates in grey are working dates</b> from the Thesis kit and Course rules, estimated from the course start. ' +
        "When DIMHANS or RGUHS gives you a real date, tap the row and put it in. Add internals, postings and deadlines with + Add a date.</p>";
    var month = "";
    up.forEach(function (e) {
      var p = e.d.split("-").map(Number), m = MONTH[p[1] - 1] + " " + p[0];
      if (m !== month) { month = m; h += '<h3 class="lb-m">' + esc(m) + "</h3>"; }
      h += item(e, t);
    });
    if (!up.length) h += '<p class="lb-empty">Nothing coming up. Add a date.</p>';
    h += '<section class="lb-box cal-ics"><h2>Reminders on your phone</h2>' +
      '<p class="small">Saves a calendar file. Open it and pick your Calendar app: each date goes in with a reminder ' +
      "at 9 am (the day before, and earlier for exams and records), and it rings with no internet.</p>" +
      '<label class="lb-chk"><input type="checkbox" id="cal-w" checked> Working dates too</label>' +
      '<label class="lb-chk"><input type="checkbox" id="cal-h"> Public holidays too</label>' +
      '<div class="lb-acts"><button type="button" class="btn" id="cal-ics">Put on phone calendar</button></div>' +
      '<p class="small" id="cal-msg" role="status"></p>' +
      '<p class="small">Changed a date here after adding the file? Delete the old one in your calendar app, then add the file again.</p></section>';
    h += '<details class="lb-box cal-more" id="cal-hols"><summary>Public holidays 2027 (' + HOLS.length + ")</summary>" +
      '<p class="small">From <a href="' + HOLSRC + '" target="_blank" rel="noopener">RGUHS\'s 2027 list</a> for the university and its colleges. ' +
      "Every Sunday and every second and fourth Saturday is off too, so holidays that fall on those days aren't listed. " +
      "Ward postings may still run on a holiday, so ask your department.</p>" + HOLS.map(function (e) { return item(e, t); }).join("") + "</details>";
    if (past.length) h += '<details class="lb-box cal-more"><summary>Done (' + past.length + ")</summary>" + past.slice().reverse().map(function (e) { return item(e, t); }).join("") + "</details>";
    if (hid.length) h += '<details class="lb-box cal-more"><summary>Hidden (' + hid.length + ")</summary>" + hid.map(function (e) { return item(e, t); }).join("") + "</details>";
    h += '<p class="small">Where the working dates come from: <a href="' + THESIS + '" target="_blank" rel="noopener">Thesis kit, Your timeline</a> and ' +
      '<a href="' + RULES + '" target="_blank" rel="noopener">Course rules, What has to be in before each exam</a>. ' + (window.DriveSync && DriveSync.signedIn() ? "Your dates sync with your other device." : "Everything stays on this phone.") + '</p>';
    setTimeout(wireList, 0);
    return { title: "Course calendar", lead: "Exams, records, internals and the thesis, in date order. Real dates count down on Home.", html: h };
  }
  function wireList() {
    var b = $("cal-ics");
    if (!b) return;
    b.addEventListener("click", function () {
      var t = today(), w = $("cal-w").checked;
      var es = all(load()).filter(function (e) { return !e.hid && !done(e, t) && (w || !e.w); });
      if ($("cal-h").checked) es = es.concat(HOLS.filter(function (e) { return !done(e, t); }));
      if (!es.length) { $("cal-msg").textContent = "No dates to add yet. Add one, or tick Working dates too."; return; }
      download("mclinpsy-dates.ics", ics(es), "text/calendar");
      $("cal-msg").textContent = "Saved mclinpsy-dates.ics with " + es.length + " date" + (es.length === 1 ? "" : "s") +
        ". Open it from the download message or Files, then pick your Calendar app.";
    });
  }
  function download(name, text, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  /* ---------- the .ics file: all-day events, alarms at 9 am on the morning(s) before ---------- */
  function icsText(s) { return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
  function fold(line) {
    var out = [];
    while (line.length > 70) { out.push(line.slice(0, 70)); line = " " + line.slice(70); }
    out.push(line);
    return out.join("\r\n");
  }
  function ics(es) {
    var now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sihan//M.Clin.Psy course calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
    es.forEach(function (e) {
      var start = e.m ? e.d + "-01" : e.d, s = dayNo(start), end = new Date((s + 1) * DAY).toISOString().slice(0, 10);
      var title = (e.m ? nice(e.d) + ": " : "") + e.t + (e.w ? " (working date)" : "");
      var desc = [e.n, e.w ? "Working date from the M.Clin.Psy app. Replace it with the real one when DIMHANS or RGUHS gives it." : ""].filter(Boolean).join(" ");
      L.push("BEGIN:VEVENT", "UID:" + e.id + "@mclinpsy-course", "DTSTAMP:" + now,
        "DTSTART;VALUE=DATE:" + start.replace(/-/g, ""), "DTEND;VALUE=DATE:" + end.replace(/-/g, ""),
        "SUMMARY:" + icsText(title), "CATEGORIES:" + icsText(KINDS[e.k][0]), "TRANSP:TRANSPARENT");
      if (desc) L.push("DESCRIPTION:" + icsText(desc));
      // 9 am N days before = N days before the start of the day, plus 15 hours back
      [e.r, 1].filter(function (n, i, a) { return n && a.indexOf(n) === i; }).forEach(function (n) {
        L.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsText(e.t), "TRIGGER:-P" + (n - 1 ? n - 1 + "D" : "") + "T15H", "END:VALARM");
      });
      L.push("END:VEVENT");
    });
    L.push("END:VCALENDAR");
    return L.map(fold).join("\r\n") + "\r\n";
  }

  /* ---------- add / edit ---------- */
  function opts(list, val) {
    return list.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (String(val) === String(o[0]) ? " selected" : "") + ">" + esc(o[1]) + "</option>";
    }).join("");
  }
  function formView(e) {
    var isNew = !e, pre = e && !e.own;
    e = e || { d: "", t: "", k: "int", n: "", r: KINDS.int[2] };
    var h = '<section class="calc lb-form">';
    if (pre) {
      h += '<p class="cal-what"><b>' + esc(e.t) + "</b>" + (e.w ? "Working date: " + esc(nice(e.d)) + "." : "Working date was " + esc(nice(e.was)) + ".") + "</p>";
      h += '<label>The real date<input type="date" id="c-d" value="' + (e.w ? "" : esc(e.d)) + '"></label>';
    } else {
      h += '<label>Date<input type="date" id="c-d" value="' + esc(e.d) + '"></label>';
      h += '<label>What<input id="c-t" maxlength="80" autocomplete="off" placeholder="e.g. Internal test, Paper I" value="' + esc(e.t) + '"></label>';
      h += '<label>Kind<select id="c-k">' + opts(Object.keys(KINDS).filter(function (k) { return k !== "course"; }).map(function (k) { return [k, KINDS[k][0]]; }), e.k) + "</select></label>";
    }
    h += '<label>Remind me<select id="c-r">' + opts(REMIND, e.r) + "</select></label>";
    h += '<label>Note<input id="c-n" maxlength="160" autocomplete="off" value="' + esc(pre ? (load().set[e.id] || {}).n : e.n) + '"' +
      (pre ? ' placeholder="e.g. From the HoD\'s notice"' : "") + "></label>";
    h += '<p class="lb-err" id="c-err" role="alert" hidden></p><div class="lb-acts"><button type="button" class="btn" id="c-save">Save</button>' +
      '<a class="btn ghost" href="#/tools/cal">Cancel</a>';
    if (pre && !e.w) h += '<button type="button" class="btn ghost" id="c-undo">Back to the working date</button>';
    if (pre) h += '<button type="button" class="btn ghost lb-del" id="c-hide">' + (e.hid ? "Show it again" : "Hide it") + "</button>";
    else if (!isNew) h += '<button type="button" class="btn ghost lb-del" id="c-del">Delete</button>';
    h += "</div></section>";
    if (pre && e.src) h += '<p class="small">Where this date comes from: <a href="' + e.src + '" target="_blank" rel="noopener">' +
      (e.src === THESIS ? "Thesis kit, Your timeline" : "Course rules, What has to be in before each exam") + "</a>.</p>";
    setTimeout(function () { wireForm(e, isNew, pre); }, 0);
    return { title: isNew ? "Add a date" : pre ? "Set the real date" : "Edit the date", lead: "", html: h };
  }
  function wireForm(e, isNew, pre) {
    var k = $("c-k");
    if (k && isNew) k.addEventListener("change", function () { $("c-r").value = String(KINDS[k.value][2]); });
    function err(t) { var p = $("c-err"); p.textContent = t; p.hidden = false; p.scrollIntoView({ block: "center" }); }
    function save(d) {
      if (!store(d)) return err("Couldn't save on this phone. Is the storage full?");
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      location.replace("#/tools/cal");
    }
    $("c-save").addEventListener("click", function () {
      var d = load(), day = $("c-d").value, r = +$("c-r").value, n = $("c-n").value.trim();
      if (!/^\d{4}-\d\d-\d\d$/.test(day)) return err("Pick the date.");
      if (pre) { d.set[e.id] = { d: day, r: r, n: n }; delete d.hide[e.id]; return save(d); }
      var t = $("c-t").value.trim();
      if (!t) return err("Write what it is.");
      var o = { id: e.id || "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d: day, t: t, k: $("c-k").value, r: r, n: n };
      d.own = d.own.filter(function (x) { return x.id !== o.id; }).concat([o]);
      save(d);
    });
    var u = $("c-undo"), hd = $("c-hide"), del = $("c-del");
    if (u) u.addEventListener("click", function () { var d = load(); delete d.set[e.id]; save(d); });
    if (hd) hd.addEventListener("click", function () {
      var d = load();
      if (d.hide[e.id]) delete d.hide[e.id]; else d.hide[e.id] = 1;
      save(d);
    });
    if (del) del.addEventListener("click", function () {
      if (!confirm("Delete this date? It can't be undone.")) return;
      var d = load();
      d.own = d.own.filter(function (x) { return x.id !== e.id; });
      save(d);
    });
  }

  window.CAL = {
    /* parts after #/tools/cal: [] = the list, ["add"], ["edit", id], ["week"] */
    view: function (parts) {
      if (parts[0] === "add") return formView(null);
      if (parts[0] === "week") return weekForm();
      if (parts[0] === "edit") {
        var e = all(load()).filter(function (x) { return x.id === parts[1] && !x.fix; })[0];
        if (e) return formView(e);
      }
      return listView();
    },
    /* for Home: today's line of the weekly posting, or null when it's over or today and tomorrow are both blank */
    duty: function () {
      var t = today(), w = week(load()), a = w.days[wdOf(t)], b = over(w, t + 1) ? "" : w.days[wdOf(t + 1)];
      if (over(w, t) || !a && !b) return null;
      var hol = HOLS.filter(function (h) { return dayNo(h.d) === t; })[0];
      return { name: w.name, day: WDAY[wdOf(t)], now: a, next: b, hol: hol ? hol.name : "" };
    },
    /* for Home: dates not over yet and not hidden, in order, as { t, d, kind, n, w, m } */
    upcoming: function () {
      var t = today();
      return all(load()).filter(function (e) { return !e.hid && !done(e, t); }).map(function (e) {
        return { t: e.t, d: e.d, kind: KINDS[e.k][0], n: e.n, w: e.w, m: e.m, on: nice(e.d) };
      });
    }
  };
})();
