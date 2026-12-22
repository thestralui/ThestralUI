package ui.thestral.presentation

import android.content.Context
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

/** Both card styles get their shape, tonal container and elevation from Material 3. */
class MaterialSurfaceView(context: Context, appContext: AppContext) :
  ExpoView(context, appContext), ReactPointerEventsView {
  override val pointerEvents = PointerEvents.NONE
  override val shouldUseAndroidLayout = true
  var dark = false
  var elevated = true
  private var appearance: Pair<Boolean, Boolean>? = null

  init {
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
    clipChildren = false
    clipToPadding = false
  }

  fun updateSurface() {
    val next = dark to elevated
    if (appearance == next) return
    appearance = next
    val theme = (appContext.currentActivity ?: context).materialTheme(dark)
    val style = if (elevated) M.attr.materialCardViewElevatedStyle else M.attr.materialCardViewFilledStyle
    removeAllViews()
    addView(MaterialCardView(theme, null, style), LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
  }
}
