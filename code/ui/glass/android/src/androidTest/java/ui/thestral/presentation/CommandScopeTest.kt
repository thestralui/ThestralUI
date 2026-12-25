package ui.thestral.presentation

import android.app.Activity
import android.view.KeyEvent
import android.view.View
import android.widget.FrameLayout
import androidx.activity.ComponentDialog
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotSame
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class CommandScopeTest {
  private fun escape(id: String) = KeyboardCommand().apply {
    this.id = id
    key = "Escape"
    title = "Close"
  }

  @Test fun bareEscapeInTheModalWindowTargetsOnlyTheTopEnabledLayer() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val focused = CountDownLatch(1)
      lateinit var dialog: ComponentDialog
      lateinit var outer: View
      lateinit var inner: View
      scenario.onActivity { activity ->
        dialog = ComponentDialog(activity)
        outer = FrameLayout(activity)
        inner = View(activity)
        (outer as FrameLayout).addView(inner, 80, 80)
        dialog.setContentView(outer)
        dialog.show()
        val decor = dialog.window!!.decorView
        decor.viewTreeObserver.addOnWindowFocusChangeListener { if (it) focused.countDown() }
        if (decor.hasWindowFocus()) focused.countDown()
      }
      // The main looper can be idle before WindowManager grants keyboard focus.
      assertTrue("The modal must own keyboard focus", focused.await(15, TimeUnit.SECONDS))
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity { activity ->
        val calls = mutableListOf<String>()
        val child = escape("child")
        val parent = escape("parent")
        val search = KeyboardCommand().apply { id = "search"; key = "k" }
        val original = dialog.window!!.callback
        val activityCallback = activity.window.callback
        val first = KeyboardScope(outer, { listOf(parent, search) }) { calls.add(it) }
        val last = KeyboardScope(inner, { listOf(child) }) { calls.add(it) }
        try {
          first.attach(activity.window)
          last.attach(activity.window)
          val callback = dialog.window!!.callback
          assertTrue(inner.isShown && inner.hasWindowFocus())
          assertNotSame("The modal owns its own keyboard callback", original, callback)
          assertSame(activityCallback, activity.window.callback)
          val down = KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ESCAPE)
          val up = KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ESCAPE)
          assertTrue(callback.dispatchKeyEvent(down))
          assertTrue(callback.dispatchKeyEvent(KeyEvent.changeTimeRepeat(down, down.eventTime, 1)))
          assertTrue(callback.dispatchKeyEvent(up))
          assertEquals(listOf("child"), calls)
          callback.dispatchKeyEvent(KeyEvent(0, 0, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ESCAPE, 0, KeyEvent.META_CTRL_ON))
          callback.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_K))
          callback.dispatchKeyShortcutEvent(down)
          assertEquals(listOf("child"), calls)
          assertTrue(callback.dispatchKeyShortcutEvent(KeyEvent(0, 0, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_K, 0, KeyEvent.META_CTRL_ON)))
          child.enabled = false
          assertTrue(callback.dispatchKeyEvent(down))
          assertTrue(callback.dispatchKeyEvent(up))
          child.enabled = true
          inner.visibility = View.GONE
          assertTrue(callback.dispatchKeyEvent(down))
          assertTrue(callback.dispatchKeyEvent(up))
          assertEquals(listOf("child", "search", "parent", "parent"), calls)
        } finally {
          last.detach()
          first.detach()
          assertSame(original, dialog.window!!.callback)
          dialog.dismiss()
        }
      }
    }
  }
}
