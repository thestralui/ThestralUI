package ui.thestral.presentation

import android.content.Context
import android.view.KeyEvent
import android.view.View
import android.widget.EditText
import androidx.core.view.ViewCompat
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

class ThestralRichTextModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ThestralRichText")
    View(RichTextView::class) {
      Events("onShortcut")
      Prop("editable") { view: RichTextView, editable: Boolean -> view.editable = editable }
      GroupView<RichTextView> {}
    }
  }
}

class RichTextView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var editable = false
  private val onShortcut by EventDispatcher<Map<String, String>>()

  override fun onViewAdded(child: View) {
    super.onViewAdded(child)
    if (child !is EditText) return
    // The editor normally parses clipboard HTML and fetches inline images
    // before its first change event. Consume the clip here, including drops
    // and IME content. Never resolve a URI or retain spans from the sender.
    ViewCompat.setOnReceiveContentListener(child, arrayOf("text/*", "image/*")) { _, content ->
      if (editable && child.isEnabled) {
        val clip = content.clip
        val plain = (0 until clip.itemCount).mapNotNull { clip.getItemAt(it).text?.toString() }
          .joinToString("\n")
        val text = child.text
        if (text != null && plain.isNotEmpty()) {
          val start = minOf(child.selectionStart, child.selectionEnd).coerceIn(0, text.length)
          val end = maxOf(child.selectionStart, child.selectionEnd).coerceIn(start, text.length)
          text.replace(start, end, plain)
        }
      }
      null
    }
  }

  override fun onViewRemoved(child: View) {
    if (child is EditText) ViewCompat.setOnReceiveContentListener(child, null, null)
    super.onViewRemoved(child)
  }

  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    val command = if (editable && hasFocus() && event.isCtrlPressed && !event.isMetaPressed)
      shortcut(event) else null
    if (command == null) return super.dispatchKeyEvent(event)
    if (event.action == KeyEvent.ACTION_DOWN && event.repeatCount == 0) {
      onShortcut(mapOf("command" to command))
    }
    return true
  }

  private fun shortcut(event: KeyEvent): String? {
    val code = event.keyCode
    if (event.isAltPressed) {
      return if (!event.isShiftPressed && code in KeyEvent.KEYCODE_1..KeyEvent.KEYCODE_6)
        "h${code - KeyEvent.KEYCODE_0}" else null
    }
    if (event.isShiftPressed) return when (code) {
      KeyEvent.KEYCODE_X -> "strike"
      KeyEvent.KEYCODE_C -> "code"
      KeyEvent.KEYCODE_7 -> "orderedList"
      KeyEvent.KEYCODE_8 -> "unorderedList"
      KeyEvent.KEYCODE_PERIOD -> "blockquote"
      KeyEvent.KEYCODE_Z -> "redo"
      else -> null
    }
    return when (code) {
      KeyEvent.KEYCODE_B -> "bold"
      KeyEvent.KEYCODE_I -> "italic"
      KeyEvent.KEYCODE_U -> "underline"
      KeyEvent.KEYCODE_K -> "link"
      KeyEvent.KEYCODE_Z -> "undo"
      KeyEvent.KEYCODE_Y -> "redo"
      else -> null
    }
  }
}
