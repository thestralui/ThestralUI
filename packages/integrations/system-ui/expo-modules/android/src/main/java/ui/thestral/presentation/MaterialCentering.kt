package ui.thestral.presentation

import android.view.View
import androidx.core.view.doOnPreDraw
import com.facebook.react.views.view.ReactViewGroup

// FrameLayout and LinearLayout leave a spare pixel after a centered child.
// Fabric rounds the half-pixel origin up instead. Only resolve that tie,
// leaving edge-aligned controls, caller dimensions and transforms alone.
internal fun View.alignMaterialFrame() {
  val observer = MaterialCentering(this)
  addOnLayoutChangeListener(observer)
  addOnAttachStateChangeListener(observer)
}

private class MaterialCentering(private val host: View) :
  View.OnLayoutChangeListener, View.OnAttachStateChangeListener {
  private val watched = mutableSetOf<View>()
  private var pending = false
  private var adjusted: View? = null
  private var shiftedLeft: Int? = null
  private var shiftedTop: Int? = null

  override fun onViewAttachedToWindow(view: View) = schedule()

  override fun onViewDetachedFromWindow(view: View) {
    pending = false
    reset()
  }

  override fun onLayoutChange(view: View, l: Int, t: Int, r: Int, b: Int,
    oldL: Int, oldT: Int, oldR: Int, oldB: Int) {
    // A size change can put a new Yoga edge at the previous shifted origin.
    // The new bounds already include layout's choice on each changed axis.
    if (view === adjusted) {
      if (l != oldL || r != oldR) shiftedLeft = null
      if (t != oldT || b != oldB) shiftedTop = null
    }
    schedule()
  }

  // A parent can resize while Yoga retains the same rounded child bounds.
  // Undo the previous tie break only where React hasn't supplied a new origin.
  private fun reset() {
    watched.forEach { it.removeOnLayoutChangeListener(this) }
    watched.clear()
    adjusted?.let {
      // If the parent shrank by a pixel, the adjusted bounds may already
      // be balanced and Android can skip the child's layout callback.
      val parent = it.parent as? View
      if (it.left == shiftedLeft && it.left + it.right != parent?.width) it.offsetLeftAndRight(1)
      if (it.top == shiftedTop && it.top + it.bottom != parent?.height) it.offsetTopAndBottom(1)
    }
    adjusted = null
    shiftedLeft = null
    shiftedTop = null
  }

  private fun schedule() {
    if (pending) return
    pending = true
    // Yoga may commit children before the parent receives its new bounds.
    host.doOnPreDraw {
      pending = false
      reset()
      val group = host.parent as? ReactViewGroup ?: return@doOnPreDraw
      // The first action aligns a compact Material row as a unit. Leave
      // sibling positions untouched, including the space between buttons.
      val row = host is MaterialActionView && group.childCount > 1 &&
        group.getChildAt(0).top == group.getChildAt(group.childCount - 1).top &&
        group.getChildAt(0) is MaterialActionView && group.getChildAt(group.childCount - 1) is MaterialActionView
      if (row && group.getChildAt(0) !== host) return@doOnPreDraw
      // Keep the fill and its sole, symmetrically inset body label together
      // when a Material surface is centered inside a larger layout.
      val surface = host is MaterialLabelView && host.surfaceBody && group.childCount == 1 &&
        host.left == group.width - host.right && host.top == group.height - host.bottom
      val frame = if (surface || (row && (0 until group.childCount).all { group.getChildAt(it) is MaterialActionView })) group else host
      if (frame !== host) watch(frame)
      adjusted = frame
      if (needsAdjustment(frame, horizontal = true)) {
        frame.offsetLeftAndRight(-1)
        shiftedLeft = frame.left
      }
      if (needsAdjustment(frame, horizontal = false)) {
        frame.offsetTopAndBottom(-1)
        shiftedTop = frame.top
      }
    }
  }

  private fun watch(view: View) {
    if (watched.add(view)) view.addOnLayoutChangeListener(this)
  }

  private fun needsAdjustment(child: View, horizontal: Boolean): Boolean {
    var frame = child
    while (true) {
      val box = frame.parent as? ReactViewGroup ?: return false
      watch(box)
      val before = if (horizontal) frame.left else frame.top
      val after = if (horizontal) box.width - frame.right else box.height - frame.bottom
      if (horizontal && frame is MaterialLabelView && frame.isCenteredLine()) return false
      if (before != 0 || after != 0) return after > 0 && before - after == 1
      // React can retain an equally sized styling or event wrapper.
      frame = box
    }
  }
}
