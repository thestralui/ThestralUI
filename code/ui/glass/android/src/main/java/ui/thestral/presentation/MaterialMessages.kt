package ui.thestral.presentation

import android.app.Activity
import android.view.View
import com.google.android.material.snackbar.Snackbar
import expo.modules.kotlin.Promise

internal class MaterialMessages {
  private val plain = PlainToasts()
  private class Notice(val request: MaterialToast, val promise: Promise, val activity: Activity)
  private var visible: Pair<String, Snackbar>? = null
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
    if (current == null) presentNext() else current.second.dismiss()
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
    val text = listOfNotNull(request.title, request.description).filter { it.isNotBlank() }.joinToString("\n")
    val decor = if (focused.isAttachedToWindow && focused.isShown) focused else root
    val host = decor.findViewById<View>(android.R.id.content) ?: decor
    val bar = Snackbar.make(activity.materialTheme(), host, text, request.duration ?: Snackbar.LENGTH_LONG)
    // The tablet Snackbar style defaults to a single line even when we
    // explicitly put the description on its own line.
    if (!request.description.isNullOrBlank()) bar.setTextMaxLines(2)
    var action = false
    request.action?.let { label -> bar.setAction(label) { action = true } }
    bar.addCallback(object : Snackbar.Callback() {
      override fun onDismissed(snackbar: Snackbar, event: Int) {
        if (visible?.second !== snackbar) return
        visible = null
        next.promise.resolve(if (action) "action" else "dismissed")
        presentNext()
      }
    })
    visible = request.id to bar
    bar.show()
  }

  fun dismiss(id: String) {
    plain.dismiss(id)
    if (pending?.request?.id == id) {
      pending?.promise?.resolve("dismissed")
      pending = null
    }
    if (visible?.first == id) visible?.second?.dismiss()
  }

  fun close() {
    plain.close()
    pending?.promise?.resolve("dismissed")
    pending = null
    visible?.second?.dismiss()
  }
}
