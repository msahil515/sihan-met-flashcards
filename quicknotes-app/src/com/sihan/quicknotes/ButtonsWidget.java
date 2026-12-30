package com.sihan.quicknotes;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/* Type and Write: one tap opens a new note. */
public class ButtonsWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) { m.updateAppWidget(ids, buttons(c, R.layout.w_buttons)); }

    static RemoteViews buttons(Context c, int layout) {
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        v.setOnClickPendingIntent(R.id.type, open(c, "type"));
        v.setOnClickPendingIntent(R.id.write, open(c, "write"));
        return v;
    }

    private static PendingIntent open(Context c, String action) {
        Intent i = new Intent(c, MainActivity.class).setAction(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static int[] ids(Context c, Class<?> w) { return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, w)); }
}
