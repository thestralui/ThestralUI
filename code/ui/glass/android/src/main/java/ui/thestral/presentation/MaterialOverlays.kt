package ui.thestral.presentation

import android.app.Activity
import android.content.Context
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.widget.TooltipCompat
import androidx.core.view.children
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import com.facebook.react.bridge.ReactContext
import com.facebook.react.uimanager.JSTouchDispatcher
import com.facebook.react.uimanager.RootView
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.views.view.ReactViewGroup
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.snackbar.Snackbar
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.Promise
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

class MaterialTooltipView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var text: String? = null
    set(value) {
      field = value
      TooltipCompat.setTooltipText(getChildAt(0) ?: this, value)
    }

  override fun onViewAdded(child: View) {
    super.onViewAdded(child)
    TooltipCompat.setTooltipText(child, text)
  }
}

/** The dialog is a separate Android window. Its content must dispatch into
 * the same Fabric surface as the owner even while the activity is obscured. */
internal class DialogContent(private val react: ReactContext) : ReactViewGroup(react), RootView {
  private val touches = JSTouchDispatcher(this)
  private val dispatcher get() = UIManagerHelper.getEventDispatcherForReactTag(react, id)
  private val changed = OnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> requestLayout() }

  override fun onViewAdded(child: View) {
    super.onViewAdded(child)
    child.addOnLayoutChangeListener(changed)
    requestLayout()
  }

  override fun onViewRemoved(child: View) {
    child.removeOnLayoutChangeListener(changed)
    super.onViewRemoved(child)
    requestLayout()
  }

  override fun requestLayout() {
    // ReactViewGroup ignores requestLayout because Yoga owns its descendants.
    // The parent AlertDialog still needs the measured content size.
    parent?.requestLayout()
    forceLayout()
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val width = children.maxOfOrNull { it.right } ?: 0
    val height = children.maxOfOrNull { it.bottom } ?: 0
    setMeasuredDimension(resolveSize(width, widthMeasureSpec), resolveSize(height, heightMeasureSpec))
  }

  override fun onInterceptTouchEvent(event: MotionEvent): Boolean {
    dispatcher?.let { touches.handleTouchEvent(event, it, react) }
    return super.onInterceptTouchEvent(event)
  }

  override fun onTouchEvent(event: MotionEvent): Boolean {
    dispatcher?.let { touches.handleTouchEvent(event, it, react) }
    return true
  }

  @OptIn(com.facebook.react.common.annotations.UnstableReactNativeAPI::class)
  override fun onChildStartedNativeGesture(childView: View?, ev: MotionEvent) {
    dispatcher?.let { touches.onChildStartedNativeGesture(ev, it, react) }
  }

  override fun onChildEndedNativeGesture(childView: View, ev: MotionEvent) {
    dispatcher?.let { touches.onChildEndedNativeGesture(ev, it) }
  }

  override fun handleException(t: Throwable) {
    react.handleException(RuntimeException(t))
  }
}

class MaterialDialogView(context: Context, appContext: AppContext) :
  ExpoView(context, appContext), DefaultLifecycleObserver {
  internal val content = DialogContent(context as ReactContext)
  private val onRequestClose by EventDispatcher<Map<String, String>>()
  private val onDismiss by EventDispatcher<Map<String, String>>()
  private val onViewport by EventDispatcher<Map<String, Double>>()
  private var dialog: AlertDialog? = null
  private var binding: LifecycleOwner? = null
  private var appearance: Boolean? = null
  var dark = resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK ==
    android.content.res.Configuration.UI_MODE_NIGHT_YES
  var open = true
  var cancelable = true
  var dismissOnTouchOutside = true

  init {
    content.addOnLayoutChangeListener { _, l, t, r, b, oldL, oldT, oldR, oldB ->
      if (r - l != oldR - oldL || b - t != oldB - oldT) {
        val density = resources.displayMetrics.density.toDouble()
        onViewport(mapOf("width" to (r - l) / density, "height" to (b - t) / density))
      }
    }
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    content.id = id
    binding = appContext.currentActivity as? LifecycleOwner
    binding?.lifecycle?.addObserver(this)
    update()
  }

  fun update() {
    if (!isAttachedToWindow) return
    if (!open) {
      dialog?.dismiss()
      return
    }
    val activity = appContext.currentActivity ?: return
    if (activity.isDestroyed || activity.isFinishing) return
    if (appearance != dark) dispose()
    appearance = dark
    val window = dialog ?: MaterialAlertDialogBuilder(activity.materialTheme(dark))
      .setView(content).create().also { host ->
        dialog = host
        host.setOnCancelListener { if (dialog === host) onRequestClose(emptyMap()) }
        host.setOnDismissListener {
          if (dialog === host) {
            dialog = null
            (content.parent as? ViewGroup)?.removeView(content)
            onDismiss(emptyMap())
          }
        }
      }
    window.setCancelable(cancelable)
    window.setCanceledOnTouchOutside(cancelable && dismissOnTouchOutside)
    if (!window.isShowing) window.show()
  }

  private fun dispose() {
    val previous = dialog
    dialog = null
    previous?.dismiss()
    (content.parent as? ViewGroup)?.removeView(content)
  }

  override fun onDestroy(owner: LifecycleOwner) = dispose()

  override fun onDetachedFromWindow() {
    binding?.lifecycle?.removeObserver(this)
    binding = null
    dispose()
    super.onDetachedFromWindow()
  }
}

@OptimizedRecord
class MaterialToast : Record {
  @Field var id = ""
  @Field var title = ""
  @Field var description: String? = null
  @Field var duration: Int? = null
  @Field var action: String? = null
}

internal class MaterialMessages {
  private val shown = mutableMapOf<String, Snackbar>()

  fun show(activity: Activity?, request: MaterialToast, promise: Promise) {
    if (activity == null || activity.isFinishing || activity.isDestroyed) {
      promise.reject("E_ACTIVITY", "A visible activity is required to show a message.", null)
      return
    }
    val text = listOfNotNull(request.title, request.description).filter { it.isNotBlank() }.joinToString("\n")
    val host = activity.findViewById<View>(android.R.id.content)
    val bar = Snackbar.make(activity.materialTheme(), host, text, request.duration ?: Snackbar.LENGTH_LONG)
    var action = false
    request.action?.let { label -> bar.setAction(label) { action = true } }
    bar.addCallback(object : Snackbar.Callback() {
      override fun onDismissed(snackbar: Snackbar, event: Int) {
        if (shown[request.id] === bar) shown.remove(request.id)
        promise.resolve(if (action) "action" else "dismissed")
      }
    })
    shown.put(request.id, bar)?.dismiss()
    bar.show()
  }

  fun dismiss(id: String) { shown.remove(id)?.dismiss() }

  fun close() {
    shown.values.toList().forEach { it.dismiss() }
    shown.clear()
  }
}
