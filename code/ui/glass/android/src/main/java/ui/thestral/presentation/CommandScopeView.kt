package ui.thestral.presentation

import android.app.Dialog
import android.content.Context
import android.view.KeyEvent
import android.view.KeyboardShortcutGroup
import android.view.KeyboardShortcutInfo
import android.view.Menu
import android.view.View
import android.view.Window
import androidx.lifecycle.findViewTreeLifecycleOwner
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

  val modifiers get() = if (code == KeyEvent.KEYCODE_ESCAPE) 0
    else KeyEvent.META_CTRL_ON or if (shift) KeyEvent.META_SHIFT_ON else 0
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

internal class KeyboardScope(
  val view: View,
  val commands: () -> List<KeyboardCommand>,
  private val invoke: (String) -> Unit
) {
  private var binding: KeyboardScopes? = null

  fun attach(activityWindow: Window?) {
    // React Native Modal and Material sheets have their own Window.Callback.
    // Only the window containing this scope may consume its keystrokes.
    val root = view.rootView
    val window = (root.findViewTreeLifecycleOwner() as? Dialog)?.window ?: activityWindow ?: return
    if (window.decorView !== root) return
    val original = window.callback ?: return
    val controller = original as? KeyboardScopes ?: KeyboardScopes(window, original).also { window.callback = it }
    controller.scopes.add(this)
    binding = controller
  }

  fun detach() {
    binding?.remove(this)
    binding = null
  }

  fun handle(event: KeyEvent): Boolean {
    val command = commands().firstOrNull {
      it.enabled && event.keyCode != KeyEvent.KEYCODE_UNKNOWN && event.keyCode == it.code && event.hasModifiers(it.modifiers)
    } ?: return false
    invoke(command.id)
    return true
  }
}

private class KeyboardScopes(private val window: Window, private val original: Window.Callback) :
  Window.Callback by original {
  val scopes = mutableListOf<KeyboardScope>()
  private fun active() = scopes.asReversed().filter {
    it.view.isShown && it.view.isEnabled && it.view.hasWindowFocus()
  }

  private var handlingEscape = false

  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    if (event.keyCode == KeyEvent.KEYCODE_ESCAPE) {
      if (event.action == KeyEvent.ACTION_UP && handlingEscape) {
        handlingEscape = false
        return true
      }
      if (event.action == KeyEvent.ACTION_DOWN) {
        if (event.repeatCount == 0) {
          handlingEscape = event.hasNoModifiers() && active().any { it.handle(event) }
        }
        if (handlingEscape) return true
      }
    }
    return original.dispatchKeyEvent(event)
  }

  override fun dispatchKeyShortcutEvent(event: KeyEvent): Boolean {
    if (event.keyCode != KeyEvent.KEYCODE_ESCAPE && event.action == KeyEvent.ACTION_DOWN && event.repeatCount == 0) {
      for (scope in active()) if (scope.handle(event)) return true
    }
    return original.dispatchKeyShortcutEvent(event)
  }

  override fun onProvideKeyboardShortcuts(data: MutableList<KeyboardShortcutGroup>, menu: Menu?, deviceId: Int) {
    original.onProvideKeyboardShortcuts(data, menu, deviceId)
    val commands = active().flatMap { it.commands() }.filter { it.enabled && it.code != KeyEvent.KEYCODE_UNKNOWN }
      .distinctBy { it.code to it.modifiers }
    if (commands.isNotEmpty()) {
      val context = window.context
      val group = KeyboardShortcutGroup(context.applicationInfo.loadLabel(context.packageManager))
      commands.forEach { group.addItem(KeyboardShortcutInfo(it.title, it.code, it.modifiers)) }
      data.add(group)
    }
  }

  fun remove(scope: KeyboardScope) {
    scopes.remove(scope)
    if (scopes.isEmpty() && window.callback === this) window.callback = original
  }
}

class CommandScopeView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var commands: List<KeyboardCommand> = emptyList()
  private val onInvoke by EventDispatcher<Map<String, String>>()
  private val scope = KeyboardScope(this, { commands }) { onInvoke(mapOf("value" to it)) }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    scope.attach(appContext.currentActivity?.window)
  }

  override fun onDetachedFromWindow() {
    scope.detach()
    super.onDetachedFromWindow()
  }

  override fun onKeyShortcut(keyCode: Int, event: KeyEvent): Boolean =
    keyCode != KeyEvent.KEYCODE_ESCAPE && scope.handle(event)
}
