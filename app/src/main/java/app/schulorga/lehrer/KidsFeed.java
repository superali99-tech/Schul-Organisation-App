package app.schulorga.lehrer;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Schulplan Kids: holt Neues der Lehrkräfte automatisch aus ihrem Cloud-Link (etwa alle 15 Minuten, nicht in der
 * Ruhezeit) und zeigt es als Benachrichtigung. Solange sich für die eigene Klasse nichts geändert hat, wird nur der
 * Anfang der Datei geladen (wenige Kilobyte).
 */
final class KidsFeed {
    private static final String PREFS = "kidsfeed";
    static final String CHANNEL = "kids-news";
    private static final long EVERY = 15 * 60 * 1000L;
    private static final int REQ = 515151;
    private static final int MAX_BODY = 8 * 1024 * 1024;

    private KidsFeed() {
    }

    private static SharedPreferences p(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static JSONObject cfg(Context c) {
        try {
            return new JSONObject(p(c).getString("cfg", "{}"));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    /** Von der App: welche Links mit welchen Schlüsseln, dazu die Benachrichtigungs-Einstellungen. */
    static synchronized void configure(Context c, String json) {
        JSONObject cfg;
        try {
            cfg = new JSONObject(json == null ? "{}" : json);
        } catch (Exception e) {
            return;
        }
        SharedPreferences pr = p(c);
        SharedPreferences.Editor ed = pr.edit().putString("cfg", cfg.toString());
        long now = System.currentTimeMillis();
        JSONArray feeds = cfg.optJSONArray("feeds");
        if (feeds != null) {
            for (int i = 0; i < feeds.length(); i++) {
                JSONObject f = feeds.optJSONObject(i);
                JSONArray links = f == null ? null : f.optJSONArray("links");
                if (links == null) continue;
                for (int j = 0; j < links.length(); j++) {
                    JSONObject l = links.optJSONObject(j);
                    if (l == null) continue;
                    // Neue Verbindung: nur Neues ab jetzt melden – keine Flut für Älteres
                    String k = "since:" + l.optString("h") + ":" + l.optString("c");
                    if (!pr.contains(k)) ed.putLong(k, now);
                }
            }
        }
        ed.apply();
        schedule(c);
    }

    private static PendingIntent alarm(Context c) {
        Intent i = new Intent(c, KidsFeedReceiver.class).setAction("app.schulorga.lehrer.KIDS_FEED");
        return PendingIntent.getBroadcast(c, REQ, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static int minuteOfDay(long ms) {
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(ms);
        return cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);
    }

    /** Nächste Prüfung einplanen (in der Ruhezeit erst danach). Ohne Links oder ohne Benachrichtigungen: keine. */
    static void schedule(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = alarm(c);
        JSONObject cfg = cfg(c);
        JSONArray feeds = cfg.optJSONArray("feeds");
        JSONObject n = cfg.optJSONObject("n");
        if (feeds == null || feeds.length() == 0 || (n != null && !n.optBoolean("on", true))) {
            am.cancel(pi);
            return;
        }
        long now = System.currentTimeMillis();
        long delay = EVERY;
        int q = KidsFeedCore.minutesToQuietEnd(n, minuteOfDay(now));
        if (q > 0) delay = Math.max(delay, q * 60000L + 60000L);
        try {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, now + delay, pi);
        } catch (Exception e) {
            am.set(AlarmManager.RTC_WAKEUP, now + delay, pi);
        }
    }

    /** Läuft im Hintergrund (Alarm). Ist die App offen, schaut sie selbst nach. */
    static void runBackground(Context c) {
        schedule(c);
        if (MainActivity.visible) return;
        JSONObject n = cfg(c).optJSONObject("n");
        if (KidsFeedCore.inQuiet(n, minuteOfDay(System.currentTimeMillis()))) return;
        fetchAll(c, false, true);
    }

    // ---------------------------------------------------------------- Abrufen

    /**
     * Prüft alle Links. notify = im Hintergrund (neue Einträge melden). Sonst für die App: liefert den Inhalt der
     * Dateien, die die App noch nicht hat (force = alle zwischengespeicherten).
     */
    static synchronized JSONArray fetchAll(Context c, boolean force, boolean notify) {
        JSONArray res = new JSONArray();
        SharedPreferences pr = p(c);
        JSONArray feeds = cfg(c).optJSONArray("feeds");
        long now = System.currentTimeMillis();
        String err = "";
        boolean anyOk = false;
        // Im Hintergrund höchstens ~40 Sekunden – Android beendet den Empfänger sonst
        long deadline = notify ? now + 40000L : 0;
        if (feeds != null) {
            for (int i = 0; i < feeds.length(); i++) {
                JSONObject f = feeds.optJSONObject(i);
                if (f == null) continue;
                String url = f.optString("url");
                JSONArray links = f.optJSONArray("links");
                if (!url.startsWith("https://") || links == null) continue;
                String fk = Integer.toHexString(url.hashCode());
                File cache = new File(new File(c.getFilesDir(), "kidsfeed"), fk + ".json");
                try {
                    JSONObject cr = KidsFeedCore.head(get(url, 4096, true, deadline));
                    if (cr == null) throw new Exception("Der Link führt nicht (mehr) zur Datei der Lehrkraft");
                    String rev = KidsFeedCore.revOf(cr, links);
                    if (!rev.equals(pr.getString("rev:" + fk, "")) || !cache.exists()) {
                        String body = get(url, MAX_BODY, false, deadline);
                        JSONObject cr2 = KidsFeedCore.head(body.length() > 16384 ? body.substring(0, 16384) : body);
                        if (cr2 == null) throw new Exception("Datei unvollständig");
                        writeFile(cache, body);
                        pr.edit().putString("rev:" + fk, KidsFeedCore.revOf(cr2, links)).apply();
                        if (notify) queue(c, body, links);
                    }
                    anyOk = true;
                    String cur = pr.getString("rev:" + fk, "");
                    if (!notify && cache.exists() && (force || !cur.equals(pr.getString("dlv:" + fk, "")))) {
                        JSONObject r = new JSONObject();
                        r.put("url", url);
                        r.put("ok", true);
                        r.put("body", readFile(cache));
                        res.put(r);
                        pr.edit().putString("dlv:" + fk, cur).apply();
                    }
                } catch (Exception e) {
                    err = e.getMessage() == null ? "Netzwerkfehler" : e.getMessage();
                }
            }
        }
        SharedPreferences.Editor ed = pr.edit().putLong("last", now).putString("err", err);
        if (anyOk) ed.putLong("ok", now);
        ed.apply();
        if (notify) flush(c);
        return res;
    }

    private static HttpURLConnection open(String url, boolean bg) throws Exception {
        HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
        con.setConnectTimeout(bg ? 10000 : 15000);
        con.setReadTimeout(bg ? 15000 : 30000);
        con.setInstanceFollowRedirects(true);
        con.setRequestProperty("Cache-Control", "no-cache");
        con.setRequestProperty("User-Agent", "SchulplanKids/1");
        return con;
    }

    /** Lädt höchstens max Bytes. head = nur den Anfang (Range-Anfrage; sonst wird nach max abgebrochen). */
    private static String get(String url, int max, boolean head, long deadline) throws Exception {
        HttpURLConnection con = open(url, head);
        if (deadline > 0) {
            long left = deadline - System.currentTimeMillis();
            if (left < 3000) throw new Exception("Zeitüberschreitung");
            con.setConnectTimeout((int) Math.min(con.getConnectTimeout(), left));
            con.setReadTimeout((int) Math.min(con.getReadTimeout(), left));
        }
        if (head) con.setRequestProperty("Range", "bytes=0-" + (max - 1));
        try {
            int code = con.getResponseCode();
            if (code == 401 || code == 403) throw new Exception("Kein Zugriff auf den Link (Fehler " + code + ")");
            if (code == 404) throw new Exception("Datei nicht gefunden");
            if (code != 200 && code != 206) throw new Exception("Fehler " + code);
            try (InputStream in = con.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream(head ? max : 65536);
                byte[] buf = new byte[8192];
                int n;
                while (out.size() < max && (n = in.read(buf, 0, Math.min(buf.length, max - out.size()))) > 0) {
                    out.write(buf, 0, n);
                    if (deadline > 0 && System.currentTimeMillis() > deadline) throw new Exception("Zeitüberschreitung");
                }
                if (!head && out.size() >= max) throw new Exception("Datei zu groß");
                return out.toString("UTF-8");
            }
        } finally {
            con.disconnect();
        }
    }

    /** Für die Lehrer-App: Link prüfen (Status und Inhalt). */
    static Object[] check(String url) {
        HttpURLConnection con = null;
        try {
            if (!url.startsWith("https://")) return new Object[]{0, "Nur sichere Links (https://)"};
            con = open(url, false);
            int code = con.getResponseCode();
            InputStream in = code >= 400 ? con.getErrorStream() : con.getInputStream();
            String body = "";
            if (in != null) {
                try (InputStream s = in) {
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] buf = new byte[8192];
                    int n;
                    while (out.size() < MAX_BODY && (n = s.read(buf)) > 0) out.write(buf, 0, n);
                    body = out.toString("UTF-8");
                }
            }
            return new Object[]{code, body};
        } catch (Exception e) {
            return new Object[]{0, e.getMessage() == null ? "Netzwerkfehler" : e.getMessage()};
        } finally {
            if (con != null) con.disconnect();
        }
    }

    private static void writeFile(File f, String s) throws Exception {
        File dir = f.getParentFile();
        if (dir != null && !dir.exists() && !dir.mkdirs()) throw new Exception("Speicher voll?");
        File tmp = new File(f.getPath() + ".tmp");
        try (FileOutputStream o = new FileOutputStream(tmp)) {
            o.write(s.getBytes(StandardCharsets.UTF_8));
        }
        if (!tmp.renameTo(f)) throw new Exception("Speichern fehlgeschlagen");
    }

    private static String readFile(File f) throws Exception {
        try (InputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream((int) Math.max(1024, f.length()));
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toString("UTF-8");
        }
    }

    // ---------------------------------------------------------------- Gesehen & vorgemerkt

    private static LinkedHashSet<String> seenSet(SharedPreferences pr) {
        LinkedHashSet<String> s = new LinkedHashSet<>();
        try {
            JSONArray a = new JSONArray(pr.getString("seen", "[]"));
            for (int i = 0; i < a.length(); i++) s.add(a.optString(i));
        } catch (Exception ignored) {
        }
        return s;
    }

    private static void saveSeen(SharedPreferences.Editor ed, LinkedHashSet<String> s) {
        List<String> all = new ArrayList<>(s);
        JSONArray a = new JSONArray();
        for (int i = Math.max(0, all.size() - 800); i < all.size(); i++) a.put(all.get(i));
        ed.putString("seen", a.toString());
    }

    private static JSONArray pending(SharedPreferences pr) {
        try {
            return new JSONArray(pr.getString("pend", "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    /** Von der App: diese Einträge hat sie schon gezeigt bzw. selbst eingeplant. */
    static synchronized void seen(Context c, String json) {
        SharedPreferences pr = p(c);
        LinkedHashSet<String> s = seenSet(pr);
        try {
            JSONArray a = new JSONArray(json);
            for (int i = 0; i < a.length(); i++) {
                String k = a.optString(i);
                if (!k.isEmpty()) {
                    s.remove(k);
                    s.add(k);
                }
            }
        } catch (Exception ignored) {
            return;
        }
        SharedPreferences.Editor ed = pr.edit();
        saveSeen(ed, s);
        ed.apply();
    }

    /** Neue Einträge aus einer geladenen Datei vormerken. */
    private static synchronized void queue(Context c, String body, JSONArray links) {
        try {
            List<JSONObject> items = KidsFeedCore.items(body, links);
            SharedPreferences pr = p(c);
            LinkedHashSet<String> seen = seenSet(pr);
            JSONArray pend = pending(pr);
            Set<String> have = new HashSet<>();
            for (int i = 0; i < pend.length(); i++) {
                JSONObject x = pend.optJSONObject(i);
                if (x != null) have.add(KidsFeedCore.key(x));
            }
            for (JSONObject x : items) {
                String k = KidsFeedCore.key(x);
                if (seen.contains(k) || have.contains(k)) continue;
                if (x.optLong("c") <= pr.getLong("since:" + x.optString("lc"), 0)) {
                    seen.add(k);
                    continue;
                }
                pend.put(x);
                have.add(k);
            }
            JSONArray keep = new JSONArray();
            for (int i = Math.max(0, pend.length() - 60); i < pend.length(); i++) keep.put(pend.get(i));
            SharedPreferences.Editor ed = pr.edit().putString("pend", keep.toString());
            saveSeen(ed, seen);
            ed.apply();
        } catch (Exception ignored) {
        }
    }

    /** Fällige Einträge als Benachrichtigung zeigen (nicht in der Ruhezeit, geplante Nachrichten erst zur Uhrzeit). */
    static synchronized void flush(Context c) {
        SharedPreferences pr = p(c);
        JSONObject n = cfg(c).optJSONObject("n");
        LinkedHashSet<String> seen = seenSet(pr);
        JSONArray pend = pending(pr), keep = new JSONArray();
        long now = System.currentTimeMillis();
        boolean quiet = KidsFeedCore.inQuiet(n, minuteOfDay(now));
        List<JSONObject> show = new ArrayList<>();
        for (int i = 0; i < pend.length(); i++) {
            JSONObject x = pend.optJSONObject(i);
            if (x == null) continue;
            String k = KidsFeedCore.key(x);
            if (seen.contains(k)) continue;
            if (!KidsFeedCore.enabled(n, x.optString("k")) || x.optLong("c") < now - 7 * 86400000L) {
                seen.add(k);
                continue;
            }
            if (quiet || x.optLong("at") > now) {
                keep.put(x);
                continue;
            }
            show.add(x);
            seen.add(k);
        }
        SharedPreferences.Editor ed = pr.edit().putString("pend", keep.toString());
        saveSeen(ed, seen);
        ed.apply();
        notifyAll(c, show);
    }

    private static void notifyAll(Context c, List<JSONObject> list) {
        if (list.isEmpty()) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Neues von Lehrkräften", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Hausaufgaben, nächste Stunde, Ausfall, Klassenarbeiten, Nachrichten und Noten");
            nm.createNotificationChannel(ch);
        }
        int max = 4;
        int single = list.size() > max ? max - 1 : list.size();
        for (int i = 0; i < single; i++) {
            JSONObject x = list.get(i);
            show(c, nm, KidsFeedCore.key(x).hashCode() & 0x7fffffff, x.optString("ti", "Schulplan Kids"), x.optString("tx"), x.optString("who"), x.optString("r", "/k"));
        }
        if (list.size() > single) {
            int rest = list.size() - single;
            show(c, nm, 515152, rest + " weitere Neuigkeiten", "Tippe, um alles in Schulplan Kids zu sehen.", "", "/k");
        }
    }

    private static void show(Context c, NotificationManager nm, int code, String title, String text, String who, String route) {
        Intent open = new Intent(c, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        open.putExtra("route", route == null || route.isEmpty() ? "/k" : route);
        PendingIntent content = PendingIntent.getActivity(c, code, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CHANNEL) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(content)
                .setAutoCancel(true)
                .setColor(0xFFE11D48)
                .setCategory(Notification.CATEGORY_MESSAGE)
                .setShowWhen(true);
        if (who != null && !who.isEmpty()) b.setSubText(who);
        if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        try {
            nm.notify(code, b.build());
        } catch (SecurityException ignored) {
            // Benachrichtigungen nicht erlaubt
        }
    }

    /** Für die App: wann zuletzt nachgesehen, ob es geklappt hat. */
    static String status(Context c) {
        SharedPreferences pr = p(c);
        try {
            JSONObject o = new JSONObject();
            o.put("last", pr.getLong("last", 0));
            o.put("ok", pr.getLong("ok", 0));
            o.put("err", pr.getString("err", ""));
            o.put("pending", pending(pr).length());
            return o.toString();
        } catch (Exception e) {
            return "{}";
        }
    }
}
