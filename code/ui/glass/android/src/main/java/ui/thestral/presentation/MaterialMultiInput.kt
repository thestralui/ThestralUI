package ui.thestral.presentation

import android.content.Context
import android.view.MotionEvent
import android.view.View
import android.widget.LinearLayout
import com.google.android.material.button.MaterialButton
import com.google.android.material.button.MaterialButtonToggleGroup
import com.google.android.material.slider.RangeSlider
import org.json.JSONArray
import kotlin.math.ceil

/** All thumbs share one gesture, track, and controlled revision. */
internal class MaterialMultiThumbSlider(context: Context, emit: MaterialMultiThumbSlider.(String) -> Unit) :
  RangeSlider(context) {
  private lateinit var range: MaterialInputRange
  private var cancelling = false

  init {
    setLabelFormatter { materialNumberText(range.amount(it)) }
    addOnChangeListener { _, _, fromUser ->
      if (fromUser && isEnabled && !cancelling) {
        emit(JSONArray(values.map(range::amount)).toString())
      }
    }
  }

  fun bind(config: InputConfiguration) {
    val min = config.min ?: 0.0
    range = MaterialInputRange(min, config.max ?: 100.0, config.step).sliderTrack()
    val positions = JSONArray(config.value)
    val thumbs = List(positions.length()) { range.position(positions.optDouble(it, min)) }
    val minimumSteps = ceil(config.minStepsBetweenThumbs.coerceAtLeast(0.0)).toFloat()
    isEnabled = !config.disabled && range.editable &&
      (!range.discrete || minimumSteps * (thumbs.size - 1) <= range.trackEnd)
    setOrientation(if (config.orientation == "vertical") LinearLayout.VERTICAL else LinearLayout.HORIZONTAL)
    stepSize = 0f
    valueTo = range.trackEnd
    if (range.discrete) stepSize = 1f
    setMinSeparationValue(if (range.discrete && isEnabled) minimumSteps else 0f)
    if (values != thumbs) values = thumbs
  }

  // Like Material's single slider, CANCEL may carry coordinates from
  // an intercepting parent. Discard that final sample for every thumb.
  override fun onTouchEvent(event: MotionEvent): Boolean {
    if (event.actionMasked != MotionEvent.ACTION_CANCEL) return super.onTouchEvent(event)
    val last = values
    cancelling = true
    return try {
      super.onTouchEvent(event)
    } finally {
      cancelling = false
      if (values != last) values = last
    }
  }
}

internal fun materialInputSegments(
  context: Context,
  config: InputConfiguration,
  select: (View, String) -> Unit
): MaterialButtonToggleGroup {
  val group = materialSegmentGroup(context).apply {
    isSingleSelection = config.kind == "segments"
    isSelectionRequired = isSingleSelection && !config.allowDeselect
    orientation = if (config.orientation == "vertical") LinearLayout.VERTICAL else LinearLayout.HORIZONTAL
  }
  config.options.forEach { option ->
    val button = materialSegmentButton(context).apply {
      id = View.generateViewId()
      text = option.label
      setOnClickListener {
        val value = if (group.isSingleSelection) {
          if (isChecked) option.value else ""
        } else {
          JSONArray(config.options.filterIndexed { index, _ ->
            (group.getChildAt(index) as MaterialButton).isChecked
          }.map { it.value }).toString()
        }
        select(it, value)
      }
    }
    when {
      group.orientation == LinearLayout.VERTICAL ->
        group.addView(button, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))
      config.fullWidth ->
        group.addView(button, LinearLayout.LayoutParams(PlatformLayout.zero, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
      else -> group.addView(button)
    }
    group.getChildAt(group.childCount - 1).inputIdentifier(option.testID)
  }
  return group
}

internal fun MaterialButtonToggleGroup.bindInputSegments(config: InputConfiguration) {
  val checked = if (isSingleSelection) setOf(config.value) else {
    val values = JSONArray(config.value)
    List(values.length(), values::getString).toSet()
  }
  // Clearing the last selected child of a required group rechecks that
  // child. Clear at group level when the owner resets the field.
  if (isSingleSelection && checkedButtonId != View.NO_ID && config.options.none { it.value in checked }) {
    clearChecked()
  }
  for (i in config.options.indices) {
    val item = getChildAt(i) as MaterialButton
    val option = config.options[i]
    config.typography?.applyTo(item)
    item.isEnabled = !config.disabled && !option.disabled
    item.isChecked = option.value in checked
    item.isSelected = item.isChecked
  }
}
