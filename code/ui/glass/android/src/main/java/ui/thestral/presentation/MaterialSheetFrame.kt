package ui.thestral.presentation

import android.content.Context
import android.os.Build
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityEvent
import android.widget.ScrollView
import androidx.annotation.Keep
import androidx.core.widget.NestedScrollView
import com.facebook.react.views.view.ReactViewGroup
import com.google.android.material.R

// React clips a scroll pane's canvas, but its parent leaves child clipping
// off. Android checks that parent flag when computing reader visibility.
// Keep each pane's offscreen rows mounted for Show on screen, without
// reporting them as visible behind a fixed heading or action bar.
@Keep
open class MaterialSectionViewport(context: Context) : ReactViewGroup(context) {
  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    clipChildren = true
  }
}

/**
 * Material tracks only one nested scrolling child. A sheet can have independent
 * scrollers, such as a section rail and its options. If the touched pane can
 * scroll back, let it keep this gesture, including the first move past slop.
 */
@Keep
class MaterialSheetFrame(context: Context) : ReactViewGroup(context) {
  // With animations disabled, the appearance event can precede the
  // window buffer. Wait for the fitted frame to reach the compositor.
  private var entry: Runnable? = null
  private var scheduled = false

  internal fun beginEntry(ready: () -> Unit) {
    cancelEntry()
    entry = object : Runnable {
      override fun run() {
        if (entry !== this) return
        entry = null
        // The wrapper hides its descendants during entry. A settled native
        // frame can arrive before React applies the appearance event.
        if (importantForAccessibility == IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS) {
          importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_AUTO
        }
        ready()
        sendAccessibilityEvent(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
      }
    }
  }

  internal fun commitEntry() {
    val callback = entry ?: return
    if (scheduled) return
    scheduled = true
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && isHardwareAccelerated) {
      viewTreeObserver.registerFrameCommitCallback(callback)
    } else {
      postOnAnimation(callback)
    }
  }

  // A late appearance event can follow the committed native slide. Only
  // reuse that frame when there is no detent or keyboard work to replay.
  internal fun needsAppearanceFrame(singleExpanded: Boolean, needsViewport: Boolean): Boolean =
    !scheduled || entry != null || !singleExpanded || needsViewport

  internal fun cancelEntry() {
    val callback = entry
    entry = null
    scheduled = false
    if (callback == null) return
    removeCallbacks(callback)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && viewTreeObserver.isAlive) {
      viewTreeObserver.unregisterFrameCommitCallback(callback)
    }
  }

  internal val readerContentVisible: Boolean
    get() = entry == null && importantForAccessibility != IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS

  // The dialog also walks visible children to collect window event text.
  // That walk bypasses addChildrenForAccessibility and can announce an
  // entire editor before it lands. Leave the native pane title intact.
  override fun dispatchPopulateAccessibilityEvent(event: AccessibilityEvent): Boolean {
    if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED && !readerContentVisible) return false
    return super.dispatchPopulateAccessibilityEvent(event)
  }

  // Readers that include unimportant views can otherwise reach actions
  // before the first window frame, while the panel is still translating.
  override fun addChildrenForAccessibility(outChildren: ArrayList<View>) {
    if (readerContentVisible) super.addChildrenForAccessibility(outChildren)
  }

  override fun onRequestSendAccessibilityEvent(child: View, event: AccessibilityEvent): Boolean =
    readerContentVisible && super.onRequestSendAccessibilityEvent(child, event)

  private var scrolling: View? = null
  private var reserved: android.view.ViewParent? = null

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    val handled = super.dispatchTouchEvent(event)
    if (handled && event.actionMasked == MotionEvent.ACTION_DOWN) {
      scrolling = scrolledPaneAt(this, event.x, event.y)
      if (scrolling == null) return handled
      // Screens' React root swallows requestDisallowInterceptTouchEvent so
      // it can keep dispatching JS events. Ask the native sheet directly.
      // Android resets the request on UP, CANCEL or the next DOWN.
      var ancestor = parent as? View
      while (ancestor != null && ancestor.id != R.id.design_bottom_sheet) {
        ancestor = ancestor.parent as? View
      }
      reserved = ancestor?.parent
      reserved?.requestDisallowInterceptTouchEvent(true)
    } else if (scrolling != null && (event.actionMasked == MotionEvent.ACTION_UP ||
        event.actionMasked == MotionEvent.ACTION_CANCEL || scrolling?.canScrollVertically(-1) != true)) {
      reserved?.requestDisallowInterceptTouchEvent(false)
      reserved = null
      scrolling = null
    }
    return handled
  }

  private fun scrolledPaneAt(group: ViewGroup, x: Float, y: Float): View? {
    for (index in group.childCount - 1 downTo 0) {
      val child = group.getChildAt(index) as? ViewGroup ?: continue
      if (child.visibility != VISIBLE || child.alpha == 0f) continue
      val localX = x + group.scrollX - child.x
      val localY = y + group.scrollY - child.y
      if (localX < 0 || localX >= child.width || localY < 0 || localY >= child.height) continue
      if ((child is ScrollView || child is NestedScrollView) && child.canScrollVertically(-1)) {
        return child
      }
      scrolledPaneAt(child, localX, localY)?.let { return it }
    }
    return null
  }
}
