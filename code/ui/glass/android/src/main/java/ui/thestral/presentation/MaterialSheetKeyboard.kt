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
  private var form: FittingForm? = null

  // TextView can request extra space above the caret after the initial
  // reveal, even though the complete field is already on screen. Only track
  // forms that we moved, and only follow an edit begun at that position.
  private class FittingForm(val editor: EditText, val scroll: ScrollView) {
    val origin = scroll.scrollY
    private val duration = editor.resources.getInteger(android.R.integer.config_shortAnimTime)
    private var editingUntil = 0L
    private val observer = editor.doBeforeTextChanged { _, _, _, _ ->
      editingUntil = if (scroll.scrollY == origin) SystemClock.uptimeMillis() + duration else 0L
    }

    fun interrupted() = !editor.isFocused || !editor.isShown || scroll.scrollY <= 0 || scroll.scrollY > origin ||
      (scroll.scrollY != origin && SystemClock.uptimeMillis() > editingUntil)

    fun detach() = editor.removeTextChangedListener(observer)
  }

  private fun stopFollowing() {
    form?.detach()
    form = null
  }

  fun reset() {
    stopFollowing()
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
      stopFollowing()
      last = available
      pending = available > 0
      publish(available)
    }
    // Fabric applies the new frame asynchronously. A manual scroll or a
    // different focused field ends the original reveal for this viewport.
    val previous = form
    if (!pending) {
      if (previous == null) return
      if (previous.interrupted()) return stopFollowing()
      if (previous.scroll.scrollY == previous.origin) return
    }
    if (content.height <= 0 || content.height > available + PlatformLayout.minimumFittingDimension) return
    pending = false
    val editor = content.findFocus() as? EditText ?: return
    val group = editor.parent as? ViewGroup ?: return
    var ancestor: View? = group
    while (ancestor != null && ancestor !== content && ancestor !is ScrollView) {
      ancestor = ancestor.parent as? View
    }
    val scroll = ancestor as? ScrollView ?: return
    val frame = Rect()
    editor.getDrawingRect(frame)
    scroll.offsetDescendantRectToMyCoords(editor, frame)
    val start = scroll.scrollY + scroll.paddingTop
    val end = scroll.scrollY + scroll.height - scroll.paddingBottom
    if (frame.top < start || frame.bottom > end) {
      editor.getDrawingRect(frame)
      editor.requestRectangleOnScreen(frame, true)
      return
    }
    // Keep the editor and the last action in a short form together when
    // possible. A long form or an existing reading position stays untouched.
    if (previous == null && scroll.scrollY != 0) return
    val action = group.getChildAt(group.childCount - 1) ?: return
    if (action === editor || !action.isShown || !action.isImportantForAccessibility) return
    val editorTop = frame.top
    action.getDrawingRect(frame)
    scroll.offsetDescendantRectToMyCoords(action, frame)
    if (frame.bottom > end && frame.bottom - editorTop <= end - start) {
      val destination = editorTop - scroll.paddingTop
      scroll.scrollTo(scroll.scrollX, destination)
      // End any native caret animation at the corrected position.
      if (previous != null) scroll.smoothScrollTo(scroll.scrollX, destination)
      stopFollowing()
      form = FittingForm(editor, scroll)
    }
  }
}
