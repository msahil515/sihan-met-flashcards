package com.sihan.tests;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import org.json.JSONObject;

/* Widget (b): today's questions against the daily goal, the best score on the last mock,
   and Continue, which opens that mock. The numbers live in the web app's localStorage, so
   MainActivity runs JS below every time the app goes to the background and hands the
   result to save(). Questions done reset to 0 on a new day even before the app is opened. */
public class PrepWidget extends AppWidgetProvider {
    /* 4 x 2: the day on the left, the last mock and Continue on the right */
    public static class Wide extends PrepWidget {}

    /* reads window.TAPP (tests-app/app.js). 20 = DAILY_GOAL there. Day key = its today(). */
    static final String JS = "(function(){var T=window.TAPP;if(!T)return null;var m=T.meta(),d=new Date(),"
            + "k=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(),o={day:k,done:m.days[k]||0,goal:20},id=m.last;"
            + "if(id&&T.P[id]){var r=T.getRun(id),Q=T.P[id].questions,a=0;for(var i in r.ans)if(Q[+i])a++;"
            + "o.id=id;o.title=T.title_of(id);o.answered=a;o.n=Q.length;o.finished=!!r.done;if(m.best[id]!=null)o.best=m.best[id];}"
            + "return o;})()";

    /* v: what evaluateJavascript returned for JS */
    static void save(Context c, String v) {
        try {
            JSONObject o = new JSONObject(v);
            Widgets.prefs(c).edit().putString("prep", o.toString()).apply();
            drawAll(c);
        } catch (Exception e) { /* "null": the page wasn't the Tests app yet */ }
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        drawAll(c);
    }

    static void drawAll(Context c) {
        JSONObject o;
        try { o = new JSONObject(Widgets.prefs(c).getString("prep", "")); } catch (Exception e) { o = null; }
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        m.updateAppWidget(Widgets.ids(c, PrepWidget.class), views(c, o, false));
        m.updateAppWidget(Widgets.ids(c, Wide.class), views(c, o, true));
    }

    private static RemoteViews views(Context c, JSONObject o, boolean wide) {
        RemoteViews v = new RemoteViews(c.getPackageName(), wide ? R.layout.w_prep_wide : R.layout.w_prep);
        v.setOnClickPendingIntent(android.R.id.background, Widgets.openApp(c, 20, null));
        int goal = o == null ? 20 : o.optInt("goal", 20);
        int done = o != null && Widgets.dayKey().equals(o.optString("day")) ? o.optInt("done") : 0;
        v.setTextViewText(R.id.pr_n, String.valueOf(done));
        v.setTextViewText(R.id.pr_u, "of " + goal + " today");
        v.setProgressBar(R.id.pr_bar, goal, Math.min(done, goal), false);
        if (wide) v.setTextViewText(R.id.pr_left, done >= goal ? "Daily goal done" : (goal - done) + " to go");

        String id = o == null ? null : o.optString("id", null);
        if (id == null) {
            if (wide) {
                v.setTextViewText(R.id.pr_title, o == null ? "Open Tests once" : "No mock started yet");
                v.setTextViewText(R.id.pr_best, o == null ? "Your day and last mock show here after that" : "Pick a paper to start");
            } else v.setTextViewText(R.id.pr_best, o == null ? "Open Tests once and your day shows here" : "No mock started yet");
            v.setTextViewText(R.id.pr_go, o == null ? "Open Tests" : "Pick a paper");
        } else {
            String best = o.has("best") ? "best " + o.optInt("best") + "%" : "no finished score yet";
            /* "DIMHANS Mock 1 (7 Dec entrance)" -> "DIMHANS Mock 1", to fit */
            String title = o.optString("title").replaceAll("\\s*\\(.*?\\)", "");
            if (wide) {
                v.setTextViewText(R.id.pr_title, title);
                v.setTextViewText(R.id.pr_best, o.optInt("answered") + " of " + o.optInt("n") + " answered · " + best);
            } else {
                String what = o.has("best") ? "Best " + o.optInt("best") + "%" : o.optInt("answered") + " of " + o.optInt("n");
                v.setTextViewText(R.id.pr_best, what + " · " + title);
            }
            v.setTextViewText(R.id.pr_go, o.optBoolean("finished") ? "Open last mock" : "Continue");
        }
        v.setOnClickPendingIntent(R.id.pr_go, Widgets.openApp(c, 21, id));
        return v;
    }
}
