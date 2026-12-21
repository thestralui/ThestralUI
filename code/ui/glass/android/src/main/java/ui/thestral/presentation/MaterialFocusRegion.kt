package ui.thestral.presentation

import android.content.Context
import android.graphics.Rect
import android.os.Build
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.ViewConfiguration
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.HorizontalScrollView
import android.widget.ScrollView
import android.widget.TextView
import androidx.annotation.Keep
import androidx.core.view.OneShotPreDrawListener
import androidx.core.widget.NestedScrollView
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.ReadableType
import com.facebook.react.uimanager.ReactAccessibilityDelegate.AccessibilityRole
import com.facebook.react.views.view.ReactViewGroup

/**
 * Android may accept reader focus outside a scroll viewport without revealing
 * the control. Only respond to a new focus event in this content region. A
 * manual scroll with the old control still focused must remain undisturbed.
 *
 * Inherit the same reader clipping as sheet panes. A LinearLayout would measure
 * and reposition them itself, including during a dialog's initial layout.
 */
@Keep // Expo instantiates this ReactViewGroup through its public Context constructor.
class MaterialFocusRegion(context: Context) : MaterialSectionViewport(context) {
  private val focus = ScrollReaderFocus()
  private var savedFocusability: Int? = null
  private var tabPress: MotionEvent? = null
  private var draggingPane: ScrollView? = null
  private var paneOffset = 0f
  internal val inputTouches = MaterialSingleTouch(fieldsOnly = true)

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    if (event.actionMasked == MotionEvent.ACTION_DOWN) focus.interruptReveal()
    return inputTouches.dispatch(event) { super.dispatchTouchEvent(it) }
  }

  // The section strip floats over its sibling scroll view. Start native
  // scrolling only when a single finger commits to a vertical drag. Let
  // Android cancel the strip's press and keep its horizontal gestures.
  override fun onInterceptTouchEvent(event: MotionEvent): Boolean {
    if (super.onInterceptTouchEvent(event)) return true
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        releaseTabPress()
        draggingPane = null
        for (index in childCount - 1 downTo 0) {
          val child = getChildAt(index)
          if (child.visibility != VISIBLE || child.alpha == 0f ||
            event.x < child.x || event.x >= child.x + child.width ||
            event.y < child.y || event.y >= child.y + child.height) continue
          if (AccessibilityRole.fromViewTag(child) == AccessibilityRole.TABLIST) {
            tabPress = MotionEvent.obtainNoHistory(event)
          }
          break
        }
      }
      MotionEvent.ACTION_MOVE -> {
        val down = tabPress ?: return false
        val dx = kotlin.math.abs(event.x - down.x)
        val dy = kotlin.math.abs(event.y - down.y)
        if (maxOf(dx, dy) <= ViewConfiguration.get(context).scaledTouchSlop) return false
        try {
          if (dx >= dy || event.pointerCount != 1) return false
          val pane = getChildAt(0) as? ScrollView ?: return false
          if (!pane.isShown || pane.height == 0 ||
            !pane.canScrollVertically(if (event.y < down.y) 1 else -1)) return false
          // Pinned tabs can sit just above the viewport. Project the start
          // into it once, keeping subsequent deltas independent of reflow.
          paneOffset = (down.y - pane.y).coerceIn(0f, pane.height - 1f) - down.y
          down.offsetLocation(-pane.x, paneOffset)
          val started = pane.onInterceptTouchEvent(down) ||
            withPaneEvent(event, pane) { pane.onInterceptTouchEvent(it) }
          if (started) draggingPane = pane
          return started
        } finally {
          releaseTabPress()
        }
      }
      else -> releaseTabPress()
    }
    return false
  }

  override fun onTouchEvent(event: MotionEvent): Boolean {
    val pane = draggingPane ?: return super.onTouchEvent(event)
    if (event.actionMasked == MotionEvent.ACTION_UP || event.actionMasked == MotionEvent.ACTION_CANCEL) {
      draggingPane = null
    }
    return pane.parent === this && withPaneEvent(event, pane) { pane.onTouchEvent(it) }
  }

  private inline fun withPaneEvent(event: MotionEvent, pane: View, send: (MotionEvent) -> Boolean): Boolean {
    val copy = MotionEvent.obtain(event)
    try {
      copy.offsetLocation(-pane.x, paneOffset)
      return send(copy)
    } finally {
      copy.recycle()
    }
  }

  private fun releaseTabPress() {
    tabPress?.recycle()
    tabPress = null
  }

  override fun onDetachedFromWindow() {
    releaseTabPress()
    draggingPane = null
    super.onDetachedFromWindow()
  }

  override fun setImportantForAccessibility(mode: Int) {
    val covering = mode == IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
    if (covering && savedFocusability == null) {
      savedFocusability = descendantFocusability
      descendantFocusability = FOCUS_BLOCK_DESCENDANTS
      findFocus()?.clearFocus()
      focusedDescendant(this)?.performAccessibilityAction(
        AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS, null
      )
      focus.detach()
    } else if (!covering) {
      savedFocusability?.let { descendantFocusability = it }
      savedFocusability = null
    }
    super.setImportantForAccessibility(mode)
  }

  // Services that include unimportant views can still enter a hidden subtree.
  // Stop at this pane while preserving its rendered children and scroll offsets.
  override fun addChildrenForAccessibility(outChildren: ArrayList<View>) {
    if (importantForAccessibility == IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS) return
    val start = outChildren.size
    super.addChildrenForAccessibility(outChildren)
    // A floating toolbar shares the scroll pane's origin. Android puts the
    // taller pane first on a tie. Order only this region's own top toolbar,
    // leaving drawing, touch dispatch and nested content in platform order.
    if (outChildren.size - start < 2) return
    for (slot in 0 until childCount) {
      val header = getChildAt(slot)
      if (header.top != 0 || AccessibilityRole.fromViewTag(header) != AccessibilityRole.TOOLBAR) continue
      // Services can see the toolbar itself or just its individual actions.
      var insert = start
      for (index in start until outChildren.size) {
        var item = outChildren[index]
        while (item !== header && item.parent !== this) {
          item = item.parent as? View ?: break
        }
        if (item === header) {
          if (index != insert) outChildren.add(insert, outChildren.removeAt(index))
          insert++
        }
      }
      break
    }
  }

  override fun focusableViewAvailable(v: View) {
    // A recycler can advertise a new offscreen action before the first
    // keyboard target settles. ReactScrollView would immediately reveal it.
    // Filter only this unsolicited offer. Tab, D-pad and requestFocus use
    // the normal focus search and requestChildFocus paths.
    if (!isInTouchMode && !canOfferKeyboardFocus(this, v)) return
    super.focusableViewAvailable(v)
  }

  override fun notifySubtreeAccessibilityStateChanged(child: View, source: View, changeType: Int) {
    super.notifySubtreeAccessibilityStateChanged(child, source, changeType)
    if (changeType and AccessibilityEvent.CONTENT_CHANGE_TYPE_SUBTREE != 0) {
      focus.onRowsChanged(source)
    } else if (changeType == AccessibilityEvent.CONTENT_CHANGE_TYPE_UNDEFINED &&
      source is ReactViewGroup && source.isClickable && !source.isSelected) {
      refreshDeselectedChoice(source)
    }
  }

  override fun onRequestSendAccessibilityEvent(child: View, event: AccessibilityEvent): Boolean {
    if (importantForAccessibility == IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS) return false
    val accepted = super.onRequestSendAccessibilityEvent(child, event)
    if (accepted) focus.onEvent(this, child, event.eventType)
    return accepted
  }
}

// React sets the native flag before replacing the state tag. Android can merge
// this change with a sibling's and refresh only their common ancestor, leaving
// two cached selections. Invalidate the former choice once the mount finishes.
@Suppress("DEPRECATION")
private fun MaterialFocusRegion.refreshDeselectedChoice(choice: ReactViewGroup) {
  val state = choice.getTag(com.facebook.react.R.id.accessibility_state) as? ReadableMap ?: return
  if (!state.hasKey("selected") || state.getType("selected") != ReadableType.Boolean ||
    !state.getBoolean("selected")) return
  // Nested scroll regions receive the same notification up the parent chain.
  var ancestor = choice.parent
  while (ancestor !== this) {
    if (ancestor == null || ancestor is MaterialFocusRegion) return
    ancestor = ancestor.parent
  }
  val id = choice.id
  choice.post {
    if (choice.id == id && choice.isAttachedToWindow && choice.isShown && !choice.isSelected &&
      choice.context.getSystemService(AccessibilityManager::class.java)?.isEnabled == true) {
      choice.sendAccessibilityEventUnchecked(AccessibilityEvent.obtain(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED).apply {
        contentChangeTypes = AccessibilityEvent.CONTENT_CHANGE_TYPE_SUBTREE
      })
    }
  }
}

internal fun canOfferKeyboardFocus(region: ViewGroup, candidate: View): Boolean {
  if (candidate === region || candidate.isFocused || candidate.isFocusableInTouchMode ||
    (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && candidate.isFocusedByDefault)) return true
  if (!candidate.isShown || candidate.width <= 0 || candidate.height <= 0) return false
  return !outsideViewport(region, candidate, wholeRow = false)
}

// Keep a control and its external label or caption in view together.
// Each nested action remains independently focusable.
@Keep
class MaterialReaderGroup(context: Context) : ReactViewGroup(context) {
  internal var revealFromStart = false
  internal var keepRowsVisible = false

  // A reveal normally puts the target flush with the edge it entered.
  // Continue in that direction if the opposite edge now bisects a row.
  // Never scroll the focused control out to fit a neighbour.
  internal fun alignRows(pane: View, target: View, room: Int, selection: View = target) {
    if (target.height !in 1..room) return
    val point = IntArray(2)
    pane.getLocationInWindow(point)
    val (_, paneY) = point
    val top = paneY + pane.paddingTop
    target.getLocationInWindow(point)
    val anchor = point[1] - top
    if (anchor < 0 || anchor + target.height > room) return
    getLocationInWindow(point)
    val start = top - point[1]
    if (start < 0 || start + room > height) return
    val range = maxOf(0, start + anchor + target.height - room)..minOf(height - room, start + anchor)
    // The return action can change the pane height and leave a newly
    // revealed control inside it. Use the nearer clear edge in that case.
    fun nearest(keepGroups: Boolean, preview: Int = PlatformLayout.zero): Int? {
      fun stop(forward: Boolean) = clearRowStop(start, room, range, forward,
        keepGroups = keepGroups, minimumPreview = preview, keepRailText = true)
      if (anchor == 0) return stop(false)
      val next = stop(true)
      if (next == start || anchor + target.height == room) return next
      val previous = stop(false) ?: return next
      return if (next == null || start - previous < next - start) previous else next
    }
    // If the whole neighbouring group cannot fit alongside the target,
    // still keep its individual controls, headings and pager intact.
    // Two tall cards can straddle opposite edges with no whole-card stop.
    // Permit a preview of the photo only after trying complete rows. Keep
    // each visible action at least one touch target tall and its text whole.
    val stop = nearest(true) ?: nearest(false) ?: nearest(false,
      kotlin.math.ceil(PlatformLayout.minimumHitTarget * resources.displayMetrics.density).toInt())
    if (stop == null) {
      // A complete inset group can leave too little space for a heading
      // at the far edge. Try again around its actual focused control.
      if (selection !== target) alignRows(pane, selection, room)
      return
    }
    if (stop == start) return
    requestRectangleOnScreen(Rect(PlatformLayout.zero, stop, width, stop + room), true)
  }
}

// Every step passes at least one row boundary. Stop at the first pair
// of clear edges with the entire requested selection still in the pane.
internal fun ViewGroup.clearRowStop(
  start: Int,
  room: Int,
  range: IntRange,
  forward: Boolean,
  includeHeadings: Boolean = true,
  keepGroups: Boolean = true,
  minimumPreview: Int = PlatformLayout.zero,
  keepRailText: Boolean = false
): Int? {
  // A short nested group may include a caption or illustration with no
  // click or heading role. Align it as one row only in an opted-in feed.
  val groupLimit = if (keepGroups && this is MaterialReaderGroup && keepRowsVisible) room else PlatformLayout.zero
  val railTextLimit = if (keepRailText) room else PlatformLayout.zero
  var next = start
  while (next in range) {
    val leading = crossingRowBoundary(next, forward, includeHeadings, groupLimit,
      minimumPreview = minimumPreview, railTextLimit = railTextLimit)
    val trailing = crossingRowBoundary(next + room, forward, includeHeadings, groupLimit,
      minimumPreview = minimumPreview, lowerEdge = true, railTextLimit = railTextLimit) - room
    val aligned = if (forward) maxOf(leading, trailing) else minOf(leading, trailing)
    if (aligned == next) return next
    next = aligned
  }
  return null
}

// Inspect only branches intersecting the proposed edge. A horizontal
// recycler can contain the preceding action. Exclude its offscreen pages
// and keep that strip's own offset untouched.
private fun ViewGroup.crossingRowStart(edge: Int) = crossingRowBoundary(edge, trailing = false)

private fun ViewGroup.crossingRowBoundary(
  edge: Int,
  trailing: Boolean,
  includeHeadings: Boolean = true,
  groupLimit: Int = PlatformLayout.zero,
  left: Float = PlatformLayout.zero.toFloat(),
  right: Float = width.toFloat(),
  minimumPreview: Int = PlatformLayout.zero,
  lowerEdge: Boolean = false,
  inRail: Boolean = false,
  railTextLimit: Int = PlatformLayout.zero,
  inArtwork: Boolean = false
): Int {
  for (index in 0 until childCount) {
    val child = getChildAt(index)
    val start = child.top - scrollY
    if (start >= edge || start + child.height <= edge || child.visibility != View.VISIBLE ||
      child.alpha == 0f || child.width <= 0 ||
      child is ScrollView || child is NestedScrollView) continue
    val x = child.x - scrollX
    if (x >= right || x + child.width <= left) continue
    // A card can announce the score in its action label and hide the
    // artwork from accessibility. Only an explicit group in that artwork
    // marks a painted caption. Ignore hidden controls and unmarked text.
    val artwork = inArtwork ||
      child.importantForAccessibility == View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
    if (artwork) {
      if (!inRail || railTextLimit == 0 || child !is ViewGroup) continue
      if (child is MaterialReaderGroup && !child.keepRowsVisible && child.height <= railTextLimit) {
        return if (trailing) start + child.height else start
      }
    } else if (child !is HorizontalScrollView) {
      // Native pagers use range actions without a click handler. Keep the
      // preceding heading whole as well when shifting the pane to fit a row.
      val control = child.isClickable || child is MaterialPageControl ||
        (child is MaterialReaderGroup && !child.keepRowsVisible && child.height <= groupLimit) ||
        when (AccessibilityRole.fromViewTag(child)) {
          AccessibilityRole.BUTTON, AccessibilityRole.ADJUSTABLE -> true
          AccessibilityRole.HEADER -> includeHeadings
          else -> false
        }
      val preview = inRail && minimumPreview > 0
      if (control && preview && child is ViewGroup && child.height > minimumPreview + minimumPreview &&
        AccessibilityRole.fromViewTag(child) == AccessibilityRole.BUTTON) {
        val end = start + child.height
        if (lowerEdge && edge - start < minimumPreview) return if (trailing) start + minimumPreview else start
        if (!lowerEdge && end - edge < minimumPreview) return if (trailing) end else end - minimumPreview
        // Inspect the card's caption before accepting a stop within its art.
      } else if (control || (inRail && (railTextLimit > 0 || preview) &&
          child is TextView && !child.text.isNullOrEmpty())) {
        // When the neighbouring campaign and the focused row are taller
        // than the pane together, a page can still show a whole caption.
        // Check visible rail text even when its parent is not clickable.
        return if (trailing) start + child.height else start
      }
    }
    if (child is ViewGroup) {
      val row = start + child.crossingRowBoundary(edge - start, trailing, includeHeadings, groupLimit,
        maxOf(0f, left - x), minOf(child.width.toFloat(), right - x),
        minimumPreview, lowerEdge, inRail || child is HorizontalScrollView, railTextLimit, artwork)
      if (row != edge) return row
    }
  }
  return edge
}

internal fun fittingReaderGroup(path: Iterable<View>): MaterialReaderGroup? =
  readerGroup(path) { item, room, _ -> item.takeIf { it.height <= room } }

private inline fun <T> readerGroup(path: Iterable<View>, use: (MaterialReaderGroup, Int, View) -> T?): T? {
  var group: MaterialReaderGroup? = null
  for (view in path) {
    when (view) {
      is MaterialReaderGroup -> if (group == null) group = view
      // A group inside a strip must never move the strip to an adjacent page.
      is HorizontalScrollView -> if (group != null) return null
      is ScrollView, is NestedScrollView -> {
        val item = group ?: return null
        val visible = Rect()
        if (!view.getGlobalVisibleRect(visible) || visible.height() < view.height ||
          item.width !in 1..visible.width() || item.height <= 0) return null
        return use(item, view.height - view.paddingTop - view.paddingBottom, view)
      }
    }
  }
  return null
}

// A poster, its caption and its secondary action share one drag surface.
// A nested rail, a clipped pane or an oversized card needs the original
// descendant rectangle so its focused control can still be reached.
private fun fittingCard(path: Iterable<View>, clippedOnly: Boolean = false): CardInteractionView? {
  var card: CardInteractionView? = null
  for (view in path) {
    when (view) {
      is CardInteractionView -> {
        if (card != null || view.value == null || view.acceptsDrop) return null
        card = view
      }
      is HorizontalScrollView -> return null
      is ScrollView, is NestedScrollView -> {
        val item = card ?: return null
        val visible = Rect()
        if (!view.getGlobalVisibleRect(visible) || visible.height() < view.height ||
          item.width > visible.width() || item.height <= 0 ||
          item.height > view.height - view.paddingTop - view.paddingBottom) return null
        if (clippedOnly) {
          // ReactScrollView clips its canvas with clipChildren disabled.
          // The card's global visible rect can still report its full height.
          val point = IntArray(2)
          view.getLocationInWindow(point)
          val (_, scrollY) = point
          val top = scrollY + view.paddingTop
          val end = scrollY + view.height - view.paddingBottom
          item.getLocationInWindow(point)
          val (_, cardY) = point
          val exposed = minOf(cardY + item.height, end) - maxOf(cardY, top)
          if (exposed <= 0 || exposed >= item.height) return null
        }
        return item
      }
    }
  }
  return null
}

// A service can activate a visible trailing action after reading the next
// row. ACTION_CLICK does not imply new reader focus. Restore the context of
// that action without moving focus or undoing an unrelated manual scroll.
internal fun CardInteractionView.revealActivatedCard(child: View) {
  if (context.getSystemService(AccessibilityManager::class.java)?.isTouchExplorationEnabled != true) return
  val path = generateSequence(child) { it.parent as? View }
  if (fittingCard(path.asIterable(), clippedOnly = true) !== this) return
  val frame = Rect()
  getDrawingRect(frame)
  requestRectangleOnScreen(frame, true)
}

internal class ScrollReaderFocus : View.OnAttachStateChangeListener {
  // Fabric can reposition an entire row without scrolling or laying out its
  // focused child. Observe only the path from that child to this region.
  private val path = ArrayList<View>()
  private var generation = 0
  private var pending: OneShotPreDrawListener? = null
  private var displaced: StripSelection? = null
  private var rows: RowReveal? = null

  // A pinned action can resize the pane before a loading rail above the
  // focused row receives its final height. Follow those layout commits
  // only while the reader has left the original scroll position alone.
  private class RowReveal(
    val pane: View,
    val room: Int,
    val contentHeight: Int,
    private val pendingInset: Int? = null
  ) {
    var contentChanged = false
    private val offset = pane.scrollY
    private val width = pane.width
    fun stationary(): Boolean {
      if (pane.width != width) return false
      // A pinned action can shorten the pane and preserve its lower
      // content edge in the same layout transaction. That offset change
      // is part of the resize. Touch-down still cancels tracking first.
      val available = pane.height - pane.paddingTop - pane.paddingBottom
      return pane.scrollY == offset ||
        (available < room && pane.scrollY + available == offset + room)
    }

    fun insetOffset(nextRoom: Int) = when {
      nextRoom == room -> pendingInset
      nextRoom < room && pane.scrollY == offset -> offset + room - nextRoom
      else -> null
    }

    fun receivedInset() = pendingInset == pane.scrollY && width == pane.width &&
      room == pane.height - pane.paddingTop - pane.paddingBottom
  }

  // The nearest group describes the selection. A surrounding feed can
  // independently request complete rows at the two edges of this pane.
  private fun rowContainer(group: MaterialReaderGroup, pane: View): MaterialReaderGroup? {
    // A fitting group is the row to protect. Only its surrounding feed
    // can inspect the rows at the opposite edge of the viewport.
    val room = pane.height - pane.paddingTop - pane.paddingBottom
    var item: View? = if (group.height > room) group else group.parent as? View
    while (item != null && item !== pane) {
      if (item is MaterialReaderGroup && item.keepRowsVisible) return item
      item = item.parent as? View
    }
    return null
  }

  // Replacing a placeholder with real controls can leave every layout
  // on the focused path unchanged. Coalesce sibling updates with the next
  // layout check, while the original reader reveal still owns the pane.
  fun onRowsChanged(source: View) {
    val reveal = rows ?: return
    val pane = reveal.pane
    if (reveal.contentChanged || source === pane || !reveal.stationary()) return
    // There is no need to walk the feed for an unrelated card update.
    // Project just the changed branch into its pane. An unmeasured child
    // uses its existing parent frame until the mount transaction finishes.
    var view = source
    while (view.height <= 0) {
      view = view.parent as? View ?: return
      if (view === pane) return
    }
    val span = view.height
    var top = view.top
    while (true) {
      val parent = view.parent as? View ?: return
      top -= parent.scrollY
      if (parent === pane) break
      top += parent.top
      view = parent
    }
    val first = pane.paddingTop
    val last = pane.height - pane.paddingBottom
    if (top >= last || top + span <= first || (top >= first && top + span <= last)) return
    reveal.contentChanged = true
    checkAfterLayout()
  }

  private val layoutChanged = View.OnLayoutChangeListener { _, l, t, r, b, oldL, oldT, oldR, oldB ->
    if (l != oldL || t != oldT || r != oldR || b != oldB) checkAfterLayout()
  }

  private fun checkAfterLayout() {
    val target = path.firstOrNull()
    if (target != null && pending == null) {
      // Wait for the entire layout transaction, including a viewport
      // resize or a second move that restores the visible position.
      val current = generation
      pending = OneShotPreDrawListener.add(target) {
        // A recycled view can receive new focus during pre-draw dispatch.
        if (generation == current) {
          pending = null
          val reveal = rows
          if (reveal != null && target.hasReaderFocus() && target.isShown) {
            val contentChanged = reveal.contentChanged
            reveal.contentChanged = false
            if (!reveal.stationary()) rows = null
            else readerGroup(path) { group, room, pane ->
              val container = rowContainer(group, pane)
              if (pane === reveal.pane && container != null &&
                (contentChanged || room != reveal.room || container.height != reveal.contentHeight)) {
                // A fresh layout can put the whole target past the edge.
                // Reveal it before the normal visibility check can clear
                // focus, then measure its neighbours in the new pane.
                rows = null
                val inset = reveal.insetOffset(room)
                val anchor = if (group.height <= room) group else target
                revealTarget(path.last() as ViewGroup, anchor)
                if (generation == current) container.alignRows(pane, anchor, room, target)
                if (generation == current) rows = RowReveal(pane, room, container.height, inset)
              }
              Unit
            }
          }
          if (generation == current) checkVisibility(afterScroll = false)
        }
      }
    }
  }

  private fun track(region: ViewGroup, target: View) {
    forget()
    var view: View? = target
    while (view != null && view !== region) {
      path.add(view)
      view = view.parent as? View
    }
    if (view == null) {
      path.clear()
      return
    }
    path.add(region)
    target.addOnAttachStateChangeListener(this)
    for (item in path) item.addOnLayoutChangeListener(layoutChanged)
  }

  private fun forget() {
    rows = null
    generation++
    pending?.removeListener()
    pending = null
    path.firstOrNull()?.removeOnAttachStateChangeListener(this)
    for (item in path) item.removeOnLayoutChangeListener(layoutChanged)
    path.clear()
  }

  override fun onViewAttachedToWindow(view: View) = Unit
  override fun onViewDetachedFromWindow(view: View) = detach()

  fun interruptReveal() {
    rows = null
  }

  fun detach() {
    displaced = null
    forget()
  }

  private fun reveal(region: ViewGroup, target: View) {
    val strip = path.firstOrNull { it is HorizontalScrollView } as? HorizontalScrollView
    val prior = displaced
    if (prior != null && prior.strip !== strip) {
      displaced = null
      prior.restore()
    }
    strip?.resetFittingRail()
    val start = strip?.scrollX
    // The slider provider already reveals its virtual thumb on fresh focus.
    if (target !is MaterialRangeSlider) {
      val grouped = readerGroup(path) { group, room, pane ->
        if (group.height <= room) {
          val container = if (strip == null || group.keepRowsVisible) rowContainer(group, pane) else null
          if (group.revealFromStart && strip == null && container == null && pane is ViewGroup) {
            group.revealFittingChoices(pane, room)
          } else {
            revealTarget(region, group)
          }
          // An explicitly grouped strip can opt into vertical alignment
          // independently of its horizontal scroll range. Reveal the
          // selected chip first and move only the enclosing vertical pane.
          if (strip != null && group.keepRowsVisible) revealTarget(region, target)
          if (container != null) {
            container.alignRows(pane, group, room, target)
            rows = RowReveal(pane, room, container.height)
          }
          return@readerGroup Unit
        }
        // Single-row pagers own their movement. A scrolling rail with
        // room for another full action above or below the focused one
        // also has vertical boundaries, even after Show on screen. Reveal
        // its horizontal selection first, then align only the outer pane.
        if (group.keepRowsVisible && (strip == null ||
            (!strip.canScrollHorizontally(-1) && !strip.canScrollHorizontally(1)) ||
            strip.height - target.height >= PlatformLayout.minimumHitTarget * strip.resources.displayMetrics.density)) {
          revealTarget(region, target)
          group.alignRows(pane, target, room)
          rows = RowReveal(pane, room, group.height)
          return@readerGroup Unit
        }
        if (!group.revealFromStart) return@readerGroup null
        // A page gesture can stop between rows. On new focus, restore
        // the leading choices only if they fit with the entire action.
        val frame = Rect()
        target.getDrawingRect(frame)
        group.offsetDescendantRectToMyCoords(target, frame)
        // Reading back into an oversized first action normally aligns its end
        // and cuts through the title and any shorter actions beside it. Show
        // the first page on fresh focus, keeping the entire pane in the row.
        if (frame.top == PlatformLayout.zero && room > 0 && frame.height() > room) {
          frame.bottom = room
        }
        if (frame.top < 0 || frame.height() > room) return@readerGroup null
        val point = IntArray(2)
        pane.getLocationInWindow(point)
        val (_, paneY) = point
        val top = paneY + pane.paddingTop
        val end = paneY + pane.height - pane.paddingBottom
        target.getLocationInWindow(point)
        val (_, targetY) = point
        val atEnd = targetY + target.height >= end
        if (frame.bottom > room) {
          // When the final row enters from below, leave the preceding
          // row outside the pane if it would be cut by the upper edge.
          if (!atEnd || frame.bottom != group.height) return@readerGroup null
          val start = frame.bottom - room
          val edge = group.crossingRowBoundary(start, trailing = true)
          if (edge <= start || edge > frame.top) return@readerGroup null
          frame.bottom = edge + room
          group.requestRectangleOnScreen(frame, true)
          return@readerGroup Unit
        }
        // Show on screen can put a newly focused choice flush with the
        // lower edge. Fill the page with the group's remaining complete
        // rows, without advancing when focus is already inside the pane.
        val returning = targetY - frame.top < top
        frame.top = PlatformLayout.zero
        if (atEnd || returning) {
          val edge = group.crossingRowStart(room)
          // Returning from a later page can put the last few pixels of a
          // different choice under the footer. Include the space before
          // this group so that row stays offscreen until the next reveal.
          if (returning && edge >= frame.bottom) frame.top = edge - room
          if (atEnd) frame.bottom = maxOf(frame.bottom, edge)
        }
        group.requestRectangleOnScreen(frame, true)
        Unit
      }
      if (grouped == null) fittingCard(path)?.let { revealTarget(region, it) }
      revealTarget(region, target)
    }
    if (strip == null || start == null || start == strip.scrollX) return
    // Only remember a selection that the reader itself moved out of view.
    // Crossing multiple choices in the same strip is one visit.
    val selection = selectedControl(strip)
    val origin = prior?.takeIf {
      it.strip === strip && it.revealed == start && it.control === selection
    }?.origin ?: start
    displaced = if (selection != null && fits(strip, selection, origin) &&
      !fits(strip, selection, strip.scrollX)) {
      StripSelection(strip, selection, origin, strip.scrollX)
    } else null
  }

  private fun leaveStrip() {
    val saved = displaced ?: return
    // A clear can be followed by focus on the next choice in the same
    // dispatch. Wait for the destination before returning to the selection.
    saved.strip.post {
      if (displaced !== saved || focusedDescendant(saved.strip) != null) return@post
      displaced = null
      saved.restore()
    }
  }

  private fun checkVisibility(afterScroll: Boolean) {
    val target = path.firstOrNull() ?: return
    val region = path.last() as ViewGroup
    if (!target.hasReaderFocus()) return forget()
    if (!afterScroll) {
      val strip = path.firstOrNull { it is HorizontalScrollView } as? HorizontalScrollView
      strip?.resetFittingRail()
      if (path.firstOrNull() !== target) return
    }
    if (target.width <= 0 || target.height <= 0 || !target.isShown ||
      // Fixed actions can move outside the window without a scroll ancestor.
      !target.getGlobalVisibleRect(Rect()) ||
      outsideViewport(region, target, wholeRow = false, afterScroll = afterScroll && target !is MaterialRangeSlider)) {
      // Android can reject a clear or synchronously deliver a different
      // focus event. Keep tracking a rejected clear so a repeated focus
      // notification cannot undo the user's swipe.
      if (target is MaterialRangeSlider && target.hasThumbFocus()) {
        target.accessibilityNodeProvider?.performAction(0, AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS, null)
      } else {
        target.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS, null)
      }
      if (path.firstOrNull() === target && !target.hasReaderFocus()) forget()
    }
  }

  fun onEvent(region: ViewGroup, branch: View, type: Int) {
    when (type) {
      AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED -> {
        val target = focusedDescendant(branch)
        if (target === path.firstOrNull()) return
        if (target == null) return forget()
        track(region, target)
        reveal(region, target)
      }
      AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED -> {
        forget()
        leaveStrip()
      }
      AccessibilityEvent.TYPE_VIEW_SCROLLED -> {
        val prior = rows
        if (prior != null && !prior.stationary()) {
          rows = null
          // The JS layout callback may restore the lower edge *after*
          // pre-draw aligned the new pane. Accept that exact offset once.
          // A drag, focus change or different offset cancels the request.
          val target = path.firstOrNull()
          if (prior.receivedInset() && target != null && target.hasReaderFocus() && target.isShown) {
            val current = generation
            readerGroup(path) { group, room, pane ->
              val container = rowContainer(group, pane)
              if (pane === prior.pane && container != null) {
                val anchor = if (group.height <= room) group else target
                container.alignRows(pane, anchor, room, target)
                if (generation == current) rows = RowReveal(pane, room, container.height)
              }
              Unit
            }
          }
        }
        val saved = displaced
        if (saved != null && saved.strip.scrollX != saved.revealed) displaced = null
        checkVisibility(afterScroll = true)
      }
    }
  }
}

// A reader can reveal the last chip while Android is still measuring its
// wrapped label. Fabric may then resize just the content child. The strip
// keeps the old offset even when the whole row fits and focus is visible.
// Only a row with no horizontal travel has a single legal position.
private fun HorizontalScrollView.resetFittingRail() {
  if (scrollX == 0) return
  val content = getChildAt(0) ?: return
  val margins = content.layoutParams as? ViewGroup.MarginLayoutParams
  val horizontalMargins = margins?.let { it.leftMargin + it.rightMargin } ?: PlatformLayout.zero
  val room = width - paddingLeft - paddingRight - horizontalMargins
  if (content.width in 1..room) scrollTo(0, scrollY)
}

private class StripSelection(
  val strip: HorizontalScrollView,
  val control: View,
  val origin: Int,
  val revealed: Int
) {
  fun restore() {
    if (!strip.isShown || strip.scrollX != revealed || selectedControl(strip) !== control ||
      focusedDescendant(strip) != null || !fits(strip, control, origin) ||
      fits(strip, control, revealed)) return
    // Scrolling this axis directly leaves the surrounding feed untouched.
    strip.scrollTo(origin, strip.scrollY)
  }
}

private fun selectedControl(view: View): View? {
  if (view.visibility != View.VISIBLE ||
    view.importantForAccessibility == View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS) return null
  if (view.isSelected && (view.isClickable || view.isFocusable)) return view
  if (view is ViewGroup) {
    for (index in 0 until view.childCount) {
      selectedControl(view.getChildAt(index))?.let { return it }
    }
  }
  return null
}

private fun fits(strip: HorizontalScrollView, control: View, offset: Int): Boolean {
  val point = IntArray(2)
  strip.getLocationInWindow(point)
  val start = point[PlatformLayout.zero]
  control.getLocationInWindow(point)
  val left = point[PlatformLayout.zero] - start + strip.scrollX - offset
  return control.width > 0 && left >= strip.paddingLeft &&
    left + control.width <= strip.width - strip.paddingRight
}

/**
 * A standalone sheet owns its content frame. Listen on the original parent
 * of its measurement anchor instead of inserting a new layout boundary.
 * Only take an unused slot, and respect a later replacement on detach.
 */
internal class SheetScrollFocus : View.AccessibilityDelegate() {
  private var region: ViewGroup? = null
  private val focus = ScrollReaderFocus()

  fun attach(host: ViewGroup?) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || host == null || host.accessibilityDelegate != null) return
    region = host
    host.accessibilityDelegate = this
  }

  fun detach() {
    val host = region ?: return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && host.accessibilityDelegate === this) {
      host.accessibilityDelegate = null
    }
    focus.detach()
    region = null
  }

  override fun onRequestSendAccessibilityEvent(host: ViewGroup, child: View, event: AccessibilityEvent): Boolean {
    val accepted = super.onRequestSendAccessibilityEvent(host, child, event)
    // Keep observing the focused path after the initial reveal. A drag,
    // rotation or window resize may leave the old row mounted but hidden.
    if (accepted && host === region) focus.onEvent(host, child, event.eventType)
    return accepted
  }
}

// Material gives accessibility focus to the thumb, never to its host view.
// Follow the host's ancestors through a layout change just as for a real child.
@Suppress("DEPRECATION")
private fun MaterialRangeSlider.hasThumbFocus(): Boolean {
  val thumb = accessibilityNodeProvider?.findFocus(AccessibilityNodeInfo.FOCUS_ACCESSIBILITY) ?: return false
  return thumb.isAccessibilityFocused.also { thumb.recycle() }
}

private fun View.hasReaderFocus() = isAccessibilityFocused || (this is MaterialRangeSlider && hasThumbFocus())

private fun focusedDescendant(view: View): View? {
  if (view.visibility != View.VISIBLE ||
    view.importantForAccessibility == View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS) return null
  if (view.hasReaderFocus()) return view
  if (view is ViewGroup) {
    for (index in 0 until view.childCount) {
      focusedDescendant(view.getChildAt(index))?.let { return it }
    }
  }
  return null
}

private fun revealTarget(region: ViewGroup, target: View) {
  if (!outsideViewport(region, target, wholeRow = true)) return
  // Delegate scrolling to the platform so nested offsets and existing
  // scroll listeners follow exactly the same path as Show on screen.
  val frame = Rect()
  target.getDrawingRect(frame)
  target.requestRectangleOnScreen(frame, true)
}

// A wide action can keep most of its touch target in a rail while its title
// has already left the viewport. Ignore clipped padding, tiny drags and
// oversized titles that cannot fit even when the action is fully revealed.
private fun View.lostHorizontalLabel(viewport: Rect, point: IntArray): Boolean {
  if (this !is ViewGroup) return false
  val slop = ViewConfiguration.get(context).scaledTouchSlop
  for (index in 0 until childCount) {
    val label = getChildAt(index) as? TextView ?: continue
    if (label.visibility != View.VISIBLE || label.text.isNullOrEmpty() ||
      label.width <= 0 || label.width > viewport.width()) continue
    label.getLocationInWindow(point)
    if (point[0] < viewport.left - slop || point[0] + label.width > viewport.right + slop) return true
  }
  return false
}

private fun outsideViewport(
  region: ViewGroup,
  target: View,
  wholeRow: Boolean,
  afterScroll: Boolean = false
): Boolean {
  if (!target.isShown || target.width <= 0 || target.height <= 0) return false
  val point = IntArray(2)
  target.getLocationInWindow(point)
  val frame = Rect(point[0], point[1], point[0] + target.width, point[1] + target.height)
  var ancestor = target.parent
  var outside = false
  while (ancestor is View && ancestor !== region) {
    if (ancestor is ScrollView || ancestor is NestedScrollView || ancestor is HorizontalScrollView) {
      ancestor.getLocationInWindow(point)
      val viewport = Rect(point[0], point[1], point[0] + ancestor.width, point[1] + ancestor.height)
      // An enlarged row can exceed the scroll pane. Reveal as much as fits
      // on new focus, without moving a row that already fills the viewport.
      val clippedRow = wholeRow && if (ancestor is HorizontalScrollView) {
        minOf(frame.right, viewport.right) - maxOf(frame.left, viewport.left) <
          minOf(frame.width(), viewport.width())
      } else {
        minOf(frame.bottom, viewport.bottom) - maxOf(frame.top, viewport.top) <
          minOf(frame.height(), viewport.height())
      }
      if (clippedRow || !Rect.intersects(frame, viewport)) outside = true
      if (afterScroll && !outside && ancestor is HorizontalScrollView) {
        if ((frame.left < viewport.left || frame.right > viewport.right) &&
          target.lostHorizontalLabel(viewport, point)) outside = true
      } else if (afterScroll && !outside) {
        // A two-line list item can lose its title while a full touch target
        // remains. Keep that reading area together, with the existing slop
        // for small drags. Larger cards can still extend past the viewport.
        val visible = minOf(frame.bottom, viewport.bottom) - maxOf(frame.top, viewport.top)
        val density = target.resources.displayMetrics.density
        val readingHeight = PlatformLayout.twoLineListHeight * density
        val required = minOf(readingHeight, frame.height().toFloat(), viewport.height().toFloat())
        if (visible + ViewConfiguration.get(target.context).scaledTouchSlop < required) outside = true
      }
    }
    ancestor = ancestor.parent
  }
  // A recycled cell may have moved to another region since it gained focus.
  return ancestor === region && outside
}
