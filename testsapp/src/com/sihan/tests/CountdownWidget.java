package com.sihan.tests;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Scanner;

/* Widget (a): days to the next exam or interview Sihan is sitting, and what closes this
   week. Reads admissions/watch.json, the same file the new tracker pages read, with the
   same rules as revamp-preview/cr.js (nextExam, deadlines, SOON = 7 days). Fetched from
   the live site at most every 25 minutes; the copy bundled in the APK covers a first
   add with no signal. Tap: the admissions tracker. */
public class CountdownWidget extends AppWidgetProvider {
    static final String PATH = "admissions/watch.json";
    private static final long SOON = 7 * Widgets.DAY;

    /* 4 x 2: the countdown plus a closing soon / after that column */
    public static class Wide extends CountdownWidget {}

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        drawAll(c);
        final PendingResult pr = goAsync();
        final Context app = c.getApplicationContext();
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    String body = Widgets.fetch(app, PATH, 25 * Widgets.MIN);
                    if (body != null && parse(body) != null) {
                        Widgets.prefs(app).edit().putString("watch", body).apply();
                        drawAll(app);
                    }
                } finally {
                    pr.finish();
                }
            }
        }).start();
    }

    private static final class Ev {
        String name, label, kind;
        long at;
        boolean allday, sitting;
    }

    /* every dated event of a college that is still in play, or null if the file doesn't parse */
    private static List<Ev> parse(String json) {
        try {
            JSONArray cs = new JSONObject(json).getJSONArray("colleges");
            List<Ev> out = new ArrayList<>();
            for (int i = 0; i < cs.length(); i++) {
                JSONObject c = cs.getJSONObject(i);
                if (c.optString("closed").length() > 0) continue;
                JSONArray es = c.optJSONArray("events");
                for (int j = 0; es != null && j < es.length(); j++) {
                    JSONObject e = es.getJSONObject(j);
                    Ev v = new Ev();
                    v.name = c.optString("short", c.optString("name"));
                    v.kind = e.optString("kind");
                    v.label = e.optString("label");
                    v.at = Widgets.iso(e.optString("at"));
                    v.allday = e.optBoolean("allday");
                    v.sitting = "sitting".equals(c.optString("you"));
                    if (v.at > 0) out.add(v);
                }
            }
            Collections.sort(out, new Comparator<Ev>() {
                @Override
                public int compare(Ev a, Ev b) { return Long.compare(a.at, b.at); }
            });
            return out;
        } catch (Exception e) {
            return null;
        }
    }

    private static String bundled(Context c) {
        try {
            InputStream in = c.getAssets().open("watch.json");
            Scanner s = new Scanner(in, "UTF-8").useDelimiter("\\A");
            String t = s.hasNext() ? s.next() : "";
            in.close();
            return t;
        } catch (Exception e) {
            return "";
        }
    }

    static void drawAll(Context c) {
        String json = Widgets.prefs(c).getString("watch", null);
        List<Ev> evs = json == null ? null : parse(json);
        if (evs == null) evs = parse(bundled(c));
        if (evs == null) evs = new ArrayList<>();
        long now = System.currentTimeMillis();
        List<Ev> exams = new ArrayList<>(), closing = new ArrayList<>();
        Ev later = null;
        for (Ev e : evs) {
            if (e.at <= now) continue;
            if (e.sitting && (e.kind.equals("exam") || e.kind.equals("interview"))) exams.add(e);
            else if (e.kind.equals("apply")) {
                if (e.at - now <= SOON) closing.add(e);
                else if (later == null) later = e;
            }
        }
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        m.updateAppWidget(Widgets.ids(c, CountdownWidget.class), views(c, exams, closing, later, now, false));
        m.updateAppWidget(Widgets.ids(c, Wide.class), views(c, exams, closing, later, now, true));
    }

    private static String lower(String s) {
        return s.isEmpty() ? s : Character.toLowerCase(s.charAt(0)) + s.substring(1);
    }

    /* "Form closes" when it's the college being counted down to (its name is on top), else "Christ ... applications close" */
    private static String named(Ev e, List<Ev> exams) {
        return !exams.isEmpty() && exams.get(0).name.equals(e.name) ? e.label : e.name + " " + lower(e.label);
    }

    private static RemoteViews views(Context c, List<Ev> exams, List<Ev> closing, Ev later, long now, boolean wide) {
        RemoteViews v = new RemoteViews(c.getPackageName(), wide ? R.layout.w_countdown_wide : R.layout.w_countdown);
        v.setOnClickPendingIntent(android.R.id.background, Widgets.openUrl(c, 10, Widgets.SITE + "admissions/"));
        if (exams.isEmpty()) {
            v.setTextViewText(R.id.cd_kicker, "Countdown");
            v.setViewVisibility(R.id.cd_count, View.GONE);
            v.setTextViewText(R.id.cd_name, "No exam booked");
            v.setTextViewText(R.id.cd_when, "Tap for what's open");
        } else {
            Ev x = exams.get(0);
            String[] l = Widgets.left(x.at, now);
            v.setTextViewText(R.id.cd_kicker, x.name);
            v.setViewVisibility(R.id.cd_count, View.VISIBLE);
            v.setTextViewText(R.id.cd_n, l[0]);
            v.setTextViewText(R.id.cd_u, l[1]);
            v.setTextViewText(R.id.cd_name, x.label);
            v.setTextViewText(R.id.cd_when, Widgets.when(x.at, x.allday));
        }
        if (!wide) {
            if (closing.isEmpty()) v.setViewVisibility(R.id.cd_close, View.GONE);
            else {
                Ev e = closing.get(0);
                v.setViewVisibility(R.id.cd_close, View.VISIBLE);
                v.setTextViewText(R.id.cd_close, named(e, exams) + ": " + Widgets.when(e.at, e.allday));
            }
            return v;
        }
        /* right column: up to two closing this week (or the next one after that), then the exam after the countdown */
        int[][] rows = {{R.id.cd_r1, R.id.cd_s1}, {R.id.cd_r2, R.id.cd_s2}};
        for (int i = 0; i < 2; i++) {
            Ev e = i < closing.size() ? closing.get(i) : null;
            String title = null, sub = null;
            if (e != null) {
                String[] l = Widgets.left(e.at, now);
                title = named(e, exams);
                sub = Widgets.when(e.at, e.allday) + " · " + l[0] + " " + l[1] + " left";
            } else if (i == 0) {
                title = "Nothing this week";
                sub = later == null ? "No other dates out yet" : "Next: " + later.name + ", " + Widgets.when(later.at, later.allday);
            }
            v.setViewVisibility(rows[i][0], title == null ? View.GONE : View.VISIBLE);
            v.setViewVisibility(rows[i][1], title == null ? View.GONE : View.VISIBLE);
            if (title != null) {
                v.setTextViewText(rows[i][0], title);
                v.setTextViewText(rows[i][1], sub);
            }
        }
        Ev after = exams.size() > 1 ? exams.get(1) : null;
        int vis = after == null ? View.GONE : View.VISIBLE;
        v.setViewVisibility(R.id.cd_k2, vis);
        v.setViewVisibility(R.id.cd_r3, vis);
        v.setViewVisibility(R.id.cd_s3, vis);
        if (after != null) {
            v.setTextViewText(R.id.cd_r3, named(after, exams));
            v.setTextViewText(R.id.cd_s3, Widgets.when(after.at, after.allday));
        }
        return v;
    }
}
