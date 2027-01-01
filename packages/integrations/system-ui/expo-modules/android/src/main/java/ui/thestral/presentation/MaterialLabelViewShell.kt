package ui.thestral.presentation

import android.content.Context
import android.text.SpannableString
import android.text.Spanned
import android.text.style.URLSpan
import android.util.TypedValue
import android.view.Gravity
import androidx.core.view.ViewCompat
import com.google.android.material.R as M
import com.google.android.material.color.MaterialColors
import com.google.android.material.textview.MaterialTextView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher

@OptimizedRecord
class MaterialLabelConfiguration : Record {
  @Field var text = ""
  @Field var typography = "body"
  @Field var href: String? = null
  @Field var dark = false
  @Field var accessible = true
  @Field var heading = false
  @Field var label: String? = null
}

/** Static Material typography. The owner of a link or badge retains its semantics. */
class MaterialLabelView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  private val onIntrinsicSize by EventDispatcher<Map<String, Double>>()
  private var appearance: Pair<Boolean, String>? = null
  private var measured: Pair<Int, Int>? = null

  internal var identifier: String? = null
    set(value) {
      field = value
      (getChildAt(0) as? MaterialTextView)?.applyIdentifier()
    }

  private fun MaterialTextView.applyIdentifier() {
    tag = identifier
    setTag(com.facebook.react.R.id.react_test_id, identifier)
    inputIdentifier(identifier)
  }

  internal val surfaceBody get() = appearance?.second == "bodyLarge"

  // A lone caption centered along both axes acts as a centered line of
  // text inside the row. Android centers that line with Layout.Alignment,
  // which puts an odd pixel on the opposite side to FrameLayout.
  internal fun isCenteredLine(): Boolean {
    if (appearance?.second != "body") return false
    val row = parent as? android.view.ViewGroup ?: return false
    return row.childCount == 1 && top > 0 && kotlin.math.abs(top - (row.height - bottom)) <= 1
  }

  init { alignMaterialFrame() }

  fun configure(config: MaterialLabelConfiguration) {
    val next = config.dark to config.typography
    if (appearance != next) {
      appearance = next
      val theme = themed(config.dark)
      replace(MaterialTextView(theme).apply {
        applyIdentifier()
        val badge = config.typography == "badge"
        if (badge || config.typography == "bodyLarge") {
          val attribute = if (badge) M.attr.textAppearanceLabelSmall else M.attr.textAppearanceBodyLarge
          val role = TypedValue()
          if (theme.theme.resolveAttribute(attribute, role, true) && role.resourceId != 0) {
            setTextAppearance(role.resourceId)
            // TextAppearance rounds SP to integer pixels. Compose keeps the
            // fractional font size and centers the glyphs in the full line box.
            val attributes = intArrayOf(android.R.attr.textSize, M.attr.lineHeight)
            val metrics = theme.obtainStyledAttributes(role.resourceId, attributes)
            try {
              setTextSize(TypedValue.COMPLEX_UNIT_PX, metrics.getDimension(attributes.indexOf(android.R.attr.textSize), textSize))
              minHeight = metrics.getDimensionPixelSize(attributes.indexOf(M.attr.lineHeight), lineHeight)
            } finally {
              metrics.recycle()
            }
          }
          includeFontPadding = false
          // Yoga centers the natural line box. Aligning the glyphs again
          // inside TextView would center a second time at a rounded width.
          gravity = Gravity.CENTER_VERTICAL or Gravity.START
          setTextColor(MaterialColors.getColor(this, if (badge) M.attr.colorOnError else M.attr.colorOnSurface))
        }
      })
    }
    val field = getChildAt(0) as MaterialTextView
    field.importantForAccessibility = if (config.accessible) IMPORTANT_FOR_ACCESSIBILITY_YES else IMPORTANT_FOR_ACCESSIBILITY_NO
    field.contentDescription = config.label
    ViewCompat.setAccessibilityHeading(field, config.heading)
    val link = config.href
    field.text = if (config.typography == "link" && link != null) SpannableString(config.text).apply {
      setSpan(URLSpan(link), 0, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    } else config.text
    if (isLaidOut) measureAndLayout()
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val field = getChildAt(0) as? MaterialTextView ?: return super.onMeasure(widthMeasureSpec, heightMeasureSpec)
    val free = MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)
    field.measure(free, free)
    // Compose LayoutIntrinsics adds half a pixel to nonempty, letter-spaced
    // lines before rounding the paragraph width up to a whole pixel.
    val naturalWidth = field.measuredWidth +
      if (surfaceBody && field.measuredWidth > 0 && field.letterSpacing != 0f) 1 else 0
    val available = MeasureSpec.getSize(widthMeasureSpec)
    if (available in 1 until naturalWidth) {
      field.measure(MeasureSpec.makeMeasureSpec(available, MeasureSpec.AT_MOST), free)
    }
    val natural = naturalWidth to field.measuredHeight
    if (natural != measured) {
      measured = natural
      val density = resources.displayMetrics.density.toDouble()
      onIntrinsicSize(mapOf("width" to natural.first / density, "height" to natural.second / density))
    }
    field.forceLayout()
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
  }
}
