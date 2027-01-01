package com.sihan.quicknotes;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/* Drive sync (Sihan, 30 Dec 2026: "You can make a drive sync for all of them"). Same Google sign-in and hidden Drive
   folder as the web apps' course/drive-sync.js; build.py takes the client id from there, and with no id this stays off.

   Each device writes only its own files, one per note it has changed, qn-<device>-<note>, and reads the others', so
   only changed notes travel and nothing can be overwritten there. The file's properties say which note (n), its version
   (v, a time), the other device's version it was made from (b), and whether it is a delete (x). The newer version wins.
   If both devices changed a note before they synced, the older one is kept as a second note.

   State, per note: v = version, b, mine = changed on this device, up = the version of mine that is in Drive, h = the time
   in the saved note at that point (another time there now means it was edited since), x = deleted. */
class Sync {
    private static final String AUTH = "https://oauth2.googleapis.com/", DRIVE = "https://www.googleapis.com/";
    private static final String SCOPE = "https://www.googleapis.com/auth/drive.file";
    private static final ExecutorService NET = Executors.newSingleThreadExecutor();

    static volatile String open; // the note on the screen: never replaced under his pen
    static volatile boolean waiting, busy; // waiting = a newer version of the open note is in Drive
    static volatile String error = "";
    private static volatile boolean queued;

    static class Problem extends IOException { Problem(String s) { super(s); } }

    static boolean on() { return !Client.ID.isEmpty(); }
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("sync", Context.MODE_PRIVATE); }
    static boolean signedIn(Context c) { return prefs(c).contains("rt"); }
    static long last(Context c) { return prefs(c).getLong("last", 0); }
    static void signOut(Context c) { prefs(c).edit().remove("rt").remove("at").remove("exp").apply(); error = ""; }

    /* ---------- Google ---------- */

    /* the client's secret: this code is public, so he pastes it once per device */
    private static String secret(Context c) { return Client.SECRET.isEmpty() ? prefs(c).getString("cs", "") : Client.SECRET; }
    static boolean hasSecret(Context c) { return !secret(c).isEmpty(); }

    /* asks Google with a made-up sign-in: a wrong secret is refused before the sign-in is even looked at. Ends with null, or what went wrong */
    static void setSecret(Context c, String typed, java.util.function.Consumer<String> end) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("GOCSPX-[\\w-]{10,}").matcher(typed);
        if (!m.find()) { end.accept("That isn't the client secret. It starts with GOCSPX-"); return; }
        final String s = m.group();
        new Thread(() -> {
            String bad = null;
            try {
                String e = form(c, "token", "client_secret", s, "grant_type", "refresh_token", "refresh_token", "check").optString("error");
                if (e.equals("invalid_client")) bad = "Google says that secret is wrong. Copy the whole thing and paste it again.";
                else if (!e.equals("invalid_grant")) bad = "Google sign-in failed: " + e;
                else prefs(c).edit().putString("cs", s).apply();
            } catch (Exception e) { Log.w("QuickNotes", "secret", e); bad = "No internet. Try again when you're online."; }
            end.accept(bad);
        }).start();
    }

    private static byte[] http(String method, String url, String token, String type, byte[] body) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        try {
            h.setConnectTimeout(20000); h.setReadTimeout(60000);
            h.setRequestMethod(method);
            if (token != null) h.setRequestProperty("Authorization", "Bearer " + token);
            if (body != null) {
                h.setDoOutput(true);
                h.setRequestProperty("Content-Type", type);
                h.setFixedLengthStreamingMode(body.length);
                h.getOutputStream().write(body);
            }
            int code = h.getResponseCode();
            InputStream in = code < 400 ? h.getInputStream() : h.getErrorStream();
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            for (int n; in != null && (n = in.read(buf)) > 0; ) o.write(buf, 0, n);
            // the sign-in answers 4xx with a reason to read; Drive's are failures
            if (code >= 400 && token != null) throw new Problem(o.toString("UTF-8").contains("storageQuota") ? "Your Google Drive is full." : "Drive answered " + code + ".");
            return o.toByteArray();
        } finally { h.disconnect(); }
    }

    private static JSONObject form(Context c, String path, String... kv) throws IOException, JSONException {
        StringBuilder b = new StringBuilder("client_id=" + Client.ID);
        if (path.equals("token") && !String.join(" ", kv).contains("client_secret")) b.append("&client_secret=").append(secret(c));
        for (int i = 0; i < kv.length; i += 2) b.append('&').append(kv[i]).append('=').append(URLEncoder.encode(kv[i + 1], "UTF-8"));
        return new JSONObject(new String(http("POST", AUTH + path, null, "application/x-www-form-urlencoded", b.toString().getBytes(StandardCharsets.UTF_8)), StandardCharsets.UTF_8));
    }

    private static void keep(Context c, JSONObject j) throws JSONException {
        SharedPreferences.Editor e = prefs(c).edit();
        if (j.has("refresh_token")) e.putString("rt", j.getString("refresh_token"));
        e.putString("at", j.getString("access_token")).putLong("exp", System.currentTimeMillis() + (j.getLong("expires_in") - 60) * 1000).apply();
    }

    private static String token(Context c) throws IOException, JSONException {
        SharedPreferences p = prefs(c);
        String rt = p.getString("rt", null);
        if (rt == null) throw new Problem("");
        if (p.getLong("exp", 0) > System.currentTimeMillis()) return p.getString("at", "");
        JSONObject j = form(c, "token", "grant_type", "refresh_token", "refresh_token", rt);
        if ("invalid_grant".equals(j.optString("error"))) { signOut(c); throw new Problem("Google signed this device out. Sign in again."); }
        if ("invalid_client".equals(j.optString("error"))) { signOut(c); prefs(c).edit().remove("cs").apply(); throw new Problem("That client secret no longer works. Paste the new one and sign in again."); }
        if (!j.has("access_token")) throw new Problem("Google sign-in failed: " + j.optString("error_description", j.optString("error")));
        if (!signedIn(c)) throw new Problem(""); // signed out while this was asking
        keep(c, j);
        return j.getString("access_token");
    }

    interface Code { void show(String code, String url); }

    /* asks for a code, shows it, and waits until he has typed it on Google's page. Ends with null, or what went wrong */
    static void signIn(Context c, Code code, java.util.function.Consumer<String> end) {
        new Thread(() -> {
            String bad = "That code ran out. Get a new one.";
            try {
                JSONObject d = form(c, "device/code", "scope", SCOPE);
                if (!d.has("device_code")) throw new Problem("Google sign-in failed: " + d.optString("error_description", d.optString("error")));
                code.show(d.getString("user_code"), d.getString("verification_url"));
                long wait = d.optLong("interval", 5) * 1000, stop = System.currentTimeMillis() + d.getLong("expires_in") * 1000;
                while (System.currentTimeMillis() < stop) {
                    Thread.sleep(wait);
                    JSONObject j;
                    try { j = form(c, "token", "grant_type", "urn:ietf:params:oauth:grant-type:device_code", "device_code", d.getString("device_code")); }
                    catch (IOException e) { continue; } // offline for a moment
                    if (j.has("access_token")) { keep(c, j); bad = null; break; }
                    String e = j.optString("error");
                    if (e.equals("slow_down")) wait += 5000;
                    else if (!e.equals("authorization_pending")) throw new Problem(e.equals("access_denied") ? "Sign-in was cancelled." : "Google sign-in failed: " + e);
                }
            } catch (Problem e) { bad = e.getMessage();
            } catch (Exception e) { Log.w("QuickNotes", "sign in", e); bad = "No internet. Try again when you're online."; }
            end.accept(bad);
        }).start();
    }

    /* ---------- one sync ---------- */

    static class Remote { String file, dev, note; long v, b; boolean x; }

    private static List<Remote> files(String token) throws IOException, JSONException {
        List<Remote> all = new ArrayList<>();
        String page = "";
        do {
            JSONObject j = new JSONObject(new String(http("GET", DRIVE + "drive/v3/files?spaces=drive&pageSize=1000&q=" + URLEncoder.encode("mimeType != 'application/vnd.google-apps.folder' and trashed = false", "UTF-8")
                    + "&fields=nextPageToken,files(id,name,appProperties)" + (page.isEmpty() ? "" : "&pageToken=" + URLEncoder.encode(page, "UTF-8")), token, null, null), StandardCharsets.UTF_8));
            JSONArray a = j.getJSONArray("files");
            for (int i = 0; i < a.length(); i++) {
                JSONObject f = a.getJSONObject(i), p = f.optJSONObject("appProperties");
                if (p == null || !p.optString("n").matches("[0-9]{1,19}")) continue;
                Remote r = new Remote();
                r.file = f.getString("id"); r.dev = p.getString("d"); r.note = p.getString("n");
                r.v = p.getLong("v"); r.b = p.getLong("b"); r.x = p.getString("x").equals("1");
                all.add(r);
            }
            page = j.optString("nextPageToken");
        } while (!page.isEmpty());
        return all;
    }

    /* the Study sync folder in his Drive, made the first time */
    private static String folder(String token) throws IOException, JSONException {
        String type = "application/vnd.google-apps.folder";
        JSONArray a = new JSONObject(new String(http("GET", DRIVE + "drive/v3/files?spaces=drive&q=" + URLEncoder.encode("name = 'Study sync' and mimeType = '" + type + "' and trashed = false", "UTF-8")
                + "&fields=files(id)", token, null, null), StandardCharsets.UTF_8)).getJSONArray("files");
        if (a.length() > 0) return a.getJSONObject(0).getString("id");
        byte[] meta = new JSONObject().put("name", "Study sync").put("mimeType", type).toString().getBytes(StandardCharsets.UTF_8);
        return new JSONObject(new String(http("POST", DRIVE + "drive/v3/files", token, "application/json", meta), StandardCharsets.UTF_8)).getString("id");
    }

    /* reads and writes of notes happen in Store's own line, so they never cross one of the editor's saves */
    private static <T> T disk(Callable<T> f) throws Exception {
        try { return Store.IO.submit(f).get(); } catch (ExecutionException e) { throw e.getCause() instanceof Exception ? (Exception) e.getCause() : e; }
    }

    private static JSONObject entry(long v, long b, boolean mine, long h, boolean x) throws JSONException {
        return new JSONObject().put("v", v).put("b", b).put("mine", mine).put("up", 0).put("h", h).put("x", x);
    }

    /* what changed on this device since the last look */
    private static void look(Context c, JSONObject st) throws JSONException {
        Map<String, Long> here = Store.times(c);
        long now = System.currentTimeMillis();
        for (Map.Entry<String, Long> n : here.entrySet()) {
            JSONObject e = st.optJSONObject(n.getKey());
            long h = n.getValue();
            if (h < 0) continue; // cannot be read: neither changed nor deleted
            if (e == null) st.put(n.getKey(), entry(h, 0, true, h, false));
            else if (e.getBoolean("x") || e.getLong("h") != h) change(e, Math.max(h, e.getLong("v") + 1), h, false);
        }
        for (java.util.Iterator<String> i = st.keys(); i.hasNext(); ) {
            String id = i.next();
            JSONObject e = st.getJSONObject(id);
            if (!e.getBoolean("x") && !here.containsKey(id)) change(e, Math.max(now, e.getLong("v") + 1), 0, true);
        }
    }
    private static void change(JSONObject e, long v, long h, boolean x) throws JSONException {
        if (!e.getBoolean("mine")) e.put("b", e.getLong("v"));
        e.put("v", v).put("mine", true).put("h", h).put("x", x);
    }

    /* take in one newer version from the other device. False = he is in that note, so later */
    private static boolean take(Context c, JSONObject st, Remote r, String text) throws Exception {
        look(c, st); // he may have saved while it was downloading
        JSONObject e = st.optJSONObject(r.note);
        if (e != null && e.getLong("v") >= r.v) return true;
        if (r.note.equals(open)) return false;
        boolean clash = e != null && e.getBoolean("mine") && !e.getBoolean("x") && e.getLong("v") > r.b;
        if (clash && r.x) { e.put("b", r.v).put("v", r.v + 1); return true; } // deleted there, written in here: it stays
        if (clash) {
            String[] mine = Store.raw(c, r.note);
            if (!mine[1].equals(text.split("\n", 2)[1].trim())) {
                long id = System.currentTimeMillis();
                while (Store.exists(c, String.valueOf(id))) id++;
                Store.write(c, String.valueOf(id), mine[0], mine[1]);
            }
        }
        long h = 0;
        if (r.x) Store.delete(c, r.note);
        else {
            String[] s = text.split("\n", 2);
            h = new JSONObject(s[0]).getLong("t");
            new JSONArray(s[1]); // whole, or it is not written
            Store.write(c, r.note, s[0], s[1].trim());
        }
        st.put(r.note, entry(r.v, r.v, false, h, r.x));
        return true;
    }

    private static boolean run(Context c) throws Exception {
        SharedPreferences p = prefs(c);
        String me = p.getString("device", null), token = token(c);
        if (me == null) p.edit().putString("device", me = UUID.randomUUID().toString()).apply();
        final String dev = me;
        JSONObject st = disk(() -> { JSONObject s = Store.state(c); look(c, s); Store.state(c, s); return s; });
        Map<String, Remote> newest = new TreeMap<>(), mine = new HashMap<>();
        for (Remote r : files(token)) {
            if (r.dev.equals(dev)) { mine.put(r.note, r); continue; }
            Remote o = newest.get(r.note);
            if (o == null || r.v > o.v) newest.put(r.note, r);
        }
        boolean later = false, changed = false;
        for (Remote r : newest.values()) {
            JSONObject e = st.optJSONObject(r.note);
            if (e == null && r.x || e != null && e.getLong("v") >= r.v) continue;
            if (r.note.equals(open)) { later = true; continue; }
            String text = r.x ? "" : new String(http("GET", DRIVE + "drive/v3/files/" + r.file + "?alt=media", token, null, null), StandardCharsets.UTF_8);
            if (disk(() -> { boolean ok = take(c, st, r, text); Store.state(c, st); return ok; })) changed = true; else later = true;
        }
        waiting = later;
        disk(() -> { look(c, st); return null; }); // copies made above
        List<String> ids = new ArrayList<>();
        for (java.util.Iterator<String> i = st.keys(); i.hasNext(); ) ids.add(i.next());
        String folder = null;
        for (String id : ids) {
            JSONObject e = st.getJSONObject(id);
            long v = e.getLong("v");
            if (!e.getBoolean("mine") || e.getLong("up") == v) continue;
            boolean x = e.getBoolean("x");
            Remote f = mine.get(id);
            if (f == null || f.v != v) {
                String[] s = x ? null : disk(() -> Store.exists(c, id) ? Store.raw(c, id) : null);
                if (s == null && !x) continue; // deleted this moment: the next sync says so
                JSONObject meta = new JSONObject().put("appProperties", new JSONObject().put("n", id).put("d", dev).put("v", "" + v).put("b", "" + e.getLong("b")).put("x", x ? "1" : "0"));
                if (f == null) {
                    if (folder == null) folder = folder(token);
                    meta.put("name", "qn-" + dev + "-" + id).put("parents", new JSONArray().put(folder));
                }
                String cut = "qn" + UUID.randomUUID();
                byte[] body = ("--" + cut + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + meta + "\r\n--" + cut + "\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n"
                        + (x ? "" : s[0] + "\n" + s[1]) + "\r\n--" + cut + "--\r\n").getBytes(StandardCharsets.UTF_8);
                http(f == null ? "POST" : "PATCH", DRIVE + "upload/drive/v3/files" + (f == null ? "" : "/" + f.file) + "?uploadType=multipart", token, "multipart/related; boundary=" + cut, body);
            }
            e.put("up", v);
            disk(() -> { Store.state(c, st); return null; });
        }
        disk(() -> { Store.state(c, st); return null; });
        p.edit().putLong("last", System.currentTimeMillis()).apply();
        return changed;
    }

    /* done runs on this thread, with whether any note here changed. False = nothing started, so done will not run */
    static boolean now(Context any, java.util.function.Consumer<Boolean> done) {
        final Context c = any.getApplicationContext();
        if (!on() || !signedIn(c) || queued) return false;
        queued = true;
        NET.execute(() -> {
            queued = false; // a save from here on needs another sync
            busy = true;
            boolean changed = false;
            try { changed = run(c); error = ""; }
            catch (Problem e) { error = e.getMessage(); }
            catch (IOException e) { error = "Couldn't reach Google. It tries again by itself."; Log.w("QuickNotes", "sync", e); }
            catch (Exception e) { error = "Sync stopped: " + e.getMessage(); Log.e("QuickNotes", "sync", e); }
            busy = false;
            done.accept(changed);
        });
        return true;
    }
}
