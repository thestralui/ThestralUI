package ui.thestral.presentation

import android.app.Activity
import android.content.Context
import android.view.View
import android.view.ViewGroup
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.ScrollView
import androidx.appcompat.app.AlertDialog
import com.google.android.material.dialog.MaterialAlertDialogBuilder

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

/** A React open request can outlive its window, or finish before one attaches. */
internal class MaterialDialogWindow(
  private val content: View,
  private val onRequestClose: () -> Unit,
  private val onDismiss: () -> Unit,
  private val onViewport: (Int, Int) -> Unit
) {
  private var dialog: AlertDialog? = null
  private var appearance: Boolean? = null
  private var requested = false
  private var awaitingResponse = false

  fun acknowledge() { awaitingResponse = false }

  fun update(activity: Activity?, open: Boolean, dark: Boolean, cancelable: Boolean, outside: Boolean) {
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
    if (appearance != dark) detach()
    appearance = dark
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
    val previous = dialog
    dialog = null
    previous?.dismiss()
    (content.parent as? ViewGroup)?.removeView(content)
  }
}
