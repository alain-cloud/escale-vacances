package fr.escale.vacances;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.content.Context;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.InputStream;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class OfflineBundleTest {
    @Test
    public void bundlesCalendarAndTranslations() throws Exception {
        Context app = InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertEquals("fr.escale.vacances", app.getPackageName());
        for (String path : new String[] {
            "public/index.html",
            "public/data/vacances-regionales.json",
            "public/js/i18n/fr.json",
            "public/js/i18n/en.json"
        }) {
            try (InputStream asset = app.getAssets().open(path)) {
                assertTrue(path, asset.read() != -1);
            }
        }
    }
}
