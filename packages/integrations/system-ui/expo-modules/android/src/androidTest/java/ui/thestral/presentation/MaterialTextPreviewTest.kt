package ui.thestral.presentation

import android.content.res.Configuration
import android.graphics.Rect
import android.util.TypedValue
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MaterialTextPreviewTest {
  @Test fun fontAndLineDimensionsRoundTripThroughTheCurrentSystemCurve() {
    val base = InstrumentationRegistry.getInstrumentation().targetContext
    for (scale in listOf(1f, 1.3f, 2f, 1f)) {
      val config = Configuration(base.resources.configuration).apply { fontScale = scale }
      val metrics = base.createConfigurationContext(config).resources.displayMetrics
      for (dp in listOf(12.0, 15.0, 37.44, 46.8, 49.92, 59.28)) {
        val sp = previewTextSp(dp, metrics)
        val pixels = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sp.toFloat(), metrics)
        assertEquals("Preview at $scale for $dp dp", dp * metrics.density, pixels.toDouble(), 0.01)
      }
    }
  }

  @Test fun outlinedMarksUseSpareSpaceOnTheOppositeSideOfTheLine() {
    // Relative to the 156 px line, the first accent starts two pixels
    // above it and the second label's dots extend one pixel past its end.
    val line = 156
    val baseline = 108
    val high = Rect(0, -110, 200, 33)
    val low = Rect(0, -98, 200, 49)
    val stroke = 7
    assertEquals(7, choiceInkAdjustment(line, baseline, high, stroke))
    assertEquals(-5, choiceInkAdjustment(line, baseline, low, stroke))
    assertEquals(0, choiceInkAdjustment(line, baseline, Rect(0, -86, 200, 33), stroke))
    assertEquals(0, choiceInkAdjustment(line, baseline, Rect(), stroke))
  }

  @Test fun nativeInkMeasurementIsBoundedAndLeavesMultilineTextAlone() {
    val base = InstrumentationRegistry.getInstrumentation().targetContext
    val config = Configuration(base.resources.configuration).apply { fontScale = 1.3f }
    val context = base.createConfigurationContext(config)
    val metrics = context.resources.displayMetrics
    val role = MaterialTypography().apply {
      family = "sans-serif"
      size = 36.0
      weight = "800"
      lineHeight = 45.6
    }
    val px = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 36f, metrics)
    val limit = contrastStroke(kotlin.math.ceil(px)) / metrics.density.toDouble()
    for (label in listOf("أرقام", "آسيوي", "Ångström")) {
      val shift = role.choiceInkOffset(context, label)
      assertTrue("Vertical inset for $label", shift in -limit..limit)
      assertEquals(shift, role.choiceInkOffset(context, label), 0.0)
    }
    assertEquals(0.0, role.choiceInkOffset(context, "سطر\nآخر"), 0.0)
    assertEquals(0.0, role.choiceInkOffset(context, ""), 0.0)
  }

  @Test fun extraInkSpaceRetainsItsPhysicalSizeAcrossFontCurves() {
    val base = InstrumentationRegistry.getInstrumentation().targetContext
    for (scale in listOf(1f, 1.3f, 2f)) {
      val config = Configuration(base.resources.configuration).apply { fontScale = scale }
      val metrics = base.createConfigurationContext(config).resources.displayMetrics
      for (sp in listOf(15.0, 23.4, 45.6)) {
        fun px(value: Double) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, value.toFloat(), metrics)
        val taller = extendLineSp(sp, 12.0 / metrics.density, metrics)
        assertEquals(12f, px(taller) - px(sp), .1f)
      }
    }
  }
}
