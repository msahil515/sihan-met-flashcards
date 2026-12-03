package com.sihan.namelock;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.util.Scanner;
import java.util.TimeZone;

/* Widget (c): a Name Lock card to flip. Front: the card's clue with the answer blanked out
   (qd from data.js, what the game itself asks); back: the name, who and when, and on the
   wide size the line that tells it apart from its lookalike. A new card every 3 hours of
   local time (0, 3, 6 ... o'clock), picked the same way on every update, so a late update
   still shows the right card. Tap flips; a new card always starts face up.
   assets/widget-cards.json is cut from name-lock/data.js by namelock-app/build.py. */
public class CardWidget extends AppWidgetProvider {
    private static final String FLIP = "com.sihan.namelock.WIDGET_FLIP";
    private static final long SLOT = 3 * 60 * 60 * 1000L;
    /* the 2 x 2 card only takes clues and names that fit it ("Psychoneuroimmunology" goes to the wide one) */
    private static final int SMALL_MAX = 160, SMALL_WORD = 14;
    private static JSONArray cards;

    /* 4 x 2: room for the longer clues and the "tell" line on the back */
    public static class Wide extends CardWidget {}

    boolean wide() {
        return this instanceof Wide;
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, views(c, id, wide()));
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (!FLIP.equals(i.getAction())) {
            super.onReceive(c, i);
            return;
        }
        int id = i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (id == AppWidgetManager.INVALID_APPWIDGET_ID) return;
        SharedPreferences p = prefs(c);
        long slot = slot();
        p.edit().putLong("flip:" + id, p.getLong("flip:" + id, -1) == slot ? -1 : slot).apply();
        AppWidgetManager.getInstance(c).updateAppWidget(id, views(c, id, wide()));
    }

    @Override
    public void onDeleted(Context c, int[] ids) {
        SharedPreferences.Editor e = prefs(c).edit();
        for (int id : ids) e.remove("flip:" + id);
        e.apply();
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("widget", Context.MODE_PRIVATE);
    }

    private static long slot() {
        long now = System.currentTimeMillis();
        return (now + TimeZone.getDefault().getOffset(now)) / SLOT;
    }

    private static synchronized JSONArray cards(Context c) {
        if (cards == null) {
            try {
                InputStream in = c.getAssets().open("widget-cards.json");
                cards = new JSONArray(new Scanner(in, "UTF-8").useDelimiter("\\A").next());
                in.close();
            } catch (Exception e) {
                cards = new JSONArray();
            }
        }
        return cards;
    }

    /* the card for this slot: a fixed shuffle step through the deck */
    private static JSONObject pick(Context c, long slot, boolean wide) {
        JSONArray a = cards(c);
        int n = a.length();
        if (n == 0) return null;
        int start = (int) Math.floorMod(slot * 2654435761L, (long) n);
        for (int k = 0; k < n; k++) {
            JSONObject o = a.optJSONObject((start + k) % n);
            if (o != null && (wide || o.optString("q").length() <= SMALL_MAX && longestWord(o.optString("n")) <= SMALL_WORD)) return o;
        }
        return a.optJSONObject(start);
    }

    private static int longestWord(String name) {
        int longest = 0;
        for (String w : name.split("[\\s/-]+")) longest = Math.max(longest, w.length());
        return longest;
    }

    /* a long word shrinks the name instead of breaking mid-word */
    private static float nameSize(String name, boolean wide) {
        if (wide) return 20;
        return longestWord(name) > 10 ? 15 : 18;
    }

    private RemoteViews views(Context c, int id, boolean wide) {
        RemoteViews v = new RemoteViews(c.getPackageName(), wide ? R.layout.w_card_wide : R.layout.w_card);
        Intent flip = new Intent(c, getClass()).setAction(FLIP).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        /* FLAG_IMMUTABLE (0x04000000), required from Android 12; one PendingIntent per widget */
        v.setOnClickPendingIntent(android.R.id.background,
                PendingIntent.getBroadcast(c, id, flip, PendingIntent.FLAG_UPDATE_CURRENT | 0x04000000));
        long slot = slot();
        JSONObject o = pick(c, slot, wide);
        if (o == null) return v;
        boolean back = prefs(c).getLong("flip:" + id, -1) == slot;
        v.setInt(android.R.id.background, "setBackgroundResource", back ? R.drawable.w_bg_back : R.drawable.w_bg);
        v.setViewVisibility(R.id.nl_q, back ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.nl_n, back ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.nl_w, back ? View.VISIBLE : View.GONE);
        boolean tell = back && wide && o.optString("t").length() > 0;
        v.setViewVisibility(R.id.nl_t, tell ? View.VISIBLE : View.GONE);
        if (back) {
            String who = o.optString("w"), year = o.optString("y");
            v.setTextViewText(R.id.nl_k, "Answer");
            v.setTextViewText(R.id.nl_n, o.optString("n"));
            v.setTextViewTextSize(R.id.nl_n, TypedValue.COMPLEX_UNIT_SP, nameSize(o.optString("n"), wide));
            v.setTextViewText(R.id.nl_w, who.isEmpty() ? year : year.isEmpty() ? who : who + ", " + year);
            v.setViewVisibility(R.id.nl_w, who.isEmpty() && year.isEmpty() ? View.GONE : View.VISIBLE);
            if (tell) v.setTextViewText(R.id.nl_t, o.optString("t"));
            v.setTextViewText(R.id.nl_h, "Tap to flip back");
        } else {
            v.setTextViewText(R.id.nl_k, o.optString("c"));
            v.setTextViewText(R.id.nl_q, o.optString("q"));
            v.setTextViewText(R.id.nl_h, "Tap to flip");
        }
        return v;
    }
}
