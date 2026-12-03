package com.sihan.tests;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/* Widget (d): how many cards are under "Waiting on you" on the progress page, read from
   the TASKS list in progress/index.html (the same list revamp-preview/cr.js reads), at
   most every 25 minutes. Tap: the progress page, scrolled to that list. */
public class WaitingWidget extends AppWidgetProvider {
    static final String PATH = "progress/index.html";
    private static final Pattern GROUP = Pattern.compile("\\{\\s*group:\\s*\"");
    private static final Pattern TITLE = Pattern.compile("[{,]\\s*t:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"");

    /* 4 x 2: the count plus the first few questions */
    public static class Wide extends WaitingWidget {}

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
                    if (body != null) {
                        Widgets.prefs(app).edit().putString("waiting", parse(body).toString()).apply();
                        drawAll(app);
                    }
                } finally {
                    pr.finish();
                }
            }
        }).start();
    }

    /* {n, titles, g}; n = -1 when the page no longer has the list (shown as a dash, never a stale count) */
    static JSONObject parse(String html) {
        JSONObject o = new JSONObject();
        try {
            o.put("n", -1);
            int at = html.indexOf("group: \"Waiting on you");
            if (at < 0) return o;
            Matcher g = GROUP.matcher(html);
            int index = 0, end = -1;
            while (g.find()) {
                if (g.start() < at) index++;
                else if (g.start() > at) { end = g.start(); break; }
            }
            if (end < 0) end = html.indexOf("\n];", at);
            if (end < 0) return o;
            JSONArray titles = new JSONArray();
            Matcher t = TITLE.matcher(html.substring(at, end));
            while (t.find()) titles.put(plain(t.group(1)));
            o.put("n", titles.length()).put("titles", titles).put("g", index - 1);
        } catch (Exception e) { /* keeps n = -1 */ }
        return o;
    }

    private static String plain(String js) {
        return js.replace("\\\"", "\"").replace("\\'", "'").replace("\\\\", "\\").replaceAll("<[^>]*>", "")
                .replace("&amp;", "&").replace("&quot;", "\"").replace("&#39;", "'").replace("&lt;", "<").replace("&gt;", ">").replace("&nbsp;", " ");
    }

    static void drawAll(Context c) {
        JSONObject o;
        try { o = new JSONObject(Widgets.prefs(c).getString("waiting", "")); } catch (Exception e) { o = null; }
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        m.updateAppWidget(Widgets.ids(c, WaitingWidget.class), views(c, o, false));
        m.updateAppWidget(Widgets.ids(c, Wide.class), views(c, o, true));
    }

    private static RemoteViews views(Context c, JSONObject o, boolean wide) {
        RemoteViews v = new RemoteViews(c.getPackageName(), wide ? R.layout.w_waiting_wide : R.layout.w_waiting);
        int n = o == null ? -1 : o.optInt("n", -1), g = o == null ? -1 : o.optInt("g", -1);
        v.setOnClickPendingIntent(android.R.id.background, Widgets.openUrl(c, 30, Widgets.SITE + "progress/" + (n >= 0 && g >= 0 ? "#g" + g : "")));
        v.setTextViewText(R.id.wt_n, n < 0 ? "–" : String.valueOf(n));
        v.setTextViewText(R.id.wt_u, n < 0 ? (o == null ? "Needs internet once" : "Open the progress page")
                : n == 0 ? "Nothing waiting on you" : (n == 1 ? "needs an answer" : "need an answer") + (wide ? "" : " from you"));
        v.setTextViewText(R.id.wt_tap, n > 0 ? "Tap to answer them" : "Tap to open progress");
        if (!wide) return v;
        JSONArray titles = o == null ? null : o.optJSONArray("titles");
        int count = titles == null ? 0 : titles.length();
        int shown = Math.min(count, 3);
        int[] rows = {R.id.wt_i1, R.id.wt_i2, R.id.wt_i3};
        for (int i = 0; i < rows.length; i++) {
            v.setViewVisibility(rows[i], i < shown ? View.VISIBLE : View.GONE);
            if (i < shown) v.setTextViewText(rows[i], "• " + titles.optString(i));
        }
        v.setViewVisibility(R.id.wt_more, count > shown ? View.VISIBLE : View.GONE);
        if (count > shown) v.setTextViewText(R.id.wt_more, "+" + (count - shown) + " more");
        return v;
    }
}
