package ui.thestral.presentation

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ChartPlotTest {
  @Test fun largeArabicEndpointsUseTheEntireSpaceBetweenNeighboringTicks() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val plot = ChartPlot(runner.targetContext)
      val density = plot.resources.displayMetrics.density
      plot.layout(0, 0, (346 * density).toInt(), (184 * density).toInt())
      val hours = listOf("11 ص", "1 م", "3 م", "5 م", "7 م", "9 م", "11 م")
      val config = ChartConfig().apply {
        direction = "rtl"
        high = 100.0
        typography = MaterialTypography().apply { size = 36.0 }
        ticks = listOf(0, 50, 100).map { ChartTick().apply { label = it.toString(); value = it.toDouble() } }
        points = hours.map { ChartPoint().apply { label = it; value = 50.0 } }
      }
      plot.configure(config)
      val visible = mutableListOf<String>()
      val extended = Bitmap.createBitmap(plot.width, plot.height + 100, Bitmap.Config.ARGB_8888)
      val ink = Canvas(extended)
      val canvas = object : Canvas() {
        override fun drawText(text: String, x: Float, y: Float, paint: Paint) {
          if (paint.textAlign == Paint.Align.CENTER) {
            val half = paint.measureText(text) / 2
            assertTrue(text, x - half >= -0.1f && x + half <= plot.width + 0.1f)
            visible += text
            ink.drawText(text, x, y, paint)
          }
          super.drawText(text, x, y, paint)
        }
      }
      plot.draw(canvas)
      assertEquals(hours.first(), visible.first())
      assertEquals(hours.last(), visible.last())
      assertTrue(visible.size >= 2 && visible.all { it in hours })
      val outside = IntArray(plot.width * 101)
      extended.getPixels(outside, 0, plot.width, 0, plot.height - 1, plot.width, 101)
      assertTrue("Arabic glyphs extend past the native chart edge", outside.all { Color.alpha(it) == 0 })
      extended.recycle()
    }
  }

  @Test fun marksDrawDistinctShapesAndTalkBackTracksChangesInReadingOrder() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val plot = ChartPlot(runner.targetContext)
      plot.layout(0, 0, 640, 320)
      plot.chartColor = Color.rgb(81, 66, 154)
      val config = ChartConfig().apply {
        label = "Busy hours"
        high = 15.0
        ticks = listOf(0, 5, 10, 15).map { n -> ChartTick().apply { label = n.toString(); value = n.toDouble() } }
        points = listOf(3.0, 12.0, 6.0).mapIndexed { i, n ->
          ChartPoint().apply { label = "Hour ${i+1}"; value = n; valueLabel = "${n.toInt()} visits" }
        }
      }
      val counts = mutableListOf<Int>()
      for (mark in listOf("point", "line", "area", "bar")) {
        config.mark = mark
        plot.configure(config)
        val image = Bitmap.createBitmap(plot.width, plot.height, Bitmap.Config.ARGB_8888)
        plot.draw(Canvas(image).apply { drawColor(Color.WHITE) })
        if (InstrumentationRegistry.getArguments().getString("chartEvidence") == "true") {
          runner.targetContext.openFileOutput("chart-$mark.png", 0).use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
        val pixels = IntArray(image.width * image.height)
        image.getPixels(pixels, 0, image.width, 0, 0, image.width, image.height)
        counts += pixels.count { Color.blue(it) - Color.green(it) > 14 && Color.blue(it) - Color.red(it) > 14 }
        image.recycle()
      }
      assertEquals(4, counts.distinct().size)
      assertTrue(counts.all { it > 0 })
      val helper = plot.accessibilityNodeProvider!!
      val left = helper.createAccessibilityNodeInfo(0)!!
      assertEquals("Hour 1, 3 visits", left.contentDescription)
      val first = android.graphics.Rect().also { left.getBoundsInParent(it) }
      config.direction = "rtl"
      plot.configure(config)
      val right = android.graphics.Rect().also { helper.createAccessibilityNodeInfo(0)!!.getBoundsInParent(it) }
      assertTrue(right.centerX() > first.centerX())
      config.points = listOf(ChartPoint().apply { label = "Noon"; value = 6.0; valueLabel = "6 guests" })
      plot.configure(config)
      assertNotEquals(left.contentDescription, helper.createAccessibilityNodeInfo(0)!!.contentDescription)
    }
  }
}
