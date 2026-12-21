package ui.thestral.presentation

import android.app.Activity
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MaterialDisabledButtonTest {
  @Test fun disabledZoomKeepsItsNameAndRoleButRefusesClick() {
    // The instrumentation activity has no React runtime or JNI flag provider.
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val button = MaterialDisabledButton(activity).apply { contentDescription = "Zoom in" }
        activity.setContentView(button)
        assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_YES, button.importantForAccessibility)
        val node = button.createAccessibilityNodeInfo()
        assertEquals(Button::class.java.name, node.className)
        assertEquals("Zoom in", node.contentDescription)
        assertFalse(node.isEnabled)
        assertFalse(node.isFocusable)
        assertFalse(node.isClickable)
        assertFalse(node.actionList.contains(AccessibilityNodeInfo.AccessibilityAction.ACTION_CLICK))
        assertFalse(button.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null))
      }
    }
  }
}
