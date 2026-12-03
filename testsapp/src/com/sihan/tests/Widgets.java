package com.sihan.tests;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/* Shared bits for the home screen widgets (CountdownWidget, PrepWidget, WaitingWidget):
   a background fetch of a live-site file (ETag, so an unchanged file costs a 304), and
   the date words the new tracker pages use (revamp-preview/cr.js: when). */
final class Widgets {
    static final String SITE = "https://msahil515.github.io/sihan-met-flashcards/";
    static final long MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
    /* PendingIntent.FLAG_IMMUTABLE, required from Android 12 */
    private static final int PI_FLAGS = PendingIntent.FLAG_UPDATE_CURRENT | 0x04000000;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("widgets", Context.MODE_PRIVATE);
    }

    /* SITE + path when it changed since the last fetch, else null (unchanged, offline, error).
       At most one request per maxAge. Call off the main thread. */
    static String fetch(Context c, String path, long maxAge) {
        SharedPreferences p = prefs(c);
        long now = System.currentTimeMillis();
        if (now - p.getLong("at:" + path, 0) < maxAge) return null;
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(SITE + path).openConnection();
            h.setConnectTimeout(8000);
            h.setReadTimeout(8000);
            String tag = p.getString("etag:" + path, null);
            if (tag != null) h.setRequestProperty("If-None-Match", tag);
            int code = h.getResponseCode();
            if (code == 304) {
                p.edit().putLong("at:" + path, now).apply();
                return null;
            }
            if (code != 200) return null;
            InputStream in = h.getInputStream();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            in.close();
            p.edit().putString("etag:" + path, h.getHeaderField("ETag")).putLong("at:" + path, now).apply();
            return out.toString("UTF-8");
        } catch (Exception e) {
            return null;
        } finally {
            if (h != null) h.disconnect();
        }
    }

    static int[] ids(Context c, Class<?> provider) {
        return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, provider));
    }

    static PendingIntent openUrl(Context c, int req, String url) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, req, i, PI_FLAGS);
    }

    static PendingIntent openApp(Context c, int req, String mock) {
        Intent i = new Intent(c, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (mock != null) i.setAction("com.sihan.tests.CONTINUE").putExtra(MainActivity.MOCK_EXTRA, mock);
        return PendingIntent.getActivity(c, req, i, PI_FLAGS);
    }

    /* "2026-12-07T11:00:00+05:30" -> epoch ms, or -1 */
    static long iso(String s) {
        try {
            s = s.replaceFirst("Z$", "+0000").replaceFirst("([+-]\\d\\d):(\\d\\d)$", "$1$2");
            return new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssZ", Locale.US).parse(s).getTime();
        } catch (Exception e) {
            return -1;
        }
    }

    /* time left as one number and a unit: minutes under an hour, hours under two days, else
       calendar days, so "4 days" on Thursday for a Monday exam, as the Tests app's own home says */
    static String[] left(long at, long now) {
        long ms = at - now;
        if (ms <= 0) return new String[]{"0", "min"};
        if (ms < HOUR) return new String[]{String.valueOf(Math.max(1, ms / MIN)), "min"};
        if (ms < 2 * DAY) {
            long h = ms / HOUR;
            return new String[]{String.valueOf(h), h == 1 ? "hour" : "hours"};
        }
        return new String[]{String.valueOf(Math.round((midnight(at) - midnight(now)) / (double) DAY)), "days"};
    }

    private static long midnight(long t) {
        Calendar d = Calendar.getInstance();
        d.setTimeInMillis(t);
        d.set(Calendar.HOUR_OF_DAY, 0);
        d.set(Calendar.MINUTE, 0);
        d.set(Calendar.SECOND, 0);
        d.set(Calendar.MILLISECOND, 0);
        return d.getTimeInMillis();
    }

    /* "Today, 5:00 PM" / "Mon 7 Dec, 11:00 AM" / "Sun 28 Mar 2027" (year only when it isn't this year) */
    static String when(long at, boolean allday) {
        Calendar d = Calendar.getInstance(), now = Calendar.getInstance();
        d.setTimeInMillis(at);
        int year = now.get(Calendar.YEAR);
        String day;
        if (sameDay(d, now)) day = "Today";
        else {
            now.add(Calendar.DAY_OF_YEAR, 1);
            if (sameDay(d, now)) day = "Tomorrow";
            else day = new SimpleDateFormat(d.get(Calendar.YEAR) == year ? "EEE d MMM" : "EEE d MMM yyyy", Locale.ENGLISH).format(new Date(at));
        }
        return allday ? day : day + ", " + new SimpleDateFormat("h:mm a", Locale.ENGLISH).format(new Date(at)).toUpperCase(Locale.ENGLISH);
    }

    private static boolean sameDay(Calendar a, Calendar b) {
        return a.get(Calendar.YEAR) == b.get(Calendar.YEAR) && a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR);
    }

    /* same key as today() in tests-app/app.js: "2026-12-3" */
    static String dayKey() {
        Calendar d = Calendar.getInstance();
        return d.get(Calendar.YEAR) + "-" + (d.get(Calendar.MONTH) + 1) + "-" + d.get(Calendar.DAY_OF_MONTH);
    }
}
