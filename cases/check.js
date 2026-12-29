/* Structure check for data.js: node cases/check.js */
const { D, SETS, STEPS, CASES, VS } = require("./data.js"), assert = require("assert"), ids = new Set();
for (const c of CASES) {
  const [id, story, , o, vs] = c, [s, k] = id.split("-"), m = x => assert(x, id);
  m(c.length === 5 && !ids.has(id)); ids.add(id);
  m(SETS.some(x => x[0] === s) && STEPS.some(x => x[0] === k)); m(story.split(" ").length < 60);
  m(o.length === 3 && new Set(o.map(x => x[0])).size === 3); m(!vs || VS[vs]);
  for (const [a, w] of o) { m(a.length > 2 || D[a]); m(!/[{}|]/.test(w.replace(/\{[^{}|]+\|[^{}|]+\}/g, ""))); }
}
for (const k in VS) assert(D[VS[k][0]] && D[VS[k][1]] && VS[k][3].every(r => r.length === 3), k);
assert(!/[\u2013\u2014]/.test(require("fs").readFileSync(__dirname + "/data.js", "utf8")), "dash");
console.log(CASES.length + " cases, " + Object.keys(VS).length + " pairs, ok");
