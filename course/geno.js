/* M.Clin.Psy app: the genogram maker (27 Dec 2026). He adds the family members, this draws them.
   Symbols and drawing rules are the ones on the Notes page (mclinpsy-workup, wk-geno): one row per generation, husband on
   the left, eldest child on the left, X = dead, double outline = patient, relationship lines on a second drawing.
   People are only ever added next to someone already there, so a family is a tree and the layout below can rely on that.
   Relatives who married are not joined twice: the marriage line is doubled and the relation written on it, as in Notes.
   Stays in this device's localStorage; the backup is a file he saves. main.js calls GENO.view(parts). */
(function () {
  "use strict";
  var KEY = "mclinpsy-geno-v1", NOTES = "/sihan-met-flashcards/notes-app/#/read/mclinpsy-workup?at=wk-geno";
  var FONT = "Arial, Roboto, sans-serif", R = 17, GAP = 24;
  var SEX = [["M", "Male"], ["F", "Female"], ["U", "Not known"]];
  var SHADE = [["", "None known"], ["psy", "Psychiatric illness"], ["alc", "Alcohol or drugs"], ["both", "Both of these"], ["oth", "Other: fits, ID, dementia, physical"]];
  var MAR = [["m", "Married"], ["u", "Living together, not married"], ["s", "Separated"], ["d", "Divorced"]];
  var REL = [["?", "Not asked yet"], ["", "Not related"], ["first cousins", "First cousins"], ["uncle and niece", "Uncle and niece"], ["blood relatives", "Related some other way"]];
  var LINES = [["close", "Close"], ["fused", "Too close (fused)"], ["distant", "Distant"], ["conf", "Conflict"], ["fconf", "Too close and in conflict"], ["cut", "Cut off, no contact"]];
  var LOST = { preg: "Pregnancy", misc: "Miscarriage", abort: "Abortion" };
  var G = null, sel = null, past = [], zoom = 0, msg = "";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function $(id) { return document.getElementById(id); }
  function ymd(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function nice(s) { return new Date(s + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.g)) return d; } catch (e) {}
    return { g: [] };
  }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } }
  function save() {
    var d = load(), i = d.g.findIndex(function (x) { return x.id === G.id; });
    G.u = Date.now();
    if (i < 0) d.g.push(G); else d.g[i] = G;
    if (!store(d)) alert("Couldn't save on this device. Is the storage full?");
  }

  /* ---------- the family: p = people by id, c = couples { id, a, b, t, y, rel, kids } ---------- */
  function person(g, sex, x) {
    var p = { id: "p" + (g.n = (g.n || 0) + 1), sex: sex };
    for (var k in x || {}) p[k] = x[k];
    return (g.p[p.id] = p);
  }
  function couple(g, a, b, x) {
    var c = { id: "c" + (g.n = (g.n || 0) + 1), a: a.id, b: b.id, t: "m", rel: "?", kids: [] };
    if (a.sex === "F" && b.sex !== "F" || b.sex === "M" && a.sex !== "M") { c.a = b.id; c.b = a.id; }
    for (var k in x || {}) c[k] = x[k];
    g.c.push(c);
    return c;
  }
  function parentsOf(g, id) { return g.c.filter(function (c) { return c.kids.indexOf(id) >= 0; })[0]; }
  function couplesOf(g, id) { return g.c.filter(function (c) { return c.a === id || c.b === id; }); }
  function other(c, id) { return c.a === id ? c.b : c.a; }
  function born(p) {
    if (p.k) return +p.y || null;
    if (p.dead) return p.dy && p.da !== "" && p.da != null ? p.dy - p.da : null;
    return p.age !== "" && p.age != null && !isNaN(p.age) ? new Date().getFullYear() - p.age : null;
  }
  /* put a child in its place by age, when the ages say where; the rest keep the order he added them in */
  function place(g, id) {
    var c = parentsOf(g, id), b = born(g.p[id]);
    if (!c || b == null) return;
    var sibs = c.kids.filter(function (k) { return k !== id; }), at = c.kids.indexOf(id), lo = 0, hi = sibs.length;
    sibs.forEach(function (k, i) { var x = born(g.p[k]); if (x != null && x < b) lo = i + 1; });
    for (var i = sibs.length - 1; i >= 0; i--) { var x = born(g.p[sibs[i]]); if (x != null && x > b) hi = i; }
    if (lo > hi) return;   // the ages already disagree with his order: leave it
    sibs.splice(Math.max(lo, Math.min(hi, at)), 0, id);
    c.kids = sibs;
  }
  function addParents(g, id) { return parentsOf(g, id) || couple(g, person(g, "M"), person(g, "F"), { kids: [id] }); }
  function addPartner(g, id) { var s = g.p[id].sex; return couple(g, g.p[id], person(g, s === "M" ? "F" : s === "F" ? "M" : "U")); }
  function addChild(g, c, sex, k) { var x = person(g, sex, k ? { k: k } : {}); c.kids.push(x.id); return x; }
  /* taking someone out takes their marriages out, then anyone who was only joined to the patient through them */
  function without(g, id) {
    var cs = g.c.filter(function (c) { return c.a !== id && c.b !== id; }), seen = {}, q = [g.pt];
    while (q.length) {
      var x = q.pop();
      if (seen[x] || x === id) continue;
      seen[x] = 1;
      cs.forEach(function (c) { var all = [c.a, c.b].concat(c.kids); if (all.indexOf(x) >= 0) q = q.concat(all); });
    }
    return Object.keys(g.p).filter(function (k) { return !seen[k]; });
  }
  function drop(g, ids) {
    var gone = function (x) { return ids.indexOf(x) >= 0; };
    g.c = g.c.filter(function (c) { return !gone(c.a) && !gone(c.b); });
    g.c.forEach(function (c) { c.kids = c.kids.filter(function (k) { return !gone(k); }); });
    g.r = g.r.filter(function (r) { return !gone(r.a) && !gone(r.b); });
    ids.forEach(function (k) { delete g.p[k]; });
  }
  function first(g, p) { return p.n || (p.id === g.pt ? "The patient" : p.k ? LOST[p.k] : relation(g, p.id)); }
  /* what to call someone with no initials yet: by how they're joined to the patient */
  function relation(g, id) {
    var p = g.p[id], pt = g.pt, sx = function (m, f, u) { return p.sex === "M" ? m : p.sex === "F" ? f : u; };
    var par = parentsOf(g, pt), up = function (x) { var c = parentsOf(g, x); return c ? [c.a, c.b] : []; };
    if (couplesOf(g, pt).some(function (c) { return other(c, pt) === id; })) return sx("Husband", "Wife", "Partner");
    if (couplesOf(g, pt).some(function (c) { return c.kids.indexOf(id) >= 0; })) return sx("Son", "Daughter", "Child");
    if (par) {
      if (par.a === id || par.b === id) return sx("Father", "Mother", "Parent");
      if (par.kids.indexOf(id) >= 0) return sx("Brother", "Sister", "Brother or sister");
      var side = [par.a, par.b].map(function (x) { return [x, g.p[x].sex === "M" ? "Father's" : g.p[x].sex === "F" ? "Mother's" : "Parent's"]; });
      for (var i = 0; i < 2; i++) {
        if (up(side[i][0]).indexOf(id) >= 0) return side[i][1] + sx(" father", " mother", " parent");
        var gp = parentsOf(g, side[i][0]);
        if (gp && gp.kids.indexOf(id) >= 0) return side[i][1] + sx(" brother", " sister", " brother or sister");
      }
    }
    var mine = parentsOf(g, id), cs = couplesOf(g, id), near = cs[0] && g.p[other(cs[0], id)];
    if (near && near.n) return sx("Husband of ", "Wife of ", "Partner of ") + near.n;
    if (mine && (g.p[mine.a].n || g.p[mine.b].n)) return sx("Son of ", "Daughter of ", "Child of ") + (g.p[mine.a].n || g.p[mine.b].n);
    return sx("Man", "Woman", "Person") + ", no initials yet";
  }

  /* ---------- layout ---------- */
  var cv;
  function tw(s, size, bold) {
    cv = cv || document.createElement("canvas").getContext("2d");
    cv.font = (bold ? "bold " : "") + size + "px " + FONT;
    return cv.measureText(s).width;
  }
  function wrap(s, max) {
    var out = [], cur = "";
    String(s).trim().split(/\s+/).forEach(function (w) {
      while (tw(w, 11.5) > max) {   // one very long word
        var n = w.length;
        while (n > 1 && tw(w.slice(0, n), 11.5) > max) n--;
        if (cur) { out.push(cur); cur = ""; }
        out.push(w.slice(0, n)); w = w.slice(n);
      }
      if (cur && tw(cur + " " + w, 11.5) > max) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
    });
    if (cur) out.push(cur);
    return out;
  }
  function label(p) {
    var t = [];
    if (p.n) t.push({ s: p.n, b: 1 });
    function add(s) { if (s) wrap(s, 108).forEach(function (x) { t.push({ s: x }); }); }
    if (p.k) {
      if (!p.n && p.k !== "preg") add(LOST[p.k].toLowerCase());
      add([p.mo ? p.mo + (p.mo == 1 ? " month" : " months") : "", p.y].filter(Boolean).join(", "));
    } else if (p.dead) add("d. " + ([p.dy, p.da, p.dc].filter(function (x) { return x !== "" && x != null; }).join(", ") || "?"));
    add(p.dx); add(p.note);
    return t;
  }
  function coupleText(c) {
    return [c.rel === "?" ? "" : c.relt || c.rel, c.y ? { m: "m. ", u: "since ", s: "sep. ", d: "div. " }[c.t] + c.y : ""].filter(Boolean).join(", ");
  }
  function layout(g) {
    var gen = {}, q = [[g.pt, 0]], P = g.p;
    while (q.length) {
      var it = q.pop(), id = it[0], n = it[1];
      if (gen[id] != null) continue;
      gen[id] = n;
      g.c.forEach(function (c) {
        if (c.a === id || c.b === id) { q.push([other(c, id), n]); c.kids.forEach(function (k) { q.push([k, n + 1]); }); }
        if (c.kids.indexOf(id) >= 0) { q.push([c.a, n - 1]); q.push([c.b, n - 1]); c.kids.forEach(function (k) { q.push([k, n]); }); }
      });
    }
    /* blocks: brothers and sisters in birth order, each with the partners whose own family isn't drawn */
    var blockOf = {}, blocks = [];
    function withPartners(id, B) {
      if (blockOf[id]) return;
      blockOf[id] = B;
      var cs = couplesOf(g, id), l = [], r = [], man = P[id].sex !== "F";
      cs.forEach(function (c, i) {
        var o = other(c, id);
        if (parentsOf(g, o) || blockOf[o]) return;
        var left = cs.length > 1 ? i === 0 : c.b === id && (!man || P[o].sex === "M" || c.b === id);
        blockOf[o] = B;
        (left ? l : r).push(o);
        couplesOf(g, o).forEach(function (c2) { var o2 = other(c2, o); if (o2 !== id && !parentsOf(g, o2) && !blockOf[o2]) { blockOf[o2] = B; (left ? l : r)[left ? "unshift" : "push"](o2); } });
      });
      B.m = B.m.concat(l, [id], r);
    }
    g.c.forEach(function (c) {
      if (!c.kids.length) return;
      var B = { m: [], up: c, g: gen[c.kids[0]] };
      blocks.push(B);
      c.kids.forEach(function (k) { withPartners(k, B); });
    });
    Object.keys(P).forEach(function (id) {
      if (blockOf[id]) return;
      var B = { m: [], up: null, g: gen[id] };
      blocks.push(B); withPartners(id, B);
    });
    function kidsBlock(c) { return c.kids.length ? blockOf[c.kids[0]] : null; }
    /* the order of the blocks in every row: start at the patient's and hang each neighbouring family on its own side */
    function flat(o, r) { return (o.l[r] || []).concat(r === o.b.g ? [o.b] : o.m[r] || [], o.r[r] || []); }
    function rowsOf(o) { var s = {}; [o.l, o.m, o.r].forEach(function (x) { for (var k in x) s[k] = 1; }); s[o.b.g] = 1; return Object.keys(s).map(Number); }
    function push(to, r, list, front) { to[r] = front ? list.concat(to[r] || []) : (to[r] || []).concat(list); }
    function sub(B, from) {
      var o = { b: B, l: {}, m: {}, r: {} }, right = [], left = [];
      function centre(k, mark) {
        rowsOf(k).forEach(function (r) {
          var f = flat(k, r);
          if (r !== B.g) return push(o.m, r, f);
          var i = f.indexOf(mark);
          if (i < 0) i = (k.l[r] || []).length;
          push(o.l, r, f.slice(0, i), true); push(o.r, r, f.slice(f[i] === mark ? i + 1 : i));
        });
      }
      B.m.forEach(function (id) {
        couplesOf(g, id).forEach(function (c) {
          var K = kidsBlock(c), oid = other(c, id), T = blockOf[oid];
          if (T === B) { if (id === c.a && K) centre(K === from ? { b: K, l: {}, m: {}, r: {} } : sub(K, B)); return; }
          if (T === from) return;   // came from the partner's side: that side draws the children
          (c.a === id ? right : left).push([K, T]);
        });
      });
      function side(list, to, front) {
        list.forEach(function (x) {
          [x[0] && (x[0] === from ? { b: x[0], l: {}, m: {}, r: {} } : sub(x[0], B)), sub(x[1], B)].forEach(function (k) {
            if (k) rowsOf(k).forEach(function (r) { push(to, r, flat(k, r), front); });
          });
        });
      }
      if (B.up) {
        var A = blockOf[B.up.a];
        if (A !== from && blockOf[B.up.b] !== from) centre(sub(A, B), B);
      }
      side(right.reverse(), o.r, false); side(left, o.l, true);
      return o;
    }
    var top = sub(blockOf[g.pt], null), rows = {}, gens = rowsOf(top).sort(function (a, b) { return a - b; });
    gens.forEach(function (r) {
      var seen = [];
      rows[r] = [];
      flat(top, r).forEach(function (B) { if (seen.indexOf(B) < 0) { seen.push(B); rows[r] = rows[r].concat(B.m); } });
    });

    /* across: keep the order and the gaps, and pull parents over the middle of their children */
    var lab = {}, half = {}, x = {}, pos = {}, sep = {};
    Object.keys(P).forEach(function (id) {
      lab[id] = label(P[id]);
      half[id] = Math.max.apply(null, [R + 5].concat(lab[id].map(function (l) { return tw(l.s, l.b ? 12.5 : 11.5, l.b) / 2 + 1; })));
    });
    function joined(a, b) { return g.c.filter(function (c) { return c.a === a && c.b === b || c.a === b && c.b === a; })[0]; }
    gens.forEach(function (r) {
      var at = 0;
      rows[r].forEach(function (id, i) {
        pos[id] = i;
        if (i) {
          var pr = rows[r][i - 1], c = joined(pr, id);
          sep[id] = half[pr] + half[id] + GAP + (blockOf[pr] !== blockOf[id] && !c ? 14 : 0);
          if (c) sep[id] = Math.max(sep[id], 2 * R + 40, tw(coupleText(c), 10.5) + 2 * R + 26);
          at += sep[id];
        }
        x[id] = at;
      });
    });
    function settle(row, t) {
      var cum = 0, st = [];
      row.forEach(function (id, i) {
        if (i) cum += sep[id];
        var b = { s: t[id] - cum, n: 1 };
        while (st.length && st[st.length - 1].s / st[st.length - 1].n > b.s / b.n) { var l = st.pop(); b.s += l.s; b.n += l.n; }
        st.push(b);
      });
      var k = 0, left = st.length ? st[0].n : 0; cum = 0;
      row.forEach(function (id, i) {
        if (i) cum += sep[id];
        while (left === 0) left = st[++k].n;
        x[id] = st[k].s / st[k].n + cum; left--;
      });
    }
    function span(ids) { var v = ids.map(function (k) { return x[k]; }); return [Math.min.apply(null, v), Math.max.apply(null, v)]; }
    for (var n2 = 0; n2 < 500; n2++) {
      var s = {}, w = {}, pull = function (id, d) { s[id] = (s[id] || 0) + d; w[id] = (w[id] || 0) + 1; };
      g.c.forEach(function (c) {
        if (c.kids.length) {
          var k = span(c.kids), d = (k[0] + k[1]) / 2 - (x[c.a] + x[c.b]) / 2;
          c.kids.forEach(function (id) { pull(id, -d / 2); });
          pull(c.a, d / 2); pull(c.b, d / 2);
        }
        var l = pos[c.a] < pos[c.b] ? c.a : c.b, rr = other(c, l);
        if (pos[rr] - pos[l] === 1) { var e = x[rr] - x[l] - sep[rr]; pull(l, e / 2); pull(rr, -e / 2); }
      });
      if (n2 < 380) g.c.forEach(function (c) {
        for (var i = 1; i < c.kids.length; i++) { var d = (x[c.kids[i]] - x[c.kids[i - 1]]) * .02; pull(c.kids[i], -d); pull(c.kids[i - 1], d); }
      });
      gens.forEach(function (r) {
        var t = {};
        rows[r].forEach(function (id) { t[id] = x[id] + (w[id] ? s[id] / w[id] : 0); });
        settle(rows[r], t);
      });
    }

    /* down: each gap is as deep as its names, its dropped marriage lines and its children's lines need */
    var y = {}, U = {}, bar = {}, dropX = {}, cyc = 40, H = {};
    function lanes(list, near) {
      var ln = [];
      list.forEach(function (it) {
        var i = 0;
        while (ln[i] && ln[i].some(function (o) { return it.a < o.b + near && o.a < it.b + near; })) i++;
        (ln[i] = ln[i] || []).push(it); it.lane = i;
      });
      return ln.length;
    }
    gens.forEach(function (r) {
      y[r] = cyc;
      var h = Math.max.apply(null, rows[r].map(function (id) { return lab[id].length; })) * 14, us = [], bs = [];
      H[r] = h;
      g.c.forEach(function (c) {
        if (gen[c.a] !== r) return;
        var l = pos[c.a] < pos[c.b] ? c.a : c.b, rr = other(c, l), lo = x[l] + half[l] + 5, hi = x[rr] - half[rr] - 5;
        if (pos[rr] - pos[l] > 1) us.push(U[c.id] = { a: lo, b: hi });
        if (c.kids.length) {
          var k = span(c.kids), d = dropX[c.id] = Math.max(lo + 3, Math.min(hi - 3, (k[0] + k[1]) / 2));
          if (Math.abs(d - (k[0] + k[1]) / 2) < 7) d = dropX[c.id] = (k[0] + k[1]) / 2;
          bs.push(bar[c.id] = { a: Math.min(k[0], d), b: Math.max(k[1], d) });
        }
      });
      us.sort(function (a, b) { return (a.b - a.a) - (b.b - b.a); });
      bs.sort(function (a, b) { return a.a - b.a; });
      var nu = lanes(us, 10), nb = lanes(bs, 10), base = cyc + R + 6 + h;
      us.forEach(function (u) { u.y = base + 18 + u.lane * 20; });
      bs.forEach(function (b) { b.y = base + (nu ? nu * 20 + 4 : 0) + 14 + b.lane * 13; });
      cyc = base + (nu ? nu * 20 + 4 : 0) + (nb ? 14 + (nb - 1) * 13 : 0) + 22 + R;
    });
    var minX = Infinity, maxX = -Infinity;
    Object.keys(P).forEach(function (id) { minX = Math.min(minX, x[id] - half[id]); maxX = Math.max(maxX, x[id] + half[id]); });
    var dx = 24 - minX;
    Object.keys(x).forEach(function (id) { x[id] += dx; });
    [U, bar].forEach(function (o) { for (var k in o) { o[k].a += dx; o[k].b += dx; } });
    for (var k in dropX) dropX[k] += dx;
    return { x: x, y: y, gen: gen, gens: gens, rows: rows, lab: lab, half: half, pos: pos, U: U, bar: bar, dropX: dropX, H: H,
      w: maxX - minX + 48, h: y[gens[gens.length - 1]] + R + 6 + H[gens[gens.length - 1]] + 18 };
  }

  /* ---------- drawing (everything inline, so the saved picture looks the same) ---------- */
  function n1(v) { return Math.round(v * 10) / 10; }
  function ln(x1, y1, x2, y2, o) {
    return '<path d="M' + n1(x1) + " " + n1(y1) + "L" + n1(x2) + " " + n1(y2) + '" fill="none" stroke="' + (o && o.c || "#111") + '" stroke-width="' + (o && o.w || 1.5) + '"' + (o && o.d ? ' stroke-dasharray="' + o.d + '"' : "") + "/>";
  }
  function txt(x, y, s, o) {
    o = o || {};
    return '<text x="' + n1(x) + '" y="' + n1(y) + '" font-family="' + FONT + '" font-size="' + (o.z || 11.5) + '"' + (o.b ? ' font-weight="bold"' : "") + ' text-anchor="' + (o.a || "middle") + '"' + (o.h ? ' stroke="#fff" stroke-width="4" paint-order="stroke"' : "") + ' fill="' + (o.c || "#111") + '">' + esc(s) + "</text>";
  }
  /* a line that passes over the ones already drawn: a white edge breaks them where they cross */
  function over(x1, y1, x2, y2, o) { return ln(x1, y1 + 4, x2, y2 - 4, { c: "#fff", w: 8 }) + ln(x1, y1, x2, y2, o); }
  function shape(sex, x, y, r, a) {
    if (sex === "F") return '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '" ' + a + "/>";
    if (sex === "M") return '<rect x="' + n1(x - r) + '" y="' + n1(y - r) + '" width="' + n1(2 * r) + '" height="' + n1(2 * r) + '" ' + a + "/>";
    var d = r * 1.18;
    return '<path d="M' + n1(x) + " " + n1(y - d) + "L" + n1(x + d) + " " + n1(y) + "L" + n1(x) + " " + n1(y + d) + "L" + n1(x - d) + " " + n1(y) + 'Z" ' + a + "/>";
  }
  function lowHalf(sex, x, y, r) {
    if (sex === "F") return "M" + n1(x - r) + " " + n1(y) + "A" + r + " " + r + " 0 0 0 " + n1(x + r) + " " + n1(y) + "Z";
    if (sex === "M") return "M" + n1(x - r) + " " + n1(y) + "H" + n1(x + r) + "V" + n1(y + r) + "H" + n1(x - r) + "Z";
    var d = r * 1.18;
    return "M" + n1(x - d) + " " + n1(y) + "H" + n1(x + d) + "L" + n1(x) + " " + n1(y + d) + "Z";
  }
  function reach(p) { return p.k ? (p.k === "preg" ? 14 : 9) : p.sex === "U" ? R * 1.18 : R; }   // centre to top edge
  function symbol(p, x, y, pt) {
    var ol = 'fill="none" stroke="#111" stroke-width="1.7"', h = "", dark = p.sh === "psy" || p.sh === "both";
    if (p.k) {
      var t = reach(p);
      h = '<path d="M' + n1(x) + " " + n1(y - t) + "L" + n1(x + t) + " " + n1(y + t) + "H" + n1(x - t) + 'Z" fill="#fff" stroke="#111" stroke-width="1.7"/>';
      return h + (p.k === "abort" ? ln(x - t - 2, y + t + 3, x + t, y - t) : "");
    }
    h = shape(p.sex, x, y, R, 'fill="' + (dark ? "#111" : "#fff") + '" stroke="#111" stroke-width="1.7"');
    if (p.sh === "alc") h += '<path d="' + lowHalf(p.sex, x, y, R) + '" fill="#111"/>';
    if (p.sh === "both") h += ln(x - R + 1, y, x + R - 1, y, { c: "#fff", w: 2.5 });
    if (p.sh === "oth") for (var i = -2; i <= 2; i++) {
      var o = i * 6.5, e = p.sex === "M" ? R - Math.abs(o) / 2 : Math.sqrt(R * R - o * o / 2) * (p.sex === "U" ? .72 : .71);
      h += p.sex === "M" ? ln(x + o / 2 - e, y + o / 2 + e, x + o / 2 + e, y + o / 2 - e, { w: 1 }) : ln(x + o / 2 - e, y + o / 2 + e, x + o / 2 + e, y + o / 2 - e, { w: 1 });
    }
    if (pt) h += shape(p.sex, x, y, R + 4.5, ol);
    if (p.dead) {
      var v = p.sex === "F" ? R * .71 : p.sex === "M" ? R : R * .59;
      [[1, "#fff", 4], [0, "#111", 1.5]].forEach(function (z) {
        if (z[0] && !p.sh) return;
        h += ln(x - v, y - v, x + v, y + v, { c: z[1], w: z[2] }) + ln(x - v, y + v, x + v, y - v, { c: z[1], w: z[2] });
      });
    } else {
      var age = p.age !== "" && p.age != null ? String(p.age) : p.sex === "U" ? "?" : "";
      if (age) {
        if (p.sh === "alc" || p.sh === "both" || p.sh === "oth") h += '<rect x="' + n1(x - tw(age, 12) / 2 - 2) + '" y="' + n1(y - 7.5) + '" width="' + n1(tw(age, 12) + 4) + '" height="15" rx="3" fill="#fff"/>';
        h += txt(x, y + 4.3, age, { z: 12, c: p.sh === "psy" ? "#fff" : "#111" });
      }
    }
    return h;
  }
  function slashes(t, x, y) {
    if (t !== "s" && t !== "d") return "";
    return (t === "d" ? [-3.5, 3.5] : [0]).map(function (o) { return ln(x + o - 4, y + 8, x + o + 4, y - 8); }).join("");
  }
  function marriage(c, x1, x2, y) {
    var o = c.t === "u" ? { d: "5 4" } : null;
    return c.rel && c.rel !== "?" ? ln(x1, y - 2.5, x2, y - 2.5, o) + ln(x1, y + 2.5, x2, y + 2.5, o) : ln(x1, y, x2, y, o);
  }
  function house(x, y) { return '<path d="M' + n1(x - 6) + " " + n1(y) + "l6 -6l6 6h-2v6h-8v-6Z" + '" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/>'; }
  /* who lives together: one dashed boundary if they stand together on the page, else a small house beside each */
  function household(g, L) {
    var home = Object.keys(g.p).filter(function (id) { return g.p[id].home && !g.p[id].k; });
    if (home.length < 2) return { h: "", k: "" };
    var ints = [], ok = true;
    L.gens.forEach(function (r) {
      var row = L.rows[r], at = row.map(function (id, i) { return g.p[id].home && !g.p[id].k ? i : -1; }).filter(function (i) { return i >= 0; });
      if (!at.length) return;
      var lo = at[0], hi = at[at.length - 1];
      for (var i = lo; i <= hi; i++) if (!g.p[row[i]].home && !g.p[row[i]].k) ok = false;
      if (ints.length && ints[ints.length - 1].r !== r - 1) ok = false;
      ints.push({ r: r, a: L.x[row[lo]] - L.half[row[lo]] - 11, b: L.x[row[hi]] + L.half[row[hi]] + 11, t: L.y[r] - R - 13,
        e: L.y[r] + R + 6 + 14 * Math.max.apply(null, row.slice(lo, hi + 1).map(function (id) { return L.lab[id].length; })) + 5 });
    });
    for (var i = 1; i < ints.length; i++) if (Math.min(ints[i].b, ints[i - 1].b) - Math.max(ints[i].a, ints[i - 1].a) < 30) ok = false;
    var st = 'fill="none" stroke="#555" stroke-width="1.4" stroke-dasharray="7 5"';
    if (!ok) return { k: "house", h: home.map(function (id) { return house(L.x[id] + R + 10, L.y[L.gen[id]] - R - 1); }).join("") };
    var pts = [], m = ints.length;
    pts.push([ints[0].a, ints[0].t], [ints[0].b, ints[0].t]);
    for (i = 0; i < m - 1; i++) { var yy = ints[i + 1].b > ints[i].b ? ints[i + 1].t : ints[i].e; pts.push([ints[i].b, yy], [ints[i + 1].b, yy]); }
    pts.push([ints[m - 1].b, ints[m - 1].e], [ints[m - 1].a, ints[m - 1].e]);
    for (i = m - 1; i > 0; i--) { yy = ints[i].a < ints[i - 1].a ? ints[i].t : ints[i - 1].e; pts.push([ints[i].a, yy], [ints[i - 1].a, yy]); }
    return { k: "box", h: '<path d="M' + pts.map(function (q) { return n1(q[0]) + " " + n1(q[1]); }).join("L") + 'Z" stroke-linejoin="round" ' + st + "/>" };
  }
  function family(g, L, picked) {
    var h = "", v = "", s = "", hh = household(g, L);
    g.c.forEach(function (c) {
      var y = L.y[L.gen[c.a]], l = L.pos[c.a] < L.pos[c.b] ? c.a : c.b, r = other(c, l), u = L.U[c.id], x1 = L.x[l], x2 = L.x[r], t = coupleText(c), my = y;
      if (u) {
        h += marriage(c, u.a, u.b, u.y) + marriage(c, x1, u.a, y) + marriage(c, u.b, x2, y);
        v += over(u.a, y - 4, u.a, u.y + 4, c.t === "u" ? { d: "5 4" } : null) + over(u.b, y - 4, u.b, u.y + 4, c.t === "u" ? { d: "5 4" } : null);
        h += slashes(c.t, u.a + 16, u.y);
        if (t) s += txt(u.a + 28, u.y - 5, t, { z: 10.5, a: "start", h: 1 });
        my = u.y;
      } else {
        h += marriage(c, x1, x2, y) + slashes(c.t, x1 + R + 14, y);
        if (t) s += txt((x1 + x2) / 2, y - (c.t === "s" || c.t === "d" ? 11 : 7), t, { z: 10.5, h: 1 });
      }
      if (!c.kids.length) return;
      var b = L.bar[c.id], dx = L.dropX[c.id], ky = L.y[L.gen[c.kids[0]]], near = c.kids.length === 1 && Math.abs(dx - L.x[c.kids[0]]) < 1.5;
      if (!near) h += ln(b.a, b.y, b.b, b.y);
      v += over(dx, my + (c.rel && c.rel !== "?" ? 2.5 : 0), dx, b.y);
      for (var i = 0; i < c.kids.length; i++) {
        var j = i;
        while (j + 1 < c.kids.length && g.p[c.kids[j + 1]].tw) j++;
        var run = c.kids.slice(i, j + 1), mid = (L.x[run[0]] + L.x[run[run.length - 1]]) / 2;
        run.forEach(function (k) { var o = g.p[k].ad ? { d: "4 4" } : null; v += run.length > 1 ? ln(mid, b.y, L.x[k], ky - reach(g.p[k]), o) : over(L.x[k], b.y, L.x[k], ky - reach(g.p[k]), o); });
        if (run.length > 1 && run.slice(1).some(function (k) { return g.p[k].tw === "i"; })) {
          var f = .5, yb = b.y + (ky - R - b.y) * f;
          v += ln(mid + (L.x[run[0]] - mid) * f, yb, mid + (L.x[run[run.length - 1]] - mid) * f, yb);
        }
        i = j;
      }
    });
    Object.keys(g.p).forEach(function (id) {
      var p = g.p[id], x = L.x[id], y = L.y[L.gen[id]];
      s += '<g data-p="' + esc(id) + '"' + (picked === undefined ? "" : ' role="button" tabindex="0" aria-label="' + esc(first(g, p)) + '" style="cursor:pointer"') + ">" +
        (picked === undefined ? "" : '<rect x="' + n1(x - L.half[id]) + '" y="' + n1(y - R - 9) + '" width="' + n1(2 * L.half[id]) + '" height="' + (2 * R + 16 + 14 * L.lab[id].length) + '" fill="' + (picked === id ? "#ffe0a3" : "transparent") + '" rx="8"/>') +
        symbol(p, x, y, id === g.pt) + L.lab[id].map(function (l, i) { return txt(x, y + R + 16 + i * 14, l.s, { b: l.b, z: l.b ? 12.5 : 11.5 }); }).join("") + "</g>";
    });
    return { h: hh.h + h + v + s, hk: hh.k };
  }

  /* how they get on: the people at home and anyone with a line, round a circle, so no line runs through a person */
  function relLine(k, x1, y1, x2, y2) {
    var d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, h = "";
    function par(o, st) { h += ln(x1 - uy * o, y1 + ux * o, x2 - uy * o, y2 + ux * o, st); }
    function zig() {
      var n = Math.max(4, Math.round(d / 11)), s = "M" + n1(x1) + " " + n1(y1);
      for (var i = 1; i < n; i++) { var t = d * i / n, o = i % 2 ? 6 : -6; s += "L" + n1(x1 + ux * t - uy * o) + " " + n1(y1 + uy * t + ux * o); }
      h += '<path d="' + s + "L" + n1(x2) + " " + n1(y2) + '" fill="none" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/>';
    }
    if (k === "close") { par(-2.5); par(2.5); }
    if (k === "fused" || k === "fconf") { par(-4); par(0); par(4); }
    if (k === "conf" || k === "fconf") zig();
    if (k === "distant") par(0, { d: "2 6", w: 2 });
    if (k === "cut") {
      [[x1, y1, -1], [x2, y2, 1]].forEach(function (e) {
        var mx = (x1 + x2) / 2 + ux * 5 * e[2], my = (y1 + y2) / 2 + uy * 5 * e[2];
        h += ln(e[0], e[1], mx, my) + ln(mx - uy * 9, my + ux * 9, mx + uy * 9, my - ux * 9);
      });
    }
    return h;
  }
  function relMap(g, L) {
    if (!g.r.length) return null;
    var on = {}, rt = [], lt = [], h = "";
    Object.keys(g.p).forEach(function (id) { if (g.p[id].home && !g.p[id].k) on[id] = 1; });
    g.r.forEach(function (r) { on[r.a] = on[r.b] = 1; });
    L.gens.forEach(function (r) {
      var row = L.rows[r].filter(function (id) { return on[id]; }), m = Math.floor(row.length / 2);
      lt = row.slice(0, m).concat(lt); rt = rt.concat(row.slice(m));   // clockwise from the top: down the right, back up the left
    });
    var ids = rt.concat(lt), n = ids.length, rad = n < 3 ? 80 : Math.max(95, n * 30), cx = rad + 135, cy = n < 3 ? 45 : rad + 50, at = {};
    ids.forEach(function (id, i) { var a = -Math.PI / 2 + 2 * Math.PI * (i + .5) / n; at[id] = [cx + rad * Math.cos(a), cy + rad * Math.sin(a), Math.cos(a), Math.sin(a)]; });
    g.r.forEach(function (r) {
      var p = at[r.a], q = at[r.b], d = Math.hypot(q[0] - p[0], q[1] - p[1]), e = R * 1.3 + 5, ux = (q[0] - p[0]) / d * e, uy = (q[1] - p[1]) / d * e;
      h += relLine(r.k, p[0] + ux, p[1] + uy, q[0] - ux, q[1] - uy);
    });
    ids.forEach(function (id) {
      var a = at[id], side = Math.abs(a[2]) > .35, s = wrap(g.p[id].n || relation(g, id), 100);
      h += symbol(g.p[id], a[0], a[1], id === g.pt);
      s.forEach(function (t, i) {
        h += txt(a[0] + (side ? (a[2] > 0 ? 28 : -28) : 0), side ? a[1] + 4 + (i - (s.length - 1) / 2) * 14 : a[3] < 0 ? a[1] - 28 - (s.length - 1 - i) * 14 : a[1] + 36 + i * 14, t, { b: 1, z: 12.5, a: side ? (a[2] > 0 ? "start" : "end") : "middle" });
      });
    });
    return { h: h, w: 2 * cx, ht: 2 * cy + 6 };
  }
  /* the key: only what this drawing uses */
  function keyOf(g, hk, map) {
    var P = Object.keys(g.p).map(function (k) { return g.p[k]; }), K = [];
    function has(f) { return P.some(f); }
    function sym(p, t, pt) { K.push([symbol(p, 0, 0, pt), t]); }
    var ps = g.p[g.pt].sex;
    sym({ sex: ps, age: ps === "U" ? "" : null }, "Double outline: the patient", true);
    if (has(function (p) { return !p.k && p.sex === "M"; })) sym({ sex: "M" }, "Male, age inside");
    if (has(function (p) { return !p.k && p.sex === "F"; })) sym({ sex: "F" }, "Female, age inside");
    if (has(function (p) { return !p.k && p.sex === "U"; })) sym({ sex: "U" }, "Sex not known");
    if (has(function (p) { return p.dead; })) sym({ sex: "M", dead: 1 }, "Dead: year, age, cause below");
    if (has(function (p) { return p.sh === "psy"; })) sym({ sex: "M", sh: "psy" }, "Psychiatric illness, named below");
    if (has(function (p) { return p.sh === "alc"; })) sym({ sex: "M", sh: "alc" }, "Alcohol or drugs");
    if (has(function (p) { return p.sh === "both"; })) sym({ sex: "M", sh: "both" }, "Psychiatric illness and alcohol or drugs");
    if (has(function (p) { return p.sh === "oth"; })) sym({ sex: "M", sh: "oth" }, "Other illness, named below");
    ["preg", "misc", "abort"].forEach(function (k) { if (has(function (p) { return p.k === k; })) sym({ k: k }, LOST[k]); });
    function line(f, t, y) { if (g.c.some(f)) K.push([y, t]); }
    line(function (c) { return c.rel && c.rel !== "?"; }, "Married to a blood relative", marriage({ rel: "x" }, -17, 17, 0));
    line(function (c) { return c.t === "u"; }, "Living together, not married", marriage({ t: "u" }, -17, 17, 0));
    line(function (c) { return c.t === "s"; }, "Separated", ln(-17, 0, 17, 0) + slashes("s", 0, 0));
    line(function (c) { return c.t === "d"; }, "Divorced", ln(-17, 0, 17, 0) + slashes("d", 0, 0));
    if (has(function (p) { return p.ad; })) K.push([ln(0, -16, 0, 16, { d: "4 4" }), "Adopted"]);
    if (has(function (p) { return p.tw; })) K.push([ln(0, -12, -14, 12) + ln(0, -12, 14, 12), "Twins" + (has(function (p) { return p.tw === "i"; }) ? " (bar across: identical)" : "")]);
    if (hk) K.push(hk === "house" ? [house(0, 0), "Lives in the patient's home"] : ['<rect x="-17" y="-12" width="34" height="24" rx="6" fill="none" stroke="#555" stroke-width="1.4" stroke-dasharray="6 4"/>', "Lives in the patient's home"]);
    if (map) LINES.forEach(function (l) { if (g.r.some(function (r) { return r.k === l[0]; })) K.push([relLine(l[0], -20, 0, 20, 0), l[1]]); });
    return K;
  }
  /* the whole sheet: title, family, how they get on, key, who told you and when */
  function sheet(g, picked) {
    var L = layout(g), F = family(g, L, picked), M = relMap(g, L), K = keyOf(g, F.hk, M), W = Math.max(L.w, M ? M.w : 0, 460), h = "", y = 44;
    h += txt(24, 28, "Genogram: " + (g.p[g.pt].n || "the patient"), { a: "start", z: 16, b: 1 });
    h += '<g transform="translate(' + n1((W - L.w) / 2) + " " + y + ')">' + F.h + "</g>";
    var ox = (W - L.w) / 2, oy = y;
    y += L.h;
    if (M) {
      h += ln(24, y + 6, W - 24, y + 6, { c: "#bbb", w: 1 }) + txt(24, y + 30, "How they get on", { a: "start", z: 14, b: 1 });
      h += '<g transform="translate(' + n1((W - M.w) / 2) + " " + (y + 34) + ')">' + M.h + "</g>";
      y += 34 + M.ht;
    }
    h += ln(24, y + 6, W - 24, y + 6, { c: "#bbb", w: 1 }) + txt(24, y + 28, "Key", { a: "start", z: 14, b: 1 });
    y += 40;
    var cols = Math.max(1, Math.min(4, Math.floor((W - 30) / 270))), cw = (W - 48) / cols;
    K.forEach(function (k, i) {
      var kx = 24 + (i % cols) * cw, ky = y + 18 + Math.floor(i / cols) * 40;
      h += '<g transform="translate(' + n1(kx + 24) + " " + ky + ') scale(.78)">' + k[0] + "</g>" + txt(kx + 52, ky + 4, k[1], { a: "start" });
    });
    y += Math.ceil(K.length / cols) * 40 + 14;
    wrap((g.inf ? "Told by: " + g.inf + ". " : "") + "Drawn " + nice(g.d) + ".", W - 60).forEach(function (t) { h += txt(24, y, t, { a: "start" }); y += 15; });
    y += 8;
    return { w: Math.ceil(W), h: Math.ceil(y), x: function (id) { return L.x[id] + ox; }, y: function (id) { return L.y[L.gen[id]] + oy; }, L: L,
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + Math.ceil(W) + " " + Math.ceil(y) + '" width="' + Math.ceil(W) + '" height="' + Math.ceil(y) + '"><rect width="100%" height="100%" fill="#fff"/>' + h + "</svg>" };
  }

  /* ---------- the list ---------- */
  function listView() {
    var d = load(), h = '<p class="lb-priv"><b>Initials only, never a name.</b> ' + (window.DriveSync && DriveSync.signedIn() && DriveSync.hasPass() ? "It syncs with your other device, locked with your passphrase." : "It all stays on this device and nothing is sent anywhere.") + ' Save the picture or a backup file to keep a copy.</p>';
    h += '<section class="calc"><h2>New genogram</h2><div class="two"><label>Patient\'s initials<input id="gn-n" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="R.K."></label>' +
      '<label>Age<input id="gn-age" type="number" min="0" max="110" inputmode="numeric"></label></div><label>Sex<select id="gn-sex">' + opts(SEX, "M") + "</select></label>" +
      '<div class="lb-acts"><button type="button" class="btn" id="gn-new">Start</button><button type="button" class="btn ghost" id="gn-ex">Open a made-up example</button></div></section>';
    if (d.g.length) h += '<h2 class="fh">Saved here</h2><div class="rows">' + d.g.slice().sort(function (a, b) { return b.u - a.u; }).map(function (g) {
      var n = Object.keys(g.p).length;
      return '<a class="row" href="#/tools/geno/' + esc(g.id) + '"><i></i><span class="t">' + esc(g.p[g.pt].n || "No initials") + (g.ex ? " (made-up example)" : "") + '</span><span class="s">' + n + (n === 1 ? " person" : " people") + ", changed " + nice(ymd(new Date(g.u))) + '</span><span class="go" aria-hidden="true">&#8250;</span></a>';
    }).join("") + "</div>";
    h += '<section class="lb-box gn-bk"><h2>Backup</h2><div class="lb-acts">' + (d.g.length ? '<button type="button" class="btn ghost" id="gn-bsave">Save a backup file</button>' : "") +
      '<label class="btn ghost">Load a backup file<input type="file" accept=".json,application/json" id="gn-bload" hidden></label></div><p class="small" id="gn-msg" role="status">' + esc(msg) + "</p></section>";
    h += '<p class="small"><a href="' + NOTES + '" target="_blank" rel="noopener">What to ask the family, in order, and what each symbol means</a> (opens in Notes). Departments draw some symbols differently, so ask your supervisor which ones DIMHANS wants.</p>';
    msg = "";
    setTimeout(wireList, 0);
    return { title: "Genogram maker", lead: "Add the family, one person at a time. The app draws it.", html: h, list: true };
  }
  /* a loaded file is only trusted if every id, link and choice in it is one this app could have written */
  function sound(g) {
    function has(l, v) { return l.some(function (o) { return o[0] === (v || ""); }); }
    try {
      var P = function (id) { return typeof id === "string" && /^p\d+$/.test(id) && Object.prototype.hasOwnProperty.call(g.p, id); };
      return /^[a-z0-9]+$/.test(g.id) && /^\d{4}-\d\d-\d\d$/.test(g.d) && P(g.pt) && g.n > 0 && Object.keys(g.p).every(function (k) {
        var p = g.p[k];
        return P(k) && p.id === k && +k.slice(1) <= g.n && has(SEX, p.sex) && has(SHADE, p.sh) && (!p.k || ["preg", "misc", "abort"].indexOf(p.k) >= 0);
      }) && g.c.every(function (c) {
        return /^c\d+$/.test(c.id) && +c.id.slice(1) <= g.n && P(c.a) && P(c.b) && c.kids.every(P) && has(MAR, c.t) && has(REL, c.rel);
      }) && g.r.every(function (x) { return P(x.a) && P(x.b) && x.a !== x.b && has(LINES, x.k); }) && !without(g, "").length && !!sheet(g);
    } catch (e) { return false; }
  }
  function start(g) { G = g; save(); sel = g.pt; past = []; zoom = 0; location.hash = "#/tools/geno/" + g.id; }
  function blank() { return { id: uid(), d: ymd(new Date()), inf: "", p: {}, c: [], r: [] }; }
  function wireList() {
    if (!$("gn-new")) return;
    $("gn-new").addEventListener("click", function () {
      var g = blank();
      g.pt = person(g, $("gn-sex").value, { n: $("gn-n").value.trim(), age: $("gn-age").value, home: true }).id;
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      start(g);
    });
    $("gn-ex").addEventListener("click", function () {
      var d = load(), had = d.g.filter(function (g) { return g.ex; })[0];
      if (had) { location.hash = "#/tools/geno/" + had.id; return; }
      start(example());
    });
    if ($("gn-bsave")) $("gn-bsave").addEventListener("click", function () {
      download("mclinpsy-genograms-" + ymd(new Date()) + ".json", new Blob([JSON.stringify({ app: "mclinpsy-geno", v: 1, g: load().g })], { type: "application/json" }));
      $("gn-msg").textContent = "Saved to your Downloads.";
    });
    $("gn-bload").addEventListener("change", function () {
      var f = this.files && this.files[0], rd = new FileReader();
      if (!f) return;
      rd.onload = function () {
        var got = null, d = load(), n = 0, skip = 0;
        try { got = JSON.parse(rd.result); } catch (e) {}
        if (!got || got.app !== "mclinpsy-geno" || !Array.isArray(got.g)) { $("gn-msg").textContent = "That isn't a genogram backup file."; return; }
        got.g.forEach(function (g) {
          if (!sound(g)) { skip++; return; }
          var i = d.g.findIndex(function (x) { return x.id === g.id; });
          if (i < 0) { d.g.push(g); n++; } else if (g.u > d.g[i].u) { d.g[i] = g; n++; }
        });
        msg = store(d) ? "Loaded " + n + (n === 1 ? " genogram." : " genograms.") + (skip ? " Left out " + skip + " that couldn't be read." : "") + " Nothing here was deleted." : "Couldn't save on this device. Is the storage full?";
        document.querySelector(".gn").innerHTML = listView().html;
      };
      rd.readAsText(f);
    });
  }
  function download(name, blob) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  /* Savita's family from the Notes page */
  function example() {
    var g = blank(), P = function (s, x) { return person(g, s, x); };
    g.ex = 1; g.inf = "mother and sister"; g.d = "2026-12-12";
    var pt = P("F", { n: "Savita", age: 24, home: true, note: "BCom", sh: "psy", dx: "hears voices, 8 months" }), f = P("M", { n: "Basavaraj", age: 54, home: true, note: "shopkeeper", sh: "alc", dx: "alcohol, 15 years" }),
      m = P("F", { n: "Shobha", age: 48, home: true, note: "homemaker" }), as = P("F", { n: "Asha", age: 27 }), vi = P("M", { n: "Vinod", age: 32 }), di = P("F", { n: "Diya", age: 3 }),
      ls = P("U", { k: "misc", mo: 3, y: 2005 }), ki = P("M", { n: "Kiran", age: 19, home: true, note: "BCom" }),
      gf = P("M", { dead: true, dy: 2011, da: 68, dc: "heart attack" }), gm = P("F", { n: "Gangavva", age: 78, home: true }),
      ka = P("F", { n: "Kamala", age: 60, note: "married" }), br = P("M", { dead: true, dy: 1996, da: 27, dc: "suicide" }),
      mf = P("M", { dead: true, dy: 2019, da: 76, dc: "stroke" }), mm = P("F", { n: "Parvati", age: 72, note: "Dharwad" }),
      ra = P("M", { n: "Ramesh", age: 45, sh: "psy", dx: "schizophrenia since 22", note: "Dharwad" }), re = P("F", { n: "Rekha", age: 41, note: "married" });
    g.pt = pt.id;
    var ids = function () { return [].map.call(arguments, function (p) { return p.id; }); };
    couple(g, f, m, { rel: "first cousins", kids: ids(as, pt, ls, ki) });
    couple(g, vi, as, { rel: "", kids: ids(di) });
    couple(g, gf, gm, { rel: "", kids: ids(ka, br, f) });
    couple(g, mf, mm, { rel: "", kids: ids(m, ra, re) });
    [[pt, f, "conf"], [f, m, "conf"], [pt, m, "fused"], [pt, ki, "close"], [gm, m, "distant"]].forEach(function (r) { g.r.push({ a: r[0].id, b: r[1].id, k: r[2] }); });
    return g;
  }

  /* ---------- one genogram ---------- */
  function opts(list, v) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(v == null ? "" : v) === String(o[0]) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); }
  function field(id, t, v, a) { return "<label>" + t + '<input data-f="' + id + '" value="' + esc(v) + '" autocomplete="off" ' + (a || 'maxlength="80"') + "></label>"; }
  function chk(id, t, on) { return '<label class="lb-chk"><input type="checkbox" data-f="' + id + '"' + (on ? " checked" : "") + "> " + t + "</label>"; }
  function add(k, t, c) { return '<button type="button" data-add="' + k + '"' + (c ? ' data-c="' + esc(c) + '"' : "") + ">+ " + t + "</button>"; }
  var NUM = function (max) { return 'type="number" inputmode="numeric" min="0" max="' + max + '"'; };
  /* what a three-generation genogram still lacks */
  function missing() {
    var g = G, out = [], par = parentsOf(g, g.pt), who = function (id) { return first(g, g.p[id]); };
    if (!par) out.push([g.pt, "Add the patient's parents"]);
    else [par.a, par.b].forEach(function (id) { if (!parentsOf(g, id)) out.push([id, "Add " + who(id) + "'s parents, brothers and sisters"]); });
    g.c.forEach(function (c) { if (c.rel === "?" && (c === par || c.a === g.pt || c.b === g.pt)) out.push([c.a, "Were " + who(c.a) + " and " + who(c.b) + " related before they married?"]); });
    Object.keys(g.p).forEach(function (id) {
      var p = g.p[id];
      if (p.sh && !p.dx) out.push([id, "Name the illness for " + who(id)]);
      if (p.dead && !(p.dy && p.dc)) out.push([id, who(id) + ": when did they die, and of what?"]);
      else if (!p.dead && !p.k && (p.age === "" || p.age == null) && p.sex !== "U") out.push([id, "Age of " + who(id)]);
    });
    return out;
  }
  function todo() {
    var m = missing();
    if (!m.length) return "";
    return '<details class="lb-box gn-todo"' + ($("gn-todo") && $("gn-todo").open ? " open" : "") + ' id="gn-todo"><summary>Still to ask: ' + m.length + "</summary>" + m.map(function (x) { return '<button type="button" data-go="' + esc(x[0]) + '">' + esc(x[1]) + "</button>"; }).join("") + "</details>";
  }
  function panel() {
    var p = G.p[sel], id = p.id, pt = id === G.pt, par = parentsOf(G, id), cs = couplesOf(G, id), i = par ? par.kids.indexOf(id) : -1, h = "";
    h += '<h2 class="gn-who">' + esc(first(G, p)) + (p.n && !pt && !p.k ? " <span>" + esc(relation(G, id)) + "</span>" : pt && p.n ? " <span>the patient</span>" : "") + "</h2>";
    if (!p.k) h += '<div class="gn-add">' + (par ? "" : add("par", "Parents")) + add("bro", "Brother") + add("sis", "Sister") + add("mate", p.sex === "M" ? "Wife" : p.sex === "F" ? "Husband" : "Partner") +
      (cs.length ? "" : add("son", "Son") + add("dau", "Daughter")) + "</div>";
    h += '<div class="calc gn-f">';
    if (p.k) {
      h += '<label>What happened<select data-f="k">' + opts(Object.keys(LOST).map(function (k) { return [k, LOST[k]]; }), p.k) + '</select></label><div class="two">' + field("mo", "Months", p.mo, NUM(10)) + field("y", "Year", p.y, NUM(2100)) + "</div>";
    } else {
      h += '<div class="two">' + field("n", "Initials", p.n, 'maxlength="12"') + (p.dead ? "" : field("age", "Age", p.age, NUM(115))) + "</div>";
      h += '<label>Sex<select data-f="sex">' + opts(SEX, p.sex) + "</select></label>";
      h += field("note", "Work, where they live", p.note);
      h += '<label>Illness<select data-f="sh">' + opts(SHADE, p.sh) + "</select></label>";
      if (p.sh) h += field("dx", "Name it: what, since when, treated?", p.dx) + '<p class="small">Only shade an illness you know about. If they say "he was strange", put that under Work instead.</p>';
      h += chk("dead", "Has died", p.dead);
      if (p.dead) h += '<div class="two">' + field("dy", "Year of death", p.dy, NUM(2100)) + field("da", "Age at death", p.da, NUM(115)) + "</div>" + field("dc", "Cause", p.dc);
      else h += chk("home", "Lives in the patient's home", p.home);
    }
    if (par) {
      if (!p.k) h += chk("ad", "Adopted", p.ad);
      if (i > 0 && !p.k && !G.p[par.kids[i - 1]].k) h += "<label>Twin of " + esc(first(G, G.p[par.kids[i - 1]])) + '?<select data-f="tw">' + opts([["", "No"], ["f", "Yes, not identical"], ["i", "Yes, identical"]], p.tw) + "</select></label>";
      if (par.kids.length > 1) h += '<div class="gn-ord"><span>Birth order: ' + (i + 1) + " of " + par.kids.length + "</span>" + '<button type="button" data-mv="-1"' + (i ? "" : " disabled") + '>&#8249; Older</button><button type="button" data-mv="1"' + (i < par.kids.length - 1 ? "" : " disabled") + ">Younger &#8250;</button></div>";
    }
    h += "</div>";
    if (!p.k) {
      cs.forEach(function (c) {
        var o = first(G, G.p[other(c, id)]);
        h += '<div class="calc gn-f" data-couple="' + esc(c.id) + '"><h2>With ' + esc(o) + '</h2><div class="gn-add">' + add("son", "Son", c.id) + add("dau", "Daughter", c.id) + add("preg", "Pregnancy", c.id) + add("misc", "Miscarriage", c.id) + '</div><div class="two"><label>They are<select data-f="t">' + opts(MAR, c.t) + "</select></label>" +
          field("y", c.t === "s" ? "Separated in" : c.t === "d" ? "Divorced in" : "Since", c.y, NUM(2100)) + '</div><label>Blood relatives before that?<select data-f="rel">' + opts(REL, c.rel) + "</select></label>" +
          (c.rel === "blood relatives" ? field("relt", "How they were related", c.relt, 'maxlength="50"') : "") + "</div>";
      });
      var mine = G.r.filter(function (r) { return r.a === id || r.b === id; }), rest = Object.keys(G.p).filter(function (k) { return k !== id && !G.p[k].k && !mine.some(function (r) { return r.a === k || r.b === k; }); });
      h += '<div class="calc gn-f"><h2>How they get on</h2>' + mine.map(function (r) {
        return '<div class="gn-ord"><span>' + esc(first(G, G.p[r.a === id ? r.b : r.a])) + ": " + LINES.filter(function (l) { return l[0] === r.k; })[0][1].toLowerCase() + '</span><button type="button" data-unrel="' + G.r.indexOf(r) + '">Remove</button></div>';
      }).join("") + (rest.length ? '<div class="two"><label>With<select id="gn-rw">' + opts(rest.map(function (k) { return [k, first(G, G.p[k])]; })) + '</select></label><label>Is<select id="gn-rk">' + opts(LINES) + '</select></label></div><button type="button" class="btn ghost" id="gn-ra">Add this line</button>' : '<p class="small">Add someone else first.</p>') + "</div>";
    }
    if (!pt) h += '<button type="button" class="btn ghost lb-del" id="gn-del">Remove ' + esc(p.n || "this person") + "</button>";
    return h;
  }
  function oneView(g) {
    G = g;
    if (!sel || !G.p[sel]) sel = G.pt;
    var h = '<div class="gn-two"><div class="gn-left"><div class="gn-bar"><button type="button" id="gn-undo">Undo</button><span></span><button type="button" id="gn-out" aria-label="Smaller">&minus;</button><button type="button" id="gn-fit">Fit</button><button type="button" id="gn-in" aria-label="Bigger">+</button></div>' +
      '<div class="gn-paper" id="gn-paper" tabindex="0" aria-label="The genogram"></div></div><div class="gn-right"><p class="small gn-tip">Tap a person on the drawing to change them or add their family.</p><div id="gn-todo-w"></div><div id="gn-panel"></div>' +
      '<div class="calc gn-f" id="gn-sheet"><h2>The drawing</h2><label>Who told you<input data-g="inf" maxlength="80" autocomplete="off" placeholder="e.g. mother and sister" value="' + esc(G.inf) + '"></label><label>Date<input type="date" data-g="d" value="' + esc(G.d) + '"></label>' +
      '<div class="lb-acts"><button type="button" class="btn" id="gn-png">Save as a picture</button>' + (canShare() ? '<button type="button" class="btn ghost" id="gn-share">Share</button>' : "") +
      '<button type="button" class="btn ghost lb-del" id="gn-kill">Delete this genogram</button></div><p class="small" id="gn-msg" role="status"></p></div></div></div>';
    setTimeout(wireOne, 0);
    return { title: "Genogram", lead: "", html: h };
  }
  var S = null;
  function draw(show) {
    var pa = $("gn-paper");
    S = sheet(G, sel);
    pa.innerHTML = S.svg;
    var fit = (pa.clientWidth - 2) / S.w, z = zoom || Math.max(.62, Math.min(1.25, fit)), svg = pa.firstChild;
    svg.setAttribute("width", Math.round(S.w * z)); svg.setAttribute("height", Math.round(S.h * z));
    svg.style.margin = "0 auto"; svg.style.display = "block";
    pa.setAttribute("data-z", z);
    if (show) {
      var x = S.x(sel) * z, y = S.y(sel) * z;
      if (x < pa.scrollLeft + 50 || x > pa.scrollLeft + pa.clientWidth - 50) pa.scrollLeft = x - pa.clientWidth / 2;
      if (y < pa.scrollTop + 40 || y > pa.scrollTop + pa.clientHeight - 70) pa.scrollTop = y - pa.clientHeight / 2;
    }
    $("gn-undo").disabled = !past.length;
    $("gn-todo-w").innerHTML = todo();
  }
  /* .typing lets the drawing scroll away under the keyboard. It is pinned again here, after a tap has done its work:
     pinning it when the box loses focus would slide it over the button being tapped, and the tap would be lost */
  function all() {
    var two = document.querySelector(".gn-two"), pn = $("gn-panel");
    two.classList.remove("typing");
    draw(true); pn.innerHTML = panel();
    var t = pn.getBoundingClientRect().top, top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    if (t < top - 8 || t > innerHeight - 160) pn.scrollIntoView({ block: "start" });
  }
  function keep() { past.push(JSON.stringify([G, sel])); if (past.length > 60) past.shift(); }
  function pick(id) { sel = id; all(); }
  function wireOne() {
    if (!$("gn-paper")) return;
    draw(true); $("gn-panel").innerHTML = panel();
    $("gn-paper").addEventListener("click", function (e) { var t = e.target.closest("[data-p]"); if (t) pick(t.getAttribute("data-p")); });
    $("gn-paper").addEventListener("keydown", function (e) { var t = e.target.closest("[data-p]"); if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(t.getAttribute("data-p")); } });
    $("gn-todo-w").addEventListener("click", function (e) { var t = e.target.closest("[data-go]"); if (t) pick(t.getAttribute("data-go")); });
    function size(f) { zoom = f ? Math.max(.35, Math.min(3, +$("gn-paper").getAttribute("data-z") * f)) : ($("gn-paper").clientWidth - 2) / S.w; draw(true); }
    $("gn-in").addEventListener("click", function () { size(1.25); });
    $("gn-out").addEventListener("click", function () { size(.8); });
    $("gn-fit").addEventListener("click", function () { size(0); });
    $("gn-undo").addEventListener("click", function () {
      if (!past.length) return;
      var b = JSON.parse(past.pop()); G = b[0]; sel = b[1]; save(); all();
      document.querySelectorAll("[data-g]").forEach(function (i) { i.value = G[i.getAttribute("data-g")] || ""; });
    });
    document.querySelector(".gn-right").addEventListener("focusin", function (e) {
      if (e.target.matches("input:not([type=checkbox])")) document.querySelector(".gn-two").classList.add("typing");
    });
    var pn = $("gn-panel"), before = null;
    /* one undo step per box he edits, not per letter */
    pn.addEventListener("focusin", function (e) { if (e.target.matches("[data-f]")) before = JSON.stringify([G, sel]); });
    function edit(e) {
      var t = e.target, f = t.getAttribute("data-f");
      if (!f) return;
      var box = t.closest("[data-couple]"), o = box ? G.c.filter(function (c) { return c.id === box.getAttribute("data-couple"); })[0] : G.p[sel];
      var v = t.type === "checkbox" ? t.checked : t.type === "number" ? (t.value === "" ? "" : Math.max(0, Math.round(+t.value))) : t.value;
      if (String(o[f] == null ? "" : o[f]) === String(v)) return;
      if (before) { past.push(before); before = null; }
      o[f] = v;
      if (f === "dead" && v) o.home = false;
      if (f === "sh" && !v) o.dx = "";
      if (f === "sex") couplesOf(G, sel).forEach(function (c) { var a = G.p[c.a].sex, b = G.p[c.b].sex; if (a === "F" && b !== "F" || b === "M" && a !== "M") { var x = c.a; c.a = c.b; c.b = x; } });
      save(); draw(true);
      if (t.tagName === "SELECT" || t.type === "checkbox") pn.innerHTML = panel();
    }
    pn.addEventListener("input", edit);
    /* the age says where a child goes in the row, once he has finished typing it */
    pn.addEventListener("change", function (e) {
      var f = e.target.getAttribute("data-f");
      if (["age", "dy", "da", "y"].indexOf(f) < 0 || e.target.closest("[data-couple]")) return;
      var par = parentsOf(G, sel), was = par && par.kids.join();
      place(G, sel);
      if (par && par.kids.join() !== was) {
        par.kids.forEach(function (k, i) { if (!i || G.p[k].tw && G.p[par.kids[i - 1]].k) G.p[k].tw = ""; });
        save(); draw(true);
      }
    });
    pn.addEventListener("click", function (e) {
      var b = e.target.closest("button"), n, c;
      if (!b) return;
      if (b.id === "gn-del") {
        var ids = without(G, sel), also = ids.filter(function (k) { return k !== sel; });
        if (also.length && !confirm("This also removes " + also.map(function (k) { return first(G, G.p[k]); }).join(", ") + ", who are only joined to the patient through this person. Remove them all?")) return;
        keep(); drop(G, ids); sel = G.pt; save(); return all();
      }
      if (b.id === "gn-ra") { keep(); G.r.push({ a: sel, b: $("gn-rw").value, k: $("gn-rk").value }); save(); return all(); }
      if (b.hasAttribute("data-unrel")) { keep(); G.r.splice(+b.getAttribute("data-unrel"), 1); save(); return all(); }
      if (b.hasAttribute("data-mv")) {
        keep(); c = parentsOf(G, sel);
        var i = c.kids.indexOf(sel), j = i + +b.getAttribute("data-mv");
        c.kids[i] = c.kids[j]; c.kids[j] = sel;
        G.p[c.kids[Math.min(i, j)]].tw = G.p[c.kids[Math.max(i, j)]].tw = "";
        if (c.kids[Math.max(i, j) + 1]) G.p[c.kids[Math.max(i, j) + 1]].tw = "";
        save(); return all();
      }
      var k = b.getAttribute("data-add");
      if (!k) return;
      keep();
      if (k === "par") n = G.p[addParents(G, sel).a];
      else if (k === "bro" || k === "sis") n = addChild(G, addParents(G, sel), k === "bro" ? "M" : "F");
      else if (k === "mate") { c = addPartner(G, sel); n = G.p[other(c, sel)]; }
      else {
        c = b.getAttribute("data-c"); c = c ? G.c.filter(function (x) { return x.id === c; })[0] : addPartner(G, sel);
        n = addChild(G, c, k === "son" ? "M" : k === "dau" ? "F" : "U", LOST[k] ? k : "");
      }
      sel = n.id; save(); all();
    });
    $("gn-sheet").addEventListener("input", function (e) { var f = e.target.getAttribute("data-g"); if (f && (f !== "d" || e.target.value)) { G[f] = e.target.value; save(); draw(); } });
    function name() { return "genogram-" + ((G.p[G.pt].n || "").replace(/[^A-Za-z0-9]+/g, "") || "patient") + "-" + G.d + ".png"; }
    $("gn-png").addEventListener("click", function () { png().then(function (b) { download(name(), b); $("gn-msg").textContent = "Saved " + name() + " to your Downloads."; }, fail); });
    if ($("gn-share")) $("gn-share").addEventListener("click", function () {
      png().then(function (b) { return navigator.share({ files: [new File([b], name(), { type: "image/png" })] }); }).catch(function (e) { if (e && e.name !== "AbortError") fail(); });
    });
    function fail() { $("gn-msg").textContent = "Couldn't make the picture. Try again, or take a screenshot."; }
    $("gn-kill").addEventListener("click", function () {
      if (!confirm("Delete this genogram? It can't be undone.")) return;
      var d = load(); d.g = d.g.filter(function (x) { return x.id !== G.id; }); store(d);
      location.replace("#/tools/geno");
    });
  }
  function canShare() { try { return !!navigator.canShare && navigator.canShare({ files: [new File(["x"], "a.png", { type: "image/png" })] }); } catch (e) { return false; } }
  function png() {
    return new Promise(function (ok, no) {
      var s = sheet(G), im = new Image(), z = Math.min(3, 8000 / s.w, 8000 / s.h);
      im.onload = function () {
        var c = document.createElement("canvas"); c.width = Math.round(s.w * z); c.height = Math.round(s.h * z);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(function (b) { if (b) ok(b); else no(); }, "image/png");
      };
      im.onerror = no;
      im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s.svg);
    });
  }

  window.GENO = {
    view: function (parts) {
      var g = parts[0] && load().g.filter(function (x) { return x.id === parts[0]; })[0];
      if (!g) return listView();
      if (!G || G.id !== g.id) { sel = null; past = []; zoom = 0; }
      return oneView(g);
    },
    _: { sheet: sheet, layout: layout, person: person, couple: couple, addParents: addParents, addPartner: addPartner, addChild: addChild, blank: blank, example: example, parentsOf: parentsOf }
  };
})();
