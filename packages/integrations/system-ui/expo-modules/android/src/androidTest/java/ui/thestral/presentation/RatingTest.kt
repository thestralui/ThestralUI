package ui.thestral.presentation

import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import androidx.core.view.ViewCompat
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RatingTest {
  @Test fun hardwareInputProposesOneHalfStarAndRejectionRestoresTheAcceptedScore() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val changes = mutableListOf<Pair<Int, Double>>()
      val bar = ControlledRatingBar(runner.targetContext.materialTheme()) { revision, score ->
        changes.add(revision to score)
      }
      fun layout() {
        bar.measure(View.MeasureSpec.UNSPECIFIED, View.MeasureSpec.UNSPECIFIED)
        bar.layout(0, 0, bar.measuredWidth, bar.measuredHeight)
      }
      val initial = RatingConfig().apply {
        revision = 12
        label = "Service"
        text = "3 of 7"
        max = 7
        step = 0.5
        score = 3.0
      }
      bar.configure(initial)
      layout()
      assertEquals(7, bar.numStars)
      assertEquals(0.5f, bar.stepSize, 0f)
      assertEquals("Service", bar.contentDescription)
      assertEquals("3 of 7", ViewCompat.getStateDescription(bar))
      assertTrue(changes.isEmpty())
      val right = KeyEvent.KEYCODE_DPAD_RIGHT
      assertTrue(bar.onKeyDown(right, KeyEvent(KeyEvent.ACTION_DOWN, right)))
      assertEquals(listOf(12 to 3.5), changes)
      assertEquals(3f, bar.rating, 0f)

      bar.configure(RatingConfig().apply {
        revision = 13
        readOnly = true
        score = 2.0
        direction = "rtl"
      })
      layout()
      assertEquals(View.LAYOUT_DIRECTION_RTL, bar.layoutDirection)
      assertTrue(bar.isIndicator)
      assertFalse(bar.isFocusable)
      assertEquals(2f, bar.rating, 0f)
      bar.configure(RatingConfig().apply { enabled = false })
      assertFalse(bar.isEnabled)
      bar.onKeyDown(right, KeyEvent(KeyEvent.ACTION_DOWN, right))
      assertEquals(0f, bar.rating, 0f)
      assertEquals(listOf(12 to 3.5), changes)
    }
  }

  @Test fun cancelledAndSupersededDragsCannotCompleteAgainstANewOwner() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val changes = mutableListOf<Pair<Int, Double>>()
      val bar = ControlledRatingBar(runner.targetContext.materialTheme()) { revision, score ->
        changes.add(revision to score)
      }
      bar.configure(RatingConfig().apply { score = 2.0 })
      bar.layout(0, 0, 500, 100)
      fun touch(action: Int) {
        val event = MotionEvent.obtain(0, 1, action, 499f, 50f, 0)
        try { bar.onTouchEvent(event) } finally { event.recycle() }
      }
      touch(MotionEvent.ACTION_DOWN)
      touch(MotionEvent.ACTION_CANCEL)
      assertEquals(2f, bar.rating, 0f)
      touch(MotionEvent.ACTION_DOWN)
      bar.configure(RatingConfig().apply { revision = 1; score = 1.0 })
      touch(MotionEvent.ACTION_UP)
      assertEquals(1f, bar.rating, 0f)
      assertTrue(changes.isEmpty())
      touch(MotionEvent.ACTION_DOWN)
      touch(MotionEvent.ACTION_UP)
      assertEquals(listOf(1 to 5.0), changes)
    }
  }
}
