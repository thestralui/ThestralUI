package ui.thestral.presentation

import android.graphics.Rect
import android.os.Build
import android.util.DisplayMetrics
import android.util.TypedValue

// A preview specifies physical reading size in dp. React Native still
// renders in sp, so invert the same Android curve for each metric.
internal fun previewTextSp(dp: Double, metrics: DisplayMetrics): Double {
  val pixels = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, dp.toFloat(), metrics)
  val sp = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
    TypedValue.deriveDimension(TypedValue.COMPLEX_UNIT_SP, pixels, metrics)
  } else {
    pixels / TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 1f, metrics)
  }
  return sp.toDouble()
}

// Apply the extra space after conversion. Android 14 and later can
// use different scaling factors at the two ends of the same interval.
internal fun extendLineSp(sp: Double, extraDp: Double, metrics: DisplayMetrics): Double {
  val line = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sp.toFloat(), metrics)
  return previewTextSp(line.toDouble() / metrics.density + extraDp, metrics)
}

// Only move ink when the outline would cross the line. Use at most one
// stroke of spare space and preserve the original baseline for roomy labels.
internal fun choiceInkAdjustment(line: Int, baseline: Int, ink: Rect, stroke: Int): Int {
  val above = baseline + ink.top
  val below = line - baseline - ink.bottom
  if (ink.isEmpty || minOf(above, below) >= stroke) return 0
  return ((below - above) / 2).coerceIn(-stroke, stroke)
}
