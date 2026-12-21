package ui.thestral.presentation

import android.app.Activity
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.filters.SdkSuppress
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.R
import com.facebook.react.uimanager.ReactAccessibilityDelegate.AccessibilityRole
import com.facebook.react.uimanager.ReactAccessibilityDelegate.Role
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MaterialTabOrderTest {
  @Test @SdkSuppress(minSdkVersion = 29)
  fun fabricCellsAndReplacedDelegatesAreProtectedBeforeDrawWithoutGlobalLayout() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val strip = HorizontalScrollView(activity)
        val row = FrameLayout(activity)
        strip.addView(row)
        activity.setContentView(strip)
        setTabReadingOrder(strip, false)
        val tab = FrameLayout(activity).apply { setTag(R.id.role, Role.TAB) }
        val label = TextView(activity).apply { text = "Media" }
        tab.addView(label)
        row.addView(tab)
        tab.isSelected = true
        val nested = HorizontalScrollView(activity)
        val separate = FrameLayout(activity).apply { setTag(R.id.role, Role.TAB) }
        nested.addView(separate)
        row.addView(nested)
        val original = View.AccessibilityDelegate()
        separate.accessibilityDelegate = original
        val observer = strip.viewTreeObserver
        @Suppress("DEPRECATION")
        fun checkSelection() {
          val event = AccessibilityEvent.obtain(AccessibilityEvent.TYPE_VIEW_SELECTED)
          try {
            assertFalse("A passive label repeated its selection before draw",
              tab.accessibilityDelegate?.onRequestSendAccessibilityEvent(tab, label, event) ?: true)
          } finally {
            event.recycle()
          }
        }
        // Fabric commits directly into a measured parent. No global layout occurs.
        observer.dispatchOnPreDraw()
        checkSelection()
        tab.accessibilityDelegate = original
        observer.dispatchOnPreDraw()
        checkSelection()
        val wrapped = tab.accessibilityDelegate
        observer.dispatchOnPreDraw()
        assertTrue(tab.accessibilityDelegate === wrapped)
        assertTrue(separate.accessibilityDelegate === original)
        setRailReadingOrder(strip, false)
        tab.accessibilityDelegate = original
        observer.dispatchOnPreDraw()
        assertTrue(tab.accessibilityDelegate === original)
        setTabReadingOrder(strip, false)
        (strip.parent as ViewGroup).removeView(strip)
        tab.accessibilityDelegate = original
        observer.dispatchOnPreDraw()
        assertTrue(tab.accessibilityDelegate === original)
      }
    }
  }

  @Test @SdkSuppress(minSdkVersion = 29)
  fun lateAndReusedTabsKeepOneSelectionAfterTheHostDelegateChanges() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val strip = HorizontalScrollView(activity)
        val row = FrameLayout(activity)
        strip.addView(row)
        activity.setContentView(strip)
        // The recycler can publish the viewport before the later cells.
        setTabReadingOrder(strip, false)
        val tab = FrameLayout(activity).apply { setTag(R.id.role, Role.TAB) }
        val label = TextView(activity).apply { text = "Media" }
        tab.addView(label)
        row.addView(tab)
        tab.isSelected = true
        var forwarded = 0
        val replacement = object : View.AccessibilityDelegate() {
          override fun onRequestSendAccessibilityEvent(host: ViewGroup, child: View, event: AccessibilityEvent): Boolean {
            forwarded++
            return event.eventType != AccessibilityEvent.TYPE_VIEW_SCROLLED
          }
        }
        @Suppress("DEPRECATION")
        fun forwards(type: Int): Boolean {
          val event = AccessibilityEvent.obtain(type)
          try {
            return tab.accessibilityDelegate?.onRequestSendAccessibilityEvent(tab, label, event) ?: true
          } finally {
            event.recycle()
          }
        }
        strip.viewTreeObserver.dispatchOnGlobalLayout()
        assertFalse("A late label must not repeat its tab's selection", forwards(AccessibilityEvent.TYPE_VIEW_SELECTED))
        tab.accessibilityDelegate = replacement
        strip.viewTreeObserver.dispatchOnGlobalLayout()
        strip.viewTreeObserver.dispatchOnGlobalLayout()
        assertFalse(forwards(AccessibilityEvent.TYPE_VIEW_SELECTED))
        assertFalse(forwards(AccessibilityEvent.TYPE_VIEW_SCROLLED))
        assertTrue(forwards(AccessibilityEvent.TYPE_VIEW_CLICKED))
        assertEquals(3, forwarded)
        setRailReadingOrder(strip, false)
        tab.accessibilityDelegate = replacement
        strip.viewTreeObserver.dispatchOnGlobalLayout()
        assertTrue("A reused rail owns its delegate", tab.accessibilityDelegate === replacement)
        setTabReadingOrder(strip, false)
        val observer = strip.viewTreeObserver
        (strip.parent as ViewGroup).removeView(strip)
        tab.accessibilityDelegate = replacement
        observer.dispatchOnGlobalLayout()
        assertTrue("Detached cells no longer belong to the strip", tab.accessibilityDelegate === replacement)
      }
    }
  }

  @Test @SdkSuppress(minSdkVersion = 29)
  fun selectedTabOwnsItsLabelAndPreservesIndependentActionsAndDelegateDecisions() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val strip = HorizontalScrollView(activity)
        val row = FrameLayout(activity)
        val tab = FrameLayout(activity).apply { setTag(R.id.role, Role.TAB) }
        val label = TextView(activity).apply {
          text = "Media"
          isFocusable = true
        }
        val caption = FrameLayout(activity).apply { addView(label) }
        val decoration = View(activity)
        val action = FrameLayout(activity).apply { addView(Button(activity)) }
        strip.addView(row)
        row.addView(tab)
        tab.addView(caption)
        tab.addView(decoration)
        tab.addView(action)
        val sent = mutableListOf<Int>()
        val requested = mutableListOf<Int>()
        tab.accessibilityDelegate = object : View.AccessibilityDelegate() {
          override fun sendAccessibilityEvent(host: View, eventType: Int) {
            sent.add(eventType)
          }

          override fun onRequestSendAccessibilityEvent(host: ViewGroup, child: View, event: AccessibilityEvent): Boolean {
            requested.add(event.eventType)
            return event.eventType != AccessibilityEvent.TYPE_VIEW_SCROLLED
          }
        }
        setTabReadingOrder(strip, false)
        setTabReadingOrder(strip, true)
        @Suppress("DEPRECATION")
        fun forwards(child: View, type: Int): Boolean {
          val event = AccessibilityEvent.obtain(type)
          try {
            return tab.accessibilityDelegate!!.onRequestSendAccessibilityEvent(tab, child, event)
          } finally {
            event.recycle()
          }
        }
        val selected = AccessibilityEvent.TYPE_VIEW_SELECTED
        tab.isSelected = true
        assertTrue(label.isSelected)
        sent.clear()
        tab.sendAccessibilityEvent(selected)
        assertEquals(listOf(selected), sent)
        assertFalse(forwards(caption, selected))
        assertFalse(forwards(decoration, selected))
        assertTrue(forwards(action, selected))
        assertEquals(listOf(selected, selected, selected), requested)
        assertTrue(forwards(caption, AccessibilityEvent.TYPE_VIEW_CLICKED))
        assertTrue(forwards(caption, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED))
        assertFalse(forwards(caption, AccessibilityEvent.TYPE_VIEW_SCROLLED))
        decoration.isSelected = false
        assertTrue(forwards(decoration, selected))
        tab.isSelected = false
        caption.isSelected = true
        assertTrue(forwards(caption, selected))
        tab.isSelected = true
        tab.setTag(R.id.role, Role.BUTTON)
        assertTrue(forwards(caption, selected))
      }
    }
  }

  @Test @SdkSuppress(minSdkVersion = 29)
  fun showingAFullPageTabKeepsItsGuttersAndPreservesTheExistingActionDelegate() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val strip = HorizontalScrollView(activity).apply {
          layoutDirection = View.LAYOUT_DIRECTION_LTR
          isHorizontalFadingEdgeEnabled = false
        }
        val content = FrameLayout(activity)
        val layer = FrameLayout(activity)
        activity.setContentView(strip)
        strip.addView(content, 3220, 150)
        content.addView(layer, 3220, 150)
        var clicks = 0
        val tabs = List(3) { index ->
          Button(activity).apply {
            setTag(R.id.role, Role.TAB)
            accessibilityDelegate = object : View.AccessibilityDelegate() {
              override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
                if (action != AccessibilityNodeInfo.ACTION_CLICK) return false
                clicks++
                return true
              }
            }
            layer.addView(this, FrameLayout.LayoutParams(1059, 126, Gravity.LEFT).apply {
              leftMargin = 11 + 1070 * index
            })
          }
        }
        val exact = View.MeasureSpec.EXACTLY
        strip.measure(View.MeasureSpec.makeMeasureSpec(1080, exact), View.MeasureSpec.makeMeasureSpec(150, exact))
        strip.layout(0, 0, 1080, 150)
        val show = AccessibilityNodeInfo.AccessibilityAction.ACTION_SHOW_ON_SCREEN.id
        for (rtl in listOf(false, true)) {
          setTabReadingOrder(strip, rtl)
          setTabReadingOrder(strip, rtl)
          strip.scrollTo(if (rtl) 2140 else 0, 0)
          assertTrue(tabs[1].performAccessibilityAction(show, null))
          assertTrue(tabs.first().right <= strip.scrollX)
          assertTrue(tabs.last().left >= strip.scrollX + strip.width)
          assertTrue(tabs[1].left > strip.scrollX)
          assertTrue(tabs[1].right < strip.scrollX + strip.width)
          assertTrue(tabs[1].performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null))
        }
        assertEquals(2, clicks)
        val position = strip.scrollX
        tabs[2].setTag(R.id.role, Role.BUTTON)
        assertFalse(tabs[2].performAccessibilityAction(show, null))
        assertEquals(position, strip.scrollX)
        tabs[0].layout(11, 0, 211, 126)
        assertFalse(tabs[0].performAccessibilityAction(show, null))
        assertEquals(position, strip.scrollX)
      }
    }
  }

  @Test fun aLaterPhysicalCellLayoutKeepsTheRequestedTabOrderUntilReuse() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val strip = HorizontalScrollView(activity).apply { layoutDirection = View.LAYOUT_DIRECTION_LTR }
        val content = FrameLayout(activity)
        val layer = FrameLayout(activity).apply { layoutDirection = View.LAYOUT_DIRECTION_LTR }
        activity.setContentView(strip)
        strip.addView(content, 600, 120)
        content.addView(layer, 600, 120)
        val tabs = List(5) { index ->
          val cell = FrameLayout(activity).apply {
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
            layoutDirection = View.LAYOUT_DIRECTION_LTR
            layer.addView(this, FrameLayout.LayoutParams(120, 96, Gravity.LEFT).apply { leftMargin = index * 120 })
          }
          Button(activity).apply {
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
            setTag(R.id.role, Role.TAB)
            cell.addView(this, 120, 96)
          }
        }
        fun physicalLayout(height: Int) {
          // Fabric assigns the physical direction before measuring the
          // cell layer, even if the scroll host has not changed size.
          layer.layoutDirection = View.LAYOUT_DIRECTION_LTR
          val exact = View.MeasureSpec.EXACTLY
          layer.measure(View.MeasureSpec.makeMeasureSpec(600, exact), View.MeasureSpec.makeMeasureSpec(height, exact))
          layer.layout(0, 0, 600, height)
        }
        fun traversal() = ArrayList<View>().also { layer.addChildrenForAccessibility(it) }
        physicalLayout(96)
        setTabReadingOrder(strip, rtl = true)
        assertEquals(tabs.reversed(), traversal())
        physicalLayout(101)
        assertEquals(tabs.reversed(), traversal())
        assertEquals(View.LAYOUT_DIRECTION_LTR, strip.layoutDirection)
        assertEquals(View.LAYOUT_DIRECTION_LTR, content.layoutDirection)
        assertEquals(listOf(0, 120, 240, 360, 480), tabs.map { (it.parent as View).left })
        setTabReadingOrder(strip, rtl = false)
        physicalLayout(112)
        assertEquals(tabs, traversal())
        setTabReadingOrder(strip, rtl = true)
        content.removeView(layer)
        physicalLayout(115)
        assertEquals(View.LAYOUT_DIRECTION_LTR, layer.layoutDirection)
      }
    }
  }

  @Test fun selectionTransfersOnlyAnExistingReaderCursorInTheSameTabRow() = withInputReader {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var selected: Button
      lateinit var other: Button
      lateinit var accessory: Button
      lateinit var unrelatedTab: Button
      scenario.onActivity { activity ->
        val page = LinearLayout(activity).apply { orientation = LinearLayout.VERTICAL }
        val row = LinearLayout(activity)
        fun tab() = Button(activity).apply {
          text = "Destination"
          setTag(R.id.accessibility_role, AccessibilityRole.TAB)
        }
        selected = tab()
        other = tab()
        unrelatedTab = tab()
        accessory = Button(activity).apply { text = "Action" }
        row.addView(selected, 180, 120)
        row.addView(other, 180, 120)
        row.addView(accessory, 180, 120)
        page.addView(unrelatedTab)
        page.addView(row)
        activity.setContentView(page)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity {
        selected.isSelected = true
        assertFalse(focusSelectedTab(selected))
        assertTrue(requestReaderFocus(unrelatedTab))
        assertFalse(focusSelectedTab(selected))
        assertTrue(unrelatedTab.isAccessibilityFocused)
        assertTrue(requestReaderFocus(accessory))
        assertFalse(focusSelectedTab(selected))
        assertTrue(accessory.isAccessibilityFocused)
        assertTrue(requestReaderFocus(other))
        selected.isSelected = false
        assertFalse("Ignore a superseded selection", focusSelectedTab(selected))
        selected.isSelected = true
        selected.isEnabled = false
        assertFalse(focusSelectedTab(selected))
        selected.isEnabled = true
        selected.visibility = View.INVISIBLE
        assertFalse(focusSelectedTab(selected))
        selected.visibility = View.VISIBLE
        assertTrue(other.isAccessibilityFocused)
        assertTrue(focusSelectedTab(selected))
        assertTrue(selected.isAccessibilityFocused)
        assertFalse(other.isAccessibilityFocused)
        assertFalse(focusSelectedTab(selected))
        scheduleTabFocus(other)
        selected.isSelected = false
        other.isSelected = true
        other.viewTreeObserver.dispatchOnPreDraw()
        assertTrue("React can commit selection after the command arrives", other.isAccessibilityFocused)
        scheduleTabFocus(selected)
        selected.isSelected = true
        other.isSelected = false
        assertTrue(requestReaderFocus(accessory))
        selected.viewTreeObserver.dispatchOnPreDraw()
        assertTrue("A later move into content takes priority", accessory.isAccessibilityFocused)
      }
    }
  }

  @Test fun mirroredCardActionsTraverseFromTheRightWithoutReorderingTheCardInterior() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val strip = HorizontalScrollView(activity).apply { layoutDirection = View.LAYOUT_DIRECTION_LTR }
        val content = FrameLayout(activity)
        val layer = FrameLayout(activity).apply { layoutDirection = View.LAYOUT_DIRECTION_LTR }
        activity.setContentView(strip)
        strip.addView(content, 540, 120)
        content.addView(layer, 540, 120)
        // The initial load can precede the cell commit.
        setRailReadingOrder(strip, rtl = true)
        val cards = listOf(0, 180, 360).map { x ->
          FrameLayout(activity).apply {
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
            layoutDirection = View.LAYOUT_DIRECTION_LTR
            layer.addView(this, FrameLayout.LayoutParams(180, 120, Gravity.LEFT).apply { leftMargin = x })
          }
        }
        val actions = cards.map { card ->
          Button(activity).apply {
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
            setTag(R.id.role, Role.BUTTON)
            card.addView(this, 180, 100)
          }
        }
        fun measure() {
          val exact = View.MeasureSpec.EXACTLY
          strip.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(120, exact))
          strip.layout(0, 0, 400, 120)
        }
        fun traversal() = ArrayList<View>().also { layer.addChildrenForAccessibility(it) }
        measure()
        strip.scrollTo(140, 0)
        setTabReadingOrder(strip, rtl = true)
        assertEquals(actions, traversal())
        setRailReadingOrder(strip, rtl = true)
        measure()
        assertEquals(actions.reversed(), traversal())
        assertEquals(listOf(0, 180, 360), cards.map { it.left })
        assertEquals(140, strip.scrollX)
        assertEquals(View.LAYOUT_DIRECTION_LTR, content.layoutDirection)
        for (card in cards) assertEquals(View.LAYOUT_DIRECTION_LTR, card.layoutDirection)
        setRailReadingOrder(strip, rtl = false)
        measure()
        assertEquals(actions, traversal())
        assertEquals(140, strip.scrollX)
      }
    }
  }

  @Test fun aMirroredRailReadsItsLeadingMenuBeforeItsRecycledChoices() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val strip = HorizontalScrollView(activity).apply { layoutDirection = View.LAYOUT_DIRECTION_LTR }
        val content = FrameLayout(activity)
        val layer = FrameLayout(activity).apply {
          importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }
        activity.setContentView(strip)
        strip.addView(content, 600, 120)
        content.addView(layer, FrameLayout.LayoutParams(480, 120, Gravity.LEFT))
        fun action(parent: FrameLayout, x: Int) = Button(activity).apply {
          importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
          setTag(R.id.role, Role.BUTTON)
          parent.addView(this, FrameLayout.LayoutParams(120, 100, Gravity.LEFT).apply { leftMargin = x })
        }
        val choices = List(4) { index -> action(layer, index * 120) }
        val menu = action(content, 480)
        fun measure() {
          val exact = View.MeasureSpec.EXACTLY
          strip.measure(View.MeasureSpec.makeMeasureSpec(520, exact), View.MeasureSpec.makeMeasureSpec(120, exact))
          strip.layout(0, 0, 520, 120)
        }
        fun order() = ArrayList<View>().also { content.addChildrenForAccessibility(it) }
        measure()
        strip.scrollTo(80, 0)
        setRailReadingOrder(strip, rtl = true)
        measure()
        assertEquals(listOf(menu) + choices.reversed(), order())
        assertEquals(480, menu.left)
        assertEquals(80, strip.scrollX)
        assertEquals(View.LAYOUT_DIRECTION_LTR, strip.layoutDirection)
        setRailReadingOrder(strip, rtl = false)
        measure()
        assertEquals(choices + menu, order())
        setRailReadingOrder(strip, rtl = true)
        content.removeView(menu)
        setRailReadingOrder(strip, rtl = true)
        measure()
        assertEquals(choices.reversed(), order())
        assertEquals(View.LAYOUT_DIRECTION_LTR, content.layoutDirection)
      }
    }
  }

  @Test fun mirroredTabsTraverseFromTheRightWithoutMovingTheScrollAxis() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val strip = HorizontalScrollView(activity).apply { layoutDirection = View.LAYOUT_DIRECTION_LTR }
        val content = FrameLayout(activity)
        val layer = FrameLayout(activity).apply { layoutDirection = View.LAYOUT_DIRECTION_LTR }
        val header = FrameLayout(activity)
        activity.setContentView(strip)
        strip.addView(content, 560, 100)
        content.addView(layer, 540, 100)
        content.addView(header, FrameLayout.LayoutParams(20, 100).apply { leftMargin = 540 })
        val cells = listOf(0, 180, 360).map { x ->
          Button(activity).apply {
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
            setTag(R.id.role, Role.TAB)
            layer.addView(this, FrameLayout.LayoutParams(180, 100, Gravity.LEFT).apply { leftMargin = x })
          }
        }
        fun measure() {
          val exact = View.MeasureSpec.EXACTLY
          strip.measure(View.MeasureSpec.makeMeasureSpec(420, exact), View.MeasureSpec.makeMeasureSpec(100, exact))
          strip.layout(0, 0, 420, 100)
        }
        fun traversal() = ArrayList<View>().also { layer.addChildrenForAccessibility(it) }
        measure()
        strip.scrollTo(140, 0)
        assertEquals(cells, traversal())
        setTabReadingOrder(strip, rtl = true)
        measure()
        assertEquals(cells.reversed(), traversal())
        assertEquals(listOf(0, 180, 360), cells.map { it.left })
        assertEquals(140, strip.scrollX)
        assertEquals(View.LAYOUT_DIRECTION_LTR, strip.layoutDirection)
        assertEquals(View.LAYOUT_DIRECTION_LTR, content.layoutDirection)
        assertEquals(View.LAYOUT_DIRECTION_LTR, header.layoutDirection)
        // The physical scroll host may be recycled across a locale change.
        setTabReadingOrder(strip, rtl = false)
        measure()
        assertEquals(cells, traversal())
        assertEquals(140, strip.scrollX)
        setTabReadingOrder(strip, rtl = true)
        measure()
        assertEquals(cells.reversed(), traversal())
      }
    }
  }
}
