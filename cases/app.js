/* ICD-11 Cases. Answers are saved on this device after every case, so a round can be left at any point.
   A case got wrong comes back after 1 day, then 3, then 7; right each time and it's done. Wrong again starts it over. */
(function () {
  "use strict";
  var KEY = "icdcases", ROUND = 8, GAPS = [1, 3, 7], $ = function (i) { return document.getElementById(i); }, main = $("main");
  var S = {}; try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}   // id: { s: step in GAPS, d: day it's due } while it's coming back, or { ok: 1 }
  var byId = {}; CASES.forEach(function (c) { byId[c[0]] = c; });
  var round = null, next = null, backTo = null;   // round = { ids, i, wrong: [ids] }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function day() { var d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }   // the local calendar day
  function isDue(id) { return S[id] && !S[id].ok && S[id].d <= day(); }
  function due() { return CASES.map(function (c) { return c[0]; }).filter(isDue).sort(function (a, b) { return S[a].d - S[b].d; }); }
  function fresh() { return CASES.map(function (c) { return c[0]; }).filter(function (id) { return !S[id]; }); }
  function inStep(s, k) { return CASES.map(function (c) { return c[0]; }).filter(function (id) { return id.indexOf(s + "-" + (k ? k + "-" : "")) === 0; }); }
  function seen(ids) { return ids.filter(function (id) { return S[id]; }).length; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function nm(l, k) { return l.filter(function (x) { return x[0] === k; })[0][1]; }
  function say(t) { return t.replace(/\{([^|}]+)\|([^}]+)\}/g, '<span class="t">$1</span> <span class="pl">($2)</span>'); }
  function name(o) { return D[o] ? D[o][0] : o; }
  function low(t) { return t[0].toLowerCase() + t.slice(1); }
  function n(x, one) { return x + " " + one + (x === 1 ? "" : "s"); }

  function show(html, title, where, frac, go, fn, back) {
    main.innerHTML = html; $("ttl").textContent = title; $("where").textContent = where; $("bar").style.width = frac * 100 + "%";
    $("back").hidden = !back; backTo = back; $("foot").hidden = !go; $("go").textContent = go || ""; next = fn; scrollTo(0, 0); main.focus({ preventScroll: true });
  }
  function home() {
    round = null;
    var d = due().length, f = fresh().length, h = '<h1>Learn ICD-11 by cases</h1><p class="lead">Read a short story, pick the answer, see what decides it. ' + ROUND + " cases, about 5 minutes. Stop anytime.</p>";
    if (d) h += '<p class="dec">' + n(d, "case") + " to go over again today</p>";
    h += "<h2>Topics</h2>" + SETS.map(function (s) {
      var all = inStep(s[0]);
      return '<details class="set" data-set="' + s[0] + '"><summary>' + s[1] + "<span>" + seen(all) + " of " + all.length + "</span></summary>" + STEPS.map(function (k) {
        var ids = inStep(s[0], k[0]), g = seen(ids);
        return '<button type="button" class="step' + (g === ids.length ? " all" : "") + '" data-step="' + s[0] + "-" + k[0] + '">' + k[1] + "<span>" + g + " of " + ids.length + "</span></button>";
      }).join("") + "</details>";
    }).join("");
    h += '<h2>Lookalikes, side by side</h2><div class="list">' + Object.keys(VS).map(function (k) { return '<button type="button" class="step" data-vs="' + k + '">' + D[VS[k][0]][0] + " or " + low(D[VS[k][1]][0]) + "</button>"; }).join("") + "</div>";
    h += '<p class="fine">In the answers, bold words are straight from ICD-11, copied exactly. The brackets after them are our plain meaning. Drugs and medical causes are ruled out unless the story says so. All the patients are made up. Your answers stay on this device.</p>';
    show(h, "ICD-11 Cases", "", 0, d || f ? "Start a round" : "Go over some again", function () { start(null); }, null);
  }
  function start(ids) {
    if (!ids) { ids = due().concat(fresh()).slice(0, ROUND); if (!ids.length) ids = shuffle(Object.keys(byId)).slice(0, ROUND); }
    round = { ids: ids, i: 0, wrong: [] }; ask();
  }
  function ask() {
    var id = round.ids[round.i], c = byId[id], p = id.split("-");
    var h = '<p class="kind">' + nm(SETS, p[0]) + ": " + nm(STEPS, p[1]).toLowerCase() + (isDue(id) ? ", again" : "") + '</p><p class="story">' + c[1] + '</p><p class="ask">' + (c[2] || "What's the diagnosis?") + '</p><div id="ops">' +
      shuffle([0, 1, 2]).map(function (o) { return '<button type="button" class="op" data-o="' + o + '"><b>' + name(c[3][o][0]) + "</b></button>"; }).join("") + "</div>";
    show(h, "ICD-11 Cases", round.i + 1 + " of " + round.ids.length, round.i / round.ids.length, "", null, home);
  }
  function mark(id, right) {
    var s = S[id];
    if (!right) { S[id] = { s: 0, d: day() + GAPS[0] }; round.wrong.push(id); }
    else if (!s) S[id] = { ok: 1 };
    else if (isDue(id)) S[id] = s.s + 1 < GAPS.length ? { s: s.s + 1, d: day() + GAPS[s.s + 1] } : { ok: 1 };
    save();
  }
  function answer(o) {
    var id = round.ids[round.i], c = byId[id], box = $("ops"), bs = [].slice.call(box.children);
    mark(id, o === 0);
    bs.sort(function (a, b) { return a.dataset.o - b.dataset.o; }).forEach(function (b) {   // the right one first, then why not the others
      var k = +b.dataset.o, x = c[3][k], d = D[x[0]];
      b.disabled = true; if (!k) b.classList.add("right"); else if (k === o) b.classList.add("pick");
      b.innerHTML = (!k ? "<em>" + (o ? "The answer" : "Right") + "</em>" : k === o ? "<em>You picked this</em>" : "") + "<b>" + name(x[0]) + "</b>" + (d ? "<small>" + d[1] + ", " + d[2] + "</small>" : "") + "<p>" + say(x[1]) + "</p>";
      box.appendChild(b);
    });
    if (c[4]) box.insertAdjacentHTML("beforeend", '<button type="button" class="link" data-vs="' + c[4] + '">See ' + D[VS[c[4]][0]][0] + " and " + low(D[VS[c[4]][1]][0]) + " side by side</button>");
    footNext(); $("bar").style.width = (round.i + 1) / round.ids.length * 100 + "%";
    scrollTo(0, 0);
  }
  function footNext() {
    var last = round.i + 1 === round.ids.length;
    $("foot").hidden = false; $("go").textContent = last ? "Finish" : "Next case"; next = function () { round.i++; last ? done() : ask(); };
  }
  function done() {
    var w = round.wrong, t = round.ids.length, left = due().length + fresh().length;
    var h = "<h1>" + (t - w.length) + " of " + t + " right</h1>" + (w.length ? '<p class="lead">' + (w.length === 1 ? "This one comes" : "These come") + ' back tomorrow.</p><h2>What decides it</h2><div class="list">' + w.map(function (id) {
      var r = byId[id][3][0]; return '<div class="miss"><b>' + name(r[0]) + "</b><p>" + say(r[1]) + "</p></div>";
    }).join("") + "</div>" : '<p class="lead">Nothing from this round needs to come back.</p>');
    round = null; show(h, "Round done", "", 1, left ? "Another round" : "Back to topics", left ? function () { start(null); } : home, home);
  }
  function versus(k) {
    var v = VS[k], a = D[v[0]], b = D[v[1]], held = round && { r: round, nodes: [].slice.call(main.childNodes), y: scrollY, w: $("where").textContent, f: (round.i + 1) / round.ids.length };
    var h = "<h1>Side by side</h1>" + '<p class="dec"><small>What decides it</small>' + v[2] + '</p><div class="vs">' + [a, b].map(function (x) { return '<div class="hd">' + x[0] + "<small>" + x[1] + ", " + x[2] + "</small></div>"; }).join("") +
      v[3].map(function (r) { return '<div class="rw">' + r[0] + "</div><div>" + r[1] + "</div><div>" + r[2] + "</div>"; }).join("") + "</div>";
    var ret = held ? function () { show("", "ICD-11 Cases", held.w, held.f, " ", null, home); held.nodes.forEach(function (x) { main.appendChild(x); }); footNext(); scrollTo(0, held.y); } : home;
    show(h, "Lookalikes", "", 0, held ? "Back to the case" : "Back to topics", ret, ret);
  }
  main.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || b.disabled) return;
    if (b.dataset.o) answer(+b.dataset.o); else if (b.dataset.vs) versus(b.dataset.vs); else if (b.dataset.step) start(inStep.apply(null, b.dataset.step.split("-")));
  });
  $("go").onclick = function () { next(); }; $("back").onclick = function () { backTo(); };
  // the phone's back button does what the arrow does
  history.pushState(1, ""); addEventListener("popstate", function () { if (backTo) { backTo(); history.pushState(1, ""); } else history.back(); });
  home();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
})();
