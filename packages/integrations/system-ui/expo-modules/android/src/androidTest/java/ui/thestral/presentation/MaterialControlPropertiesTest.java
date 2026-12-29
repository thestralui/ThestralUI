package ui.thestral.presentation;

import static android.view.View.MeasureSpec.EXACTLY;
import static android.view.View.MeasureSpec.UNSPECIFIED;
import static android.view.View.MeasureSpec.makeMeasureSpec;
import static java.util.Collections.emptyList;
import static java.util.Collections.singletonList;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.app.Activity;
import android.graphics.RectF;
import android.view.View;
import android.view.ViewGroup;
import androidx.test.core.app.ActivityScenario;
import com.facebook.react.bridge.BridgeReactContext;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests;
import com.facebook.react.uimanager.ThemedReactContext;
import com.google.android.material.button.MaterialButton;
import com.google.android.material.materialswitch.MaterialSwitch;
import expo.modules.core.ModuleRegistry;
import expo.modules.kotlin.AppContext;
import java.lang.ref.WeakReference;
import java.util.Collections;
import java.util.List;
import java.util.function.BiConsumer;
import org.junit.Test;

public class MaterialControlPropertiesTest {
  private void withHost(BiConsumer<ThemedReactContext, AppContext> check) {
    ReactNativeFeatureFlagsForTests.INSTANCE.setUp();
    try (ActivityScenario<Activity> scene = ActivityScenario.launch(Activity.class)) {
      scene.onActivity(activity -> {
        ReactApplicationContext react = new BridgeReactContext(activity) {
          @Override public boolean isBridgeless() { return true; }
          @Override public List<NativeModule> getNativeModules() { return emptyList(); }
        };
        AppContext app = new AppContext(Collections::emptyMap,
          new ModuleRegistry(emptyList(), emptyList()), new WeakReference<>(react));
        check.accept(new ThemedReactContext(react, activity, null, 1), app);
      });
    }
  }

  @Test public void narrowSwitchFitsBeforeAnyPaletteChange() {
    withHost((context, app) -> {
      MaterialInputView host = new MaterialInputView(context, app);
      InputConfiguration config = new InputConfiguration();
      config.setKind("toggle");
      host.applyConfig(config);
      int width = Math.round(24 * context.getResources().getDisplayMetrics().density);
      host.measure(makeMeasureSpec(width, EXACTLY), makeMeasureSpec(0, UNSPECIFIED));
      host.layout(0, 0, width, host.getMeasuredHeight());
      MaterialSwitch toggle = (MaterialSwitch) host.getChildAt(0);
      assertTrue(toggle.getWidth() > width);
      assertTrue(toggle.getWidth() * toggle.getScaleX() <= width + 0.5f);
      assertEquals(toggle.getScaleX(), toggle.getScaleY(), 0f);
    });
  }

  @Test public void stepperButtonsSpeakTheSuppliedCommands() {
    withHost((context, app) -> {
      MaterialInputView host = new MaterialInputView(context, app);
      InputConfiguration config = new InputConfiguration();
      ((Activity) context.getBaseContext()).setContentView(host);
      config.setKind("stepper");
      config.setValue("2");
      config.setLabel("Voyageurs");
      config.setDecreaseLabel("Retirer un voyageur");
      config.setIncreaseLabel("Ajouter un voyageur");
      host.applyConfig(config);
      ViewGroup row = (ViewGroup) host.getChildAt(0);
      assertEquals("Retirer un voyageur",
        row.getChildAt(0).createAccessibilityNodeInfo().getContentDescription());
      assertEquals("Ajouter un voyageur",
        row.getChildAt(2).createAccessibilityNodeInfo().getContentDescription());
    });
  }

  @Test public void roundedRectangleUsesSmallerCornersThanCapsule() {
    withHost((context, app) -> {
      MaterialActionView host = new MaterialActionView(context, app);
      float density = context.getResources().getDisplayMetrics().density;
      RectF bounds = new RectF(0, 0, 96 * density, 48 * density);
      float capsule = corner(host, "capsule", bounds);
      assertTrue(corner(host, "roundedRectangle", bounds) < capsule);
    });
  }

  private float corner(MaterialActionView host, String shape, RectF bounds) {
    MaterialActionConfig config = new MaterialActionConfig();
    config.setTitle("Read");
    config.setControlShape(shape);
    host.configure(config);
    MaterialButton button = (MaterialButton) host.getChildAt(0);
    return button.getShapeAppearanceModel().getTopLeftCornerSize().getCornerSize(bounds);
  }

  @Test public void focusedButtonExposesItsCustomActionWithoutRangeMetadata() {
    withHost((context, app) -> {
      MaterialActionView host = new MaterialActionView(context, app);
      MaterialNamedAction action = new MaterialNamedAction();
      action.setName("mark");
      action.setLabel("Bookmark");
      MaterialActionConfig config = new MaterialActionConfig();
      config.setTitle("Read");
      config.setActions(singletonList(action));
      host.configure(config);
      View child = host.getChildAt(0);
      assertTrue(child.createAccessibilityNodeInfo().getActionList().stream()
        .anyMatch(item -> "Bookmark".contentEquals(String.valueOf(item.getLabel()))));
    });
  }
}
