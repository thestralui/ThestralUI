package ui.thestral.presentation;

import static androidx.test.platform.app.InstrumentationRegistry.getInstrumentation;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertTrue;

import android.app.Activity;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.view.MenuItem;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ListView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.platform.view.inspector.WindowInspectorCompat;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import kotlin.Unit;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class MaterialMenuRowsTest {
  private ActivityScenario<Activity> scene;
  private View anchor;
  private final Map<String, String> requests = new HashMap<>();
  private final MaterialMenuSession menu = new MaterialMenuSession(
    id -> Unit.INSTANCE, id -> Unit.INSTANCE, (id, token) -> {
      requests.put(id, token);
      return Unit.INSTANCE;
    });

  @Before public void mountAnchor() {
    scene = ActivityScenario.launch(Activity.class);
    scene.onActivity(activity -> {
      anchor = new View(activity);
      activity.setContentView(anchor, new ViewGroup.LayoutParams(80, 60));
    });
    getInstrumentation().waitForIdleSync();
  }

  @After public void closeMenu() {
    try {
      scene.onActivity(activity -> menu.close());
    } finally {
      scene.close();
    }
  }

  private void show(String items) {
    scene.onActivity(activity -> {
      menu.setItems(items);
      menu.show(anchor, false, ThestralMaterialControlsModuleKt.materialTheme(activity, false), null);
    });
  }

  private List<MenuItem> rows() {
    getInstrumentation().waitForIdleSync();
    List<MenuItem> rows = new ArrayList<>();
    scene.onActivity(activity -> {
      try {
        for (View window : WindowInspectorCompat.getGlobalWindowViews()) {
          if (window != anchor.getRootView() && window.isShown()) collectRows(window, rows);
        }
      } catch (WindowInspectorCompat.ViewRetrievalException error) {
        throw new AssertionError(error);
      }
    });
    assertFalse("The popup must display its rows", rows.isEmpty());
    return rows;
  }

  private void collectRows(View view, List<MenuItem> rows) {
    if (view instanceof ListView) {
      ListView list = (ListView) view;
      for (int i = 0; i < list.getCount(); i++) rows.add((MenuItem) list.getItemAtPosition(i));
    } else if (view instanceof ViewGroup) {
      ViewGroup group = (ViewGroup) view;
      for (int i = 0; i < group.getChildCount(); i++) collectRows(group.getChildAt(i), rows);
    }
  }

  @Test public void mixedStateHasItsOwnCaption() {
    show("[{\"id\":\"all\",\"title\":\"All\",\"state\":\"mixed\"}]");
    MenuItem row = rows().get(0);
    assertEquals("− All", row.getTitle().toString());
    assertFalse(row.isCheckable());
  }

  @Test public void sectionHeaderSeparatesItsItemsFromTheFollowingCommand() {
    show("[{\"id\":\"section\",\"type\":\"section\",\"title\":\"Places\","
      + "\"items\":[{\"id\":\"home\",\"title\":\"Home\"}]},{\"id\":\"save\",\"title\":\"Save\"}]");
    List<MenuItem> rows = rows();
    assertEquals("Places", rows.get(0).getTitle());
    assertFalse(rows.get(0).isEnabled());
    assertNotEquals(rows.get(1).getGroupId(), rows.get(2).getGroupId());
  }

  @Test public void destructiveCommandHasAnExplicitForeground() {
    show("[{\"id\":\"delete\",\"title\":\"Delete\",\"destructive\":true}]");
    CharSequence title = rows().get(0).getTitle();
    assertTrue(title instanceof Spanned);
    assertEquals(1, ((Spanned) title).getSpans(0, title.length(), ForegroundColorSpan.class).length);
  }

  @Test public void deferredCommandsKeepTheirOriginalPosition() {
    show("[{\"id\":\"slot\",\"type\":\"deferred\"},{\"id\":\"last\",\"title\":\"Last\"}]");
    scene.onActivity(activity -> MaterialMenuSession.Companion.resolve(
      requests.get("slot"), "[{\"id\":\"first\",\"title\":\"First\"}]"));
    List<MenuItem> rows = rows();
    assertEquals("First", rows.get(0).getTitle());
    assertEquals("Last", rows.get(1).getTitle());
  }

  @Test public void unopenedSubmenuDoesNotStartItsDeferredRequest() {
    show("[{\"id\":\"more\",\"type\":\"submenu\",\"title\":\"More\","
      + "\"items\":[{\"id\":\"late\",\"type\":\"deferred\"}]}]");
    assertEquals("More", rows().get(0).getTitle());
    assertFalse(requests.containsKey("late"));
  }
}
