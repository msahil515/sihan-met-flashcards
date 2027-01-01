(function () {
  "use strict";
  var M = window.MAP, PTS = M.pts, $ = function (i) { return document.getElementById(i); }, at = 0, sh = $("sh"), full = $("full"), KEY = "icdmap-" + M.id, seen = [],
    wide = matchMedia("(min-width: 960px) and (orientation: landscape)");  // tablet on its side: map left, WHO's words always open on the right
  try { seen = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
  var box = function (k) { return document.querySelector('[data-k="' + k + '"]'); };
  // a line of the criteria sheet opens the same words as its box
  var mark = function (k, c) { document.querySelectorAll('[data-k="' + k + '"], [data-go="' + k + '"]').forEach(function (x) { x.classList.add(c); }); };
  seen.forEach(function (k) { if (box(k)) box(k).classList.add("seen"); });
  function draw(i) {
    var p = PTS[i]; at = i; $("who").innerHTML = p.who; $("mean").innerHTML = p.plain; $("n").textContent = i + 1 + " of " + PTS.length;
    $("prev").disabled = !i; $("prev").style.opacity = i ? 1 : .35; $("next").textContent = i + 1 < PTS.length ? "Next" : wide.matches ? "Start again" : "Done";
    document.querySelectorAll(".cur").forEach(function (b) { b.classList.remove("cur"); }); mark(p.k, "cur"); $("body").scrollTop = 0; sh.classList.remove("sw"); void sh.offsetWidth; sh.classList.add("sw");
    box(p.k).classList.add("seen"); if (seen.indexOf(p.k) < 0) { seen.push(p.k); try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) {} }
  }
  // Full details shows WHO's lists under every box; Big picture hides them
  var vz = document.querySelectorAll(".vz button");
  function size(v) { if (v) document.documentElement.dataset.big = 1; else delete document.documentElement.dataset.big; vz.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.v === v); }); }
  vz.forEach(function (b) { b.onclick = function () { size(b.dataset.v); try { localStorage.setItem("icdmap-big", b.dataset.v); } catch (e) {} }; }); size(document.documentElement.dataset.big ? "1" : "");
  // each open panel is one step in the phone's back button
  function open(d) { d.showModal(); history.pushState(d.id, ""); }
  addEventListener("popstate", function () { if (full.open) full.close(); else if (sh.open && !wide.matches) { sh.close(); document.querySelectorAll(".cur").forEach(function (b) { b.classList.remove("cur"); }); } });
  function shut() { history.back(); }
  [sh, full].forEach(function (d) { d.addEventListener("cancel", function (e) { e.preventDefault(); shut(); }); });
  sh.addEventListener("click", function (e) { if (e.target === sh) shut(); });
  $("map").addEventListener("click", function (e) { var b = e.target.closest("[data-k], [data-go]"); if (!b) return; var k = b.dataset.k || b.dataset.go; draw(PTS.findIndex(function (p) { return p.k === k; })); if (!wide.matches) open(sh); $("body").focus({ preventScroll: true }); });
  $("next").onclick = function () { if (at + 1 < PTS.length) draw(at + 1); else if (wide.matches) draw(0); else shut(); }; $("prev").onclick = function () { draw(at - 1); };
  $("shut").onclick = $("fshut").onclick = shut; $("all").onclick = $("more").onclick = function () { open(full); };

  function lay() {
    if (sh.open) sh.close();
    if (history.state === "sh") history.back();
    if (wide.matches) { draw(at); sh.show(); document.activeElement.blur(); }
  }
  wide.addEventListener("change", lay); if (wide.matches) lay();

  // audio: the whole file is fetched once and kept, so it plays with no internet after the first time
  var A = M.au, au, cur = -1, RATES = [1, 1.25, 1.5, .8], r = 0;
  if ("serviceWorker" in navigator && !window.Native) navigator.serviceWorker.register("sw.js");
  if (!A || window.Native) return;  // the ICD-11 app has no internet permission: no audio there
  $("hear").hidden = false;
  var mmss = function (s) { s = Math.floor(s); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); };
  function load() {
    $("now").textContent = "Getting the audio (" + A.mb + " MB)";
    return caches.open("icdmap-audio").then(function (c) { return c.match(A.f).then(function (x) { return x || fetch(A.f).then(function (y) { if (!y.ok) throw 0; c.put(A.f, y.clone()); return y; }); }); }).then(function (x) { return x.blob(); }).then(function (b) {
      au = new Audio(URL.createObjectURL(b)); au.ontimeupdate = tick; au.onplay = au.onpause = function () { $("pp").textContent = au.paused ? "Play" : "Pause"; }; $("sk").max = Math.floor(A.s); tick();
    });
  }
  function tick() {
    var t = au.currentTime, i = 0; while (i + 1 < A.c.length && A.c[i + 1][0] <= t + .05) i++;
    $("sk").value = Math.floor(t); $("sk").setAttribute("aria-valuetext", mmss(t) + " of " + mmss(A.s));
    var c = A.c[i]; $("now").textContent = (c[2] ? "Simple words (ours)" : "WHO's words") + "  \u00b7  " + mmss(t) + " of " + mmss(A.s);
    if (i !== cur) { cur = i; document.querySelectorAll(".on").forEach(function (b) { b.classList.remove("on"); }); if (c[1]) { mark(c[1], "on"); var b = [].find.call(document.querySelectorAll('[data-k="' + c[1] + '"], [data-go="' + c[1] + '"]'), function (x) { return x.offsetParent; }) || box(c[1]); if (wide.matches) draw(PTS.findIndex(function (p) { return p.k === c[1]; })); b.scrollIntoView({ block: "nearest", behavior: "smooth" }); } }
  }
  function play() { return au.play(); }
  $("hear").onclick = function () {
    $("pl").hidden = false; document.body.classList.add("pl");
    if (au) return play();
    $("pp").disabled = true; load().then(function () { $("pp").disabled = false; return play(); }).catch(function (e) { $("pp").disabled = false; if (!au) $("now").textContent = "No internet, and this one isn't saved yet. Press Listen again when you're online."; });
  };
  $("pp").onclick = function () { if (!au) return $("hear").onclick(); if (au.paused) play(); else au.pause(); };
  $("b15").onclick = function () { if (au) au.currentTime = Math.max(0, au.currentTime - 15); };
  $("toP").onclick = function () { if (au) { au.currentTime = A.c.find(function (c) { return c[2]; })[0]; play(); } };
  $("spd").onclick = function () { if (!au) return; r = (r + 1) % RATES.length; au.playbackRate = RATES[r]; $("spd").textContent = RATES[r] + "x"; };
  $("sk").oninput = function () { if (au) au.currentTime = +$("sk").value; };
  $("px").onclick = function () { if (au) au.pause(); $("pl").hidden = true; document.body.classList.remove("pl"); document.querySelectorAll(".on").forEach(function (b) { b.classList.remove("on"); }); cur = -1; };
})();
