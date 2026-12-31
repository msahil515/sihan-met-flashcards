// Day or Night, for every map. Day unless Night was picked.
(function () {
  "use strict";
  var h = document.documentElement, b = document.getElementById("dm"), t = document.querySelector('meta[name="theme-color"]');
  function show() { var day = h.dataset.mode !== "night"; b.innerHTML = day ? "<i>\u263E</i><b>Night</b>" : "<i>\u2600\uFE0E</i><b>Day</b>"; b.setAttribute("aria-label", day ? "Switch to night mode" : "Switch to day mode"); t.content = day ? "#ffffff" : "#000000"; if (window.Native) Native.theme(!day); }
  b.onclick = function () { h.dataset.mode = h.dataset.mode === "night" ? "day" : "night"; try { localStorage.setItem("icdmap-mode", h.dataset.mode); } catch (e) {} show(); };
  addEventListener("pageshow", function () { try { h.dataset.mode = localStorage.getItem("icdmap-mode") || "day"; } catch (e) {} show(); });
  show();
  // WHO's full text: a jump button opens its section and goes there, stopping under the bar
  document.addEventListener("click", function (e) {
    var j = e.target.closest("[data-j]"); if (!j) return;
    var s = document.getElementById(j.dataset.j); if (s.tagName === "DETAILS") s.open = true;
    s.style.scrollMarginTop = (j.closest(".top") || j.parentNode).offsetHeight + "px"; s.scrollIntoView();
  });
  if (window.Native) window.nlBack = function () { history.back(); return true; };  // the ICD-11 app's back button
})();
