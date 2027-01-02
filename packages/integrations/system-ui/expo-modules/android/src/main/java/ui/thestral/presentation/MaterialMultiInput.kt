package ui.thestral.presentation

import android.content.Context
import android.graphics.Rect
import android.os.Bundle
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction.ACTION_SET_PROGRESS
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction.ACTION_SCROLL_BACKWARD
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction.ACTION_SCROLL_FORWARD
import android.view.accessibility.AccessibilityNodeProvider
import android.widget.LinearLayout
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.customview.widget.ExploreByTouchHelper
import com.google.android.material.button.MaterialButton
import com.google.android.material.button.MaterialButtonToggleGroup
import com.google.android.material.slider.RangeSlider
import org.json.JSONArray
import kotlin.math.abs
import kotlin.math.ceil

/** All thumbs share one gesture, track, and controlled revision. */
internal class MaterialMultiThumbSlider(context: Context, emit: MaterialMultiThumbSlider.(String) -> Unit) :
  RangeSlider(context) {
  var onSlide: ((String, Double) -> Unit)? = null
  private var contact: Double? = null
  private fun track(phase: String) {
    val position = values.getOrNull(focusedThumbIndex) ?: return
    val amount = range.amount(position)
    if (phase == "end") {
      val previous = contact ?: return
      contact = null
      onSlide?.invoke(phase, if (cancelling) previous else amount)
    } else if (phase == "start" || contact != null) {
      contact = amount
      onSlide?.invoke(phase, amount)
    }
  }
  private lateinit var range: MaterialInputRange
  private var cancelling = false
  private var thumbLabels: List<String> = emptyList()
  private var metadata: List<SliderThumbMetadata> = emptyList()
  private var boundPositions: List<Float> = emptyList()
  private var locked: Set<Int> = emptySet()
  private var rejectedTouch = false
  private val defaults = MaterialSliderStyle(thumbWidth, thumbHeight, trackHeight, thumbTintList,
    trackActiveTintList, trackInactiveTintList)
  private var appearance = defaults
  private var reader: ThumbProvider? = null
  // Capture Material's helper before inputIdentifier wraps the host delegate.
  private val focusHelper = ViewCompat.getAccessibilityDelegate(this) as? ExploreByTouchHelper

  override fun getAccessibilityNodeProvider(): AccessibilityNodeProvider? {
    val original = super.getAccessibilityNodeProvider() ?: return null
    if (!::range.isInitialized) return original
    return reader?.takeIf { it.original === original } ?: ThumbProvider(original).also { reader = it }
  }

  // Retain Material's bounds, range, gestures and actions. Give TalkBack a
  // separate name and state so it still reads the live value while dragging.
  private inner class ThumbProvider(val original: AccessibilityNodeProvider) : AccessibilityNodeProvider() {
    override fun createAccessibilityNodeInfo(id: Int): AccessibilityNodeInfo? {
      if (id == HOST_VIEW_ID) return original.createAccessibilityNodeInfo(id)
      val position = values.getOrNull(id) ?: return null
      val node = original.createAccessibilityNodeInfo(id) ?: return null
      val thumb = metadata.getOrNull(id)
      thumb?.describe(this@MaterialMultiThumbSlider, node)
      val name = thumbDescription(thumbLabels, id)
      val reading = thumb?.valueText?.takeIf { it.isNotBlank() && position == boundPositions.getOrNull(id) }
      if (name != null || reading != null) {
        node.contentDescription = name ?: contentDescription
        AccessibilityNodeInfoCompat.wrap(node).stateDescription = reading ?: materialNumberText(range.amount(position))
      }
      if (!isEnabled || id in locked) {
        node.isEnabled = false
        node.removeAction(ACTION_SET_PROGRESS)
        node.removeAction(ACTION_SCROLL_FORWARD)
        node.removeAction(ACTION_SCROLL_BACKWARD)
      }
      return node
    }

    override fun findFocus(focus: Int): AccessibilityNodeInfo? {
      val helper = focusHelper ?: return original.findFocus(focus)
      val id = if (focus == AccessibilityNodeInfo.FOCUS_ACCESSIBILITY) helper.accessibilityFocusedVirtualViewId
        else helper.keyboardFocusedVirtualViewId
      return createAccessibilityNodeInfo(id)
    }

    override fun performAction(id: Int, action: Int, args: Bundle?): Boolean {
      if (id == HOST_VIEW_ID) return original.performAction(id, action, args)
      if (id !in values.indices) return false
      if ((!isEnabled || id in locked) && (action == ACTION_SET_PROGRESS.id ||
        action == ACTION_SCROLL_FORWARD.id || action == ACTION_SCROLL_BACKWARD.id)) return false
      return original.performAction(id, action, args)
    }

    override fun addExtraDataToAccessibilityNodeInfo(id: Int, node: AccessibilityNodeInfo, key: String, args: Bundle?) {
      original.addExtraDataToAccessibilityNodeInfo(id, node, key, args)
    }
  }

  init {
    addOnSliderTouchListener(object : RangeSlider.OnSliderTouchListener {
      override fun onStartTrackingTouch(slider: RangeSlider) = track("start")
      override fun onStopTrackingTouch(slider: RangeSlider) = track("end")
    })
    setLabelFormatter { materialNumberText(range.amount(it)) }
    addOnChangeListener { _, _, fromUser ->
      if (fromUser && isEnabled && !cancelling) {
        track("move")
        emit(JSONArray(values.map(range::amount)).toString())
      }
    }
  }

  fun bind(config: InputConfiguration) {
    thumbLabels = config.thumbLabels
    metadata = config.thumbs
    // Expo can pass a list of boxed JS doubles through its fast converter.
    // Normalize before membership checks, including the in-flight contact.
    val indices: List<Number> = config.disabledThumbs
    val nextLocked = indices.mapTo(mutableSetOf()) { it.toInt() }
    // Once tracking has begun Material jumps directly to applying each
    // sample. End the old gesture before a new lock can bypass selection.
    if (activeThumbIndex in nextLocked) {
      if (contact != null) {
        val cancel = MotionEvent.obtain(0, 0, MotionEvent.ACTION_CANCEL, 0f, 0f, 0)
        try { onTouchEvent(cancel) } finally { cancel.recycle() }
        rejectedTouch = true
      }
      setActiveThumbIndex(-1)
    }
    locked = nextLocked
    val next = defaults.resolve(config, resources.displayMetrics.density)
    if (appearance != next) {
      appearance = next
      thumbWidth = next.width
      thumbHeight = next.height
      trackHeight = next.trackHeight
      thumbTintList = next.thumb
      trackActiveTintList = next.active
      trackInactiveTintList = next.inactive
    }
    val min = config.min ?: 0.0
    range = MaterialInputRange(min, config.max ?: 100.0, config.step).sliderTrack()
    val positions = JSONArray(config.value)
    val thumbs = List(positions.length()) { range.position(positions.optDouble(it, min)) }
    val minimumSteps = ceil(config.minStepsBetweenThumbs.coerceAtLeast(0.0)).toFloat()
    boundPositions = thumbs
    isEnabled = !config.disabled && range.editable && thumbs.indices.any { it !in locked } &&
      (!range.discrete || minimumSteps * (thumbs.size - 1) <= range.trackEnd)
    setOrientation(if (config.orientation == "vertical") LinearLayout.VERTICAL else LinearLayout.HORIZONTAL)
    stepSize = 0f
    valueTo = range.trackEnd
    if (range.discrete) stepSize = 1f
    setMinSeparationValue(if (range.discrete && isEnabled) minimumSteps else 0f)
    if (values != thumbs) values = thumbs
    if (isFocused) focusEditableThumb()
  }

  override fun onFocusChanged(gainFocus: Boolean, direction: Int, previous: Rect?) {
    super.onFocusChanged(gainFocus, direction, previous)
    if (gainFocus) focusEditableThumb()
  }

  // Keep Material's directional entry point, moving inward only if the
  // chosen endpoint is locked. A touch already picked its own target.
  private fun focusEditableThumb() {
    val current = focusedThumbIndex
    if (!isEnabled || current !in locked) return
    val active = activeThumbIndex
    val target = if (active >= 0 && active !in locked) active else
      values.indices.filterNot { it in locked }.minByOrNull { abs(it - current) } ?: return
    focusedThumbIndex = target
  }

  // Material chooses a thumb lazily inside scroll containers. A drag that
  // starts over a locked endpoint must not start editing its sibling later.
  override fun pickActiveThumb(): Boolean {
    if (rejectedTouch || !super.pickActiveThumb()) return false
    if (activeThumbIndex !in locked) return true
    setActiveThumbIndex(-1)
    rejectedTouch = true
    return false
  }

  override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
    if (locked.isEmpty() || !isEnabled) return super.onKeyDown(keyCode, event)
    if (activeThumbIndex in locked) setActiveThumbIndex(-1)
    if (focusedThumbIndex in locked &&
      (keyCode == KeyEvent.KEYCODE_ENTER || keyCode == KeyEvent.KEYCODE_DPAD_CENTER)) return false
    val previous = focusedThumbIndex
    val handled = super.onKeyDown(keyCode, event)
    if (focusedThumbIndex !in locked || focusedThumbIndex == previous) return handled
    val step = if (focusedThumbIndex > previous) 1 else -1
    var candidate = focusedThumbIndex
    while (candidate in locked) candidate += step
    val found = candidate in values.indices
    focusedThumbIndex = if (found) candidate else previous
    if (activeThumbIndex >= 0) setActiveThumbIndex(focusedThumbIndex)
    return found && handled
  }

  // Like Material's single slider, CANCEL may carry coordinates from
  // an intercepting parent. Discard that final sample for every thumb.
  override fun onTouchEvent(event: MotionEvent): Boolean {
    if (event.actionMasked == MotionEvent.ACTION_DOWN) rejectedTouch = false
    if (rejectedTouch) return false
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
      else -> {
        // A full row can scroll past Material's per-button width cap.
        // Content-sized pairs use the strip's wrapping layout instead.
        if (config.fullWidth || config.options.size != 2) button.maxWidth = Int.MAX_VALUE
        val wrap = LinearLayout.LayoutParams.WRAP_CONTENT
        group.addView(button, LinearLayout.LayoutParams(wrap, wrap, if (config.fullWidth) 1f else 0f))
      }
    }
    button.inputIdentifier(option.testID, revealOnFocus = group.orientation == LinearLayout.HORIZONTAL)
  }
  return group
}

internal fun MaterialButtonToggleGroup.bindInputSegments(config: InputConfiguration): Int {
  val checked = if (isSingleSelection) setOf(config.value) else {
    val values = JSONArray(config.value)
    List(values.length(), values::getString).toSet()
  }
  // Clearing the last selected child of a required group rechecks that
  // child. Clear at group level when the owner resets the field.
  if (isSingleSelection && checkedButtonId != View.NO_ID && config.options.none { it.value in checked }) {
    clearChecked()
  }
  val latest = checked.lastOrNull()
  var selected = 0
  for (i in config.options.indices) {
    val item = getChildAt(i) as MaterialButton
    val option = config.options[i]
    if (option.value == latest) selected = i
    config.typography?.applyTo(item)
    item.isEnabled = !config.disabled && !option.disabled
    item.isChecked = option.value in checked
    item.isSelected = item.isChecked
  }
  return selected
}
