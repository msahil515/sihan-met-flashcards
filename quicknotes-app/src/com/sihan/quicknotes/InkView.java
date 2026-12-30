package com.sihan.quicknotes;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;

import java.util.ArrayList;
import java.util.List;

/* A stretch of a note for the pen. Finished strokes sit in tile layers, only the line being drawn repaints. */
class InkView extends ViewGroup {
    static final int[] COLORS = {R.color.ink0, R.color.ink1, R.color.ink2, R.color.ink3};
    private static final int TILE = 1024;
    private static final int ROOM = 200, TIGHT = 20; // free space under the ink, in dp

    interface Host {
        boolean fingerDraws();
        boolean erasing();
        int color();
        void penDown(boolean stylus);
        void changed(InkView v, List<Stroke> before);
        void penUp();
        void tap(InkView v);
    }

    private final Host host;
    private final float density;
    private final Paint paint = Stroke.paint();
    List<Stroke> strokes = new ArrayList<>(); // replaced, never edited, so undo can keep old lists
    float base; // width in units; the ink scales with the view from there
    boolean tight; // typed text follows below
    private Stroke cur;
    private List<Stroke> before; // while erasing
    private float ex, ey;
    private int mode; // 0 nothing, 1 draw, 2 erase, 3 maybe a tap

    InkView(Context c, Host host) {
        super(c);
        this.host = host;
        density = getResources().getDisplayMetrics().density;
        setWillNotDraw(true);
    }

    private float scale() { return base > 0 ? getMeasuredWidth() / base : density; }

    void set(List<Stroke> list) {
        strokes = list;
        requestLayout();
        for (int i = 0; i < getChildCount(); i++) getChildAt(i).invalidate();
    }

    @Override
    protected void onMeasure(int ws, int hs) {
        int w = MeasureSpec.getSize(ws), old = getMeasuredWidth();
        if (strokes.isEmpty() && cur == null) base = w / density;
        float bottom = 0;
        for (Stroke s : strokes) bottom = Math.max(bottom, s.box.bottom);
        int h = Math.round(bottom * (base > 0 ? w / base : density) + (tight ? TIGHT : ROOM) * density);
        if (MeasureSpec.getMode(hs) == MeasureSpec.EXACTLY) h = MeasureSpec.getSize(hs);
        setMeasuredDimension(w, h);
        int tiles = (h + TILE - 1) / TILE;
        while (getChildCount() < tiles) addView(new Tile(getContext()));
        while (getChildCount() > tiles) removeViewAt(getChildCount() - 1);
        for (int i = 0; i < tiles; i++) {
            getChildAt(i).measure(MeasureSpec.makeMeasureSpec(w, MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(TILE, MeasureSpec.EXACTLY));
            if (w != old) getChildAt(i).invalidate();
        }
    }

    @Override
    protected void onLayout(boolean changed, int l, int t, int r, int b) {
        for (int i = 0; i < getChildCount(); i++) getChildAt(i).layout(0, i * TILE, r - l, (i + 1) * TILE);
    }

    private class Tile extends View {
        Tile(Context c) { super(c); setLayerType(LAYER_TYPE_HARDWARE, null); }

        @Override
        protected void onDraw(Canvas c) {
            float k = scale(), top = getTop() / k, bottom = getBottom() / k;
            c.translate(0, -getTop());
            c.scale(k, k);
            for (Stroke s : strokes) if (s.box.bottom >= top - 4 && s.box.top <= bottom + 4) InkView.this.draw(c, s);
        }
    }

    private void draw(Canvas c, Stroke s) {
        paint.setColor(getContext().getColor(COLORS[s.color]));
        s.draw(c, paint);
    }

    @Override
    protected void dispatchDraw(Canvas c) {
        super.dispatchDraw(c);
        if (cur == null) return;
        c.save();
        c.clipRect(0, 0, getWidth(), getHeight());
        c.scale(scale(), scale());
        draw(c, cur);
        c.restore();
    }

    static boolean isPen(MotionEvent e) {
        int t = e.getToolType(0);
        return t == MotionEvent.TOOL_TYPE_STYLUS || t == MotionEvent.TOOL_TYPE_ERASER;
    }

    @Override
    public boolean onTouchEvent(MotionEvent e) {
        int a = e.getActionMasked();
        boolean pen = isPen(e), side = (e.getButtonState() & MotionEvent.BUTTON_STYLUS_PRIMARY) != 0;
        // Samsung sends 211, 213, 212 for down, move, up while the S Pen button is held
        if (a >= 211 && a <= 213) { side = true; a = a == 211 ? MotionEvent.ACTION_DOWN : a == 213 ? MotionEvent.ACTION_MOVE : MotionEvent.ACTION_UP; }
        float k = scale();
        switch (a) {
            case MotionEvent.ACTION_DOWN:
                if (!pen && !host.fingerDraws()) { mode = 3; return true; }
                getParent().requestDisallowInterceptTouchEvent(true);
                requestUnbufferedDispatch(e);
                host.penDown(pen);
                if (side || e.getToolType(0) == MotionEvent.TOOL_TYPE_ERASER || host.erasing()) {
                    mode = 2; before = strokes; ex = e.getX() / k; ey = e.getY() / k;
                    erase(ex, ey);
                } else {
                    mode = 1; cur = new Stroke(host.color());
                    point(e.getX() / k, e.getY() / k, pen ? e.getPressure() : 0.5f);
                }
                return true;
            case MotionEvent.ACTION_POINTER_DOWN:
                // a second finger means scrolling, not drawing
                if (!pen && (mode == 1 || mode == 2)) {
                    cur = null;
                    if (mode == 2 && before != strokes) host.changed(this, before);
                    mode = 0;
                    invalidate();
                    getParent().requestDisallowInterceptTouchEvent(false);
                }
                return true;
            case MotionEvent.ACTION_MOVE:
                if (mode != 1 && mode != 2) return true;
                for (int i = 0; i < e.getHistorySize(); i++) move(e.getHistoricalX(i) / k, e.getHistoricalY(i) / k, pen ? e.getHistoricalPressure(i) : 0.5f);
                move(e.getX() / k, e.getY() / k, pen ? e.getPressure() : 0.5f);
                return true;
            case MotionEvent.ACTION_CANCEL:
                if (mode == 1 && !pen) { cur = null; mode = 0; invalidate(); return true; }
                // a cancelled pen line is kept: fall through
            case MotionEvent.ACTION_UP:
                int was = mode;
                mode = 0;
                if (was == 3 && a == MotionEvent.ACTION_UP) host.tap(this);
                if (was == 1) {
                    List<Stroke> old = strokes;
                    strokes = new ArrayList<>(old);
                    strokes.add(cur);
                    for (int i = 0; i < getChildCount(); i++) {
                        View t = getChildAt(i);
                        if (cur.box.bottom * k >= t.getTop() - 12 && cur.box.top * k <= t.getBottom() + 12) t.invalidate();
                    }
                    cur = null;
                    tight = false;
                    invalidate();
                    requestLayout();
                    host.changed(this, old);
                } else if (was == 2 && before != strokes) {
                    requestLayout();
                    host.changed(this, before);
                }
                if (was == 1 || was == 2) host.penUp();
                return true;
        }
        return true;
    }

    private void move(float x, float y, float pressure) {
        if (mode == 1) { point(x, y, pressure); return; }
        int steps = Math.max(1, (int) (Math.hypot(x - ex, y - ey) / 4));
        for (int i = 1; i <= steps; i++) erase(ex + (x - ex) * i / steps, ey + (y - ey) * i / steps);
        ex = x; ey = y;
    }

    private void point(float x, float y, float pressure) {
        cur.add(Math.max(0, Math.min(base, x)), Math.max(0, Math.min(getHeight() / scale(), y)), pressure);
        invalidate();
    }

    private void erase(float x, float y) {
        List<Stroke> left = new ArrayList<>();
        for (Stroke s : strokes) if (!s.near(x, y, 7)) left.add(s);
        if (left.size() == strokes.size()) return;
        strokes = left;
        for (int i = 0; i < getChildCount(); i++) getChildAt(i).invalidate();
    }
}
