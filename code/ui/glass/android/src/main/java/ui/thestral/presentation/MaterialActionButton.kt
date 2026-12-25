package ui.thestral.presentation

import android.content.Context
import android.content.res.ColorStateList
import android.util.TypedValue
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import com.google.android.material.R as M
import com.google.android.material.button.MaterialButton
import com.google.android.material.color.MaterialColors
import kotlin.math.roundToInt

// MaterialButton writes its own class after the accessibility delegate returns.
// Apply the authored class last, retaining Material's normal class on reuse.
internal class MaterialActionButton(
  theme: Context,
  style: Int = M.attr.materialButtonStyle
) : MaterialButton(theme, null, style) {
  var roleClassName: String? = null

  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    roleClassName?.let { info.className = it }
  }

  override fun onInitializeAccessibilityEvent(event: AccessibilityEvent) {
    super.onInitializeAccessibilityEvent(event)
    roleClassName?.let { event.className = it }
  }
}

/** Use the activity's Material styles, including its disabled colors and ripple. */
internal fun materialActionButton(
  theme: Context,
  config: MaterialActionConfig,
  iconOnly: Boolean,
): MaterialButton {
  val style = when (config.buttonVariant) {
    "bordered" -> if (iconOnly) M.attr.materialIconButtonOutlinedStyle else M.attr.materialButtonOutlinedStyle
    "tinted" -> if (iconOnly) M.attr.materialIconButtonFilledTonalStyle else M.attr.materialButtonTonalStyle
    "plain" -> if (iconOnly) M.attr.materialIconButtonStyle else androidx.appcompat.R.attr.borderlessButtonStyle
    else -> if (iconOnly) M.attr.materialIconButtonFilledStyle else M.attr.materialButtonStyle
  }
  return MaterialActionButton(theme, style).apply {
    if (config.buttonVariant == "destructive") {
      fun errorColor(attribute: Int, stock: ColorStateList): ColorStateList {
        val disabled = intArrayOf(-android.R.attr.state_enabled)
        return ColorStateList(arrayOf(disabled, intArrayOf()), intArrayOf(
          stock.getColorForState(disabled, stock.defaultColor), MaterialColors.getColor(this, attribute)
        ))
      }
      backgroundTintList = errorColor(androidx.appcompat.R.attr.colorError, requireNotNull(backgroundTintList))
      val onError = errorColor(M.attr.colorOnError, textColors)
      setTextColor(onError)
      iconTint = onError
    }
    val textRole = when (config.controlSize) {
      "xs" -> M.attr.textAppearanceLabelSmall
      "sm" -> M.attr.textAppearanceLabelMedium
      "lg" -> M.attr.textAppearanceTitleMedium
      "xl" -> M.attr.textAppearanceTitleLarge
      else -> null
    }
    if (textRole != null) {
      val role = TypedValue()
      if (context.theme.resolveAttribute(textRole, role, true) && role.resourceId != 0) {
        val colors = textColors
        setTextAppearance(role.resourceId)
        setTextColor(colors)
      }
    }
    val density = resources.displayMetrics.density
    val target = when (config.controlSize) {
      "lg" -> PlatformLayout.largeButtonTarget
      "xl" -> PlatformLayout.extraLargeButtonTarget
      else -> PlatformLayout.minimumHitTarget
    }
    if (config.controlSize != null) {
      minimumHeight = maxOf(minimumHeight, (target * density).roundToInt())
      if (iconOnly) minimumWidth = minimumHeight
    }
    config.systemImageSize?.takeIf { it > 0 && it.isFinite() }?.let {
      iconSize = (it * density).roundToInt()
    }
  }
}
