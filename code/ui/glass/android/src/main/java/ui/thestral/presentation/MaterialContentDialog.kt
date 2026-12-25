package ui.thestral.presentation

import android.app.Activity
import android.content.Context
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.PopupWindow
import android.widget.ScrollView
import androidx.appcompat.app.AlertDialog
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlin.math.roundToInt

/** The Material window bounds the viewport. The React body can change height
 * after presentation, including when an editor opens or the keyboard moves. */
internal fun createMaterialContentDialog(
  context: Context,
  body: View,
  onViewport: (width: Int, height: Int) -> Unit
): AlertDialog {
  val viewport = ScrollView(context).apply {
    addView(body, MATCH_PARENT, WRAP_CONTENT)
    addOnLayoutChangeListener { _, l, t, r, b, oldL, oldT, oldR, oldB ->
      if (r > l && b > t && (r - l != oldR - oldL || b - t != oldB - oldT)) {
        onViewport(r - l, b - t)
      }
    }
  }
  return MaterialAlertDialogBuilder(context).setView(viewport).create()
}

internal fun AlertDialog.configureContentDismissal(cancelable: Boolean, outside: Boolean) {
  setCancelable(cancelable)
  setCanceledOnTouchOutside(cancelable && outside)
}

private class ContentPopup(context: Context) : PopupWindow(context) {
  var cancelable = true
  var outside = true
  private var stopTracking: (() -> Unit)? = null

  init {
    isFocusable = true
    width = WRAP_CONTENT
    height = WRAP_CONTENT
    setTouchInterceptor { view, event ->
      !outside && (event.actionMasked == MotionEvent.ACTION_OUTSIDE ||
        (event.actionMasked == MotionEvent.ACTION_DOWN &&
          (event.x < 0 || event.y < 0 || event.x >= view.width || event.y >= view.height)))
    }
  }

  override fun dismiss() {
    if (cancelable) super.dismiss()
  }

  fun showAnchored(anchor: View) {
    showAsDropDown(anchor)
    // Fabric can resize or move the trigger after its first intrinsic measurement.
    // A popup follows scroll changes itself, but a React layout need not scroll.
    val observer = anchor.viewTreeObserver
    val location = IntArray(2)
    var left = Int.MIN_VALUE
    var bottom = Int.MIN_VALUE
    var width = 0
    val listener = ViewTreeObserver.OnPreDrawListener {
      if (isShowing && anchor.isAttachedToWindow) {
        anchor.getLocationInWindow(location)
        val edge = location[1] + anchor.height
        if (left != location[0] || bottom != edge || width != anchor.width) {
          left = location[0]
          bottom = edge
          width = anchor.width
          update(anchor, -1, -1)
        }
      }
      true
    }
    observer.addOnPreDrawListener(listener)
    stopTracking = { if (observer.isAlive) observer.removeOnPreDrawListener(listener) }
  }

  fun close() {
    stopTracking?.invoke()
    stopTracking = null
    super.dismiss()
  }
}

/** A React open request can outlive its window, or finish before one attaches. */
internal class MaterialDialogWindow(
  private val content: View,
  private val onRequestClose: () -> Unit,
  private val onDismiss: () -> Unit,
  private val onViewport: (Int, Int) -> Unit
) {
  private var dialog: AlertDialog? = null
  private var popup: ContentPopup? = null
  private var source: View? = null
  private var rect: Map<String, Double>? = null
  private var appearance: Boolean? = null
  private var requested = false
  private var awaitingResponse = false

  fun acknowledge() { awaitingResponse = false }

  fun update(
    activity: Activity?, open: Boolean, dark: Boolean, cancelable: Boolean, outside: Boolean,
    anchor: View? = null, anchorRect: Map<String, Double>? = null
  ) {
    if (!open) {
      // Dismiss on the UI thread and retire this instance immediately. Android
      // posts its listener later, possibly after Fabric has opened a new window.
      detach()
      finish()
      return
    }
    if (awaitingResponse) return
    requested = true
    if (activity == null || activity.isDestroyed || activity.isFinishing) return
    if (appearance != dark || source !== anchor || rect != anchorRect) detach()
    appearance = dark
    source = anchor
    rect = anchorRect
    if (anchor != null) {
      val host = popup ?: ContentPopup(activity.materialTheme(dark))
      host.cancelable = cancelable
      host.outside = outside
      if (popup === host) return
      popup = host
      host.contentView = ScrollView(activity.materialTheme(dark)).apply {
        addView(content, WRAP_CONTENT, WRAP_CONTENT)
        addOnLayoutChangeListener { _, l, t, r, b, oldL, oldT, oldR, oldB ->
          if (r > l && b > t && (r - l != oldR - oldL || b - t != oldB - oldT)) onViewport(r - l, b - t)
        }
      }
      host.setOnDismissListener {
        if (popup === host) {
          onRequestClose()
          detach()
          awaitingResponse = true
          finish()
        }
      }
      if (anchorRect == null) host.showAnchored(anchor)
      else {
        val density = anchor.resources.displayMetrics.density
        fun pixels(key: String) = ((anchorRect[key] ?: 0.0) * density).roundToInt()
        host.showAtLocation(anchor, Gravity.TOP or Gravity.LEFT, pixels("x"), pixels("y") + pixels("height"))
      }
      return
    }
    dialog?.let {
      it.configureContentDismissal(cancelable, outside)
      return
    }
    val host = createMaterialContentDialog(activity.materialTheme(dark), content, onViewport)
    dialog = host
    host.setOnCancelListener { if (dialog === host) onRequestClose() }
    host.setOnDismissListener {
      if (dialog === host) {
        detach()
        awaitingResponse = true
        finish()
      }
    }
    host.configureContentDismissal(cancelable, outside)
    showMaterialAlert(host, activity.window.decorView)
  }

  private fun finish() {
    if (!requested) return
    requested = false
    onDismiss()
  }

  // Detaching a screen does not cancel the owner's request. A later close
  // must still complete, even if the activity has already disappeared.
  fun detach() {
    awaitingResponse = false
    val previousPopup = popup
    popup = null
    source = null
    rect = null
    previousPopup?.close()
    val previous = dialog
    dialog = null
    previous?.dismiss()
    (content.parent as? ViewGroup)?.removeView(content)
  }
}
