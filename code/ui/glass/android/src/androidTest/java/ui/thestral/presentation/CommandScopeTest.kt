package ui.thestral.presentation

import android.app.Activity
import android.view.KeyEvent
import android.view.View
import android.widget.FrameLayout
import android.widget.EditText
import androidx.activity.ComponentDialog
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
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

  @Test fun focusedDrawnTargetReceivesOnlyItsOwnArrowDownsAndRepeats() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val focused = CountDownLatch(1)
      lateinit var thumb: View
      lateinit var tab: View
      lateinit var editor: EditText
      scenario.onActivity { activity ->
        val root = FrameLayout(activity)
        thumb = View(activity).apply { id = 40; isFocusableInTouchMode = true }
        tab = View(activity).apply { id = 41; isFocusableInTouchMode = true }
        editor = EditText(activity)
        root.addView(thumb, 90, 50)
        root.addView(tab, 90, 50)
        root.addView(editor, 90, 50)
        activity.setContentView(root)
        root.viewTreeObserver.addOnWindowFocusChangeListener { if (it) focused.countDown() }
        if (root.hasWindowFocus()) focused.countDown()
      }
      assertTrue(focused.await(15, TimeUnit.SECONDS))
      scenario.onActivity { activity ->
        val window = activity.window
        val original = window.callback
        val events = mutableListOf<Map<String, Any>>()
        val slider = KeyboardTarget(thumb, window, 10, "horizontal", false) { events.add(it) }
        val choice = KeyboardTarget(tab, window, 11, "vertical", true) { events.add(it) }
        val typing = KeyboardTarget(editor, window, 12, "both", true) { events.add(it) }
        try {
          slider.focus()
          assertTrue(thumb.isFocused)
          val right = KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_DPAD_RIGHT)
          assertTrue(window.callback.dispatchKeyEvent(right))
          assertTrue(window.callback.dispatchKeyEvent(KeyEvent.changeTimeRepeat(right, right.eventTime, 1)))
          assertEquals(listOf(false, true), events.map { it["repeat"] })
          assertEquals(listOf(40, 40), events.map { it["focusedTag"] })
          assertFalse(slider.dispatch(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_DPAD_RIGHT)))
          assertFalse(slider.dispatch(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_DPAD_DOWN)))
          choice.focus()
          assertTrue(tab.isFocused)
          assertFalse(slider.dispatch(right))
          val shortcut = KeyEvent(0, 0, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_K, 0, KeyEvent.META_CTRL_ON)
          assertFalse(choice.dispatch(shortcut))
          assertEquals("k", events.last()["key"])
          assertEquals(true, events.last()["ctrlKey"])
          assertEquals(41, events.last()["focusedTag"])
          assertEquals(11, events.last()["binding"])
          assertTrue(window.callback.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_DPAD_DOWN)))
          assertEquals("ArrowDown", events.last()["key"])
          assertTrue(editor.requestFocus())
          assertFalse(typing.dispatch(right))
          assertEquals(4, events.size)
          val heading = KeyboardTarget(thumb, window, 17, "accordion-vertical", false) { events.add(it) }
          try {
            heading.focus()
            assertFalse(heading.dispatch(right))
            for (key in listOf(KeyEvent.KEYCODE_MOVE_HOME, KeyEvent.KEYCODE_MOVE_END, KeyEvent.KEYCODE_DPAD_DOWN)) {
              assertTrue(window.callback.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, key)))
            }
            assertEquals(listOf("Home", "End", "ArrowDown"), events.drop(4).map { it["key"] })
            assertTrue(events.drop(4).all { it["focusedTag"] == 40 && it["binding"] == 17 })
          } finally {
            heading.release()
          }
        } finally {
          slider.release()
          choice.release()
          typing.release()
        }
        assertSame(original, window.callback)
      }
    }
  }
}
