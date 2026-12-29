package ui.thestral.presentation

import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.widget.FrameLayout
import androidx.coordinatorlayout.widget.CoordinatorLayout
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.bottomsheet.BottomSheetBehavior
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialSheetDetentsTest {
  @Test fun draggingBetweenConsecutiveMiddlePositionsSettlesAtEachAuthoredHeight() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var parent: CoordinatorLayout
      lateinit var panel: FrameLayout
      lateinit var detents: MaterialSheetDetents
      val events = LinkedBlockingQueue<Int>()
      val stops = listOf(0.20, 0.40, 0.60, 0.80, 1.0)
      scenario.onActivity { activity ->
        val context = activity.materialTheme(false)
        parent = CoordinatorLayout(context)
        panel = FrameLayout(context).apply { isClickable = true }
        val behavior = BottomSheetBehavior<FrameLayout>().apply {
          isFitToContents = false
          state = BottomSheetBehavior.STATE_EXPANDED
          isHideable = false
        }
        parent.addView(panel, CoordinatorLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT).also {
          it.behavior = behavior
        })
        activity.setContentView(parent)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        BottomSheetBehavior.from(panel).peekHeight = panel.rootView.height / 5
        detents = MaterialSheetDetents(panel) { index -> events.add(index) }
        detents.update(stops, stops.lastIndex, 0)
      }
      try {
        runner.waitForIdleSync()
        for ((visit, index) in listOf(3, 2, 1, 2, 3).withIndex()) {
          scenario.onActivity {
            val target = panel.rootView.height * (1.0 - stops[index])
            drag(parent, panel, target.toInt())
          }
          assertEquals("Snap number $visit", index, events.poll(5, TimeUnit.SECONDS))
          scenario.onActivity {
            val target = panel.rootView.height * (1.0 - stops[index])
            assertEquals("Resting top at $index", target, panel.top.toDouble(), 1.5)
            detents.update(stops, index, visit + 1)
          }
        }
        assertTrue(events.isEmpty())
      } finally {
        scenario.onActivity { detents.detach() }
      }
    }
  }

  private fun drag(parent: CoordinatorLayout, panel: View, top: Int) {
    val start = SystemClock.uptimeMillis()
    val initial = panel.top
    val x = panel.width / 2f
    val y = initial + parent.height / 16f
    fun send(action: Int, step: Int) {
      val event = MotionEvent.obtain(start, start + step * 20L, action, x,
        y + (top - initial) * step / 12f, 0)
      try { parent.dispatchTouchEvent(event) } finally { event.recycle() }
    }
    send(MotionEvent.ACTION_DOWN, 0)
    for (step in 1..12) send(MotionEvent.ACTION_MOVE, step)
    send(MotionEvent.ACTION_UP, 12)
  }
}
