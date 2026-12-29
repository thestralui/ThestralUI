package ui.thestral.presentation

import android.graphics.Rect
import android.os.SystemClock
import android.view.View
import android.view.ViewGroup
import android.widget.EditText
import android.widget.ScrollView
import androidx.core.widget.doBeforeTextChanged

/**
 * The standalone Screens dialog is edge-to-edge even when the activity resizes.
 * Measure from the React content itself. This accounts for a translated sheet,
 * its status inset and grabber without charging for any of them a second time.
 */
internal class MaterialSheetKeyboard(private val publish: (Int) -> Unit) {
  private val position = IntArray(2)
  private var last = PlatformLayout.zero
  private var pending = false
  fun reset() {
    last = PlatformLayout.zero
    pending = false
  }

  fun update(content: ViewGroup, imeInset: Int) {
    val available = if (imeInset > 0) {
      content.getLocationInWindow(position)
      val space = content.rootView.height - imeInset - position[1]
      // A transitioning sheet can briefly lie entirely under the keyboard.
      if (space <= 0) return
      space
    } else PlatformLayout.zero
    applyViewport(content, available)
  }

  internal fun applyViewport(content: ViewGroup, available: Int) {
    if (last != available) {
        last = available
      pending = available > 0
      publish(available)
    }
    // Fabric applies the new viewport asynchronously. Ask Android to reveal
    // the focused editor once, without aligning an unrelated trailing action.
    if (!pending || content.height <= 0 || content.height > available + PlatformLayout.minimumFittingDimension) return
    pending = false
    val editor = content.findFocus() as? EditText ?: return
    val bounds = Rect()
    editor.getDrawingRect(bounds)
    editor.requestRectangleOnScreen(bounds, true)
  }
}
