package ui.thestral.presentation

import android.graphics.Rect
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction.ACTION_SHOW_ON_SCREEN
import android.widget.HorizontalScrollView
import android.widget.TextView
import androidx.core.view.AccessibilityDelegateCompat
import androidx.core.view.OneShotPreDrawListener
import androidx.core.view.ViewCompat
import androidx.core.view.ancestors
import com.facebook.react.uimanager.ReactAccessibilityDelegate.AccessibilityRole

private fun readerTabSibling(view: View): View? {
  val row = view.parent as? ViewGroup ?: return null
  for (index in 0 until row.childCount) {
    val sibling = row.getChildAt(index)
    if (sibling !== view && sibling.isAccessibilityFocused &&
      AccessibilityRole.fromViewTag(sibling) == AccessibilityRole.TAB) return sibling
  }
  return null
}

// A route change can leave the reader on another tab in the persistent bar.
// Fabric can deliver a command before the native selection has committed.
// Wait for that draw only if the same tab still owns the reader cursor.
internal fun scheduleTabFocus(view: View) {
  val previous = readerTabSibling(view) ?: return
  if (focusSelectedTab(view) || !view.isAttachedToWindow) return
  OneShotPreDrawListener.add(view) {
    if (readerTabSibling(view) === previous) focusSelectedTab(view)
  }
  view.postInvalidateOnAnimation()
}

internal fun focusSelectedTab(view: View): Boolean {
  if (!view.isSelected || !view.isEnabled || view.isAccessibilityFocused ||
    !view.isImportantForAccessibility || !view.isShown || !view.hasWindowFocus() ||
    AccessibilityRole.fromViewTag(view) != AccessibilityRole.TAB || !view.getGlobalVisibleRect(Rect())) return false
  val sibling = readerTabSibling(view) ?: return false
  return !sibling.isSelected && requestReaderFocus(view)
}

internal fun setTabReadingOrder(view: View, rtl: Boolean) =
  setReadingOrder(view, rtl, AccessibilityRole.TAB)

internal fun setRailReadingOrder(view: View, rtl: Boolean) =
  setReadingOrder(view, rtl, AccessibilityRole.BUTTON)

// Android forwards a descendant's event through its immediate branch.
// Keep independent controls even when a layout wrapper holds them.
private fun View.hasTabAction(): Boolean {
  if (isClickable || isLongClickable || isContextClickable || isAccessibilityFocused ||
    this is MaterialPageControl || (isFocusable && this !is TextView) ||
    (this is TextView && isTextSelectable)) return true
  if (this is ViewGroup) {
    for (index in 0 until childCount) if (getChildAt(index).hasTabAction()) return true
  }
  return false
}

// Android normally reveals just the tab's rectangle, flush against the
// viewport. A one-tab page needs its gutters too, or a sliver of the
// preceding action remains reachable by the reader. Only expand explicit
// reveal requests. Free drags and the currently selected tab stay independent.
private class TabPageReveal(original: View.AccessibilityDelegate) : AccessibilityDelegateCompat(original) {
  override fun onRequestSendAccessibilityEvent(host: ViewGroup, child: View, event: AccessibilityEvent): Boolean {
    if (!super.onRequestSendAccessibilityEvent(host, child, event)) return false
    // setSelected propagates to the label and decoration first. The tab
    // sends its own labelled event directly to its parent afterwards.
    return event.eventType != AccessibilityEvent.TYPE_VIEW_SELECTED ||
      !host.isSelected || !child.isSelected ||
      AccessibilityRole.fromViewTag(host) != AccessibilityRole.TAB || child.hasTabAction()
  }

  override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
    if (action == ACTION_SHOW_ON_SCREEN.id && host.width > 0 &&
      AccessibilityRole.fromViewTag(host) == AccessibilityRole.TAB) {
      val strip = host.ancestors.filterIsInstance<HorizontalScrollView>().firstOrNull()
      if (strip != null) {
        val spare = strip.width - strip.paddingLeft - strip.paddingRight - host.width
        if (spare > 0 && spare < PlatformLayout.minimumHitTarget * host.resources.displayMetrics.density) {
          val frame = Rect()
          host.getDrawingRect(frame)
          frame.left -= spare / 2
          frame.right += spare - spare / 2
          if (host.requestRectangleOnScreen(frame, true)) return true
        }
      }
    }
    return super.performAccessibilityAction(host, action, args)
  }
}

private fun View.installTabPageReveal() {
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q ||
    ViewCompat.getAccessibilityDelegate(this) is TabPageReveal) return
  ViewCompat.setAccessibilityDelegate(this, TabPageReveal(accessibilityDelegate ?: View.AccessibilityDelegate()))
}

// Fabric can attach a cell or replace its delegate without triggering an
// Android layout. Check the mounted branches before a visible frame too.
// Never follow the contents of a tab or enter a nested scroller.
private class TabObserver(private val strip: HorizontalScrollView) :
  ViewTreeObserver.OnGlobalLayoutListener, ViewTreeObserver.OnPreDrawListener,
  View.OnAttachStateChangeListener {
  private var observer: ViewTreeObserver? = null

  init {
    strip.setTag(R.id.thestral_tab_observer, this)
    strip.addOnAttachStateChangeListener(this)
    if (strip.isAttachedToWindow) onViewAttachedToWindow(strip)
  }

  override fun onViewAttachedToWindow(view: View) {
    observer = strip.viewTreeObserver.also {
      it.addOnGlobalLayoutListener(this)
      it.addOnPreDrawListener(this)
    }
  }

  override fun onViewDetachedFromWindow(view: View) = remove()

  fun remove() {
    observer?.takeIf { it.isAlive }?.let {
      it.removeOnGlobalLayoutListener(this)
      it.removeOnPreDrawListener(this)
    }
    observer = null
    strip.removeOnAttachStateChangeListener(this)
    strip.setTag(R.id.thestral_tab_observer, null)
  }

  override fun onPreDraw(): Boolean {
    refresh()
    return true
  }

  override fun onGlobalLayout() = refresh()

  private fun refresh() {
    if (observer == null || strip.windowVisibility != View.VISIBLE || !strip.isShown) return
    visit(strip.getChildAt(0) ?: return)
  }

  private fun visit(node: View) {
    if (node is HorizontalScrollView) return
    if (AccessibilityRole.fromViewTag(node) == AccessibilityRole.TAB) {
      node.installTabPageReveal()
    } else if (node is ViewGroup) {
      for (index in 0 until node.childCount) visit(node.getChildAt(index))
    }
  }
}

// Fabric writes the physical LTR direction again when the cell layer changes
// size. The outer scroller may never get another layout or JS callback.
// Listen on that layer only, and release it before it can be recycled.
private object MirroredCells : View.OnLayoutChangeListener, View.OnAttachStateChangeListener {
  override fun onLayoutChange(
    view: View, left: Int, top: Int, right: Int, bottom: Int,
    oldLeft: Int, oldTop: Int, oldRight: Int, oldBottom: Int,
  ) {
    if (view.layoutDirection != View.LAYOUT_DIRECTION_RTL) view.layoutDirection = View.LAYOUT_DIRECTION_RTL
  }

  override fun onViewAttachedToWindow(view: View) = Unit

  override fun onViewDetachedFromWindow(view: View) = remove(view)

  fun remove(view: View) {
    view.removeOnLayoutChangeListener(this)
    view.removeOnAttachStateChangeListener(this)
  }
}

private fun View.orderSiblings(rtl: Boolean) {
  MirroredCells.remove(this)
  if (rtl) {
    addOnLayoutChangeListener(MirroredCells)
    addOnAttachStateChangeListener(MirroredCells)
  }
  val direction = if (rtl) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
  if (layoutDirection != direction) layoutDirection = direction
}

/**
 * Android sorts accessibility children by their parent's native direction.
 * The recycler still uses physical left offsets, even in a mirrored strip.
 * Each card keeps its own internal layout and nested rails own their order.
 */
private fun setReadingOrder(view: View, rtl: Boolean, role: AccessibilityRole) {
  if (view !is HorizontalScrollView) return
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
    val observer = view.getTag(R.id.thestral_tab_observer) as? TabObserver
    if (role != AccessibilityRole.TAB) observer?.remove()
    else if (observer == null) TabObserver(view)
  }
  val content = view.getChildAt(0) as? ViewGroup ?: return
  fun commonParent(node: View): View? {
    if (node is HorizontalScrollView) return null
    if (AccessibilityRole.fromViewTag(node) == role) {
      if (role == AccessibilityRole.TAB) node.installTabPageReveal()
      return node
    }
    if (node !is ViewGroup) return null
    var match: View? = null
    for (index in 0 until node.childCount) {
      val branch = commonParent(node.getChildAt(index)) ?: continue
      if (match != null && role != AccessibilityRole.TAB) return node
      match = if (match == null) branch else node
    }
    return match
  }
  var branches = 0
  for (index in 0 until content.childCount) {
    val group = commonParent(content.getChildAt(index)) ?: continue
    branches++
    if (group is ViewGroup && AccessibilityRole.fromViewTag(group) != role) group.orderSiblings(rtl)
  }
  // A leading menu can be a sibling of the entire cell layer. Its parent
  // determines whether it precedes the first chip. An inert inset has no
  // action of its own and must leave the physical content direction alone.
  if (role == AccessibilityRole.BUTTON) content.orderSiblings(rtl && branches > 1)
}
