package ui.thestral.presentation

import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.EditText
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialDialogLifecycleTest {
  @Test fun appearanceFollowsTheDecorTransitionOnEveryVisitEvenWithoutResizing() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      val events = mutableListOf<String>()
      lateinit var window: MaterialDialogWindow
      lateinit var body: EditText
      lateinit var removed: CountDownLatch
      lateinit var appeared: CountDownLatch
      scenario.onActivity { activity ->
        body = EditText(activity).apply { minimumHeight = 90 }
        window = MaterialDialogWindow(body, { error("Unexpected cancellation") }, {
          events.add("removed")
          removed.countDown()
        }) { _, _ -> }
        window.onAppear = {
          assertTrue(body.isShown)
          assertTrue(body.requestFocus())
          assertSame(body, body.rootView.findFocus())
          val flags = (body.rootView.layoutParams as WindowManager.LayoutParams).flags
          assertEquals(0, flags and WindowManager.LayoutParams.FLAG_ALT_FOCUSABLE_IM)
          body.clearFocus()
          events.add("appeared")
          appeared.countDown()
        }
        window.onTransition = { event ->
          val result = event["finished"]?.let { " $it" } ?: ""
          events.add("${event["cause"]} ${event["phase"]}$result")
        }
      }
      try {
        repeat(2) {
          appeared = CountDownLatch(1)
          removed = CountDownLatch(1)
          scenario.onActivity { activity -> window.update(activity, true, false, true, true) }
          assertTrue(appeared.await(5, TimeUnit.SECONDS))
          scenario.onActivity { body.minimumHeight += 10 }
          runner.waitForIdleSync()
          scenario.onActivity { activity -> window.update(activity, false, false, true, true) }
          assertTrue(removed.await(5, TimeUnit.SECONDS))
        }
        val visit = listOf("enter start", "enter end true", "appeared", "exit start", "exit end true", "removed")
        assertEquals(visit + visit, events)
      } finally {
        scenario.onActivity { window.detach() }
      }
    }
  }

  @Test fun nonModalWindowPassesOutsideTapsThroughAndRestoresModalityInPlace() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var window: MaterialDialogWindow
      lateinit var page: Button
      lateinit var body: View
      var clicks = 0
      val point = IntArray(2)
      scenario.onActivity { activity ->
        page = Button(activity).apply { setOnClickListener { clicks++ } }
        activity.setContentView(page)
        body = Button(activity).apply { text = "Dialog action" }
        window = MaterialDialogWindow(body, { error("Unexpected cancellation") }, {}) { _, _ -> }
        window.update(activity, true, false, true, true, allowBackgroundInteraction = true)
      }
      try {
        runner.waitForIdleSync()
        scenario.onActivity {
          val flags = (body.rootView.layoutParams as WindowManager.LayoutParams).flags
          assertTrue(flags and WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL != 0)
          assertEquals(0, flags and WindowManager.LayoutParams.FLAG_DIM_BEHIND)
          page.getLocationOnScreen(point)
          point[0] += page.width / 2
          point[1] += page.height / 6
          val panel = IntArray(2).also { body.rootView.getLocationOnScreen(it) }
          assertTrue(point[1] < panel[1])
        }
        val start = SystemClock.uptimeMillis()
        for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP)) {
          val event = MotionEvent.obtain(start, SystemClock.uptimeMillis(), action,
            point[0].toFloat(), point[1].toFloat(), 0)
          event.source = InputDevice.SOURCE_TOUCHSCREEN
          try { runner.sendPointerSync(event) } finally { event.recycle() }
        }
        runner.waitForIdleSync()
        scenario.onActivity { activity ->
          assertEquals(1, clicks)
          assertTrue(body.isShown)
          val owner = body.rootView
          window.update(activity, true, false, true, true, allowBackgroundInteraction = false)
          assertSame(owner, body.rootView)
          val flags = (owner.layoutParams as WindowManager.LayoutParams).flags
          assertEquals(0, flags and WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL)
          assertTrue(flags and WindowManager.LayoutParams.FLAG_DIM_BEHIND != 0)
        }
      } finally {
        scenario.onActivity { window.detach() }
      }
    }
  }
}
