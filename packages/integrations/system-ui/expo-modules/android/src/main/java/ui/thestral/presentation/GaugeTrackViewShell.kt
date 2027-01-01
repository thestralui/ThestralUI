package ui.thestral.presentation

import android.content.Context
import android.view.ContextThemeWrapper
import android.view.Gravity
import android.view.View
import android.widget.LinearLayout
import com.google.android.material.textview.MaterialTextView
import com.google.android.material.progressindicator.BaseProgressIndicator
import com.google.android.material.progressindicator.CircularProgressIndicator
import com.google.android.material.progressindicator.LinearProgressIndicator
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.views.ExpoView
import expo.modules.kotlin.viewevent.EventDispatcher
import kotlin.math.roundToInt

@OptimizedRecord
class GaugeConfiguration : Record {
  @Field var fraction = 0.0
  @Field var variant = "linear"
  @Field var scheme = "light"
  @Field var direction = "ltr"
  @Field var label: String? = null
  @Field var currentValueLabel: String? = null

  fun makeIndicator(context: Context): BaseProgressIndicator<*> {
    val themed = context.materialTheme(scheme == "dark")
    if (variant == "circular") return CircularProgressIndicator(themed)
    return LinearGaugeIndicator(themed).apply { useCapacityTrack(variant == "capacity") }
  }
}

private class LinearGaugeIndicator(context: Context) : LinearProgressIndicator(context) {
  private val normalThickness = trackThickness

  init { indicatorDirection = INDICATOR_DIRECTION_START_TO_END }

  fun useCapacityTrack(capacity: Boolean) {
    // Material 3 rounds the track by a fraction of its thickness.
    trackThickness = if (capacity) (PlatformLayout.capacityTrackThickness * resources.displayMetrics.density).roundToInt() else normalThickness
  }
}

class GaugeTrackView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true
  var configuration = GaugeConfiguration()
  var accent: Int? = null
  private var indicator: BaseProgressIndicator<*>? = null
  private var shape: String? = null
  private var appearance: String? = null
  private var labels: LinearLayout? = null
  private var originalColor = 0
  private val onGaugeSize by EventDispatcher<Map<String, Double>>()
  private var reportedHeight = PlatformLayout.zero

  init {
    orientation = VERTICAL
    gravity = Gravity.CENTER_VERTICAL
  }

  fun update() {
    val config = configuration
    val labeled = config.label != null || config.currentValueLabel != null
    layoutDirection = if (config.direction == "rtl") View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
    val styleChanged = shape != config.variant || appearance != config.scheme
    val replace = indicator == null || appearance != config.scheme || labeled != (labels != null) ||
      (shape == "circular") != (config.variant == "circular")
    if (replace) {
      removeAllViews()
      val widget = config.makeIndicator(context)
      indicator = widget
      originalColor = widget.indicatorColor.first()
      labels = if (labeled) LinearLayout(widget.context).apply {
        gravity = Gravity.CENTER_VERTICAL
        addView(MaterialTextView(context).apply {
          textSize = PlatformLayout.bodyMediumSize.toFloat()
          // Anchor a mixed-script caption opposite the value, regardless of its first letter.
          textAlignment = View.TEXT_ALIGNMENT_VIEW_START
        }, LayoutParams(PlatformLayout.zero, LayoutParams.WRAP_CONTENT, 1f))
        addView(MaterialTextView(context).apply { textSize = PlatformLayout.bodyMediumSize.toFloat() }, LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT))
      } else null
      labels?.let { addView(it, LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT) }
      widget.isIndeterminate = false
      widget.max = 10000
      widget.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
      val width = if (widget is CircularProgressIndicator) LayoutParams.WRAP_CONTENT else LayoutParams.MATCH_PARENT
      addView(widget, LayoutParams(width, LayoutParams.WRAP_CONTENT).apply {
        gravity = if (labeled) Gravity.START else Gravity.CENTER
        if (labeled) topMargin = (10 * resources.displayMetrics.density).roundToInt()
      })
    } else if (styleChanged) {
      (indicator as? LinearGaugeIndicator)?.useCapacityTrack(config.variant == "capacity")
    }
    shape = config.variant
    appearance = config.scheme
    val widget = requireNotNull(indicator)
    labels?.let {
      (it.getChildAt(0) as MaterialTextView).text = config.label
      (it.getChildAt(1) as MaterialTextView).text = config.currentValueLabel
    }
    val color = accent ?: originalColor
    if (widget.indicatorColor.first() != color) widget.setIndicatorColor(color)
    widget.layoutDirection = layoutDirection
    val fraction = if (config.fraction.isNaN()) 0.0 else config.fraction.coerceIn(0.0, 1.0)
    val progress = (fraction * widget.max).roundToInt()
    if (widget.progress != progress) {
      val animate = !replace && widget.isLaidOut && widget.isShown &&
        (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.O || android.animation.ValueAnimator.areAnimatorsEnabled())
      widget.setProgressCompat(progress, animate)
      if (!animate) widget.postOnAnimation {
        if (widget.progress == progress) widget.progressDrawable?.jumpToCurrentState()
      }
    }
    if ((styleChanged || replace) && isLaidOut && width > 0 && height > 0) measureAndLayout()
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    if (labels != null) {
      super.onMeasure(widthMeasureSpec, MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED))
      if (reportedHeight != measuredHeight && measuredHeight > 0) {
        reportedHeight = measuredHeight
        onGaugeSize(mapOf("height" to measuredHeight / resources.displayMetrics.density.toDouble()))
      }
    }
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
  }
}
