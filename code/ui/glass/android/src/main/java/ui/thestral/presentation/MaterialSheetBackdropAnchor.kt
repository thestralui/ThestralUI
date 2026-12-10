package ui.thestral.presentation

import android.content.Context
import android.os.Build
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.WindowInsetsController
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.google.android.material.R
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import kotlin.math.roundToInt

/** The native dialog keeps its scrim, click listener, gesture handling and detents.
 * A full-width sheet leaves a single exposed rectangle above its moving edge. */
internal class MaterialSheetBackdropBounds(
  private val parent: ViewGroup,
  private val sheet: View,
  private val scrim: View,
  private val outside: View,
) {
  private val outsideClickable = outside.isClickable

  fun update() {
    // The standalone screens dialog disables Material's outside cancellation and
    // installs its own scrim with the actual dismiss listener directly above it.
    outside.isClickable = false
    val fullWidth = sheet.left <= scrim.left && sheet.right >= scrim.right && scrim.width > 0
    val lowerEdge = if (fullWidth) sheet.y.roundToInt().coerceIn(scrim.top, parent.height) else parent.height
    if (scrim.bottom != lowerEdge) scrim.bottom = lowerEdge
    if (outside.bottom != lowerEdge) outside.bottom = lowerEdge
  }

  fun exposesStatusBar(topInset: Int) = sheet.y >= topInset

  fun restore() {
    outside.isClickable = outsideClickable
    outside.bottom = parent.height
    scrim.bottom = parent.height
  }

  companion object {
    fun find(root: View): MaterialSheetBackdropBounds? {
      val sheet = root.findViewById<View>(R.id.design_bottom_sheet) ?: return null
      val parent = sheet.parent as? ViewGroup ?: return null
      val outside = parent.findViewById<View>(R.id.touch_outside) ?: return null
      val index = parent.indexOfChild(sheet)
      if (index < 2 || parent.getChildAt(index - 2) !== outside) return null
      val scrim = parent.getChildAt(index - 1)
      if (!scrim.isClickable || scrim.layoutParams.height != ViewGroup.LayoutParams.MATCH_PARENT) return null
      return MaterialSheetBackdropBounds(parent, sheet, scrim, outside)
    }
  }
}

/** A transparent system bar preserves the foreground of the window visible beneath its scrim. */
@Suppress("DEPRECATION")
internal fun matchStatusBarForeground(activityDecor: View, dialogDecor: View) {
  if (activityDecor === dialogDecor) return
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
    val source = activityDecor.windowInsetsController
    val target = dialogDecor.windowInsetsController
    if (source != null && target != null) {
      val mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
      val appearance = source.systemBarsAppearance and mask
      if ((target.systemBarsAppearance and mask) != appearance) {
        target.setSystemBarsAppearance(appearance, mask)
      }
      return
    }
  }
  val flag = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
  val current = dialogDecor.systemUiVisibility
  val updated = (current and flag.inv()) or (activityDecor.systemUiVisibility and flag)
  if (current != updated) dialogDecor.systemUiVisibility = updated
}

class MaterialSheetBackdropAnchor(context: Context, appContext: AppContext) : ExpoView(context, appContext),
  ViewTreeObserver.OnPreDrawListener {
  private var bounds: MaterialSheetBackdropBounds? = null

  init {
    importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    viewTreeObserver.addOnPreDrawListener(this)
  }

  override fun onPreDraw(): Boolean {
    val current = bounds ?: MaterialSheetBackdropBounds.find(rootView)?.also { bounds = it }
    current?.update()
    if (current != null) {
      val topInset = ViewCompat.getRootWindowInsets(this)?.getInsets(WindowInsetsCompat.Type.statusBars())?.top
      val activityDecor = appContext.currentActivity?.window?.decorView
      if (topInset != null && topInset > 0 && current.exposesStatusBar(topInset) && activityDecor != null) {
        matchStatusBarForeground(activityDecor, rootView)
      }
    }
    return true
  }

  override fun onDetachedFromWindow() {
    viewTreeObserver.removeOnPreDrawListener(this)
    bounds?.restore()
    bounds = null
    super.onDetachedFromWindow()
  }
}
