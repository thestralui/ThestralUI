package ui.thestral.presentation

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Canvas
import android.graphics.drawable.ColorDrawable
import android.view.View
import androidx.core.graphics.ColorUtils
import com.google.android.material.shape.ShapeAppearanceModel
import com.facebook.react.uimanager.PointerEvents
import com.facebook.react.uimanager.ReactPointerEventsView
import com.google.android.material.R as M
import com.google.android.material.card.MaterialCardView
import com.google.android.material.color.MaterialColors
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/** The backdrop hosts React content. Cards never sample the pixels beneath them. */
class MaterialBackdropView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  fun setAppearance(dark: Boolean) {
    val palette = (appContext.currentActivity ?: context).materialTheme(dark)
    setBackgroundColor(MaterialColors.getColor(palette, M.attr.colorSurface, "Backdrop"))
  }

  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) = Unit
}

/** The first child is Expo's live blur. Paint the tint before anything interactive. */
class MaterialBlurView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val wash = ColorDrawable()
  var overlayColor: Int? = null
    set(color) {
      if (field == color) return
      field = color
      wash.color = color ?: android.graphics.Color.TRANSPARENT
      invalidate()
    }

  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
    wash.setBounds(0, 0, width, height)
  }

  override fun drawChild(canvas: Canvas, child: View, drawingTime: Long): Boolean {
    val more = super.drawChild(canvas, child, drawingTime)
    if (child === getChildAt(0) && overlayColor != null) wash.draw(canvas)
    return more
  }
}

// ExpoView defaults to AUTO in Fabric and Gesture Handler. A presentation
// host can cover the screen, but only its children should receive touches.
internal interface TouchTransparentLayer : ReactPointerEventsView {
  override val pointerEvents get() = PointerEvents.BOX_NONE
}

/** Both card styles get their shape, tonal container and elevation from Material 3. */
class MaterialSurfaceView(context: Context, appContext: AppContext) :
  ExpoView(context, appContext), ReactPointerEventsView {
  override val pointerEvents = PointerEvents.NONE
  override val shouldUseAndroidLayout = true
  var dark = false
  var elevated = true
  var tintColor: Int? = null
  var surfaceColor: Int? = null
  var reduced = false
  var materialCorners: List<Double>? = null
  private lateinit var stockColor: ColorStateList
  private lateinit var stockShape: ShapeAppearanceModel
  private var appearance: Pair<Boolean, Boolean>? = null

  init {
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
    clipChildren = false
    clipToPadding = false
  }

  fun updateSurface() {
    val next = dark to elevated
    if (appearance != next) {
      appearance = next
      val theme = (appContext.currentActivity ?: context).materialTheme(dark)
      val style = if (elevated) M.attr.materialCardViewElevatedStyle else M.attr.materialCardViewFilledStyle
      val card = MaterialCardView(theme, null, style)
      stockColor = card.cardBackgroundColor
      stockShape = card.shapeAppearanceModel
      removeAllViews()
      addView(card, LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    }
    val card = getChildAt(0) as MaterialCardView
    val base = surfaceColor ?: stockColor.defaultColor
    val color = when {
      reduced && surfaceColor != null -> surfaceColor
      tintColor != null -> ColorUtils.compositeColors(requireNotNull(tintColor), base)
      else -> surfaceColor
    }
    card.setCardBackgroundColor(color?.let { ColorStateList.valueOf(it) } ?: stockColor)
    updateShape(card)
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    (getChildAt(0) as? MaterialCardView)?.let(::updateShape)
  }

  private fun updateShape(card: MaterialCardView) {
    val corners = materialCorners
    if (corners == null || corners.size != 4) {
      card.shapeAppearanceModel = stockShape
      return
    }
    val r = corners.map { maxOf(0f, it.toFloat() * resources.displayMetrics.density) }
    val x = maxOf(r[0] + r[1], r[2] + r[3])
    val y = maxOf(r[0] + r[3], r[1] + r[2])
    val scale = minOf(1f, if (x > 0) width / x else 1f, if (y > 0) height / y else 1f)
    card.shapeAppearanceModel = stockShape.toBuilder()
      .setTopLeftCornerSize(r[0] * scale).setTopRightCornerSize(r[1] * scale)
      .setBottomRightCornerSize(r[2] * scale).setBottomLeftCornerSize(r[3] * scale).build()
  }
}
