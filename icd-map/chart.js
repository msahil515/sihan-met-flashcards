// the group pages: branches from the group's picture to each type, and the lists that open under a type
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg", wide = matchMedia("(min-width: 760px)");
  function shown() { return [].find.call(document.querySelectorAll(".vw"), function (v) { return v.offsetHeight; }); }
  function draw() {
    var v = shown(), m = v && v.querySelector(".mm"); if (!m) return;
    var s = m.querySelector(".br"), o = m.getBoundingClientRect(), h = m.querySelector(".hub").getBoundingClientRect(), hp = m.querySelector(".hub .pic").getBoundingClientRect(), n = 0;
    s.textContent = "";
    m.querySelectorAll(".nb .pic").forEach(function (p) {
      var r = p.getBoundingClientRect(), y = r.top + r.height / 2 - o.top, d, l = document.createElementNS(NS, "path"), left = r.left < h.left;
      if (wide.matches) {
        var x0 = (left ? hp.left + 14 : hp.right - 14) - o.left, y0 = hp.top + hp.height / 2 - o.top, x1 = (left ? r.right - 6 : r.left + 6) - o.left, k = (x1 - x0) / 2;
        d = "M" + x0 + " " + y0 + "C" + (x0 + k) + " " + y0 + " " + (x1 - k) + " " + y + " " + x1 + " " + y;
      } else { d = "M14 " + (h.bottom - o.top - 20) + "V" + (y - 22) + "q0 22 22 22h" + Math.max(0, r.left - o.left - 32); }
      l.setAttribute("d", d); s.appendChild(l); n++;
    });
  }
  function flip(b, on) { b.setAttribute("aria-expanded", on); b.nextElementSibling.hidden = !on; }
  function label(v) { var a = v.querySelector(".all"); if (a) a.textContent = v.querySelector('.nb[aria-expanded="false"]') ? "Open all the lists" : "Close the lists"; }
  document.getElementById("chart").addEventListener("click", function (e) {
    var b = e.target.closest(".nb"), a = e.target.closest(".all"), v = e.target.closest(".vw");
    if (b) flip(b, b.getAttribute("aria-expanded") !== "true");
    else if (a) { var on = !!v.querySelector('.nb[aria-expanded="false"]'); v.querySelectorAll(".nb").forEach(function (x) { flip(x, on); }); }
    else return;
    label(v); draw();
  });
  var ro = new ResizeObserver(draw); document.querySelectorAll(".mm").forEach(function (m) { ro.observe(m); });
  addEventListener("hashchange", function () { scrollTo(0, 0); draw(); }); addEventListener("pageshow", draw); if (document.fonts) document.fonts.ready.then(draw);
  // inside another app: a way back to it
  var out = document.getElementById("out"), host = parent !== window && parent.MAPS_HOME;
  if (window.Native || host) { out.hidden = false; out.onclick = function (e) { e.preventDefault(); if (host) parent.location.hash = host; else location.href = "../index.html"; }; }
  if ("serviceWorker" in navigator && !window.Native) navigator.serviceWorker.register("sw.js");
})();
