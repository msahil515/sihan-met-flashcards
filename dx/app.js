/* ICD-11 Diagnosis: the screens. Questions in questions.js, rules in rules.js, WHO's text in source.js.
   Cases stay in this device's localStorage under a code. Nothing is sent anywhere. */
(function () {
  "use strict";
  var KEY = "icddx-cases", $ = function (i) { return document.getElementById(i); }, main = $("main"), Q = DXQ.Q;
  var NOTYET = ["Children and teenagers (this version is for adults)", "Intellectual disability, autism, ADHD, learning disorders, tics", "Personality disorders", "Eating disorders", "Dissociative disorders, including trance and possession trance", "Sleep disorders", "Sexual problems, including dhat presentations", "Gambling, gaming and impulse control disorders", "Factitious disorder and malingering", "Medicines and how psychiatrists choose them"];
  var cases = [], cur = null, at = "home", focusQ = null;
  try { cases = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { cases = []; }
  function save() { if (cur) cur.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(cases)); } catch (e) { toast("Couldn't save. The device storage is full."); } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(t) { var e = $("toast"); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 2600); }
  function opts(q, S) { return typeof q.o === "function" ? q.o(S) : q.o; }
  function shown(q, S) { return !q.when || q.when(S); }
  function pages(S) { return [{ id: "about", title: "Who is it?", sub: "Use a code you'll recognise. Never a name, phone number or hospital number." }].concat(DXQ.PAGES.filter(function (p) { return !p.when || p.when(S); }), [{ id: "result", title: "Where it points" }]); }
  function answered(id) { var v = cur.a[id]; return v !== undefined && v !== "" && (!Array.isArray(v) || v.length > 0); }
  function valText(id, S) {
    var q = Q[id], v = S.v(id); if (v === undefined || (Array.isArray(v) && !v.length)) return "Not asked";
    if (q.t === "yn") return { y: "Yes", n: "No", u: "Unclear" }[v];
    var o = opts(q, S), f = function (k) { var x = o.filter(function (y) { return y[0] === k; })[0]; return x ? x[1] : ""; };
    return Array.isArray(v) ? v.map(f).filter(Boolean).join("; ") : f(v);
  }
  function ago(t) { var d = new Date(t); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit" }); }

  /* ---------- questions ---------- */
  function linked() { var g = {}; (cur.a.cc || []).forEach(function (k) { var c = DXQ.CC.filter(function (x) { return x.k === k; })[0]; if (c) c.g.forEach(function (i) { g[i] = 1; }); }); return g; }
  function qHtml(q, S, mark) {
    var v = cur.a[q.id], f = v === undefined ? S.fill[q.id] : undefined, h = '<section class="q' + (q.id === focusQ ? " focus" : "") + '" id="q-' + q.id + '" data-q="' + q.id + '">';
    h += "<h3>" + esc(q.q) + (mark ? ' <i class="lk">linked to the complaint</i>' : "") + "</h3>";
    if (q.ask) h += '<p class="ask">&ldquo;' + esc(q.ask) + '&rdquo;</p>';
    if (q.hint) h += '<p class="hint">' + esc(q.hint) + "</p>";
    if (q.t === "yn") h += '<div class="yn">' + [["y", "Yes"], ["n", "No"], ["u", "Unclear"]].map(function (o) { return '<button type="button" data-v="' + o[0] + '" class="' + o[0] + (v === o[0] ? " on" : f === o[0] ? " pre" : "") + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + "</button>"; }).join("") + "</div>";
    else h += '<div class="' + (q.t === "one" ? "one" : q.free ? "chips" : "many") + '">' + opts(q, S).map(function (o) { var on = q.t === "one" ? v === o[0] : (v || []).indexOf(o[0]) >= 0; return '<button type="button" data-v="' + o[0] + '" class="' + (on ? "on" : "") + '" aria-pressed="' + on + '">' + esc(o[1]) + "</button>"; }).join("") + "</div>";
    if (f) h += '<p class="pre-n">' + (q.id === "d_death" ? "Filled in from Safety." : f === "u" ? "You saw a sign of this. Now ask about it." : "Filled in from what you observed.") + " Tap to change.</p>";
    return h + "</section>";
  }
  function pageHtml(p, S) {
    var h = "<h1>" + esc(p.title) + '</h1><p class="lead">' + esc(p.sub) + "</p>";
    if (p.id === "about") return h + '<label class="fld">Case code<input id="f-code" maxlength="24" autocomplete="off" placeholder="e.g. OPD-14" value="' + esc(cur.code) + '"></label><label class="fld">Age<input id="f-age" type="number" inputmode="numeric" min="1" max="110" value="' + esc(cur.a.age) + '"></label><div id="agew"></div>' +
      '<div class="q" data-meta="inf"><h3>Who is giving the history?</h3><div class="one">' + ["Patient only", "Patient and family", "Family only"].map(function (t) { return '<button type="button" data-inf="' + t + '" class="' + (cur.a.inf === t ? "on" : "") + '">' + t + "</button>"; }).join("") + '</div><p class="hint">If the patient and family disagree, mark Unclear and note both versions in your workup.</p></div>' +
      '<div class="how"><b>How answers work</b><p><i class="d y"></i>Yes and <i class="d n"></i>No count as facts. <i class="d u"></i>Unclear and blank never count for or against anything. Tap an answer again to clear it.</p></div>';
    if (p.id !== "safety" && S.v("tx") === "y") h += '<p class="tip">Already on medicines: answer for how it was at its worst, before treatment.</p>';
    var g = p.id === "screen" ? linked() : {}, any = Object.keys(g).length > 0;
    if (p.id === "screen" && any) h += '<p class="tip">Start with the ones marked as linked to the complaint. Then go through the rest quickly.</p>';
    var pend = "";
    p.items.forEach(function (q) { if (q.head) { pend = "<h2>" + esc(q.head) + "</h2>"; return; } if (!shown(q, S)) return; h += pend + qHtml(q, S, g[q.id]); pend = ""; });
    return h;
  }

  /* ---------- results ---------- */
  function reqHtml(r, S) {
    var ic = r.v === true ? "y" : r.v === false ? "n" : "u", need = r.v === null ? r.q.filter(function (i) { return shown(Q[i], S) && (S.v(i) === undefined || S.v(i) === "u" || (Array.isArray(S.v(i)) && !S.v(i).length)); }) : [];
    var un = need.length > 0 && need.every(function (i) { return S.v(i) === "u"; }), lab = r.v === true ? "Met" : r.v === false ? "Not met" : un ? "Unclear" : "Not asked yet", j = need[0] || r.q[0];
    return '<li class="' + ic + '"><i class="d ' + ic + '"></i><span>' + esc(r.t) + (r.x ? " <em>" + esc(r.x) + "</em>" : "") + "</span>" + (j ? '<button type="button" data-go="' + j + '">' + lab + (r.v === null ? " &rsaquo;" : "") + "</button>" : "<b>" + lab + "</b>") + "</li>";
  }
  function card(r, S, kind, open) {
    var d = r.d, extra = d.extra ? d.extra(S) : [], sub = d.sub ? S.sub() : null;
    var h = '<details class="card ' + kind + '"' + (open ? " open" : "") + "><summary><span class=\"cd\">" + esc(/x/.test(r.code) ? "6C4" : r.code) + "</span><b>" + esc(d.name) + (sub ? ": " + esc(sub.n.toLowerCase()) : "") + '</b><small>' + (kind === "met" ? "All " + r.req.length + " requirements met" : kind === "open" ? r.good + " of " + r.req.length + " met, " + r.unknown + " still to settle" : "Not met: " + esc(r.req.filter(function (x) { return x.v === false; })[0].t)) + "</small></summary>";
    if (extra.length && kind === "met") h += '<p class="ex"><b>Add:</b> ' + extra.map(function (c) { return esc(c + " " + (XN[c] || "")); }).join("; ") + "</p>";
    h += '<ul class="req">' + r.req.map(function (x) { return reqHtml(x, S); }).join("") + "</ul>";
    if (d.judge) h += '<div class="judge"><b>You decide</b>' + d.judge.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") + "</div>";
    (d.note ? d.note(S) : []).filter(Boolean).forEach(function (t) { h += '<p class="note">' + esc(t) + "</p>"; });
    if (d.sep) h += '<div class="sep"><b>What else it could be</b>' + d.sep.map(function (s) { return '<button type="button" data-go="' + s[1] + '"><span>' + esc(s[0]) + "</span><em>" + esc(Q[s[1]].q.replace(/[.?]$/, "")) + "?</em><small>" + esc(valText(s[1], S)) + "</small></button>"; }).join("") + "</div>";
    if (d.src) h += '<button type="button" class="src" data-src="' + esc(d.src) + '">Read the ICD-11 text</button>';
    return h + "</details>";
  }
  var XN = { "6A80.0": "prominent anxiety", "6A80.1": "panic attacks", "6A80.2": "persistent", "6A80.3": "melancholia", "6A80.4": "seasonal pattern", "6A80.5": "rapid cycling", "6E20": "pregnancy or after childbirth, no psychosis", "6E21": "pregnancy or after childbirth, with psychosis", "6D86.0": "psychotic symptoms", "6D86.1": "mood symptoms", "6D86.2": "anxiety symptoms", "6D86.3": "apathy", "6D86.4": "agitation or aggression", "6D86.5": "disinhibition", "6D86.6": "wandering" };
  function alertHtml(l) { return l.map(function (a) { return '<div class="al' + (a.hi ? "" : " lo") + '"><b>' + esc(a.t) + "</b><p>" + esc(a.x) + "</p></div>"; }).join(""); }
  function unasked(S) { var n = []; ["safety", "causes", "screen"].forEach(function (pid) { DXQ.PAGES.filter(function (p) { return p.id === pid; })[0].items.forEach(function (q) { if (q.id && shown(q, S) && S.v(q.id) === undefined) n.push(q); }); }); return n; }
  function nextQ(r, S) {   // the questions that settle the most open diagnoses
    var c = {}; r.open.forEach(function (o, i) { o.req.forEach(function (x) { if (x.v === null) x.q.forEach(function (q) { if (S.v(q) === undefined && shown(Q[q], S)) c[q] = (c[q] || 0) + 1 / (1 + i); }); }); });
    return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 4);
  }
  function resultHtml(S) {
    var r = DX.run(cur.a), h = "<h1>Where it points</h1>", ua = unasked(r.S), young = cur.a.age && +cur.a.age < 18;
    h += alertHtml(r.alerts);
    if (young) h += '<div class="al lo"><b>Under 18</b><p>These rules are written for adults. Several disorders look different in children, and childhood disorders aren\'t covered yet.</p></div>';
    if (r.hold) h += '<p class="tip">Everything below except delirium is on hold until the confusion clears.</p>';
    if (r.met.length) h += '<h2>Provisional diagnosis</h2><p class="hint">All requirements that can be checked here are met. Go through the "You decide" points before you write it down.</p>' + r.met.map(function (x, i) { return card(x, S, "met", i === 0); }).join("");
    else h += '<div class="none"><b>' + (r.open.length ? "Not enough information yet" : ua.length > 8 ? "Too little asked to say anything" : "No disorder in this version fits") + "</b><p>" + (r.open.length ? "Something may fit, but requirements are still open. The questions below settle the most." : ua.length > 8 ? "Go through Safety, Causes and the Quick screen first." : "That can be a real answer. Also check the list of what isn't covered, at the bottom.") + "</p></div>";
    var nq = nextQ(r, r.S); if (nq.length) h += '<h2>Ask this next</h2><div class="next">' + nq.map(function (q) { return '<button type="button" data-go="' + q + '">' + esc(Q[q].q) + "<span>&rsaquo;</span></button>"; }).join("") + "</div>";
    if (r.normal.length) h += "<h2>Normal, or not a disorder</h2>" + r.normal.map(function (n) { return '<div class="norm"><b>' + (n.code ? '<span class="cd">' + n.code + "</span>" : "") + esc(n.name) + "</b><p>" + esc(n.why) + "</p>" + (n.src ? '<button type="button" class="src" data-src="' + esc(n.src) + '">Read the ICD-11 text</button>' : "") + "</div>"; }).join("");
    if (r.open.length) h += "<h2>Still possible</h2>" + r.open.map(function (x) { return card(x, S, "open"); }).join("");
    if (r.miss.length) h += '<h2>One requirement not met</h2><p class="hint">Useful for your differentials. Check that answer once more.</p>' + r.miss.map(function (x) { return card(x, S, "miss"); }).join("");
    if (r.med.length) h += "<h2>Medical points to follow up</h2><ul class=\"plain\">" + r.med.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") + "</ul>";
    if (r.out.length) h += '<details class="more"><summary>Considered and not met (' + r.out.length + ")</summary>" + r.out.map(function (x) { return "<p><b>" + esc(x.d.name) + "</b> " + esc(x.req.filter(function (y) { return y.v === false; }).map(function (y) { return y.t; }).join("; ")) + "</p>"; }).join("") + "</details>";
    if (ua.length) h += '<details class="more"><summary>Not asked yet in Safety, Causes and Quick screen (' + ua.length + ')</summary><div class="next">' + ua.map(function (q) { return '<button type="button" data-go="' + q.id + '">' + esc(q.q) + "<span>&rsaquo;</span></button>"; }).join("") + "</div></details>";
    h += '<h2>Summary</h2><p class="hint">Copy it into your workup and edit it there.</p><pre id="sum">' + esc(summary(r)) + '</pre><button type="button" class="big" id="copy">Copy the summary</button>' + notYet();
    return h + '<p class="fine">Fixed ICD-11 rules, no AI. This guides your thinking. The provisional diagnosis still needs your interview, MSE and supervisor.</p>';
  }
  function notYet() { return '<details class="more"><summary>Not covered in this version</summary><p>These are not ruled out just because the app doesn\'t mention them.</p><ul class="plain">' + NOTYET.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></details>"; }
  function summary(r) {
    var S = r.S, L = [], low = function (t) { return t.charAt(0).toLowerCase() + t.slice(1); };
    var ln = function (h, t) { if (t) L.push(h + ": " + t); };
    ln("Case", cur.code); ln("Age", cur.a.age); ln("History from", cur.a.inf); if (cur.a.cc && cur.a.cc.length) ln("Presenting complaints", valText("cc", S)); if (cur.a.obs && cur.a.obs.length) ln("Observed", valText("obs", S));
    L.push(""); ln("Risk and safety", r.alerts.map(function (a) { return a.t; }).join("; ") || (["si", "hv", "dl_att"].every(function (q) { return S.v(q) === "n"; }) ? "No suicidal ideas, risk to others or confusion reported" : "Not fully asked"));
    ln("Medical cause", valText("mc", S)); ln("Substances", valText("s_use", S)); L.push("");
    DXQ.PAGES.forEach(function (p) {
      if (["safety", "causes", "complaint"].indexOf(p.id) >= 0 || (p.when && !p.when(S))) return;
      var y = [], n = [], u = [], c = [];
      p.items.forEach(function (q) { if (!q.id || !shown(q, S)) return; var v = S.v(q.id); if (v === undefined) return; if (q.t !== "yn") { if (v.length && v !== "u") c.push(q.q.replace(/[.?:]$/, "") + ": " + low(valText(q.id, S))); } else (v === "y" ? y : v === "n" ? n : u).push(low(q.q)); });
      if (p.id === "screen") n = n.length ? [n.length + " other areas screened negative"] : [];
      if (y.length + n.length + u.length + c.length === 0) return;
      L.push(p.title.toUpperCase()); if (y.length) L.push("Present: " + y.join("; ")); if (c.length) L.push(c.join("\n")); if (n.length) L.push((p.id === "screen" ? "" : "Absent: ") + n.join("; ")); if (u.length) L.push("Unclear: " + u.join("; ")); L.push("");
    });
    var nm = function (x) { var s = x.d.sub ? S.sub() : null; return x.d.name + (s ? ", " + s.n.toLowerCase() : "") + (/x/.test(x.code) ? "" : " (" + [x.code].concat(x.d.extra ? x.d.extra(S) : []).join(", ") + ")"); };
    L.push("PROVISIONAL DIAGNOSIS (ICD-11)" + (r.hold ? ", others on hold until delirium clears" : "")); L.push(r.met.length ? r.met.map(function (x) { return "- " + nm(x); }).join("\n") : "- Not enough to say yet");
    if (r.normal.length) L.push(r.normal.map(function (x) { return "- " + x.name + (x.code ? " (" + x.code + ")" : ""); }).join("\n"));
    if (r.open.length || r.miss.length) { L.push("", "DIFFERENTIALS"); r.open.slice(0, 6).forEach(function (x) { L.push("- " + x.d.name + ": still to settle: " + x.req.filter(function (y) { return y.v === null; }).map(function (y) { return low(y.t); }).join("; ")); }); r.miss.slice(0, 6).forEach(function (x) { L.push("- " + x.d.name + ": not met: " + low(x.req.filter(function (y) { return y.v === false; })[0].t)); }); }
    var j = []; r.met.forEach(function (x) { (x.d.judge || []).forEach(function (t) { if (j.indexOf(t) < 0) j.push(t); }); }); if (j.length) L.push("", "FOR CLINICAL JUDGEMENT", j.map(function (t) { return "- " + t; }).join("\n"));
    if (r.med.length) L.push("", "MEDICAL FOLLOW-UP", r.med.map(function (t) { return "- " + t; }).join("\n"));
    L.push("", "Provisional. To be confirmed with the supervisor.");
    return L.join("\n").replace(/\n{3,}/g, "\n\n");
  }

  /* ---------- WHO's text ---------- */
  function srcHtml(t) {
    var s = DXSRC[t], h = "", sec = "", B = { C: ["bc", "Criteria"], D: ["bd", "Duration"], S: ["bs", "Specifiers"], H: ["bh", "How it shows up"], X: ["bxx", "Differentials"], M: ["bm", "In simple words"] };
    s.b.forEach(function (l) {
      var k = l[0] === "-" ? "C" : l[0].charAt(0); if (k !== sec) { h += (sec ? "</div>" : "") + '<div class="bx ' + B[k][0] + '"><h4>' + B[k][1] + "</h4>"; sec = k; }
      h += l[0] === "C#" ? "<h5>" + l[1] + "</h5>" : l[0] === "S|" || l[0] === "X|" ? "<p><b>" + l[1] + "</b> " + l[2] + "</p>" : '<p' + (l[0] === "-" ? ' class="li"' : "") + ">" + l[1] + (l[0] === "H+" ? " <em>General knowledge, not from WHO</em>" : "") + "</p>";
    });
    return h + '</div><p class="fine">Shortened from WHO\'s ICD-11 diagnostic manual (CDDR, 2024). Words in bold in the criteria are WHO\'s own.</p>';
  }
  function openSrc(t) { $("sht").textContent = t + (DXSRC[t].c && !/no own/.test(DXSRC[t].c) ? " (" + DXSRC[t].c + ")" : ""); $("shb").innerHTML = srcHtml(t); $("sheet").hidden = false; $("shb").scrollTop = 0; document.documentElement.classList.add("lock"); $("shx").focus(); }
  function closeSrc() { $("sheet").hidden = true; document.documentElement.classList.remove("lock"); }

  /* ---------- screens ---------- */
  function home() {
    var h = '<h1 class="big1">ICD-11 Diagnosis</h1><p class="lead">Answer what you know. It asks what\'s needed next and shows which ICD-11 requirements are met, not met or still open.</p><button type="button" class="big" id="new">New case</button>';
    if (cases.length) h += "<h2>Your cases</h2>" + cases.slice().sort(function (a, b) { return b.t - a.t; }).map(function (c) { var r = DX.run(c.a); return '<div class="cs"><button type="button" data-open="' + c.id + '"><b>' + esc(c.code || "No code") + "</b><span>" + esc(r.met.length ? r.met.map(function (x) { return x.d.name; }).join(", ") : "Not settled yet") + "</span><small>" + ago(c.t) + '</small></button><button type="button" class="del" data-del="' + c.id + '" aria-label="Delete ' + esc(c.code || "case") + '">Delete</button></div>'; }).join("");
    h += '<h2>What it covers</h2><div class="cov">' + [["Psychosis"], ["Mood"], ["Anxiety"], ["OCD and related"], ["Trauma and stress"], ["Substance use"], ["Cognitive", "Delirium, dementia and memory"], ["Body", "Body symptoms"], ["Medical cause", "Medical causes"]].map(function (a) {
      return "<details><summary>" + (a[1] || a[0]) + "</summary><p>" + DX.list.filter(function (d) { return d.area === a[0]; }).map(function (d) { return esc(d.name); }).join(", ") + "</p></details>";
    }).join("") + "</div>" + notYet();
    return h + '<p class="fine">Works with no internet. Cases stay on this device only, so clearing the app\'s data deletes them. Fixed ICD-11 rules, no AI. It guides your thinking, and the diagnosis still needs your interview, MSE and supervisor.</p>';
  }
  function ageWarn() { var e = $("agew"); if (e) e.innerHTML = cur.a.age && +cur.a.age < 18 ? '<div class="al lo"><b>Under 18</b><p>This version is built for adults. Use it only to organise your thinking, and check with your supervisor.</p></div>' : ""; }
  function render(keep) {
    var y = window.scrollY, S = cur ? DX.State(cur.a) : null, ps = cur ? pages(S) : [], i = ps.map(function (p) { return p.id; }).indexOf(at);
    if (cur && i < 0) { at = "result"; i = ps.length - 1; }
    $("back").hidden = !cur; $("ttl").textContent = cur ? cur.code || "New case" : "ICD-11 Diagnosis"; $("where").textContent = cur ? i + 1 + " of " + ps.length : "";
    $("bar").innerHTML = cur ? ps.map(function (p, n) { return '<button type="button" data-page="' + p.id + '" aria-label="' + esc(p.title) + '" class="' + (n === i ? "on" : n < i ? "done" : "") + '"></button>'; }).join("") : "";
    var top = !cur ? home() : at === "result" ? resultHtml(S) : (at !== "about" ? alertHtml(DX.run(cur.a).alerts.filter(function (a) { return at === "safety" || (at === "dep" && S.v("d_death") === "y" && /suicid/i.test(a.t)); })) : "") + pageHtml(ps[i], S);
    main.innerHTML = top; $("foot").hidden = !cur;
    if (cur) $("foot").innerHTML = '<div class="w">' + (at === "result" ? '<button type="button" class="ghost" data-page="' + ps[i - 1].id + '">Back to questions</button><button type="button" id="done">Save and close</button>' : (i > 0 ? '<button type="button" class="ghost" data-page="' + ps[i - 1].id + '">Back</button>' : "") + (i < ps.length - 2 && i > 1 ? '<button type="button" class="ghost" data-page="result">Results</button>' : "") + '<button type="button" data-page="' + ps[i + 1].id + '">Next</button>') + "</div>";
    if (at === "about") ageWarn();
    if (focusQ && $("q-" + focusQ)) { $("q-" + focusQ).scrollIntoView({ block: "center" }); focusQ = null; } else window.scrollTo(0, keep ? y : 0);
  }
  function go(p) { at = p; if (cur) save(); render(); push(); }
  function push() { history.pushState({ c: cur && cur.id, p: at }, ""); }
  function goQ(id) { focusQ = id; at = Q[id].page; var S = DX.State(cur.a), p = DXQ.PAGES.filter(function (x) { return x.id === at; })[0]; if ((p.when && !p.when(S)) || !shown(Q[id], S)) { focusQ = null; for (var k in PG) if (k === at) { at = "screen"; focusQ = PG[k]; } if (!focusQ) { at = "causes"; } } save(); render(); push(); }
  /* a question on a closed page: go to the screen line that opens it */
  var PG = { dep: "d_mood", man: "m_mood", chr: "ch_2y", psy: "p_del", odd: "z_gate", cat: "p_del", anx: "w_gate", ocd: "oc_obs", str: "t_ev", bod: "b_gate", mix: "d_mood", mem: "n_gate" };
  function setA(id, v) {
    var q = Q[id], a = cur.a;
    if (q.t === "multi") { var l = (a[id] || []).slice(), i = l.indexOf(v), none = v === "none" || (id === "obs" && Q.obs.o[Q.obs.o.length - 1][0] === v); if (i >= 0) l.splice(i, 1); else l = none ? [v] : l.filter(function (k) { return k !== "none" && !(id === "obs" && k === Q.obs.o[Q.obs.o.length - 1][0]); }).concat(v); if (l.length) a[id] = l; else delete a[id]; if (id === "s_use" && l.indexOf(a.s_main) < 0 && a.s_main !== "multi") delete a.s_main; }
    else if (a[id] === v) delete a[id]; else a[id] = v;
    save();
  }
  function copy(t) {
    function old() { var e = document.createElement("textarea"); e.value = t; e.style.position = "fixed"; e.style.opacity = "0"; document.body.appendChild(e); e.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (x) { ok = false; } e.remove(); toast(ok ? "Copied" : "Couldn't copy. Press and hold the text to select it."); }
    if (window.Native && Native.copy) { Native.copy(t); toast("Copied"); } else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast("Copied"); }, old); else old();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) { if (e.target.id === "sheet") closeSrc(); return; } var d = b.dataset;
    if (b.id === "new") { cur = { id: "c" + Date.now(), code: "", t: Date.now(), a: {} }; cases.push(cur); go("about"); }
    else if (d.open) { cur = cases.filter(function (c) { return c.id === d.open; })[0]; go("result"); }
    else if (d.del) { if (d.sure) { cases = cases.filter(function (c) { return c.id !== d.del; }); save(); render(true); } else { d.sure = 1; b.textContent = "Tap again"; b.classList.add("sure"); setTimeout(function () { if (b.isConnected) { delete d.sure; b.textContent = "Delete"; b.classList.remove("sure"); } }, 3000); } }
    else if (d.inf) { cur.a.inf = cur.a.inf === d.inf ? undefined : d.inf; save(); render(true); }
    else if (d.page) go(d.page); else if (d.go) goQ(d.go); else if (d.src) openSrc(d.src);
    else if (b.id === "shx") closeSrc(); else if (b.id === "copy") copy($("sum").textContent); else if (b.id === "back" || b.id === "done") { leave(); }
    else if (d.v) { var s = b.closest(".q"); setA(s.dataset.q, d.v); render(true); }
  });
  function leave() { if (cur && !cur.code && Object.keys(cur.a).length === 0) cases = cases.filter(function (c) { return c !== cur; }); save(); cur = null; at = "home"; render(); push(); }
  document.addEventListener("input", function (e) { if (e.target.id === "f-code") { cur.code = e.target.value.trim(); $("ttl").textContent = cur.code || "New case"; save(); } if (e.target.id === "f-age") { if (e.target.value) cur.a.age = e.target.value; else delete cur.a.age; ageWarn(); save(); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("sheet").hidden) closeSrc(); });
  window.addEventListener("popstate", function (e) { if (!$("sheet").hidden) { closeSrc(); push(); return; } var s = e.state || {}; cur = cases.filter(function (c) { return c.id === s.c; })[0] || null; at = cur ? s.p : "home"; render(); });
  /* the Android back button */
  window.nlBack = function () { if (!$("sheet").hidden) { closeSrc(); return true; } if (!cur) return false; var ps = pages(DX.State(cur.a)), i = ps.map(function (p) { return p.id; }).indexOf(at); if (i > 0 && at !== "result") { at = ps[i - 1].id; render(); } else leave(); return true; };
  history.replaceState({ c: null, p: "home" }, ""); render();
  if ("serviceWorker" in navigator && !window.Native) window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
})();
