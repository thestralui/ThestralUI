package ui.thestral.presentation

import android.view.KeyEvent

internal fun KeyEvent.inputHardwareKey(): Map<String, Any>? {
  if (action != KeyEvent.ACTION_DOWN) return null
  val key = when (keyCode) {
    KeyEvent.KEYCODE_DPAD_LEFT -> "ArrowLeft"
    KeyEvent.KEYCODE_DPAD_RIGHT -> "ArrowRight"
    KeyEvent.KEYCODE_DPAD_UP -> "ArrowUp"
    KeyEvent.KEYCODE_DPAD_DOWN -> "ArrowDown"
    KeyEvent.KEYCODE_MOVE_HOME -> "Home"
    KeyEvent.KEYCODE_MOVE_END -> "End"
    KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER, KeyEvent.KEYCODE_DPAD_CENTER -> "Enter"
    KeyEvent.KEYCODE_ESCAPE -> "Escape"
    KeyEvent.KEYCODE_TAB -> "Tab"
    KeyEvent.KEYCODE_DEL -> "Backspace"
    KeyEvent.KEYCODE_FORWARD_DEL -> "Delete"
    KeyEvent.KEYCODE_CTRL_LEFT, KeyEvent.KEYCODE_CTRL_RIGHT -> "Control"
    KeyEvent.KEYCODE_META_LEFT, KeyEvent.KEYCODE_META_RIGHT -> "Meta"
    KeyEvent.KEYCODE_SHIFT_LEFT, KeyEvent.KEYCODE_SHIFT_RIGHT -> "Shift"
    KeyEvent.KEYCODE_ALT_LEFT, KeyEvent.KEYCODE_ALT_RIGHT -> "Alt"
    else -> {
      val point = unicodeChar.takeUnless { Character.isISOControl(it) } ?: getUnicodeChar(0)
      if (point > 0 && Character.isValidCodePoint(point)) String(Character.toChars(point)) else "Unidentified"
    }
  }
  val code = when (keyCode) {
    in KeyEvent.KEYCODE_A..KeyEvent.KEYCODE_Z -> "Key" + ('A' + (keyCode - KeyEvent.KEYCODE_A))
    in KeyEvent.KEYCODE_0..KeyEvent.KEYCODE_9 -> "Digit" + (keyCode - KeyEvent.KEYCODE_0)
    KeyEvent.KEYCODE_SPACE -> "Space"
    else -> key
  }
  return mapOf("key" to key, "code" to code, "shiftKey" to isShiftPressed, "altKey" to isAltPressed,
    "metaKey" to isMetaPressed, "ctrlKey" to isCtrlPressed, "repeat" to (repeatCount > 0))
}
