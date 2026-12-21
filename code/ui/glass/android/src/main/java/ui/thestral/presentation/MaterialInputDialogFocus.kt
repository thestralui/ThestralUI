package ui.thestral.presentation

import android.graphics.Rect
import android.os.SystemClock
import android.view.View
import android.view.ViewTreeObserver
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS
import android.view.accessibility.AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS
import android.view.accessibility.AccessibilityNodeInfo.FOCUS_ACCESSIBILITY
import androidx.core.view.allViews
import androidx.core.view.doOnAttach
import androidx.core.view.doOnDetach

private fun View.readingInput() = isAccessibilityFocused || (this is MaterialRangeSlider &&
  (accessibilityNodeProvider as? MaterialSliderAccessibility)?.hasFocusedThumb == true)

// A reader can click a different control without first moving its cursor.
// Once the dialog is showing, release the dimmed window's outline before
// its next draw. Keep keyboard focus and the new window's cursor intact.
internal fun View.releaseCoveredReaderFocus(): Boolean {
  if (context.getSystemService(AccessibilityManager::class.java)?.isTouchExplorationEnabled != true) return false
  val target = rootView.allViews.firstOrNull { it.readingInput() } ?: return false
  return if (target.isAccessibilityFocused) {
    target.performAccessibilityAction(ACTION_CLEAR_ACCESSIBILITY_FOCUS, null)
  } else {
    target.accessibilityNodeProvider?.performAction(0, ACTION_CLEAR_ACCESSIBILITY_FOCUS, null) == true
  }
}

// Check the live provider before restoring. A virtual target (including the
// clock dial) can own reader focus without its host reporting that state.
@Suppress("DEPRECATION")
private fun View.ownsReaderFocus(): Boolean {
  if (isAccessibilityFocused) return true
  val node = accessibilityNodeProvider?.findFocus(FOCUS_ACCESSIBILITY) ?: return false
  return node.isAccessibilityFocused.also { node.recycle() }
}

// The value event follows dismiss(), but the activity can still be waiting for
// its window to regain focus. Never redirect a reader on a later app resume.
internal fun View.restoreInputReaderFocus(current: () -> Boolean) {
  val manager = context.getSystemService(AccessibilityManager::class.java)
  if (manager?.isTouchExplorationEnabled != true) return
  val token = windowToken ?: return
  val deadline = SystemClock.uptimeMillis() + resources.getInteger(android.R.integer.config_longAnimTime)
  fun restore() {
    if (!current() || windowToken !== token || !isShown || !isEnabled ||
      !isImportantForAccessibility || !manager.isTouchExplorationEnabled ||
      SystemClock.uptimeMillis() > deadline) return
    if (!hasWindowFocus()) {
      postOnAnimation(::restore)
      return
    }
    if (getGlobalVisibleRect(Rect()) && rootView.allViews.none { it.ownsReaderFocus() }) {
      requestReaderFocus(this)
    }
  }
  postOnAnimation(::restore)
}

// A floating Material dialog can keep every child and its measured size while
// moving to the centre of the rotated display. Android can clear reader focus
// after the first frame, when the display and dialog finish moving separately.
internal fun watchInputRotation(
  decor: View,
  controls: List<View>,
  orientation: () -> Int = { decor.resources.configuration.orientation }
) = decor.doOnAttach {
  val manager = decor.context.getSystemService(AccessibilityManager::class.java)
  val token = decor.windowToken
  val frames = decor.viewTreeObserver
  val duration = decor.resources.getInteger(android.R.integer.config_mediumAnimTime).toLong()
  var pane = orientation()
  var rotation = decor.display?.rotation
  var previous: View? = null
  var pending: View? = null

  fun recover() {
    val target = pending ?: return
    if (token == null || decor.windowToken !== token || target.windowToken !== token ||
      orientation() != pane || decor.display?.rotation != rotation || manager?.isTouchExplorationEnabled != true ||
      !target.isEnabled || !target.isShown) {
      pending = null
      return
    }
    val active = decor.allViews.firstOrNull { it.ownsReaderFocus() }
    if (active === target) return
    if (active != null) {
      pending = null
      return
    }
    // Never move a manual scroll position to recover an invisible control.
    val visible = Rect()
    if (!decor.hasWindowFocus() || !target.getLocalVisibleRect(visible) ||
      !visible.contains(PlatformLayout.zero, PlatformLayout.zero, target.width, target.height)) return
    pending = null
    if (target is MaterialRangeSlider) {
      target.accessibilityNodeProvider?.performAction(0, ACTION_ACCESSIBILITY_FOCUS, null)
    } else requestReaderFocus(target)
  }

  val firstFrame = Runnable { recover() }
  val settled = Runnable {
    recover()
    pending = null
  }
  fun cancel() {
    pending = null
    decor.removeCallbacks(firstFrame)
    decor.removeCallbacks(settled)
  }
  val listener = ViewTreeObserver.OnPreDrawListener {
    if (manager?.isTouchExplorationEnabled != true) {
      if (pending != null) cancel()
      previous = null
      return@OnPreDrawListener true
    }
    val next = orientation()
    val turn = decor.display?.rotation
    val current = controls.firstOrNull { it.readingInput() }
    if (pane != next || rotation != turn) {
      val prior = previous ?: pending
      cancel()
      pane = next
      rotation = turn
      if (prior != null && (current == null || current === prior)) {
        pending = prior
        decor.postOnAnimation(firstFrame)
        decor.postOnAnimationDelayed(settled, duration)
      }
    } else if (pending != null && current !== pending && (current != null ||
      decor.allViews.any { it !== pending && it.ownsReaderFocus() })) {
      // A reader move ends this transaction, even if that new target is
      // cleared again before the display settles.
      cancel()
    }
    previous = current
    true
  }
  frames.addOnPreDrawListener(listener)
  decor.doOnDetach {
    cancel()
    if (frames.isAlive) frames.removeOnPreDrawListener(listener)
  }
}
