package ui.thestral.presentation

import android.view.View

internal fun View.keyboardWindowId() = applicationWindowToken?.let { System.identityHashCode(it).toString() }

internal fun View.keyboardWindowMetrics(): Map<String, Any>? {
  val window = keyboardWindowId() ?: return null
  val screen = IntArray(2)
  val local = IntArray(2)
  getLocationOnScreen(screen)
  getLocationInWindow(local)
  val scale = resources.displayMetrics.density
  return mapOf("windowID" to window, "x" to (screen[0] - local[0]) / scale, "y" to (screen[1] - local[1]) / scale)
}
