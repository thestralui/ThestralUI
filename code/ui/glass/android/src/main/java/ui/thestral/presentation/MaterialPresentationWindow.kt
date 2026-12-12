package ui.thestral.presentation

import android.content.Context
import android.view.View
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.views.modal.ReactModalHostView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

/** The presentation's Android window owns input dispatch, accessibility and Back. */
class MaterialPresentationWindow(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onRequestClose by EventDispatcher<Map<String, String>>()
  private val onViewport by EventDispatcher<Map<String, Double>>()
  private val reactContext = context as ThemedReactContext
  val windowHost = ReactModalHostView(reactContext).apply {
    transparent = true
    statusBarTranslucent = true
    navigationBarTranslucent = true
    eventDispatcher = UIManagerHelper.getEventDispatcher(reactContext)
    onRequestCloseListener = ReactModalHostView.OnRequestCloseListener { onRequestClose(emptyMap()) }
    onShowListener = android.content.DialogInterface.OnShowListener {
      val content = dialog?.findViewById<View>(android.R.id.content)
      content?.addOnLayoutChangeListener { _, left, top, right, bottom, oldLeft, oldTop, oldRight, oldBottom ->
        if (right - left != oldRight - oldLeft || bottom - top != oldBottom - oldTop) {
          publishViewport(right - left, bottom - top)
        }
      }
      if (content != null) publishViewport(content.width, content.height)
    }
  }

  init {
    addView(windowHost, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    windowHost.id = id
    windowHost.showOrUpdate()
  }

  private fun publishViewport(width: Int, height: Int) {
    if (width < 1 || height < 1) return
    val density = resources.displayMetrics.density.toDouble()
    onViewport(mapOf("width" to width / density, "height" to height / density))
  }
}
