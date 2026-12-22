package ui.thestral.presentation

import android.app.Activity
import android.content.Context
import android.view.KeyEvent
import android.view.KeyboardShortcutGroup
import android.view.KeyboardShortcutInfo
import android.view.Menu
import android.view.Window
import androidx.core.view.ViewCompat
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

@OptimizedRecord
class KeyboardCommand : Record {
  @Field var id = ""
  @Field var key = ""
  @Field var title = ""
  @Field var enabled = true
  @Field var shift = false
  @Field var focusSearch = false

  val modifiers get() = KeyEvent.META_CTRL_ON or if (shift) KeyEvent.META_SHIFT_ON else 0
  val code get() = when (key.lowercase()) {
    "enter", "return" -> KeyEvent.KEYCODE_ENTER
    "escape" -> KeyEvent.KEYCODE_ESCAPE
    "left", "arrowleft" -> KeyEvent.KEYCODE_DPAD_LEFT
    "right", "arrowright" -> KeyEvent.KEYCODE_DPAD_RIGHT
    "up", "arrowup" -> KeyEvent.KEYCODE_DPAD_UP
    "down", "arrowdown" -> KeyEvent.KEYCODE_DPAD_DOWN
    else -> KeyEvent.keyCodeFromString("KEYCODE_" + key.uppercase())
  }
}

private class KeyboardScopes(private val window: Window, private val original: Window.Callback) :
  Window.Callback by original {
  val scopes = mutableListOf<CommandScopeView>()
  private fun active() = scopes.asReversed().filter { it.isShown && it.isEnabled && it.hasWindowFocus() }

  override fun dispatchKeyShortcutEvent(event: KeyEvent): Boolean {
    if (event.action == KeyEvent.ACTION_DOWN && event.repeatCount == 0) {
      for (scope in active()) if (scope.onKeyShortcut(event.keyCode, event)) return true
    }
    return original.dispatchKeyShortcutEvent(event)
  }

  override fun onProvideKeyboardShortcuts(data: MutableList<KeyboardShortcutGroup>, menu: Menu?, deviceId: Int) {
    original.onProvideKeyboardShortcuts(data, menu, deviceId)
    val commands = active().flatMap { it.commands }.filter { it.enabled && it.code != KeyEvent.KEYCODE_UNKNOWN }
      .distinctBy { it.code to it.modifiers }
    if (commands.isNotEmpty()) {
      val context = window.context
      val group = KeyboardShortcutGroup(context.applicationInfo.loadLabel(context.packageManager))
      commands.forEach { group.addItem(KeyboardShortcutInfo(it.title, it.code, it.modifiers)) }
      data.add(group)
    }
  }

  fun remove(scope: CommandScopeView) {
    scopes.remove(scope)
    if (scopes.isEmpty() && window.callback === this) window.callback = original
  }
}

class CommandScopeView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var commands: List<KeyboardCommand> = emptyList()
  private var binding: KeyboardScopes? = null
  private val onInvoke by EventDispatcher<Map<String, String>>()

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    val window = appContext.currentActivity?.window ?: return
    val callback = window.callback ?: return
    val controller = callback as? KeyboardScopes ?: KeyboardScopes(window, callback).also { window.callback = it }
    controller.scopes.add(this)
    binding = controller
  }

  override fun onDetachedFromWindow() {
    binding?.remove(this)
    binding = null
    super.onDetachedFromWindow()
  }

  override fun onKeyShortcut(keyCode: Int, event: KeyEvent): Boolean {
    val command = commands.firstOrNull {
      it.enabled && keyCode != KeyEvent.KEYCODE_UNKNOWN && keyCode == it.code && event.hasModifiers(it.modifiers)
    } ?: return false
    onInvoke(mapOf("value" to command.id))
    return true
  }
}
