package ui.thestral.presentation

import android.app.Activity
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.view.View
import android.widget.FrameLayout
import android.widget.ScrollView
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ChartPlotTest {
  @Test fun samplesFollowTheVisiblePlotWhenScrollingPastAFixedFooter() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val pane = FrameLayout(activity)
        val scroll = ScrollView(activity).apply { clipChildren = false }
        val content = FrameLayout(activity)
        val plot = ChartPlot(activity)
        val data = ChartConfig().apply {
          points = listOf("Noon", "Dusk").map { name ->
            ChartPoint().apply { label = name; valueLabel = "47%"; spokenValue = "47% at $name" }
          }
        }
        activity.setContentView(pane)
        pane.addView(scroll, 480, 300)
        scroll.addView(content)
        content.addView(View(activity), 480, 900)
        content.addView(plot, FrameLayout.LayoutParams(480, 160).apply { topMargin = 340 })
        val exact = View.MeasureSpec.EXACTLY
        pane.measure(View.MeasureSpec.makeMeasureSpec(480, exact), View.MeasureSpec.makeMeasureSpec(600, exact))
        pane.layout(0, 0, 480, 600)
        val reader = requireNotNull(plot.accessibilityNodeProvider)
        for (direction in listOf("ltr", "rtl")) {
          data.direction = direction
          plot.configure(data)
          for ((offset, height) in listOf(0 to 0, 60 to 20, 200 to 160, 450 to 50, 520 to 0)) {
            scroll.scrollTo(0, offset)
            for (id in data.points.indices) {
              val sample = requireNotNull(reader.createAccessibilityNodeInfo(id))
              val bounds = Rect().also { sample.getBoundsInScreen(it) }
              assertEquals("sample $id at $offset", height, bounds.height())
              assertEquals(height > 0, sample.isVisibleToUser)
              assertEquals(height > 0, sample.isImportantForAccessibility)
              assertEquals("47% at ${data.points[id].label}", sample.contentDescription)
            }
          }
        }
      }
    }
  }

  @Test fun unevenIntervalsKeepBothEndpointsAtMaximumPhoneScale() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = runner.targetContext
      val enlarged = android.content.res.Configuration(context.resources.configuration).apply { fontScale = 1.3f }
      val plot = ChartPlot(context.createConfigurationContext(enlarged))
      val density = plot.resources.displayMetrics.density
      plot.layout(0, 0, (346 * density).toInt(), (184 * density).toInt())
      val hours = listOf("11 ص", "1 م", "3 م", "5 م", "7 م", "9 م", "11 م")
      val results = mutableListOf<List<String>>()
      for (readingOrder in listOf("rtl", "ltr")) {
        plot.configure(ChartConfig().apply {
          direction = readingOrder
          high = 100.0
          typography = MaterialTypography().apply { size = 36.0 }
          ticks = listOf(0, 50, 100).map { ChartTick().apply { label = it.toString(); value = it.toDouble() } }
          points = hours.map { ChartPoint().apply { label = it; value = 50.0 } }
        })
        val image = Bitmap.createBitmap(plot.width, plot.height, Bitmap.Config.ARGB_8888)
        val visible = mutableListOf<String>()
        val spans = mutableListOf<Pair<Float, Float>>()
        var valueEdge = Float.NEGATIVE_INFINITY
        var timeEdge = Float.POSITIVE_INFINITY
        val canvas = object : Canvas(image) {
          override fun drawText(text: String, x: Float, y: Float, paint: Paint) {
            val ink = Rect()
            paint.getTextBounds(text, 0, text.length, ink)
            if (paint.textAlign == Paint.Align.CENTER) {
              if (text == hours.first()) timeEdge = y + ink.top
              val half = paint.measureText(text) / 2
              spans += (x - half) to (x + half)
              visible += text
            } else {
              valueEdge = maxOf(valueEdge, y + ink.bottom)
            }
            super.drawText(text, x, y, paint)
          }
        }
        canvas.drawColor(Color.WHITE)
        plot.draw(canvas)
        if (InstrumentationRegistry.getArguments().getString("chartEvidence") == "true") {
          context.openFileOutput("endpoints-$readingOrder.png", 0).use {
            image.compress(Bitmap.CompressFormat.PNG, 100, it)
          }
        }
        image.recycle()
        val gap = timeEdge - valueEdge
        assertTrue("Axis ink gap in $readingOrder was $gap px", gap.isFinite() && gap >= PlatformLayout.chartLabelGap * density - 1f)
        assertTrue(spans.all { it.first >= -0.1f && it.second <= plot.width + 0.1f })
        assertTrue(spans.sortedBy { it.first }.zipWithNext().all { it.first.second < it.second.first })
        results += visible
      }
      for (visible in results) {
        assertEquals(hours.first(), visible.first())
        assertEquals(hours.last(), visible.last())
      }
    }
  }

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
      assertEquals("Hour 1 3 visits", left.contentDescription)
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
