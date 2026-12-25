package ui.thestral.presentation

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.graphics.drawable.DrawableWrapper
import android.os.Build
import android.content.res.ColorStateList
import android.util.AttributeSet
import android.util.TypedValue
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import com.google.android.material.R as M
import com.google.android.material.button.MaterialButton
import com.google.android.material.chip.Chip
import com.google.android.material.color.MaterialColors
import expo.modules.kotlin.types.Enumerable
import kotlin.math.roundToInt

enum class MaterialSymbolEffect(val value: String) : Enumerable {
  BOUNCE("bounce"), PULSE("pulse"), REPLACE("replace")
}

// Change only the icon. MaterialButton retains the same text, ripple, padding,
// state tints and hit target while the replacement is running.
private class AnimatedSymbol(
  next: Drawable, private val previous: Drawable, private val effect: MaterialSymbolEffect
) : DrawableWrapper(next) {
  var fraction = 0f

  override fun draw(canvas: Canvas) {
    val save = canvas.save()
    when (effect) {
      MaterialSymbolEffect.BOUNCE -> {
        val scale = 1f + 0.22f * kotlin.math.sin(Math.PI * fraction).toFloat()
        canvas.scale(scale, scale, bounds.exactCenterX(), bounds.exactCenterY())
      }
      MaterialSymbolEffect.PULSE -> alpha = (255 * (1 - 0.65 * kotlin.math.sin(Math.PI * fraction))).roundToInt()
      MaterialSymbolEffect.REPLACE -> {
        previous.bounds = bounds
        previous.alpha = (255 * (1 - fraction)).roundToInt()
        previous.draw(canvas)
        alpha = (255 * fraction).roundToInt()
      }
    }
    super.draw(canvas)
    canvas.restoreToCount(save)
  }
}

// MaterialButton writes its own class after the accessibility delegate returns.
// Apply the authored class last, retaining Material's normal class on reuse.
internal class MaterialActionButton(
  theme: Context,
  style: Int = M.attr.materialButtonStyle
) : MaterialButton(theme, null, style) {
  var roleClassName: String? = null
  var delayPressIn = 0L
  var delayPressOut = 0L
  private var pending: Runnable? = null
  private var showPress = false
  private var symbolResource = 0
  private var symbolEffect: MaterialSymbolEffect? = null
  private var animator: ValueAnimator? = null
  internal val animatingSymbol get() = animator?.isStarted == true

  internal fun updateSymbol(resource: Int, effect: MaterialSymbolEffect?,
                            motion: Boolean = Build.VERSION.SDK_INT < Build.VERSION_CODES.O || ValueAnimator.areAnimatorsEnabled()) {
    if (resource == symbolResource && effect == symbolEffect && motion) return
    animator?.cancel()
    val changed = symbolResource != resource
    symbolResource = resource
    symbolEffect = effect
    if (!changed) return
    val previous = icon
    if (resource == 0) { icon = null; return }
    setIconResource(resource)
    if (previous == null || effect == null || !motion || !isAttachedToWindow) return
    val next = icon ?: return
    val symbol = AnimatedSymbol(next, previous, effect)
    icon = symbol
    val change = ValueAnimator.ofFloat(0f, 1f)
    animator = change
    change.duration = resources.getInteger(android.R.integer.config_shortAnimTime).toLong()
    change.addUpdateListener {
      symbol.fraction = it.animatedFraction
      invalidate()
    }
    change.addListener(object : AnimatorListenerAdapter() {
      override fun onAnimationEnd(animation: Animator) {
        if (animator !== animation) return
        animator = null
        next.alpha = 255
        icon = next
      }
    })
    change.start()
  }

  // The framework needs its real pressed flag to deliver clicks and long presses.
  // Delay only the drawable state, including the pressed fill and ripple.
  override fun setPressed(pressed: Boolean) {
    pending?.let { removeCallbacks(it) }
    pending = null
    val delay = if (pressed) delayPressIn else delayPressOut
    if (delay <= 0 || !isAttachedToWindow) showPress = pressed
    else if (showPress != pressed) {
      val work = Runnable {
        pending = null
        showPress = pressed && isEnabled
        refreshDrawableState()
      }
      pending = work
      postDelayed(work, delay)
    }
    super.setPressed(pressed)
  }

  override fun onCreateDrawableState(extraSpace: Int): IntArray {
    val delayed = delayPressIn > 0 || delayPressOut > 0
    if (!delayed) return super.onCreateDrawableState(extraSpace)
    val state = super.onCreateDrawableState(extraSpace + 1)
    val index = state.indexOf(android.R.attr.state_pressed)
    if (showPress && isEnabled && index == -1) mergeDrawableStates(state, intArrayOf(android.R.attr.state_pressed))
    else if ((!showPress || !isEnabled) && index >= 0) {
      state.copyInto(state, index, index + 1)
      state[state.lastIndex] = 0
    }
    return state
  }

  override fun onDetachedFromWindow() {
    animator?.cancel()
    super.onDetachedFromWindow()
    pending?.let { removeCallbacks(it) }
    pending = null
    showPress = false
    refreshDrawableState()
  }

  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    roleClassName?.let { info.className = it }
    (parent as? MaterialActionView)?.applyAccessibilityCheck(info)
  }

  override fun onInitializeAccessibilityEvent(event: AccessibilityEvent) {
    super.onInitializeAccessibilityEvent(event)
    roleClassName?.let { event.className = it }
  }
}

internal class MaterialActionChip(context: Context, attrs: AttributeSet?) : Chip(context, attrs) {
  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    (parent as? MaterialActionView)?.applyAccessibilityCheck(info)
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
    config.typography?.applyTo(this)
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
    if (config.compactHeight?.let { it.isFinite() && it > PlatformLayout.zero } == true || config.controlShape == "circle") {
      insetTop = PlatformLayout.zero
      insetBottom = PlatformLayout.zero
      setPaddingRelative(if (iconOnly) PlatformLayout.zero else paddingStart, PlatformLayout.zero,
        if (iconOnly) PlatformLayout.zero else paddingEnd, PlatformLayout.zero)
    }
    config.systemImageSize?.takeIf { it > 0 && it.isFinite() }?.let {
      iconSize = (it * density).roundToInt()
    }
  }
}

/** Keep the style's original state lists, including a variant's disabled palette. */
internal class MaterialActionAppearance(private val button: MaterialButton) {
  private val text = button.textColors
  private val icon = button.iconTint
  private val background = button.backgroundTintList
  private val shape = button.shapeAppearanceModel

  fun apply(config: MaterialActionConfig) {
    val ink = config.foregroundColor
    val disabledInk = config.disabledForegroundColor
    fun colors(original: ColorStateList?): ColorStateList? {
      if (ink == null && disabledInk == null) return original
      val stock = original ?: text
      val disabled = intArrayOf(-android.R.attr.state_enabled)
      return ColorStateList(arrayOf(disabled, intArrayOf()), intArrayOf(
        disabledInk ?: stock.getColorForState(disabled, stock.defaultColor), ink ?: stock.defaultColor))
    }
    button.setTextColor(requireNotNull(colors(text)))
    button.iconTint = colors(icon)
    val pressed = config.highlightedTint
    button.backgroundTintList = if (pressed == null) background else {
      val disabled = intArrayOf(-android.R.attr.state_enabled)
      val base = background?.defaultColor ?: android.graphics.Color.TRANSPARENT
      ColorStateList(arrayOf(disabled, intArrayOf(android.R.attr.state_pressed), intArrayOf()),
        intArrayOf(background?.getColorForState(disabled, base) ?: base, pressed, base))
    }
    button.shapeAppearanceModel = when (config.controlShape) {
      "capsule", "circle" -> shape.withCornerSize(com.google.android.material.shape.RelativeCornerSize(0.5f))
      "roundedRectangle" -> {
        val token = TypedValue()
        if (button.context.theme.resolveAttribute(M.attr.shapeAppearanceSmallComponent, token, true) && token.resourceId != 0)
          com.google.android.material.shape.ShapeAppearanceModel.builder(button.context, token.resourceId, 0).build()
        else shape
      }
      else -> shape
    }
  }
}
