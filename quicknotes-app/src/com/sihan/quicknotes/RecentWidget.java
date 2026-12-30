package com.sihan.quicknotes;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.widget.RemoteViews;

/* Type and Write, with the latest notes under them. */
public class RecentWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        RemoteViews v = ButtonsWidget.buttons(c, R.layout.w_recent);
        v.setRemoteAdapter(R.id.rows, new Intent(c, RowsService.class));
        v.setEmptyView(R.id.rows, R.id.none);
        // mutable, because each row fills in its own note id
        Intent i = new Intent(c, MainActivity.class).setAction("open").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        v.setPendingIntentTemplate(R.id.rows, PendingIntent.getActivity(c, 0, i,
                PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)));
        m.updateAppWidget(ids, v);
        m.notifyAppWidgetViewDataChanged(ids, R.id.rows);
    }

    static void refresh(Context c) {
        AppWidgetManager.getInstance(c).notifyAppWidgetViewDataChanged(ButtonsWidget.ids(c, RecentWidget.class), R.id.rows);
    }
}
