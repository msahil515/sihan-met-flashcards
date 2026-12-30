package com.sihan.quicknotes;

import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;

import java.util.Arrays;

/* One pen line. Points are x, y, pressure in the units of its ink block; finished strokes never change. */
class Stroke {
    static final float WIDTH = 2.4f;
    final int color; // index into the pen colours, so ink follows light and dark mode
    float[] p = new float[96];
    int n; // points
    final RectF box = new RectF();
    private String enc;

    Stroke(int color) { this.color = color; }

    void add(float x, float y, float pressure) {
        if (n > 0 && Math.hypot(x - p[n * 3 - 3], y - p[n * 3 - 2]) < 0.5) return;
        if (n * 3 == p.length) p = Arrays.copyOf(p, p.length * 2);
        p[n * 3] = x; p[n * 3 + 1] = y; p[n * 3 + 2] = Math.max(0.05f, Math.min(1, pressure));
        if (n++ == 0) box.set(x, y, x, y); else box.union(x, y);
    }

    private static float width(float pressure) { return WIDTH * (0.45f + 1.1f * pressure); }

    /* curves through the midpoints, so fast writing stays round */
    void draw(Canvas c, Paint paint) {
        paint.setStrokeWidth(width(p[2]));
        if (n == 1) { c.drawPoint(p[0], p[1], paint); return; }
        float px = p[0], py = p[1];
        for (int i = 1; i < n; i++) {
            float cx = p[i * 3 - 3], cy = p[i * 3 - 2], x = p[i * 3], y = p[i * 3 + 1];
            boolean last = i == n - 1;
            float ex = last ? x : (cx + x) / 2, ey = last ? y : (cy + y) / 2;
            float sx = px, sy = py;
            int steps = Math.max(1, Math.min(24, (int) (Math.hypot(ex - sx, ey - sy) / 2)));
            for (int k = 1; k <= steps; k++) {
                float t = (float) k / steps, u = 1 - t;
                float qx = u * u * sx + 2 * u * t * cx + t * t * ex, qy = u * u * sy + 2 * u * t * cy + t * t * ey;
                paint.setStrokeWidth(width(p[i * 3 - 1] * u + p[i * 3 + 2] * t));
                c.drawLine(px, py, qx, qy, paint);
                px = qx; py = qy;
            }
        }
    }

    boolean near(float x, float y, float r) {
        if (x < box.left - r || x > box.right + r || y < box.top - r || y > box.bottom + r) return false;
        if (n == 1) return Math.hypot(x - p[0], y - p[1]) <= r;
        for (int i = 1; i < n; i++) {
            float ax = p[i * 3 - 3], ay = p[i * 3 - 2], dx = p[i * 3] - ax, dy = p[i * 3 + 1] - ay;
            float t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / Math.max(1e-6f, dx * dx + dy * dy)));
            if (Math.hypot(x - ax - t * dx, y - ay - t * dy) <= r) return true;
        }
        return false;
    }

    /* "colour x y p x y p ..." in tenths, pressure in hundredths */
    String encode() {
        if (enc == null) {
            StringBuilder b = new StringBuilder().append(color);
            for (int i = 0; i < n; i++)
                b.append(' ').append(Math.round(p[i * 3] * 10)).append(' ').append(Math.round(p[i * 3 + 1] * 10)).append(' ').append(Math.round(p[i * 3 + 2] * 100));
            enc = b.toString();
        }
        return enc;
    }

    static Stroke decode(String s) {
        String[] v = s.split(" ");
        Stroke k = new Stroke(Integer.parseInt(v[0]));
        k.p = new float[v.length - 1];
        for (int i = 1; i + 2 < v.length; i += 3) {
            float x = Integer.parseInt(v[i]) / 10f, y = Integer.parseInt(v[i + 1]) / 10f;
            k.p[k.n * 3] = x; k.p[k.n * 3 + 1] = y; k.p[k.n * 3 + 2] = Integer.parseInt(v[i + 2]) / 100f;
            if (k.n++ == 0) k.box.set(x, y, x, y); else k.box.union(x, y);
        }
        k.enc = s;
        return k;
    }

    static Paint paint() {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        return p;
    }
}
