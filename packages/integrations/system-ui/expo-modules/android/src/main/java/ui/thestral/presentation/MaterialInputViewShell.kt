package ui.thestral.presentation

import android.content.Context
import android.content.ContextWrapper
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Rect
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import android.text.Layout
import android.text.Spannable
import android.text.SpannableString
import android.text.StaticLayout
import android.text.TextPaint
import android.text.style.AbsoluteSizeSpan
import android.text.style.LineHeightSpan
import android.text.style.StyleSpan
import android.text.style.TypefaceSpan
import android.util.TypedValue
import androidx.appcompat.widget.PopupMenu
import androidx.core.widget.TextViewCompat
import com.facebook.react.bridge.ColorPropConverter
import com.facebook.react.bridge.JavaOnlyArray
import com.facebook.react.bridge.JavaOnlyMap
import com.facebook.react.bridge.JSApplicationCausedNativeException
import com.facebook.react.common.assets.ReactFontManager
import com.facebook.react.uimanager.PointerEvents
import com.facebook.react.uimanager.ReactPointerEventsView
import kotlin.math.ceil
import android.view.ContextThemeWrapper
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD
import android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_FORWARD
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction.ACTION_SHOW_ON_SCREEN
import android.view.accessibility.AccessibilityNodeProvider
import android.widget.ArrayAdapter
import android.widget.EditText
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.ListView
import android.widget.NumberPicker
import android.widget.RadioGroup
import android.widget.TextView
import androidx.core.view.AccessibilityDelegateCompat
import androidx.core.view.OneShotPreDrawListener
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.fragment.app.FragmentActivity
import com.google.android.material.R
import com.google.android.material.button.MaterialButton
import com.google.android.material.checkbox.MaterialCheckBox
import com.google.android.material.button.MaterialButtonToggleGroup
import com.google.android.material.color.MaterialColors
import com.google.android.material.materialswitch.MaterialSwitch
import com.google.android.material.radiobutton.MaterialRadioButton
import com.google.android.material.slider.Slider
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import java.text.BreakIterator
import java.util.Locale
import kotlin.math.floor
import kotlin.math.roundToInt

internal fun materialSegmentGroup(context: Context) = MaterialButtonToggleGroup(context).apply {
  isSingleSelection = true
  isSelectionRequired = true
  addOnButtonCheckedListener(refreshMaterialSelection)
}

internal fun materialSegmentButton(context: Context) =
  MaterialButton(context, null, R.attr.materialButtonOutlinedStyle)

internal fun materialInputButton(context: Context) =
  MaterialButton(context, null, R.attr.materialButtonOutlinedStyle)

internal class MaterialSegmentScroll(context: Context, val group: MaterialButtonToggleGroup) :
  HorizontalScrollView(context) {
  private data class Selection(val index: Int, val left: Int, val right: Int, val width: Int, val direction: Int)
  private class Segment(val button: MaterialButton) {
    val cap = button.maxWidth
    val start = button.paddingStart
    val end = button.paddingEnd
    val height = button.layoutParams.height
  }
  private val pair = if (group.childCount == 2 && (0..1).all {
    group.getChildAt(it).layoutParams.width == ViewGroup.LayoutParams.WRAP_CONTENT
  }) List(2) { Segment(group.getChildAt(it) as MaterialButton) } else emptyList()
  private var pairWidth = PlatformLayout.zero
  private var selectedIndex = -1
  private var revealed: Selection? = null
  private var pending: OneShotPreDrawListener? = null
  private var outerReduction = PlatformLayout.zero
  private var innerReduction = PlatformLayout.zero

  init {
    // Keep scroll offsets physical. Only the buttons inherit the app's direction.
    layoutDirection = View.LAYOUT_DIRECTION_LTR
    isHorizontalScrollBarEnabled = false
    addView(group)
  }

  fun showSelection(index: Int) {
    if (selectedIndex == index) return
    selectedIndex = index
    revealed = null
    requestLayout()
  }

  private fun verifyBeforeDraw() {
    if (!isAttachedToWindow || pending != null) return
    pending = OneShotPreDrawListener.add(this) {
      pending = null
      revealSelection(true)
    }
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    verifyBeforeDraw()
  }

  override fun onDetachedFromWindow() {
    pending?.removeListener()
    pending = null
    super.onDetachedFromWindow()
  }

  private fun labelWidth(button: MaterialButton): Int {
    val text = button.transformationMethod?.getTransformation(button.text, button) ?: button.text
    return ceil(Layout.getDesiredWidth(text, button.paint)).toInt()
  }

  // Material shares the stroke between adjacent buttons. Compare the
  // smallest equal slot with the widest label, including its native insets.
  private fun fitFullWidth(widthSpec: Int) {
    val count = group.childCount
    if (count == 0) return
    var space = MeasureSpec.getSize(widthSpec) - paddingLeft - paddingRight - group.paddingLeft - group.paddingRight
    var stroke = 0
    var widest = 0
    for (index in 0 until count) {
      val button = group.getChildAt(index) as MaterialButton
      if (index > 0) {
        val overlap = if (group.spacing > 0) 0 else minOf(stroke, button.strokeWidth)
        space += overlap - group.spacing
      }
      stroke = button.strokeWidth
      val required = labelWidth(button) + button.compoundPaddingLeft + button.compoundPaddingRight
      widest = maxOf(widest, required, button.minWidth, button.minimumWidth)
    }
    val equal = MeasureSpec.getMode(widthSpec) == MeasureSpec.EXACTLY && space / count >= widest
    for (index in 0 until count) {
      val button = group.getChildAt(index)
      val slot = if (equal) (space + index) / count else ViewGroup.LayoutParams.WRAP_CONTENT
      if (button.layoutParams.width != slot) button.layoutParams = button.layoutParams.apply { width = slot }
    }
  }

  // Material forces a single ellipsized line even inside a scrolling group.
  // Only intervene when the theme's width cap loses text. A wide pane can
  // show the natural labels. In a narrow pane keep the pair joined and wrap
  // the text at the same type size, restoring the original slots on resize.
  private fun fitPair(widthSpec: Int): Boolean {
    if (pair.isEmpty() || group.childCount != pair.size) return false
    val labels = pair.map { labelWidth(it.button) }
    val capped = pair.indices.any { index ->
      val cell = pair[index]
      cell.cap > 0 && labels[index] + cell.start + cell.end > cell.cap
    }
    val density = resources.displayMetrics.density
    val inset = (PlatformLayout.pickerGap * density).roundToInt()
    val touch = (PlatformLayout.minimumHitTarget * density).roundToInt()
    val sharedStroke = minOf(pair[0].button.strokeWidth, pair[1].button.strokeWidth)
    val space = MeasureSpec.getSize(widthSpec) - paddingLeft - paddingRight - group.spacing + sharedStroke
    val wrap = capped && MeasureSpec.getMode(widthSpec) != MeasureSpec.UNSPECIFIED &&
      space >= 2 * touch && labels.sumOf { maxOf(it + 2 * inset, touch) } > space
    val next = when {
      wrap -> space
      capped -> ViewGroup.LayoutParams.WRAP_CONTENT
      else -> PlatformLayout.zero
    }
    if (next == pairWidth) return wrap
    pairWidth = next
    outerReduction = PlatformLayout.zero
    innerReduction = PlatformLayout.zero
    for ((index, cell) in pair.withIndex()) {
      val button = cell.button
      button.maxWidth = if (capped) Int.MAX_VALUE else cell.cap
      button.maxLines = if (wrap) Int.MAX_VALUE else 1
      button.setPaddingRelative(if (wrap) inset else cell.start, button.paddingTop,
        if (wrap) inset else cell.end, button.paddingBottom)
      button.layoutParams = button.layoutParams.apply {
        width = if (wrap) (space + index) / 2 else ViewGroup.LayoutParams.WRAP_CONTENT
        height = if (wrap) ViewGroup.LayoutParams.MATCH_PARENT else cell.height
      }
    }
    return wrap
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    if (isFillViewport) {
      fitFullWidth(widthMeasureSpec)
      super.onMeasure(widthMeasureSpec, heightMeasureSpec)
      return
    }
    val wrapped = fitPair(widthMeasureSpec)
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
    if (wrapped) return
    val count = group.childCount
    val viewport = measuredWidth - paddingLeft - paddingRight
    if (count == 0 || viewport <= 0) return
    // A near fit should not expose a clipped outline or a tiny scroll range.
    // Recover the original width on every resize without accumulating changes.
    val seams = count - 1
    val excess = group.measuredWidth + 2 * (outerReduction + seams * innerReduction) - viewport
    val requested = ceil(excess.toDouble() / (2 * count)).toInt().coerceAtLeast(PlatformLayout.zero)
    if (requested == outerReduction && requested == innerReduction) return
    val density = resources.displayMetrics.density
    val target = (PlatformLayout.minimumHitTarget * density).roundToInt()
    val clearance = (PlatformLayout.pickerGap * density).roundToInt()
    // The ends need the full inset. At a shared seam the two adjacent
    // buttons can each contribute half the gap. Recover that space only
    // when uniform padding would leave a clipped label at the far edge.
    var outer = requested
    var inner = requested
    if (count >= 3 && requested > 0) {
      val available = minOf(group.getChildAt(0).paddingStart, group.getChildAt(seams).paddingEnd) +
        outerReduction
      outer = minOf(requested, (available - clearance).coerceAtLeast(PlatformLayout.zero))
      if (outer < requested) inner = ceil((excess - 2 * outer).toDouble() / (2 * seams)).toInt()
    }
    val interior = if (inner > outer) (clearance + 1) / 2 else clearance
    val canFit = requested > 0 && (0 until count).all { index ->
      val button = group.getChildAt(index) as MaterialButton
      val start = if (index == 0) outerReduction - outer else innerReduction - inner
      val end = if (index == seams) outerReduction - outer else innerReduction - inner
      val fitted = button.measuredWidth + start + end
      button.layoutParams.width == ViewGroup.LayoutParams.WRAP_CONTENT &&
        button.paddingStart + start >= (if (index == 0) clearance else interior) &&
        button.paddingEnd + end >= (if (index == seams) clearance else interior) &&
        fitted >= maxOf(target, button.minimumWidth, button.minWidth)
    }
    if (!canFit) {
      outer = PlatformLayout.zero
      inner = PlatformLayout.zero
    }
    if (outer == outerReduction && inner == innerReduction) return
    for (index in 0 until count) {
      val button = group.getChildAt(index)
      val start = if (index == 0) outerReduction - outer else innerReduction - inner
      val end = if (index == seams) outerReduction - outer else innerReduction - inner
      button.setPaddingRelative(button.paddingStart + start, button.paddingTop,
        button.paddingEnd + end, button.paddingBottom)
    }
    outerReduction = outer
    innerReduction = inner
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    // The physical scroll origin is always on the left. A short RTL group
    // still starts at the reading edge when the window grows around it.
    val spare = width - paddingLeft - paddingRight - group.width
    if (group.layoutDirection == View.LAYOUT_DIRECTION_RTL && spare > 0) {
      group.offsetLeftAndRight(width - paddingRight - group.right)
    }
    revealSelection(false)
  }

  private fun revealSelection(beforeDraw: Boolean) {
    val item = group.getChildAt(selectedIndex) ?: return
    val viewport = width - paddingLeft - paddingRight
    if (viewport <= 0 || item.width <= 0) return
    // Resolve physical edges after the group lays out its RTL or LTR children.
    // An unchanged layout must leave a user's manual scroll alone.
    val left = group.left + item.left - paddingLeft
    val right = left + item.width
    val next = Selection(selectedIndex, left, right, viewport, group.layoutDirection)
    if (!beforeDraw && next == revealed) return
    // Parent traversal may restore an old scroll position after child layout.
    if (!beforeDraw) verifyBeforeDraw()
    revealed = next
    val target = when {
      item.width > viewport -> if (group.layoutDirection == View.LAYOUT_DIRECTION_RTL) right - viewport else left
      left < scrollX -> left
      right > scrollX + viewport -> right - viewport
      else -> return
    }
    scrollTo(target, 0)
  }
}

internal class MaterialRangeSlider(context: Context, emit: MaterialRangeSlider.(String) -> Unit) :
  Slider(context) {
  var onSlide: ((String, Double) -> Unit)? = null
  private var contact: Double? = null
  private fun track(phase: String) {
    val position = value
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
  private var reader: MaterialSliderAccessibility? = null
  var thumb: SliderThumbMetadata? = null
    private set
  private val defaults = MaterialSliderStyle(thumbWidth, thumbHeight, trackHeight, thumbTintList,
    trackActiveTintList, trackInactiveTintList)
  private var appearance = defaults

  fun bind(config: InputConfiguration) {
    thumb = config.thumbs.firstOrNull()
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
    applyRange(MaterialInputRange(min, config.max ?: 100.0, config.step),
      config.value.toDoubleOrNull() ?: min, !config.disabled, thumb?.valueText ?: config.androidValueText)
  }

  private var reading: String? = null
  private var boundPosition = 0f
  // A drag can advance ahead of its controlled render. Never attach an old
  // formatted value to the next position while the owner processes the edit.
  val readerValueText get() = reading?.takeIf { value == boundPosition }
  private var cancelling = false

  override fun onDetachedFromWindow() {
    // A recycled slider must not accept edits through its previous thumb.
    reader = null
    super.onDetachedFromWindow()
  }

  override fun getAccessibilityNodeProvider(): AccessibilityNodeProvider? {
    val original = super.getAccessibilityNodeProvider() ?: return null
    if (!::range.isInitialized) return original
    return reader?.takeIf { it.original === original }
      ?: MaterialSliderAccessibility(this, original) { range }.also { reader = it }
  }

  init {
    // Material rounds a virtual thumb's normalized position to two decimals
    // before formatting it. Read the single live thumb for labels and speech.
    addOnSliderTouchListener(object : Slider.OnSliderTouchListener {
      override fun onStartTrackingTouch(slider: Slider) = track("start")
      override fun onStopTrackingTouch(slider: Slider) = track("end")
    })
    setLabelFormatter { materialNumberText(range.amount(value)) }
    addOnChangeListener { _, position, fromUser ->
      if (fromUser && isEnabled && !cancelling) {
        track("move")
        emit(range.amount(position).toString())
      }
    }
  }

  override fun onTouchEvent(event: MotionEvent): Boolean {
    if (event.actionMasked != MotionEvent.ACTION_CANCEL) return super.onTouchEvent(event)
    // Material handles CANCEL like UP, snapping to coordinates that may
    // belong to an intercepting parent. End tracking, keeping the last
    // live edit already delivered to the owner.
    val last = value
    cancelling = true
    return try {
      super.onTouchEvent(event)
    } finally {
      cancelling = false
      if (value != last) value = last
    }
  }

  fun applyRange(next: MaterialInputRange, current: Double, enabled: Boolean, valueText: String? = null) {
    range = next.sliderTrack()
    boundPosition = range.position(current)
    reading = valueText?.takeIf { it.isNotBlank() }
    isEnabled = enabled && range.editable
    // Integer ticks preserve Material's keyboard and accessibility stepping.
    stepSize = 0f
    if (valueTo != range.trackEnd) valueTo = range.trackEnd
    if (range.discrete) stepSize = 1f
    value = boundPosition
  }
}

// Fabric binds the first picker on the UI thread. Generate metadata for
// the entire prop, including nested records, so opening a sheet never
// needs to discover these fields through Kotlin reflection.
@OptimizedRecord
class InputChoice : Record {
  @Field var shortLabel: String? = null
  @Field var group: Int? = null
  @Field var groupLabel: String? = null
  @Field var disabled = false
  @Field var label = ""
  @Field var value = ""
  @Field var testID: String? = null
}

@OptimizedRecord
class MaterialTypography : Record {
  @Field var family = ""
  @Field var size = PlatformLayout.zero.toDouble()
  @Field var weight = ""
  @Field var lineHeight = PlatformLayout.zero.toDouble()
  @Field var letterSpacing = PlatformLayout.zero.toDouble()
  @Field var maxFontSizeMultiplier = 0.0

  private fun pixels(context: Context, sp: Double): Float {
    val metrics = context.resources.displayMetrics
    val px = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sp.toFloat(), metrics)
    return if (maxFontSizeMultiplier >= 1) minOf(px, (sp * metrics.density * maxFontSizeMultiplier).toFloat()) else px
  }

  internal fun linePixels(context: Context): Int = ceil(pixels(context, if (lineHeight > 0) lineHeight else size * 1.2)).toInt()

  private fun face(context: Context): Typeface {
    val numericWeight = weight.toIntOrNull()?.coerceIn(1, 1000) ?: 400
    // The asset manager maps an unregistered system family to NORMAL or BOLD.
    // Android's weighted system face supports the intermediate Material weights.
    return if (family == "sans-serif" && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P)
      Typeface.create(Typeface.DEFAULT, numericWeight, false)
    else ReactFontManager.getInstance().getTypeface(family, numericWeight, false, context.assets)
  }

  // Balance an outlined choice within its existing vertical inset. Match
  // the renderer's centred line leading, including the fallback face used
  // for the label. No view or layout is retained across configuration changes.
  internal fun choiceInkOffset(context: Context, label: String): Double {
    if (size <= 0 || label.isBlank()) return 0.0
    val metrics = context.resources.displayMetrics
    val paint = TextPaint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
      textSize = ceil(pixels(context, size))
      typeface = face(context)
    }
    val layout = StaticLayout.Builder.obtain(label, 0, label.length, paint, metrics.widthPixels)
      .setIncludePad(false)
      .apply { if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) setUseLineSpacingFromFallbacks(true) }
      .build()
    if (layout.lineCount != 1) return 0.0
    val ink = Rect()
    paint.getTextBounds(label, 0, label.length, ink)
    val line = linePixels(context)
    val baseline = layout.getLineBaseline(0) + ceil((line - layout.height) / 2f).toInt()
    val offset = choiceInkAdjustment(line, baseline, ink, contrastStroke(paint.textSize))
    return offset.toDouble() / metrics.density
  }

  fun applyTo(view: TextView) {
    if (size <= 0) return
    val px = ceil(pixels(view.context, size))
    view.setTextSize(TypedValue.COMPLEX_UNIT_PX, px)
    view.typeface = face(view.context)
    view.letterSpacing = pixels(view.context, letterSpacing) / px
    if (lineHeight > 0) TextViewCompat.setLineHeight(view, pixels(view.context, lineHeight).roundToInt())
  }
}

// NumberPicker copies its editor's typeface and text metrics into the wheel paint
// during construction. Supply the role through the context so it is available
// when the framework adds the editor, before subclass fields are initialized.
private class WheelContext(
  base: Context,
  val role: MaterialTypography?,
  val labels: Array<String>
) : ContextWrapper(base)

// NumberPicker builds its important virtual child from the editor. Its
// adjacent rows may be skipped entirely during reader traversal. Give the
// current choice the same native wheel actions, named for their destinations.
// Keep the original provider, which Android also uses for touch exploration.
private class WheelEditorDelegate(private val wheel: NumberPicker) : AccessibilityDelegateCompat() {
  override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfoCompat) {
    super.onInitializeAccessibilityNodeInfo(host, info)
    info.hintText = wheel.contentDescription
    info.isScrollable = wheel.isEnabled && wheel.maxValue > wheel.minValue
    if (!info.isScrollable) return
    val values = wheel.displayedValues ?: return
    val index = wheel.value - wheel.minValue
    values.getOrNull(index - 1)?.let {
      info.addAction(AccessibilityNodeInfoCompat.AccessibilityActionCompat(ACTION_SCROLL_BACKWARD, it))
    }
    values.getOrNull(index + 1)?.let {
      info.addAction(AccessibilityNodeInfoCompat.AccessibilityActionCompat(ACTION_SCROLL_FORWARD, it))
    }
  }

  override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
    if (action != ACTION_SCROLL_FORWARD && action != ACTION_SCROLL_BACKWARD)
      return super.performAccessibilityAction(host, action, args)
    return wheel.isEnabled && wheel.accessibilityNodeProvider
      ?.performAction(AccessibilityNodeProvider.HOST_VIEW_ID, action, args) == true
  }
}

internal class MaterialWheel(base: Context, role: MaterialTypography?, labels: Array<String>) :
  NumberPicker(WheelContext(base, role, labels)) {
  private val fontScale = resources.configuration.fontScale

  init {
    if (labels.isNotEmpty()) {
      maxValue = labels.lastIndex
      displayedValues = labels
    }
  }

  override fun onViewAdded(child: View) {
    super.onViewAdded(child)
    val wheel = context as? WheelContext ?: return
    if (child !is EditText) return
    ViewCompat.setAccessibilityDelegate(child, WheelEditorDelegate(this))
    wheel.role?.applyTo(child)

  }

  fun usesRole(next: MaterialTypography?): Boolean {
    val role = (context as? WheelContext)?.role
    return fontScale == resources.configuration.fontScale &&
      role?.family == next?.family && role?.weight == next?.weight &&
      role?.size == next?.size && role?.lineHeight == next?.lineHeight &&
      role?.letterSpacing == next?.letterSpacing && role?.maxFontSizeMultiplier == next?.maxFontSizeMultiplier
  }
}

@OptimizedRecord
class InputConfiguration : Record {
  @Field var placeholder: String? = null
  @Field var labelledBy: String? = null
  @Field var slideID: String? = null
  @Field var accentColor: Int? = null
  @Field var thumbColor: Int? = null
  @Field var trackColor: Map<String, Int>? = null
  @Field var switchColorResources: Map<String, List<String>>? = null
  @Field var radioGroupID: String? = null
  @Field var radioIndex = -1
  @Field var radioCount = 0
  @Field var typography: MaterialTypography? = null
  @Field var titleTypography: MaterialTypography? = null
  @Field var kind = ""
  @Field var label = ""
  @Field var accessibilityLabel: String? = null
  @Field var value = ""
  @Field var options: List<InputChoice> = emptyList()
  @Field var presentation = ""
  @Field var fullWidth = false
  @Field var allowDeselect = false
  @Field var orientation = "horizontal"
  @Field var minStepsBetweenThumbs = 0.0
  @Field var inlineIndicator: String? = null
  @Field var androidInlineColumns = 1
  @Field var androidFitContent = false
  @Field var mode = "date"
  @Field var min: Double? = null
  @Field var max: Double? = null
  @Field var step: Double? = null
  @Field var stepContext: String? = null
  @Field var showValue = true
  @Field var androidValueText: String? = null
  @Field var thumbLabels: List<String> = emptyList()
  @Field var thumbs: List<SliderThumbMetadata> = emptyList()
  @Field var disabledThumbs: List<Int> = emptyList()
  @Field var thumbSize: Double? = null
  @Field var trackHeight: Double? = null
  @Field var sliderThumbTint: Int? = null
  @Field var sliderTrackTint: Int? = null
  @Field var sliderActiveTint: Int? = null
  @Field var decreaseLabel: String? = null
  @Field var increaseLabel: String? = null
  @Field var revision = 0
  @Field var disabled = false
  @Field var dark = android.content.res.Resources.getSystem().configuration.uiMode and
    android.content.res.Configuration.UI_MODE_NIGHT_MASK == android.content.res.Configuration.UI_MODE_NIGHT_YES
  @Field var direction: String? = null
  @Field var testID: String? = null
}

private class InputIdentifierDelegate(
  original: View.AccessibilityDelegate,
  var identifier: String?,
  var revealOnFocus: Boolean,
  var labelledBy: String?
) : AccessibilityDelegateCompat(original) {
  var choiceIndex = -1
  var choiceCount = 0
  override fun sendAccessibilityEvent(host: View, eventType: Int) {
    super.sendAccessibilityEvent(host, eventType)
    if (revealOnFocus && eventType == AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED) {
      // Material can grant focus to a sliver of a control or recycled row.
      // Use the same reveal path as Show on screen, only on fresh focus.
      val frame = Rect()
      host.getDrawingRect(frame)
      host.requestRectangleOnScreen(frame, true)
    }
  }

  override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
    val handled = super.performAccessibilityAction(host, action, args)
    // Show on screen can precede activation without a focus event. Let
    // Material reveal the chosen segment horizontally, then include its
    // external heading in the vertical reveal when the whole group fits.
    if (!revealOnFocus || action != ACTION_SHOW_ON_SCREEN.id ||
      host.parent !is MaterialButtonToggleGroup) return handled
    val path = generateSequence(host) { it.parent as? View }
    val field = fittingReaderGroup(path.asIterable()) ?: return handled
    val frame = Rect()
    field.getDrawingRect(frame)
    return field.requestRectangleOnScreen(frame, true) || handled
  }

  override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfoCompat) {
    super.onInitializeAccessibilityNodeInfo(host, info)
    // A group can change its checked child before the next layout or
    // controlled render. Keep the reader's selection on that same child.
    if (host is MaterialButton && host.parent is MaterialButtonToggleGroup) info.isSelected = host.isChecked
    if (host is MaterialRadioButton) {
      if (host.parent is RadioGroup || choiceCount > 0) info.isSelected = host.isChecked
      if (choiceIndex in 0 until choiceCount) {
        info.setCollectionItemInfo(AccessibilityNodeInfoCompat.CollectionItemInfoCompat.obtain(
          choiceIndex, 1, 0, 1, false, host.isChecked))
      }
    }
    identifier?.let { info.viewIdResourceName = it }
    labelledBy?.let { id ->
      com.facebook.react.uimanager.util.ReactFindViewUtil.findView(host.rootView, id)?.let { info.setLabeledBy(it) }
    }
  }
}

internal fun View.inputIdentifier(
  identifier: String?,
  revealOnFocus: Boolean = false,
  labelledBy: String? = null
) {
  // A menu recycles its rows. Rebind a single delegate, including when the
  // new option has no identifier, so the old action never follows the row.
  val existing = ViewCompat.getAccessibilityDelegate(this)
  if (existing is InputIdentifierDelegate) {
    existing.identifier = identifier
    existing.revealOnFocus = revealOnFocus
    existing.labelledBy = labelledBy
    return
  }
  if (identifier == null && labelledBy == null && !revealOnFocus && this !is MaterialButton && this !is MaterialRadioButton) return
  val original = if (android.os.Build.VERSION.SDK_INT >= 29) accessibilityDelegate
    else if (existing != null) return else null
  ViewCompat.setAccessibilityDelegate(this, InputIdentifierDelegate(original ?: View.AccessibilityDelegate(), identifier, revealOnFocus, labelledBy))
}

private val inputStates = arrayOf(
  intArrayOf(-android.R.attr.state_enabled, android.R.attr.state_checked),
  intArrayOf(-android.R.attr.state_enabled, -android.R.attr.state_checked),
  intArrayOf(android.R.attr.state_enabled, android.R.attr.state_checked),
  intArrayOf(android.R.attr.state_enabled, -android.R.attr.state_checked)
)

private fun ColorStateList?.withEnabledTints(checked: Int?, unchecked: Int?): ColorStateList? {
  if (checked == null && unchecked == null) return this
  val colors = IntArray(inputStates.size) { index ->
    val override = when (index) {
      2 -> checked
      3 -> unchecked
      else -> null
    }
    override ?: this?.let { it.getColorForState(inputStates[index], it.defaultColor) } ?: Color.TRANSPARENT
  }
  return ColorStateList(inputStates, colors)
}

class MaterialInputView(context: Context, appContext: AppContext) :
  ExpoView(context, appContext), ReactPointerEventsView {
  init { alignMaterialFrame() }

  // Native controls need positive Android IDs for selection. React's hit test
  // treats those IDs as React tags, which can belong to a different screen.
  // This only bounds the React lookup. Android still dispatches to each child.
  override val pointerEvents = PointerEvents.BOX_ONLY
  override val shouldUseAndroidLayout = true
  private val touches = MaterialSingleTouch(control = this)

  override fun dispatchTouchEvent(event: MotionEvent): Boolean =
    touches.dispatchControl(this, event) { super.dispatchTouchEvent(it) }

  private val onInputKeyDown by EventDispatcher<Map<String, Any>>()
  internal var sendRadioKey: (Map<String, Any>) -> Unit = { onInputKeyDown(it) }

  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    val view = control
    if (view is MaterialRadioButton && view.isEnabled && hasFocus()) {
      // ReactRootView cannot target an untagged inner button. When the
      // tagged host has focus and RN handles keys, let it deliver the event.
      if (findFocus()?.id == View.NO_ID || !com.facebook.react.internal.featureflags.ReactNativeFeatureFlags.enableKeyEvents()) {
        event.inputHardwareKey()?.let(sendRadioKey)
      }
    }
    return super.dispatchKeyEvent(event)
  }

  private val onInputChange by EventDispatcher<Map<String, String>>()
  private val onInputSlide by EventDispatcher<Map<String, Any>>()
  private val onInputSize by EventDispatcher<Map<String, Double>>()
  private lateinit var config: InputConfiguration
  private lateinit var themed: Context
  private var control: View? = null
  private var radioTint: ColorStateList? = null
  private var switchThumbTint: ColorStateList? = null
  private var switchTrackTint: ColorStateList? = null
  private val dialogs = MaterialInputDialogHost(this) { emitEdit(it, dialog = true) }
  private var dropdown: PopupMenu? = null
  private val datePresentation = MaterialDatePresentation(this)
  private val edits = MaterialInputEdits()
  private val stepper = MaterialStepperEdits()
  private var updating = false
  private var reportedHeight = PlatformLayout.zero
  internal var naturalWidth = PlatformLayout.zero
    private set
  private var reportedWidth = PlatformLayout.zero
  private val fill = LayoutParams.MATCH_PARENT
  private val wrap = LayoutParams.WRAP_CONTENT
  private val density get() = resources.displayMetrics.density

  init {
    orientation = VERTICAL
    gravity = Gravity.CENTER_VERTICAL
    importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  fun applyConfig(next: InputConfiguration) {
    val previous = if (::config.isInitialized) config else null
    // Renaming a focused switch must not interrupt keyboard navigation.
    // Retire a different field's click listener even when its value matches.
    val renamedSwitch = control is MaterialSwitch && control?.isFocused == true &&
      previous != null && previous.label == next.label && previous.labelledBy == next.labelledBy &&
      previous.accessibilityLabel == next.accessibilityLabel
    val rebuild = previous == null || previous.kind != next.kind ||
      (previous.testID != next.testID && !renamedSwitch) || (next.kind != "toggle" && previous.dark != next.dark) ||
      previous.presentation != next.presentation ||
      previous.orientation != next.orientation || previous.allowDeselect != next.allowDeselect ||
      previous.fullWidth != next.fullWidth || previous.inlineIndicator != next.inlineIndicator ||
      (next.presentation == "inline" && previous.androidInlineColumns != next.androidInlineColumns) ||
      (control is MaterialDateInput && (previous.mode != next.mode || previous.min != next.min || previous.max != next.max)) ||
      (control as? MaterialWheel)?.usesRole(next.typography) == false ||
      (control is MaterialWheel && next.options.isEmpty() && previous.label != next.label) ||
      previous.options.size != next.options.size || next.options.indices.any { index ->
        val a = previous.options[index]
        val b = next.options[index]
        a.value != b.value || a.label != b.label || a.testID != b.testID || a.disabled != b.disabled ||
          a.group != b.group || a.groupLabel != b.groupLabel || a.shortLabel != b.shortLabel
      }
    if (rebuild || next.disabled || previous?.min != next.min || previous?.max != next.max ||
      previous?.step != next.step || (previous?.value != next.value && previous?.revision == next.revision)) {
      stepper.clear()
    }
    if (!rebuild && next.kind == "date") datePresentation.update(previous, next)
    config = next
    edits.reconcile(next.value, next.testID.orEmpty())
    updating = true
    try {
      layoutDirection = when (config.direction) {
        "rtl" -> View.LAYOUT_DIRECTION_RTL
        "ltr" -> View.LAYOUT_DIRECTION_LTR
        else -> View.LAYOUT_DIRECTION_INHERIT
      }
      if (rebuild) {
        closeDialogs()
        removeAllViews()
        themed = (appContext.currentActivity ?: context).materialTheme(config.dark)
        control = makeControl().also {
          if (it is MaterialSwitch) {
            switchThumbTint = it.thumbTintList
            switchTrackTint = it.trackTintList
          }
          if (next.kind !in listOf("segments", "multiSegments", "stepper")) {
            it.inputIdentifier(next.testID)
          }
          if (it is MaterialSwitch || it is MaterialCheckBox) addView(it, LayoutParams(wrap, wrap).apply { gravity = Gravity.CENTER_HORIZONTAL })
          else addView(it, LayoutParams(fill, wrap))
        }
      }
      if (!rebuild && control is MaterialSwitch && previous?.dark != next.dark) {
        themed = (appContext.currentActivity ?: context).materialTheme(next.dark)
        val palette = MaterialSwitch(themed)
        switchThumbTint = palette.thumbTintList
        switchTrackTint = palette.trackTintList
        (control as MaterialSwitch).apply {
          thumbIconTintList = palette.thumbIconTintList
          trackDecorationTintList = palette.trackDecorationTintList
        }
      }
      updateControl()
      if (config.disabled) closeDialogs()
      else if ((next.kind == "picker" || next.kind == "color") && previous?.value != next.value) {
        dismissDropdown()
        dialogs.dismissShowing()
      }
    } finally {
      updating = false
    }
    // A service can cache the virtual slider thumb and stepper buttons
    // independently. Refresh the field only after all children are bound.
    if (previous != null && (previous.disabled != next.disabled || previous.androidValueText != next.androidValueText ||
      previous.thumbLabels != next.thumbLabels || previous.disabledThumbs != next.disabledThumbs ||
      previous.thumbs != next.thumbs ||
      (control is MaterialWheel && previous.value != next.value)) &&
      isAttachedToWindow &&
      context.getSystemService(android.view.accessibility.AccessibilityManager::class.java)?.isEnabled == true) {
      @Suppress("DEPRECATION")
      sendAccessibilityEventUnchecked(AccessibilityEvent.obtain(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED).apply {
        contentChangeTypes = AccessibilityEvent.CONTENT_CHANGE_TYPE_SUBTREE
      })
    }
    if (next.kind == "stepper" && !next.disabled) sendNextStep()
  }

  private fun sendNextStep() {
    stepper.next(config.revision, numericValue(), numericRange(config.step ?: 1.0))?.let { emit(it.toString()) }
  }

  private fun emit(value: String) {
    emitEdit(value, dialog = false)
  }

  private fun emitEdit(value: String, dialog: Boolean) {
    if (updating || config.disabled) return
    val edit = edits.change(value, dialog) ?: return
    val stepContext = config.stepContext
    onInputChange(if (stepContext == null) edit else edit + ("stepContext" to stepContext))
  }

  private fun button() = materialInputButton(themed)

  // A queued activation can reach a replaced child after this host has
  // already adopted a different field's value, options and event identity.
  private fun ownsAction(source: View): Boolean {
    if (updating || !source.isEnabled || !source.isAttachedToWindow) return false
    var owner = source
    while (owner !== control) owner = owner.parent as? View ?: return false
    return owner.parent === this
  }

  private fun slide(source: View, phase: String, position: Double) {
    val id = config.slideID ?: return
    if (ownsAction(source)) onInputSlide(mapOf("slideID" to id, "phase" to phase, "position" to position))
  }

  private fun makeControl(): View = when (config.kind) {
    "segments", "multiSegments" -> materialInputSegments(themed, config) { action, value ->
      if (ownsAction(action)) emit(value)
    }.let { group ->
      if (group.orientation == LinearLayout.VERTICAL) group
      else MaterialSegmentScroll(themed, group).apply { isFillViewport = config.fullWidth }
    }
    "picker" -> when (config.presentation) {
      "inline" -> if (config.inlineIndicator == "checkmark" && config.androidInlineColumns != 2) ListView(themed).apply {
        choiceMode = ListView.CHOICE_MODE_SINGLE
        adapter = object : ArrayAdapter<String>(themed, android.R.layout.simple_list_item_checked, config.options.map { it.label }) {
          override fun areAllItemsEnabled() = config.options.none { it.disabled }
          override fun isEnabled(position: Int) = config.options.getOrNull(position)?.disabled == false
          override fun getView(position: Int, recycled: View?, parent: ViewGroup): View =
            super.getView(position, recycled, parent).also { row ->
              row.inputIdentifier(config.options.getOrNull(position)?.testID)
              row.isEnabled = isEnabled(position)
              if (row is TextView) config.typography?.applyTo(row)
            }
        }
        setOnItemClickListener { list, _, index, _ ->
          if (ownsAction(list)) config.options.getOrNull(index)?.takeUnless { it.disabled }?.let { emit(it.value) }
        }
      } else (if (config.androidInlineColumns == 2) MaterialInlineGroup(themed) else RadioGroup(themed)).apply {
        config.options.forEach { option ->
          // The final Arabic mark can extend past the measured advance.
          // Use the available row for that ink and the native touch target.
          addView(MaterialInlineOption(themed, option.label).apply {
            id = View.generateViewId()
            minHeight = (PlatformLayout.minimumHitTarget * density).roundToInt()
            inputIdentifier(option.testID)
            setOnClickListener { if (ownsAction(it)) emit(option.value) }
          }, RadioGroup.LayoutParams(fill, wrap))
        }
      }
      // An empty NumberPicker paints a numeric zero. Match the empty menu's
      // disabled field label until real choices arrive.
      "wheel" -> MaterialWheel(themed, config.typography,
        config.options.map { it.label }.ifEmpty { listOf(config.label) }.toTypedArray()).apply {
        setOnValueChangedListener { wheel, _, index ->
          if (ownsAction(wheel)) config.options.getOrNull(index)?.let {
            if (it.disabled) wheel.value = config.options.indexOfFirst { option -> option.value == config.value }.coerceAtLeast(0)
            else emit(it.value)
          }
        }
      }
      else -> button().apply { setOnClickListener { if (ownsAction(it)) showChoices() } }
    }
    "checkbox" -> MaterialCheckBox(themed).apply {
      addOnCheckedStateChangedListener { box, state ->
        if (ownsAction(box)) emit((state == MaterialCheckBox.STATE_CHECKED).toString())
      }
    }
    "radio" -> MaterialRadioButton(themed).apply {
      radioTint = buttonTintList
      setOnClickListener { if (ownsAction(it)) emit("true") }
    }
    "toggle" -> MaterialSwitch(themed).apply {
      gravity = Gravity.CENTER_VERTICAL or Gravity.START
      setOnCheckedChangeListener { toggle, checked -> if (ownsAction(toggle)) emit(checked.toString()) }
    }
    "slider" -> MaterialRangeSlider(themed) { if (ownsAction(this)) emit(it) }.apply {
      onSlide = { phase, position -> slide(this, phase, position) }
      if (config.orientation == "vertical") setOrientation(LinearLayout.VERTICAL)
    }
    "range" -> MaterialMultiThumbSlider(themed) { if (ownsAction(this)) emit(it) }.apply {
      onSlide = { phase, position -> slide(this, phase, position) }
    }
    "stepper" -> LinearLayout(themed).apply {
      gravity = Gravity.CENTER_VERTICAL or Gravity.START
      isBaselineAligned = false
      // Only the value has a text line. Measuring the empty lines of the
      // icon buttons at the value's font scale stretches their outlines.
      val target = (PlatformLayout.minimumHitTarget * density).roundToInt()
      listOf(-1, 0, 1).forEach { offset ->
        if (offset == 0) addView(TextView(themed).apply {
          gravity = Gravity.CENTER
          minWidth = target
        }) else addView(MaterialButton(themed, null, R.attr.materialIconButtonOutlinedStyle).apply {
          setIconResource(if (offset < 0) ui.thestral.presentation.R.drawable.input_remove else ui.thestral.presentation.R.drawable.input_add)
          inputIdentifier(config.testID?.let { if (offset < 0) "$it-decrement" else "$it-increment" })
        }, LinearLayout.LayoutParams(target, target))
      }
    }
    "date" -> if (config.presentation == "inline" || config.presentation == "wheels") {
      MaterialDateInput(themed, config) { source, value -> if (ownsAction(source)) emit(value) }
    } else button().apply { setOnClickListener { openDate(it) } }
    "color" -> button().apply {
      isAllCaps = false
      setOnClickListener { if (ownsAction(it)) openColor() }
    }
    else -> error("Unknown Material input kind: ${config.kind}")
  }

  private fun minimum() = config.min ?: 0.0
  private class RadioCollection(original: View.AccessibilityDelegate, var count: Int) :
    AccessibilityDelegateCompat(original) {
    override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfoCompat) {
      super.onInitializeAccessibilityNodeInfo(host, info)
      info.setCollectionInfo(AccessibilityNodeInfoCompat.CollectionInfoCompat.obtain(
        count, 1, false, AccessibilityNodeInfoCompat.CollectionInfoCompat.SELECTION_MODE_SINGLE))
    }
  }

  private fun updateRadioGroup() {
    val id = config.radioGroupID ?: return
    if (config.radioCount < 1) return
    val group = com.facebook.react.uimanager.util.ReactFindViewUtil.findView(rootView, id) ?: return
    val existing = ViewCompat.getAccessibilityDelegate(group)
    if (existing is RadioCollection) existing.count = config.radioCount
    else {
      val original = if (Build.VERSION.SDK_INT >= 29) group.accessibilityDelegate else null
      if (original != null || existing == null) {
        ViewCompat.setAccessibilityDelegate(group, RadioCollection(original ?: View.AccessibilityDelegate(), config.radioCount))
      }
    }
  }

  private fun numericValue() = config.value.toDoubleOrNull() ?: minimum()
  private fun numericRange(step: Double? = config.step) =
    MaterialInputRange(minimum(), config.max ?: 100.0, step)

  // Resolve PlatformColor against the current Material theme, including
  // when its resources change but the same switch keeps keyboard focus.
  private fun switchResource(key: String): Int? {
    val paths = config.switchColorResources?.get(key) ?: return null
    val color = JavaOnlyMap.of("resource_paths", JavaOnlyArray.from(paths))
    return try {
      ColorPropConverter.getColor(color, themed)
    } catch (_: JSApplicationCausedNativeException) {
      null
    }
  }

  override fun onRtlPropertiesChanged(layoutDirection: Int) {
    super.onRtlPropertiesChanged(layoutDirection)
    (control as? MaterialSegmentScroll)?.group?.layoutDirection = layoutDirection
  }

  private fun updateControl() {
    val strip = control as? MaterialSegmentScroll
    val view = strip?.group ?: control ?: return
    val enabled = !config.disabled
    view.isEnabled = enabled
    view.contentDescription = config.accessibilityLabel ?: config.label
    val index = config.options.indexOfFirst { it.value == config.value }
    when (view) {
      is MaterialButtonToggleGroup -> {
        // The strip keeps physical scroll offsets in LTR. Its contents
        // follow the host even when the owner changes direction in place.
        if (strip != null) view.layoutDirection = layoutDirection
        val selected = view.bindInputSegments(config)
        strip?.showSelection(selected)
      }
      is MaterialMultiThumbSlider -> view.bind(config)
      is NumberPicker -> {
        view.isEnabled = enabled && config.options.isNotEmpty()
        val selected = index.coerceAtLeast(view.minValue)
        if (view.value != selected) view.value = selected
      }
      is MaterialDateInput -> view.update(config)
      is ListView -> {
        if (index < 0) view.clearChoices() else view.setItemChecked(index, true)
      }
      is RadioGroup -> {
        view.contentDescription = null
        if (index < 0 && view.checkedRadioButtonId != View.NO_ID) view.clearCheck()
        for (i in config.options.indices) {
          val item = view.getChildAt(i) as MaterialInlineOption
          config.typography?.applyTo(item)
          item.isEnabled = enabled && !config.options[i].disabled
          item.isChecked = i == index
          item.isSelected = i == index
        }
      }
      is MaterialCheckBox -> view.checkedState = when (config.value) {
        "mixed" -> MaterialCheckBox.STATE_INDETERMINATE
        "true" -> MaterialCheckBox.STATE_CHECKED
        else -> MaterialCheckBox.STATE_UNCHECKED
      }
      is MaterialRadioButton -> {
        view.buttonTintList = radioTint.withEnabledTints(config.accentColor, null)
        view.inputIdentifier(config.testID, labelledBy = config.labelledBy)
        (ViewCompat.getAccessibilityDelegate(view) as? InputIdentifierDelegate)?.apply {
          choiceIndex = config.radioIndex
          choiceCount = config.radioCount
        }
        updateRadioGroup()
        view.text = config.label
        view.isChecked = config.value == "true"
      }
      is MaterialSwitch -> {
        val thumb = config.thumbColor ?: switchResource("thumb")
        // Expo can retain nested JS numbers as Double even for a Map<String, Int>.
        // Read through Number before unboxing the signed ARGB values.
        val track: Map<String, Number>? = config.trackColor
        val checked = track?.get("true")?.toInt() ?: switchResource("true")
        val unchecked = track?.get("false")?.toInt() ?: switchResource("false")
        val thumbTint = switchThumbTint.withEnabledTints(thumb, thumb)
        val trackTint = switchTrackTint.withEnabledTints(checked, unchecked)
        if (view.thumbTintList !== thumbTint) view.thumbTintList = thumbTint
        if (view.trackTintList !== trackTint) view.trackTintList = trackTint
        view.inputIdentifier(config.testID, labelledBy = config.labelledBy)
        view.isChecked = config.value == "true"
      }
      is MaterialRangeSlider -> view.bind(config)
      is MaterialButton -> {
        config.typography?.applyTo(view)
        val choice = config.options.getOrNull(index)
        val title = when (config.kind) {
          "date" -> inputDateLabel(context, config)
          "color" -> config.value
          else -> choice?.shortLabel ?: choice?.label ?: config.placeholder ?: config.label
        }
        view.text = title
        view.contentDescription = if (config.kind == "picker" && config.presentation == "dropdown") {
          pickerDescription(config.accessibilityLabel, config.label, choice?.label ?: title)
        } else "${config.label}, ${choice?.label ?: title}"
        view.isEnabled = enabled && (config.kind != "picker" || config.options.isNotEmpty())
        if (config.kind == "color") {
          val color = runCatching { Color.parseColor(config.value) }.getOrDefault(Color.TRANSPARENT)
          view.iconGravity = MaterialButton.ICON_GRAVITY_TEXT_START
          view.icon = android.graphics.drawable.GradientDrawable().apply {
            shape = android.graphics.drawable.GradientDrawable.OVAL
            setColor(color)
            setStroke(density.roundToInt().coerceAtLeast(1), MaterialColors.getColor(view, R.attr.colorOutline))
            setSize((PlatformLayout.colorSwatchSize * density).roundToInt(), (PlatformLayout.colorSwatchSize * density).roundToInt())
          }
          view.iconTint = null
        }
      }
      is LinearLayout -> {
        view.contentDescription = null
        val dec = view.getChildAt(0) as MaterialButton
        val inc = view.getChildAt(2) as MaterialButton
        val range = numericRange(config.step ?: 1.0)
        val value = numericValue()
        val formatted = materialNumberText(value, view.resources.configuration.locales[0] ?: Locale.getDefault())
        fun bind(button: MaterialButton, direction: Int) {
          button.isEnabled = enabled && range.adjacent(value, direction) != null
          // The value may be painted by a separate field. Expose the committed
          // value at the focused action without changing either action's name.
          ViewCompat.setStateDescription(button, formatted)
          button.contentDescription = stepperDescription(direction, config.decreaseLabel, config.increaseLabel) {
            val command = if (direction < 0) ui.thestral.presentation.R.string.thestral_stepper_decrease
              else ui.thestral.presentation.R.string.thestral_stepper_increase
            view.resources.getString(command, config.label)
          }
          button.setOnClickListener {
            if (ownsAction(button) && !config.disabled) {
              stepper.add(direction)
              sendNextStep()
            }
          }
        }
        bind(dec, -1)
        bind(inc, 1)
        (view.getChildAt(1) as TextView).apply {
          config.typography?.applyTo(this)
          visibility = if (config.showValue) View.VISIBLE else View.GONE
          text = formatted
        }
      }
    }
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
    val child = control ?: return
    val free = MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)
    naturalWidth = if (config.kind == "stepper" ||
      (child is MaterialButton && (config.kind != "color" || config.androidFitContent))) {
      child.measure(free, free)
      child.measuredWidth
    } else 0
    // Material measures a vertical slider's travel from the height spec.
    if ((child is MaterialRangeSlider || child is MaterialMultiThumbSlider) &&
      config.orientation == "vertical") {
      child.measure(MeasureSpec.makeMeasureSpec(measuredWidth, MeasureSpec.EXACTLY),
        MeasureSpec.makeMeasureSpec(measuredHeight, MeasureSpec.EXACTLY))
      return
    }
    // Radio lists and wheels can be taller than their initial Yoga frame.
    // ListView measures one row under UNSPECIFIED. Give it the screen as an
    // upper bound so a short inline list wraps and a longer one can scroll.
    val height = if (child is ListView) MeasureSpec.makeMeasureSpec(resources.displayMetrics.heightPixels, MeasureSpec.AT_MOST) else free
    if (child is MaterialSwitch) {
      child.measure(free, height)
      naturalWidth = child.measuredWidth
      child.measure(MeasureSpec.makeMeasureSpec(measuredWidth, MeasureSpec.AT_MOST), height)
      // SwitchCompat draws an intrinsic track even under a narrower spec.
      // Lay it out at that width and scale both pieces about the same centre.
      val scale = if (naturalWidth > measuredWidth && naturalWidth > 0)
        measuredWidth.toFloat() / naturalWidth else 1f
      if (scale < 1f) child.measure(free, height)
      child.scaleX = scale
      child.scaleY = scale
    } else {
      child.measure(if (child is MaterialCheckBox) free else MeasureSpec.makeMeasureSpec(measuredWidth, MeasureSpec.EXACTLY), height)
    }
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    if (control is MaterialRadioButton) updateRadioGroup()
    val desired = control?.measuredHeight ?: return
    if (desired > 0 && (desired != reportedHeight || naturalWidth != reportedWidth)) {
      reportedHeight = desired
      reportedWidth = naturalWidth
      onInputSize(buildMap {
        put("height", desired / density.toDouble())
        if (naturalWidth > 0) put("width", naturalWidth / density.toDouble())
      })
    }
  }

  private fun showChoices() {
    if (config.presentation == "dropdown") {
      val anchor = control ?: return
      dismissDropdown()
      lateinit var popup: PopupMenu
      popup = materialChoiceDropdown(themed, anchor, config) {
        if (dropdown === popup && ownsAction(anchor)) emitEdit(it, dialog = true)
      }
      dropdown = popup
      popup.setOnDismissListener { if (dropdown === popup) dropdown = null }
      popup.show()
      return
    }
    dialogs.open(control) { commit ->
      createInputChoiceDialog(themed, config, commit).also {
        val decor = appContext.currentActivity?.window?.decorView
        if (decor == null) it.show() else showMaterialAlert(it, decor)
      }
    }
  }

  private fun openDate(trigger: View) {
    if (!ownsAction(trigger)) return
    val manager = (appContext.currentActivity as? FragmentActivity)?.supportFragmentManager ?: return
    // As with choice and color dialogs, two confirmations may arrive
    // before React acknowledges the first. Preserve their common owner.
    datePresentation.open(manager, themed, config, trigger) { emitEdit(it, dialog = true) }
  }

  private fun openColor() {
    dialogs.open(control) { commit -> showInputColor(themed, config, commit) }
  }

  private fun dismissDropdown() {
    val previous = dropdown
    dropdown = null
    previous?.dismiss()
  }

  private fun closeDialogs() {
    dismissDropdown()
    dialogs.dismiss()
    datePresentation.dismiss()
  }

  override fun onDetachedFromWindow() {
    stepper.clear()
    dismissDropdown()
    dialogs.onDetach()
    datePresentation.onDetach()
    super.onDetachedFromWindow()
  }
}
