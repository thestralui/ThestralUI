package ui.thestral.presentation

import android.graphics.Rect
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.widget.HorizontalScrollView
import android.widget.ScrollView
import androidx.core.view.ancestors
import androidx.core.widget.NestedScrollView

private fun View.canRevealChoice() = isSelected && isEnabled && isShown && width > 0 && height > 0

private fun View.isScrollPane() = this is ScrollView || this is NestedScrollView || this is HorizontalScrollView

// Keep the active choice first. After a locale change it may still be fully
// visible even though a selected neighbour now straddles the pane edge.
private fun View.measureSelection(owner: ViewGroup, related: List<View>, bounds: Rect, peer: Rect) {
  getDrawingRect(bounds)
  owner.offsetDescendantRectToMyCoords(this, bounds)
  if (owner is HorizontalScrollView) return
  val available = owner.height - owner.paddingTop - owner.paddingBottom
  fun includeIfFits(item: View): Boolean {
    item.getDrawingRect(peer)
    owner.offsetDescendantRectToMyCoords(item, peer)
    val start = minOf(bounds.top, peer.top)
    val end = maxOf(bounds.bottom, peer.bottom)
    if (end - start > available) return false
    bounds.top = start
    bounds.bottom = end
    return true
  }
  for (item in related) {
    if (item === this || !item.canRevealChoice() ||
      item.ancestors.firstOrNull { it is View && it.isScrollPane() } !== owner) continue
    includeIfFits(item)
  }
  // A reflow can leave the selected control visible while cutting through
  // the choices around it. Honour an opted-in group after explicit peers,
  // provided this scroll pane can show the entire range. Never include a
  // group outside this pane or displace the active choice to make it fit.
  for (ancestor in ancestors) {
    if (ancestor === owner) break
    if (ancestor !is MaterialReaderGroup) continue
    if (ancestor.revealFromStart && ancestor.width in 1..owner.width && ancestor.height in 1..available) {
      if (includeIfFits(ancestor)) owner.clearChoiceEdges(bounds, available)
    }
    break
  }
}

// A shorter return toolbar can uncover a sliver of the previous or next
// action. Find the nearest stop that fits the selected group and clips
// neither action. Keep the native stop if no such interval exists.
private fun ViewGroup.clearChoiceEdges(bounds: Rect, room: Int) {
  val content = getChildAt(0) ?: return
  val first = maxOf(paddingTop, bounds.bottom - room) - scrollY
  val last = minOf(bounds.top, content.bottom - room) - scrollY
  if (first >= last) return
  val range = first..last
  val original = paddingTop.coerceIn(range)
  fun nearest(includeHeadings: Boolean): Int? {
    val earlier = clearRowStop(original, room, range, false, includeHeadings)
    if (earlier == original) return original
    val later = clearRowStop(original, room, range, true, includeHeadings)
    return when {
      earlier == null -> later
      later == null || original - earlier <= later - original -> earlier
      else -> later
    }
  }
  val stop = nearest(includeHeadings = true) ?: nearest(includeHeadings = false) ?: return
  if (stop == original) return
  bounds.top = scrollY + stop
  bounds.bottom = bounds.top + room
}

private fun View.showSelection(owner: ViewGroup, bounds: Rect): Boolean {
  owner.offsetRectIntoDescendantCoords(this, bounds)
  return requestRectangleOnScreen(bounds, true)
}

// Reading an option does not select it. Use the same clear edges as a
// selection change without starting its reflow observer or moving focus.
internal fun MaterialReaderGroup.revealFittingChoices(owner: ViewGroup, room: Int) {
  val bounds = Rect()
  getDrawingRect(bounds)
  owner.offsetDescendantRectToMyCoords(this, bounds)
  owner.clearChoiceEdges(bounds, room)
  showSelection(owner, bounds)
}

// A responsive grid can measure narrower columns after the selected text has
// already laid out. Keep the current choice visible across those commits,
// without requesting keyboard or reader focus or scheduling extra frames.
internal fun revealSelection(view: View, related: List<View> = emptyList()): Boolean {
  if (!view.isEnabled || !view.isShown) return false
  val panes = view.ancestors.filterIsInstance<ViewGroup>().filter { it.isScrollPane() }.toList()
  val frame = Rect()
  val owner = panes.firstOrNull() ?: run {
    if (!view.canRevealChoice()) return false
    view.getDrawingRect(frame)
    return view.requestRectangleOnScreen(frame, true)
  }
  (owner.getTag(R.id.thestral_selection_reveal) as? SelectionReveal)?.stop()
  val peer = Rect()
  val moved = if (view.canRevealChoice()) {
    view.measureSelection(owner, related, frame, peer)
    view.showSelection(owner, frame)
  } else false
  if (view.isAttachedToWindow) SelectionReveal(view, panes, related, peer)
  return moved
}

private class SelectionReveal(
  private val choice: View,
  private val panes: List<ViewGroup>,
  private val related: List<View>,
  private val peer: Rect
) :
  ViewTreeObserver.OnPreDrawListener, View.OnAttachStateChangeListener {
  private val owner = panes.first()
  // Each drawing rect carries the pane's scroll origin and visible extent.
  // The window can shrink around a stationary choice, including when its
  // nearest scroll parent is a horizontal strip inside a vertical feed.
  private val viewports = panes.map { pane -> Rect().also { pane.getDrawingRect(it) } }
  private val tree = choice.viewTreeObserver
  private val frame = Rect()
  private val previous = Rect()
  private val expire = Runnable { stop() }

  init {
    // Fabric can resolve a shadow-tree measurement before Android applies
    // the selected flag or the first size. Leave the frame empty until
    // the host commits. Never reveal a merely requested, unselected view.
    if (choice.canRevealChoice()) measure(previous)
    owner.setTag(R.id.thestral_selection_reveal, this)
    choice.addOnAttachStateChangeListener(this)
    tree.addOnPreDrawListener(this)
    // Do not follow unrelated later changes, even if the window goes idle.
    choice.postDelayed(expire, choice.resources.getInteger(android.R.integer.config_longAnimTime).toLong())
  }

  private fun measure(bounds: Rect) {
    choice.measureSelection(owner, related, bounds, peer)
  }

  private fun scrolled(index: Int) = with(panes[index]) {
    scrollX != viewports[index].left || scrollY != viewports[index].top
  }

  private fun resized(index: Int) = with(panes[index]) {
    width != viewports[index].width() || height != viewports[index].height()
  }

  override fun onPreDraw(): Boolean {
    if (owner.getTag(R.id.thestral_selection_reveal) !== this) return true
    // A swipe, reader move or scroll command in any containing pane wins.
    if (!choice.isEnabled || !choice.isShown || choice.windowVisibility != View.VISIBLE ||
      panes.indices.any(::scrolled)) {
      stop()
    } else if (!choice.canRevealChoice()) {
      // Once a selection has appeared, losing it cancels the observation.
      if (!previous.isEmpty) stop()
    } else {
      measure(frame)
      if (frame != previous || panes.indices.any(::resized)) {
        previous.set(frame)
        choice.showSelection(owner, frame)
        panes.forEachIndexed { index, pane -> pane.getDrawingRect(viewports[index]) }
      }
    }
    return true
  }

  override fun onViewAttachedToWindow(view: View) = Unit
  override fun onViewDetachedFromWindow(view: View) = stop()

  fun stop() {
    if (owner.getTag(R.id.thestral_selection_reveal) !== this) return
    owner.setTag(R.id.thestral_selection_reveal, null)
    choice.removeCallbacks(expire)
    choice.removeOnAttachStateChangeListener(this)
    if (tree.isAlive) tree.removeOnPreDrawListener(this)
  }
}
