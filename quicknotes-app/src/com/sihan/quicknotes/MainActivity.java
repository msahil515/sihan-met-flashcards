package com.sihan.quicknotes;

import android.app.Activity;
import android.app.AlertDialog;
import android.appwidget.AppWidgetManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.InputType;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.util.Log;
import android.util.LruCache;
import android.view.Gravity;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.BaseAdapter;
import android.widget.EditText;
import android.widget.GridView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/* Quick Notes (Sihan, 30 Dec 2026: "an instant note app or widget for to study concepts jotting down", typing and S Pen both).
   One screen: the list and the open note, side by side on a tab in landscape, one at a time elsewhere.
   A note is a column of typed parts and ink parts, always ending in ink, so the pen has room to write. */
public class MainActivity extends Activity implements InkView.Host {
    private static final int NOTE_WIDTH = 840; // dp, the same column on a tab upright and sideways, so ink keeps its size

    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService drawing = Executors.newSingleThreadExecutor();
    private final LruCache<String, Bitmap> thumbs = new LruCache<>(60);
    private SharedPreferences prefs;
    private LinearLayout root, listPane, notePane, column;
    private View divider, back, typeBtn, writeBtn, fingerBtn, eraseBtn, undoBtn, redoBtn, widgetBtn, syncBtn;
    private final View[] pens = new View[InkView.COLORS.length];
    private TextView nothing, blank;
    private EditText search;
    private GridView grid;
    private PenScroll scroll;

    private List<Store.Head> all = new ArrayList<>(), shown = new ArrayList<>();
    private String id; // the open note
    private boolean stored, dirty, touched, writing, erasing, finger, keyboard;
    private boolean penOnInk; // from pen down on ink to pen up
    private int color;

    private static class Op { InkView v; List<Stroke> list; Op(InkView v, List<Stroke> list) { this.v = v; this.list = list; } }
    private final ArrayList<Op> undo = new ArrayList<>(), redo = new ArrayList<>();

    /* ---------- start ---------- */

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("quicknotes", MODE_PRIVATE);
        finger = prefs.getBoolean("finger", !hasPen());
        color = prefs.getInt("color", 0);
        build();
        arrange();
        boolean again = (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        if (state != null) { if (state.getString("id") != null) open(state.getString("id")); }
        else if (!again) act(getIntent());
    }

    @Override
    protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); act(i); }

    private void act(Intent i) {
        String a = i.getAction();
        if ("type".equals(a)) { fresh(); type(); }
        else if ("write".equals(a)) { fresh(); write(); }
        else if ("open".equals(a) && i.getStringExtra("id") != null) open(i.getStringExtra("id"));
    }

    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); if (stored) out.putString("id", id); }

    @Override
    protected void onResume() { super.onResume(); reload(); beat.run(); }

    @Override
    protected void onPause() { ui.removeCallbacks(beat); ui.removeCallbacks(syncer); save(); sync(); super.onPause(); }

    @Override
    protected void onDestroy() { drawing.shutdown(); super.onDestroy(); }

    @Override
    public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); arrange(); }

    @Override
    public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has && keyboard) showKeyboard(); }

    @Override
    public void onBackPressed() { if (id != null) close(); else super.onBackPressed(); }

    private static boolean hasPen() {
        for (int d : InputDevice.getDeviceIds()) {
            InputDevice v = InputDevice.getDevice(d);
            if (v != null && !v.isVirtual() && v.supportsSource(InputDevice.SOURCE_STYLUS)) return true;
        }
        return false;
    }

    /* ---------- screen ---------- */

    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private LinearLayout box(boolean vertical) {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(vertical ? LinearLayout.VERTICAL : LinearLayout.HORIZONTAL);
        if (!vertical) l.setGravity(Gravity.CENTER_VERTICAL);
        return l;
    }

    private static LinearLayout.LayoutParams lp(int w, int h, float weight) { return new LinearLayout.LayoutParams(w, h, weight); }

    private GradientDrawable plate(int colorId, int radius) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(getColor(colorId));
        g.setCornerRadius(dp(radius));
        return g;
    }

    private TextView text(String s, int size, int colorId) {
        TextView t = new TextView(this);
        t.setText(s); t.setTextSize(size); t.setTextColor(getColor(colorId));
        return t;
    }

    private ImageView icon(int res, String name, View.OnClickListener tap) {
        ImageView v = new ImageView(this);
        v.setImageResource(res);
        v.setImageTintList(ColorStateList.valueOf(getColor(R.color.text)));
        v.setScaleType(ImageView.ScaleType.CENTER);
        v.setContentDescription(name);
        v.setOnClickListener(tap);
        v.setLayoutParams(lp(dp(40), dp(44), 0));
        return v;
    }

    /* an icon with its word */
    private LinearLayout button(int res, String word, int height, View.OnClickListener tap) {
        LinearLayout b = box(false);
        b.setGravity(Gravity.CENTER);
        b.setPadding(dp(14), 0, dp(14), 0);
        ImageView i = new ImageView(this);
        i.setImageResource(res);
        b.addView(i, lp(dp(20), dp(20), 0));
        TextView t = text(word, 15, R.color.text);
        t.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        t.setPadding(dp(7), 0, 0, 0);
        b.addView(t);
        b.setOnClickListener(tap);
        b.setMinimumHeight(dp(height));
        light(b, false);
        return b;
    }

    private void light(View b, boolean on) {
        b.setBackground(plate(on ? R.color.accent : R.color.card, 14));
        b.setSelected(on);
        ColorStateList ink = ColorStateList.valueOf(getColor(on ? R.color.on_accent : R.color.text));
        if (b instanceof ImageView) { ((ImageView) b).setImageTintList(ink); return; }
        if (b instanceof TextView) { ((TextView) b).setTextColor(ink); return; }
        ((ImageView) ((ViewGroup) b).getChildAt(0)).setImageTintList(ink);
        ((TextView) ((ViewGroup) b).getChildAt(1)).setTextColor(ink);
    }

    private void build() {
        root = box(false);
        root.setBackgroundColor(getColor(R.color.page));
        root.setFocusableInTouchMode(true); // takes the cursor away from the text while the pen is in use
        if (Build.VERSION.SDK_INT >= 26) root.setDefaultFocusHighlightEnabled(false); // it greys the whole screen

        /* the list */
        listPane = box(true);
        LinearLayout head = box(false);
        head.setPadding(dp(20), dp(14), dp(16), dp(10));
        TextView name = text("Quick Notes", 24, R.color.text);
        name.setTypeface(Typeface.DEFAULT_BOLD);
        head.addView(name, lp(0, -2, 1));
        TextView w = text("Add widget", 14, R.color.text);
        w.setBackground(plate(R.color.card, 14));
        w.setPadding(dp(14), 0, dp(14), 0);
        w.setGravity(Gravity.CENTER);
        w.setOnClickListener(v -> addWidget());
        widgetBtn = w;
        TextView y = text("Sync", 14, R.color.text);
        y.setBackground(plate(R.color.card, 14));
        y.setPadding(dp(14), 0, dp(14), 0);
        y.setGravity(Gravity.CENTER);
        y.setOnClickListener(v -> syncScreen());
        y.setVisibility(Sync.on() ? View.VISIBLE : View.GONE);
        syncBtn = y;
        LinearLayout.LayoutParams yp = lp(-2, dp(40), 0);
        yp.setMarginEnd(dp(8));
        head.addView(y, yp);
        head.addView(w, lp(-2, dp(40), 0));
        listPane.addView(head);
        search = new EditText(this);
        search.setHint("Search typed notes");
        search.setTextSize(16);
        search.setTextColor(getColor(R.color.text));
        search.setHintTextColor(getColor(R.color.soft));
        search.setSingleLine(true);
        search.setImeOptions(EditorInfo.IME_ACTION_SEARCH | EditorInfo.IME_FLAG_NO_FULLSCREEN);
        search.setBackground(plate(R.color.card, 14));
        search.setPadding(dp(14), 0, dp(14), 0);
        search.addTextChangedListener(new Watch(this::filter));
        LinearLayout.LayoutParams sp = lp(-1, dp(46), 0);
        sp.setMargins(dp(16), 0, dp(16), dp(10));
        listPane.addView(search, sp);
        nothing = text("", 16, R.color.soft);
        nothing.setGravity(Gravity.CENTER);
        nothing.setPadding(dp(30), 0, dp(30), 0);
        listPane.addView(nothing, lp(-1, 0, 1));
        grid = new GridView(this);
        grid.setPadding(dp(16), 0, dp(16), dp(10));
        grid.setClipToPadding(false);
        grid.setHorizontalSpacing(dp(10));
        grid.setVerticalSpacing(dp(10));
        grid.setSelector(android.R.color.transparent);
        grid.setAdapter(cards);
        grid.setOnItemClickListener((p, v, i, l) -> { hideKeyboard(); open(shown.get(i).id); });
        listPane.addView(grid, lp(-1, 0, 1));
        LinearLayout start = box(false);
        start.setPadding(dp(16), dp(8), dp(16), dp(14));
        LinearLayout t = button(R.drawable.keyboard, "Type", 54, v -> { fresh(); type(); });
        LinearLayout p = button(R.drawable.pen, "Write", 54, v -> { fresh(); write(); });
        light(p, true);
        start.addView(t, lp(0, dp(54), 1));
        LinearLayout.LayoutParams pp = lp(0, dp(54), 1);
        pp.setMarginStart(dp(10));
        start.addView(p, pp);
        listPane.addView(start);

        divider = new View(this);
        divider.setBackgroundColor(getColor(R.color.line));

        /* the note */
        notePane = box(true);
        LinearLayout top = box(false);
        top.setPadding(dp(8), dp(6), dp(8), dp(4));
        back = icon(R.drawable.back, "All notes", v -> close());
        top.addView(back);
        typeBtn = button(R.drawable.keyboard, "Type", 40, v -> type());
        writeBtn = button(R.drawable.pen, "Write", 40, v -> write());
        LinearLayout.LayoutParams m = lp(-2, dp(40), 0);
        m.setMarginStart(dp(8));
        top.addView(typeBtn, m);
        top.addView(writeBtn, m);
        top.addView(new View(this), lp(0, 1, 1));
        top.addView(icon(R.drawable.delete, "Delete note", v -> askDelete()));
        notePane.addView(top);
        LinearLayout tools = box(false);
        tools.setPadding(dp(8), 0, dp(8), dp(6));
        String[] names = {"Plain pen", "Red pen", "Blue pen", "Green pen"};
        for (int i = 0; i < pens.length; i++) {
            final int k = i;
            pens[i] = new View(this);
            pens[i].setContentDescription(names[i]);
            pens[i].setOnClickListener(v -> { color = k; erasing = false; prefs.edit().putInt("color", k).apply(); write(); });
            tools.addView(pens[i], lp(dp(38), dp(38), 0));
        }
        eraseBtn = icon(R.drawable.eraser, "Eraser", v -> { erasing = !erasing; write(); });
        undoBtn = icon(R.drawable.undo, "Undo", v -> undo());
        redoBtn = icon(R.drawable.redo, "Redo", v -> redo());
        tools.addView(eraseBtn, lp(dp(40), dp(38), 0));
        tools.addView(undoBtn);
        tools.addView(redoBtn);
        TextView f = text("Finger", 14, R.color.text);
        f.setGravity(Gravity.CENTER);
        f.setPadding(dp(10), 0, dp(10), 0);
        f.setOnClickListener(v -> {
            finger = !finger;
            prefs.edit().putBoolean("finger", finger).apply();
            Toast.makeText(this, finger ? "Finger writes, two fingers scroll" : "Only the S Pen writes, finger scrolls", Toast.LENGTH_SHORT).show();
            if (finger) write(); else bar();
        });
        fingerBtn = f;
        LinearLayout.LayoutParams fp = lp(-2, dp(38), 0);
        fp.setMarginStart(dp(4));
        tools.addView(f, fp);
        notePane.addView(tools);
        View line = new View(this);
        line.setBackgroundColor(getColor(R.color.line));
        notePane.addView(line, lp(-1, Math.max(1, dp(0.7f)), 0));
        scroll = new PenScroll(this);
        scroll.setFillViewport(true);
        notePane.addView(scroll, lp(-1, 0, 1));

        blank = text("Pick a note, or start a new one", 17, R.color.soft);
        blank.setGravity(Gravity.CENTER);
        setContentView(root);
    }

    private boolean wide() {
        Configuration c = getResources().getConfiguration();
        return c.screenWidthDp >= 900 && c.smallestScreenWidthDp >= 600;
    }

    /* one pane or two */
    private void arrange() {
        boolean two = wide();
        root.removeAllViews();
        int screen = getResources().getConfiguration().screenWidthDp;
        if (two || id == null) root.addView(listPane, two ? lp(dp(350), -1, 0) : lp(0, -1, 1));
        if (two) root.addView(divider, lp(Math.max(1, dp(0.7f)), -1, 0));
        if (id != null) root.addView(notePane, lp(0, -1, 1));
        else if (two) root.addView(blank, lp(0, -1, 1));
        back.setVisibility(two ? View.GONE : View.VISIBLE);
        grid.setNumColumns(two ? 1 : Math.max(1, screen / 380));
        int side = Math.max(0, dp(((two ? screen - 351 : screen) - NOTE_WIDTH) / 2f));
        scroll.setPadding(side, 0, side, 0);
        bar();
    }

    private void bar() {
        light(typeBtn, id != null && !writing && getCurrentFocus() instanceof TextPart);
        light(writeBtn, writing);
        light(eraseBtn, erasing);
        light(fingerBtn, finger);
        for (int i = 0; i < pens.length; i++) {
            GradientDrawable g = new GradientDrawable();
            g.setShape(GradientDrawable.OVAL);
            g.setColor(getColor(InkView.COLORS[i]));
            boolean on = i == color && !erasing;
            g.setStroke(dp(on ? 5 : 11), getColor(R.color.page)); // the picked pen is the big dot
            pens[i].setBackground(g);
            pens[i].setSelected(on);
        }
        boolean typed = getCurrentFocus() instanceof TextPart;
        undoBtn.setAlpha(typed || !undo.isEmpty() ? 1 : 0.35f);
        redoBtn.setAlpha(typed || !redo.isEmpty() ? 1 : 0.35f);
    }

    /* the pen writes on ink at once, a finger can still scroll there */
    private class PenScroll extends ScrollView {
        PenScroll(Context c) { super(c); }

        @Override
        public boolean dispatchTouchEvent(MotionEvent e) {
            boolean r = super.dispatchTouchEvent(e);
            int a = e.getActionMasked();
            if (a == MotionEvent.ACTION_UP || a == 212 || a == MotionEvent.ACTION_CANCEL) penOnInk = false;
            return r;
        }

        @Override
        public boolean onInterceptTouchEvent(MotionEvent e) {
            if ((e.getActionMasked() != MotionEvent.ACTION_DOWN && e.getActionMasked() != 211) || !InkView.isPen(e)) return super.onInterceptTouchEvent(e);
            float y = e.getY() + getScrollY();
            for (int i = 0; column != null && i < column.getChildCount(); i++) {
                View v = column.getChildAt(i);
                if (v.getVisibility() != VISIBLE || y < v.getTop() || y >= v.getBottom()) continue;
                if (v instanceof TextPart && ((TextPart) v).length() > 0) {
                    if (!writing) break;
                    penOnInk = true; // keeps the keyboard away; the pen only scrolls here
                    Toast.makeText(MainActivity.this, "The pen writes around typed words, not on them", Toast.LENGTH_SHORT).show();
                    return true;
                }
                fling(0);
                penOnInk = true;
                return false;
            }
            return super.onInterceptTouchEvent(e);
        }
    }

    /* ---------- the open note ---------- */

    private class TextPart extends EditText {
        private boolean toInk;

        TextPart(String s) {
            super(MainActivity.this);
            setText(s);
            setTextSize(18);
            setTextColor(getColor(R.color.text));
            setHintTextColor(getColor(R.color.soft));
            setLineSpacing(0, 1.2f);
            setGravity(Gravity.TOP);
            setBackground(null);
            setPadding(dp(20), dp(12), dp(20), dp(8));
            setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
            setImeOptions(EditorInfo.IME_FLAG_NO_FULLSCREEN | EditorInfo.IME_FLAG_NO_EXTRACT_UI);
            if (Build.VERSION.SDK_INT >= 33) setAutoHandwritingEnabled(false); // or the keyboard takes pen lines near the text
            addTextChangedListener(new Watch(MainActivity.this::touched));
            setOnFocusChangeListener((v, has) -> { if (has) { writing = false; erasing = false; } bar(); });
        }

        /* Android 16 takes a pen line that starts within a finger's width of a text field, even with handwriting off,
           but it leaves a disabled field alone. So the fields say so while the pen is on ink. */
        @Override public boolean isEnabled() { return super.isEnabled() && !penOnInk; }

        /* pen on an empty line: the line goes away and the ink part under it takes the stroke */
        @Override
        public boolean onTouchEvent(MotionEvent e) {
            int a = e.getActionMasked();
            if ((a == MotionEvent.ACTION_DOWN || a == 211) && InkView.isPen(e) && length() == 0) { toInk = true; setVisibility(GONE); }
            if (!toInk) return super.onTouchEvent(e);
            View next = column.getChildAt(column.indexOfChild(this) + 1);
            if (a == MotionEvent.ACTION_UP || a == 212 || a == MotionEvent.ACTION_CANCEL) toInk = false;
            return next.onTouchEvent(e);
        }

        @Override
        public boolean onTextContextMenuItem(int item) {
            return super.onTextContextMenuItem(item == android.R.id.paste ? android.R.id.pasteAsPlainText : item);
        }
    }

    private static class Watch implements TextWatcher {
        private final Runnable then;
        Watch(Runnable then) { this.then = then; }
        @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
        @Override public void onTextChanged(CharSequence s, int a, int b, int c) {}
        @Override public void afterTextChanged(Editable e) { then.run(); }
    }

    private void begin(String noteId, boolean saved) {
        id = Sync.open = noteId; stored = saved; dirty = touched = false;
        writing = erasing = false;
        undo.clear(); redo.clear();
        column = box(true);
        scroll.removeAllViews();
        scroll.addView(column, new ViewGroup.LayoutParams(-1, -2));
        scroll.scrollTo(0, 0);
    }

    private void fresh() {
        leave();
        begin(String.valueOf(System.currentTimeMillis()), false);
        addInk();
        arrange();
    }

    private void open(String noteId) {
        if (noteId.equals(id)) return;
        leave();
        hideKeyboard();
        Sync.open = noteId; // from here on sync leaves this note alone
        Store.IO.execute(() -> { // after any save still in the queue
            JSONArray blocks;
            try { blocks = Store.body(this, noteId); } catch (Exception e) { Log.e("QuickNotes", "open " + noteId, e); blocks = null; }
            final JSONArray b = blocks;
            runOnUiThread(() -> { if (!isDestroyed()) show(noteId, b); });
        });
    }

    private void show(String noteId, JSONArray blocks) {
        if (blocks == null) { Sync.open = null; Toast.makeText(this, "That note could not be opened", Toast.LENGTH_LONG).show(); arrange(); reload(); return; }
        leave();
        begin(noteId, true);
        for (int i = 0; i < blocks.length(); i++) {
            JSONObject o = blocks.optJSONObject(i);
            JSONArray k = o.optJSONArray("k");
            if (k == null) { column.addView(new TextPart(o.optString("s")), lp(-1, -2, 0)); continue; }
            InkView v = new InkView(this, this);
            v.base = (float) o.optDouble("w");
            v.tight = true;
            List<Stroke> list = new ArrayList<>();
            for (int j = 0; j < k.length(); j++) list.add(Stroke.decode(k.optString(j)));
            v.strokes = list;
            column.addView(v, lp(-1, -2, 0));
        }
        View last = column.getChildAt(column.getChildCount() - 1);
        if (last instanceof InkView) { ((InkView) last).tight = false; last.setLayoutParams(lp(-1, -2, 1)); }
        else addInk();
        root.requestFocus();
        arrange();
        cards.notifyDataSetChanged();
    }

    private InkView addInk() {
        InkView v = new InkView(this, this);
        column.addView(v, lp(-1, -2, 1)); // the last part fills what is left of the page
        return v;
    }

    private void leave() {
        if (id == null) return;
        save();
        id = Sync.open = null; column = null;
        scroll.removeAllViews();
    }

    private void close() {
        leave();
        hideKeyboard();
        arrange();
        reload();
    }

    private void type() {
        writing = erasing = false;
        View now = getCurrentFocus();
        TextPart t = now instanceof TextPart ? (TextPart) now : null;
        if (t == null) {
            InkView tail = (InkView) column.getChildAt(column.getChildCount() - 1);
            View above = column.getChildCount() > 1 ? column.getChildAt(column.getChildCount() - 2) : null;
            if (tail.strokes.isEmpty() && above instanceof TextPart) { t = (TextPart) above; t.setVisibility(View.VISIBLE); }
            else {
                t = new TextPart("");
                if (tail.strokes.isEmpty()) column.addView(t, column.getChildCount() - 1, lp(-1, -2, 0));
                else {
                    tail.tight = true;
                    tail.setLayoutParams(lp(-1, -2, 0));
                    column.addView(t, lp(-1, -2, 0));
                    addInk();
                }
            }
            t.setHint("Type here, or write below with the pen");
            t.requestFocus();
            t.setSelection(t.length());
        }
        keyboard = true;
        showKeyboard();
        bar();
    }

    private void write() {
        View from = getCurrentFocus();
        writing = true;
        InkView to = null; // the ink part after the text being typed, else the last one
        for (int i = 0; i < column.getChildCount(); i++) {
            View v = column.getChildAt(i);
            if (v instanceof InkView) { if (to == null || !(from instanceof TextPart)) to = (InkView) v; }
            else {
                if (((TextPart) v).length() == 0) v.setVisibility(View.GONE);
                if (v == from) to = null;
            }
        }
        final InkView target = to;
        root.requestFocus();
        hideKeyboard();
        bar();
        if (from instanceof TextPart) scroll.post(() -> {
            if (target.getTop() > scroll.getScrollY() + scroll.getHeight() - dp(200)) scroll.smoothScrollTo(0, target.getTop() - scroll.getHeight() / 3);
        });
    }

    private void showKeyboard() {
        if (!hasWindowFocus()) return; // onWindowFocusChanged calls again
        keyboard = false;
        final View v = getCurrentFocus();
        if (v != null) v.post(() -> ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).showSoftInput(v, 0));
    }

    private void hideKeyboard() {
        keyboard = false;
        ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(root.getWindowToken(), 0);
    }

    /* InkView.Host */
    @Override public boolean fingerDraws() { return writing && finger; }
    @Override public boolean erasing() { return erasing; }
    @Override public int color() { return color; }
    @Override public void penDown(boolean pen) {
        // the first time a pen shows up, a finger goes back to scrolling
        if (pen && finger && !prefs.contains("finger")) { finger = false; prefs.edit().putBoolean("finger", false).apply(); bar(); }
    }
    @Override public void changed(InkView v, List<Stroke> before) { undo.add(new Op(v, before)); redo.clear(); touched(); bar(); }
    @Override public void penUp() { if (!writing) write(); }
    @Override public void tap(InkView v) { if (!writing && v == column.getChildAt(column.getChildCount() - 1)) { root.requestFocus(); type(); } }

    private void undo() { step(undo, redo, android.R.id.undo); }
    private void redo() { step(redo, undo, android.R.id.redo); }

    private void step(ArrayList<Op> from, ArrayList<Op> to, int textItem) {
        View v = getCurrentFocus();
        if (v instanceof TextPart) { ((TextPart) v).onTextContextMenuItem(textItem); return; }
        if (from.isEmpty()) return;
        Op o = from.remove(from.size() - 1);
        to.add(new Op(o.v, o.v.strokes));
        o.v.set(o.list);
        touched();
        bar();
    }

    /* ---------- saving ---------- */

    private final Runnable saver = this::save;

    private void touched() {
        dirty = touched = true;
        ui.removeCallbacks(saver);
        ui.postDelayed(saver, 700);
    }

    private void save() {
        ui.removeCallbacks(saver);
        if (id == null || !dirty) return;
        dirty = false;
        final String note = id;
        StringBuilder text = new StringBuilder();
        boolean ink = false;
        JSONArray blocks = new JSONArray();
        final String head;
        try {
            for (int i = 0; i < column.getChildCount(); i++) {
                View v = column.getChildAt(i);
                if (v instanceof InkView) {
                    InkView k = (InkView) v;
                    if (k.strokes.isEmpty()) continue;
                    ink = true;
                    JSONArray lines = new JSONArray();
                    for (Stroke s : k.strokes) lines.put(s.encode());
                    blocks.put(new JSONObject().put("w", k.base).put("k", lines));
                } else {
                    String s = ((TextPart) v).getText().toString();
                    if (s.trim().isEmpty()) continue;
                    blocks.put(new JSONObject().put("s", s));
                    text.append(text.length() > 0 ? "\n" : "").append(s.trim());
                }
            }
            head = new JSONObject().put("t", System.currentTimeMillis()).put("text", text.toString()).put("ink", ink).toString();
        } catch (org.json.JSONException e) { throw new IllegalStateException(e); }
        if (blocks.length() == 0) { // an empty note is no note
            if (stored) { stored = false; Store.IO.execute(() -> { Store.delete(this, note); changedOnDisk(); }); }
            return;
        }
        stored = true;
        final String body = blocks.toString();
        Store.IO.execute(() -> {
            try { Store.write(this, note, head, body); }
            catch (java.io.IOException e) {
                Log.e("QuickNotes", "save " + note, e);
                runOnUiThread(() -> { if (note.equals(id)) dirty = true; Toast.makeText(getApplicationContext(), "Could not save. Is the storage full?", Toast.LENGTH_LONG).show(); });
            }
            changedOnDisk();
        });
    }

    private void changedOnDisk() {
        RecentWidget.refresh(getApplicationContext());
        runOnUiThread(() -> { if (wide() || id == null) reload(); ui.removeCallbacks(syncer); ui.postDelayed(syncer, 5000); });
    }

    private void askDelete() {
        final String note = id;
        new AlertDialog.Builder(this).setTitle("Delete this note?").setMessage("It can't be brought back.")
                .setNegativeButton("Keep", null)
                .setPositiveButton("Delete", (d, w) -> {
                    if (!note.equals(id)) return;
                    dirty = false;
                    ui.removeCallbacks(saver);
                    Store.IO.execute(() -> { Store.delete(this, note); changedOnDisk(); });
                    close();
                }).show();
    }

    /* ---------- sync ---------- */

    private final Runnable syncer = this::sync;
    private final Runnable beat = new Runnable() { @Override public void run() { sync(); ui.postDelayed(this, 180000); } }; // while the app is open

    private void sync() {
        Sync.now(this, changed -> {
            if (changed) RecentWidget.refresh(getApplicationContext());
            runOnUiThread(() -> {
                if (isDestroyed()) return;
                if (syncPaint != null) syncPaint.run();
                if (changed) reload();
                // a newer version of the open note: only if he hasn't written in this one since opening it
                if (Sync.waiting && id != null && !touched) {
                    final String note = id;
                    leave();
                    arrange();
                    if (!Sync.now(this, again -> runOnUiThread(() -> reopen(note)))) reopen(note);
                }
            });
        });
    }

    private void reopen(String note) {
        Store.IO.execute(() -> {
            final boolean there = Store.exists(this, note);
            runOnUiThread(() -> { if (isDestroyed() || id != null || Sync.open != null) return; if (there) open(note); reload(); });
        });
    }

    private Runnable syncPaint; // redraws the sync window while it is open
    private String code, codeUrl, syncError = "";

    private void syncScreen() {
        final LinearLayout b = box(true);
        b.setPadding(dp(24), dp(20), dp(24), dp(4));
        final AlertDialog d = new AlertDialog.Builder(this).setTitle("Sync phone and tab").setView(b).setPositiveButton("Close", null).create();
        d.setOnDismissListener(x -> syncPaint = null);
        final EditText paste = new EditText(this); // one box for the whole window, so a redraw doesn't lose what is in it
        paste.setHint("GOCSPX-");
        paste.setSingleLine(true);
        paste.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        syncPaint = () -> {
            b.removeAllViews();
            boolean in = Sync.signedIn(this), ask = !in && !Sync.hasSecret(this);
            String s = ask ? "Paste the client secret you made in Google Cloud. It starts with GOCSPX- and each device asks for it once." : !in ? code != null ? "Your code: " + code + "\n\nOpen Google's page, type it and pick your account. Then come back here."
                    : "Sign in with the same Google account on your phone and tab. After that your notes sync by themselves when there's internet."
                    : Sync.busy ? "Syncing." : Sync.last(this) == 0 ? "Not synced yet." : "Last synced " + Store.when(this, Sync.last(this)) + ".";
            String e = syncError.isEmpty() ? Sync.error : syncError;
            b.addView(text(e.isEmpty() ? s : s + "\n\n" + e, 16, R.color.text));
            if (ask) {
                b.addView(paste, lp(-1, -2, 0));
                add(b, "Use this secret", v -> {
                    v.setEnabled(false);
                    syncError = Sync.error = "";
                    Sync.setSecret(getApplicationContext(), paste.getText().toString(), bad -> runOnUiThread(() -> { syncError = bad == null ? "" : bad; if (syncPaint != null) syncPaint.run(); }));
                });
            } else if (in) {
                add(b, "Sync now", v -> { sync(); syncPaint.run(); });
                add(b, "Sign out", v -> { Sync.signOut(this); syncPaint.run(); });
            } else if (code != null) add(b, "Copy the code and open Google", v -> {
                ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Google code", code));
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(codeUrl)));
            });
            else add(b, "Sign in with Google", v -> {
                v.setEnabled(false);
                syncError = Sync.error = "";
                Sync.signIn(getApplicationContext(), (k, u) -> runOnUiThread(() -> { code = k; codeUrl = u; if (syncPaint != null) syncPaint.run(); }),
                        bad -> runOnUiThread(() -> { code = null; syncError = bad == null ? "" : bad; sync(); if (syncPaint != null) syncPaint.run(); }));
            });
        };
        syncPaint.run();
        d.show();
        d.getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_ALT_FOCUSABLE_IM); // the box can turn up after the window opened
    }

    private void add(LinearLayout b, String word, View.OnClickListener tap) {
        TextView t = text(word, 16, R.color.text);
        t.setBackground(plate(R.color.card, 14));
        t.setGravity(Gravity.CENTER);
        t.setOnClickListener(tap);
        LinearLayout.LayoutParams p = lp(-1, dp(48), 0);
        p.topMargin = dp(12);
        b.addView(t, p);
    }

    /* ---------- the list ---------- */

    private void reload() {
        boolean placed = ButtonsWidget.ids(this, ButtonsWidget.class).length + ButtonsWidget.ids(this, RecentWidget.class).length > 0;
        widgetBtn.setVisibility(placed || Build.VERSION.SDK_INT < 26 ? View.GONE : View.VISIBLE);
        Store.IO.execute(() -> {
            final List<Store.Head> now = Store.list(this);
            runOnUiThread(() -> { all = now; filter(); });
        });
    }

    private void filter() {
        String[] words = search.getText().toString().toLowerCase(Locale.getDefault()).trim().split("\\s+");
        shown = new ArrayList<>();
        for (Store.Head h : all) {
            String t = h.text.toLowerCase(Locale.getDefault());
            boolean has = true;
            for (String w : words) has &= t.contains(w);
            if (has) shown.add(h);
        }
        nothing.setText(all.isEmpty() ? "No notes yet.\nType or write your first one." : "No typed note has that");
        nothing.setVisibility(shown.isEmpty() ? View.VISIBLE : View.GONE);
        grid.setVisibility(shown.isEmpty() ? View.GONE : View.VISIBLE);
        cards.notifyDataSetChanged();
    }

    private void addWidget() {
        AppWidgetManager m = AppWidgetManager.getInstance(this);
        if (Build.VERSION.SDK_INT >= 26 && m.isRequestPinAppWidgetSupported()) m.requestPinAppWidget(new ComponentName(this, RecentWidget.class), null, null);
        else Toast.makeText(this, "Hold your home screen, tap Widgets, then Quick Notes", Toast.LENGTH_LONG).show();
    }

    private final BaseAdapter cards = new BaseAdapter() {
        @Override public int getCount() { return shown.size(); }
        @Override public Object getItem(int i) { return shown.get(i); }
        @Override public long getItemId(int i) { return Long.parseLong(shown.get(i).id); }

        @Override
        public View getView(int i, View old, ViewGroup parent) {
            LinearLayout card = (LinearLayout) old;
            if (card == null) {
                card = box(true);
                card.setPadding(dp(16), dp(12), dp(16), dp(10));
                TextView t = text("", 16, R.color.text);
                t.setEllipsize(TextUtils.TruncateAt.END);
                card.addView(t);
                ImageView p = new ImageView(MainActivity.this);
                p.setScaleType(ImageView.ScaleType.FIT_START);
                p.setPadding(0, dp(4), 0, dp(4));
                card.addView(p, lp(-1, 0, 1));
                card.addView(text("", 13, R.color.soft));
                card.setLayoutParams(new GridView.LayoutParams(-1, dp(128)));
            }
            Store.Head h = shown.get(i);
            TextView t = (TextView) card.getChildAt(0);
            final ImageView p = (ImageView) card.getChildAt(1);
            t.setText(h.text);
            t.setMaxLines(h.ink ? 1 : 3);
            t.setVisibility(h.text.isEmpty() ? View.GONE : View.VISIBLE);
            ((TextView) card.getChildAt(2)).setText(Store.when(MainActivity.this, h.t));
            GradientDrawable g = plate(R.color.card, 16);
            if (h.id.equals(id)) g.setStroke(dp(2), getColor(R.color.accent));
            card.setBackground(g);
            card.setContentDescription((h.text.isEmpty() ? "Written note" : h.text) + ", " + Store.when(MainActivity.this, h.t));
            final String key = h.id + "@" + h.t;
            p.setTag(key);
            p.setImageBitmap(h.ink ? thumbs.get(key) : null);
            if (h.ink && thumbs.get(key) == null) {
                final int w = dp(300), high = dp(h.text.isEmpty() ? 80 : 56);
                drawing.execute(() -> {
                    final Bitmap b = Store.thumb(MainActivity.this, h.id, w, high);
                    if (b != null) runOnUiThread(() -> { thumbs.put(key, b); if (key.equals(p.getTag())) p.setImageBitmap(b); });
                });
            }
            return card;
        }
    };
}
