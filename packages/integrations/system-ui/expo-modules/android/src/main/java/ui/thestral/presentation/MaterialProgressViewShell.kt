package ui.thestral.presentation

import android.content.Context
import android.view.Gravity
import androidx.core.view.ViewCompat
import com.google.android.material.R as M
import com.google.android.material.divider.MaterialDivider
import com.google.android.material.progressindicator.BaseProgressIndicator
import com.google.android.material.progressindicator.CircularProgressIndicator
import com.google.android.material.progressindicator.LinearProgressIndicator
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import kotlin.math.roundToInt

@OptimizedRecord
class ProgressConfiguration : Record {
  @Field var dark = false
  @Field var value: Double? = null
  @Field var indeterminate = false
  @Field var trackThickness: Double? = null
  @Field var circular: String? = null
  @Field var label: String? = null
  @Field var valueLabel: String? = null
  @Field var testID: String? = null
}

class MaterialProgressView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  init { alignMaterialFrame() }

  var configuration = ProgressConfiguration()
  var tint: Int? = null
  var track: Int? = null
  private var appearance: Pair<Boolean, String?>? = null
  private lateinit var originalTint: IntArray
  private var originalTrack = 0
  private var originalThickness = 0

  fun update() {
    val config = configuration
    val next = config.dark to config.circular
    if (appearance != next) {
      appearance = next
      val theme = themed(config.dark)
      val indicator = if (config.circular != null) {
        CircularProgressIndicator(theme).apply {
          if (config.circular == "small") {
            indicatorSize = resources.getDimensionPixelSize(M.dimen.mtrl_progress_circular_size_extra_small)
            indicatorInset = resources.getDimensionPixelSize(M.dimen.mtrl_progress_circular_inset_extra_small)
            trackThickness = resources.getDimensionPixelSize(M.dimen.mtrl_progress_circular_track_thickness_extra_small)
          }
        }
      } else {
        LinearProgressIndicator(theme).apply {
          indicatorDirection = LinearProgressIndicator.INDICATOR_DIRECTION_START_TO_END
        }
      }
      indicator.max = 10000
      originalTint = indicator.indicatorColor
      originalTrack = indicator.trackColor
      originalThickness = indicator.trackThickness
      replace(indicator)
    }
    val indicator = getChildAt(0) as BaseProgressIndicator<*>
    indicator.inputIdentifier(config.testID)
    indicator.contentDescription = config.label
    ViewCompat.setStateDescription(indicator, config.valueLabel)
    indicator.setIndicatorColor(*(tint?.let { intArrayOf(it) } ?: originalTint))
    indicator.trackColor = track ?: originalTrack
    if (indicator is LinearProgressIndicator) {
      indicator.trackThickness = config.trackThickness?.takeIf { it.isFinite() && it > 0 }
        ?.let { (it * resources.displayMetrics.density).roundToInt().coerceAtLeast(1) } ?: originalThickness
    }
    indicator.isIndeterminate = config.indeterminate
    if (!config.indeterminate) {
      val value = config.value?.takeIf { it.isFinite() }?.coerceIn(0.0, 1.0) ?: 0.0
      indicator.setProgressCompat((value * indicator.max).roundToInt(), false)
    }
  }
}

@OptimizedRecord
class DividerConfiguration : Record {
  @Field var dark = false
  @Field var vertical = false
  @Field var testID: String? = null
}

class MaterialDividerView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  init { alignMaterialFrame() }

  fun configure(config: DividerConfiguration) {
    val divider = MaterialDivider(themed(config.dark)).apply {
      importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
      inputIdentifier(config.testID)
    }
    // A MaterialDivider paints its bounds. Constrain its short axis to the
    // themed thickness and let the long axis follow the React layout.
    gravity = Gravity.CENTER
    removeAllViews()
    val fill = LayoutParams.MATCH_PARENT
    val thickness = divider.dividerThickness
    addView(divider, if (config.vertical) LayoutParams(thickness, fill) else LayoutParams(fill, thickness))
  }
}
