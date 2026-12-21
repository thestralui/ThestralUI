package ui.thestral.presentation

import android.content.Context
import android.graphics.Rect
import android.os.Bundle
import android.view.View
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction
import android.view.accessibility.AccessibilityNodeInfo.RangeInfo
import android.widget.SeekBar
import androidx.annotation.Keep
import com.facebook.react.views.view.ReactViewGroup
import expo.modules.kotlin.viewevent.EventDispatcher
import kotlin.math.roundToInt

/** The reader sees one-based page numbers. The controlled component uses zero-based indices. */
internal class PageAdjustments {
  var page = 0
  var count = 0
    set(value) {
      if (field != value) {
        requested = null
        readerSelection = null
      }
      field = value
    }
  var revision = 0
    private set
  private var tracksRevisions = false
  private var requested: Int? = null
  private var readerSelection: Int? = null
  private val current get() = requested ?: page

  // A service can send several adjustments before React commits even one.
  // Only the latest reply can resume control, including a declined change.
  fun acknowledge(value: Int) {
    tracksRevisions = true
    if (value < revision) return
    revision = value
    requested = null
  }

  // React can apply the revision before the page or its accessible name.
  // Consume only after the whole prop transaction, including a refusal.
  fun consumeReaderSelection(): Boolean {
    if (requested != null) return false
    val target = readerSelection ?: return false
    readerSelection = null
    return valid && page == target
  }

  private val valid get() = count > 1 && page in 0 until count

  @Suppress("DEPRECATION")
  fun describe(info: AccessibilityNodeInfo) {
    if (!valid) return
    info.className = SeekBar::class.java.name
    info.rangeInfo = RangeInfo.obtain(RangeInfo.RANGE_TYPE_INT, 1f, count.toFloat(), (page + 1).toFloat())
    if (!info.isEnabled) return
    if (current < count - 1) info.addAction(AccessibilityAction.ACTION_SCROLL_FORWARD)
    if (current > 0) info.addAction(AccessibilityAction.ACTION_SCROLL_BACKWARD)
    info.addAction(AccessibilityAction.ACTION_SET_PROGRESS)
  }

  fun perform(action: Int, args: Bundle?, enabled: Boolean, select: (Int) -> Unit): Boolean? {
    val target = when (action) {
      AccessibilityAction.ACTION_SCROLL_FORWARD.id -> current + 1
      AccessibilityAction.ACTION_SCROLL_BACKWARD.id -> current - 1
      AccessibilityAction.ACTION_SET_PROGRESS.id -> {
        val value = args?.getFloat(AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE, Float.NaN)
          ?: return false
        if (!value.isFinite() || value < 1f || value > count.toFloat()) return false
        value.roundToInt() - 1
      }
      else -> return null
    }
    if (!enabled || !valid || target !in 0 until count || target == current) return false
    if (tracksRevisions) {
      requested = target
      revision++
    }
    readerSelection = target
    select(target)
    return true
  }
}

// A service can adjust a partially visible control without first focusing
// it. Reveal its whole target so the centred marks show the new selection.
// Never follow a passive change from autoplay or undo a manual scroll.
internal fun View.revealPageControl() {
  val frame = Rect()
  if (!getLocalVisibleRect(frame) || (frame.width() == width && frame.height() == height)) return
  getDrawingRect(frame)
  requestRectangleOnScreen(frame, true)
}

/**
 * React's adjustable delegate dispatches scroll events and then returns the
 * superclass response. A plain group declines that response, so services retry
 * a successful adjustment. Own the request and its reply in the same host.
 */
@Keep
class MaterialPageControl(context: Context) : ReactViewGroup(context) {
  internal val adjustments = PageAdjustments()
  private val onPageChange by EventDispatcher<Map<String, Int>>()
  private var reportedPage = 0
  private var reportedCount = 0

  internal fun refreshRange() {
    val selected = adjustments.consumeReaderSelection()
    if (reportedPage == adjustments.page && reportedCount == adjustments.count) return
    reportedPage = adjustments.page
    reportedCount = adjustments.count
    if (!isAttachedToWindow) return
    // SeekBar selections give a reader the committed page and label together.
    // Passive changes (including autoplay) should only refresh the range.
    sendAccessibilityEvent(if (selected) AccessibilityEvent.TYPE_VIEW_SELECTED
      else AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
  }

  override fun onInitializeAccessibilityEvent(event: AccessibilityEvent) {
    super.onInitializeAccessibilityEvent(event)
    if (event.eventType != AccessibilityEvent.TYPE_VIEW_SELECTED) return
    event.className = SeekBar::class.java.name
    event.itemCount = adjustments.count
    event.currentItemIndex = adjustments.page
  }

  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    adjustments.describe(info)
  }

  override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
    return adjustments.perform(action, arguments, isEnabled && isShown && isAttachedToWindow) { page ->
      revealPageControl()
      onPageChange(mapOf("page" to page, "revision" to adjustments.revision))
    } ?: super.performAccessibilityAction(action, arguments)
  }
}
