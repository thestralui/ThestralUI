package ui.thestral.presentation

import android.content.Context
import android.view.ContextThemeWrapper
import android.view.Gravity
import android.view.View
import androidx.core.graphics.ColorUtils
import com.google.android.material.progressindicator.BaseProgressIndicator
import com.google.android.material.progressindicator.CircularProgressIndicator
import com.google.android.material.progressindicator.LinearProgressIndicator
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.views.ExpoView
import kotlin.math.roundToInt

@OptimizedRecord
class GaugeConfiguration : Record {
  @Field var fraction = 0.0
  @Field var variant = "linear"
  @Field var scheme = "light"
  @Field var direction = "ltr"

  fun makeIndicator(context: Context): BaseProgressIndicator<*> {
    val theme = if (scheme == "dark") com.google.android.material.R.style.Theme_Material3_Dark_NoActionBar
      else com.google.android.material.R.style.Theme_Material3_Light_NoActionBar
    val themed = ContextThemeWrapper(context, theme)
    if (variant == "circular") return CircularProgressIndicator(themed)
    return LinearGaugeIndicator(themed).apply { useCapacityTrack(variant == "capacity") }
  }
}

private class LinearGaugeIndicator(context: Context) : LinearProgressIndicator(context) {
  private val normalThickness = trackThickness

  init { indicatorDirection = INDICATOR_DIRECTION_START_TO_END }

  fun useCapacityTrack(capacity: Boolean) {
    // Material 3 rounds the track by a fraction of its thickness.
    trackThickness = if (capacity) normalThickness * 2 else normalThickness
  }
}

class GaugeTrackView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true
  var configuration = GaugeConfiguration()
  var accent: Int? = null
  private var indicator: BaseProgressIndicator<*>? = null
  private var shape: String? = null
  private var appearance: String? = null

  fun update() {
    val config = configuration
    val dark = config.scheme == "dark"
    val styleChanged = shape != config.variant || appearance != config.scheme
    val replace = indicator == null || appearance != config.scheme ||
      (shape == "circular") != (config.variant == "circular")
    if (replace) {
      removeAllViews()
      val widget = config.makeIndicator(context)
      indicator = widget
      widget.isIndeterminate = false
      widget.max = 10000
      widget.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
      addView(widget, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT).apply {
        gravity = Gravity.CENTER
      })
    } else if (styleChanged) {
      (indicator as? LinearGaugeIndicator)?.useCapacityTrack(config.variant == "capacity")
    }
    shape = config.variant
    appearance = config.scheme
    val widget = requireNotNull(indicator)
    val color = accent ?: context.getColor(if (dark) com.google.android.material.R.color.m3_sys_color_dark_primary
        else com.google.android.material.R.color.m3_sys_color_light_primary)
    widget.setIndicatorColor(color)
    widget.trackColor = ColorUtils.setAlphaComponent(color, 65)
    widget.layoutDirection = if (config.direction == "rtl") View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
    val fraction = if (config.fraction.isNaN()) 0.0 else config.fraction.coerceIn(0.0, 1.0)
    val progress = (fraction * widget.max).roundToInt()
    if (widget.progress != progress) {
      widget.setProgressCompat(progress, false)
      // Material's queued spring can replay its starting value on the next frame,
      // even for a non-animated update. Settle the drawable again before that draw.
      widget.postOnAnimation { widget.progressDrawable?.jumpToCurrentState() }
    }
    if (styleChanged && isLaidOut && width > 0 && height > 0) measureAndLayout()
  }
}
