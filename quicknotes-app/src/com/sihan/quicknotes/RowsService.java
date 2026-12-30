package com.sihan.quicknotes;

import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;

import java.util.ArrayList;
import java.util.List;

public class RowsService extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent i) { return new Rows(getApplicationContext()); }

    private static class Rows implements RemoteViewsFactory {
        private final Context c;
        private List<Store.Head> notes = new ArrayList<>();

        Rows(Context c) { this.c = c; }

        @Override public void onCreate() {}
        @Override public void onDestroy() {}
        @Override public void onDataSetChanged() {
            List<Store.Head> all = Store.list(c);
            notes = all.subList(0, Math.min(20, all.size()));
        }
        @Override public int getCount() { return notes.size(); }
        @Override public RemoteViews getLoadingView() { return null; }
        @Override public int getViewTypeCount() { return 1; }
        @Override public long getItemId(int i) { return i < notes.size() ? Long.parseLong(notes.get(i).id) : i; }
        @Override public boolean hasStableIds() { return true; }

        @Override
        public RemoteViews getViewAt(int i) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_row);
            if (i >= notes.size()) return v;
            Store.Head h = notes.get(i);
            boolean typed = !h.text.isEmpty();
            float d = c.getResources().getDisplayMetrics().density;
            v.setViewVisibility(R.id.title, typed ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.ink, typed ? View.GONE : View.VISIBLE);
            if (typed) v.setTextViewText(R.id.title, h.text);
            else v.setImageViewBitmap(R.id.ink, Store.thumb(c, h.id, (int) (220 * d), (int) (38 * d)));
            v.setTextViewText(R.id.when, Store.when(c, h.t));
            v.setOnClickFillInIntent(R.id.row, new Intent().putExtra("id", h.id));
            return v;
        }
    }
}
