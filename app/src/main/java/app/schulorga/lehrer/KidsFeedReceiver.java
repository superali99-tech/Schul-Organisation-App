package app.schulorga.lehrer;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Schulplan Kids: schaut im Hintergrund nach Neuem der Lehrkräfte (etwa alle 15 Minuten). */
public class KidsFeedReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        final PendingResult r = goAsync();
        final Context app = c.getApplicationContext();
        new Thread(() -> {
            try {
                KidsFeed.runBackground(app);
            } catch (Exception ignored) {
                // nächster Versuch beim nächsten Alarm
            } finally {
                r.finish();
            }
        }).start();
    }
}
