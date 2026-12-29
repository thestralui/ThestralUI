package ui.thestral.presentation

import android.content.Context
import android.graphics.Typeface
import android.os.Build
import android.util.TypedValue
import android.view.Gravity
import com.google.android.material.textview.MaterialTextView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher
import kotlin.math.roundToInt

@OptimizedRecord
class SelectableTypography : Record {
  @Field var weight: String? = null
  @Field var italic = false
  @Field var scaling = true
  @Field var lineHeight: Float? = null
  @Field var spacing: Float? = null
  @Field var lines: Int? = null
  @Field var includeFontPadding: Boolean? = null
  @Field var accessible = true
}

/** TextView owns word selection, handle geometry and the floating action mode. */
class MaterialSelectableTextView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  var text = ""
  var selectable = true
  var size: Float? = null
  var align: String? = null
  var ink: Int? = null
  var family: String? = null
  var identifier: String? = null
  var label: String? = null
  var typography: SelectableTypography? = null
  private val field = MaterialTextView((appContext.currentActivity ?: context).materialTheme())
  private val defaultInk = field.textColors
  private val defaultFace = field.typeface
  private val defaultPadding = field.includeFontPadding
  private val defaultSpacing = field.letterSpacing
  private val extra = field.lineSpacingExtra
  private val multiplier = field.lineSpacingMultiplier
  private val onIntrinsicSize by EventDispatcher<Map<String, Double>>()
  private var naturalSize: Pair<Int, Int>? = null

  init { replace(field) }

  fun update() {
    val font = typography
    val unit = if (font?.scaling == false) TypedValue.COMPLEX_UNIT_DIP else TypedValue.COMPLEX_UNIT_SP
    field.setTextSize(unit, size ?: PlatformLayout.bodyMediumSize.toFloat())
    val face = family?.let { Typeface.create(it, Typeface.NORMAL) } ?: defaultFace
    val weight = font?.weight?.toIntOrNull()?.coerceIn(1, 1000) ?: if (font?.weight == "bold") 700 else 400
    field.typeface = when {
      font?.weight == null && font?.italic != true -> face
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.P -> Typeface.create(face, weight, font?.italic == true)
      else -> Typeface.create(face, (if (weight >= 600) Typeface.BOLD else Typeface.NORMAL) or
        (if (font?.italic == true) Typeface.ITALIC else Typeface.NORMAL))
    }
    val metrics = resources.displayMetrics
    field.letterSpacing = font?.spacing?.let { it * metrics.density / field.textSize } ?: defaultSpacing
    field.includeFontPadding = font?.includeFontPadding ?: defaultPadding
    val height = font?.lineHeight
    if (height == null) field.setLineSpacing(extra, multiplier)
    else field.setLineHeight(TypedValue.applyDimension(unit, height, metrics).roundToInt())
    field.maxLines = font?.lines?.takeIf { it > 0 } ?: Int.MAX_VALUE
    field.gravity = Gravity.CENTER_VERTICAL or when (align) {
      "center" -> Gravity.CENTER_HORIZONTAL
      "end" -> Gravity.END
      "left" -> Gravity.LEFT
      "right" -> Gravity.RIGHT
      else -> Gravity.START
    }
    field.contentDescription = label
    field.importantForAccessibility = if (font?.accessible == false) IMPORTANT_FOR_ACCESSIBILITY_NO else IMPORTANT_FOR_ACCESSIBILITY_YES
    field.inputIdentifier(identifier)
    ink?.let { field.setTextColor(it) } ?: field.setTextColor(defaultInk)
    if (field.isTextSelectable != selectable) field.setTextIsSelectable(selectable)
    if (field.text.toString() != text) field.text = text
    if (isLaidOut) measureAndLayout()
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val free = MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)
    field.measure(free, free)
    val width = field.measuredWidth
    val available = MeasureSpec.getSize(widthMeasureSpec)
    if (available in 1 until width) field.measure(MeasureSpec.makeMeasureSpec(available, MeasureSpec.AT_MOST), free)
    val next = width to field.measuredHeight
    if (naturalSize != next) {
      naturalSize = next
      val density = resources.displayMetrics.density.toDouble()
      onIntrinsicSize(mapOf("width" to next.first / density, "height" to next.second / density))
    }
    // TextView also caches its text Layout. Restore the real constraints
    // immediately after sizing, even when the outer bounds are unchanged.
    field.forceLayout()
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
  }
}
