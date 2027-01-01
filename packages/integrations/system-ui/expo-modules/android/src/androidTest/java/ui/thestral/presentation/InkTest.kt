package ui.thestral.presentation

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.PointF
import android.view.InputDevice
import android.view.MotionEvent
import android.widget.FrameLayout
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class InkTest {
  private val runner = InstrumentationRegistry.getInstrumentation()
  private val completed = mutableListOf<Pair<Int, List<PointF>>>()
  private val cancelled = mutableListOf<Pair<Int, String>>()

  private fun surface() = InkSurface(runner.targetContext,
    { revision, points -> completed.add(revision to points) },
    { revision, reason -> cancelled.add(revision to reason) }).apply {
    layout(0, 0, 400, 200)
    configure(InkConfig().apply { revision = 1; enabled = true })
  }

  private fun coords(x: Float, y: Float) = MotionEvent.PointerCoords().also {
    it.x = x
    it.y = y
  }

  private fun InkSurface.stylus(action: Int, x: Float, y: Float, history: Boolean = false): Boolean {
    val pen = MotionEvent.PointerProperties().apply {
      id = 7
      toolType = MotionEvent.TOOL_TYPE_STYLUS
    }
    val event = MotionEvent.obtain(0L, 1L, action, 1, arrayOf(pen), arrayOf(coords(x, y)),
      0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_STYLUS, 0)
    try {
      if (history) event.addBatch(2L, arrayOf(coords(300f, 150f)), 0)
      return onTouchEvent(event)
    } finally {
      event.recycle()
    }
  }

  private fun InkSurface.pixelAt(x: Int, y: Int): Int {
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    try {
      draw(Canvas(bitmap))
      return bitmap.getPixel(x, y)
    } finally {
      bitmap.recycle()
    }
  }

  @Test fun stylusHistoryIsOrderedAndParentInterceptionLastsOnlyUntilRelease() {
    runner.runOnMainSync {
      val pad = surface()
      val requests = mutableListOf<Boolean>()
      val parent = object : FrameLayout(runner.targetContext) {
        override fun requestDisallowInterceptTouchEvent(disallowIntercept: Boolean) {
          requests.add(disallowIntercept)
          super.requestDisallowInterceptTouchEvent(disallowIntercept)
        }
      }
      parent.addView(pad)
      assertTrue(pad.stylus(MotionEvent.ACTION_DOWN, 100f, 50f))
      assertTrue(pad.stylus(MotionEvent.ACTION_MOVE, 200f, 100f, history = true))
      assertEquals(listOf(true), requests)
      assertTrue(completed.isEmpty())
      assertTrue(pad.stylus(MotionEvent.ACTION_UP, 420f, 240f))
      assertEquals(listOf(true, false), requests)
      assertEquals(1, completed.single().first)
      assertEquals(listOf(PointF(.25f, .25f), PointF(.5f, .5f), PointF(.75f, .75f),
        PointF(1f, 1f)), completed.single().second)
      assertFalse(pad.stylus(MotionEvent.ACTION_DOWN, 0f, 0f))
      assertTrue(Color.alpha(pad.pixelAt(200, 100)) > 0)
      pad.configure(InkConfig().apply { revision = 2; enabled = true })
      assertEquals(Color.TRANSPARENT, pad.pixelAt(200, 100))
      assertTrue(cancelled.isEmpty())
    }
  }

  @Test fun rotationAndCancellationDiscardOnlyTheUnfinishedStroke() {
    runner.runOnMainSync {
      val pad = surface()
      val dot = InkPoint().apply { x = 0.25; y = 0.5 }
      pad.configure(InkConfig().apply { revision = 2; enabled = true; strokes = listOf(listOf(dot)) })
      assertTrue(Color.alpha(pad.pixelAt(100, 100)) > 0)
      pad.stylus(MotionEvent.ACTION_DOWN, 200f, 100f)
      pad.layout(0, 0, 800, 400)
      assertEquals(listOf(2 to "cancel"), cancelled)
      assertTrue(Color.alpha(pad.pixelAt(200, 200)) > 0)
      pad.configure(InkConfig().apply { revision = 3; enabled = true; previewOnly = true })
      assertEquals(Color.TRANSPARENT, pad.pixelAt(200, 200))
      pad.stylus(MotionEvent.ACTION_DOWN, 200f, 100f)
      pad.stylus(MotionEvent.ACTION_CANCEL, 200f, 100f)
      assertEquals(listOf(2 to "cancel", 3 to "cancel"), cancelled)
      pad.configure(InkConfig().apply { revision = 4; enabled = true })
      pad.stylus(MotionEvent.ACTION_DOWN, 200f, 100f)
      pad.configure(InkConfig().apply { revision = 5; enabled = false })
      assertFalse(pad.stylus(MotionEvent.ACTION_UP, 200f, 100f))
      assertTrue(completed.isEmpty())
    }
  }

  @Test fun aSecondPointerCannotFinishThePenStrokeAndATapProducesOnePoint() {
    runner.runOnMainSync {
      val pad = surface()
      pad.stylus(MotionEvent.ACTION_DOWN, 100f, 50f)
      val devices = arrayOf(7, 8).map { id -> MotionEvent.PointerProperties().also { it.id = id } }
      for (action in listOf(MotionEvent.ACTION_POINTER_DOWN, MotionEvent.ACTION_POINTER_UP)) {
        val event = MotionEvent.obtain(0L, 1L, action or (1 shl MotionEvent.ACTION_POINTER_INDEX_SHIFT),
          2, devices.toTypedArray(), arrayOf(coords(100f, 50f), coords(350f, 50f)),
          0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0)
        try { assertTrue(pad.onTouchEvent(event)) } finally { event.recycle() }
      }
      assertTrue(completed.isEmpty())
      pad.stylus(MotionEvent.ACTION_UP, 100f, 50f)
      assertEquals(listOf(PointF(.25f, .25f)), completed.single().second)
    }
  }
}
