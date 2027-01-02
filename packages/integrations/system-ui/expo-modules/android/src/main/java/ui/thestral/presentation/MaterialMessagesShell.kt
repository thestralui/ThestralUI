package ui.thestral.presentation

import android.app.Activity
import android.graphics.Rect
import android.view.View
import androidx.core.view.allViews
import com.google.android.material.R as M
import com.google.android.material.bottomappbar.BottomAppBar
import com.google.android.material.bottomnavigation.BottomNavigationView
import com.google.android.material.color.MaterialColors
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.snackbar.Snackbar
import com.google.android.material.tabs.TabLayout
import expo.modules.kotlin.Promise

internal class MaterialMessages {
  private val plain = PlainToasts()
  private class Notice(val request: MaterialToast, val promise: Promise, val activity: Activity)
  private class Showing(val id: String, val dismiss: () -> Unit)
  private var visible: Showing? = null
  private var pending: Notice? = null

  fun show(activity: Activity?, request: MaterialToast, promise: Promise) {
    if (activity == null || activity.isFinishing || activity.isDestroyed) {
      promise.reject("E_ACTIVITY", "A visible activity is required to show a message.", null)
      return
    }
    dismiss(request.id)
    if (request.isPlain) return plain.show(activity, request, promise)
    // Material has only one pending slot. Keep it here so a third request
    // cannot replace the second without settling its promise.
    pending?.promise?.resolve("dismissed")
    pending = Notice(request, promise, activity)
    val current = visible
    if (current == null) presentNext() else current.dismiss()
  }

  private fun presentNext(afterFrame: Boolean = false) {
    val next = pending ?: return
    val activity = next.activity
    val request = next.request
    if (activity.isFinishing || activity.isDestroyed) {
      pending = null
      next.promise.reject("E_ACTIVITY", "A visible activity is required to show a message.", null)
      return
    }
    val root = activity.window.decorView
    val focused = focusedMaterialWindow(root)
    if (!afterFrame && focused !== root) {
      // A route's effect can run before Fabric removes the outgoing dialog.
      // Choose the Snackbar parent after that frame's native view updates.
      root.postOnAnimation {
        root.post { if (pending === next) presentNext(afterFrame = true) }
      }
      return
    }
    pending = null
    fun finish(result: String) {
      visible = null
      next.promise.resolve(result)
      presentNext()
    }
    val primary = request.action
    val cancel = request.cancel
    if (!primary.isNullOrBlank() && !cancel.isNullOrBlank()) {
      // A Snackbar owns one action slot. Material's two-button alert preserves
      // both labels, keyboard navigation and Android's Cancel convention.
      val builder = MaterialAlertDialogBuilder(activity.materialTheme())
        .setTitle(request.title).setMessage(request.description)
      val alert = createMaterialAlert(builder, listOf(primary, cancel), 1) { _, index ->
        finish(when (index) { 0 -> "action"; 1 -> "cancel"; else -> "dismissed" })
      }
      visible = Showing(request.id, alert::dismiss)
      showMaterialAlert(alert, root)
      return
    }
    val text = listOfNotNull(request.title, request.description).filter { it.isNotBlank() }.joinToString("\n")
    val decor = if (focused.isAttachedToWindow && focused.isShown) focused else root
    val host = decor.findViewById<View>(android.R.id.content) ?: decor
    val theme = activity.materialTheme()
    val bar = Snackbar.make(theme, host, text, request.duration ?: Snackbar.LENGTH_LONG)
    // Limit the search to the presenting window. Material replaces a tab
    // strip on selection, so keep its stable React host as the anchor.
    val visibleBounds = Rect()
    host.allViews.firstOrNull {
      (it is BottomNavigationView || it is BottomAppBar || (it is TabLayout && it.parent is MaterialNavigationView)) &&
        it.isShown && it.alpha > 0 && it.getGlobalVisibleRect(visibleBounds)
    }?.let { bottomBar ->
      bar.setAnchorView(bottomBar.parent as? MaterialNavigationView ?: bottomBar)
      bar.isAnchorViewLayoutListenerEnabled = true
    }
    // The tablet Snackbar style defaults to a single line even when we
    // explicitly put the description on its own line.
    if (!request.description.isNullOrBlank()) bar.setTextMaxLines(2)
    val action = primary?.takeIf { it.isNotBlank() }
    (action ?: cancel)?.let { label ->
      bar.setAction(label) {}
      // An AppCompat inflater can create a plain button without the Material
      // snackbar overlay that supplies colorOnContainer.
      bar.setActionTextColor(MaterialColors.getColor(theme, M.attr.colorPrimaryInverse, "Snackbar"))
    }
    val showing = Showing(request.id, bar::dismiss)
    bar.addCallback(object : Snackbar.Callback() {
      override fun onDismissed(snackbar: Snackbar, event: Int) {
        if (visible !== showing) return
        finish(when (event) {
          DISMISS_EVENT_TIMEOUT -> "timeout"
          DISMISS_EVENT_ACTION -> if (action == null) "cancel" else "action"
          else -> "dismissed"
        })
      }
    })
    visible = showing
    bar.show()
  }

  fun dismiss(id: String) {
    plain.dismiss(id)
    if (pending?.request?.id == id) {
      pending?.promise?.resolve("dismissed")
      pending = null
    }
    visible?.takeIf { it.id == id }?.dismiss?.invoke()
  }

  fun close() {
    plain.close()
    pending?.promise?.resolve("dismissed")
    pending = null
    visible?.dismiss?.invoke()
  }
}
