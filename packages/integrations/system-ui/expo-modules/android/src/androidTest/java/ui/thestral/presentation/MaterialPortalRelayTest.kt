package ui.thestral.presentation

import android.app.Activity
import android.view.View
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ScrollView
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import com.facebook.react.uimanager.DisplayMetricsHolder
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.TouchTargetHelper
import com.facebook.react.views.modal.ReactModalHostView
import com.facebook.react.views.view.ReactViewGroup
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialPortalRelayTest {
  @Test fun blankRelaySpaceReachesThePageAndPortalActionsStillWin() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val root = FrameLayout(activity)
        activity.setContentView(root)
        root.layout(0, 0, 400, 600)
        val react = BridgeReactContext(activity)
        fun install(view: View) {
          view.id = View.generateViewId()
          root.addView(view, 400, 600)
          view.layout(0, 0, 400, 600)
        }
        val page = ReactViewGroup(react).also(::install)
        val source = PortalRelayView(react).apply { portalName = "message" }.also(::install)
        val host = PortalRelayView(react).apply {
          portalName = "message"
          destination = true
        }.also(::install)
        val action = ReactViewGroup(react).apply { id = View.generateViewId() }
        source.mount(action, 0)
        action.layout(20, 30, 200, 100)
        assertSame(host, action.parent)
        fun target(y: Float) = TouchTargetHelper.findTargetTagForTouch(60f, y, root)
        assertEquals(action.id, target(50f))
        assertEquals(page.id, target(400f))

        // An explicit outside-dismiss surface, unlike a relay, is a touch target.
        val outside = ReactViewGroup(react).apply { id = View.generateViewId() }
        source.mount(outside, 0)
        outside.layout(0, 0, 400, 600)
        assertEquals(action.id, target(50f))
        assertEquals(outside.id, target(400f))
        source.unmount(outside)
        source.passThrough = true
        source.connect()
        assertSame(source, action.parent)
        assertEquals(action.id, target(50f))
        assertEquals(page.id, target(400f))
      }
    }
  }

  @Test fun replacingATargetOrGoingInlineMovesTheOriginalEditorAndPreservesItsSelection() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var root: FrameLayout
      scenario.onActivity { activity ->
        root = FrameLayout(activity)
        activity.setContentView(root)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity { activity ->
        val react = BridgeReactContext(activity)
        fun endpoint(target: Boolean) = PortalRelayView(react).apply {
          destination = target
          portalName = "editor"
          root.addView(this, 360, 220)
        }
        val source = endpoint(false)
        val first = endpoint(true)
        val editor = EditText(activity).apply { setText("Preserved") }
        source.mount(editor, 0)
        assertSame(first, editor.parent)
        editor.requestFocus()
        editor.setSelection(2, 6)
        val second = endpoint(true)
        root.removeView(first)
        assertSame(second, editor.parent)
        assertSame(editor, source.owned.single())
        source.passThrough = true
        source.connect()
        assertSame(source, editor.parent)
        assertEquals("Preserved", editor.text.toString())
        assertEquals(2, editor.selectionStart)
        assertEquals(6, editor.selectionEnd)
        source.unmount(editor)
        assertNull(editor.parent)
        assertTrue(source.owned.isEmpty())
      }
    }
  }

  @Test fun closingAndNestingAWindowRetainTheSameFabricContentAndReleaseItsReaderScope() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var owner: FrameLayout
      scenario.onActivity { activity ->
        owner = FrameLayout(activity)
        activity.setContentView(owner)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity { activity ->
        DisplayMetricsHolder.initDisplayMetricsIfNotInitialized(activity)
        val react = object : BridgeReactContext(activity) {
          override fun getCurrentActivity() = activity
        }
        val context = ThemedReactContext(react, activity, null, 1)
        val host = ReactModalHostView(context).apply { transparent = true }
        val editor = EditText(activity).apply { setText("Still editing") }
        val body = ScrollView(activity).apply { addView(editor) }
        host.addView(body, 0)
        try {
          owner.updateRetainedWindow(host, open = true, readerHidden = false)
          val first = requireNotNull(host.dialog)
          assertTrue(first.isShowing)
          editor.setSelection(2, 6)
          owner.updateRetainedWindow(host, open = true, readerHidden = true)
          assertSame(first, host.dialog)
          assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS,
            first.findViewById<View>(android.R.id.content).importantForAccessibility)
          owner.updateRetainedWindow(host, open = false, readerHidden = true)
          assertFalse(first.isShowing)
          assertSame(body, host.getChildAt(0))
          owner.updateRetainedWindow(host, open = true, readerHidden = false)
          assertTrue(requireNotNull(host.dialog).isShowing)
          assertSame(body, host.getChildAt(0))
          assertEquals("Still editing", editor.text.toString())
          assertEquals(2, editor.selectionStart)
          assertEquals(6, editor.selectionEnd)
        } finally {
          owner.updateRetainedWindow(host, open = false, readerHidden = true)
        }
      }
    }
  }
}
