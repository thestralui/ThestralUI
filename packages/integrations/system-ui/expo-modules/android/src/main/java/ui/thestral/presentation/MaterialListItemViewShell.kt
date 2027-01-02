package ui.thestral.presentation

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Paint
import android.graphics.drawable.BitmapDrawable
import android.os.Bundle
import android.view.Gravity
import android.view.accessibility.AccessibilityNodeInfo
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import androidx.core.graphics.drawable.toBitmap
import androidx.core.view.ViewCompat
import com.google.android.material.R as M
import com.google.android.material.color.MaterialColors
import com.google.android.material.divider.MaterialDivider
import com.google.android.material.textview.MaterialTextView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher
import kotlin.math.roundToInt

@OptimizedRecord
class ListItemConfiguration : Record {
  @Field var dark = false
  @Field var title = ""
  @Field var subtitle: String? = null
  @Field var image: String? = null
  @Field var accessory: String? = null
  @Field var checked: Boolean? = null
  @Field var separator = false
  @Field var interactive = false
  @Field var disabled = false
  @Field var label: String? = null
  @Field var testID: String? = null
  @Field var direction: String? = null
  @Field var expanded: Boolean? = null
  @Field var heading = false
}

// Compose caches a tintable vector as an alpha mask, then applies the
// Material color when drawing it. Tinting the vector before rasterization
// instead quantizes the partially covered pixels along its edges twice.
private class ListIcon(context: Context, private val ink: Int) : ImageView(context) {
  private var source: Int? = null

  fun icon(resource: Int) {
    if (source == resource) return
    source = resource
    visibility = if (resource == 0) GONE else VISIBLE
    if (resource == 0) {
      setImageDrawable(null)
      return
    }
    val vector = requireNotNull(context.getDrawable(resource)).mutate()
    vector.setTintList(null)
    val mask = vector.toBitmap(config = Bitmap.Config.ALPHA_8)
    setImageDrawable(BitmapDrawable(resources, mask).apply {
      paint.flags = Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG
      isAutoMirrored = vector.isAutoMirrored
      setTint(ink)
    })
  }
}

// Material Components for Views exposes the list's typography, palette,
// divider and ripple separately. Keep the two text roles in a weighted
// column so neither accessory can push the other beyond a narrow row.
private class MaterialListRow(context: Context) : FrameLayout(context) {
  private val density = resources.displayMetrics.density
  private val inset = (PlatformLayout.listItemInset * density).roundToInt()
  private val variant = MaterialColors.getColor(this, M.attr.colorOnSurfaceVariant)
  private val content = object : LinearLayout(context) {
    override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
      super.onLayout(changed, l, t, r, b)
      // Compose ListItem rounds each slot's center to the nearest pixel.
      // LinearLayout instead truncates an odd amount of remaining space.
      for (index in 0 until childCount) {
        val child = getChildAt(index)
        if (child.visibility == VISIBLE) {
          val center = ((height - child.height) / 2f).roundToInt()
          child.offsetTopAndBottom(center - child.top)
        }
      }
    }
  }.apply {
    gravity = Gravity.CENTER_VERTICAL
    setPaddingRelative(inset, PlatformLayout.zero, inset, PlatformLayout.zero)
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
  }
  private val leading = ListIcon(context, variant)
  private val trailing = ListIcon(context, variant)
  private val headline = label(M.attr.textAppearanceBodyLarge, M.attr.colorOnSurface)
  private val supporting = label(M.attr.textAppearanceBodyMedium, M.attr.colorOnSurfaceVariant)
  private val divider = MaterialDivider(context)
  private var checked: Boolean? = null
  private var expanded: Boolean? = null
  var naturalHeight = PlatformLayout.zero
    private set

  init {
    // The enclosing sheet or card owns the surface. Keep the ripple on top.
    val attributes = context.obtainStyledAttributes(intArrayOf(android.R.attr.selectableItemBackground))
    foreground = attributes.getDrawable(0)
    attributes.recycle()
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_YES
    content.addView(leading, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { marginEnd = inset })
    val column = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      addView(headline, MATCH_PARENT, WRAP_CONTENT)
      addView(supporting, MATCH_PARENT, WRAP_CONTENT)
    }
    content.addView(column, LinearLayout.LayoutParams(PlatformLayout.zero, WRAP_CONTENT, 1f))
    content.addView(trailing, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { marginStart = inset })
    addView(content, MATCH_PARENT, MATCH_PARENT)
    addView(divider, LayoutParams(MATCH_PARENT, WRAP_CONTENT, Gravity.BOTTOM))
  }

  private fun label(appearance: Int, color: Int) = MaterialTextView(context).apply {
    val attributes = context.obtainStyledAttributes(intArrayOf(appearance))
    val role = attributes.getResourceId(0, 0)
    attributes.recycle()
    setTextAppearance(role)
    if (role == M.style.TextAppearance_Material3_BodyMedium) {
      // Compose's medium body style uses 0.2sp tracking. Keep the fractional
      // font size in physical pixels and respect custom text appearances.
      textSize = PlatformLayout.bodyMediumSize.toFloat()
      letterSpacing = 0.2f / PlatformLayout.bodyMediumSize
    }
    setTextColor(MaterialColors.getColor(this, color))
    // Compose ListItem uses a complete typescale line box for each role.
    // TextView otherwise discards the last line's extra leading and adds
    // font padding at the top and bottom of each individual label.
    includeFontPadding = false
    gravity = Gravity.CENTER_VERTICAL
    // Follow the row's indentation even when its text starts in another script.
    textAlignment = TEXT_ALIGNMENT_VIEW_START
    minHeight = lineHeight
    setSingleLine(false)
  }

  private val disclosureAction get() = when (expanded) {
    true -> AccessibilityNodeInfo.AccessibilityAction.ACTION_COLLAPSE
    false -> AccessibilityNodeInfo.AccessibilityAction.ACTION_EXPAND
    null -> null
  }

  override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
    if (isEnabled && isClickable && action == disclosureAction?.id) return performClick()
    return super.performAccessibilityAction(action, arguments)
  }

  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    disclosureAction?.let {
      info.className = android.widget.Button::class.java.name
      if (isEnabled && isClickable) info.addAction(it)
    }
    checked?.let {
      info.className = android.widget.CheckedTextView::class.java.name
      info.isCheckable = true
      info.isChecked = it
    }
  }

  fun bind(config: ListItemConfiguration) {
    layoutDirection = when (config.direction) {
      "rtl" -> LAYOUT_DIRECTION_RTL
      "ltr" -> LAYOUT_DIRECTION_LTR
      else -> LAYOUT_DIRECTION_INHERIT
    }
    expanded = config.expanded
    ViewCompat.setAccessibilityHeading(this, config.heading)
    headline.text = config.title
    supporting.text = config.subtitle
    supporting.visibility = if (config.subtitle.isNullOrEmpty()) GONE else VISIBLE
    leading.icon(materialIcon(config.image, context))
    // Android has no disclosure widget. Compose one from a Material row
    // and the platform's expand indicators, keeping the body in React.
    trailing.icon(when {
      config.expanded == true -> R.drawable.thestral_expand_less
      config.expanded == false -> R.drawable.thestral_expand_more
      config.accessory == "checkmark" -> R.drawable.thestral_check
      config.accessory == "detail" -> R.drawable.thestral_info
      config.accessory == "disclosure" -> R.drawable.thestral_chevron_right
      else -> 0
    })
    if (config.accessory == "disclosure") trailing.drawable?.mutate()?.isAutoMirrored = true
    divider.visibility = if (config.separator) VISIBLE else GONE
    isEnabled = !config.disabled
    checked = config.checked
    isClickable = config.interactive
    isFocusable = config.interactive
    content.alpha = if (config.disabled) {
      val attributes = context.obtainStyledAttributes(intArrayOf(android.R.attr.disabledAlpha))
      try { attributes.getFloat(0, 1f) } finally { attributes.recycle() }
    } else 1f
    contentDescription = config.label ?: listOfNotNull(config.title, config.subtitle).joinToString(", ")
    inputIdentifier(config.testID)
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    // Measure both text roles after reserving the icon widths. The previous
    // React frame can otherwise constrain the very height we need to report.
    content.measure(widthMeasureSpec, MeasureSpec.makeMeasureSpec(PlatformLayout.zero, MeasureSpec.UNSPECIFIED))
    naturalHeight = content.measuredHeight + inset
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
  }
}

class MaterialListItemView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  init { alignMaterialFrame() }

  private var appearance: Boolean? = null
  private val onActivate by EventDispatcher<Map<String, String>>()
  private val onInputSize by EventDispatcher<Map<String, Double>>()
  private var reportedHeight = PlatformLayout.zero
  internal val naturalHeight get() = (getChildAt(0) as? MaterialListRow)?.naturalHeight ?: PlatformLayout.zero

  fun configure(config: ListItemConfiguration) {
    if (appearance != config.dark) {
      appearance = config.dark
      val row = MaterialListRow(themed(config.dark))
      row.setOnClickListener {
        if (it.isEnabled && it.isClickable && it.parent === this && it.isAttachedToWindow) onActivate(emptyMap())
      }
      replace(row)
    }
    (getChildAt(0) as MaterialListRow).bind(config)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    reportSize()
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    reportSize()
  }

  private fun reportSize() {
    val desired = naturalHeight
    if (isAttachedToWindow && desired > 0 && desired != reportedHeight) {
      reportedHeight = desired
      onInputSize(mapOf("height" to desired / resources.displayMetrics.density.toDouble()))
    }
  }
}
