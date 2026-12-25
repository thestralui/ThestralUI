package ui.thestral.presentation

import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.accessibility.AccessibilityManager
import android.widget.Toast
import expo.modules.kotlin.Promise

/** Android's notification service displays title-only messages. */
internal val MaterialToast.isPlain: Boolean
  get() = !loading && action.isNullOrBlank() && cancel.isNullOrBlank() && description.isNullOrBlank()

internal class PlainToasts {
  private val active = mutableMapOf<String, Message>()
  private val handler = Handler(Looper.getMainLooper())

  private inner class Message(
    val id: String,
    val toast: Toast,
    val promise: Promise,
    val view: View?
  ) : Runnable, View.OnAttachStateChangeListener {
    private var visible = false
    private var settled = false
    private var cancelled = false

    // A queued toast may never appear. Once visible, only its actual removal
    // can end it, including when accessibility extends its display time.
    override fun run() {
      if (active[id] === this) dismiss(id)
    }

    fun shown() {
      visible = true
      handler.removeCallbacks(this)
    }

    fun cancel() {
      cancelled = true
      toast.cancel()
      // Android sends no hidden callback if cancelled before display.
      if (!visible) hidden()
    }

    fun hidden() {
      if (settled) return
      settled = true
      // A late onToastHidden still settles this promise, never its replacement.
      if (active[id] === this) active.remove(id)
      handler.removeCallbacks(this)
      view?.removeOnAttachStateChangeListener(this)
      promise.resolve(if (visible && !cancelled) "timeout" else "dismissed")
    }

    override fun onViewAttachedToWindow(v: View) = shown()
    override fun onViewDetachedFromWindow(v: View) = hidden()
  }

  @Suppress("DEPRECATION")
  fun show(context: Context, request: MaterialToast, promise: Promise) {
    val short = (request.duration ?: 3500) in 1..2000
    val toast = Toast.makeText(context.applicationContext, request.title,
      if (short) Toast.LENGTH_SHORT else Toast.LENGTH_LONG)
    val longest = if (Build.VERSION.SDK_INT >= 29) {
      context.getSystemService(AccessibilityManager::class.java)
        ?.getRecommendedTimeoutMillis(3500, AccessibilityManager.FLAG_CONTENT_TEXT) ?: 3500
    } else 3500
    // NotificationManager can silently drop requests. Allow for all five
    // package queue slots, including animations, before cancelling a no-show.
    val queueTimeout = 5 * (longest + 1000L)
    enqueue(request.id, toast, promise, queueTimeout, if (Build.VERSION.SDK_INT < 30) toast.view else null)
  }

  fun enqueue(id: String, toast: Toast, promise: Promise, queueTimeout: Long, legacyView: View?) {
    dismiss(id)
    val message = Message(id, toast, promise, legacyView)
    active[id] = message
    handler.postDelayed(message, queueTimeout)
    if (legacyView != null) {
      // Before API 30 Android attaches the app's own Toast view to a window.
      legacyView.addOnAttachStateChangeListener(message)
    } else if (Build.VERSION.SDK_INT >= 30) {
      toast.addCallback(object : Toast.Callback() {
        override fun onToastShown() = message.shown()
        override fun onToastHidden() = message.hidden()
      })
    }
    toast.show()
  }

  fun dismiss(id: String) {
    active.remove(id)?.cancel()
  }

  fun close() = active.keys.toList().forEach(::dismiss)
}
