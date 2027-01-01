package ui.thestral.presentation

import android.content.Context
import android.view.View
import android.view.ViewGroup
import android.widget.EditText
import androidx.annotation.Keep
import androidx.core.view.ancestors
import com.facebook.react.uimanager.PointerEvents
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.views.view.ReactViewGroup
import java.lang.ref.WeakReference

/** Fabric's child list belongs to the source even while another slot physically
 * hosts its children. A new target may mount before its predecessor leaves. */
@Keep
class PortalRelayView(context: Context) : ReactViewGroup(context) {
  init {
    // Both ends are layout containers. Only their children participate in hit testing.
    pointerEvents = PointerEvents.BOX_NONE
  }

  private companion object {
    val live = mutableListOf<WeakReference<PortalRelayView>>()
  }
  var portalName: String? = null
  var destination = false
  var passThrough = false
  // The same React surface can span several Dialog windows.
  private val react = (context as? ThemedReactContext)?.reactApplicationContext ?: context
  private val surface = (context as? ThemedReactContext)?.surfaceId
  internal val owned = mutableListOf<View>()
  private var attached = false
  private var waitingFocus: WeakReference<View>? = null
  private var selectionStart = -1
  private var selectionEnd = -1

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    attached = true
    connect()
  }

  override fun onDetachedFromWindow() {
    attached = false
    connect()
    super.onDetachedFromWindow()
  }

  fun connect() {
    val active = attached && portalName != null
    live.removeAll { it.get() == null || (!active && it.get() === this) }
    if (active && live.none { it.get() === this }) live.add(WeakReference(this))
    val endpoints = live.mapNotNull { it.get() }
    if (!active) place(null)
    for (source in endpoints) {
      if (source.destination) continue
      val host = if (source.passThrough) source else endpoints.lastOrNull {
        it.destination && it.portalName == source.portalName && it.surface == source.surface &&
          it.react === source.react
      }
      source.place(host)
    }
  }

  internal fun mount(view: View, index: Int) {
    owned.add(index, view)
    connect()
  }

  internal fun unmount(view: View) {
    owned.remove(view)
    waitingFocus?.get()?.let { focused ->
      if (focused === view || focused.ancestors.any { it === view }) waitingFocus = null
    }
    (view.parent as? ViewGroup)?.removeView(view)
  }

  private fun place(host: PortalRelayView?) {
    for ((index, child) in owned.withIndex()) {
      if (host != null && child.parent === host && host.indexOfChild(child) == index) continue
      child.findFocus()?.let { focused ->
        waitingFocus = WeakReference(focused)
        selectionStart = (focused as? EditText)?.selectionStart ?: -1
        selectionEnd = (focused as? EditText)?.selectionEnd ?: -1
      }
      (child.parent as? ViewGroup)?.removeView(child)
      if (host == null || host === child || host.ancestors.any { it === child }) continue
      host.addView(child, index)
      val focused = waitingFocus?.get() ?: continue
      if (focused !== child && focused.ancestors.none { it === child }) continue
      waitingFocus = null
      if (host.rootView.findFocus() !is EditText) focused.requestFocus()
      if (focused is EditText && selectionStart >= 0 && selectionEnd >= 0) {
        focused.setSelection(selectionStart.coerceAtMost(focused.length()), selectionEnd.coerceAtMost(focused.length()))
      }
    }
  }
}
