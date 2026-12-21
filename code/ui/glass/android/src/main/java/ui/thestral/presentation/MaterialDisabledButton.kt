package ui.thestral.presentation

import android.content.Context
import android.os.Bundle
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import androidx.annotation.Keep
import com.facebook.react.views.view.ReactViewGroup

/**
 * React's role delegate advertises every button as clickable, even when its
 * disabled state is set. Use the platform class name directly for an inactive
 * control so it stays discoverable without registering a click listener.
 */
@Keep
class MaterialDisabledButton(context: Context) : ReactViewGroup(context) {
  init {
    isEnabled = false
    isClickable = false
    isFocusable = false
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_YES
  }

  override fun getAccessibilityClassName(): CharSequence = Button::class.java.name

  override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
    if (action == AccessibilityNodeInfo.ACTION_CLICK) return false
    return super.performAccessibilityAction(action, arguments)
  }
}
