/* M.Clin.Psy app, course item 3: the logbook (12 Dec 2026).
   Cases worked up, tests given and therapy sessions, each with the supervisor's sign-off, plus the counts RCI asks for:
   5 psychodiagnostic records in Year 1 (one child, one neuropsychological), 5 therapy records in Year 2 (one child),
   and all 21 core tests before the Year 1 exams.
   Privacy: initials and the hospital reg no only, never a name (the form refuses more than 4 letters of initials).
   Everything stays in this phone's localStorage under one key that sync.js never touches; nothing is sent anywhere.
   Backup = a file he saves himself. main.js calls LOGBOOK.view(parts) and wraps it in its own header. */
(function () {
  "use strict";
  var KEY = "mclinpsy-logbook-v1", C = window.COURSE || {}, TESTS = C.tests || [], TNAME = {};
  TESTS.forEach(function (t) { TNAME[t.id] = t.n + ". " + t.t; });
  var KINDS = { case: "Case", test: "Test", ther: "Therapy" };
  var ADD = { case: "New case", test: "Test given", ther: "Therapy session" };
  var SETTINGS = ["OPD", "Inpatient ward", "Child clinic", "Neuro clinic", "Other specialty clinic", "Emergency", "Other"];
  var GROUPS = { adult: "Adult", child: "Child or adolescent", neuro: "Neuropsychological" };
  var THERAPIES = ["CBT", "Behaviour therapy", "Family therapy", "Couple or marital therapy", "Supportive therapy", "Psychoeducation",
    "Relaxation or biofeedback", "Group therapy", "Child or play therapy", "Motivational interviewing", "Other"];
  var RECS = { "": "No", dx: "Yes, psychodiagnostic record (Year 1)", ther: "Yes, therapy record (Year 2)" };
  var filter = "all";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function ymd(d) {
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function nice(s, opt) { return new Date(s + "T00:00:00").toLocaleDateString("en-IN", opt || { day: "numeric", month: "short" }); }
  function $(id) { return document.getElementById(id); }

  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.e)) return d;
    } catch (e) {}
    return { e: [], b: "" };
  }
  function store(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; }
  }
  /* a backup file, and whether one is due: entries changed since the last one, and a week gone (or, with no backup yet,
     3 entries or 2 days). Drive or WhatsApp keeps it off this phone, which is the point; Chrome shares .txt but not .json */
  function backupText() {
    return JSON.stringify({ app: "mclinpsy-logbook", v: 1, saved: ymd(new Date()), e: load().e }, null, 1);
  }
  function backedUp() { var d = load(); d.b = ymd(new Date()); d.bt = Date.now(); store(d); }
  function shareFile() { return new File([backupText()], "mclinpsy-logbook-" + ymd(new Date()) + ".txt", { type: "text/plain" }); }
  function canShare() { try { return !!navigator.canShare && navigator.canShare({ files: [shareFile()] }); } catch (e) { return false; } }
  function backup(how) {
    if (how === "share") return navigator.share({ files: [shareFile()], title: "Logbook backup" }).then(backedUp);
    download("mclinpsy-logbook-" + ymd(new Date()) + ".json", backupText(), "application/json");
    backedUp();
    return Promise.resolve();
  }
  function due() {
    var d = load(), at = d.bt || (d.b ? Date.parse(d.b + "T23:59:59") : 0);
    var left = d.e.filter(function (e) { return (e.u || 0) > at; }), first = Math.min.apply(null, left.map(function (e) { return e.u; }));
    var is = left.length && (at ? Date.now() - at > 7 * 864e5 : left.length >= 3 || Date.now() - first > 2 * 864e5);
    return is ? { n: left.length, last: d.b ? nice(d.b) : "" } : null;
  }
  function byDate(a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : (b.u || 0) - (a.u || 0); }
  function hours(min) { return String(Math.round(min / 6) / 10); }

  function stats(es) {
    var s = { cases: 0, tests: 0, sess: 0, min: 0, uns: 0, core: {}, dx: 0, dxChild: false, dxNeuro: false, th: 0, thChild: false };
    es.forEach(function (e) {
      if (!e.sg) s.uns++;
      if (e.k === "case") {
        s.cases++;
        if (e.rec === "dx") { s.dx++; if (e.grp === "child") s.dxChild = true; if (e.grp === "neuro") s.dxNeuro = true; }
        if (e.rec === "ther") { s.th++; if (e.grp === "child") s.thChild = true; }
      } else if (e.k === "test") {
        s.tests++;
        if (TNAME[e.t]) s.core[e.t] = (s.core[e.t] || 0) + 1;
      } else if (e.k === "ther") { s.sess++; s.min += +e.min || 0; }
    });
    s.coreN = Object.keys(s.core).length;
    return s;
  }
  function yes(ok, what) { return '<i class="' + (ok ? "ok" : "no") + '">' + (ok ? "&#10003; " : "") + what + (ok ? "" : ": not yet") + "</i>"; }

  /* ---------- the list ---------- */
  function listView() {
    var d = load(), s = stats(d.e), h = "";
    h += '<p class="lb-priv"><b>Initials and hospital reg no only, never a name.</b> ' + (window.DriveSync && DriveSync.signedIn() && DriveSync.hasPass() ? "It syncs with your other device, locked with your passphrase. Still save a backup file every week or so." : "It all stays on this phone and nothing is sent anywhere, so save a backup file every week or so.") + '</p>';
    h += '<div class="lb-add">' + Object.keys(ADD).map(function (k) {
      return '<a class="btn" href="#/tools/log/add/' + k + '">+ ' + ADD[k] + "</a>";
    }).join("") + "</div>";
    h += '<div class="lb-stats">' +
      "<div><b>" + s.cases + "</b><span>cases worked up</span></div>" +
      "<div><b>" + s.tests + "</b><span>tests given, " + s.coreN + " of 21 core tests</span></div>" +
      "<div><b>" + hours(s.min) + "</b><span>therapy hours, " + s.sess + " session" + (s.sess === 1 ? "" : "s") + "</span></div>" +
      '<div class="' + (s.uns ? "lb-warn" : "") + '"><b>' + s.uns + "</b><span>not signed yet</span></div></div>";
    h += '<section class="lb-box"><h2>Full-length records</h2>' +
      '<div class="lb-rec"><b>Psychodiagnostic records: ' + s.dx + " of 5</b><span>Year 1, 100 marks. " +
      yes(s.dxChild, "one child case") + " " + yes(s.dxNeuro, "one neuropsychological case") + "</span></div>" +
      '<div class="lb-rec"><b>Therapy records: ' + s.th + " of 5</b><span>Year 2, 100 marks. " + yes(s.thChild, "one child case") + "</span></div>" +
      '<p class="small">A case counts here once you open it and set Full-length record. The 13 headings each record needs are in the <a href="/sihan-met-flashcards/notes-app/#/read/mclinpsy-workup" target="_blank" rel="noopener">case workup kit</a>.</p></section>';
    h += '<details class="lb-box lb-core"><summary>Core tests given: ' + s.coreN + " of 21</summary><ul>" + TESTS.map(function (t) {
      var n = s.core[t.id] || 0;
      return '<li class="' + (n ? "ok" : "") + '"><a href="#/tools/tests/' + t.id + '">' + esc(TNAME[t.id]) + "</a><span>" +
        (n ? "&#10003; " + n + (n === 1 ? " time" : " times") : "not yet") + "</span></li>";
    }).join("") + '</ul><p class="small">You need the HOD\'s certificate on all 21 to sit the Year 1 exams. Tap a test for its card.</p></details>';
    h += '<div class="lb-chips" role="group" aria-label="Show">' +
      [["all", "All", d.e.length], ["case", "Cases", s.cases], ["test", "Tests", s.tests], ["ther", "Therapy", s.sess], ["uns", "Not signed", s.uns]].map(function (c) {
        return '<button type="button" data-f="' + c[0] + '" aria-pressed="' + (filter === c[0]) + '">' + c[1] + " <span>" + c[2] + "</span></button>";
      }).join("") + "</div>";
    h += '<div id="lb-list"></div>';
    var old = d.b ? Math.floor((Date.now() - Date.parse(d.b + "T00:00:00")) / 864e5) : -1;
    h += '<section class="lb-box"><h2>Backup</h2><p class="small' + (d.e.length && (old < 0 || old > 7) ? " lb-warn" : "") + '">' +
      (d.b ? "Last backup file: " + esc(nice(d.b, { day: "numeric", month: "short", year: "numeric" })) + "." : "No backup file yet.") +
      " If this phone is lost or the browser data is cleared, the backup file is the only copy. Keep it somewhere other than this phone, like your Drive.</p>" +
      '<div class="lb-acts">' + (canShare() ? '<button type="button" class="btn" id="lb-share">Send to Drive or WhatsApp</button>' : "") +
      '<button type="button" class="btn ghost" id="lb-json">Save to Downloads</button>' +
      '<button type="button" class="btn ghost" id="lb-csv">Spreadsheet (CSV)</button>' +
      '<label class="btn ghost">Load a backup file<input type="file" accept=".json,.txt,application/json,text/plain" id="lb-load" hidden></label></div>' +
      '<p class="small" id="lb-msg" role="status"></p></section>';
    setTimeout(wireList, 0);
    return { title: "Logbook", lead: "Cases, tests and therapy hours, with your supervisor's sign-off.", html: h };
  }
  function detail(e) {
    var x = [];
    if (e.k === "case") {
      x.push([GROUPS[e.grp], e.set].filter(Boolean).join(", "));
      if (e.dx) x.push(e.dx);
      if (e.rec) x.push(e.rec === "dx" ? "Psychodiagnostic record" : "Therapy record");
    } else if (e.k === "test") {
      x.push(e.t === "other" ? e.to || "Other test" : TNAME[e.t] || e.t);
    } else {
      x.push((e.th === "Other" && e.to ? e.to : e.th) + (e.sn ? ", session " + e.sn : "") + (e.min ? ", " + e.min + " min" : ""));
    }
    if (e.sup) x.push(e.sup);
    return x.filter(Boolean).join(" · ");
  }
  function renderList() {
    var el = $("lb-list");
    if (!el) return;
    var d = load(), es = d.e.filter(function (e) {
      return filter === "all" || (filter === "uns" ? !e.sg : e.k === filter);
    }).sort(byDate), h = "", month = "";
    if (!d.e.length) h = '<p class="lb-empty">Nothing logged yet. Start with your first case: tap + New case.</p>';
    else if (!es.length) h = '<p class="lb-empty">Nothing here.</p>';
    es.forEach(function (e) {
      var m = nice(e.d, { month: "long", year: "numeric" });
      if (m !== month) { month = m; h += '<h3 class="lb-m">' + esc(m) + "</h3>"; }
      h += '<a class="lb-item" href="#/tools/log/edit/' + esc(e.id) + '"><span class="lb-k k-' + e.k + '">' + KINDS[e.k] + "</span>" +
        '<span class="lb-d">' + esc(nice(e.d)) + "</span><b>" + esc(e.ini + (e.reg ? " · " + e.reg : "")) + "</b>" +
        '<span class="lb-x">' + esc(detail(e)) + "</span>" +
        '<span class="lb-s' + (e.sg ? " ok" : "") + '">' + (e.sg ? "&#10003; Signed" : "Not signed") + "</span></a>";
    });
    if (filter === "uns" && es.length) h += '<button type="button" class="btn ghost" id="lb-signall">Mark all ' + es.length + " as signed</button>";
    el.innerHTML = h;
    var sa = $("lb-signall");
    if (sa) sa.addEventListener("click", function () {
      if (!confirm("Mark all " + es.length + " entries as signed by your supervisor?")) return;
      d.e.forEach(function (e) { if (!e.sg) { e.sg = true; e.u = Date.now(); } });
      if (!store(d)) return alert("Couldn't save on this phone. Is the storage full?");
      rerender();
    });
  }
  function rerender() { var v = listView(), m = document.querySelector(".lb"); if (m) m.innerHTML = v.html; }
  function wireList() {
    renderList();
    document.querySelectorAll(".lb-chips button").forEach(function (b) {
      b.addEventListener("click", function () {
        filter = b.getAttribute("data-f");
        document.querySelectorAll(".lb-chips button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        renderList();
      });
    });
    var msg = $("lb-msg");
    if (!msg) return;
    $("lb-json").addEventListener("click", function () {
      backup("save");
      rerender();
      $("lb-msg").textContent = "Saved mclinpsy-logbook-" + ymd(new Date()) + ".json to your Downloads. Copy it off this phone too.";
    });
    if ($("lb-share")) $("lb-share").addEventListener("click", function () {
      backup("share").then(function () { rerender(); $("lb-msg").textContent = "Backup sent."; }, function () {});   // closed the share sheet: nothing sent, still due
    });
    $("lb-csv").addEventListener("click", function () {
      var d = load(), cols = ["Date", "Type", "Initials", "Reg no", "Age", "Sex", "Setting", "Group", "Diagnosis", "Full-length record",
        "Test", "Therapy", "Session", "Minutes", "Supervisor", "Signed", "Note"];
      var rows = d.e.slice().sort(byDate).reverse().map(function (e) {
        return [e.d, KINDS[e.k], e.ini, e.reg, e.age, e.sex, e.set, GROUPS[e.grp] || "", e.dx, e.rec ? RECS[e.rec].replace(/^Yes, /, "") : "",
          e.k === "test" ? (e.t === "other" ? e.to : TNAME[e.t]) : "", e.k === "ther" ? (e.th === "Other" && e.to ? e.to : e.th) : "",
          e.sn, e.min, e.sup, e.sg ? "Yes" : "No", e.note];
      });
      var csv = [cols].concat(rows).map(function (r) {
        return r.map(function (v) { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(",");
      }).join("\r\n");
      download("mclinpsy-logbook-" + ymd(new Date()) + ".csv", "﻿" + csv, "text/csv");
      msg.textContent = "Saved the spreadsheet to your Downloads. It opens in Sheets or Excel.";
    });
    $("lb-load").addEventListener("change", function () {
      var f = this.files && this.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var got;
        try { got = JSON.parse(rd.result); } catch (e) { got = null; }
        if (!got || got.app !== "mclinpsy-logbook" || !Array.isArray(got.e)) { $("lb-msg").textContent = "That isn't a logbook backup file."; return; }
        var d = load(), at = {}, add = 0, upd = 0;
        d.e.forEach(function (e, i) { at[e.id] = i; });
        got.e.forEach(function (e) {
          if (!e || typeof e.id !== "string" || !KINDS[e.k] || !/^\d{4}-\d\d-\d\d$/.test(e.d)) return;
          if (!(e.id in at)) { d.e.push(e); add++; }
          else if ((e.u || 0) > (d.e[at[e.id]].u || 0)) { d.e[at[e.id]] = e; upd++; }
        });
        if (!store(d)) { $("lb-msg").textContent = "Couldn't save on this phone. Is the storage full?"; return; }
        rerender();
        $("lb-msg").textContent = "Loaded: " + add + " new entr" + (add === 1 ? "y" : "ies") + ", " + upd + " updated. Nothing on this phone was deleted.";
      };
      rd.readAsText(f);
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

  /* ---------- add / edit one entry ---------- */
  function opts(list, val) {
    return list.map(function (o) {
      var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o;
      return '<option value="' + esc(v) + '"' + (String(val) === String(v) ? " selected" : "") + ">" + esc(t) + "</option>";
    }).join("");
  }
  function formView(kind, e) {
    var isNew = !e;
    e = e || { k: kind, d: ymd(new Date()), grp: "adult", set: "OPD", min: 45 };
    kind = e.k;
    var sups = {};
    load().e.forEach(function (x) { if (x.sup) sups[x.sup] = 1; });
    var h = '<section class="calc lb-form">';
    h += '<label>Date<input type="date" id="f-d" value="' + esc(e.d) + '"></label>';
    h += '<div class="two"><label>Initials only<input id="f-ini" maxlength="8" autocapitalize="characters" autocomplete="off" placeholder="R.K." value="' + esc(e.ini) + '"></label>' +
      '<label>Hospital reg no<input id="f-reg" maxlength="24" autocomplete="off" value="' + esc(e.reg) + '"></label></div>';
    if (kind === "case") {
      h += '<div class="two"><label>Age<input type="number" id="f-age" min="0" max="110" inputmode="numeric" value="' + esc(e.age) + '"></label>' +
        '<label>Sex<select id="f-sex">' + opts([["", "-"], ["M", "Male"], ["F", "Female"], ["Other", "Other"]], e.sex || "") + "</select></label></div>";
      h += '<div class="two"><label>Where<select id="f-set">' + opts(SETTINGS, e.set) + "</select></label>" +
        '<label>Kind of case<select id="f-grp">' + opts(Object.keys(GROUPS).map(function (k) { return [k, GROUPS[k]]; }), e.grp) + "</select></label></div>";
      h += '<label>Provisional diagnosis<input id="f-dx" maxlength="120" placeholder="e.g. 6A70 Depressive episode, moderate" value="' + esc(e.dx) + '"></label>';
      h += '<label>Full-length record<select id="f-rec">' + opts(Object.keys(RECS).map(function (k) { return [k, RECS[k]]; }), e.rec || "") + "</select></label>";
    } else if (kind === "test") {
      h += '<label>Test<select id="f-t"><option value="">Pick the test</option>' + (C.testgroups || []).map(function (g) {
        return '<optgroup label="' + esc(g.g) + '">' + opts(g.ids.map(function (id) { return [id, TNAME[id]]; }), e.t) + "</optgroup>";
      }).join("") + '<optgroup label="Not one of the 21">' + opts([["other", "Another test or scale"]], e.t) + "</optgroup></select></label>";
      h += '<label id="f-to-l"' + (e.t === "other" ? "" : " hidden") + '>Which test<input id="f-to" maxlength="80" value="' + esc(e.to) + '"></label>';
    } else {
      h += '<label>Therapy<select id="f-th">' + opts(THERAPIES, e.th || "CBT") + "</select></label>";
      h += '<label id="f-to-l"' + (e.th === "Other" ? "" : " hidden") + '>Which therapy<input id="f-to" maxlength="80" value="' + esc(e.to) + '"></label>';
      h += '<div class="two"><label>Session number<input type="number" id="f-sn" min="1" max="999" inputmode="numeric" value="' + esc(e.sn) + '"></label>' +
        '<label>Minutes<input type="number" id="f-min" min="1" max="600" inputmode="numeric" value="' + esc(e.min) + '"></label></div>';
    }
    h += '<label>Supervisor<input id="f-sup" list="lb-sups" maxlength="60" autocomplete="off" value="' + esc(e.sup) + '"></label>' +
      '<datalist id="lb-sups">' + Object.keys(sups).map(function (s) { return '<option value="' + esc(s) + '">'; }).join("") + "</datalist>";
    h += '<label class="lb-chk"><input type="checkbox" id="f-sg"' + (e.sg ? " checked" : "") + "> Signed by the supervisor</label>";
    h += '<label>Note, no names<input id="f-note" maxlength="200" autocomplete="off" value="' + esc(e.note) + '"></label>';
    h += '<p class="lb-err" id="f-err" role="alert" hidden></p>';
    h += '<div class="lb-acts"><button type="button" class="btn" id="f-save">Save</button><a class="btn ghost" href="#/tools/log">Cancel</a>' +
      (isNew ? "" : '<button type="button" class="btn ghost lb-del" id="f-del">Delete</button>') + "</div></section>";
    setTimeout(function () { wireForm(e, isNew); }, 0);
    return { title: isNew ? ADD[kind] : "Edit: " + KINDS[kind].toLowerCase(), lead: "", html: h };
  }
  function wireForm(e, isNew) {
    var other = $("f-t") || $("f-th");
    if (other) other.addEventListener("change", function () { $("f-to-l").hidden = other.value !== "other" && other.value !== "Other"; });
    function err(t) { var p = $("f-err"); p.textContent = t; p.hidden = false; p.scrollIntoView({ block: "center" }); }
    $("f-save").addEventListener("click", function () {
      var v = function (id) { var el = $(id); return el ? el.value.trim() : ""; };
      var n = { id: e.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), k: e.k, d: v("f-d"),
        ini: v("f-ini").toUpperCase(), reg: v("f-reg"), sup: v("f-sup"), sg: $("f-sg").checked, note: v("f-note"), u: Date.now() };
      if (!/^\d{4}-\d\d-\d\d$/.test(n.d)) return err("Pick the date.");
      var letters = n.ini.replace(/[^A-Z]/g, "");
      if (!letters) return err("Put the patient's initials.");
      if (letters.length > 4 || /[^A-Z.\s]/.test(n.ini)) return err("Initials only, up to 4 letters, like R.K. Never the name.");
      if (n.reg && !/\d/.test(n.reg)) return err("The reg no needs its number. Never the name.");
      if (e.k === "case") {
        n.age = v("f-age"); n.sex = v("f-sex"); n.set = v("f-set"); n.grp = v("f-grp"); n.dx = v("f-dx"); n.rec = v("f-rec");
      } else if (e.k === "test") {
        n.t = v("f-t"); n.to = n.t === "other" ? v("f-to") : "";
        if (!n.t) return err("Pick the test.");
        if (n.t === "other" && !n.to) return err("Write which test.");
      } else {
        n.th = v("f-th"); n.to = n.th === "Other" ? v("f-to") : ""; n.sn = v("f-sn"); n.min = v("f-min");
        if (!(+n.min > 0)) return err("Put how many minutes the session ran.");
      }
      var d = load(), i = -1;
      d.e.forEach(function (x, j) { if (x.id === n.id) i = j; });
      if (i >= 0) d.e[i] = n; else d.e.push(n);
      if (!store(d)) return err("Couldn't save on this phone. Is the storage full?");
      if (isNew && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      location.replace("#/tools/log");
    });
    var del = $("f-del");
    if (del) del.addEventListener("click", function () {
      if (!confirm("Delete this entry? It can't be undone.")) return;
      var d = load();
      d.e = d.e.filter(function (x) { return x.id !== e.id; });
      store(d);
      location.replace("#/tools/log");
    });
  }

  /* parts after #/tools/log: [] = the list, ["add", kind], ["edit", id] */
  window.LOGBOOK = {
    due: due, backup: backup, canShare: canShare,
    view: function (parts) {
      if (parts[0] === "add" && KINDS[parts[1]]) return formView(parts[1], null);
      if (parts[0] === "edit") {
        var e = load().e.filter(function (x) { return x.id === parts[1]; })[0];
        if (e) return formView(e.k, e);
      }
      return listView();
    }
  };
})();
