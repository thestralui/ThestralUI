package ui.thestral.presentation

import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import androidx.appcompat.app.AlertDialog

/** Keep each gesture local to the control that owns it. Never intercept another
 * pane's stream or install a callback on the activity or dialog window. */
internal class MaterialSingleTouch(private val control: View) {
  private var cancelled = false

  inline fun dispatchControl(view: View, event: MotionEvent, send: (MotionEvent) -> Boolean): Boolean {
    check(view === control)
    if (event.actionMasked == MotionEvent.ACTION_DOWN) cancelled = false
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

/** Only the action bar shares one approval. Fields and the rest of the dialog
 * retain normal platform touch splitting and accessibility gestures. */
internal fun AlertDialog.guardActionButtons() {
  for (id in listOf(AlertDialog.BUTTON_NEGATIVE, AlertDialog.BUTTON_NEUTRAL, AlertDialog.BUTTON_POSITIVE)) {
    val button = getButton(id) ?: continue
    (button.parent as? ViewGroup)?.isMotionEventSplittingEnabled = false
    val touch = MaterialSingleTouch(button)
    button.setOnTouchListener { view, event ->
      touch.dispatchControl(view, event) { contact ->
        if (event === contact) false else view.onTouchEvent(contact)
      }
    }
  }
}
