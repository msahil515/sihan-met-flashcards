package com.sihan.quicknotes;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.util.AtomicFile;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/* Notes are files/notes/<id>.json. Line 1 is the head {t, text, ink}, all a list needs; line 2 is the blocks:
   {s: "typed text"} or {w: width, k: [strokes]}. */
class Store {
    static class Head { String id, text; boolean ink; long t; }

    /* every write goes through here, in order */
    static final ExecutorService IO = Executors.newSingleThreadExecutor();

    private static File dir(Context c) { File d = new File(c.getFilesDir(), "notes"); d.mkdirs(); return d; }
    /* ids are times in ms; other apps can start the main screen with any id, so nothing else becomes a path */
    private static AtomicFile file(Context c, String id) {
        if (!id.matches("[0-9]{1,19}")) throw new IllegalArgumentException("not a note id");
        return new AtomicFile(new File(dir(c), id + ".json"));
    }

    static void write(Context c, String id, String head, String body) throws IOException {
        AtomicFile f = file(c, id);
        FileOutputStream o = f.startWrite();
        try {
            o.write((head + "\n" + body + "\n").getBytes(StandardCharsets.UTF_8));
            f.finishWrite(o);
        } catch (IOException e) {
            f.failWrite(o);
            throw e;
        }
    }

    static void delete(Context c, String id) { file(c, id).delete(); }

    private static BufferedReader open(Context c, String id) throws IOException {
        return new BufferedReader(new InputStreamReader(file(c, id).openRead(), StandardCharsets.UTF_8));
    }

    /* for Sync: the two lines of a note as they are */
    static String[] raw(Context c, String id) throws IOException {
        try (BufferedReader r = open(c, id)) { return new String[]{r.readLine(), r.readLine()}; }
    }

    static boolean exists(Context c, String id) { return times(c).containsKey(id); }

    /* every note there is, with its time; -1 = there, but it cannot be read */
    static Map<String, Long> times(Context c) {
        Map<String, Long> all = new HashMap<>();
        String[] names = dir(c).list();
        if (names == null) throw new IllegalStateException("cannot list the notes"); // not the same as no notes
        for (String name : names) {
            String id = name.replaceFirst("\\.json(\\.new|\\.bak)?$", "");
            if (!id.matches("[0-9]{1,19}")) continue;
            long t = -1;
            try (BufferedReader r = open(c, id)) { t = new JSONObject(r.readLine()).getLong("t"); }
            catch (Exception e) { Log.e("QuickNotes", "cannot read note " + id, e); }
            all.put(id, t);
        }
        return all;
    }

    private static AtomicFile stateFile(Context c) { return new AtomicFile(new File(c.getFilesDir(), "sync.json")); }
    static JSONObject state(Context c) throws Exception {
        if (!stateFile(c).getBaseFile().exists()) return new JSONObject();
        return new JSONObject(new String(stateFile(c).readFully(), StandardCharsets.UTF_8));
    }
    static void state(Context c, JSONObject s) throws IOException {
        AtomicFile f = stateFile(c);
        FileOutputStream o = f.startWrite();
        try { o.write(s.toString().getBytes(StandardCharsets.UTF_8)); f.finishWrite(o); } catch (IOException e) { f.failWrite(o); throw e; }
    }

    static JSONArray body(Context c, String id) throws Exception {
        try (BufferedReader r = open(c, id)) { r.readLine(); return new JSONArray(r.readLine()); }
    }

    static List<Head> list(Context c) {
        List<Head> all = new ArrayList<>();
        String[] names = dir(c).list();
        if (names == null) return all;
        for (String name : names) {
            if (!name.endsWith(".json")) continue;
            String id = name.substring(0, name.length() - 5);
            try (BufferedReader r = open(c, id)) {
                JSONObject o = new JSONObject(r.readLine());
                Head h = new Head();
                h.id = id; h.t = o.getLong("t"); h.text = o.getString("text"); h.ink = o.getBoolean("ink");
                all.add(h);
            } catch (Exception e) { Log.e("QuickNotes", "cannot read note " + id, e); }
        }
        Collections.sort(all, (a, b) -> Long.compare(b.t, a.t));
        return all;
    }

    /* the first drawing of a note, cropped to its ink */
    static Bitmap thumb(Context c, String id, int w, int h) {
        try {
            JSONArray blocks = body(c, id);
            List<Stroke> ink = new ArrayList<>();
            for (int i = 0; i < blocks.length() && ink.isEmpty(); i++) {
                JSONArray k = blocks.getJSONObject(i).optJSONArray("k");
                for (int j = 0; k != null && j < k.length(); j++) ink.add(Stroke.decode(k.getString(j)));
            }
            if (ink.isEmpty()) return null;
            RectF box = new RectF(ink.get(0).box);
            for (Stroke s : ink) box.union(s.box.left, s.box.top, s.box.right, s.box.bottom);
            box.inset(-3, -3);
            float scale = Math.min(c.getResources().getDisplayMetrics().density * 0.65f, w / box.width());
            Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            Canvas v = new Canvas(b);
            v.scale(scale, scale);
            v.translate(-box.left, -box.top);
            Paint p = Stroke.paint();
            for (Stroke s : ink) {
                if ((s.box.top - box.top) * scale > h) continue;
                p.setColor(c.getColor(InkView.COLORS[s.color]));
                s.draw(v, p);
            }
            return b;
        } catch (Exception e) {
            Log.e("QuickNotes", "cannot draw note " + id, e);
            return null;
        }
    }

    static String when(Context c, long t) {
        Calendar a = Calendar.getInstance(), b = Calendar.getInstance();
        b.setTimeInMillis(t);
        boolean year = a.get(Calendar.YEAR) == b.get(Calendar.YEAR);
        if (year && a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR)) return android.text.format.DateFormat.getTimeFormat(c).format(new Date(t));
        return new SimpleDateFormat(year ? "d MMM" : "d MMM yyyy", Locale.getDefault()).format(new Date(t));
    }
}
