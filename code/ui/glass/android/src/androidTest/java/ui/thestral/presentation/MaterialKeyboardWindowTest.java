package ui.thestral.presentation;

import static androidx.test.platform.app.InstrumentationRegistry.getInstrumentation;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static ui.thestral.presentation.KeyboardWindowKt.keyboardWindowId;
import static ui.thestral.presentation.KeyboardWindowKt.keyboardWindowMetrics;

import android.app.Activity;
import android.app.Dialog;
import android.view.Gravity;
import android.view.Window;
import android.widget.EditText;
import androidx.test.core.app.ActivityScenario;
import java.util.Map;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class MaterialKeyboardWindowTest {
  private ActivityScenario<Activity> scene;
  private Dialog dialog;
  private EditText editor;

  @Before public void showOffsetEditor() {
    scene = ActivityScenario.launch(Activity.class);
    scene.onActivity(activity -> {
      editor = new EditText(activity);
      dialog = new Dialog(activity);
      dialog.setContentView(editor);
      dialog.show();
      Window window = dialog.getWindow();
      window.setGravity(Gravity.CENTER);
      window.setLayout(240, 160);
    });
    getInstrumentation().waitForIdleSync();
  }

  @After public void closeEditor() {
    try {
      scene.onActivity(activity -> dialog.dismiss());
    } finally {
      scene.close();
    }
  }

  @Test public void editorReportsItsWindowOffsetInScreenCoordinates() {
    scene.onActivity(activity -> {
      int[] screen = new int[2];
      int[] local = new int[2];
      editor.getLocationOnScreen(screen);
      editor.getLocationInWindow(local);
      assertTrue("Dialog must be offset vertically", screen[1] != local[1]);
      float density = editor.getResources().getDisplayMetrics().density;
      Map<String, Object> metrics = keyboardWindowMetrics(editor);
      assertNotNull(metrics);
      assertEquals((screen[0] - local[0]) / density, metrics.get("x"));
      assertEquals((screen[1] - local[1]) / density, metrics.get("y"));
    });
  }

  @Test public void editorUsesItsDialogIdentityAcrossWindows() {
    scene.onActivity(activity -> {
      String owner = keyboardWindowId(dialog.getWindow().getDecorView());
      String underlying = keyboardWindowId(activity.getWindow().getDecorView());
      Map<String, Object> metrics = keyboardWindowMetrics(editor);
      assertNotNull(metrics);
      assertNotNull(owner);
      assertNotNull(underlying);
      assertEquals(owner, metrics.get("windowID"));
      assertNotEquals(underlying, metrics.get("windowID"));
    });
  }
}
