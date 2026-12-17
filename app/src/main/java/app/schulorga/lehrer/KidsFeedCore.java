package app.schulorga.lehrer;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.Inflater;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Schulplan Kids – automatische Updates: Logik ohne Android-Abhängigkeiten (auch auf dem PC testbar).
 * Die Datei der Lehrkraft ist so aufgebaut wie die Update-Datei: Klassen- und persönlicher Teil sind mit
 * AES-256-GCM verschlüsselt (12 Byte IV + Geheimtext, Base64url), darin JSON – meist mit deflate-raw gepackt.
 */
final class KidsFeedCore {
    private static final Pattern CR = Pattern.compile("\"cr\"\\s*:\\s*(\\{[^{}]*\\})");
    private static final String B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

    private KidsFeedCore() {
    }

    /** Base64url ohne Auffüllzeichen (wie im Web-Teil). Funktioniert auch auf Android 7. */
    static byte[] b64u(String s) {
        if (s == null) return new byte[0];
        s = s.replace('+', '-').replace('/', '_').replace("=", "").trim();
        ByteArrayOutputStream out = new ByteArrayOutputStream(s.length() * 3 / 4 + 3);
        int buf = 0, bits = 0;
        for (int i = 0; i < s.length(); i++) {
            int v = B64.indexOf(s.charAt(i));
            if (v < 0) throw new IllegalArgumentException("Ungültiges Zeichen");
            buf = (buf << 6) | v;
            bits += 6;
            if (bits >= 8) {
                bits -= 8;
                out.write((buf >> bits) & 0xFF);
            }
        }
        return out.toByteArray();
    }

    /** Entschlüsselt einen Teil des Updates und gibt das JSON als Text zurück. */
    static String open(String keyB64u, String sealed) throws Exception {
        byte[] key = b64u(keyB64u);
        byte[] all = b64u(sealed);
        if (key.length != 32 || all.length < 13 + 16) throw new Exception("Ungültige Daten");
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, all, 0, 12));
        return unpack(c.doFinal(all, 12, all.length - 12));
    }

    /** Erstes Byte 1 = deflate-raw gepackt, 0 = ungepackt. */
    static String unpack(byte[] b) throws Exception {
        if (b.length == 0) return "";
        if (b[0] != 1) return new String(b, 1, b.length - 1, StandardCharsets.UTF_8);
        byte[] in = new byte[b.length]; // + ein Füllbyte, das zlib bei „nowrap“ erwartet
        System.arraycopy(b, 1, in, 0, b.length - 1);
        Inflater inf = new Inflater(true);
        try {
            inf.setInput(in);
            ByteArrayOutputStream out = new ByteArrayOutputStream(b.length * 4);
            byte[] buf = new byte[16384];
            while (!inf.finished()) {
                int n = inf.inflate(buf);
                if (n == 0 && (inf.needsInput() || inf.needsDictionary())) break;
                out.write(buf, 0, n);
                if (out.size() > 16 * 1024 * 1024) throw new Exception("Zu groß");
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        } finally {
            inf.end();
        }
    }

    /** Liest aus dem Anfang der Datei, welche Klasse welchen Stand hat. null = keine Schulplan-Kids-Datei. */
    static JSONObject head(String start) {
        if (start == null || !start.contains("\"kids-feed\"")) return null;
        Matcher m = CR.matcher(start);
        if (!m.find()) return null;
        try {
            return new JSONObject(m.group(1));
        } catch (Exception e) {
            return null;
        }
    }

    /** Stand der eigenen Klassen – nur wenn er sich ändert, wird die ganze Datei geladen. */
    static String revOf(JSONObject cr, JSONArray links) {
        List<String> parts = new ArrayList<>();
        if (links != null) {
            for (int i = 0; i < links.length(); i++) {
                JSONObject l = links.optJSONObject(i);
                if (l == null) continue;
                String c = l.optString("c");
                parts.add(c + "=" + (cr == null ? "?" : cr.optString(c, "-")));
            }
        }
        Collections.sort(parts);
        StringBuilder sb = new StringBuilder();
        for (String p : parts) sb.append(p).append(';');
        return sb.toString();
    }

    /** Alle Einträge für Benachrichtigungen aus der Datei – für die eigenen Verbindungen (Klasse + persönlich). */
    static List<JSONObject> items(String body, JSONArray links) throws Exception {
        List<JSONObject> out = new ArrayList<>();
        JSONObject feed = new JSONObject(body);
        if (!"kids-feed".equals(feed.optString("schulplan"))) return out;
        JSONArray u = feed.optJSONArray("u");
        if (u == null || links == null) return out;
        for (int i = 0; i < links.length(); i++) {
            JSONObject l = links.optJSONObject(i);
            if (l == null) continue;
            JSONObject upd = null;
            for (int j = 0; j < u.length(); j++) {
                JSONObject x = u.optJSONObject(j);
                if (x != null && l.optString("h").equals(x.optString("h")) && l.optString("c").equals(x.optString("c"))) {
                    upd = x;
                    break;
                }
            }
            if (upd == null) continue;
            String who = upd.optString("t", l.optString("t"));
            try {
                add(out, new JSONObject(open(l.optString("k"), upd.optString("d"))), who, l);
            } catch (Exception ignored) {
                // falscher Schlüssel oder beschädigt – die App prüft beim Öffnen genauer
            }
            JSONObject s = upd.optJSONObject("s");
            String tag = l.optString("tag");
            if (s != null && !tag.isEmpty() && s.has(tag)) {
                try {
                    add(out, new JSONObject(open(l.optString("s"), s.optString(tag))), who, l);
                } catch (Exception ignored) {
                }
            }
        }
        return out;
    }

    private static void add(List<JSONObject> out, JSONObject data, String who, JSONObject link) throws Exception {
        JSONArray p = data.optJSONArray("push");
        if (p == null) return;
        for (int i = 0; i < p.length(); i++) {
            JSONObject x = p.optJSONObject(i);
            if (x == null || x.optString("i").isEmpty()) continue;
            x.put("who", who);
            x.put("lc", link.optString("h") + ":" + link.optString("c"));
            out.add(x);
        }
    }

    /** Eindeutiger Schlüssel eines Eintrags (gleiches Format wie in der App: Lehrkraft:Klasse|Eintrag). */
    static String key(JSONObject x) {
        return x.optString("lc") + "|" + x.optString("i");
    }

    static int tmin(String s) {
        if (s == null) return -1;
        Matcher m = Pattern.compile("^(\\d{1,2}):(\\d{2})").matcher(s.trim());
        if (!m.find()) return -1;
        int h = Integer.parseInt(m.group(1)), mi = Integer.parseInt(m.group(2));
        return h < 24 && mi < 60 ? h * 60 + mi : -1;
    }

    /** Liegt die Minute des Tages in der Ruhezeit? */
    static boolean inQuiet(JSONObject n, int minute) {
        if (n == null || !n.optBoolean("quiet", false)) return false;
        int f = tmin(n.optString("qFrom")), t = tmin(n.optString("qTo"));
        if (f < 0 || t < 0 || f == t) return false;
        return f < t ? minute >= f && minute < t : minute >= f || minute < t;
    }

    /** Minuten bis zum Ende der Ruhezeit (0, wenn gerade keine ist). */
    static int minutesToQuietEnd(JSONObject n, int minute) {
        if (!inQuiet(n, minute)) return 0;
        int d = tmin(n.optString("qTo")) - minute;
        return d <= 0 ? d + 1440 : d;
    }

    /** Ist diese Art von Benachrichtigung eingeschaltet? */
    static boolean enabled(JSONObject n, String kind) {
        if (n == null) return true;
        if (!n.optBoolean("on", true)) return false;
        switch (kind == null ? "" : kind) {
            case "msg":
                return n.optBoolean("msg", true);
            case "hw":
                return n.optBoolean("hw", true);
            case "ex":
                return n.optBoolean("ex", true);
            case "g":
                return n.optBoolean("g", true);
            default:
                return n.optBoolean("news", true);
        }
    }
}
