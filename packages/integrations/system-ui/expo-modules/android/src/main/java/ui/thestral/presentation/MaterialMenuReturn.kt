package ui.thestral.presentation

import android.os.SystemClock
import android.view.View
import android.view.accessibility.AccessibilityManager
import androidx.core.view.allViews
import com.facebook.react.R
import java.lang.ref.WeakReference
import java.util.WeakHashMap

private fun View.matchesTrigger(anchor: String) =
  getTag(R.id.react_test_id) == anchor || getTag(R.id.view_tag_native_id) == anchor

/** A menu choice may replace its own dialog with a different sheet. Only that
 * next attachment can claim the trigger, while it still belongs to this window. */
internal class MaterialMenuReturn private constructor(
  trigger: View,
  private val anchor: String,
  private val deadline: Long
) : View.OnAttachStateChangeListener {
  private val source = WeakReference(trigger)
  private val token = trigger.windowToken
  private val tag = trigger.id

  private fun matches(view: View) =
    view.windowToken === token && view.id == tag && view.matchesTrigger(anchor)

  private fun clear() {
    source.get()?.removeOnAttachStateChangeListener(this)
    source.clear()
  }

  override fun onViewAttachedToWindow(view: View) = Unit
  override fun onViewDetachedFromWindow(view: View) = clear()

  fun restore() {
    val trigger = source.get() ?: return
    clear()
    if (matches(trigger)) trigger.restoreInputReaderFocus { matches(trigger) }
  }

  companion object {
    // All access runs on the UI thread. Parallel activities never share a return.
    private val pending = WeakHashMap<View, MaterialMenuReturn>()

    fun prepare(decor: View, anchor: String, now: Long = SystemClock.uptimeMillis()) {
      pending.remove(decor)?.clear()
      if (anchor.isBlank() ||
        decor.context.getSystemService(AccessibilityManager::class.java)?.isTouchExplorationEnabled != true) return
      val trigger = decor.allViews.singleOrNull {
        it.matchesTrigger(anchor) && it.isShown && it.isEnabled && it.windowToken != null
      } ?: return
      val interval = decor.resources.getInteger(android.R.integer.config_shortAnimTime).toLong()
      val request = MaterialMenuReturn(trigger, anchor, now + interval)
      pending[decor] = request
      trigger.addOnAttachStateChangeListener(request)
      val owner = WeakReference(decor)
      decor.postDelayed({
        val root = owner.get()
        if (root != null && pending[root] === request) {
          pending.remove(root)
          request.clear()
        }
      }, interval)
    }

    fun claim(decor: View, now: Long = SystemClock.uptimeMillis()): MaterialMenuReturn? {
      val request = pending.remove(decor) ?: return null
      val trigger = request.source.get()
      if (now <= request.deadline && trigger != null && request.matches(trigger)) return request
      request.clear()
      return null
    }
  }
}
