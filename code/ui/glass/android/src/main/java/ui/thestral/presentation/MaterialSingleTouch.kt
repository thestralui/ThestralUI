package ui.thestral.presentation

import android.app.Activity
import android.app.Dialog
import android.view.MotionEvent
import android.view.View
import android.view.Window
import androidx.lifecycle.findViewTreeLifecycleOwner

// Cancel before Android can split a gesture among children. A later UP,
// even after the second finger leaves, cannot activate the original target.
internal class MaterialSingleTouch(private val fieldsOnly: Boolean = false, control: View? = null) :
  View.OnAttachStateChangeListener {
  private var contacts: WindowContacts? = null

  init {
    control?.addOnAttachStateChangeListener(this)
  }

  override fun onViewAttachedToWindow(view: View) {
    val window = when (val host = view.rootView.findViewTreeLifecycleOwner()) {
      is Activity -> host.window
      is Dialog -> host.window
      else -> null
    } ?: return
    val callback = window.callback ?: return
    val observer = callback as? WindowContacts ?: WindowContacts(window, callback).also { window.callback = it }
    observer.users++
    contacts = observer
  }

  override fun onViewDetachedFromWindow(view: View) {
    contacts?.release()
    contacts = null
  }

  private var active = !fieldsOnly
  fun protectField() { active = true }

  // A second contact outside a control can be split off by a parent.
  // Protect just this press at every enclosing pane. Map pinches and
  // seat zooms that start elsewhere keep normal multi-touch.
  inline fun dispatchControl(view: View, event: MotionEvent, send: (MotionEvent) -> Boolean): Boolean {
    // A sibling pane may own the first pointer. Android then presents the
    // second one as a new DOWN, even with the same timestamp. Consume just
    // this split press without assigning meaning to arbitrary pointer IDs.
    if (event.actionMasked == MotionEvent.ACTION_DOWN && contacts?.multiple == true) {
      cancelled = true
      return true
    }
    val handled = dispatch(event, send)
    if (handled && event.actionMasked == MotionEvent.ACTION_DOWN) {
      contacts?.touches?.protectField()
      var ancestor = view.parent
      while (ancestor != null) {
        when (ancestor) {
          is MaterialFocusRegion -> ancestor.inputTouches.protectField()
          is MaterialSheetFrame -> ancestor.inputTouches.protectField()
        }
        ancestor = ancestor.parent
      }
    }
    return handled
  }

  private var cancelled = false

  inline fun dispatch(event: MotionEvent, send: (MotionEvent) -> Boolean): Boolean {
    if (event.actionMasked == MotionEvent.ACTION_DOWN) {
      cancelled = false
      active = !fieldsOnly
    }
    if (!active) return send(event)
    if (cancelled) return true
    if (event.pointerCount == 1) return send(event)
    cancelled = true
    val cancel = MotionEvent.obtainNoHistory(event)
    try {
      cancel.action = MotionEvent.ACTION_CANCEL
      send(cancel)
    } finally {
      cancel.recycle()
    }
    return true
  }
}

// Observe the unsplit event only during its synchronous dispatch. Leave
// multi-touch outside single-action controls to the original window.
internal class WindowContacts(private val window: Window, private val original: Window.Callback) :
  Window.Callback by original {
  val touches = MaterialSingleTouch(fieldsOnly = true)
  var users = 0
  var multiple = false
    private set

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    val previous = multiple
    multiple = event.pointerCount > 1
    return try {
      touches.dispatch(event) { original.dispatchTouchEvent(it) }
    } finally {
      multiple = previous
    }
  }

  fun release() {
    if (--users == 0 && window.callback === this) window.callback = original
  }
}

private class DialogTouches(private val original: Window.Callback) : Window.Callback by original {
  private val touches = MaterialSingleTouch()

  override fun dispatchTouchEvent(event: MotionEvent): Boolean =
    touches.dispatch(event) { original.dispatchTouchEvent(it) }
}

internal fun Window.guardSingleTouch() {
  val original = callback ?: return
  if (original !is DialogTouches) callback = DialogTouches(original)
}
