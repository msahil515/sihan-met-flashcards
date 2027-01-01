/* ICD-11 Diagnosis: the screens. Questions in questions.js, rules in rules.js, WHO's text in source.js.
   Cases stay in this device's localStorage under a code. They leave it only if he turns on Drive sync in the M.Clin.Psy app and
   sets a passphrase, and then only locked with it (course/drive-sync.js). The installed app has its own sign-in, on the home screen. */
(function () {
  "use strict";
  var KEY = "icddx-cases", $ = function (i) { return document.getElementById(i); }, main = $("main"), Q = DXQ.Q;
  var NOTYET = ["Breathing and movement problems in sleep that begin in babies", "Gender incongruence"];
  var cases = [], cur = null, at = "home", focusQ = null;
  /* the symptom screen: which entry is open, which is being changed, which order, the last answer, a tick-list still being filled, the open diagnosis */
  /* the medicine screen when it's opened without a case. With a case, the picks are kept in cur.mx */
  var loose = {};
  var openSx = null, swap = null, byStart = false, last = null, pin = null, openDx = null, allDx = false, openMs = {};
  var seen = null;   /* what storage held when this page last read or wrote it */
  function read() { seen = localStorage.getItem(KEY); try { return JSON.parse(seen) || []; } catch (e) { return []; } }
  cases = read();
  /* version 1 kept the complaints as chips in a.cc: same words, same order, now entries in the list */
  function upgrade() { cases.forEach(function (c) { if (c.a.cc && !c.a.sx) { c.a.sx = c.a.cc.map(function (k, i) { var o = DXQ.CC.filter(function (x) { return x.k === k; })[0]; return o ? { id: "v1" + i, t: o.t, g: o.g } : null; }).filter(Boolean); if (!c.a.sx.length) delete c.a.sx; delete c.a.cc; } }); }
  upgrade();
  /* Drive sync, or this app open in another tab, may have changed the saved cases: take those in. Saving keeps the open case as it is here */
  function takeIn(saving) {
    if (localStorage.getItem(KEY) === seen) return false;
    var now = read(), i = cur ? now.map(function (c) { return c.id; }).indexOf(cur.id) : -1;
    if (saving && cur) { if (i < 0) now.push(cur); else now[i] = cur; }
    cases = now; upgrade();
    if (!saving && cur) cur = cases[i] || null;
    return true;
  }
  function synced() {
    var was = JSON.stringify(cur), id = cur && cur.id;
    if (!takeIn(false)) return;
    if (id && !cur) { at = "home"; fresh(); toast("This case was deleted on your other device"); }
    if (!id && at === "home" || id && JSON.stringify(cur) !== was) render(true);
  }
  window.addEventListener("storage", synced);
  if (window.DriveSync) DriveSync.applied = synced;
  function save() { takeIn(true); if (cur && (seen || "").indexOf(JSON.stringify(cur)) < 0) cur.t = Date.now();   /* only opening a case is not a change */
    try { localStorage.setItem(KEY, seen = JSON.stringify(cases)); } catch (e) { toast("Couldn't save. The device storage is full."); } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(t) { var e = $("toast"); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 2600); }
  function opts(q, S) { return typeof q.o === "function" ? q.o(S) : q.o; }
  function shown(q, S) { return !q.when || q.when(S); }
  function pages(S) { return [{ id: "say", title: "Symptoms" }, { id: "check", title: "Checklist", sub: "Optional. Every fixed question, for anything you missed. What you've added is already filled in." }].concat(DXQ.PAGES.filter(function (p) { return !p.when || p.when(S); }), [{ id: "result", title: "Where it points" }]); }
  /* still worth asking: never answered, and not already said in so many words */
  function unset(id, S) { return cur.a[id] === undefined && (S.fill[id] === undefined || S.fill[id] === "u" || S.part(id)); }
  function owed(id, S) { return unset(id, S) || cur.a[id] === "u"; }
  function answered(id) { var v = cur.a[id]; return v !== undefined && v !== "" && (!Array.isArray(v) || v.length > 0); }
  function valText(id, S) {
    var q = Q[id], v = S.v(id); if (v === undefined || (Array.isArray(v) && !v.length)) return "Not asked";
    if (q.t === "yn") return { y: "Yes", n: "No", u: "Unclear" }[v];
    var o = opts(q, S), f = function (k) { var x = o.filter(function (y) { return y[0] === k; })[0]; return x ? x[1] : ""; };
    return Array.isArray(v) ? v.map(f).filter(Boolean).join("; ") + (S.part(id) ? " (others not asked)" : "") : f(v);
  }
  function ago(t) { var d = new Date(t); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit" }); }

  /* ---------- questions ---------- */
  function linked(S) { var g = {}; sx().forEach(function (e) { for (var q in DX.points(e, S)) g[q.split(":")[0]] = 1; }); return g; }
  function qHtml(q, S, mark) {
    var v = cur.a[q.id], f = v === undefined ? S.fill[q.id] : undefined, h = '<section class="q' + (q.id === focusQ ? " focus" : "") + '" id="q-' + q.id + '" data-q="' + q.id + '">';
    h += "<h3>" + esc(q.q) + (mark ? ' <i class="lk">linked to a symptom</i>' : "") + "</h3>";
    if (q.ask) h += '<p class="ask">&ldquo;' + esc(q.ask) + '&rdquo;</p>';
    if (q.hint) h += '<p class="hint">' + esc(q.hint) + "</p>";
    if (q.kid && cur.a.age && +cur.a.age < 18) h += '<p class="hint kid"><b>Under 18:</b> ' + esc(q.kid) + "</p>";
    if (q.t === "yn") h += '<div class="yn">' + [["y", "Yes"], ["n", "No"], ["u", "Unclear"]].map(function (o) { return '<button type="button" data-v="' + o[0] + '" class="' + o[0] + (v === o[0] ? " on" : f === o[0] ? " pre" : "") + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + "</button>"; }).join("") + "</div>";
    else if (q.terms) h += termsHtml(q, v || []);
    else h += '<div class="' + (q.t === "one" ? "one" : q.free ? "chips" : "many") + '">' + opts(q, S).map(function (o) { var on = q.t === "one" ? v === o[0] : (v || []).indexOf(o[0]) >= 0; return '<button type="button" data-v="' + o[0] + '" class="' + (on ? "on" : S.part(q.id) && f.indexOf(o[0]) >= 0 ? "pre" : "") + '" aria-pressed="' + on + '">' + esc(o[1]) + "</button>"; }).join("") + "</div>";
    var said = from(q.id, S);
    if (said.length) h += '<p class="from">From the list: ' + said.map(function (e) { return esc(name(e)) + (e.on ? ", " + when(e) : ""); }).join("; ") + "</p>";
    if (f) h += '<p class="pre-n">' + (S.part(q.id) ? "Ticked from the symptom list. Tap to confirm, then add any others." : q.id === "d_death" ? "Filled in from the suicide question. Tap to change." : f === "u" ? "There's a sign of this. Now ask about it." : "Filled in from what you added. Tap to change.") + "</p>";
    return h + "</section>";
  }
  /* mental state terms: the meaning beside each one, more in a sheet */
  function termsHtml(q, v) {
    return '<details class="tms" data-ms="' + q.id + '"' + (openMs[q.id] ? " open" : "") + "><summary>" + (v.length ? esc(v.map(function (k) { return term(q.id, k).t; }).join("; ")) : q.terms.length + " signs, each explained") + "</summary>" + q.terms.map(function (x) { var on = v.indexOf(x.k) >= 0; return '<div class="tm' + (on ? " on" : "") + '"><button type="button" data-v="' + x.k + '" aria-pressed="' + on + '"><b>' + esc(x.t) + "</b><small>" + esc(x.m) + '</small></button><button type="button" class="tmi" data-term="' + q.id + ":" + x.k + '" aria-label="More about ' + esc(x.t) + '">More</button></div>'; }).join("") + "</details>";
  }
  function term(g, k) { return Q[g].terms.filter(function (x) { return x.k === k; })[0]; }
  function termSheet(g, k) {
    var x = term(g, k), bx = function (c, h, t) { return '<div class="bx ' + c + '"><h4>' + h + "</h4><p>" + esc(t) + "</p></div>"; };
    sheet(x.t, bx("bc", "What it means", x.m) + bx("bh", "Example, or how to check", x.x) + bx("bxx", "Not to be mixed up with", x.d) + bx("bd", "What it can point to", x.p) + '<p class="fine">From ' + esc(x.s) + ". In simpler words, with a few practical tips and Indian examples added.</p>");
  }
  function pageHtml(p, S) {
    var h = "<h1>" + esc(p.title) + '</h1><p class="lead">' + esc(p.sub) + "</p>";
    if (p.id === "check") return h + checkHtml(S);
    if (p.id !== "safety" && S.v("tx") === "y") h += '<p class="tip">Already on medicines: answer for how it was at its worst, before treatment.</p>';
    var g = p.id === "screen" ? linked(S) : {}, any = Object.keys(g).length > 0;
    if (p.id === "screen" && any) h += '<p class="tip">Start with the ones marked as linked to a symptom. Then go through the rest quickly.</p>';
    var pend = "";
    p.items.forEach(function (q) { if (q.head) { if (q.when && !q.when(S)) return; pend = "<h2>" + esc(q.head) + "</h2>"; return; } if (!shown(q, S)) return; h += pend + qHtml(q, S, g[q.id]); pend = ""; });
    return h;
  }

  /* ---------- results ---------- */
  function reqHtml(r, S) {
    var ic = r.v === true ? "y" : r.v === false ? "n" : "u", need = r.v === null ? r.q.filter(function (i) { return shown(Q[i], S) && (owed(i, S) || (Array.isArray(S.v(i)) && !S.v(i).length)); }) : [];
    var un = need.length > 0 && need.every(function (i) { return cur.a[i] === "u"; }), lab = r.v === true ? "Met" : r.v === false ? "Not met" : un ? "Unclear" : "Not asked yet", j = need[0] || r.q[0];
    return '<li class="' + ic + '"><i class="d ' + ic + '"></i><span>' + esc(r.t) + (r.x ? " <em>" + esc(r.x) + "</em>" : "") + "</span>" + (j ? '<button type="button" data-go="' + j + '">' + lab + (r.v === null ? " &rsaquo;" : "") + "</button>" : "<b>" + lab + "</b>") + "</li>";
  }
  function card(r, S, kind, open) {
    var d = r.d, extra = d.extra ? d.extra(S) : [], sub = d.sub ? S.sub() : null;
    var h = '<details class="card ' + kind + '"' + (open ? " open" : "") + "><summary><span class=\"cd\">" + esc(/x/.test(r.code) ? "6C4" : r.status === "off" ? r.code.split(".")[0] : r.code) + "</span><b>" + esc(d.name) + (sub ? ": " + esc(sub.n.toLowerCase()) : "") + '</b><small>' + (kind === "met" ? "All " + r.req.length + " requirements met" : kind === "open" ? r.good + " of " + r.req.length + " met, " + r.unknown + " still to settle" : "Not met: " + esc(r.req.filter(function (x) { return x.v === false; })[0].t)) + "</small></summary>";
    if (extra.length && kind === "met") h += '<p class="ex"><b>Add:</b> ' + extra.map(function (c) { return esc(c + " " + (XN[c] || "")); }).join("; ") + "</p>";
    h += '<ul class="req">' + r.req.map(function (x) { return reqHtml(x, S); }).join("") + "</ul>";
    if (d.judge) h += '<div class="judge"><b>You decide</b>' + d.judge.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") + "</div>";
    (d.note ? d.note(S) : []).filter(Boolean).forEach(function (t) { h += '<p class="note">' + esc(t) + "</p>"; });
    if (d.sep) h += '<div class="sep"><b>What else it could be</b>' + d.sep.map(function (s) { return '<button type="button" data-go="' + s[1] + '"><span>' + esc(s[0]) + "</span><em>" + esc(Q[s[1]].q.replace(/[.?]$/, "")) + "?</em><small>" + esc(valText(s[1], S)) + "</small></button>"; }).join("") + "</div>";
    if (d.src) h += '<button type="button" class="src" data-src="' + esc(d.src) + '">Read the ICD-11 text</button>';
    if (kind !== "miss" && DXM.guides(d.id, S).length) h += '<button type="button" class="src mxo" data-med="' + d.id + '">How the medicine is chosen</button>';
    return h + "</details>";
  }
  var XN = { "6A80.0": "prominent anxiety", "6A80.1": "panic attacks", "6A80.2": "persistent", "6A80.3": "melancholia", "6A80.4": "seasonal pattern", "6A80.5": "rapid cycling", "6E20": "pregnancy or after childbirth, no psychosis", "6E21": "pregnancy or after childbirth, with psychosis", "6D86.0": "psychotic symptoms", "6D86.1": "mood symptoms", "6D86.2": "anxiety symptoms", "6D86.3": "apathy", "6D86.4": "agitation or aggression", "6D86.5": "disinhibition", "6D86.6": "wandering", "6D11.0": "negative affectivity", "6D11.1": "detachment", "6D11.2": "dissociality", "6D11.3": "disinhibition", "6D11.4": "anankastia", "6D11.5": "borderline pattern", "HA40.0": "medical illness, injury or surgery contributes", "HA40.1": "psychological factors or a mental disorder contribute", "HA40.2": "a substance or medicine contributes", "HA40.3": "lack of knowledge or experience contributes", "HA40.4": "relationship factors contribute", "HA40.5": "cultural factors contribute" };
  function alertHtml(l) { return l.map(function (a) { return '<div class="al' + (a.hi ? "" : " lo") + '"><b>' + esc(a.t) + "</b><p>" + esc(a.x) + "</p></div>"; }).join(""); }
  function unasked(S) { var n = []; ["safety", "causes", "screen"].forEach(function (pid) { DXQ.PAGES.filter(function (p) { return p.id === pid; })[0].items.forEach(function (q) { if (q.id && shown(q, S) && unset(q.id, S)) n.push(q); }); }); return n; }
  function nextQ(r, S) {   // the questions that settle the most open diagnoses
    var c = {}; r.open.forEach(function (o, i) { o.req.forEach(function (x) { if (x.v === null) x.q.forEach(function (q) { if (unset(q, S) && shown(Q[q], S)) c[q] = (c[q] || 0) + 1 / (1 + i); }); }); });
    return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 4);
  }
  function resultHtml(S) {
    var r = DX.run(cur.a), h = "<h1>Where it points</h1>", ua = unasked(r.S), young = cur.a.age && +cur.a.age < 18;
    h += alertHtml(r.alerts) + body() + remind(S);
    if (young) h += '<div class="al lo"><b>Under 18</b><p>WHO\'s requirements are mostly the same, but the signs can look different. The checklist says how, under each question. Hear the child, the parents and the school.</p></div>';
    if (r.hold) h += '<p class="tip">Everything below except delirium is on hold until the confusion clears.</p>';
    if (r.met.length) h += '<h2>Provisional diagnosis</h2><p class="hint">All requirements that can be checked here are met. Go through the "You decide" points before you write it down.</p>' + r.met.map(function (x, i) { return card(x, S, "met", i === 0); }).join("");
    else h += '<div class="none"><b>' + (r.open.length ? "Not enough information yet" : ua.length > 8 ? "Too little asked to say anything" : "No disorder in this version fits") + "</b><p>" + (r.open.length ? "Something may fit, but requirements are still open. The questions below settle the most." : ua.length > 8 ? "Add more symptoms, or go through Safety, Causes and the Quick screen in the checklist." : "That can be a real answer. Also check the list of what isn't covered, at the bottom.") + "</p></div>";
    var nq = nextQ(r, r.S); if (nq.length) h += '<h2>Ask this next</h2><div class="next">' + nq.map(function (q) { return '<button type="button" data-go="' + q + '">' + esc(Q[q].q) + "<span>&rsaquo;</span></button>"; }).join("") + "</div>";
    [["Not a diagnosis by itself", 1], ["Normal, or not a disorder", 0]].forEach(function (g) { var l = r.normal.filter(function (n) { return !!n.pres === !!g[1]; }); if (l.length) h += "<h2>" + g[0] + "</h2>" + l.map(function (n) { return '<div class="norm"><b>' + (n.code ? '<span class="cd">' + n.code + "</span>" : "") + esc(n.name) + "</b><p>" + esc(n.why) + "</p>" + (n.src ? '<button type="button" class="src" data-src="' + esc(n.src) + '">Read the ICD-11 text</button>' : "") + "</div>"; }).join(""); });
    var ps = DX.possible(r).filter(function (x) { return x.r.status !== "met"; });
    if (ps.length) h += "<h2>Still possible</h2>" + ps.map(function (x) { return card(x.r, S, "open"); }).join("");
    if (r.miss.length) h += '<h2>One requirement not met</h2><p class="hint">Useful for your differentials. Check that answer once more.</p>' + r.miss.map(function (x) { return card(x, S, "miss"); }).join("");
    if (r.med.length) h += "<h2>Medical points to follow up</h2><ul class=\"plain\">" + r.med.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") + "</ul>";
    var bk = sx().filter(function (e) { return e.k && DXBK[e.k]; }); if (bk.length) h += '<details class="more"><summary>From your books (' + bk.length + ")</summary>" + bk.map(function (e) { return '<div class="bk"><h4>' + esc(name(e)) + "</h4>" + bookHtml(e.k) + "</div>"; }).join("") + "</details>";
    if (r.out.length) h += '<details class="more"><summary>Considered and not met (' + r.out.length + ")</summary>" + r.out.map(function (x) { return "<p><b>" + esc(x.d.name) + "</b> " + esc(x.req.filter(function (y) { return y.v === false; }).map(function (y) { return y.t; }).join("; ")) + "</p>"; }).join("") + "</details>";
    if (ua.length) h += '<details class="more"><summary>Not asked yet in Safety, Causes and Quick screen (' + ua.length + ')</summary><div class="next">' + ua.map(function (q) { return '<button type="button" data-go="' + q.id + '">' + esc(q.q) + "<span>&rsaquo;</span></button>"; }).join("") + "</div></details>";
    h += '<h2>Summary</h2><p class="hint">Copy it into your workup and edit it there.</p><pre id="sum">' + esc(summary(r)) + '</pre><button type="button" class="big" id="copy">Copy the summary</button>' + (filled() ? '<h2>Seeing them again?</h2><p class="hint">Start a new visit when you next see them. This one is kept as it is.</p><button type="button" class="big ghost" data-fu="1">Start visit ' + (vis().length + 2) + "</button>" : "") + notYet();
    return h + '<p class="fine">Fixed ICD-11 rules, no AI. This guides your thinking. The provisional diagnosis still needs your interview, MSE and supervisor.</p>';
  }
  function notYet() { return '<details class="more"><summary>Not covered in this version</summary><p>These are not ruled out just because the app doesn\'t mention them.</p><ul class="plain">' + NOTYET.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></details>"; }
  function summary(r) {
    var S = r.S, L = [], low = function (t) { return t.charAt(0).toLowerCase() + t.slice(1); };
    var ln = function (h, t) { if (t) L.push(h + ": " + t); };
    ln("Case", cur.code); if (vis().length) ln("Visit", vis().length + 1 + ", " + day(cur.d) + " (last seen " + day(prev().d) + ")"); ln("Age", cur.a.age); ln("History from", cur.a.inf); if (cur.a.obs && cur.a.obs.length) ln("Observed", valText("obs", S));
    if (vis().length) { var ch = changes(); L.push("", "SINCE THE LAST VISIT", ch.sx.concat(ch.dx, ch.ms).map(function (x) { return x[0] + ": " + x[1]; }).join("\n") || "Nothing recorded yet"); ln("Treatment and tests", (cur.a.tn || "").trim()); }
    if (sx().length) L.push("", "CHIEF COMPLAINTS (in the order mentioned)", sx().map(function (e, i) { return i + 1 + ". " + complaint(e); }).join("\n"), "", "HISTORY (in the order it started)", course(low));
    var ms = DXMSE.filter(function (g) { return answered(g.id); }); if (ms.length) L.push("", "MENTAL STATE", ms.map(function (g) { return g.t + ": " + valText(g.id, S); }).join("\n"));
    L.push(""); ln("Risk and safety", r.alerts.map(function (a) { return a.t; }).join("; ") || (["si", "hv", "dl_att"].every(function (q) { return S.v(q) === "n"; }) ? "No suicidal ideas, risk to others or confusion reported" : "Not fully asked"));
    ln("Medical cause", valText("mc", S)); ln("Substances", valText("s_use", S)); L.push("");
    DXQ.PAGES.forEach(function (p) {
      if (["safety", "causes", "complaint"].indexOf(p.id) >= 0 || (p.when && !p.when(S))) return;
      var y = [], n = [], u = [], c = [], t = [];
      p.items.forEach(function (q) { if (!q.id || !shown(q, S)) return; var v = S.v(q.id); if (v === undefined) return; if (q.t !== "yn") { if (v.length && v !== "u") c.push(q.q.replace(/[.?:]$/, "") + ": " + low(valText(q.id, S))); } else (v === "y" ? y : v === "n" ? n : cur.a[q.id] === undefined ? t : u).push(low(q.q)); });
      if (p.id === "screen") n = n.length ? [n.length + " other areas screened negative"] : [];
      if (y.length + n.length + u.length + c.length + t.length === 0) return;
      L.push(p.title.toUpperCase()); if (y.length) L.push("Present: " + y.join("; ")); if (c.length) L.push(c.join("\n")); if (n.length) L.push((p.id === "screen" ? "" : "Absent: ") + n.join("; ")); if (u.length) L.push("Unclear: " + u.join("; ")); if (t.length) L.push("Suggested, still to ask: " + t.join("; ")); L.push("");
    });
    var nm = function (x) { var s = x.d.sub ? S.sub() : null; return x.d.name + (s ? ", " + s.n.toLowerCase() : "") + (/x/.test(x.code) ? "" : " (" + [x.code].concat(x.d.extra ? x.d.extra(S) : []).join(", ") + ")"); };
    L.push("PROVISIONAL DIAGNOSIS (ICD-11)" + (r.hold ? ", others on hold until delirium clears" : "")); L.push(r.met.length ? r.met.map(function (x) { return "- " + nm(x); }).join("\n") : "- Not enough to say yet");
    if (r.normal.length) L.push(r.normal.map(function (x) { return "- " + x.name + (x.code ? " (" + x.code + ")" : ""); }).join("\n"));
    var maybe = DX.possible(r).filter(function (x) { return x.r.status === "off"; }).slice(0, 5);
    if (r.open.length || r.miss.length || maybe.length) { L.push("", "DIFFERENTIALS"); r.open.slice(0, 6).forEach(function (x) { L.push("- " + x.d.name + ": still to settle: " + x.req.filter(function (y) { return y.v === null; }).map(function (y) { return low(y.t); }).join("; ")); }); r.miss.slice(0, 6).forEach(function (x) { L.push("- " + x.d.name + ": not met: " + low(x.req.filter(function (y) { return y.v === false; })[0].t)); }); if (maybe.length) L.push("- Suggested by the symptoms, not worked through yet: " + maybe.map(function (x) { return x.r.d.name; }).join(", ")); }
    var j = []; r.met.forEach(function (x) { (x.d.judge || []).forEach(function (t) { if (j.indexOf(t) < 0) j.push(t); }); }); if (j.length) L.push("", "FOR CLINICAL JUDGEMENT", j.map(function (t) { return "- " + t; }).join("\n"));
    if (r.med.length) L.push("", "MEDICAL FOLLOW-UP", r.med.map(function (t) { return "- " + t; }).join("\n"));
    L.push("", "Provisional. To be confirmed with the supervisor.");
    return L.join("\n").replace(/\n{3,}/g, "\n\n");
  }

  /* ---------- visits: cur.a is the latest one, cur.v the earlier ones, cur.re what to ask again with last time's answer ---------- */
  var CH = [["go", "Gone"], ["be", "Better"], ["sa", "Same"], ["wo", "Worse"]], CH2 = [["sg", "Still gone"], ["bk", "Came back"]];
  function vis() { return cur.v || []; }
  function prev() { return cur.v[cur.v.length - 1]; }
  function began(c) { return c.d || +String(c.id).slice(1) || c.t; }
  function day(t) { return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
  function since(a, b) { var n = Math.round((new Date(b).setHours(12, 0, 0, 0) - new Date(a).setHours(12, 0, 0, 0)) / 864e5); return n < 1 ? "earlier today" : n < 14 ? span(n, "d") + " ago" : n < 60 ? span(Math.round(n / 7), "w") + " ago" : span(Math.round(n / 30.4), "m") + " ago"; }
  function filled() { return Object.keys(cur.a).some(function (k) { return k === "sx" || Q[k]; }); }
  function startVisit() {
    var f = DX.followUp(cur.a), now = Date.now();
    cur.v = vis().concat({ d: began(cur), a: cur.a, re: cur.re, skip: cur.skip }); cur.a = f.a; cur.re = f.re; cur.d = now; delete cur.skip; fresh(); go("visit"); window.scrollTo(0, 0);
  }
  function undoVisit() { var p = cur.v.pop(); cur.a = p.a; cur.d = p.d; if (p.re) cur.re = p.re; else delete cur.re; if (p.skip) cur.skip = p.skip; else delete cur.skip; if (!cur.v.length) delete cur.v; fresh(); go("say"); toast("Visit removed"); }
  /* an entry that had already stopped before this visit */
  function wasOver(e) { return e.ch === "sg" || e.ch === "bk" || (e.go === "st" && e.ch !== "go"); }
  function setCh(e, k) {
    if (e.pg !== undefined) { if (e.pg) e.go = e.pg; else delete e.go; delete e.pg; }
    if (e.ch === k) { delete e.ch; return; }
    e.ch = k; if (k === "go" || k === "bk") { e.pg = e.go || ""; e.go = k === "go" ? "st" : "on"; }
  }
  /* what changed since the last visit, as [heading, text] lines */
  function changes() {
    var L = sx(), P = prev().a, one = function (h, f) { var l = L.filter(f); if (l.length) o.sx.push([h, l.map(name).join("; ")]); }, o = { sx: [], dx: [], ms: [], an: [] }, D = DX.compare(P, cur.a), S = D.now.S, was = D.was.S, msNew = [], msOld = [];
    one("Worse", function (e) { return e.ch === "wo"; }); one("Came back", function (e) { return e.ch === "bk"; }); one("New", function (e) { return !e.c; }); one("Same", function (e) { return e.ch === "sa"; }); one("Better", function (e) { return e.ch === "be"; }); one("Gone", function (e) { return e.ch === "go"; });
    one("Not asked about yet", function (e) { return e.c && !e.ch && e.go !== "st"; });
    var nm = function (x) { return x.d.name + (/x/.test(x.code) ? "" : " (" + x.code + ")"); };
    if (D.stay.length) o.dx.push(["Diagnosis unchanged", D.stay.map(function (x) { return nm(x.m) + (x.from !== x.m.code && !/x/.test(x.from) ? ", code was " + x.from : ""); }).join("; ")]);
    if (D.add.length) o.dx.push(["Now met", D.add.map(nm).join("; ")]);
    D.gone.forEach(function (x) { var f = x.req.filter(function (q) { return q.v === false; }).map(function (q) { return q.t; }), u = x.req.filter(function (q) { return q.v === null; }).map(function (q) { return q.t; }); o.dx.push([f.length || x.status === "off" ? "Was met, no longer fits" : "Was met, open again", x.d.name + (f.length ? ". Not met now: " + f.join("; ") : u.length ? ". Still to ask: " + u.join("; ") : "")]); });
    ["obs"].concat(DXMSE.map(function (g) { return g.id; })).forEach(function (id) { var a = cur.a[id] || [], b = P[id] || [], t = function (l) { return opts(Q[id]).filter(function (x) { return l.indexOf(x[0]) >= 0; }).map(function (x) { return x[1]; }); }; msNew = msNew.concat(t(a.filter(function (k) { return b.indexOf(k) < 0; }))); msOld = msOld.concat(t(b.filter(function (k) { return a.indexOf(k) < 0; }))); });
    if (msNew.length) o.ms.push(["Seen today, not last time", msNew.join("; ")]); if (msOld.length) o.ms.push(["Seen last time, not ticked today", msOld.join("; ")]);
    Object.keys(Q).forEach(function (id) { if (id === "obs" || Q[id].terms || !shown(Q[id], S)) return; var x = was.v(id), y = S.v(id); if (x !== undefined && y !== undefined && JSON.stringify(x) !== JSON.stringify(y)) o.an.push([Q[id].q.replace(/[.?:]$/, ""), valText(id, was) + ", now " + valText(id, S)]); });
    return o;
  }
  function visitHtml(S) {
    var p = prev(), n = vis().length + 1, L = sx(), was = DX.State(p.a), h = "<h1>Visit " + n + '</h1><p class="lead">' + day(cur.d) + ". Last seen " + day(p.d) + (since(p.d, cur.d) === "earlier today" ? ", the same day" : ", " + since(p.d, cur.d).replace(/ ago$/, " before")) + ".</p>";
    h += alertHtml(DX.run(cur.a).alerts);
    var re = cur.re || {}, ask = ["si", "hv", "dl_att"].concat(Object.keys(re)).filter(function (q, i, l) { return l.indexOf(q) === i && Q[q] && shown(Q[q], S); }).sort(function (a, b) { return (Q[a].page === "safety" ? 0 : 1) - (Q[b].page === "safety" ? 0 : 1); });
    if (L.length) h += "<h2>How is each symptom now?</h2><ul class=\"sxl\">" + L.map(function (e) { return '<li class="sx vs" data-sx="' + esc(e.id) + '"><b>' + esc(name(e)) + (e.c ? "" : " <i>New</i>") + "</b>" + (line(e) ? "<small>" + esc(line(e)) + "</small>" : "") + (e.c ? '<div class="seg">' + (wasOver(e) ? CH2 : CH).map(function (o) { return '<button type="button" data-ch="' + o[0] + '" class="' + (e.ch === o[0] ? "on" : "") + '" aria-pressed="' + (e.ch === o[0]) + '">' + o[1] + "</button>"; }).join("") + "</div>" : "") + "</li>"; }).join("") + "</ul>";
    h += '<button type="button" class="big ghost" data-page="say">Add a new symptom</button>';
    h += '<h2>Ask again today</h2><p class="hint gap">These can change between visits, so they start blank. Everything else is kept from last time.</p>' + ask.map(function (q) { return qHtml(Q[q], S).replace("</h3>", '</h3><p class="was">Last visit: ' + esc(valText(q, was)) + "</p>"); }).join("");
    h += '<div class="next"><button type="button" data-page="complaint"><em>Mental state today (MSE)<b>What you ticked last time is kept with that visit</b></em><span>&rsaquo;</span></button><button type="button" data-page="check"><em>Checklist<b>Change anything else that is different</b></em><span>&rsaquo;</span></button></div><p class="tip">Is this a fresh episode after they were well? Then answer for the new one, and change "Any other spells like this before?" or "Earlier episodes" in the checklist.</p>';
    h += '<h2>Treatment and tests</h2><textarea id="f-tn" rows="4" maxlength="1500" aria-label="Treatment and tests since last visit" placeholder="Medicines started or changed, missed tablets, side effects, therapy, test results. No names.">' + esc(cur.a.tn) + "</textarea>";
    h += '<h2>What changed</h2><div id="chg">' + changeHtml() + "</div>";
    h += "<h2>Earlier visits</h2>" + vis().map(function (v, i) { return '<details class="more"><summary>Visit ' + (i + 1) + ", " + day(v.d) + "</summary><pre>" + esc(pastSummary(i)) + "</pre></details>"; }).reverse().join("");
    return h + '<button type="button" class="skip red" data-unv="1">Remove this visit</button><p class="hint">It goes back to visit ' + (n - 1) + ", as you left it.</p>";
  }
  function changeHtml() {
    var c = changes(), row = function (x) { return "<p><b>" + esc(x[0]) + ":</b> " + esc(x[1]) + "</p>"; }, l = c.sx.concat(c.dx, c.ms);
    return '<div class="chg">' + (l.length ? l.map(row).join("") : "<p>Nothing yet. It fills in as you answer.</p>") + "</div>" + (c.an.length ? '<details class="more"><summary>Answers that changed (' + c.an.length + ")</summary>" + c.an.map(row).join("") + "</details>" : "");
  }
  /* an earlier visit's summary, worked out from its saved answers */
  function pastSummary(i) {
    var now = cur, v = cur.v[i]; cur = { id: now.id, code: now.code, a: v.a, d: v.d, t: v.d, v: now.v.slice(0, i) };
    try { return summary(DX.run(cur.a)); } finally { cur = now; }
  }
  function visitBar() {
    var h = vis().length ? '<button type="button" data-page="visit"><em>Visit ' + (vis().length + 1) + ", " + day(cur.d) + "<b>What changed since " + day(prev().d) + "</b></em><span>&rsaquo;</span></button>" : "";
    if (filled() && new Date(began(cur)).toDateString() !== new Date().toDateString()) h += '<button type="button" data-fu="1"><em>Seeing them again today?<b>Start visit ' + (vis().length + 2) + ". The last one, " + day(began(cur)) + ", is kept</b></em><span>&rsaquo;</span></button>";
    return h ? '<div class="next">' + h + "</div>" : "";
  }

  /* ---------- the symptom list ---------- */
  var UNIT = [["d", "days", 1], ["w", "weeks", 7], ["m", "months", 30.4], ["y", "years", 365]], SEV = { mild: "Mild", mod: "Moderate", sev: "Severe" }, WHO = { p: "Patient", f: "Family", b: "Both", s: "You saw it" }, SAID = { p: "patient", f: "family", b: "patient and family", s: "observed" };
  function sx() { return cur.a.sx || []; }
  function name(e) { return e.k ? DXSX.by[e.k].t : e.t; }
  function span(n, u) { var w = UNIT.filter(function (x) { return x[0] === u; })[0][1]; return n + " " + (+n === 1 ? w.slice(0, -1) : w); }
  function asOf(e) { var d = new Date(e.at || Date.now()); return d.toDateString() === new Date().toDateString() ? "" : " (as of " + d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) + ")"; }
  function known(e) { return e.on === "c" || (e.on && +e.n > 0); }
  function when(e) { return e.on === "c" ? "since childhood" : known(e) ? "started " + span(e.n, e.on) + " ago" + asOf(e) : ""; }
  function lasted(e) { return e.go === "on" ? "still there" : e.go === "cg" ? "comes and goes" : e.go === "st" ? "stopped" + (+e.ln > 0 && e.lu ? " after " + span(e.ln, e.lu) : "") : ""; }
  function line(e) { return [when(e), lasted(e), SEV[e.sv] ? SEV[e.sv].toLowerCase() : "", e.by ? (e.by === "s" ? "you saw it" : "from " + SAID[e.by]) : ""].filter(Boolean).join(", "); }
  function days(n, u) { return n * UNIT.filter(function (x) { return x[0] === u; })[0][2]; }
  function start(e) { return e.on === "c" ? -Infinity : (e.at || 0) - days(e.n, e.on) * 864e5; }
  /* earliest first. Entries whose length differs by under a tenth, such as 4 weeks and 1 month, count as the same time */
  function timeline() {
    var g = [], now = Date.now(); sx().filter(known).map(function (e, i) { return { e: e, i: i, s: start(e) }; }).sort(function (a, b) { return a.s === b.s ? a.i - b.i : a.s - b.s; }).forEach(function (x) {
      var l = g[g.length - 1]; if (l && (l.s === x.s || Math.abs(x.s - l.s) < (now - l.s) * .1)) l.es.push(x.e); else g.push({ s: x.s, es: [x.e] }); });
    g.forEach(function (x) { x.es.sort(function (a, b) { return sx().indexOf(a) - sx().indexOf(b); }); });
    return { g: g, un: sx().filter(function (e) { return !known(e); }) };
  }
  function complaint(e) {
    var t = name(e) + (e.w ? " (\"" + e.w + "\")" : ""), d = e.on === "c" ? "since childhood" : known(e) ? (e.go === "st" ? "began " + span(e.n, e.on) + " ago" : "for " + span(e.n, e.on)) + asOf(e) : "", x = [d, e.go === "st" || e.go === "cg" ? lasted(e) : "", e.by ? (e.by === "s" ? "observed" : "told by " + SAID[e.by]) : ""].filter(Boolean).join(", ");
    return t + (x ? ", " + x : "");
  }
  function course(low) {
    var T = timeline(), one = function (e) { var x = [SEV[e.sv] ? SEV[e.sv].toLowerCase() : "", lasted(e)].filter(Boolean).join(", "); return low(name(e)) + (x ? " (" + x + ")" : ""); };
    var L = T.g.map(function (g) { var e = g.es[0]; return "- " + (e.on === "c" ? "Since childhood" : span(e.n, e.on).replace(/^./, function (c) { return c.toUpperCase(); }) + " ago" + asOf(e)) + ": " + g.es.map(one).join("; "); });
    if (T.un.length) L.push("- Start not known: " + T.un.map(one).join("; "));
    return L.join("\n");
  }
  /* which entries bear on a question: the ones that fill it in, and for "how long" questions the ones the area is about */
  var LONG = { d_dur: ["d_mood", "d_int"], d_past: ["d_mood", "d_int"], ch_2y: ["d_mood"], m_dur: ["m_mood"], p_dur: ["p_del", "p_hal", "p_pas", "p_dis"], p_on: ["p_del", "p_hal", "p_pas", "p_dis"], w_dur: ["w_gate"], ag_dur: ["ag_gate"], so_dur: ["so_gate"], sp_dur: ["sp_gate"], se_dur: ["se_gate"], b_dur: ["b_gate"], t_dur: ["t_re", "t_av", "t_thr"], g_dur: ["g_long"], dl_fast: ["dl_att"], n_on: ["n_gate"] };
  function from(id) { var l = [id].concat(LONG[id] || []); return sx().filter(function (e) { var s = DXSX.by[e.k]; return s && l.some(function (q) { return s.f[q]; }); }); }
  function asks(e) { return (e.k ? DXSX.by[e.k].s : []).concat(DXSX.danger((e.k ? "" : e.t) + " " + (e.w || ""))); }
  function body() { return sx().filter(function (e) { return e.k && DXSX.by[e.k].now && e.go !== "st"; }).map(function (e) { return '<div class="al"><b>' + esc(name(e)) + ": check the body first</b><p>" + esc(DXSX.by[e.k].now) + "</p></div>"; }).join(""); }
  var URG = ["si_plan", "si", "dl_att", "dl_fast", "ns", "ne", "hv", "si_att", "wd", "ab"];
  function urgent(S) { var o = []; sx().slice().reverse().forEach(function (e) { asks(e).forEach(function (q) { if (o.indexOf(q) < 0) o.push(q); }); }); if (S.y("si") === true && o.indexOf("si_plan") < 0) o.push("si_plan"); return URG.filter(function (q) { return o.indexOf(q) >= 0 && unset(q, S) && shown(Q[q], S); }); }
  function useful(S, ps) {
    var c = {}, L = sx(), pg = {}; DXQ.PAGES.forEach(function (p) { pg[p.id] = !p.when || p.when(S); });
    L.forEach(function (e, i) { var w = DX.points(e, S), rec = 1 / (1 + (L.length - 1 - i) / 2); for (var g in w) { var q = g.split(":")[0]; if (Q[q]) c[q] = (c[q] || 0) + w[g] * rec; } });
    ps.slice(0, 6).forEach(function (p, i) { p.r.req.forEach(function (x) { if (x.v === null) x.q.forEach(function (q) { c[q] = (c[q] || 0) + 1 / (1 + i); }); }); });
    return Object.keys(c).filter(function (q) { return Q[q].page !== "safety" && pg[Q[q].page] && unset(q, S) && shown(Q[q], S) && (cur.skip || []).indexOf(q) < 0; }).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 2);
  }
  /* the safety questions that must not be left out, whatever the complaint */
  function remind(S) {
    var l = ["si", "si_att", "hv", "dl_att"].concat(urgent(S)).concat(DXQ.PAGES[0].items.map(function (q) { return q.id; }).filter(function (q) { return cur.a[q] === "u"; }));
    l = l.filter(function (q, i) { return l.indexOf(q) === i && owed(q, S) && shown(Q[q], S); });
    return l.length ? '<div class="al lo"><b>Before you finish: safety</b><p>Not asked yet, or still unclear.</p><div class="next">' + l.map(function (q) { return '<button type="button" data-go="' + q + '">' + esc(Q[q].q) + "<span>&rsaquo;</span></button>"; }).join("") + "</div></div>" : "";
  }
  function add(k, text) {
    var a = cur.a, s = DXSX.by[k], e = { id: "s" + Date.now() + Math.floor(Math.random() * 1000) }, L = sx();
    if (!k && !text.trim()) return;
    var same = L.filter(function (x) { return k ? x.k === k : !x.k && x.t.toLowerCase() === text.trim().toLowerCase(); })[0];
    if (same) { if (same.id !== swap) toast("Already in the list"); openSx = same.id; swap = null; return; }
    if (swap) { e = L.filter(function (x) { return x.id === swap; })[0]; undo(e); if (!e.k && !e.w && k) e.w = e.t; delete e.k; delete e.t; delete e.g; } else a.sx = L.concat(e);
    if (k) e.k = k; else e.t = text.trim();
    /* the words typed are kept when they point to danger, so the safety question still comes up */
    if (k && text && DXSX.danger(text).length && !e.w) e.w = text.trim();
    var back = [], redo = null;
    if (s) {
      for (var q in s.f) { var f = s.f[q], v = a[q]; if (v === undefined) continue;
        /* something already answered: a list gets the new item, and a "no" that this contradicts is opened again */
        if (Array.isArray(f)) f.forEach(function (o) { if (v.indexOf(o) < 0) { (e.u = e.u || []).push([q, o]); a[q] = a[q].filter(function (z) { return z !== "none"; }).concat(o); } });
        else if (v === "n" || (v === "u" && f === "y" && Q[q].page === "safety")) { (e.r = e.r || {})[q] = v; if (Q[q].page === "safety") delete a[q]; else { a[q] = "u"; redo = redo || q; } if (v === "n") back.push(Q[q].q); } }
      if (back.length) toast("You had marked No for: " + back[0] + ". Check it again."); }
    if (!back.length) toast((swap ? "Changed to: " : "Added: ") + name(e));
    swap = null; last = null; pin = redo || null;
  }
  /* taking an entry out also takes back what it changed */
  function undo(e) {
    var a = cur.a; (e.u || []).forEach(function (x) { if (!a[x[0]] || sx().some(function (o) { var s = o !== e && DXSX.by[o.k]; return s && s.f[x[0]] && s.f[x[0]].indexOf(x[1]) >= 0; })) return; a[x[0]] = a[x[0]].filter(function (o) { return o !== x[1]; }); if (!a[x[0]].length) delete a[x[0]]; });
    for (var q in e.r || {}) if ((a[q] === undefined || a[q] === "u") && from(q).filter(function (o) { return o !== e; }).length === 0) a[q] = e.r[q];
    delete e.u; delete e.r;
  }
  function seg(k, v, l) { return '<div class="seg">' + l.map(function (o) { return '<button type="button" data-set="' + k + '" data-to="' + o[0] + '" class="' + (v === o[0] ? "on" : "") + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + "</button>"; }).join("") + "</div>"; }
  function num(k, v, l) { return '<input class="num" data-f="' + k + '" type="number" inputmode="numeric" min="1" max="999" aria-label="' + l + '" placeholder="0" value="' + esc(v) + '">'; }
  function entry(e) {
    var i = sx().indexOf(e), o = openSx === e.id, s = DXSX.by[e.k], h = '<li class="sx' + (o ? " open" : "") + '" data-sx="' + esc(e.id) + '"><button type="button" class="sxh" data-tog="' + esc(e.id) + '" aria-expanded="' + o + '"><i>' + (i + 1) + "</i><span><b>" + esc(name(e)) + '</b><small id="l-' + esc(e.id) + '">' + esc(line(e) || "Tap to add when it started and how bad it is") + "</small></span></button>";
    if (s && s.nc) h += '<p class="nc">Not covered in this version: ' + esc(s.nc) + ". It isn't ruled out.</p>";
    if (!e.k) h += '<p class="nc">Kept in your words. It doesn\'t change the possible diagnoses' + (e.g ? " until you pick a match" : "") + ".</p>";
    if (!o) return h + "</li>";
    if (s && DXBK[s.k]) h += '<div class="bk"><h4>From your books</h4>' + bookHtml(s.k) + "</div>";
    h += '<div class="sxd"><h4>When did it start?</h4><div class="row">' + (e.on === "c" ? "" : num("n", e.n, "How long ago")) + seg("on", e.on, UNIT.map(function (u) { return [u[0], u[1]]; }).concat([["c", "childhood"]])) + '</div><p class="hint">' + (e.on === "c" ? "Since childhood." : "How long ago, counting back from today.") + "</p>";
    h += "<h4>How long has it lasted?</h4>" + seg("go", e.go, [["on", "Still there"], ["cg", "Comes and goes"], ["st", "Stopped"]]);
    if (e.go === "st") h += '<div class="row">' + num("ln", e.ln, "It lasted") + seg("lu", e.lu, UNIT.map(function (u) { return [u[0], u[1]]; })) + '</div><p class="hint">' + (known(e) && e.on !== "c" && +e.ln > 0 && e.lu && days(e.ln, e.lu) > days(e.n, e.on) * 1.1 ? "That\'s longer than the time since it started. Check the two." : "How long it lasted before it stopped.") + "</p>";
    h += "<h4>How bad is it?</h4>" + seg("sv", e.sv, Object.keys(SEV).map(function (k) { return [k, SEV[k]]; })) + "<h4>Who told you?</h4>" + seg("by", e.by, Object.keys(WHO).map(function (k) { return [k, WHO[k]]; }));
    h += '<label class="fld">In their words<input data-f="w" maxlength="160" autocomplete="off" placeholder="Optional" value="' + esc(e.w) + '"></label>';
    return h + '<div class="acts">' + (byStart ? "" : '<button type="button" data-mv="-1"' + (i ? "" : " disabled") + '>Move up</button><button type="button" data-mv="1"' + (i < sx().length - 1 ? "" : " disabled") + ">Move down</button>") + '<button type="button" data-swap="' + esc(e.id) + '">' + (e.k ? "Change" : "Pick a match") + '</button><button type="button" class="red" data-rm="' + esc(e.id) + '">Delete</button></div></div></li>';
  }
  function bookHtml(k) { return DXBK[k].map(function (b) { return "<p>" + esc(b[0]) + " <cite>" + esc(b[1]) + "</cite></p>"; }).join(""); }
  function listHtml() {
    var L = sx(); if (!L.length) return '<div class="none"><b>Nothing added yet</b><p>Type the first thing they tell you, then the next. They stay in that order.</p></div><h2>Common ones</h2><div class="chips">' + ["nosleep", "low", "worry", "voices", "suspicious", "irritable", "pain", "alcohol", "forget"].map(function (k) { return '<button type="button" data-add="' + k + '">' + esc(DXSX.by[k].t) + "</button>"; }).join("") + "</div>";
    var h = '<div class="seg two" role="group" aria-label="Order">' + [["", "As they told you"], ["1", "As it started"]].map(function (o) { return '<button type="button" data-order="' + o[0] + '" class="' + (!!o[0] === byStart ? "on" : "") + '" aria-pressed="' + (!!o[0] === byStart) + '">' + o[1] + "</button>"; }).join("") + "</div>";
    if (!byStart) return h + '<ol class="sxl">' + L.map(entry).join("") + "</ol>";
    var T = timeline(); T.g.forEach(function (g) { var e = g.es[0]; h += '<h3 class="tl">' + esc(e.on === "c" ? "Since childhood" : span(e.n, e.on) + " ago" + asOf(e)) + '</h3><ol class="sxl">' + g.es.map(entry).join("") + "</ol>"; });
    return h + (T.un.length ? '<h3 class="tl">Start not known yet</h3><ol class="sxl">' + T.un.map(entry).join("") + "</ol>" : "");
  }
  /* alerts and the next safety question go above the list, the optional questions and the diagnoses below or beside it */
  function side(S) {
    var r = DX.run(cur.a), ps = DX.possible(r), u = urgent(S), h = alertHtml(r.alerts) + body(), nx = useful(S, ps), done = Object.keys(cur.a).filter(function (k) { return Q[k] && answered(k); }).reverse();
    if (cur.a.age && +cur.a.age < 18) h += '<div class="al lo"><b>Under 18</b><p>Signs can look different in children. The questions say how. Hear the parents and the school too.</p></div>';
    if (pin && !shown(Q[pin], S)) pin = null;
    var ask = function (q, x) { return qHtml(Q[q], S).replace(/<\/section>$/, x + "</section>"); }, dn = '<button type="button" class="skip" data-done="1">Done</button>', safe = function (q) { return q && Q[q].page === "safety"; };
    var was = last && answered(last) && pin !== last ? '<p class="lastq"><span>' + esc(Q[last].q) + ": <b>" + esc(valText(last, S)) + '</b></span><button type="button" data-pin="' + last + '">Change</button></p>' : "";
    if (safe(last)) h += was;
    if (safe(pin)) u = [pin].concat(u.filter(function (q) { return q !== pin; }));
    if (u.length) h += '<div class="urg"><h2>Ask now, for safety</h2>' + ask(u[0], u[0] === pin ? dn : "") + (u.length > 1 ? '<p class="hint">Then: ' + u.slice(1).map(function (q) { return esc(Q[q].q.charAt(0).toLowerCase() + Q[q].q.slice(1)); }).join("; ") + "</p>" : "") + "</div>";
    $("sxu").innerHTML = h; h = last && !safe(last) ? was : "";
    if (pin && !safe(pin)) nx = [pin].concat(nx.filter(function (q) { return q !== pin; })).slice(0, 2);
    if (nx.length && (sx().length || pin)) h += '<h2>Useful to ask next</h2><p class="hint gap">Optional. You can keep adding symptoms instead.</p>' + nx.map(function (q) { return ask(q, q === pin ? dn : '<button type="button" class="skip" data-skip="' + q + '">Skip for now</button>'); }).join("");
    if (ps.length) {
      h += '<h2>Possible so far</h2><p class="hint gap">' + (r.hold ? "On hold except delirium, until the confusion clears." : "Changes as you add. None of these is a diagnosis until every requirement is met.") + "</p>" + (allDx ? ps : ps.slice(0, 5)).map(function (p) { var c = card(p.r, S, p.r.status === "met" ? "met" : "open", openDx === p.r.d.id).replace("<details ", '<details data-dx="' + p.r.d.id + '" '); return p.by.length ? c.replace("</small></summary>", "<br>From: " + p.by.map(function (i) { return esc(name(sx()[i]).toLowerCase()); }).join("; ") + "</small></summary>") : c; }).join("");
      if (ps.length > 5) h += '<button type="button" class="skip" data-all="1">' + (allDx ? "Show fewer" : "Show " + (ps.length - 5) + " more") + "</button>";
    } else if (sx().length) h += '<h2>Possible so far</h2><div class="none"><p>Nothing in this version fits what you\'ve added yet. That doesn\'t rule anything out.</p></div>';
    if (done.length) h += '<details class="more"><summary>What you\'ve answered (' + done.length + ')</summary><div class="next">' + done.map(function (q) { return '<button type="button" data-go="' + q + '"><em>' + esc(Q[q].q) + "<b>" + esc(valText(q, S)) + "</b></em><span>&rsaquo;</span></button>"; }).join("") + "</div></details>";
    $("sxi").innerHTML = h;
  }
  function whoHtml() {
    var d = [cur.code, cur.a.age ? "age " + cur.a.age : "", cur.a.inf].filter(Boolean).join(", ");
    return "<summary>" + (d ? esc(d) : "Add a case code, age and who's with you") + '</summary><label class="fld">Case code<input id="f-code" maxlength="24" autocomplete="off" placeholder="e.g. OPD-14" value="' + esc(cur.code) + '"></label><p class="hint">Use a code you\'ll recognise. Never a name, phone number or hospital number.</p><label class="fld">Age<input id="f-age" type="number" inputmode="numeric" min="1" max="110" value="' + esc(cur.a.age) + '"></label><h4>Who is giving the history?</h4><div class="seg">' + ["Patient only", "Patient and family", "Family only"].map(function (t) { return '<button type="button" data-inf="' + t + '" class="' + (cur.a.inf === t ? "on" : "") + '">' + t + "</button>"; }).join("") + "</div>";
  }
  function findHtml() {
    var t = $("sxq").value, l = DXSX.find(t); if (!t.trim()) return "";
    return l.map(function (x) { return '<button type="button" data-add="' + x.k + '">' + esc(x.t) + "</button>"; }).join("") + '<button type="button" class="own" data-own="1">' + (l.length ? "None of these. " : "") + "Add &ldquo;" + esc(t.trim()) + "&rdquo; as typed</button>";
  }
  /* the box stays put while everything under it is redrawn, so the keyboard never closes between symptoms */
  function sayHtml(S) {
    if (!$("sxq")) main.innerHTML = '<div class="box"><input id="sxq" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="120" aria-label="Add a symptom"><div id="sxr"></div></div><details class="who" id="who"></details><div id="vis"></div><div id="sxu"></div><div class="say"><div id="sxs"></div><div id="sxi"></div></div>';
    $("sxq").placeholder = swap ? "Type what it should be" : sx().length ? "What else do they say?" : "What do they say? e.g. not sleeping";
    $("who").innerHTML = whoHtml(); $("vis").innerHTML = visitBar(); $("sxs").innerHTML = listHtml(); side(S); $("sxr").innerHTML = findHtml();
  }
  function checkHtml(S) {
    return '<div class="next">' + DXQ.PAGES.filter(function (p) { return !p.when || p.when(S); }).map(function (p) { var q = p.items.filter(function (x) { return x.id && shown(x, S); }), n = q.filter(function (x) { return !unset(x.id, S); }).length; return '<button type="button" data-page="' + p.id + '"><em>' + esc(p.title) + "<b>" + (n ? n + " of " + q.length + " answered" : "Not started") + "</b></em><span>&rsaquo;</span></button>"; }).join("") + '</div><div class="how"><b>How answers work</b><p><i class="d y"></i>Yes and <i class="d n"></i>No count as facts. <i class="d u"></i>Unclear and blank never count for or against anything. Tap an answer again to clear it.</p></div>';
  }

  /* ---------- medicines ---------- */
  function mx() { return cur ? (cur.mx = cur.mx || {}) : loose; }
  function mxAuto(S) { return S ? DXM.facts(S, DX.run(cur.a).met.map(function (x) { return x.d.id; })) : []; }
  function mxFacts(S) { var m = mx(), on = m.on || [], off = m.off || []; return DXM.F.map(function (f) { return f[0]; }).filter(function (k) { return on.indexOf(k) >= 0 || (mxAuto.c.indexOf(k) >= 0 && off.indexOf(k) < 0); }); }
  function flagHtml(l) { return l.map(function (x) { return '<p class="fl ' + x.l + '"><b>' + { g: "Suits", c: "Take care", a: "Usually avoided" }[x.l] + "</b> " + esc(DXM.F.filter(function (f) { return f[0] === x.f; })[0][1]) + ": " + esc(x.t) + "</p>"; }).join(""); }
  function drugBtn(k, t, f, g) { return '<div class="mdr"><button type="button" data-md="' + k + '"><b>' + esc(DXM.D[k].n) + "</b><span>" + esc(t) + "</span></button>" + flagHtml(DXM.flags(k, f, g)) + "</div>"; }
  function row(h, t, c) { return '<div class="bx ' + c + '"><h4>' + h + "</h4><p>" + esc(t) + "</p></div>"; }
  function drugHtml(d) {
    return '<h2>While you observe</h2>' + row("What to notice", d.l, "bh") + row("Danger signs: tell the doctor at once", d.z, "bxx") + "<h2>About " + esc(/^[A-Z]{2}/.test(d.n) ? d.n : d.n.charAt(0).toLowerCase() + d.n.slice(1)) + "</h2>" +
      row("How it works", d.h, "bc") + row("How long it takes", d.w, "bd") + row("Common side effects", d.s, "bm") + row("Tests and checks", d.t, "bs") + row("Why the dose or medicine gets changed", d.r, "bd") + row("Pregnancy and breastfeeding", d.p, "bm");
  }
  function mxHtml(S) {
    mxAuto.c = mxAuto(S); var m = mx(), g = DXM.g[m.g], d = DXM.D[m.d], f = mxFacts(S), h = '<h1>Medicines</h1><p class="lead">See why a psychiatrist may have picked a medicine for this patient, and not another.</p>';
    h += '<label class="fld">Diagnosis or situation<select id="mxg"><option value="">Pick one</option>' + DXM.G.map(function (x, i) { var s = DXM.SEC[x.id]; return (s ? (i ? "</optgroup>" : "") + '<optgroup label="' + esc(s) + '">' : "") + '<option value="' + x.id + '"' + (x.id === m.g ? " selected" : "") + ">" + esc(x.t) + "</option>"; }).join("") + "</optgroup></select></label>";
    var rel = (m.rel || []).filter(function (k) { return k !== m.g; }); if (rel.length) h += '<div class="chips rel">' + rel.map(function (k) { return '<button type="button" data-mg="' + k + '">' + esc(DXM.g[k].t) + "</button>"; }).join("") + "</div>";
    h += d ? '<div class="fld">Medicine<div class="pick"><span><b>' + esc(d.n) + "</b><small>" + esc(d.c) + ". Brands: " + esc(d.b) + '</small></span><button type="button" data-md="">Change</button></div></div>' : '<label class="fld">Medicine, if you know it<input id="mxq" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" placeholder="Name or brand, e.g. Nexito"></label><div id="mxr" class="next"></div>';
    h += '<details class="more mxf" id="mxf"' + (m.fo ? " open" : "") + "><summary>About the patient" + (f.length ? " (" + f.length + ")" : "") + "<small>" + (f.length ? esc(f.map(function (k) { return DXM.F.filter(function (x) { return x[0] === k; })[0][1]; }).join("; ")) : "Tick what's true. It changes the reasons.") + "</small></summary>" + (S && mxAuto.c.length ? '<p class="hint">Some are ticked from the case. Tap to change them.</p>' : "") + '<div class="chips">' + DXM.F.map(function (x) { var on = f.indexOf(x[0]) >= 0; return '<button type="button" data-mf="' + x[0] + '" class="' + (on ? "on" : "") + '" aria-pressed="' + on + '">' + esc(x[1]) + "</button>"; }).join("") + "</div></details>";
    if (g && d) {
      var ro = DXM.role(g, m.d), fl = DXM.flags(m.d, f, g), bad = fl.filter(function (x) { return x.l === "a"; })[0];
      h += "<h2>Likely reasons</h2>" + (ro && ro.h ? '<div class="why"><b>' + esc(ro.h) + "</b><p>" + esc(ro.w) + "</p></div>" : '<div class="why no"><b>' + (ro ? "Not a usual choice here" : "Not a listed choice for this") + "</b><p>" + esc(ro ? ro.w : "It may be for something else, like sleep, pain or a second diagnosis, or because it worked before. Worth asking.") + "</p></div>");
      h += (fl.length ? "<h3 class=\"mh\">For this patient</h3>" + flagHtml(fl) : '<p class="hint">Nothing you ticked about the patient changes this one' + (f.length ? "" : ". Tick their details above to see more") + ".</p>") + '<p class="hint">Also ask if it worked before, for them or a close relative. That is often the real reason.</p>';
      var ot = Object.keys(g.o[0][1]).filter(function (k) { return k !== m.d; });
      if (ot.length) h += "<h2>Why not the others?</h2>" + '<p class="hint gap">' + (ot.some(function (k) { return DXM.flags(k, f, g).some(function (x) { return x.l !== "g"; }); }) ? "The marks show what may have put them off for this patient." : "Nothing you ticked rules these out, so they'd have been reasonable too.") + "</p>" + ot.map(function (k) { return drugBtn(k, g.o[0][1][k], f, g); }).join("");
      h += '<h2>Ask the psychiatrist afterwards</h2><div class="askp">' + (bad ? "<p>&ldquo;I read that this is usually avoided in this situation: " + esc(DXM.F.filter(function (x) { return x[0] === bad.f; })[0][1].toLowerCase()) + ". What made it the better choice here?&rdquo;</p>" : ro && ro.h ? "" : "<p>&ldquo;What were you hoping this one would help with?&rdquo;</p>") + "<p>&ldquo;" + esc(g.k) + "&rdquo;</p></div>" + drugHtml(d);
      h += "<h2>" + esc(g.t) + ": the plan</h2>";
    } else if (g) {
      g.o.forEach(function (o) { h += "<h2>" + esc(o[0]) + "</h2>" + Object.keys(o[1]).map(function (k) { return drugBtn(k, o[1][k], f, g); }).join(""); });
      h += '<h2>Usually not</h2>' + Object.keys(g.no).map(function (k) { return drugBtn(k, g.no[k], [], g); }).join("") + "<h2>The plan</h2>";
    } else if (d) {
      var fl2 = DXM.flags(m.d, f); if (fl2.length) h += "<h2>For this patient</h2>" + flagHtml(fl2);
      h += '<h2>What it may be for</h2><div class="next">' + DXM.G.filter(function (x) { var q = DXM.role(x, m.d); return q && q.h; }).map(function (x) { return '<button type="button" data-mg="' + x.id + '"><em>' + esc(x.t) + "<b>" + esc(DXM.role(x, m.d).h) + "</b></em><span>&rsaquo;</span></button>"; }).join("") + "</div>" + drugHtml(d);
    } else h += '<div class="none"><b>Start with either one</b><p>Pick the diagnosis to see the usual options, or type the medicine you saw prescribed. Add both to see the likely reasons.</p></div>';
    if (g) h += row("How long, and why it changes", g.r, "bd") + row("Your part: the talking treatment", g.y, "bh") + (d ? "" : row("Ask the psychiatrist", g.k, "bs")) + '<p class="fine">Based on: ' + g.s.map(function (k) { return esc(DXM.SRC[k]); }).join("; ") + ".</p>";
    return h + '<p class="fine">For understanding a choice, not for starting, stopping or changing a medicine. There are no doses here on purpose. It can\'t know the psychiatrist\'s actual reason, so ask. Brands are common Indian ones, not the only ones.</p>';
  }
  function mxOpen(id) { var S = DX.State(cur.a), m = mx(), l = DXM.guides(id, S); if (l.indexOf(m.g) < 0) delete m.d; m.rel = l; m.g = l[0]; go("meds"); }

  /* ---------- WHO's text ---------- */
  function srcHtml(t) {
    var s = DXSRC[t], h = "", sec = "";
    if (s.w) return '<div class="bx bc"><h4>What WHO says</h4>' + s.b.map(function (l) { return l[0] === "G" ? "</div><div class=\"bx bs\"><h4>" + l[1] + "</h4>" : l[0] === "M" ? "</div><div class=\"bx bm\"><h4>In simple words</h4><p>" + l[1] + "</p>" : "<p>" + l[1] + "</p>"; }).join("") + '</div><p class="fine">WHO\'s own words, from the ICD-11 list (MMS, 2026-01), CC BY-ND 3.0 IGO. The simple words are mine. WHO\'s diagnostic manual (CDDR) doesn\'t cover ' + (s.c[0] === "7" ? "sleep disorders" : "sexual dysfunctions") + ", so this is all WHO gives.</p>";
    var B = { C: ["bc", "Criteria"], D: ["bd", "Duration"], S: ["bs", "Specifiers"], H: ["bh", "How it shows up"], X: ["bxx", "Differentials"], M: ["bm", "In simple words"] };
    s.b.forEach(function (l) {
      var k = l[0] === "-" ? "C" : l[0].charAt(0); if (k !== sec) { h += (sec ? "</div>" : "") + '<div class="bx ' + B[k][0] + '"><h4>' + B[k][1] + "</h4>"; sec = k; }
      h += l[0] === "C#" ? "<h5>" + l[1] + "</h5>" : l[0] === "S|" || l[0] === "X|" ? "<p><b>" + l[1] + "</b> " + l[2] + "</p>" : '<p' + (l[0] === "-" ? ' class="li"' : "") + ">" + l[1] + (l[0] === "H+" ? " <em>General knowledge, not from WHO</em>" : "") + "</p>";
    });
    return h + '</div><p class="fine">Shortened from WHO\'s ICD-11 diagnostic manual (CDDR, 2024). Words in bold in the criteria are WHO\'s own.</p>';
  }
  function openSrc(t) { sheet(t + (DXSRC[t].c && !/no own/.test(DXSRC[t].c) ? " (" + DXSRC[t].c + ")" : ""), srcHtml(t)); }
  function sheet(t, h) { $("sht").textContent = t; $("shb").innerHTML = h; $("sheet").hidden = false; $("shb").scrollTop = 0; document.documentElement.classList.add("lock"); $("shx").focus(); }
  function closeSrc() { $("sheet").hidden = true; document.documentElement.classList.remove("lock"); }

  /* ---------- Drive sync in the installed app. In the browser, signing in once in the M.Clin.Psy app covers this app too ---------- */
  var SYNC = window.Native && window.DriveSync && DriveSync.on, dsCode = null, dsMsg = "";
  function syncHtml() {
    var D = DriveSync, b = function (a, t, ghost) { return '<button type="button" class="big' + (ghost ? " ghost" : "") + '" data-ds="' + a + '">' + t + "</button>"; }, h;
    if (!D.signedIn() && !D.hasSecret()) h = '<p class="lead">Paste the client secret you made in Google Cloud. It starts with GOCSPX- and each device asks for it once.</p><label class="fld">Client secret<input id="ds-secret" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label>' + b("secret", "Use this secret");
    else if (!D.signedIn()) h = dsCode ? '<p class="lead">Your code: <b>' + esc(dsCode.code) + "</b>. Open Google's page, type it and pick your account, then come back here.</p>" + b("open", "Copy the code and open Google") : '<p class="lead">Sign in with the same Google account on both devices. Only your cases sync, locked with your passphrase.</p>' + b("in", "Sign in with Google");
    else {
      h = '<p class="lead">' + (D.busy ? "Syncing." : D.last() ? "Last synced " + ago(D.last()) + "." : "Not synced yet.") + (D.need === "wrong" ? " This passphrase doesn't match the one on your other device, so your cases aren't syncing." : D.hasPass() ? "" : " Your cases stay on this device until you set the passphrase. Use the same one everywhere, and write it down: nobody can reset it.") + "</p>";
      if (!D.hasPass() || D.need === "wrong") h += '<label class="fld">Passphrase, 10 characters or more<input id="ds-pass" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label>' + b("pass", "Use this passphrase");
      else h += b("now", "Sync now");
      h += b("out", "Sign out", 1);
    }
    return '<div id="ds">' + h + (dsMsg || D.err ? '<p class="hint" role="status">' + esc(dsMsg || D.err) + "</p>" : "") + "</div>";
  }
  function syncPaint() { var e = $("ds"); if (e && !/^ds-(pass|secret)$/.test(document.activeElement.id)) e.outerHTML = syncHtml(); }
  function syncTap(a) {
    var D = DriveSync; dsMsg = "";
    if (a === "secret") {
      var t = $("ds-secret").value; $("ds-secret").blur();
      D.setSecret(t).catch(function (x) { dsMsg = navigator.onLine ? x.message : "No internet. Try again when you're online."; })
        .then(function () { syncPaint(); if (dsMsg && $("ds-secret")) $("ds-secret").value = t; });
      return;
    }
    if (a === "in") {
      D.signIn(function (code, url) { dsCode = { code: code, url: url }; syncPaint(); })
        .catch(function (x) { dsMsg = navigator.onLine ? x.message : "No internet. Try again when you're online."; })
        .then(function () { dsCode = null; syncPaint(); });
    } else if (a === "open") { Native.copy(dsCode.code); location.href = dsCode.url; }
    else if (a === "now") { if (!navigator.onLine) dsMsg = "No internet. It syncs by itself when you're back online."; D.now(true); }
    else if (a === "out") D.signOut();
    else if (a === "pass") { var v = $("ds-pass").value.trim(); if (v.length < 10) dsMsg = "Use 10 characters or more."; else { $("ds-pass").blur(); D.setPass(v); } }
    syncPaint();
  }
  if (SYNC) DriveSync.onchange = syncPaint;

  /* ---------- screens ---------- */
  function home() {
    var h = '<h1 class="big1">ICD-11 Diagnosis</h1><p class="lead">Add symptoms as you hear them, in any order. It shows what they could mean, what to ask next, and which ICD-11 requirements are met or still open.</p><button type="button" class="big" id="new">New case</button><button type="button" class="big ghost" id="meds">Understand a medicine</button>';
    if (cases.length) h += "<h2>Your cases</h2>" + cases.slice().sort(function (a, b) { return b.t - a.t; }).map(function (c) { var r = DX.run(c.a), si = r.S.v("si"); return '<div class="cs"><button type="button" data-open="' + esc(c.id) + '"><b>' + esc(c.code || "No code") + (c.v ? ", visit " + (c.v.length + 1) : "") + "</b><span>" + esc(r.met.length ? r.met.map(function (x) { return x.d.name; }).join(", ") : (c.a.sx || []).length ? c.a.sx.length + (c.a.sx.length === 1 ? " symptom" : " symptoms") + ", not settled yet" : "Not settled yet") + "</span>" + (si === undefined || si === "u" ? '<span class="nsi">Suicide risk ' + (si ? "unclear" : "not asked yet") + "</span>" : "") + "<small>" + ago(c.t) + '</small></button><button type="button" class="del" data-del="' + esc(c.id) + '" aria-label="Delete ' + esc(c.code || "case") + '">Delete</button></div>'; }).join("");
    h += '<h2>What it covers</h2><div class="cov">' + [["Neurodevelopmental", "Since childhood: autism, ADHD, learning, speech, tics"], ["Conduct", "Defiance and conduct"], ["Elimination", "Wetting and soiling"], ["Psychosis"], ["Mood"], ["Anxiety"], ["OCD and related"], ["Trauma and stress"], ["Personality"], ["Eating"], ["Sleep"], ["Sexual", "Sexual problems, and dhat"], ["Dissociative", "Spells and dissociation"], ["Urges and control"], ["Substance use"], ["Cognitive", "Delirium, dementia and memory"], ["Body", "Body symptoms"], ["Illness behaviour"], ["Sexual arousal patterns"], ["Medical cause", "Medical causes"]].map(function (a) {
      return "<details><summary>" + (a[1] || a[0]) + "</summary><p>" + DX.list.filter(function (d) { return d.area === a[0]; }).map(function (d) { return esc(d.name); }).join(", ") + "</p></details>";
    }).join("") + "</div>" + notYet();
    if (SYNC) h += "<h2>Sync phone and tab</h2>" + syncHtml();
    return h + '<p class="fine">Works with no internet. ' + (window.DriveSync && DriveSync.signedIn() && DriveSync.hasPass() ? "Cases sync with your other device, locked with your passphrase." : "Cases stay on this device only, so clearing the app\'s data deletes them.") + ' Fixed ICD-11 rules, no AI. It guides your thinking, and the diagnosis still needs your interview, MSE and supervisor.</p>';
  }
  function render(keep) {
    var y = window.scrollY, S = cur ? DX.State(cur.a) : null, ps = cur ? pages(S) : [], i = ps.map(function (p) { return p.id; }).indexOf(at), list = i > 1 && at !== "result";
    if (cur && i < 0 && at !== "meds" && !(at === "visit" && cur.v)) { at = "say"; i = 0; }
    $("back").hidden = !cur && at !== "meds"; $("ttl").textContent = !cur && at === "meds" ? "Medicines" : cur ? cur.code || "New case" : "ICD-11 Diagnosis"; $("where").textContent = list ? i - 1 + " of " + (ps.length - 3) : "";
    $("bar").innerHTML = list ? ps.slice(2, -1).map(function (p, n) { return '<button type="button" data-page="' + p.id + '" aria-label="' + esc(p.title) + '" class="' + (n === i - 2 ? "on" : n < i - 2 ? "done" : "") + '"></button>'; }).join("") : "";
    document.documentElement.classList.toggle("wide", at === "say" && !!cur);
    if (at === "meds") main.innerHTML = mxHtml(S);
    else if (!cur) main.innerHTML = home();
    else if (at === "say") sayHtml(S);
    else if (at === "visit") main.innerHTML = visitHtml(S);
    else main.innerHTML = at === "result" ? resultHtml(S) : alertHtml(DX.run(cur.a).alerts.filter(function (a) { return at === "safety" || (at === "dep" && S.v("d_death") === "y" && /suicid/i.test(a.t)); })) + pageHtml(ps[i], S);
    $("foot").hidden = !cur;
    var b = function (p, t, g) { return '<button type="button"' + (g ? ' class="ghost"' : "") + ' data-page="' + p + '">' + t + "</button>"; };
    if (cur) $("foot").innerHTML = '<div class="w">' + (at === "say" ? b("check", "Checklist", 1) + b("result", "Summary") : at === "check" ? b("say", "Symptoms", 1) + b("result", "Summary") : at === "meds" || at === "visit" ? b("say", "Symptoms", 1) + b("result", "Summary") : at === "result" ? b("say", "Symptoms", 1) + '<button type="button" id="done">Save and close</button>' : b("say", "Symptoms", 1) + b("result", "Summary", 1) + (i < ps.length - 2 ? b(ps[i + 1].id, "Next") : b("check", "Done"))) + "</div>";
    if (focusQ && $("q-" + focusQ)) { $("q-" + focusQ).scrollIntoView({ block: "center" }); focusQ = null; } else window.scrollTo(0, keep ? y : 0);
  }
  function go(p) { at = p; last = pin = null; if (cur) save(); render(); push(); }
  function push() { history.pushState({ c: cur && cur.id, p: at }, ""); }
  function goQ(id) { focusQ = id; pin = null; at = Q[id].page; var S = DX.State(cur.a), p = DXQ.PAGES.filter(function (x) { return x.id === at; })[0]; if ((p.when && !p.when(S)) || !shown(Q[id], S)) { focusQ = null; for (var k in PG) if (k === at) { at = "screen"; focusQ = PG[k]; } if (!focusQ) { at = "causes"; } } save(); render(); push(); }
  /* a question on a closed page: go to the screen line that opens it */
  var PG = { dep: "d_mood", man: "m_mood", chr: "ch_2y", psy: "p_del", odd: "z_gate", cat: "p_del", anx: "w_gate", ocd: "oc_obs", str: "t_ev", bod: "b_gate", mix: "d_mood", mem: "n_gate", sle: "sl", sqd: "sq", per: "pd_gate", eat: "ea", dis: "di", imp: "im", ill: "il", pms: "pm_gate", par: "px", dev: "nd", kid: "kd" };
  function setA(id, v) {
    if (id === "mc_for" || id === "s_for") cur.a.arx = 1;
    var q = Q[id], a = cur.a, S = DX.State(a);
    /* ticks that came from the symptom list become real answers with the first tap */
    if (q.t === "multi" && S.part(id) && S.fill[id].indexOf(v) >= 0) a[id] = S.fill[id].slice();
    else if (q.t === "multi") { var l = (a[id] || (S.part(id) ? S.fill[id] : [])).slice(), i = l.indexOf(v), none = v === "none" || (id === "obs" && Q.obs.o[Q.obs.o.length - 1][0] === v); if (i >= 0) l.splice(i, 1); else l = none ? [v] : l.filter(function (k) { return k !== "none" && !(id === "obs" && k === Q.obs.o[Q.obs.o.length - 1][0]); }).concat(v); if (l.length) a[id] = l; else delete a[id]; if (id === "s_use" && l.indexOf(a.s_main) < 0 && a.s_main !== "multi") delete a.s_main; }
    else if (a[id] === v) delete a[id]; else a[id] = v;
    if (id === "d_death") delete a.ods;
    /* a sign that contradicts an earlier No opens it again */
    if (q.terms && (a[id] || []).indexOf(v) >= 0) { var f = term(id, v).f; for (var k in f) if (f[k] === "y" && a[k] === "n") { a[k] = "u"; toast("You had marked No for: " + Q[k].q + ". Check it again."); } }
    save();
  }
  function copy(t) {
    function old() { var e = document.createElement("textarea"); e.value = t; e.style.position = "fixed"; e.style.opacity = "0"; document.body.appendChild(e); e.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (x) { ok = false; } e.remove(); toast(ok ? "Copied" : "Couldn't copy. Press and hold the text to select it."); }
    if (window.Native && Native.copy) { Native.copy(t); toast("Copied"); } else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast("Copied"); }, old); else old();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) { if (e.target.id === "sheet") closeSrc(); return; } var d = b.dataset;
    if (d.ds) syncTap(d.ds);
    else if (b.id === "new") { cur = { id: "c" + Date.now(), code: "", t: Date.now(), d: Date.now(), a: {} }; cases.push(cur); fresh(); go("say"); $("sxq").focus(); }
    else if (d.open) { cur = cases.filter(function (c) { return c.id === d.open; })[0]; fresh(); go("say"); }
    else if (d.del) { if (d.sure) { cases = cases.filter(function (c) { return c.id !== d.del; }); save(); render(true); } else { d.sure = 1; b.textContent = "Tap again"; b.classList.add("sure"); setTimeout(function () { if (b.isConnected) { delete d.sure; b.textContent = "Delete"; b.classList.remove("sure"); } }, 3000); } }
    else if (d.inf) { cur.a.inf = cur.a.inf === d.inf ? undefined : d.inf; save(); render(true); }
    else if (d.add || d.own) { add(d.add, $("sxq").value); $("sxq").value = ""; save(); render(true); if (d.own || b.closest("#sxr")) $("sxq").focus(); }
    else if (d.tog) { openSx = openSx === d.tog ? null : d.tog; render(true); }
    else if (d.order !== undefined) { byStart = !!d.order; render(true); }
    else if (d.set) { var en = mine(b); if (en[d.set] === d.to) delete en[d.set]; else en[d.set] = d.to; if (d.set === "on") en.at = Date.now(); save(); render(true); }
    else if (d.mv) { var L = sx(), me = mine(b), n = L.indexOf(me); L.splice(n, 1); L.splice(n + +d.mv, 0, me); save(); render(true); }
    else if (d.swap) { swap = d.swap; render(true); $("sxq").focus(); }
    else if (d.rm) { if (d.sure) { var x = mine(b); undo(x); cur.a.sx = sx().filter(function (o) { return o !== x; }); if (!cur.a.sx.length) delete cur.a.sx; openSx = null; swap = null; save(); render(true); } else { d.sure = 1; b.textContent = "Tap again"; setTimeout(function () { if (b.isConnected) { delete d.sure; b.textContent = "Delete"; } }, 3000); } }
    else if (d.skip) { cur.skip = (cur.skip || []).concat(d.skip); if (pin === d.skip) pin = null; save(); render(true); }
    else if (d.pin) { pin = d.pin; render(true); } else if (d.done) { last = pin; pin = null; render(true); }
    else if (d.all) { allDx = !allDx; render(true); }
    else if (b.id === "meds") { loose = {}; go("meds"); }
    else if (d.med) mxOpen(d.med);
    else if (d.term) { var tk = d.term.split(":"); termSheet(tk[0], tk[1]); }
    else if (d.fu) startVisit();
    else if (d.ch) { setCh(mine(b), d.ch); save(); render(true); }
    else if (d.unv) { if (d.sure) undoVisit(); else { d.sure = 1; b.textContent = "Tap again to remove it"; setTimeout(function () { if (b.isConnected) { delete d.sure; b.textContent = "Remove this visit"; } }, 3000); } }
    else if (d.md !== undefined) { if (d.md) mx().d = d.md; else delete mx().d; if (cur) save(); render(!d.md); if (d.md) window.scrollTo(0, 0); else $("mxq").focus(); }
    else if (d.mg) { mx().g = d.mg; if (cur) save(); render(); }
    else if (d.mf) { var M = mx(), was = b.classList.contains("on"); M.on = (M.on || []).filter(function (k) { return k !== d.mf; }); M.off = (M.off || []).filter(function (k) { return k !== d.mf; }); M[was ? "off" : "on"].push(d.mf); M.fo = 1; if (cur) save(); render(true); }
    else if (d.page) go(d.page); else if (d.go) goQ(d.go); else if (d.src) openSrc(d.src);
    else if (b.id === "shx") closeSrc(); else if (b.id === "copy") copy($("sum").textContent); else if (b.id === "back") { if (at === "meds") { if (cur) go("result"); else { at = "home"; render(); push(); } } else if (at === "say") leave(); else go(at === "result" || at === "check" || at === "visit" ? "say" : "check"); } else if (b.id === "done") leave();
    else if (d.v) { var s = b.closest(".q"); var id = s.dataset.q; setA(id, d.v); if (at === "say") { if (Q[id].t === "multi") pin = id; else { pin = null; last = id; } } render(true); }
  });
  function mine(b) { var i = b.closest("[data-sx]").dataset.sx; return sx().filter(function (e) { return e.id === i; })[0]; }
  function fresh() { openSx = swap = last = pin = openDx = null; byStart = allDx = false; openMs = {}; main.innerHTML = ""; }
  function leave() { if (cur && !cur.code && Object.keys(cur.a).length === 0) cases = cases.filter(function (c) { return c !== cur; }); save(); cur = null; at = "home"; render(); push(); }
  document.addEventListener("input", function (e) {
    var t = e.target, S;
    if (t.id === "mxq") { var ml = DXM.find(t.value); $("mxr").innerHTML = ml.map(function (x) { return '<button type="button" data-md="' + x.id + '"><em>' + esc(x.n) + "<b>" + esc(x.c) + ". " + esc(x.b) + "</b></em><span>&rsaquo;</span></button>"; }).join("") || (t.value.trim().length > 2 ? '<p class="hint">Not in the list. Check the generic name on the strip, since brands vary.</p>' : ""); return; }
    if (t.id === "sxq") { $("sxr").innerHTML = findHtml(); return; }
    if (t.id === "f-code") { cur.code = t.value.trim(); $("ttl").textContent = cur.code || "New case"; }
    else if (t.id === "f-age") { if (t.value) cur.a.age = t.value; else delete cur.a.age; }
    else if (t.id === "f-tn") { if (t.value.trim()) cur.a.tn = t.value; else delete cur.a.tn; }
    else if (t.dataset.f) { var en = mine(t), k = t.dataset.f; if (t.value) en[k] = t.value; else delete en[k]; if (k === "n") en.at = Date.now(); $("l-" + en.id).textContent = line(en) || "Tap to add when it started and how bad it is"; }
    else return;
    save(); S = DX.State(cur.a); if (at === "say") side(S);
  });
  document.addEventListener("change", function (e) { if (e.target.id !== "mxg") return; if (e.target.value) mx().g = e.target.value; else delete mx().g; if (cur) save(); render(true); });
  /* keep the keyboard open when a match is tapped */
  document.addEventListener("pointerdown", function (e) { if (e.target.closest && e.target.closest("#sxr")) e.preventDefault(); });
  document.addEventListener("mousedown", function (e) { if (e.target.closest && e.target.closest("#sxr")) e.preventDefault(); });
  document.addEventListener("toggle", function (e) { if (e.target.dataset && e.target.dataset.ms) { openMs[e.target.dataset.ms] = e.target.open; return; } if (e.target.id === "mxf") { mx().fo = e.target.open ? 1 : 0; return; } var d = e.target.dataset && e.target.dataset.dx; if (d) { if (e.target.open) openDx = d; else if (openDx === d) openDx = null; } }, true);
  document.addEventListener("keydown", function (e) { if (e.target.id !== "sxq") return; if (e.key === "Escape") { e.target.value = ""; swap = null; render(true); } if (e.key === "Enter") { var x = DXSX.exact(e.target.value); if (x) { add(x.k, ""); e.target.value = ""; save(); render(true); } else if (e.target.value.trim()) toast("Pick a match, or add it as typed"); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("sheet").hidden) closeSrc(); });
  window.addEventListener("popstate", function (e) { if (!$("sheet").hidden) { closeSrc(); push(); return; } var s = e.state || {}; cur = cases.filter(function (c) { return c.id === s.c; })[0] || null; at = cur || s.p === "meds" ? s.p || "home" : "home"; fresh(); render(); });
  /* the Android back button */
  window.nlBack = function () {
    if (!$("sheet").hidden) { closeSrc(); return true; } if (at === "meds") { at = cur ? "result" : "home"; render(); return true; } if (!cur) return false;
    if (at === "say") { if ($("sxq").value || swap) { $("sxq").value = ""; swap = null; render(true); } else if (openSx) { openSx = null; render(true); } else leave(); return true; }
    var ps = pages(DX.State(cur.a)), i = ps.map(function (p) { return p.id; }).indexOf(at); at = at === "result" || at === "check" || at === "visit" ? "say" : ps[i - 1].id; render(); return true;
  };
  history.replaceState({ c: null, p: "home" }, ""); render();
  if ("serviceWorker" in navigator && !window.Native) window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
})();
