package ui.thestral.presentation

import android.app.Activity
import android.graphics.Rect
import android.os.Bundle
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction
import android.widget.FrameLayout
import android.widget.ScrollView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MaterialPageControlTest {
  private val pages = PageAdjustments().apply { count = 1000 }
  private val next = AccessibilityAction.ACTION_SCROLL_FORWARD
  private val previous = AccessibilityAction.ACTION_SCROLL_BACKWARD
  private val seek = AccessibilityAction.ACTION_SET_PROGRESS
  private val changes = mutableListOf<Int>()

  @Test fun onlyTheLastCommittedReaderAdjustmentReportsASelection() {
    pages.count = 4
    pages.acknowledge(0)
    assertEquals(true, pages.perform(next.id, null, true, changes::add))
    assertEquals(true, pages.perform(next.id, null, true, changes::add))
    pages.page = 1
    pages.acknowledge(1)
    assertFalse(pages.consumeReaderSelection())
    pages.acknowledge(2)
    pages.page = 2
    assertTrue(pages.consumeReaderSelection())
    assertFalse(pages.consumeReaderSelection())

    // Declining a change must not announce a later autoplay update.
    assertEquals(true, pages.perform(previous.id, null, true, changes::add))
    pages.acknowledge(3)
    assertFalse(pages.consumeReaderSelection())
    pages.page = 1
    assertFalse(pages.consumeReaderSelection())
    assertEquals(true, pages.perform(previous.id, null, true, changes::add))
    pages.count = 3
    pages.page = 0
    pages.acknowledge(4)
    assertFalse(pages.consumeReaderSelection())
  }

  @Test fun partialPageAdjustmentRevealsTheMarksWithoutMovingAnAlreadyVisibleControl() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val feed = ScrollView(activity)
        val content = FrameLayout(activity)
        val pager = View(activity)
        activity.setContentView(feed)
        feed.addView(content)
        content.addView(View(activity), 400, 900)
        content.addView(pager, FrameLayout.LayoutParams(210, 126).apply { topMargin = 263 })
        val exact = View.MeasureSpec.EXACTLY
        feed.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
        feed.layout(0, 0, 400, 300)
        val visible = Rect()
        assertTrue(pager.getLocalVisibleRect(visible))
        assertEquals(37, visible.height())
        pager.revealPageControl()
        assertTrue(pager.getLocalVisibleRect(visible))
        assertEquals(pager.height, visible.height())
        val settled = feed.scrollY
        pager.revealPageControl()
        assertEquals(settled, feed.scrollY)
        feed.scrollTo(0, 600)
        pager.revealPageControl()
        assertEquals(600, feed.scrollY)
      }
    }
  }

  private fun perform(action: AccessibilityAction, value: Float? = null, enabled: Boolean = true) =
    pages.perform(action.id, value?.let { Bundle().apply {
      putFloat(AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE, it)
    } }, enabled) { index ->
      changes.add(index)
      pages.page = index
    }

  @Test fun onlyHandledMovesAreAcknowledged() {
    assertEquals(false, perform(previous))
    assertEquals(true, perform(next))
    assertEquals(true, perform(next))
    assertEquals(true, perform(previous))
    assertEquals(true, perform(seek, 1000f))
    assertEquals(false, perform(next))
    assertEquals(false, perform(previous, enabled = false))
    assertEquals(false, perform(seek, Float.NaN))
    assertEquals(false, perform(seek, 0f))
    assertEquals(false, perform(seek, 1000f))
    assertNull(perform(AccessibilityAction.ACTION_ACCESSIBILITY_FOCUS))
    assertEquals(listOf(1, 2, 1, 999), changes)
  }

  @Test fun rapidAdjustmentsUseTheLastRequestUntilItsOwnerResponds() {
    pages.count = 4
    pages.acknowledge(0)
    fun send(action: AccessibilityAction) = pages.perform(action.id, null, true) { changes.add(it) }
    repeat(3) { assertEquals(true, send(next)) }
    assertEquals(false, send(next))
    assertEquals(listOf(1, 2, 3), changes)
    pages.page = 1
    pages.acknowledge(1)
    assertEquals(true, send(previous))
    assertEquals(2, changes.last())
    assertEquals(4, pages.revision)
    // The owner declined the last move. Reconcile with its controlled page.
    pages.page = 3
    pages.acknowledge(4)
    assertEquals(false, send(next))
    assertEquals(true, send(previous))
    assertEquals(true, send(previous))
    assertEquals(true, send(next))
    assertEquals(listOf(2, 1, 2), changes.takeLast(3))
    pages.count = 2
    pages.page = 0
    assertEquals(true, send(next))
    assertEquals(1, changes.last())
  }

  @Suppress("DEPRECATION")
  @Test fun pendingEndpointAdvertisesOnlyTheMoveItCanPerform() {
    pages.count = 2
    pages.acknowledge(0)
    assertEquals(true, pages.perform(next.id, null, true) { changes.add(it) })
    for (waiting in listOf(true, false)) {
      if (!waiting) pages.acknowledge(1)
      val info = AccessibilityNodeInfo.obtain()
      try {
        info.isEnabled = true
        pages.describe(info)
        assertEquals(1f, requireNotNull(info.rangeInfo).current, 0f)
        assertEquals(waiting, previous in info.actionList)
        assertEquals(!waiting, next in info.actionList)
      } finally {
        info.recycle()
      }
    }
  }

  @Test fun seekingBetweenCommitsUsesTheSameCursorAsRelativeMoves() {
    pages.acknowledge(0)
    val args = Bundle().apply { putFloat(AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE, 999f) }
    assertEquals(true, pages.perform(seek.id, args, true, changes::add))
    assertEquals(false, pages.perform(seek.id, args, true, changes::add))
    assertEquals(true, pages.perform(next.id, null, true, changes::add))
    assertEquals(false, pages.perform(next.id, null, true, changes::add))
    assertEquals(listOf(998, 999), changes)
  }

  @Suppress("DEPRECATION")
  @Test fun advertisedRangeAndEndpointsMatchTheActions() {
    for (index in listOf(0, 1, 999)) {
      pages.page = index
      val node = AccessibilityNodeInfo.obtain()
      try {
        node.isEnabled = true
        pages.describe(node)
        val range = requireNotNull(node.rangeInfo)
        assertEquals(1f, range.min, 0f)
        assertEquals(1000f, range.max, 0f)
        assertEquals((index + 1).toFloat(), range.current, 0f)
        assertEquals(index > 0, previous in node.actionList)
        assertEquals(index < 999, next in node.actionList)
        assertTrue(seek in node.actionList)
      } finally {
        node.recycle()
      }
    }
    pages.count = 1
    assertFalse(perform(previous)!!)
  }
}
