package ui.thestral.presentation

import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.os.Build
import android.text.Spannable
import android.text.SpannableString
import android.text.style.AbsoluteSizeSpan
import android.text.style.LineHeightSpan
import android.text.style.StyleSpan
import android.text.style.TypefaceSpan
import android.util.TypedValue
import androidx.core.widget.TextViewCompat
import com.facebook.react.common.assets.ReactFontManager
import kotlin.math.ceil
import android.view.ContextThemeWrapper
import android.view.Gravity
import android.view.View
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.NumberPicker
import android.widget.RadioGroup
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.core.view.AccessibilityDelegateCompat
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.fragment.app.DialogFragment
import androidx.fragment.app.FragmentActivity
import com.google.android.material.R
import com.google.android.material.button.MaterialButton
import com.google.android.material.button.MaterialButtonToggleGroup
import com.google.android.material.materialswitch.MaterialSwitch
import com.google.android.material.radiobutton.MaterialRadioButton
import com.google.android.material.slider.Slider
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import java.text.BreakIterator
import java.text.NumberFormat
import kotlin.math.floor
import kotlin.math.roundToInt

internal fun materialSegmentGroup(context: Context) = MaterialButtonToggleGroup(context).apply {
  isSingleSelection = true
  isSelectionRequired = true
  // A physical seam keeps adjacent selection targets disjoint at every display density.
  spacing = PlatformLayout.segmentDividerPixels
}

class InputChoice : Record {
  @Field var label = ""
  @Field var value = ""
  @Field var testID: String? = null
}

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

  fun applyTo(view: NumberPicker) {
    if (size > 0 && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
      view.textSize = ceil(pixels(view.context, size))
  }
}

class InputConfiguration : Record {
  @Field var typography: MaterialTypography? = null
  @Field var titleTypography: MaterialTypography? = null
  @Field var kind = ""
  @Field var label = ""
  @Field var value = ""
  @Field var options: List<InputChoice> = emptyList()
  @Field var presentation = ""
  @Field var mode = "date"
  @Field var min: Double? = null
  @Field var max: Double? = null
  @Field var step: Double? = null
  @Field var showValue = true
  @Field var disabled = false
  @Field var dark = false
  @Field var direction: String? = null
  @Field var testID: String? = null
}

internal fun View.inputIdentifier(identifier: String?) {
  if (identifier == null) return
  val original = if (android.os.Build.VERSION.SDK_INT >= 29) accessibilityDelegate
    else if (ViewCompat.hasAccessibilityDelegate(this)) return else null
  ViewCompat.setAccessibilityDelegate(this, object : AccessibilityDelegateCompat(original ?: View.AccessibilityDelegate()) {
    override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfoCompat) {
      super.onInitializeAccessibilityNodeInfo(host, info)
      info.viewIdResourceName = identifier
    }
  })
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

class MaterialInputView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true
  private val onInputChange by EventDispatcher<Map<String, String>>()
  private val onInputSize by EventDispatcher<Map<String, Double>>()
  private lateinit var config: InputConfiguration
  private lateinit var themed: Context
  private var control: View? = null
  private var dialog: AlertDialog? = null
  private var fragment: DialogFragment? = null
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
      previous.options.size != next.options.size || next.options.indices.any { index ->
        val a = previous.options[index]
        val b = next.options[index]
        a.value != b.value || a.label != b.label || a.testID != b.testID
      }
    config = next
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
          if (next.kind !in listOf("segments", "stepper")) it.inputIdentifier(next.testID)
          if (next.kind == "picker" && it is MaterialButton) {
            it.setIconResource(R.drawable.mtrl_dropdown_arrow)
            it.iconGravity = MaterialButton.ICON_GRAVITY_TEXT_END
          }
          addView(it, LayoutParams(fill, wrap))
        }
      }
      updateControl()
      if (config.disabled) closeDialogs()
    } finally {
      updating = false
    }
  }

  private fun emit(value: String) {
    if (!updating && !config.disabled && config.value != value) onInputChange(mapOf("value" to value))
  }

  private fun button() = MaterialButton(themed, null, R.attr.materialButtonOutlinedStyle)
  private fun makeControl(): View = when (config.kind) {
    "segments" -> {
      val group = materialSegmentGroup(themed)
      config.options.forEach { option ->
        group.addView(button().apply {
          id = View.generateViewId()
          text = option.label
          setOnClickListener { emit(option.value) }
        })
        group.getChildAt(group.childCount - 1).inputIdentifier(option.testID)
      }
      HorizontalScrollView(themed).apply {
        isHorizontalScrollBarEnabled = false
        addView(group)
      }
    }
    "picker" -> when (config.presentation) {
      "inline" -> RadioGroup(themed).apply {
        config.options.forEach { option ->
          addView(MaterialRadioButton(themed).apply {
            id = View.generateViewId()
            text = option.label
            minHeight = (PlatformLayout.minimumHitTarget * density).roundToInt()
            inputIdentifier(option.testID)
            setOnClickListener { emit(option.value) }
          })
        }
      }
      "wheel" -> NumberPicker(themed).apply {
        descendantFocusability = FOCUS_BLOCK_DESCENDANTS
        wrapSelectorWheel = false
        if (config.options.isNotEmpty()) {
          maxValue = config.options.lastIndex
          displayedValues = config.options.map { it.label }.toTypedArray()
        }
        setOnValueChangedListener { _, _, index -> config.options.getOrNull(index)?.let { emit(it.value) } }
      }
      else -> MaterialMenuButton(themed).apply { setOnClickListener { showChoices() } }
    }
    "toggle" -> MaterialSwitch(themed).apply {
      gravity = Gravity.CENTER_VERTICAL or Gravity.START
      setOnCheckedChangeListener { _, checked -> emit(checked.toString()) }
    }
    "slider" -> Slider(themed).apply {
      // The Material slider's domain is a float. A normalized travel range preserves
      // large numeric offsets and supports intervals with a partial last step.
      valueFrom = 0f
      valueTo = 1f
      fun amount(position: Float) = minimum() + position *
        (if (stepSize > 0f) config.step ?: 1.0 else maximum() - minimum())
      setLabelFormatter { position -> NumberFormat.getInstance().format(amount(position)) }
      addOnChangeListener { _, position, fromUser ->
        if (fromUser) emit(amount(position).toString())
      }
    }
    "stepper" -> LinearLayout(themed).apply {
      gravity = Gravity.CENTER_VERTICAL or Gravity.START
      listOf(-1, 0, 1).forEach { offset ->
        if (offset == 0) addView(TextView(themed).apply {
          gravity = Gravity.CENTER
          minWidth = (PlatformLayout.minimumHitTarget * density).roundToInt()
        }) else addView(button().apply {
          setIconResource(if (offset < 0) ui.thestral.presentation.R.drawable.input_remove else ui.thestral.presentation.R.drawable.input_add)
          iconGravity = MaterialButton.ICON_GRAVITY_TEXT_START
          iconPadding = PlatformLayout.zero
          setPaddingRelative(PlatformLayout.zero, paddingTop, PlatformLayout.zero, paddingBottom)
          inputIdentifier(config.testID?.let { if (offset < 0) "$it-decrement" else "$it-increment" })
          setOnClickListener { emit((numericValue() + offset * (config.step ?: 1.0)).toString()) }
        }, LinearLayout.LayoutParams((PlatformLayout.minimumHitTarget * density).roundToInt(), wrap))
      }
    }
    "date" -> button().apply { setOnClickListener { openDate() } }
    else -> button().apply { setOnClickListener { openColor() } }
  }

  private fun minimum() = config.min ?: 0.0
  private fun maximum() = config.max ?: 100.0
  private fun numericValue() = config.value.toDoubleOrNull() ?: minimum()

  private fun updateControl() {
    val view = control ?: return
    val enabled = !config.disabled
    view.isEnabled = enabled
    view.contentDescription = config.label
    val index = config.options.indexOfFirst { it.value == config.value }
    when (view) {
      is HorizontalScrollView -> {
        view.contentDescription = null
        val group = view.getChildAt(0) as MaterialButtonToggleGroup
        for (i in config.options.indices) {
          val item = group.getChildAt(i) as MaterialButton
          config.typography?.applyTo(item)
          item.isEnabled = enabled
          item.isChecked = i == index
          item.isSelected = i == index
        }
      }
      is NumberPicker -> {
        config.typography?.applyTo(view)
        view.isEnabled = enabled && config.options.isNotEmpty()
        if (index >= 0 && view.value != index) view.value = index
      }
      is RadioGroup -> {
        view.contentDescription = null
        for (i in config.options.indices) {
          val item = view.getChildAt(i) as MaterialRadioButton
          config.typography?.applyTo(item)
          item.isEnabled = enabled
          item.isChecked = i == index
          item.isSelected = i == index
        }
      }
      is MaterialSwitch -> view.isChecked = config.value == "true"
      is Slider -> {
        val span = maximum() - minimum()
        val count = config.step?.let { floor(span / it + 1e-10) }
        view.isEnabled = enabled && span > 0 && count != 0.0
        // Integer Material domains give discrete keyboard and TalkBack movement.
        val discrete = count != null && count in 1.0..10000.0
        val end = if (discrete) count!!.toFloat() else 1f
        view.stepSize = 0f
        if (view.valueTo != end) view.valueTo = end
        view.stepSize = if (discrete) 1f else 0f
        val fraction = if (span > 0) (numericValue() - minimum()) / span else 0.0
        val position = if (discrete) ((numericValue() - minimum()) / config.step!!).roundToInt().toFloat() else fraction.toFloat()
        view.value = position.coerceIn(0f, end)
      }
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
        config.typography?.applyTo(dec)
        config.typography?.applyTo(inc)
        dec.isEnabled = enabled && numericValue() > minimum()
        inc.isEnabled = enabled && numericValue() + (config.step ?: 1.0) <= maximum() + 1e-10
        dec.contentDescription = "${config.label}, −"
        inc.contentDescription = "${config.label}, +"
        (view.getChildAt(1) as TextView).apply {
          config.typography?.applyTo(this)
          visibility = if (config.showValue) View.VISIBLE else View.GONE
          text = NumberFormat.getInstance().format(numericValue())
        }
      }
    }
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
    val child = control ?: return
    val free = MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)
    naturalWidth = if (config.kind == "stepper" || (config.kind == "picker" && child is MaterialButton)) {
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
    if (dialog?.isShowing == true) return
    dialog = createInputChoiceDialog(themed, config, ::emit).also {
      it.show()
      protectFloatingStatusContrast(it.window, !config.dark)
    }
  }

  private fun openDate() {
    val manager = (appContext.currentActivity as? FragmentActivity)?.supportFragmentManager ?: return
    if (manager.isStateSaved || fragment?.isAdded == true) return
    showInputDate(manager, themed, config, { fragment = it }, ::emit)
  }

  private fun openColor() {
    if (dialog?.isShowing != true) dialog = showInputColor(themed, config, ::emit)
  }

  private fun closeDialogs() {
    dialog?.dismiss()
    dialog = null
    fragment?.dismissAllowingStateLoss()
    fragment = null
  }

  override fun onDetachedFromWindow() {
    closeDialogs()
    super.onDetachedFromWindow()
  }
}
