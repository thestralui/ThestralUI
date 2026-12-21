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
import androidx.core.widget.TextViewCompat
import com.facebook.react.common.assets.ReactFontManager
import com.facebook.react.uimanager.PointerEvents
import com.facebook.react.uimanager.ReactPointerEventsView
import kotlin.math.ceil
import android.view.ContextThemeWrapper
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD
import android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_FORWARD
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction.ACTION_SHOW_ON_SCREEN
import android.view.accessibility.AccessibilityNodeProvider
import android.widget.EditText
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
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
  // A physical seam keeps adjacent selection targets disjoint at every display density.
  spacing = PlatformLayout.segmentDividerPixels
}

internal fun materialSegmentButton(context: Context) =
  MaterialButton(context, null, R.attr.materialButtonOutlinedStyle).apply {
    applyMaterialSelectionFeedback()
  }

internal fun MaterialButton.applyMaterialSelectionFeedback() {
  // The incoming ripple and checked layer share one Material press opacity.
  // Use the platform-qualified press token. The hover token rises to 40%
  // on API 28+, which washes out the selected label during a touch.
  val opacity = TypedValue()
  resources.getValue(R.dimen.m3_ripple_pressed_alpha, opacity, true)
  rippleColor = rippleColor?.withAlpha((opacity.float * 255 / 2).roundToInt())
}

// The default disabled tint makes the saved value hard to read. Blend the
// neutral Material ink once, keeping the original enabled accent and ripple.
private fun View.readableInputTint(original: ColorStateList): ColorStateList {
  val surface = MaterialColors.getColor(this, R.attr.colorSurface)
  val ink = MaterialColors.getColor(this, R.attr.colorOnSurface)
  val enabled = original.getColorForState(intArrayOf(android.R.attr.state_enabled), original.defaultColor)
  return ColorStateList(
    arrayOf(intArrayOf(-android.R.attr.state_enabled), intArrayOf()),
    intArrayOf(MaterialColors.layer(surface, ink, 0.64f), enabled)
  )
}

internal fun materialInputButton(context: Context) =
  MaterialButton(context, null, R.attr.materialButtonOutlinedStyle).apply {
    setTextColor(readableInputTint(textColors))
    iconTint = iconTint?.let { readableInputTint(it) }
  }

internal class MaterialSegmentScroll(context: Context, val group: MaterialButtonToggleGroup) :
  HorizontalScrollView(context) {
  private data class Selection(val index: Int, val left: Int, val right: Int, val width: Int, val direction: Int)
  private class Segment(val button: MaterialButton) {
    val cap = button.maxWidth
    val start = button.paddingStart
    val end = button.paddingEnd
    val height = button.layoutParams.height
    fun textWidth(): Int {
      val text = button.transformationMethod?.getTransformation(button.text, button) ?: button.text
      return ceil(Layout.getDesiredWidth(text, button.paint)).toInt()
    }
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

  // Material forces a single ellipsized line even inside a scrolling group.
  // Only intervene when the theme's width cap loses text. A wide pane can
  // show the natural labels. In a narrow pane keep the pair joined and wrap
  // the text at the same type size, restoring the original slots on resize.
  private fun fitPair(widthSpec: Int): Boolean {
    if (pair.isEmpty() || group.childCount != pair.size) return false
    val labels = pair.map { it.textWidth() }
    val capped = pair.indices.any { index ->
      val cell = pair[index]
      cell.cap > 0 && labels[index] + cell.start + cell.end > cell.cap
    }
    val density = resources.displayMetrics.density
    val inset = (PlatformLayout.pickerGap * density).roundToInt()
    val touch = (PlatformLayout.minimumHitTarget * density).roundToInt()
    val space = MeasureSpec.getSize(widthSpec) - paddingLeft - paddingRight - group.spacing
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
  Slider(ContextThemeWrapper(context, ui.thestral.presentation.R.style.ThestralSliderTouch)) {
  private lateinit var range: MaterialInputRange
  private val materialTrack = trackInactiveTintList
  private val outlineTrack = ColorStateList.valueOf(MaterialColors.getColor(this, R.attr.colorOutline))
  private var reader: MaterialSliderAccessibility? = null
  private var reading: String? = null
  private var boundPosition = 0f
  // A drag can advance ahead of its controlled render. Never attach an old
  // formatted value to the next position while the owner processes the edit.
  val readerValueText get() = reading?.takeIf { value == boundPosition }
  private var cancelling = false

  @Suppress("DEPRECATION")
  private fun updateTrackContrast() {
    // Material suppresses ticks on continuous tracks and can also hide
    // them when a discrete track shrinks. Without those contrasting dots
    // the inactive rail itself needs a visible boundary.
    if (!::range.isInitialized) return
    val hasTicks = stepSize > 0f && isTickVisible
    trackInactiveTintList = if (isEnabled && !hasTicks) outlineTrack else materialTrack
  }

  override fun setEnabled(enabled: Boolean) {
    super.setEnabled(enabled)
    updateTrackContrast()
  }

  override fun setTickVisibilityMode(mode: Int) {
    super.setTickVisibilityMode(mode)
    updateTrackContrast()
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    updateTrackContrast()
  }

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
    thumbTintList = readableInputTint(thumbTintList)
    // Material rounds a virtual thumb's normalized position to two decimals
    // before formatting it. Read the single live thumb for labels and speech.
    setLabelFormatter { materialNumberText(range.amount(value)) }
    addOnChangeListener { _, position, fromUser ->
      if (fromUser && isEnabled && !cancelling) emit(range.amount(position).toString())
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
    updateTrackContrast()
  }
}

// Fabric binds the first picker on the UI thread. Generate metadata for
// the entire prop, including nested records, so opening a sheet never
// needs to discover these fields through Kotlin reflection.
@OptimizedRecord
class InputChoice : Record {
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

  // Material's date and time picker builders accept attributed titles and actions.
  fun attributed(context: Context, title: String): CharSequence {
    if (size <= 0 || title.isEmpty()) return title
    val px = ceil(pixels(context, size))
    val requestedFace = face(context)
    return SpannableString(title).apply {
      setSpan(AbsoluteSizeSpan(px.toInt()), 0, length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        setSpan(TypefaceSpan(requestedFace), 0, length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
      } else {
        setSpan(TypefaceSpan(family), 0, length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
        setSpan(StyleSpan(requestedFace.style), 0, length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
      }
      if (lineHeight > 0 && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        setSpan(LineHeightSpan.Standard(pixels(context, lineHeight).roundToInt()), 0, length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
      }
    }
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
    descendantFocusability = FOCUS_BLOCK_DESCENDANTS
    wrapSelectorWheel = false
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
    wheel.role?.applyTo(child) ?: return

    // Android centers the editor inside a fixed 48 dp selection band. Fit
    // the entire alphabet of this wheel once so a change of selection never
    // changes its type size. Arabic marks can extend past the nominal ascent.
    val free = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
    child.measure(free, free)
    val baseline = child.baseline - child.measuredHeight / 2f
    val ink = Rect()
    var extent = 0f
    for (label in wheel.labels) {
      child.paint.getTextBounds(label, 0, label.length, ink)
      extent = maxOf(extent, baseline + ink.bottom, -baseline - ink.top)
    }
    val density = resources.displayMetrics.density
    val clearance = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) selectionDividerHeight else density.roundToInt()
    val available = PlatformLayout.minimumHitTarget * density / 2 - clearance
    if (available > 0 && extent > available) {
      child.setTextSize(TypedValue.COMPLEX_UNIT_PX, floor(child.textSize * available / extent))
    }
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    // NumberPicker resets its fade on layout. Preserve it for moving values
    // outside the three resting text bands, where it cannot erase a label.
    val row = height / 3f
    val band = PlatformLayout.minimumHitTarget * resources.displayMetrics.density
    val edge = ((row - band) / 2).roundToInt().coerceAtLeast(PlatformLayout.zero)
    if (verticalFadingEdgeLength > edge) setFadingEdgeLength(edge)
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
  @Field var typography: MaterialTypography? = null
  @Field var titleTypography: MaterialTypography? = null
  @Field var kind = ""
  @Field var label = ""
  @Field var value = ""
  @Field var options: List<InputChoice> = emptyList()
  @Field var presentation = ""
  @Field var androidInlineColumns = 1
  @Field var androidFitContent = false
  @Field var mode = "date"
  @Field var min: Double? = null
  @Field var max: Double? = null
  @Field var step: Double? = null
  @Field var stepContext: String? = null
  @Field var showValue = true
  @Field var androidValueText: String? = null
  @Field var revision = 0
  @Field var disabled = false
  @Field var dark = false
  @Field var direction: String? = null
  @Field var testID: String? = null
}

private class InputIdentifierDelegate(
  original: View.AccessibilityDelegate,
  var identifier: String?,
  var revealOnFocus: Boolean
) : AccessibilityDelegateCompat(original) {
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
    if (host is MaterialRadioButton && host.parent is RadioGroup) info.isSelected = host.isChecked
    // A reader can choose its first window target after an input already
    // has accessibility focus. Offer that same target for the initial pass
    // without redirecting a later swipe or moving keyboard focus.
    if (info.isAccessibilityFocused && info.isVisibleToUser && info.isEnabled) {
      var parent = host.parent
      while (parent is View && parent !is MaterialSheetFrame) parent = parent.parent
      if (parent is MaterialSheetFrame && parent.readerContentVisible) {
        info.setRequestInitialAccessibilityFocus(true)
      }
    }
    identifier?.let { info.viewIdResourceName = it }
  }
}

internal fun View.inputIdentifier(identifier: String?, revealOnFocus: Boolean = false) {
  // A menu recycles its rows. Rebind a single delegate, including when the
  // new option has no identifier, so the old action never follows the row.
  val existing = ViewCompat.getAccessibilityDelegate(this)
  if (existing is InputIdentifierDelegate) {
    existing.identifier = identifier
    existing.revealOnFocus = revealOnFocus
    return
  }
  if (identifier == null && !revealOnFocus) return
  val original = if (android.os.Build.VERSION.SDK_INT >= 29) accessibilityDelegate
    else if (existing != null) return else null
  ViewCompat.setAccessibilityDelegate(this, InputIdentifierDelegate(original ?: View.AccessibilityDelegate(), identifier, revealOnFocus))
}

/** Keep an enlarged word on one line when the parent has more room than the theme's width cap. */
internal class MaterialMenuButton(context: Context) : MaterialButton(context, null, R.attr.materialButtonOutlinedStyle) {
  private val themedMaxWidth = maxWidth
  private val themedStart = paddingStart
  private val themedEnd = paddingEnd

  fun fitLabel() {
    if (themedMaxWidth <= 0 || themedMaxWidth == Int.MAX_VALUE) return
    val label = text.toString()
    val iconSpace = compoundPaddingStart - paddingStart + compoundPaddingEnd - paddingEnd
    val available = themedMaxWidth - themedStart - themedEnd - iconSpace
    val breaks = BreakIterator.getLineInstance(resources.configuration.locales[0])
    breaks.setText(label)
    var start = breaks.first()
    var end = breaks.next()
    var needsRoom = false
    while (end != BreakIterator.DONE && !needsRoom) {
      val word = label.substring(start, end).trimEnd()
      needsRoom = paint.measureText(word) > available
      start = end
      end = breaks.next()
    }
    val width = if (needsRoom) Int.MAX_VALUE else themedMaxWidth
    val edge = (16 * resources.displayMetrics.density).roundToInt()
    val insetStart = if (needsRoom) minOf(themedStart, edge) else themedStart
    val insetEnd = if (needsRoom) minOf(themedEnd, edge) else themedEnd
    if (maxWidth != width) maxWidth = width
    if (paddingStart != insetStart || paddingEnd != insetEnd)
      setPaddingRelative(insetStart, paddingTop, insetEnd, paddingBottom)
  }
}

class MaterialInputView(context: Context, appContext: AppContext) :
  ExpoView(context, appContext), ReactPointerEventsView {
  // Native controls need positive Android IDs for selection. React's hit test
  // treats those IDs as React tags, which can belong to a different screen.
  // This only bounds the React lookup. Android still dispatches to each child.
  override val pointerEvents = PointerEvents.BOX_ONLY
  override val shouldUseAndroidLayout = true
  private val touches = MaterialSingleTouch(control = this)

  override fun dispatchTouchEvent(event: MotionEvent): Boolean =
    touches.dispatchControl(this, event) { super.dispatchTouchEvent(it) }

  private val onInputChange by EventDispatcher<Map<String, String>>()
  private val onInputSize by EventDispatcher<Map<String, Double>>()
  private lateinit var config: InputConfiguration
  private lateinit var themed: Context
  private var control: View? = null
  private val dialogs = MaterialInputDialogHost(this) { emitEdit(it, dialog = true) }
  private val datePresentation = MaterialDatePresentation(this)
  private val edits = MaterialInputEdits()
  private val stepper = MaterialStepperEdits()
  private var updating = false
  private var reportedHeight = PlatformLayout.zero
  private var naturalWidth = PlatformLayout.zero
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
    val rebuild = previous == null || previous.kind != next.kind || previous.dark != next.dark ||
      previous.presentation != next.presentation || previous.testID != next.testID ||
      (next.presentation == "inline" && previous.androidInlineColumns != next.androidInlineColumns) ||
      (control as? MaterialWheel)?.usesRole(next.typography) == false ||
      (control is MaterialWheel && next.options.isEmpty() && previous.label != next.label) ||
      previous.options.size != next.options.size || next.options.indices.any { index ->
        val a = previous.options[index]
        val b = next.options[index]
        a.value != b.value || a.label != b.label || a.testID != b.testID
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
        themed = ContextThemeWrapper(appContext.currentActivity ?: context, if (config.dark) R.style.Theme_Material3_Dark_NoActionBar else R.style.Theme_Material3_Light_NoActionBar)
        control = makeControl().also {
          if (next.kind !in listOf("segments", "stepper")) {
            it.inputIdentifier(next.testID, revealOnFocus = it is MaterialButton)
          }
          if (next.kind == "picker" && it is MaterialButton) {
            it.setIconResource(R.drawable.mtrl_dropdown_arrow)
            it.iconGravity = MaterialButton.ICON_GRAVITY_TEXT_END
          }
          addView(it, LayoutParams(fill, wrap))
        }
      }
      updateControl()
      if (config.disabled) closeDialogs()
      else if ((next.kind == "picker" || next.kind == "color") && previous?.value != next.value) {
        dialogs.dismissShowing()
      }
    } finally {
      updating = false
    }
    // A service can cache the virtual slider thumb and stepper buttons
    // independently. Refresh the field only after all children are bound.
    if (previous != null && (previous.disabled != next.disabled || previous.androidValueText != next.androidValueText ||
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

  private fun makeControl(): View = when (config.kind) {
    "segments" -> {
      val group = materialSegmentGroup(themed)
      config.options.forEach { option ->
        group.addView(materialSegmentButton(themed).apply {
          id = View.generateViewId()
          text = option.label
          setOnClickListener { if (ownsAction(it)) emit(option.value) }
        })
        group.getChildAt(group.childCount - 1).inputIdentifier(option.testID, revealOnFocus = true)
      }
      MaterialSegmentScroll(themed, group)
    }
    "picker" -> when (config.presentation) {
      "inline" -> (if (config.androidInlineColumns == 2) MaterialInlineGroup(themed) else RadioGroup(themed)).apply {
        config.options.forEach { option ->
          // The final Arabic mark can extend past the measured advance.
          // Use the available row for that ink and the native touch target.
          addView(MaterialInlineOption(themed, option.label).apply {
            id = View.generateViewId()
            minHeight = (PlatformLayout.minimumHitTarget * density).roundToInt()
            inputIdentifier(option.testID, revealOnFocus = true)
            setOnClickListener { if (ownsAction(it)) emit(option.value) }
          }, RadioGroup.LayoutParams(fill, wrap))
        }
      }
      // An empty NumberPicker paints a numeric zero. Match the empty menu's
      // disabled field label until real choices arrive.
      "wheel" -> MaterialWheel(themed, config.typography,
        config.options.map { it.label }.ifEmpty { listOf(config.label) }.toTypedArray()).apply {
        setOnValueChangedListener { wheel, _, index ->
          if (ownsAction(wheel)) config.options.getOrNull(index)?.let { emit(it.value) }
        }
      }
      else -> MaterialMenuButton(themed).apply { setOnClickListener { if (ownsAction(it)) showChoices() } }
    }
    "toggle" -> MaterialSwitch(themed).apply {
      gravity = Gravity.CENTER_VERTICAL or Gravity.START
      setOnCheckedChangeListener { toggle, checked -> if (ownsAction(toggle)) emit(checked.toString()) }
    }
    "slider" -> MaterialRangeSlider(themed) { if (ownsAction(this)) emit(it) }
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
        }) else addView(button().apply {
          setIconResource(if (offset < 0) ui.thestral.presentation.R.drawable.input_remove else ui.thestral.presentation.R.drawable.input_add)
          iconGravity = MaterialButton.ICON_GRAVITY_TEXT_START
          iconPadding = PlatformLayout.zero
          setPaddingRelative(PlatformLayout.zero, paddingTop, PlatformLayout.zero, paddingBottom)
          inputIdentifier(config.testID?.let { if (offset < 0) "$it-decrement" else "$it-increment" },
            revealOnFocus = true)
        }, LinearLayout.LayoutParams(target, target))
      }
    }
    "date" -> button().apply { setOnClickListener { openDate(it) } }
    else -> button().apply { setOnClickListener { if (ownsAction(it)) openColor() } }
  }

  private fun minimum() = config.min ?: 0.0
  private fun numericValue() = config.value.toDoubleOrNull() ?: minimum()
  private fun numericRange(step: Double? = config.step) =
    MaterialInputRange(minimum(), config.max ?: 100.0, step)

  private fun updateControl() {
    val view = control ?: return
    val enabled = !config.disabled
    view.isEnabled = enabled
    view.contentDescription = config.label
    val index = config.options.indexOfFirst { it.value == config.value }
    when (view) {
      is MaterialSegmentScroll -> {
        view.contentDescription = null
        val group = view.group
        // A required Material group rechecks the last button when cleared
        // through a child. The owner may reset the field while loading.
        if (index < 0 && group.checkedButtonId != View.NO_ID) group.clearChecked()
        for (i in config.options.indices) {
          val item = group.getChildAt(i) as MaterialButton
          config.typography?.applyTo(item)
          item.isEnabled = enabled
          item.isChecked = i == index
          item.isSelected = i == index
        }
        view.showSelection(index)
      }
      is NumberPicker -> {
        view.isEnabled = enabled && config.options.isNotEmpty()
        if (index >= 0 && view.value != index) view.value = index
      }
      is RadioGroup -> {
        view.contentDescription = null
        if (index < 0 && view.checkedRadioButtonId != View.NO_ID) view.clearCheck()
        for (i in config.options.indices) {
          val item = view.getChildAt(i) as MaterialInlineOption
          config.typography?.applyTo(item)
          item.fitLabel()
          item.isEnabled = enabled
          item.isChecked = i == index
          item.isSelected = i == index
        }
      }
      is MaterialSwitch -> view.isChecked = config.value == "true"
      is MaterialRangeSlider -> view.applyRange(numericRange(), numericValue(), enabled, config.androidValueText)
      is MaterialButton -> {
        config.typography?.applyTo(view)
        val title = when (config.kind) {
          "date" -> inputDateLabel(context, config)
          "color" -> config.value.uppercase()
          else -> config.options.getOrNull(index)?.label ?: config.label
        }
        view.text = title
        if (view is MaterialMenuButton) view.fitLabel()
        view.contentDescription = "${config.label}, $title"
        view.isEnabled = enabled && (config.kind != "picker" || config.options.isNotEmpty())
        if (config.kind == "color") {
          val color = runCatching { Color.parseColor(config.value) }.getOrDefault(Color.BLACK)
          view.icon = android.graphics.drawable.GradientDrawable().apply {
            shape = android.graphics.drawable.GradientDrawable.OVAL
            setColor(color)
            setStroke(density.roundToInt().coerceAtLeast(1), view.currentTextColor)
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
          button.setOnClickListener {
            if (ownsAction(button) && !config.disabled) {
              stepper.add(direction)
              sendNextStep()
            }
          }
        }
        bind(dec, -1)
        bind(inc, 1)
        dec.contentDescription = view.resources.getString(ui.thestral.presentation.R.string.thestral_stepper_decrease, config.label)
        inc.contentDescription = view.resources.getString(ui.thestral.presentation.R.string.thestral_stepper_increase, config.label)
        (view.getChildAt(1) as TextView).apply {
          config.typography?.applyTo(this)
          visibility = if (config.showValue) View.VISIBLE else View.GONE
          text = formatted
        }
      }
    }
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    (control as? MaterialSegmentScroll)?.group?.layoutDirection = layoutDirection
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
    val child = control ?: return
    val free = MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)
    naturalWidth = if (config.kind == "stepper" || (config.kind == "picker" && child is MaterialButton) ||
      (config.kind == "color" && config.androidFitContent)) {
      child.measure(free, free)
      child.measuredWidth
    } else 0
    // Radio lists and wheels can be taller than their initial Yoga frame.
    child.measure(MeasureSpec.makeMeasureSpec(measuredWidth, MeasureSpec.EXACTLY), free)
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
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
    dialogs.open(control) { commit ->
      createInputChoiceDialog(themed, config, commit).also {
        it.show()
        protectFloatingStatusContrast(it.window, !config.dark)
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

  private fun closeDialogs() {
    dialogs.dismiss()
    datePresentation.dismiss()
  }

  override fun onDetachedFromWindow() {
    stepper.clear()
    dialogs.onDetach()
    datePresentation.onDetach()
    super.onDetachedFromWindow()
  }
}
