/* Drive sync for Notes, Textbooks, the M.Clin.Psy app and ICD-11 Diagnosis (Sihan, 30 Dec 2026: "You can make a drive sync for all of them").
   The four share one origin, so they share one localStorage and one IndexedDB: this one file syncs all of them, and
   signing in once in the M.Clin.Psy app (Tools, Sync) is enough for a device.

   Each device writes only its own file, dev-<id>.json, in a folder called Study sync in Sihan's Drive, and reads the others.
   Nothing is ever written by two devices, so nothing can be overwritten there.

   Everything synced is an item, id -> [time changed, value]; value null = deleted; the newer time wins. The apps don't
   know about this: each sync compares what is on the device with what was there last time (IndexedDB "drive-sync"), and
   whatever differs was changed here. A whole key that has vanished is put back, not treated as deleting everything in it.

   Patient data (logbook, genograms, saved cases) leaves the device only encrypted, AES-GCM with a key from the passphrase. No
   passphrase on a device = its patient data stays where it is. A case changed on both devices before they synced is
   kept twice, so nothing written about a patient is lost.

   Quick Notes is an Android app and does its own syncing (quicknotes-app Sync.java), in the same folder, as qn- files.

   Sign-in is Google's code sign-in for devices, because it is the one that keeps a web page signed in. It can only open
   files it made itself (drive.file; Google refuses the hidden app folder, drive.appdata, for this kind of sign-in). CLIENT is a "TVs and Limited Input devices" client; with no id, all of this stays off.
   The client also has a secret, which Google wants for every sign-in. This code is public, so Sihan pastes it once per device. */
window.DriveSync = (function () {
  "use strict";
  var CLIENT = { id: "393606245709-5vtr772hk9kc4p3gd2m71f1ubl0e8rse.apps.googleusercontent.com", secret: "" };
  if (window.DRIVE_CLIENT) CLIENT = window.DRIVE_CLIENT;   /* the tests put theirs here */
  var AUTH = "https://oauth2.googleapis.com/", DRIVE = "https://www.googleapis.com/", SCOPE = "https://www.googleapis.com/auth/drive.file";
  var AKEY = "ds-auth", SKEY = "ds-secret", PKEY = "ds-pass", DKEY = "ds-device";
  var MAPS = ["nfe:prog", "nfe:place", "nfe:secs", "nfe:opens", "nfe:spread", "pn-prog", "pn-at", "mclinpsy-viva"];   /* one item per book or question */
  var WHOLE = ["nfe:last", "nfe:recent", "pn-last", "pn-recent", "mclinpsy-rules-calc"];
  var LISTS = { "mclinpsy-logbook-v1": "e", "mclinpsy-geno-v1": "g", "icddx-cases": "" };   /* patient data: one item per entry; "" = the key is the list itself */
  var CASES = "icddx-cases";
  var CAL = "mclinpsy-cal-v1";
  var api = { on: !!CLIENT.id, busy: false, err: "", need: "", onchange: null };

  function get(k) { return localStorage.getItem(k); }
  function parse(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function secret(id) { return Object.keys(LISTS).indexOf(id.split("|")[0]) >= 0; }
  /* what may come in unlocked: only the keys above, never the sign-in or the passphrase, and patient data only from the locked part */
  function plain(id, v) {
    var k = id.split("|")[0];
    if (/__proto__|constructor|prototype/.test(id)) return false;
    if (k === "mark") return v === null || okMark(v) && v.id === id.slice(5);
    if (k === CAL) return /^(own|set|hide)$/.test(id.split("|")[1]);
    /* places and counts: numbers, book ids and part ids, so nothing that could be read as HTML */
    return MAPS.indexOf(k) >= 0 ? !/[<>&]|\\"/.test(id + JSON.stringify(v)) : WHOLE.indexOf(k) >= 0 && !/[<>&]/.test(v);
  }
  function okMark(it) {   /* must match valid() in marks.js */
    return it && typeof it.id === "string" && typeof it.slug === "string" && typeof it.o === "number" && it.c >= 0 && it.c < 4 &&
      [it.q, it.p, it.s].every(function (v) { return typeof v === "string"; }) &&
      (it.k === "h" ? typeof it.x === "string" : it.k === "p" && it.f > 0 && Array.isArray(it.d) && it.d.length > 1 && it.d.every(isFinite));
  }
  function tell() { if (api.onchange) api.onchange(); }
  function b64(buf) { var s = ""; new Uint8Array(buf).forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s); }
  function unb64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }

  /* ---------- what is on this device ---------- */
  function idb(name, store, opt, index) {
    return new Promise(function (ok, no) {
      var r = indexedDB.open(name, 1);
      r.onupgradeneeded = function () { var s = r.result.createObjectStore(store, opt); if (index) s.createIndex(index, index); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error); };
    });
  }
  function tx(db, store, mode, fn) {
    return new Promise(function (ok, no) {
      var t = db.transaction(store, mode), r = fn(t.objectStore(store));
      t.oncomplete = function () { db.close(); ok(r && r.result); };
      t.onerror = t.onabort = function () { db.close(); no(t.error); };
    });
  }
  function marksDB() { return idb("nfe-marks", "marks", { keyPath: "id" }, "slug"); }   /* must match marks.js */
  function stateDB() { return idb("drive-sync", "kv"); }
  async function loadState() { return (await tx(await stateDB(), "kv", "readonly", function (s) { return s.get("state"); })) || { items: {}, seen: {}, up: "" }; }
  async function saveState(st) { await tx(await stateDB(), "kv", "readwrite", function (s) { s.put(st, "state"); }); }

  /* localStorage as items, and the keys that are there at all */
  function collect() {
    var L = {}, there = {};
    function add(k, o) { Object.keys(o || {}).forEach(function (s) { L[k + "|" + s] = o[s]; }); }
    MAPS.forEach(function (k) { var o = parse(get(k)); if (o && typeof o === "object") { there[k] = 1; add(k, o); } });
    WHOLE.forEach(function (k) { if (get(k) !== null) { there[k] = 1; L[k + "|"] = get(k); } });
    Object.keys(LISTS).forEach(function (k) {
      var d = parse(get(k));
      var a = listIn(k, d);
      if (Array.isArray(a)) { there[k] = 1; a.forEach(function (x) { L[k + "|" + x.id] = x; }); }
    });
    var c = parse(get(CAL));
    if (c && Array.isArray(c.own)) {
      there[CAL] = 1;
      c.own.forEach(function (x) { L[CAL + "|own|" + x.id] = x; });
      ["set", "hide"].forEach(function (p) { add(CAL + "|" + p, c[p]); });
    }
    return { L: L, there: there };
  }
  function listIn(k, d) { return LISTS[k] ? d && d[LISTS[k]] : d; }
  function putList(a, id, v) {
    var i = a.findIndex(function (x) { return String(x.id) === id; });
    if (v === null) { if (i >= 0) a.splice(i, 1); } else if (i < 0) a.push(v); else a[i] = v;
  }
  /* write the items that differ back into localStorage, one key at a time */
  function apply(ch) {
    var by = {};
    Object.keys(ch).forEach(function (id) { var k = id.split("|")[0]; (by[k] = by[k] || []).push([id.slice(k.length + 1), ch[id]]); });
    Object.keys(by).forEach(function (k) {
      var d = parse(get(k));
      if (WHOLE.indexOf(k) >= 0) { if (by[k][0][1] === null) localStorage.removeItem(k); else localStorage.setItem(k, by[k][0][1]); return; }
      if (k in LISTS) {
        if (!Array.isArray(listIn(k, d))) { if (LISTS[k]) { d = d || {}; d[LISTS[k]] = []; } else d = []; }
        by[k].forEach(function (x) { putList(listIn(k, d), x[0], x[1]); });
      } else if (k === CAL) {
        d = Object.assign({ own: [], set: {}, hide: {} }, d);
        by[k].forEach(function (x) {
          var p = x[0].split("|")[0], s = x[0].slice(p.length + 1);
          if (p === "own") putList(d.own, s, x[1]); else if (x[1] === null) delete d[p][s]; else d[p][s] = x[1];
        });
      } else {
        d = d || {};
        by[k].forEach(function (x) { if (x[1] === null) delete d[x[0]]; else d[x[0]] = x[1]; });
        /* Notes in scroll mode keeps the place in pixels, which mean nothing on another screen: drop them and it uses the fraction */
        if (k === "nfe:place") { var px = parse(get("nfe:scroll")) || {}; by[k].forEach(function (x) { delete px[x[0]]; }); localStorage.setItem("nfe:scroll", JSON.stringify(px)); }
      }
      localStorage.setItem(k, JSON.stringify(d));
    });
    if (api.applied) api.applied();   /* ICD-11 Diagnosis holds its cases in memory: it must read them again before it saves */
  }

  /* ---------- merging ---------- */
  function stamp(v) {
    if (typeof v === "string") v = parse(v);   /* pn-last is kept as its text; nfe:last is only a name */
    return [v && v.t, v && v.u, v && v.at].find(function (t) { return typeof t === "number" && t > 1e12; }) || 1;
  }
  /* the first sync of a device can't know when most things were changed: on a tie the further point wins, on both sides alike */
  function beats(a, b) {
    if (a[0] !== b[0]) return a[0] > b[0];
    if (typeof a[1] === "number" && typeof b[1] === "number") return a[1] > b[1];
    return JSON.stringify(a[1]) > JSON.stringify(b[1]);
  }
  /* A case is [time, value, from]: from = the other device's version this one was changed from, 0 if none.
     Mine is about to be replaced by R. If R wasn't made from mine, both were changed: mine stays, as a copy or, if R is a delete, as it is. */
  function keepMine(items, id, R, me) {
    var m = items[id];
    if (id.indexOf(CASES + "|") !== 0 || !m || !m[1] || m[3] !== me || m[0] <= (R[2] || 0) || same(m[1], R[1])) return false;
    if (R[1] === null) { items[id] = [R[0] + 1, m[1], R[0], me]; return true; }
    var n = "c" + Date.now() + Math.floor(Math.random() * 1000), c = Object.assign({}, m[1], { id: n, code: ((m[1].code || "No code") + " (other copy)").slice(0, 40) });
    items[CASES + "|" + n] = [m[0], c, 0, me];
    return false;
  }
  function noteLocal(items, L, there, me) {
    var now = Date.now(), first = !Object.keys(items).length;
    function put(id, t, v, old) { return id.indexOf(CASES + "|") ? [t, v] : [t, v, !old ? 0 : old[3] === me ? old[2] : old[0], me]; }
    Object.keys(L).forEach(function (id) {
      if (!items[id]) items[id] = put(id, first ? stamp(L[id]) : now, L[id], 0);
      else if (!same(items[id][1], L[id])) items[id] = put(id, Math.max(id.indexOf(CASES + "|") ? now : stamp(L[id]), items[id][0] + 1), L[id], items[id]);   /* a case knows when it was last changed */
    });
    Object.keys(items).forEach(function (id) {
      if (!(id in L) && items[id][1] !== null && there[id.split("|")[0]]) items[id] = put(id, Math.max(now, items[id][0] + 1), null, items[id]);
    });
  }

  /* ---------- the passphrase ---------- */
  var KEYS = {};
  function keyFor(salt) {
    var p = get(PKEY), id = salt + p;
    return KEYS[id] || (KEYS[id] = crypto.subtle.importKey("raw", new TextEncoder().encode(p), "PBKDF2", false, ["deriveKey"]).then(function (k) {
      return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: unb64(salt), iterations: 600000 }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    }));
  }
  async function lock(o, salt) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, await keyFor(salt), new TextEncoder().encode(JSON.stringify(o)));
    return { salt: salt, iv: b64(iv), ct: b64(ct) };
  }
  async function unlock(s) {
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(s.iv) }, await keyFor(s.salt), unb64(s.ct))));
  }

  /* ---------- Google ---------- */
  function form(path, o) {
    o.client_id = CLIENT.id;
    if (path === "token" && !o.client_secret) o.client_secret = CLIENT.secret || get(SKEY) || "";
    return fetch(AUTH + path, { method: "POST", body: new URLSearchParams(o) }).then(function (r) { return r.json(); });
  }
  function keep(a, j) { a.at = j.access_token; a.exp = Date.now() + (j.expires_in - 60) * 1000; localStorage.setItem(AKEY, JSON.stringify(a)); return a; }
  async function token() {
    var a = parse(get(AKEY));
    if (a.exp > Date.now()) return a.at;
    var j = await form("token", { grant_type: "refresh_token", refresh_token: a.rt });
    if (j.error === "invalid_grant") { localStorage.removeItem(AKEY); throw new Error("Google signed this device out. Sign in again."); }
    if (j.error === "invalid_client") { [AKEY, SKEY].forEach(function (k) { localStorage.removeItem(k); }); throw new Error("That client secret no longer works. Paste the new one and sign in again."); }
    if (!j.access_token) throw new Error("Google sign-in failed: " + (j.error_description || j.error));
    return get(AKEY) ? keep(a, j).at : j.access_token;
  }
  async function drive(path, opt) {
    opt = opt || {};
    opt.headers = Object.assign({ authorization: "Bearer " + await token() }, opt.headers);
    var r = await fetch(DRIVE + path, opt);
    if (!r.ok) throw new Error(r.status === 403 && /storageQuota/.test(await r.text()) ? "Your Google Drive is full." : "Drive answered " + r.status + ".");
    return r;
  }
  async function files() {
    var out = [], page = "";
    do {
      var j = await (await drive("drive/v3/files?spaces=drive&pageSize=100&q=" + encodeURIComponent("mimeType != 'application/vnd.google-apps.folder' and trashed = false") + "&fields=nextPageToken,files(id,name,modifiedTime)" + (page && "&pageToken=" + page))).json();
      out = out.concat(j.files); page = j.nextPageToken || "";
    } while (page);
    return out.filter(function (f) { return /^dev-/.test(f.name); });
  }
  async function folder() {
    var type = "application/vnd.google-apps.folder";
    var j = await (await drive("drive/v3/files?spaces=drive&q=" + encodeURIComponent("name = 'Study sync' and mimeType = '" + type + "' and trashed = false") + "&fields=files(id)")).json();
    return j.files.length ? j.files[0].id : (await (await drive("drive/v3/files", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Study sync", mimeType: type }) })).json()).id;
  }
  async function upload(id, name, text) {
    if (!id) id = (await (await drive("drive/v3/files", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: name, parents: [await folder()] }) })).json()).id;
    await drive("upload/drive/v3/files/" + id + "?uploadType=media", { method: "PATCH", headers: { "content-type": "application/json" }, body: text });
  }

  /* ---------- one sync ---------- */
  async function run() {
    var me = get(DKEY);
    if (!me) localStorage.setItem(DKEY, me = crypto.randomUUID());
    var st = await loadState(), all = await files(), mine = all.find(function (f) { return f.name === "dev-" + me + ".json"; }), need = "", got = [];
    for (var f of all) {
      if (f === mine || st.seen[f.id] === f.modifiedTime) continue;
      var d = await (await drive("drive/v3/files/" + f.id + "?alt=media")).text();
      d = d ? parse(d) : { items: {} };   /* empty: that device is between making its file and filling it */
      if (!d || !d.items) throw new Error("Couldn't read the copy from your other device.");
      Object.keys(d.items).forEach(function (id) { if (!plain(id, d.items[id][1])) delete d.items[id]; });
      if (d.sec && !get(PKEY)) need = "pass";
      else if (d.sec) await unlock(d.sec).then(function (s) { Object.keys(s).forEach(function (id) { if (secret(id)) d.items[id] = s[id]; }); }, function () { need = "wrong"; });
      /* the installed ICD-11 Diagnosis app has a storage of its own and only wants the cases */
      if (window.DRIVE_ONLY) Object.keys(d.items).forEach(function (id) { if (id.split("|")[0] !== window.DRIVE_ONLY) delete d.items[id]; });
      got.push(d.items);
      if (!need) st.seen[f.id] = f.modifiedTime;
    }
    /* from reading localStorage to writing it nothing waits, so nothing the apps save in between can be lost */
    var marks = await tx(await marksDB(), "marks", "readonly", function (s) { return s.getAll(); });
    var c = collect();
    c.there.mark = 1;
    marks.forEach(function (m) { c.L["mark|" + m.id] = m; });
    noteLocal(st.items, c.L, c.there, me);
    got.forEach(function (R) { Object.keys(R).forEach(function (id) { if ((!st.items[id] || beats(R[id], st.items[id])) && !keepMine(st.items, id, R[id], me)) st.items[id] = R[id]; }); });
    var ls = {}, mk = [], n = 0;
    Object.keys(st.items).forEach(function (id) {
      var v = st.items[id][1], here = id in c.L ? c.L[id] : null;
      if (same(v, here)) return;
      n++;
      if (id.indexOf("mark|") === 0) mk.push([id.slice(5), v]); else ls[id] = v;
    });
    apply(ls);
    if (mk.length) await tx(await marksDB(), "marks", "readwrite", function (s) { mk.forEach(function (m) { if (m[1]) s.put(m[1]); else s.delete(m[0]); }); });
    await saveState(st);

    var open = {}, sec = {};
    Object.keys(st.items).sort().forEach(function (id) { (secret(id) ? sec : open)[id] = st.items[id]; });
    var hasSec = Object.keys(sec).length, pass = get(PKEY);
    if (hasSec && !pass) need = need || "pass";
    /* a wrong passphrase must not put a second lock on the patient data */
    var sendSec = hasSec && pass && need !== "wrong";
    var sum = b64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([open, sendSec ? [sec, pass] : 0]))));
    if (!mine || st.up !== sum) {
      st.salt = st.salt || b64(crypto.getRandomValues(new Uint8Array(16)));
      await upload(mine && mine.id, "dev-" + me + ".json", JSON.stringify({ v: 1, items: open, sec: sendSec ? await lock(sec, st.salt) : null }));
      st.up = sum;
      await saveState(st);
    }
    api.need = need;
    localStorage.setItem("ds-last", Date.now());
    return n;
  }
  /* asked: he tapped something, so wait for a sync another page is doing; the ones on a timer just skip */
  api.now = function (asked) {
    if (!api.on || !get(AKEY) || !navigator.onLine) return Promise.resolve();
    return navigator.locks.request("drive-sync", asked === true ? {} : { ifAvailable: true }, async function (l) {
      if (!l) return;
      api.busy = true; tell();
      try { await run(); api.err = ""; } catch (e) { api.err = e.message; console.warn("drive sync", e); }
      api.busy = false; tell();
    });
  };

  /* ---------- signing in ---------- */
  api.signedIn = function () { return !!get(AKEY); };
  api.last = function () { return +get("ds-last") || 0; };
  api.hasPass = function () { return !!get(PKEY); };
  api.hasSecret = function () { return !!(CLIENT.secret || get(SKEY)); };
  api.setSecret = async function (t) {   /* asks Google with a made-up sign-in: a wrong secret is refused before the sign-in is even looked at */
    var m = /GOCSPX-[\w-]{10,}/.exec(t);
    if (!m) throw new Error("That isn't the client secret. It starts with GOCSPX-");
    var j = await form("token", { client_secret: m[0], grant_type: "refresh_token", refresh_token: "check" });
    if (j.error === "invalid_client") throw new Error("Google says that secret is wrong. Copy the whole thing and paste it again.");
    if (j.error !== "invalid_grant") throw new Error("Google sign-in failed: " + (j.error_description || j.error));
    localStorage.setItem(SKEY, m[0]);
  };
  api.signIn = async function (show) {   /* show(code, url): the code to type on Google's page */
    var d = await form("device/code", { scope: SCOPE }), wait = (d.interval || 5) * 1000, end = Date.now() + d.expires_in * 1000;
    if (!d.device_code) throw new Error("Google sign-in failed: " + (d.error_description || d.error));
    show(d.user_code, d.verification_url);
    while (Date.now() < end) {
      await new Promise(function (ok) { setTimeout(ok, wait); });
      var j;
      try { j = await form("token", { grant_type: "urn:ietf:params:oauth:grant-type:device_code", device_code: d.device_code }); } catch (e) { continue; }   /* offline for a moment */
      if (j.error === "slow_down") wait += 5000;
      else if (j.error && j.error !== "authorization_pending") throw new Error(j.error === "access_denied" ? "Sign-in was cancelled." : "Google sign-in failed: " + j.error);
      else if (j.access_token) { keep({ rt: j.refresh_token }, j); return api.now(true); }
    }
    throw new Error("That code ran out. Get a new one.");
  };
  api.signOut = function () { [AKEY, PKEY].forEach(function (k) { localStorage.removeItem(k); }); api.need = api.err = ""; tell(); };
  api.setPass = async function (p) {
    localStorage.setItem(PKEY, p);
    var st = await loadState(); st.seen = {}; await saveState(st);   /* read the other devices again, with it */
    return api.now(true);
  };

  if (api.on) {
    setTimeout(api.now, 1500);
    setInterval(function () { if (!document.hidden) api.now(); }, 180000);
    document.addEventListener("visibilitychange", api.now);
    window.addEventListener("online", api.now);
  }
  return api;
})();
