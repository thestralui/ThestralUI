package ui.thestral.presentation

import android.app.Activity
import android.app.Dialog
import android.content.Context
import android.graphics.Rect
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.view.Gravity
import android.view.ContextThemeWrapper
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeProvider
import android.widget.Button
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ScrollView
import android.widget.TextView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.JavaOnlyMap
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import com.facebook.react.uimanager.ReactAccessibilityDelegate.AccessibilityRole
import com.facebook.react.views.view.ReactViewGroup
import com.facebook.react.views.view.ReactViewManager
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MaterialFocusRegionTest {
  @Test fun changingReactChoicesRefreshesOnlyTheFormerSelectionAfterMount() {
    ReactNativeFeatureFlagsForTests.setUp()
    val runner = InstrumentationRegistry.getInstrumentation()
    checkNotNull(runner.uiAutomation.serviceInfo)
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var row: FrameLayout
      lateinit var choices: List<ReactViewGroup>
      val manager = ReactViewManager()
      val refreshed = mutableListOf<Int>()
      val clicks = mutableListOf<Int>()
      fun select(index: Int, selected: Boolean) {
        manager.setViewState(choices[index], JavaOnlyMap.of("selected", selected))
      }
      scenario.onActivity { activity ->
        val context = BridgeReactContext(activity)
        val region = MaterialFocusRegion(context)
        row = FrameLayout(activity)
        region.addView(row)
        activity.setContentView(MaterialFocusRegion(context).apply { addView(region) })
        choices = List(4) { index ->
          ReactViewGroup(context).apply {
            id = View.generateViewId()
            isClickable = true
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
            row.addView(this, FrameLayout.LayoutParams(100, 100).apply { leftMargin = index * 100 })
          }
        }
        for (index in choices.indices) select(index, index != 1)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        row.measure(View.MeasureSpec.makeMeasureSpec(400, View.MeasureSpec.EXACTLY),
          View.MeasureSpec.makeMeasureSpec(100, View.MeasureSpec.EXACTLY))
        row.layout(0, 0, 400, 100)
        for ((index, choice) in choices.withIndex()) {
          choice.accessibilityDelegate = object : View.AccessibilityDelegate() {
            override fun sendAccessibilityEventUnchecked(host: View, event: AccessibilityEvent) {
              if (event.eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED &&
                event.contentChangeTypes == AccessibilityEvent.CONTENT_CHANGE_TYPE_SUBTREE) {
                refreshed.add(index)
                assertFalse(host.isSelected)
                assertTrue(choices[1].isSelected)
              }
              if (event.eventType == AccessibilityEvent.TYPE_VIEW_CLICKED) clicks.add(index)
              super.sendAccessibilityEventUnchecked(host, event)
            }
          }
        }
        select(0, false)
        select(1, true)
        select(2, false)
        select(2, true)
        select(3, false)
        row.removeView(choices[3])
        assertTrue(refreshed.isEmpty())
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertEquals(listOf(0), refreshed)
        assertTrue(clicks.isEmpty())
        assertFalse(choices[0].isAccessibilityFocused)
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun detachedPresentationRevealsClippedChoicesOnlyOnFreshReaderFocus() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var modal: Dialog
      lateinit var pane: ScrollView
      lateinit var option: Button
      scenario.onActivity { activity ->
        modal = Dialog(activity)
        pane = ScrollView(activity)
        val choices = FrameLayout(activity)
        option = object : Button(activity) {
          override fun isAccessibilityFocused() = true
        }
        pane.addView(choices, 400, 900)
        choices.addView(View(activity), 400, 900)
        choices.addView(option, FrameLayout.LayoutParams(400, 106).apply { topMargin = 420 })
        modal.setContentView(pane)
        modal.show()
      }
      // A new dialog attaches on the next traversal. A hidden view
      // must never cause a reveal, even on a synthetic focus event.
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity { activity ->
        val content = requireNotNull(modal.findViewById<ViewGroup>(android.R.id.content))
        val original = content.accessibilityDelegate
        try {
          assertFalse(content.rootView === activity.window.decorView)
          assertTrue(option.isShown)
          attachPresentationContent(content)
          fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
          pane.measure(exact(400), exact(300))
          pane.layout(0, 0, 400, 300)
          fun send(type: Int) {
            val event = AccessibilityEvent.obtain(type)
            try {
              assertTrue(content.onRequestSendAccessibilityEvent(pane, event))
            } finally {
              event.recycle()
            }
          }
          // Enter a 79 px fragment at the lower edge, then a 60 px
          // fragment at the upper edge after scrolling to a later choice.
          for ((offset, visible) in listOf(199 to 79, 466 to 60)) {
            pane.scrollTo(0, offset)
            assertEquals(visible, minOf(option.bottom, offset + pane.height) - maxOf(option.top, offset))
            send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
            assertTrue("Expected full option at offset $offset, got ${pane.scrollY} with ${content.accessibilityDelegate}",
              option.top >= pane.scrollY && option.bottom <= pane.scrollY + pane.height)
            pane.scrollTo(0, offset)
            send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
            assertEquals("Repeated events must respect a manual scroll", offset, pane.scrollY)
            send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
          }
        } finally {
          modal.dismiss()
        }
        assertSame(original, content.accessibilityDelegate)
      }
    }
  }

  @Test fun navigationPaneClipsReaderBoundsAfterResizeWithoutUnmountingRows() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        // Fabric leaves child clipping off on the scroll view and its ancestors.
        val host = FrameLayout(activity).apply { clipChildren = false }
        val region = MaterialFocusRegion(BridgeReactContext(activity))
        val pane = ScrollView(activity).apply { clipChildren = false }
        val content = FrameLayout(activity).apply { clipChildren = false }
        val option = Button(activity)
        activity.setContentView(host)
        host.addView(region)
        region.addView(pane)
        pane.addView(content)
        content.addView(View(activity), 320, 1200)
        content.addView(option, FrameLayout.LayoutParams(280, 143).apply { topMargin = 320 })
        val width = View.MeasureSpec.makeMeasureSpec(320, View.MeasureSpec.EXACTLY)
        fun resize(height: Int) {
          host.measure(width, View.MeasureSpec.makeMeasureSpec(800, View.MeasureSpec.EXACTLY))
          host.layout(0, 0, 320, 800)
          region.layout(0, 180, 320, 180 + height)
          pane.measure(width, View.MeasureSpec.makeMeasureSpec(height, View.MeasureSpec.EXACTLY))
          pane.layout(0, 0, 320, height)
        }
        val rect = Rect()
        resize(470)
        assertTrue(option.getGlobalVisibleRect(rect))
        assertEquals(143, rect.height())
        resize(330)
        assertTrue(option.getGlobalVisibleRect(rect))
        assertEquals("Only the painted portion is visible", 10, rect.height())
        pane.scrollTo(0, 473)
        assertFalse("The option ends ten pixels above the pane", option.getGlobalVisibleRect(rect))
        assertFalse(option.createAccessibilityNodeInfo().isVisibleToUser)
        assertSame(content, option.parent)
        assertTrue(option.requestRectangleOnScreen(Rect(0, 0, option.width, option.height), true))
        assertTrue(option.getGlobalVisibleRect(rect))
        assertEquals(143, rect.height())
        assertTrue(option.createAccessibilityNodeInfo().isVisibleToUser)
      }
    }
  }

  @Test fun sectionStripHandsOnlyVerticalDragsToThePaneEvenWhenPinned() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val region = MaterialFocusRegion(BridgeReactContext(activity))
        activity.setContentView(region)
        val pane = ScrollView(activity)
        val content = FrameLayout(activity)
        content.addView(View(activity), 600, 2000)
        pane.addView(content)
        region.addView(pane)
        val tabs = View(activity)
        val actions = mutableListOf<Int>()
        tabs.setTag(com.facebook.react.R.id.accessibility_role, AccessibilityRole.TABLIST)
        tabs.setOnTouchListener { _, event -> actions.add(event.actionMasked) }
        region.addView(tabs)
        val exact = View.MeasureSpec.EXACTLY
        pane.measure(View.MeasureSpec.makeMeasureSpec(600, exact), View.MeasureSpec.makeMeasureSpec(800, exact))
        region.layout(0, 0, 600, 900)
        fun drag(dx: Float, dy: Float, end: Int = MotionEvent.ACTION_CANCEL) {
          actions.clear()
          val start = SystemClock.uptimeMillis()
          fun send(action: Int, elapsed: Long, fraction: Float) {
            val event = MotionEvent.obtain(start, start + elapsed, action, 300f + dx * fraction,
              tabs.y + 50f + dy * fraction, 0)
            try { region.dispatchTouchEvent(event) } finally { event.recycle() }
          }
          send(MotionEvent.ACTION_DOWN, 0, 0f)
          send(MotionEvent.ACTION_MOVE, 30, 0.4f)
          send(MotionEvent.ACTION_MOVE, 60, 1f)
          send(end, 150, 1f)
        }
        pane.layout(0, 0, 600, 800)
        tabs.layout(0, 350, 600, 450)
        drag(160f, -15f, MotionEvent.ACTION_UP)
        assertEquals(0, pane.scrollY)
        assertEquals(MotionEvent.ACTION_UP, actions.last())
        drag(0f, -220f)
        assertEquals(MotionEvent.ACTION_CANCEL, actions.last())
        assertTrue(pane.scrollY > 0)
        pane.layout(0, 100, 600, 900)
        tabs.layout(0, 0, 600, 100)
        pane.scrollTo(0, 400)
        drag(0f, 200f)
        assertTrue(pane.scrollY in 1..399)
        assertEquals(MotionEvent.ACTION_CANCEL, actions.last())
        drag(0f, 0f, MotionEvent.ACTION_UP)
        assertEquals(MotionEvent.ACTION_UP, actions.last())
      }
    }
  }

  @Test fun floatingToolbarPrecedesThePaneWithoutChangingDrawingOrSiblingOrder() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val region = MaterialFocusRegion(BridgeReactContext(activity))
        activity.setContentView(region)
        val preceding = Button(activity)
        val pane = ScrollView(activity)
        val tabs = FrameLayout(activity)
        val header = FrameLayout(activity)
        header.setTag(com.facebook.react.R.id.accessibility_role, AccessibilityRole.TOOLBAR)
        for (child in listOf(pane, tabs, header)) {
          child.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
          region.addView(child)
        }
        fun children() = arrayListOf<View>(preceding).also { region.addChildrenForAccessibility(it) }
        for (direction in listOf(View.LAYOUT_DIRECTION_LTR, View.LAYOUT_DIRECTION_RTL)) {
          region.layoutDirection = direction
          pane.layout(0, 0, 600, 900)
          tabs.layout(0, 500, 600, 560)
          header.layout(0, 0, 600, 100)
          assertEquals(listOf(preceding, header, pane, tabs), children())
          assertSame(header, region.getChildAt(2))
          header.layout(0, 600, 600, 700)
          assertEquals(listOf(preceding, pane, tabs, header), children())
        }
      }
    }
  }

  @Test fun coveredPaneKeepsItsContentAndRestoresReaderAndKeyboardTraversal() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val region = MaterialFocusRegion(BridgeReactContext(activity))
        val button = Button(activity).apply {
          isFocusableInTouchMode = true
          importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
        }
        activity.setContentView(region)
        region.addView(button, 240, 120)
        region.descendantFocusability = FrameLayout.FOCUS_AFTER_DESCENDANTS
        fun children() = ArrayList<View>().also { region.addChildrenForAccessibility(it) }
        assertTrue(children().contains(button))
        assertTrue(button.requestFocus())
        repeat(2) {
          region.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        }
        assertFalse(button.isFocused)
        assertFalse(button.requestFocus())
        assertTrue(children().isEmpty())
        assertSame(region, button.parent)
        region.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
        assertEquals(FrameLayout.FOCUS_AFTER_DESCENDANTS, region.descendantFocusability)
        assertTrue(children().contains(button))
        assertTrue(button.requestFocus())
      }
    }
  }

  @Test fun readerFocusReturnsTheNativeResultAndSkipsAnAlreadyFocusedView() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      var accepted = false
      var focused = false
      var attempts = 0
      val target = object : View(runner.targetContext) {
        override fun isAccessibilityFocused() = focused
        override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
          assertEquals(AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, action)
          assertNull(arguments)
          attempts++
          focused = accepted
          return accepted
        }
      }
      assertFalse(requestReaderFocus(target))
      accepted = true
      assertTrue(requestReaderFocus(target))
      assertTrue(requestReaderFocus(target))
      assertEquals(2, attempts)
    }
  }

  @Test fun aReflowedSelectionRevealsItsWholeTargetWithoutTakingFocus() {
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val choice = Button(activity)
      // With a hardware keyboard, Android otherwise returns focus to the
      // only button as soon as it is enabled and scrolls it into view.
      region.isFocusableInTouchMode = true
      activity.setContentView(region)
      region.addView(pane, 400, 300)
      pane.addView(content, 400, 900)
      content.addView(View(activity), 400, 900)
      content.addView(choice, FrameLayout.LayoutParams(340, 142).apply { topMargin = 550 })
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
      region.layout(0, 0, 400, 300)
      assertTrue(region.requestFocus())
      pane.scrollTo(0, 270)
      val focus = activity.currentFocus
      assertFalse("An old selection cannot move the pane", revealSelection(choice))
      assertEquals(270, pane.scrollY)
      choice.isSelected = true
      assertTrue(revealSelection(choice))
      assertTrue(choice.top >= pane.scrollY && choice.top + choice.height <= pane.scrollY + pane.height)
      assertSame(focus, activity.currentFocus)
      assertFalse(choice.isAccessibilityFocused)
      pane.scrollTo(0, 0)
      choice.isEnabled = false
      assertFalse(revealSelection(choice))
      choice.isEnabled = true
      content.removeView(choice)
      assertFalse(revealSelection(choice))
      assertEquals(0, pane.scrollY)
      assertSame(region, activity.currentFocus)
    }
  }

  @Test fun aStationarySelectionFollowsTheOuterViewportUntilTheUserScrolls() {
    checkEachDirection { activity, region ->
      val feed = ScrollView(activity)
      val content = FrameLayout(activity)
      val strip = HorizontalScrollView(activity)
      val choice = Button(activity).apply { isSelected = true }
      region.isFocusableInTouchMode = true
      activity.setContentView(region)
      region.addView(feed, 400, 480)
      feed.addView(content, 400, 900)
      content.addView(View(activity), 400, 900)
      content.addView(strip, FrameLayout.LayoutParams(400, 100).apply { topMargin = 280 })
      strip.addView(choice, 400, 100)
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(480, exact))
      region.layout(0, 0, 400, 480)
      assertTrue(region.requestFocus())
      assertFalse(revealSelection(choice))
      feed.layout(0, 0, 400, 300)
      assertEquals(280, strip.top)
      assertEquals(0, choice.top)
      assertEquals(0, feed.scrollY)
      region.viewTreeObserver.dispatchOnPreDraw()
      assertTrue(strip.top >= feed.scrollY && strip.top + choice.height <= feed.scrollY + feed.height)
      assertSame(region, activity.currentFocus)
      assertFalse(choice.isAccessibilityFocused)

      feed.scrollTo(0, 20)
      feed.layout(0, 0, 400, 240)
      region.viewTreeObserver.dispatchOnPreDraw()
      assertEquals("A simultaneous swipe takes precedence over resize", 20, feed.scrollY)
      assertNull(strip.getTag(R.id.thestral_selection_reveal))
    }
  }

  @Test fun selectedChoiceFollowsSuccessiveGridRowsUntilTheUserScrolls() {
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val row = FrameLayout(activity)
      val choice = Button(activity).apply { isSelected = true }
      activity.setContentView(region)
      region.addView(pane, 400, 300)
      pane.addView(content, 400, 1200)
      content.addView(View(activity), 400, 1200)
      content.addView(row, FrameLayout.LayoutParams(400, 130).apply { topMargin = 310 })
      row.addView(choice, 340, 130)
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
      region.layout(0, 0, 400, 300)
      val focus = activity.currentFocus
      fun moveRow(top: Int) {
        row.layout(0, top, row.width, top + row.height)
        region.viewTreeObserver.dispatchOnPreDraw()
      }
      fun assertRevealed() {
        assertTrue(row.top >= pane.scrollY && row.top + row.height <= pane.scrollY + pane.height)
        assertSame(focus, activity.currentFocus)
        assertFalse(choice.isAccessibilityFocused)
      }
      assertTrue(revealSelection(choice))
      assertRevealed()
      // The child itself never changes size or position within its row.
      moveRow(456)
      assertRevealed()
      moveRow(598)
      assertRevealed()
      pane.scrollTo(0, 80)
      moveRow(740)
      assertEquals("A manual scroll takes priority over another layout", 80, pane.scrollY)
      moveRow(882)
      assertEquals(80, pane.scrollY)
    }
  }

  @Test fun aVisibleSelectionCanReflowButCannotSupersedeANewerChoice() {
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val first = Button(activity).apply { isSelected = true }
      val second = Button(activity).apply { isSelected = true }
      activity.setContentView(region)
      region.addView(pane, 400, 300)
      pane.addView(content, 400, 900)
      content.addView(View(activity), 400, 900)
      content.addView(first, 340, 100)
      content.addView(second, FrameLayout.LayoutParams(340, 100).apply { topMargin = 110 })
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
      region.layout(0, 0, 400, 300)
      assertFalse(revealSelection(first))
      assertFalse(revealSelection(second))
      first.layout(0, 700, 340, 800)
      region.viewTreeObserver.dispatchOnPreDraw()
      assertEquals("Only the latest group can reveal its active option", 0, pane.scrollY)
      second.layout(0, 400, 340, 500)
      region.viewTreeObserver.dispatchOnPreDraw()
      assertTrue(second.top >= pane.scrollY && second.top + second.height <= pane.scrollY + pane.height)
      val position = pane.scrollY
      second.isSelected = false
      second.layout(0, 580, 340, 680)
      region.viewTreeObserver.dispatchOnPreDraw()
      assertEquals("An obsolete request cannot move the viewport", position, pane.scrollY)
      second.isSelected = true
      assertTrue(revealSelection(second))
      content.removeView(second)
      assertNull(pane.getTag(R.id.thestral_selection_reveal))
    }
  }

  @Test fun regionExposesTheConstructorUsedByTheNativeViewFactory() {
    val region = MaterialFocusRegion::class.java
    assertEquals(region, region.getConstructor(Context::class.java).declaringClass)
  }

  @Test fun regionUsesTheReactLayoutContract() {
    // The sheet and the media viewport rely on Fabric controlling child frames.
    assertTrue(ReactViewGroup::class.java.isAssignableFrom(MaterialFocusRegion::class.java))
  }

  @Test fun keyboardMountIgnoresOffscreenOffersWithoutRemovingTabOrExplicitFocus() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val region = FrameLayout(activity)
        val feed = ScrollView(activity)
        val content = FrameLayout(activity)
        val first = Button(activity)
        val rail = HorizontalScrollView(activity)
        val items = FrameLayout(activity)
        val save = Button(activity)
        activity.setContentView(region)
        region.addView(feed, 400, 300)
        feed.addView(content, 400, 900)
        // Scroll containers measure their child without an upper bound on
        // the scrolling axis. Populate the entire feed and rail extent.
        content.addView(View(activity), 400, 900)
        content.addView(first, 200, 80)
        content.addView(rail, FrameLayout.LayoutParams(320, 160).apply { topMargin = 520 })
        rail.addView(items, 960, 160)
        items.addView(View(activity), 960, 160)
        items.addView(save, FrameLayout.LayoutParams(100, 80).apply { leftMargin = 120 })
        assertFalse("Cells have no visible bounds during insertion", canOfferKeyboardFocus(region, save))
        val exact = View.MeasureSpec.EXACTLY
        region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
        region.layout(0, 0, 400, 300)
        assertEquals(900, content.height)
        assertEquals(960, items.width)
        assertTrue(canOfferKeyboardFocus(region, first))
        assertFalse("An offscreen rail must not take initial focus", canOfferKeyboardFocus(region, rail))
        assertFalse("The first mounted action is below the fold", canOfferKeyboardFocus(region, save))
        val keyboardTargets = ArrayList<View>()
        region.addFocusables(keyboardTargets, View.FOCUS_FORWARD, View.FOCUSABLES_ALL)
        assertTrue("Tab traversal still includes Save", keyboardTargets.contains(save))
        feed.scrollTo(0, 450)
        assertEquals(450, feed.scrollY)
        assertTrue(canOfferKeyboardFocus(region, save))
        rail.scrollTo(400, 0)
        assertEquals(400, rail.scrollX)
        assertFalse("A horizontally hidden card is also ineligible", canOfferKeyboardFocus(region, save))
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          save.isFocusedByDefault = true
          assertTrue("Honor a declared default", canOfferKeyboardFocus(region, save))
          save.isFocusedByDefault = false
        }
        save.isFocusableInTouchMode = true
        assertTrue("An explicit request can reveal the offscreen action", save.requestFocus())
        assertTrue(save.isFocused)
      }
    }
  }

  @Test fun sheetFocusPreservesExistingAndReplacementDelegates() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val parent = FrameLayout(activity)
        val existing = View.AccessibilityDelegate()
        val listener = SheetScrollFocus()
        parent.accessibilityDelegate = existing
        listener.attach(parent)
        assertSame(existing, parent.accessibilityDelegate)
        listener.detach()
        assertSame(existing, parent.accessibilityDelegate)
        parent.accessibilityDelegate = null
        listener.attach(parent)
        assertSame(listener, parent.accessibilityDelegate)
        listener.detach()
        assertNull(parent.accessibilityDelegate)
        listener.attach(parent)
        parent.accessibilityDelegate = existing
        listener.detach()
        assertSame(existing, parent.accessibilityDelegate)
      }
    }
  }

  @Test fun focusRevealsClippedRowsWithoutReversingManualScrolling() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val region = FrameLayout(activity)
        val scroll = ScrollView(activity)
        val content = FrameLayout(activity)
        val target = object : Button(activity) {
          var readerFocus = false
          override fun isAccessibilityFocused() = readerFocus
        }
        val spacer = View(activity)
        activity.setContentView(region)
        region.addView(scroll, 400, 300)
        scroll.addView(content, 400, 800)
        content.addView(spacer, 400, 420)
        content.addView(target, FrameLayout.LayoutParams(300, 96).apply { topMargin = 420 })
        val exact = View.MeasureSpec.EXACTLY
        region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
        region.layout(0, 0, 400, 300)
        val listener = ScrollReaderFocus()
        fun focus() = listener.onEvent(region, scroll, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        fun targetFrame() = Rect().apply {
          target.getDrawingRect(this)
          scroll.offsetDescendantRectToMyCoords(target, this)
          offset(0, -scroll.scrollY)
        }
        assertTrue(targetFrame().top >= scroll.height)
        focus()
        assertEquals(0, scroll.scrollY)
        target.readerFocus = true
        focus()
        assertTrue(targetFrame().top >= 0 && targetFrame().bottom <= scroll.height)
        scroll.scrollTo(0, 0)
        listener.onEvent(region, scroll, AccessibilityEvent.TYPE_VIEW_SCROLLED)
        listener.onEvent(region, scroll, AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
        assertEquals(0, scroll.scrollY)
        scroll.scrollTo(0, 150)
        focus()
        assertEquals("A partly visible target must not jump", 150, scroll.scrollY)
        scroll.scrollTo(0, 0)
        content.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        focus()
        assertEquals(0, scroll.scrollY)
        content.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
        focus()
        assertTrue(scroll.scrollY > 0)
      }
    }
  }

  @Test fun showingASegmentIncludesItsFittingCaptionWithoutSelectingIt() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val context = ContextThemeWrapper(activity, inputDialogTheme(false))
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val field = MaterialReaderGroup(BridgeReactContext(activity))
      val caption = TextView(activity).apply { text = "Picker style" }
      val choices = materialSegmentGroup(context).apply { layoutDirection = region.layoutDirection }
      val buttons = listOf("Menu", "Wheel", "Inline").map { label ->
        materialSegmentButton(context).apply {
          id = View.generateViewId()
          text = label
          choices.addView(this, 200, 120)
          inputIdentifier(null, revealOnFocus = true)
        }
      }
      choices.check(buttons.first().id)
      val strip = MaterialSegmentScroll(context, choices)
      activity.setContentView(region)
      region.addView(pane, 400, 300)
      pane.addView(content)
      content.addView(View(activity), 400, 1000)
      content.addView(field, 400, 220)
      field.addView(caption)
      field.addView(strip)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(300))
      region.layout(0, 0, 400, 300)
      caption.measure(exact(400), exact(100))
      caption.layout(0, 0, 400, 100)
      strip.measure(exact(400), exact(120))
      strip.layout(0, 100, 400, 220)
      pane.scrollTo(0, 400)
      val option = buttons.last()
      assertTrue(option.performAccessibilityAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_SHOW_ON_SCREEN.id, null))
      assertEquals(0, pane.scrollY)
      assertTrue(option.left >= strip.scrollX && option.right <= strip.scrollX + strip.width)
      assertEquals(buttons.first().id, choices.checkedButtonId)
    }
  }

  @Test fun readingAFittingChoiceGroupKeepsAdjacentActionsWholeWithoutSelecting() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity).apply { isVerticalFadingEdgeEnabled = false }
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity))
      val option = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      val before = Button(activity)
      val after = Button(activity)
      activity.setContentView(region)
      region.addView(pane, 400, 500)
      pane.addView(content)
      content.addView(View(activity), 400, 1400)
      content.addView(before, FrameLayout.LayoutParams(300, 101).apply { topMargin = 200 })
      content.addView(group, FrameLayout.LayoutParams(400, 355).apply { topMargin = 365 })
      content.addView(after, FrameLayout.LayoutParams(300, 117).apply { topMargin = 803 })
      group.addView(option)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(500))
      region.layout(0, 0, 400, 500)
      option.measure(exact(280), exact(100))
      option.layout(0, 150, 280, 250)
      val reader = ScrollReaderFocus()
      fun focus() = reader.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      fun clear() = reader.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      pane.scrollTo(0, group.top)
      focus()
      assertEquals("An ordinary group leaves the pane alone", group.top, pane.scrollY)
      clear()
      group.revealFromStart = true
      focus()
      assertEquals("No exposed strip of the following action", after.top, pane.scrollY + pane.height)
      assertTrue(pane.scrollY <= group.top && pane.scrollY >= before.bottom)
      assertTrue(pane.scrollY + pane.height >= group.bottom)
      assertFalse(option.isSelected)
      pane.scrollTo(0, 300)
      reader.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_SCROLLED)
      focus()
      assertEquals("A repeated event respects the intervening swipe", 300, pane.scrollY)
      clear()
      focus()
      assertEquals("New focus clears the preceding action", before.bottom, pane.scrollY)
      assertFalse(option.isSelected)
      reader.detach()
    }
  }

  @Test fun readerFocusAtTheLowerEdgeIncludesTheRemainingWholeChoicesOnTheFirstPage() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val feed = ScrollView(activity).apply { isVerticalFadingEdgeEnabled = false }
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity)).apply { revealFromStart = true }
      val focused = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      activity.setContentView(region)
      region.addView(feed, 400, 300)
      feed.addView(content)
      content.addView(View(activity), 400, 1000)
      content.addView(group, FrameLayout.LayoutParams(400, 500).apply { topMargin = 200 })
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(300))
      region.layout(0, 0, 400, 300)
      fun row(top: Int, button: Button = Button(activity)): Button {
        group.addView(button)
        button.measure(exact(280), exact(80))
        button.layout(0, top, 280, top + 80)
        return button
      }
      row(0)
      row(100, focused)
      val next = row(200)
      val clipped = row(295)
      feed.scrollTo(0, 80)
      assertEquals(group.top + focused.bottom, feed.scrollY + feed.height)
      val reader = ScrollReaderFocus()
      reader.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      assertTrue(feed.scrollY <= group.top)
      assertTrue(group.top + next.bottom <= feed.scrollY + feed.height)
      assertEquals(group.top + clipped.top, feed.scrollY + feed.height)
      reader.detach()
    }
  }

  @Test fun returningToTheFirstChoicePageKeepsTheTrailingControlWholeOrOutside() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val feed = ScrollView(activity).apply { isVerticalFadingEdgeEnabled = false }
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity)).apply { revealFromStart = true }
      var reading = 4
      fun choice(index: Int) = object : Button(activity) {
        override fun isAccessibilityFocused() = index == reading
      }
      activity.setContentView(region)
      region.addView(feed, 400, 1769)
      feed.addView(content)
      content.addView(View(activity), 400, 3000)
      content.addView(group, FrameLayout.LayoutParams(400, 1970).apply { topMargin = 400 })
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(1769))
      region.layout(0, 0, 400, 1769)
      val rows = List(10) { index ->
        val item = choice(index)
        group.addView(item)
        item.measure(exact(350), exact(188))
        item.layout(0, index * 198, 350, index * 198 + 188)
        item
      }
      feed.scrollTo(0, 601)
      val reader = ScrollReaderFocus()
      reader.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      val edge = feed.scrollY + feed.height - group.top
      assertTrue(feed.scrollY <= group.top)
      assertTrue(rows[7].bottom <= edge)
      assertTrue("The ninth action must not lose its last three pixels", edge <= rows[8].top)
      feed.scrollTo(0, 601)
      reader.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_SCROLLED)
      reader.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      assertEquals("Repeated focus respects a manual scroll", 601, feed.scrollY)
      reader.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      reading = 9
      feed.scrollTo(0, 215)
      reader.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      val start = feed.scrollY - group.top
      assertTrue("The final choice stays entirely visible", rows.last().bottom <= start + feed.height)
      assertTrue("The second action must not lose its first three pixels", start >= rows[1].bottom)
      assertTrue(start <= rows[2].top)
      reader.detach()
    }
  }

  @Test fun tallChoiceGroupsRevealTheStartOnlyWhenRequestedAndItFitsWithTheFocusedRow() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val feed = ScrollView(activity)
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity))
      val row = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      activity.setContentView(region)
      region.addView(feed, 400, 300)
      feed.addView(content)
      content.addView(View(activity), 400, 1000)
      content.addView(group, FrameLayout.LayoutParams(400, 500).apply { topMargin = 200 })
      group.addView(row)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(300))
      region.layout(0, 0, 400, 300)
      row.measure(exact(280), exact(80))
      row.layout(0, 220, 280, 300)
      feed.scrollTo(0, 350)
      val listener = ScrollReaderFocus()
      fun focus() = listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      fun clear() = listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      focus()
      assertEquals("Ordinary groups keep an already visible action stationary", 350, feed.scrollY)
      clear()
      group.revealFromStart = true
      focus()
      assertEquals("The leading choice and the focused row fit exactly", 200, feed.scrollY)
      feed.scrollTo(0, 350)
      listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_SCROLLED)
      focus()
      assertEquals("Repeated focus must respect a manual scroll", 350, feed.scrollY)
      clear()
      row.layout(0, 221, 280, 301)
      focus()
      assertEquals("The leading choice no longer fits", 350, feed.scrollY)
      clear()
      row.layout(0, 420, 280, 500)
      focus()
      assertTrue(group.top + row.bottom <= feed.scrollY + feed.height)
      listener.detach()
    }
  }

  @Test fun freshFocusShowsTheStartOfAnOversizedLeadingActionBesideAShorterAction() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity).apply { isVerticalFadingEdgeEnabled = false }
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity)).apply { revealFromStart = true }
      val title = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      val save = Button(activity)
      activity.setContentView(region)
      region.addView(pane, 400, 300)
      pane.addView(content)
      content.addView(View(activity), 400, 1000)
      content.addView(group, FrameLayout.LayoutParams(400, 338).apply { topMargin = 200 })
      group.addView(title)
      group.addView(save)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(300))
      region.layout(0, 0, 400, 300)
      title.measure(exact(320), exact(338))
      title.layout(0, 0, 320, 338)
      save.measure(exact(48), exact(48))
      save.layout(352, 0, 400, 48)
      val reader = ScrollReaderFocus()
      fun focus() = reader.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      pane.scrollTo(0, 400)
      focus()
      assertEquals(group.top, pane.scrollY)
      val visible = Rect()
      assertTrue(save.getGlobalVisibleRect(visible))
      assertEquals(save.height, visible.height())
      assertTrue(title.getGlobalVisibleRect(visible))
      assertEquals(pane.height, visible.height())
      pane.scrollTo(0, 238)
      reader.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_SCROLLED)
      focus()
      assertEquals("A repeated notification must respect the swipe", 238, pane.scrollY)
      reader.detach()
    }
  }

  @Test fun nestedReaderSelectionClearsAdjacentRowsInAnOptedInPane() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val rows = MaterialReaderGroup(BridgeReactContext(activity))
      val previous = Button(activity)
      val campaign = MaterialReaderGroup(BridgeReactContext(activity))
      val active = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      val heading = TextView(activity).apply {
        setTag(com.facebook.react.R.id.accessibility_role, AccessibilityRole.HEADER)
      }
      activity.setContentView(region)
      region.addView(pane, 400, 300)
      pane.addView(content)
      content.addView(rows, 400, 1000)
      rows.addView(previous)
      rows.addView(campaign)
      campaign.addView(active)
      rows.addView(heading)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(300))
      region.layout(0, 0, 400, 300)
      previous.layout(0, 100, 400, 160)
      campaign.layout(0, 200, 400, 440)
      active.layout(0, 180, 400, 240)
      heading.layout(0, 480, 400, 560)
      val listener = ScrollReaderFocus()
      fun focus() {
        listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
        pane.scrollTo(0, 200)
        listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      }
      focus()
      assertEquals("An ordinary pane keeps the visible group stationary", 200, pane.scrollY)
      rows.keepRowsVisible = true
      focus()
      assertEquals("The full campaign fits above a clean edge", 180, pane.scrollY)
      previous.layout(0, 100, 400, 190)
      focus()
      assertEquals("Keep the active action and heading when the artwork must scroll", 260, pane.scrollY)
      listener.detach()
    }
  }

  @Test fun readerRowsClearAGroupedSubtitleOnlyWhenTheWholeGroupFits() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val content = MaterialReaderGroup(BridgeReactContext(activity)).apply { keepRowsVisible = true }
      val title = MaterialReaderGroup(BridgeReactContext(activity))
      val label = TextView(activity).apply {
        setTag(com.facebook.react.R.id.accessibility_role, AccessibilityRole.HEADER)
      }
      val subtitle = TextView(activity)
      activity.setContentView(region)
      region.addView(content)
      content.addView(title)
      title.addView(label)
      title.addView(subtitle)
      content.layout(0, 0, 400, 800)
      title.layout(0, 100, 400, 240)
      label.layout(0, 0, 240, 60)
      subtitle.layout(0, 60, 240, 140)
      val limits = 0..500
      assertEquals("Clear the cropped subtitle on the way down", 240, content.clearRowStop(200, 300, limits, true))
      assertEquals("Show the entire illustrated title on return", 100, content.clearRowStop(200, 300, limits, false))
      assertEquals("Never pass the focused control", null, content.clearRowStop(200, 300, 0..220, true))
      assertEquals("A taller group still allows its heading to clear", 160, content.clearRowStop(120, 100, limits, true))
      assertEquals("An ordinary caption can scroll in a small pane", 200, content.clearRowStop(200, 100, limits, true))
      title.visibility = View.INVISIBLE
      assertEquals("Ignore a hidden group", 200, content.clearRowStop(200, 300, limits, true))
    }
  }

  @Test fun readerClearsTheNextRailCaptionWhenTheWholeCampaignCannotFitWithTheMap() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val rows = MaterialReaderGroup(BridgeReactContext(activity)).apply { keepRowsVisible = true }
      val map = Button(activity)
      val campaign = MaterialReaderGroup(BridgeReactContext(activity))
      val rail = HorizontalScrollView(activity)
      val page = FrameLayout(activity)
      val caption = TextView(activity).apply { text = "Live music, dinner and late plans" }
      activity.setContentView(region)
      region.addView(pane, 400, 1089)
      pane.addView(content)
      content.addView(rows, 400, 2400)
      rows.addView(map)
      rows.addView(campaign)
      campaign.addView(rail)
      rail.addView(page, 400, 924)
      page.addView(caption, FrameLayout.LayoutParams(400, 95).apply { topMargin = 539 })
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(1089))
      region.layout(0, 0, 400, 1089)
      map.layout(0, 387, 400, 633)
      campaign.layout(0, 682, 400, 1606)
      rail.measure(exact(400), exact(924))
      rail.layout(0, 0, 400, 924)
      pane.scrollTo(0, 200)
      rows.alignRows(pane, map, 1089)
      assertEquals("A 68 px fragment must reveal the remaining 27 px", 227, pane.scrollY)
      assertTrue(map.top >= pane.scrollY && map.bottom <= pane.scrollY + pane.height)
      assertEquals("Reader alignment must not page the rail", 0, rail.scrollX)
      caption.text = ""
      pane.scrollTo(0, 200)
      rows.alignRows(pane, map, 1089)
      assertEquals("An empty caption leaves the native position alone", 200, pane.scrollY)
    }
  }

  @Test fun readerRespectsTheActiveRowWhenANearbyCampaignCannotFitOrThePaneChangesSize() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity)).apply { keepRowsVisible = true }
      val campaign = MaterialReaderGroup(BridgeReactContext(activity))
      val pager = MaterialPageControl(BridgeReactContext(activity))
      val target = Button(activity)
      val following = Button(activity)
      activity.setContentView(region)
      region.addView(pane, 400, 300)
      pane.addView(content)
      content.addView(group, 400, 1000)
      group.addView(campaign)
      campaign.addView(pager)
      group.addView(target)
      group.addView(following)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(300))
      region.layout(0, 0, 400, 300)
      campaign.layout(0, 150, 400, 390)
      pager.layout(0, 180, 400, 240)
      target.layout(0, 400, 400, 480)
      following.layout(0, 650, 400, 750)
      pane.scrollTo(0, 400)
      group.alignRows(pane, target, 300)
      assertEquals("Keep the entire pager when the campaign cannot fit with the active row", 330, pane.scrollY)
      target.layout(0, 510, 400, 590)
      following.layout(0, 650, 400, 720)
      pane.scrollTo(0, 400)
      group.alignRows(pane, target, 300)
      assertEquals("A visible reader target permits the nearer complete row", 420, pane.scrollY)
      group.alignRows(pane, target, 300)
      assertEquals("An already clear pane stays in place", 420, pane.scrollY)
    }
  }

  @Test fun readerClearsTheNextRowAfterTheReturnActionLeavesUnlessTheUserScrolled() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity)).apply { keepRowsVisible = true }
      val target = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      val following = Button(activity)
      activity.setContentView(region)
      region.addView(pane, 400, 300)
      pane.addView(content)
      content.addView(group, 400, 1000)
      group.addView(target)
      group.addView(following)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(300))
      region.layout(0, 0, 400, 300)
      target.layout(0, 510, 400, 590)
      following.layout(0, 650, 400, 720)
      val listener = ScrollReaderFocus()
      fun focus() {
        pane.layout(0, 60, 400, 300)
        pane.scrollTo(0, 400)
        listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        assertEquals("No adjacent row crosses the short pane", 400, pane.scrollY)
      }
      fun expand() {
        pane.layout(0, 0, 400, 300)
        region.viewTreeObserver.dispatchOnPreDraw()
      }
      focus()
      expand()
      assertEquals("Keep the newly exposed action whole", 420, pane.scrollY)
      listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      focus()
      pane.scrollTo(0, 405)
      listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_SCROLLED)
      expand()
      assertEquals("A manual drag takes priority over the new row", 405, pane.scrollY)
      listener.detach()
    }
  }

  @Test fun readerRealignsWhenASiblingPublishesActionsWithoutResizingTheFeed() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val feed = MaterialReaderGroup(BridgeReactContext(activity)).apply { keepRowsVisible = true }
      val target = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      val rail = FrameLayout(activity)
      val action = Button(activity)
      activity.setContentView(region)
      region.addView(pane, 400, 600)
      val content = FrameLayout(activity)
      pane.addView(content)
      content.addView(feed, 400, 1600)
      feed.addView(target)
      feed.addView(rail)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(600))
      region.layout(0, 0, 400, 600)
      target.layout(0, 640, 400, 736)
      rail.layout(0, 760, 400, 960)
      pane.scrollTo(0, 337)
      val observer = ScrollReaderFocus()
      fun draw() = region.viewTreeObserver.dispatchOnPreDraw()
      fun focus() = observer.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      focus()
      assertEquals("The decorative placeholder may cross the edge", 337, pane.scrollY)
      rail.addView(action)
      action.layout(0, 96, 400, 200)
      observer.onRowsChanged(region)
      observer.onRowsChanged(target)
      draw()
      assertEquals("Changes away from the edges leave the feed in place", 337, pane.scrollY)
      observer.onRowsChanged(rail)
      observer.onRowsChanged(action)
      draw()
      assertEquals("Show the full replacement action and retain the filter", 360, pane.scrollY)
      assertTrue(target.top >= pane.scrollY && target.bottom <= pane.scrollY + pane.height)
      observer.detach()
      rail.removeView(action)
      pane.scrollTo(0, 337)
      focus()
      // Fabric may publish a descendant before its first layout. Its
      // stale local position must not hide a change on the measured rail.
      val mounting = FrameLayout(activity)
      rail.addView(mounting)
      mounting.addView(action)
      mounting.layout(0, 900, 400, 900)
      action.layout(0, 700, 400, 700)
      observer.onRowsChanged(action)
      mounting.layout(0, 0, 400, 200)
      action.layout(0, 96, 400, 200)
      draw()
      assertEquals("Use the measured ancestor until the action is laid out", 360, pane.scrollY)
      mounting.removeView(action)
      rail.removeView(mounting)
      for (interrupt in listOf(false, true)) {
        observer.detach()
        rail.removeView(action)
        pane.scrollTo(0, 337)
        focus()
        rail.addView(action)
        action.layout(0, 96, 400, 200)
        observer.onRowsChanged(rail)
        if (interrupt) observer.interruptReveal() else pane.scrollTo(0, 342)
        draw()
        assertEquals("Manual input takes priority over the publication", if (interrupt) 337 else 342, pane.scrollY)
      }
      observer.detach()
    }
  }

  @Test fun readerFollowsALoadingRailAfterTheReturnRowResizesThePaneUntilContact() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity)).apply { keepRowsVisible = true }
      val target = object : Button(activity) {
        var reading = true
        override fun isAccessibilityFocused() = reading
        override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
          if (action != AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS) {
            return super.performAccessibilityAction(action, arguments)
          }
          reading = false
          return true
        }
      }
      activity.setContentView(region)
      region.addView(pane, 400, 300)
      pane.addView(content)
      content.addView(View(activity), 400, 1400)
      content.addView(group, 400, 800)
      group.addView(target)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(300))
      region.layout(0, 0, 400, 300)
      target.layout(0, 610, 400, 690)
      pane.scrollTo(0, 390)
      val listener = ScrollReaderFocus()
      listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      fun draw() = region.viewTreeObserver.dispatchOnPreDraw()
      fun shown() = target.reading && target.top >= pane.scrollY && target.bottom <= pane.scrollY + pane.height
      pane.layout(0, 60, 400, 300)
      draw()
      assertTrue("The pinned action must not cover a focused link", shown())
      fun load(height: Int) {
        group.layout(0, 0, 400, height)
        target.layout(0, height - 190, 400, height - 110)
        draw()
      }
      load(1040)
      assertTrue("Replacing a short placeholder must preserve the focused link", shown())
      load(1060)
      assertTrue("The wrapped caption can have a second measurement", shown())
      listener.interruptReveal()
      val offset = pane.scrollY
      load(1240)
      assertEquals("A new touch wins before the first scroll event", offset, pane.scrollY)
      assertFalse("The old focus is outside the viewport", target.reading)
      listener.detach()
    }
  }

  @Test fun fittingFilterStripClearsTheOppositeCaptionWithoutMovingItsPage() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity)).apply { keepRowsVisible = true }
      val title = MaterialReaderGroup(BridgeReactContext(activity))
      val filters = HorizontalScrollView(activity)
      val cells = FrameLayout(activity)
      val anchor = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      activity.setContentView(region)
      region.addView(pane, 400, 300)
      pane.addView(content)
      content.addView(group, 400, 800)
      group.addView(title)
      group.addView(filters)
      filters.addView(cells, 400, 80)
      cells.addView(anchor, 200, 80)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(300))
      region.layout(0, 0, 400, 300)
      title.layout(0, 20, 400, 140)
      filters.measure(exact(400), exact(80))
      filters.layout(0, 320, 400, 400)
      val listener = ScrollReaderFocus()
      pane.scrollTo(0, 100)
      listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      assertEquals("Keep the filter and clear the preceding caption", 140, pane.scrollY)
      assertEquals("No horizontal movement", 0, filters.scrollX)
      listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      cells.layout(0, 0, 800, 80)
      pane.scrollTo(0, 100)
      listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      assertEquals("Leave a horizontally scrollable strip in control", 100, pane.scrollY)
      listener.detach()
    }
  }

  @Test fun groupedFiltersClearThePreviousSaveAfterAnInsetAndOnReturnWithoutMovingTheRail() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val feed = MaterialReaderGroup(BridgeReactContext(activity)).apply { keepRowsVisible = true }
      val row = MaterialReaderGroup(BridgeReactContext(activity)).apply { keepRowsVisible = true }
      val strip = HorizontalScrollView(activity)
      val cells = FrameLayout(activity)
      var choosing = true
      val save = object : Button(activity) {
        override fun isAccessibilityFocused() = !choosing
      }
      val filter = object : Button(activity) {
        override fun isAccessibilityFocused() = choosing
      }
      val following = Button(activity)
      activity.setContentView(region)
      region.addView(pane, 400, 600)
      pane.addView(content)
      content.addView(feed, 400, 1600)
      feed.addView(save)
      feed.addView(row)
      feed.addView(following)
      row.addView(strip)
      strip.addView(cells, 800, 96)
      cells.addView(View(activity), 800, 96)
      cells.addView(filter, atPhysicalX(380, 160))
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(600))
      region.layout(0, 0, 400, 600)
      save.layout(0, 201, 126, 327)
      row.layout(0, 704, 400, 800)
      following.layout(0, 842, 126, 968)
      strip.measure(exact(400), exact(96))
      strip.layout(0, 0, 400, 96)
      val observer = ScrollReaderFocus()
      fun focus() = observer.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      fun clear() = observer.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      for (width in listOf(400, 800)) for (delayed in listOf(false, true)) {
        choosing = true
        pane.layout(0, 0, 400, 600)
        cells.layout(0, 0, width, 96)
        val x = if (width == 400) 40 else 380
        filter.layout(x, 0, x + 160, 96)
        strip.scrollTo(0, 0)
        pane.scrollTo(0, 200)
        focus()
        assertEquals(200, pane.scrollY)
        assertTrue(filter.left >= strip.scrollX && filter.right <= strip.scrollX + strip.width)
        val horizontal = strip.scrollX
        // Pinning the return action leaves 47 px of Save. Advancing
        // just that far would expose 5 px of the next action.
        pane.layout(0, 80, 400, 600)
        if (delayed) region.viewTreeObserver.dispatchOnPreDraw()
        pane.scrollTo(0, 280)
        observer.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_SCROLLED)
        region.viewTreeObserver.dispatchOnPreDraw()
        fun aligned() {
          assertEquals(following.bottom, pane.scrollY + pane.height)
          assertTrue(save.bottom <= pane.scrollY)
          assertTrue(row.top >= pane.scrollY && row.bottom <= pane.scrollY + pane.height)
          assertEquals(horizontal, strip.scrollX)
        }
        aligned()
        clear()
        choosing = false
        focus()
        assertTrue(save.top >= pane.scrollY && save.bottom <= pane.scrollY + pane.height)
        clear()
        choosing = true
        focus()
        aligned()
        pane.scrollTo(0, 280)
        observer.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_SCROLLED)
        focus()
        assertEquals("Duplicate focus respects a manual drag", 280, pane.scrollY)
        clear()
      }
      observer.detach()
    }
  }

  @Test fun enteringAStackedRailClearsThePreviousSaveWithoutUndoingItsHorizontalReveal() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity)).apply { keepRowsVisible = true }
      val previousSave = Button(activity)
      val rail = HorizontalScrollView(activity)
      val cards = FrameLayout(activity)
      val action = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      val touch = kotlin.math.ceil(PlatformLayout.minimumHitTarget * activity.resources.displayMetrics.density).toInt()
      val railHeight = touch + 96
      activity.setContentView(region)
      region.addView(pane, 400, 500)
      pane.addView(content)
      content.addView(group, 400, 1200)
      group.addView(previousSave)
      group.addView(rail)
      rail.addView(cards, 800, railHeight)
      cards.addView(View(activity), 800, railHeight)
      cards.addView(Button(activity), atPhysicalX(380, 160).apply { height = touch })
      cards.addView(action, atPhysicalX(380, 160).apply { topMargin = touch })
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(500))
      region.layout(0, 0, 400, 500)
      previousSave.layout(0, 253 - touch, 160, 253)
      rail.measure(exact(400), exact(railHeight))
      rail.layout(0, 740 - railHeight, 400, 740)
      val listener = ScrollReaderFocus()
      // A service can send Show on screen before focus. In either order
      // the initial vertical reveal alone leaves 13 px of the upper Save.
      for (offset in listOf(210, 240)) {
        pane.scrollTo(0, offset)
        rail.scrollTo(0, 0)
        assertEquals(20, rail.width - action.left)
        listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        assertEquals(previousSave.bottom, pane.scrollY)
        assertTrue(rail.top >= pane.scrollY && rail.bottom <= pane.scrollY + pane.height)
        assertTrue(action.left >= rail.scrollX && action.right <= rail.scrollX + rail.width)
        val horizontal = rail.scrollX
        pane.scrollTo(0, 240)
        listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        assertEquals("Never reverse a manual swipe on duplicate focus", 240, pane.scrollY)
        assertEquals(horizontal, rail.scrollX)
        listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      }
      listener.detach()
    }
  }

  @Test fun upwardReaderRevealCanEndBetweenRowsWithoutMovingTheTargetOrUndoingManualScroll() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val feed = ScrollView(activity)
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity))
      val anchor = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      val earlier = Button(activity)
      val strip = HorizontalScrollView(activity)
      val pages = FrameLayout(activity)
      val following = Button(activity)
      activity.setContentView(region)
      region.addView(feed, 400, 300)
      feed.addView(content)
      content.addView(View(activity), 400, 1200)
      content.addView(group, FrameLayout.LayoutParams(400, 800).apply { topMargin = 200 })
      group.addView(anchor)
      group.addView(strip)
      strip.addView(pages, 800, 160)
      // HorizontalScrollView measures its child without a width constraint.
      // Keep the full second page even though its action ends at x720.
      pages.addView(View(activity), 800, 160)
      pages.addView(earlier, FrameLayout.LayoutParams(280, 60, Gravity.LEFT or Gravity.TOP).apply {
        leftMargin = 440
        topMargin = 100
      })
      pages.addView(Button(activity), FrameLayout.LayoutParams(280, 160, Gravity.LEFT or Gravity.TOP))
      group.addView(following)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      region.measure(exact(400), exact(300))
      region.layout(0, 0, 400, 300)
      fun place(row: View, top: Int, height: Int) {
        row.measure(exact(280), exact(height))
        row.layout(0, top, 280, top + height)
      }
      strip.measure(exact(400), exact(160))
      strip.layout(0, 0, 400, 160)
      strip.scrollTo(400, 0)
      assertEquals("The two pages have their full span", 800, pages.width)
      assertEquals("The second page is in view before focus", 400, strip.scrollX)
      place(anchor, 180, 80)
      place(following, 430, 100)
      val listener = ScrollReaderFocus()
      fun focus() = listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      fun clear() = listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      feed.scrollTo(0, 380)
      focus()
      assertEquals("Default groups leave the visible action stationary", 380, feed.scrollY)
      clear()
      group.keepRowsVisible = true
      focus()
      assertEquals("The active campaign action must also fit", 300, feed.scrollY)
      assertEquals("The neighbouring campaign stays offscreen", 400, strip.scrollX)
      assertTrue(group.top + anchor.top >= feed.scrollY && group.top + anchor.bottom <= feed.scrollY + feed.height)
      feed.scrollTo(0, 380)
      listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_SCROLLED)
      focus()
      assertEquals("The same focus event cannot undo a drag", 380, feed.scrollY)
      clear()
      place(anchor, 180, 240)
      focus()
      assertEquals("A tall active control has priority over its neighbours", 380, feed.scrollY)
      clear()
      place(anchor, 180, 80)
      following.visibility = View.INVISIBLE
      focus()
      assertEquals("Hidden rows never influence a reveal", 380, feed.scrollY)
      clear()
      following.visibility = View.VISIBLE
      strip.visibility = View.INVISIBLE
      val pager = MaterialPageControl(BridgeReactContext(activity))
      pager.adjustments.count = 3
      group.addView(pager)
      place(pager, 70, 80)
      focus()
      assertEquals("A pager with range actions must clear the leading edge", 270, feed.scrollY)
      clear()
      feed.scrollTo(0, 380)
      val heading = TextView(activity).apply {
        setTag(com.facebook.react.R.id.accessibility_role, AccessibilityRole.HEADER)
      }
      group.addView(heading)
      place(heading, 30, 50)
      focus()
      assertEquals("The heading above the pager fits with the focused action", 230, feed.scrollY)
      listener.detach()
    }
  }

  @Test fun downwardReaderRevealClearsAClippedCloseAndTheFollowingRowTogether() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity))
      val anchor = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      activity.setContentView(region)
      region.addView(pane, 400, 300)
      val content = FrameLayout(activity)
      pane.addView(content)
      content.addView(group, 400, 900)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      fun place(row: View, top: Int, height: Int) {
        if (row.parent == null) group.addView(row)
        row.measure(exact(280), exact(height))
        row.layout(0, top, 280, top + height)
      }
      region.measure(exact(400), exact(300))
      region.layout(0, 0, 400, 300)
      place(Button(activity), 25, 80)
      place(anchor, 320, 80)
      place(Button(activity), 403, 60)
      val listener = ScrollReaderFocus()
      fun focus() = listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      fun clear() = listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      pane.scrollTo(0, 100)
      focus()
      assertEquals("Ordinary groups leave the lower edge alone", 100, pane.scrollY)
      clear()
      group.keepRowsVisible = true
      focus()
      assertEquals("Clearing five pixels of Close cannot leave two of the next row", 163, pane.scrollY)
      assertTrue(anchor.top >= pane.scrollY && anchor.bottom <= pane.scrollY + pane.height)
      pane.scrollTo(0, 100)
      listener.onEvent(region, pane, AccessibilityEvent.TYPE_VIEW_SCROLLED)
      focus()
      assertEquals("Repeated reader focus respects a manual drag", 100, pane.scrollY)
      clear()
      place(anchor, 120, 280)
      focus()
      assertEquals("The earlier action cannot displace the selected row", 100, pane.scrollY)
      listener.detach()
    }
  }

  @Test fun aFittingRailRevealsItsExternalCaptionOnlyOnFreshReaderFocus() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val feed = ScrollView(activity)
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity))
      val rail = HorizontalScrollView(activity)
      val cells = FrameLayout(activity)
      val poster = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      val caption = TextView(activity)
      activity.setContentView(region)
      region.addView(feed, 400, 300)
      feed.addView(content, 400, 900)
      content.addView(View(activity), 400, 900)
      content.addView(group, FrameLayout.LayoutParams(400, 208).apply { topMargin = 208 })
      group.addView(rail)
      group.addView(caption)
      rail.addView(cells, 800, 80)
      cells.addView(View(activity), 800, 80)
      cells.addView(poster, FrameLayout.LayoutParams(200, 80, Gravity.LEFT or Gravity.TOP).apply {
        leftMargin = 300
      })
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
      region.layout(0, 0, 400, 300)
      // Fabric sets the geometry of the group's children directly.
      rail.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(80, exact))
      rail.layout(0, 0, 400, 80)
      caption.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(128, exact))
      caption.layout(0, 80, 400, 208)
      rail.scrollTo(200, 0)
      feed.scrollTo(0, 0)
      val listener = ScrollReaderFocus()
      fun focus() = listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      fun clear() = listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      assertTrue(group.top + rail.height < feed.height && group.bottom > feed.height)
      focus()
      assertTrue(group.top >= feed.scrollY && group.bottom <= feed.scrollY + feed.height)
      assertEquals(200, rail.scrollX)
      feed.scrollTo(0, 0)
      listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_SCROLLED)
      focus()
      assertEquals("A repeated notification respects a manual scroll", 0, feed.scrollY)
      clear()
      group.layout(0, 208, 400, 608)
      focus()
      assertEquals("An oversized group yields to the visible action", 0, feed.scrollY)
      clear()
      group.layout(0, 400, 400, 800)
      focus()
      assertTrue(group.top >= feed.scrollY && group.top + rail.height <= feed.scrollY + feed.height)
      assertEquals(200, rail.scrollX)
      listener.detach()
    }
  }

  @Suppress("DEPRECATION")
  @Test fun enteringAVisiblePosterRevealsItsCaptionWhenTheWholeCardFits() {
    checkEachDirection { activity, region ->
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(activity)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val feed = ScrollView(activity)
      val content = FrameLayout(activity)
      val card = CardInteractionView(activity, app).apply { value = "entry" }
      val poster = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      activity.setContentView(region)
      region.addView(feed, 400, 300)
      feed.addView(content, 400, 900)
      content.addView(View(activity), 400, 900)
      content.addView(card, FrameLayout.LayoutParams(320, 218).apply { topMargin = 204 })
      card.addView(poster, 320, 80)
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
      region.layout(0, 0, 400, 300)
      val listener = ScrollReaderFocus()
      fun focus() = listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      fun clear() = listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      assertTrue(card.top + poster.height < feed.height && card.bottom > feed.height)
      focus()
      assertTrue(card.top >= feed.scrollY && card.bottom <= feed.scrollY + feed.height)
      feed.scrollTo(0, 0)
      focus()
      assertEquals("A repeated notification must respect the swipe", 0, feed.scrollY)
      clear()
      card.acceptsDrop = true
      focus()
      assertEquals("A drop zone does not group its controls", 0, feed.scrollY)
      clear()
      card.acceptsDrop = false
      card.layout(card.left, card.top, card.right, card.top + 420)
      focus()
      assertEquals("An oversized card keeps the focused poster visible", 0, feed.scrollY)
      clear()
      poster.layout(0, 330, 320, 410)
      focus()
      assertTrue(card.top + poster.bottom <= feed.scrollY + feed.height)
      listener.detach()
    }
  }

  @Suppress("DEPRECATION")
  @Test fun activatingAVisibleCaptionRestoresItsClippedPosterWithoutRequiringNewFocus() = withInputReader {
    checkEachDirection { activity, region ->
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(activity)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val feed = ScrollView(activity).apply { clipChildren = false }
      val content = FrameLayout(activity)
      val card = CardInteractionView(activity, app).apply { value = "entry" }
      val caption = FrameLayout(activity)
      val action = Button(activity)
      var activations = 0
      action.setOnClickListener { activations++ }
      activity.setContentView(region)
      region.addView(feed, 400, 300)
      feed.addView(content, 400, 900)
      content.addView(View(activity), 400, 900)
      content.addView(card, FrameLayout.LayoutParams(320, 218).apply { topMargin = 204 })
      card.addView(caption, 320, 218)
      caption.addView(action, FrameLayout.LayoutParams(64, 64).apply { topMargin = 140 })
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
      region.layout(0, 0, 400, 300)
      fun activate() = assertTrue(action.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null))
      feed.scrollTo(0, 320)
      val visible = Rect()
      assertTrue(action.getGlobalVisibleRect(visible) && visible.height() == action.height)
      assertTrue(card.top < feed.scrollY && card.bottom > feed.scrollY)
      action.sendAccessibilityEvent(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
      assertEquals("A rerender must leave the reader's scroll alone", 320, feed.scrollY)
      activate()
      assertEquals(1, activations)
      assertFalse(action.isAccessibilityFocused)
      assertTrue(card.top >= feed.scrollY && card.bottom <= feed.scrollY + feed.height)
      feed.scrollTo(0, 160)
      activate()
      assertEquals("The complete card already fits", 160, feed.scrollY)
      feed.scrollTo(0, 320)
      card.acceptsDrop = true
      activate()
      assertEquals("A drop zone is not an item", 320, feed.scrollY)
      card.acceptsDrop = false
      card.layout(card.left, card.top, card.right, card.top + 420)
      activate()
      assertEquals("Keep the action in view when its card cannot fit", 320, feed.scrollY)
      assertEquals(4, activations)
    }
  }

  @Test fun oversizedRowsExposeTheAvailableReadingAreaOnNewFocusOnly() {
    checkEachDirection { activity, region ->
      val feed = ScrollView(activity)
      val content = FrameLayout(activity)
      val row = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      activity.setContentView(region)
      region.addView(feed, 400, 300)
      feed.addView(content, 400, 1000)
      content.addView(View(activity), 400, 1000)
      content.addView(row, FrameLayout.LayoutParams(320, 360).apply { topMargin = 280 })
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
      region.layout(0, 0, 400, 300)
      val listener = ScrollReaderFocus()
      fun focus() = listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      fun visible() = minOf(row.bottom, feed.scrollY + feed.height) - maxOf(row.top, feed.scrollY)
      for (offset in listOf(0, 620)) {
        feed.scrollTo(0, offset)
        assertEquals(20, visible())
        focus()
        assertEquals("Enlarged text needs the entire available viewport", feed.height, visible())
        feed.scrollTo(0, offset)
        focus()
        assertEquals("Repeated reader notifications must respect a manual swipe", offset, feed.scrollY)
        listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      }
      feed.scrollTo(0, 307)
      focus()
      assertEquals("Keep the current position within a tall row", 307, feed.scrollY)
    }
  }

  // These tests intentionally use physical pixel offsets. A FrameLayout's
  // default START gravity anchors the child to the right on an Arabic device,
  // so leftMargin alone cannot establish the claimed starting rectangle.
  private fun atPhysicalX(x: Int, width: Int) =
    FrameLayout.LayoutParams(width, 96, Gravity.LEFT or Gravity.TOP).apply { leftMargin = x }

  private fun checkEachDirection(check: (Activity, FrameLayout) -> Unit) {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      for (direction in listOf(View.LAYOUT_DIRECTION_LTR, View.LAYOUT_DIRECTION_RTL)) {
        scenario.onActivity { activity ->
          val region = FrameLayout(activity).apply { layoutDirection = direction }
          check(activity, region)
          assertEquals(direction, region.layoutDirection)
        }
      }
    }
  }

  @Test fun wideChoicesFillTheRailOnFocusFromEitherEdge() {
    checkEachDirection { activity, region ->
      val rail = HorizontalScrollView(activity)
      val items = FrameLayout(activity)
      val choice = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      activity.setContentView(region)
      region.addView(rail, 320, 160)
      rail.addView(items, 1200, 160)
      items.addView(View(activity), 1200, 160)
      items.addView(choice, atPhysicalX(380, 430))
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(320, exact), View.MeasureSpec.makeMeasureSpec(160, exact))
      region.layout(0, 0, 320, 160)
      val listener = ScrollReaderFocus()
      for (offset in listOf(80, 790)) {
        rail.scrollTo(offset, 0)
        val initial = minOf(choice.right, offset + rail.width) - maxOf(choice.left, offset)
        assertEquals(20, initial)
        listener.onEvent(region, rail, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        assertTrue(choice.left <= rail.scrollX && choice.right >= rail.scrollX + rail.width)
        listener.onEvent(region, rail, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      }
    }
  }

  @Test fun aFocusedRailReturnsToItsOriginWhenWrappedLabelsFit() {
    checkEachDirection { activity, region ->
      val strip = HorizontalScrollView(activity)
      val items = FrameLayout(activity)
      val last = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      activity.setContentView(region)
      region.addView(strip, 320, 100)
      strip.addView(items, 640, 100)
      items.addView(View(activity), 640, 100)
      items.addView(last, atPhysicalX(212, 96))
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(320, exact), View.MeasureSpec.makeMeasureSpec(100, exact))
      region.layout(0, 0, 320, 100)
      val listener = ScrollReaderFocus()
      fun focus() = listener.onEvent(region, strip, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      fun resize(width: Int) {
        items.layout(0, 0, width, 100)
        region.viewTreeObserver.dispatchOnPreDraw()
      }
      strip.scrollTo(72, 0)
      focus()
      resize(480)
      assertEquals("Keep manual travel on a scrolling row", 72, strip.scrollX)
      resize(320)
      assertEquals("A fitting row must reveal the first chip too", 0, strip.scrollX)
      listener.detach()
      resize(640)
      strip.scrollTo(72, 0)
      resize(316)
      assertEquals("Detached observers must leave the rail untouched", 72, strip.scrollX)
      focus()
      assertEquals("A new focus visit repairs an already fitted rail", 0, strip.scrollX)
      listener.detach()
    }
  }

  @Test fun aWrappedRailMustFitItsMarginsBeforeReturningToTheOrigin() {
    checkEachDirection { activity, region ->
      val strip = HorizontalScrollView(activity)
      val items = FrameLayout(activity)
      val choice = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      activity.setContentView(region)
      region.addView(strip, 320, 100)
      strip.addView(items, FrameLayout.LayoutParams(640, 100).apply {
        leftMargin = 6
        rightMargin = 10
      })
      items.addView(View(activity), 640, 100)
      items.addView(choice, atPhysicalX(140, 96))
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(320, exact), View.MeasureSpec.makeMeasureSpec(100, exact))
      region.layout(0, 0, 320, 100)
      strip.scrollTo(8, 0)
      val listener = ScrollReaderFocus()
      listener.onEvent(region, strip, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      items.layout(6, 0, 318, 100)
      region.viewTreeObserver.dispatchOnPreDraw()
      assertEquals("The trailing margin still needs eight pixels of travel", 8, strip.scrollX)
      items.layout(6, 0, 310, 100)
      region.viewTreeObserver.dispatchOnPreDraw()
      assertEquals("The whole row now fits", 0, strip.scrollX)
      listener.detach()
    }
  }

  @Test fun horizontalDragsReleaseAClippedLabelButKeepItsVisiblePadding() {
    checkEachDirection { activity, region ->
      val strip = HorizontalScrollView(activity)
      val items = FrameLayout(activity)
      val action = object : FrameLayout(activity) {
        var reading = true
        override fun isAccessibilityFocused() = reading
        override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
          if (action != AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS) {
            return super.performAccessibilityAction(action, arguments)
          }
          reading = false
          return true
        }
      }
      activity.setContentView(region)
      region.addView(strip, 320, 160)
      strip.addView(items, 960, 160)
      items.addView(View(activity), 960, 160)
      items.addView(action, atPhysicalX(400, 260))
      action.addView(TextView(activity).apply { text = "Add" }, atPhysicalX(60, 140))
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(320, exact), View.MeasureSpec.makeMeasureSpec(160, exact))
      region.layout(0, 0, 320, 160)
      val listener = ScrollReaderFocus()
      for ((padding, label) in listOf(435 to 540, 305 to 200)) {
        strip.scrollTo(370, 0)
        action.reading = true
        listener.onEvent(region, strip, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        strip.scrollTo(padding, 0)
        listener.onEvent(region, strip, AccessibilityEvent.TYPE_VIEW_SCROLLED)
        assertTrue("A fully readable label must retain focus", action.reading)
        strip.scrollTo(label, 0)
        listener.onEvent(region, strip, AccessibilityEvent.TYPE_VIEW_SCROLLED)
        assertFalse("A label cut in half must release focus", action.reading)
        assertEquals("A swipe is never reversed", label, strip.scrollX)
      }
    }
  }

  @Test fun leavingANestedRailReleasesReaderFocusWithoutUndoingTheScroll() {
    checkEachDirection { activity, region ->
      val feed = ScrollView(activity)
      val content = FrameLayout(activity)
      val rail = HorizontalScrollView(activity)
      val items = FrameLayout(activity)
      val card = object : Button(activity) {
        var reading = true
        var clears = 0
        override fun isAccessibilityFocused() = reading
        override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
          if (action != AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS) {
            return super.performAccessibilityAction(action, arguments)
          }
          clears++
          reading = false
          return true
        }
      }
      activity.setContentView(region)
      region.addView(feed, 400, 300)
      feed.addView(content, 400, 900)
      content.addView(View(activity), 400, 900)
      content.addView(rail, 320, 180)
      rail.addView(items, 960, 180)
      items.addView(View(activity), 960, 180)
      items.addView(card, atPhysicalX(480, 160))
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
      region.layout(0, 0, 400, 300)
      assertEquals(480, card.left)
      assertEquals(640, card.right)
      assertEquals(900, content.height)
      assertEquals(960, items.width)
      val listener = ScrollReaderFocus()
      fun send(type: Int) = listener.onEvent(region, feed, type)
      rail.scrollTo(400, 0)
      assertEquals(400, rail.scrollX)
      send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      rail.scrollTo(180, 0)
      assertEquals(180, rail.scrollX)
      send(AccessibilityEvent.TYPE_VIEW_SCROLLED)
      assertEquals("Keep the visible strip in the reading order", 0, card.clears)
      assertEquals(180, rail.scrollX)
      rail.scrollTo(0, 0)
      assertEquals(0, rail.scrollX)
      send(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
      assertEquals("Layout alone must not clear focus", 0, card.clears)
      send(AccessibilityEvent.TYPE_VIEW_SCROLLED)
      send(AccessibilityEvent.TYPE_VIEW_SCROLLED)
      assertEquals("The old card is still mounted beyond the rail", 1, card.clears)
      assertEquals("Never scroll back to stale focus", 0, rail.scrollX)
      assertEquals(0, feed.scrollY)

      rail.scrollTo(400, 0)
      assertEquals(400, rail.scrollX)
      card.reading = true
      send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      feed.scrollTo(0, 240)
      assertEquals(240, feed.scrollY)
      send(AccessibilityEvent.TYPE_VIEW_SCROLLED)
      assertEquals("The outer viewport can also hide a card", 2, card.clears)
      assertEquals(240, feed.scrollY)
      assertEquals(400, rail.scrollX)

      feed.scrollTo(0, 0)
      assertEquals(0, feed.scrollY)
      card.reading = true
      send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      rail.scrollTo(0, 0)
      assertEquals(0, rail.scrollX)
      send(AccessibilityEvent.TYPE_VIEW_SCROLLED)
      assertEquals("A cleared target no longer belongs to this listener", 2, card.clears)
    }
  }

  @Test fun newlyFocusedRowsRevealAtEitherEdgeAndRepeatedEventsRespectTheSwipe() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val region = FrameLayout(activity)
        val feed = ScrollView(activity)
        val content = FrameLayout(activity)
        val listener = ScrollReaderFocus()
        val row = object : Button(activity) {
          override fun isAccessibilityFocused() = true
        }
        activity.setContentView(region)
        region.addView(feed, 400, 300)
        feed.addView(content, 400, 900)
        content.addView(View(activity), 400, 900)
        content.addView(row, FrameLayout.LayoutParams(320, 96).apply { topMargin = 420 })
        val exact = View.MeasureSpec.EXACTLY
        region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
        region.layout(0, 0, 400, 300)
        fun send(type: Int) = listener.onEvent(region, feed, type)
        for (offset in listOf(129, 507)) {
          feed.scrollTo(0, offset)
          val visible = minOf(row.bottom, offset + feed.height) - maxOf(row.top, offset)
          assertEquals("The reader encounters a nine-pixel strip", 9, visible)
          send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
          assertTrue("New focus exposes the full action", row.top >= feed.scrollY && row.bottom <= feed.scrollY + feed.height)
          val shifted = feed.scrollY + if (offset == 129) -1 else 1
          feed.scrollTo(0, shifted)
          send(AccessibilityEvent.TYPE_VIEW_SCROLLED)
          send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
          assertEquals("A duplicate event cannot pull the row back", shifted, feed.scrollY)
          send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
        }
      }
    }
  }

  @Test fun focusingACornerOfANestedCardRevealsTheLabelAlongEachAxis() {
    checkEachDirection { activity, region ->
      val feed = ScrollView(activity)
      val content = FrameLayout(activity)
      val rail = HorizontalScrollView(activity)
      val items = FrameLayout(activity)
      val card = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      activity.setContentView(region)
      region.addView(feed, 400, 300)
      feed.addView(content, 400, 900)
      content.addView(View(activity), 400, 900)
      content.addView(rail, FrameLayout.LayoutParams(320, 180).apply { topMargin = 280 })
      rail.addView(items, 960, 180)
      items.addView(View(activity), 960, 180)
      items.addView(card, atPhysicalX(302, 160))
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
      region.layout(0, 0, 400, 300)
      assertEquals(302, card.left)
      assertEquals(462, card.right)
      rail.scrollTo(0, 0)
      assertEquals(0, rail.scrollX)
      assertEquals(18, rail.width - card.left)
      assertEquals(20, feed.height - rail.top)
      val listener = ScrollReaderFocus()
      listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      assertTrue(card.left >= rail.scrollX && card.right <= rail.scrollX + rail.width)
      assertTrue(rail.top + card.top >= feed.scrollY && rail.top + card.bottom <= feed.scrollY + feed.height)
    }
  }

  @Test fun leavingAStripRestoresOnlyASelectionDisplacedByReaderFocus() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val runner = InstrumentationRegistry.getInstrumentation()
      lateinit var region: FrameLayout
      lateinit var strip: HorizontalScrollView
      lateinit var selected: Button
      lateinit var neighbour: Button
      lateinit var next: Button
      var reading: View? = null
      val listener = ScrollReaderFocus()
      fun focus(view: View?) {
        reading = view
        val event = if (view == null) AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED
          else AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED
        listener.onEvent(region, strip, event)
      }
      scenario.onActivity { activity ->
        region = FrameLayout(activity).apply { layoutDirection = View.LAYOUT_DIRECTION_LTR }
        strip = HorizontalScrollView(activity)
        val items = FrameLayout(activity)
        activity.setContentView(region)
        region.addView(strip, 320, 96)
        strip.addView(items, 960, 96)
        items.addView(View(activity), 960, 96)
        fun choice(x: Int) = object : Button(activity) {
          override fun isAccessibilityFocused() = reading === this
        }.also { items.addView(it, FrameLayout.LayoutParams(180, 96).apply { leftMargin = x }) }
        selected = choice(32)
        selected.isSelected = true
        neighbour = choice(228)
        next = choice(426)
        region.isFocusableInTouchMode = true
        region.requestFocus()
        val exact = View.MeasureSpec.EXACTLY
        region.measure(View.MeasureSpec.makeMeasureSpec(320, exact), View.MeasureSpec.makeMeasureSpec(96, exact))
        region.layout(0, 0, 320, 96)
      }
      runner.waitForIdleSync()
      fun visit() {
        strip.scrollTo(0, 0)
        focus(neighbour)
        assertTrue("Fully reveal the newly focused choice", neighbour.right <= strip.scrollX + strip.width)
        assertTrue("The selection is now clipped", selected.left < strip.scrollX)
      }
      scenario.onActivity {
        visit()
        focus(null)
        focus(next)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertTrue("The reader is still in the strip", next.right <= strip.scrollX + strip.width)
        focus(null)
      }
      runner.waitForIdleSync()
      var moved = 0
      scenario.onActivity {
        assertEquals("Restore the previously visible selected choice", 0, strip.scrollX)
        visit()
        moved = strip.scrollX + 30
        strip.scrollTo(moved, 0)
        listener.onEvent(region, strip, AccessibilityEvent.TYPE_VIEW_SCROLLED)
        focus(null)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertEquals("Leave a manual scroll alone", moved, strip.scrollX)
        visit()
        moved = strip.scrollX
        focus(null)
        selected.isSelected = false
        neighbour.isSelected = true
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertEquals("The prior selection has changed", moved, strip.scrollX)
        strip.scrollTo(118, 0)
        focus(selected)
        assertTrue("The first choice is fully visible", selected.left >= strip.scrollX)
        assertTrue("The selection is clipped on the opposite edge", neighbour.right > strip.scrollX + strip.width)
        focus(null)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertEquals("Restore the selection at either edge", 118, strip.scrollX)
      }
    }
  }

  @Test fun aNewSheetFocusRevealsTheEntireRowWithoutFightingManualSwipes() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val region = FrameLayout(activity)
        val scroll = ScrollView(activity)
        val content = FrameLayout(activity)
        val row = object : Button(activity) {
          override fun isAccessibilityFocused() = true
        }
        activity.setContentView(region)
        region.addView(scroll, 400, 300)
        scroll.addView(content, 400, 800)
        content.addView(row, FrameLayout.LayoutParams(300, 96).apply { topMargin = 270 })
        val exact = View.MeasureSpec.EXACTLY
        region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
        region.layout(0, 0, 400, 300)
        val listener = SheetScrollFocus()
        listener.attach(region)
        fun send(type: Int) {
          val event = AccessibilityEvent.obtain(type)
          try {
            listener.onRequestSendAccessibilityEvent(region, scroll, event)
          } finally {
            event.recycle()
          }
        }
        send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        assertTrue("All 96 pixels must fit above the footer", row.bottom - scroll.scrollY <= scroll.height)
        scroll.scrollTo(0, 0)
        send(AccessibilityEvent.TYPE_VIEW_SCROLLED)
        send(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
        send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        assertEquals("Repeated focus must not undo a swipe", 0, scroll.scrollY)
        send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
        send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        assertTrue("Returning to the row reveals it again", row.bottom - scroll.scrollY <= scroll.height)
        listener.detach()
      }
    }
  }

  @Test fun virtualThumbRevealsAFittingFieldLabelOnlyOnFreshFocusOrAnExplicitRequest() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val feed = ScrollView(activity)
      val content = FrameLayout(activity)
      val field = MaterialReaderGroup(BridgeReactContext(activity))
      val slider = MaterialRangeSlider(ContextThemeWrapper(activity, inputDialogTheme(false))) {
        error("Reading a field must leave its value unchanged")
      }
      val range = MaterialInputRange(1.0, 20.0, 1.0)
      slider.applyRange(range, 5.0, true)
      activity.setContentView(region)
      region.addView(feed, 600, 400)
      feed.addView(content, 600, 900)
      content.addView(View(activity), 600, 900)
      content.addView(field, FrameLayout.LayoutParams(600, 256).apply { topMargin = 200 })
      val label = TextView(activity).apply { text = "Search radius" }
      field.addView(label)
      field.addView(slider)
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(600, exact), View.MeasureSpec.makeMeasureSpec(400, exact))
      region.layout(0, 0, 600, 400)
      label.layout(0, 0, 600, 128)
      slider.layout(0, 128, 600, 256)
      var accepted = true
      val service = object : AccessibilityNodeProvider() {
        override fun performAction(id: Int, action: Int, args: Bundle?): Boolean {
          assertEquals(AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, action)
          return accepted
        }
      }
      val reader = MaterialSliderAccessibility(slider, service) { range }
      fun focus() = reader.performAction(0, AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null)
      feed.scrollTo(0, 256)
      assertTrue("The track fits without its title", field.top + slider.top >= feed.scrollY)
      assertTrue(focus())
      assertTrue(field.top >= feed.scrollY)
      feed.scrollTo(0, 256)
      accepted = false
      assertFalse(focus())
      assertEquals(256, feed.scrollY)
      assertTrue(reader.performAction(0, AccessibilityNodeInfo.AccessibilityAction.ACTION_SHOW_ON_SCREEN.id, null))
      assertTrue(field.top >= feed.scrollY)
      field.layout(0, 200, 600, 700)
      feed.scrollTo(0, 256)
      accepted = true
      assertTrue(focus())
      assertEquals("A group larger than the viewport yields to its visible thumb", 256, feed.scrollY)
    }
  }

  @Suppress("DEPRECATION")
  @Test fun reflowClearsAnInvisibleVirtualThumbWithoutUndoingTheScroll() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val region = FrameLayout(activity)
        val feed = ScrollView(activity)
        val content = FrameLayout(activity)
        val row = FrameLayout(activity)
        val slider = MaterialRangeSlider(ContextThemeWrapper(activity, inputDialogTheme(false))) {
          error("A focus change must not adjust the radius")
        }
        slider.applyRange(MaterialInputRange(1.0, 20.0, 1.0), 5.0, true)
        // Model the single virtual child independently of the test service's
        // touch exploration mode. The host itself never owns reader focus.
        var reading = true
        var clears = 0
        val provider = object : AccessibilityNodeProvider() {
          override fun findFocus(focus: Int): AccessibilityNodeInfo? {
            if (!reading || focus != AccessibilityNodeInfo.FOCUS_ACCESSIBILITY) return null
            return AccessibilityNodeInfo.obtain(slider, 0).apply { isAccessibilityFocused = true }
          }
          override fun performAction(id: Int, action: Int, arguments: Bundle?): Boolean {
            assertEquals(0, id)
            assertEquals(AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS, action)
            reading = false
            clears++
            return true
          }
        }
        slider.accessibilityDelegate = object : View.AccessibilityDelegate() {
          override fun getAccessibilityNodeProvider(host: View) = provider
        }
        activity.setContentView(region)
        region.addView(feed, 600, 300)
        feed.addView(content, 600, 1000)
        content.addView(View(activity), 600, 1000)
        content.addView(row, FrameLayout.LayoutParams(600, 126).apply { topMargin = 160 })
        row.addView(slider, 600, 126)
        val exact = View.MeasureSpec.EXACTLY
        region.measure(View.MeasureSpec.makeMeasureSpec(600, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
        region.layout(0, 0, 600, 300)
        val listener = ScrollReaderFocus()
        fun move(y: Int) = row.layout(0, y, 600, y + 126)
        fun draw() = region.viewTreeObserver.dispatchOnPreDraw()
        assertFalse(slider.isAccessibilityFocused)
        listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        feed.scrollTo(0, 267)
        listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_SCROLLED)
        assertTrue("Keep the remaining 19 px in view without undoing a drag", reading)
        assertEquals(267, feed.scrollY)
        move(600)
        move(310)
        draw()
        assertTrue("Ignore intermediate geometry while the picker changes", reading)
        move(600)
        draw()
        assertFalse("A new picker row pushed the focused thumb out of view", reading)
        assertEquals(1, clears)
        assertEquals(267, feed.scrollY)
        move(310)
        draw()
        assertEquals(1, clears)
      }
    }
  }

  @Test fun aVerticalSwipeReleasesTheUnreadableEdgeWithoutReversingTheGesture() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val region = FrameLayout(activity)
        val feed = ScrollView(activity)
        val content = FrameLayout(activity)
        val row = object : Button(activity) {
          var reading = true
          override fun isAccessibilityFocused() = reading
          override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
            if (action != AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS) {
              return super.performAccessibilityAction(action, arguments)
            }
            reading = false
            return true
          }
        }
        activity.setContentView(region)
        region.addView(feed, 400, 300)
        feed.addView(content, 400, 900)
        content.addView(View(activity), 400, 900)
        content.addView(row, 320, 160)
        val exact = View.MeasureSpec.EXACTLY
        region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
        region.layout(0, 0, 400, 300)
        val listener = ScrollReaderFocus()
        listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        feed.scrollTo(0, 1)
        listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_SCROLLED)
        assertTrue(row.reading)
        feed.scrollTo(0, 155)
        listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_SCROLLED)
        assertFalse(row.reading)
        assertEquals(155, feed.scrollY)
      }
    }
  }

  @Test fun titleLeavingATwoLineRowReleasesFocusEvenWhenATouchTargetRemains() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val region = FrameLayout(activity)
        val feed = ScrollView(activity)
        val content = FrameLayout(activity)
        val row = object : Button(activity) {
          var reading = true
          override fun isAccessibilityFocused() = reading
          override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
            if (action != AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS) {
              return super.performAccessibilityAction(action, arguments)
            }
            reading = false
            return true
          }
        }
        val density = activity.resources.displayMetrics.density
        val lineHeight = (20 * density).toInt()
        val height = (68 * density).toInt()
        activity.setContentView(region)
        region.addView(feed, 400, height * 2)
        feed.addView(content, 400, height * 4)
        content.addView(View(activity), 400, height * 4)
        content.addView(row, 320, height)
        val exact = View.MeasureSpec.EXACTLY
        region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(height * 2, exact))
        region.layout(0, 0, 400, height * 2)
        val listener = ScrollReaderFocus()
        listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        feed.scrollTo(0, lineHeight)
        listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_SCROLLED)
        assertFalse("A missing title leaves the focused subtitle ambiguous", row.reading)
        assertEquals("Release focus without pulling content back", lineHeight, feed.scrollY)
      }
    }
  }

  @Test fun expandingAPrecedingControlReleasesHiddenFocusOnlyAfterLayoutSettles() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val region = FrameLayout(activity)
        val feed = ScrollView(activity)
        val content = FrameLayout(activity)
        val row = FrameLayout(activity)
        val control = object : Button(activity) {
          var reading = true
          var clears = 0
          override fun isAccessibilityFocused() = reading
          override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
            if (action != AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS) {
              return super.performAccessibilityAction(action, arguments)
            }
            clears++
            reading = false
            return true
          }
        }
        activity.setContentView(region)
        region.addView(feed, 400, 300)
        feed.addView(content, 400, 900)
        content.addView(View(activity), 400, 900)
        content.addView(row, FrameLayout.LayoutParams(320, 96).apply { topMargin = 160 })
        row.addView(control, 320, 96)
        val exact = View.MeasureSpec.EXACTLY
        region.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
        region.layout(0, 0, 400, 300)
        val listener = ScrollReaderFocus()
        fun focus() {
          control.reading = true
          listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        }
        fun move(y: Int) = row.layout(0, y, 320, y + 96)
        fun draw() = region.viewTreeObserver.dispatchOnPreDraw()
        focus()
        move(301)
        assertEquals("The child did not move within its parent", 0, control.top)
        assertEquals(0, control.clears)
        move(160)
        draw()
        assertTrue("Intermediate geometry must not dismiss focus", control.reading)

        move(301)
        draw()
        assertFalse("An expansion hid the focused control without a swipe", control.reading)
        assertEquals(1, control.clears)
        assertEquals("Do not scroll away from the newly expanded field", 0, feed.scrollY)

        move(160)
        focus()
        move(301)
        listener.onEvent(region, feed, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
        draw()
        assertEquals("A pending check cannot act on abandoned focus", 1, control.clears)

        move(160)
        focus()
        feed.layout(0, 0, 400, 150)
        draw()
        assertEquals("Window resizing can hide the same child", 2, control.clears)
        assertEquals(0, feed.scrollY)

        feed.layout(0, 0, 400, 300)
        focus()
        move(301)
        content.removeView(row)
        content.addView(row)
        control.reading = true
        move(320)
        draw()
        assertEquals("A recycled row must lose the old layout observer", 2, control.clears)
      }
    }
  }

  @Test fun sheetFocusRevealsAClippedChoiceAtEitherEdgeOfANestedStrip() {
    checkEachDirection { activity, region ->
      val sheet = ScrollView(activity)
      val strip = HorizontalScrollView(activity)
      val items = FrameLayout(activity)
      val choice = object : Button(activity) {
        override fun isAccessibilityFocused() = true
      }
      activity.setContentView(region)
      region.addView(sheet, 320, 300)
      sheet.addView(strip, 320, 96)
      strip.addView(items, 960, 96)
      items.addView(View(activity), 960, 96)
      items.addView(choice, atPhysicalX(380, 180))
      val exact = View.MeasureSpec.EXACTLY
      region.measure(View.MeasureSpec.makeMeasureSpec(320, exact), View.MeasureSpec.makeMeasureSpec(300, exact))
      region.layout(0, 0, 320, 300)
      assertEquals(380, choice.left)
      assertEquals(560, choice.right)
      val listener = SheetScrollFocus()
      listener.attach(region)
      fun send(type: Int) {
        val event = AccessibilityEvent.obtain(type)
        try {
          listener.onRequestSendAccessibilityEvent(region, sheet, event)
        } finally {
          event.recycle()
        }
      }
      for (offset in listOf(100, 530)) {
        strip.scrollTo(offset, 0)
        assertEquals(offset, strip.scrollX)
        val visible = minOf(choice.right, offset + strip.width) - maxOf(choice.left, offset)
        assertTrue("Start with a sliver of the label", visible in 1 until choice.width)
        send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        assertTrue(choice.left >= strip.scrollX && choice.right <= strip.scrollX + strip.width)
        assertEquals(0, sheet.scrollY)
        strip.scrollTo(offset, 0)
        send(AccessibilityEvent.TYPE_VIEW_SCROLLED)
        send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        assertEquals("A repeated event must not reverse a swipe", offset, strip.scrollX)
        send(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
      }
      listener.detach()
    }
  }

  @Test fun partialPhotoKeepsOnlyTheMarkedArtworkCaptionClearOfTheReadingEdge() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val rows = MaterialReaderGroup(BridgeReactContext(activity)).apply { keepRowsVisible = true }
      val strip = HorizontalScrollView(activity)
      val card = FrameLayout(activity)
      val art = FrameLayout(activity).apply {
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
      }
      val score = MaterialReaderGroup(BridgeReactContext(activity))
      val action = FrameLayout(activity).apply {
        setTag(com.facebook.react.R.id.accessibility_role, AccessibilityRole.BUTTON)
      }
      activity.setContentView(region)
      region.addView(rows)
      rows.addView(strip)
      strip.addView(card, 400, 1100)
      card.addView(art, 400, 300)
      art.addView(Button(activity), 400, 300)
      art.addView(TextView(activity).apply { text = "Photo" }, 400, 300)
      art.addView(score, FrameLayout.LayoutParams(290, 166).apply { topMargin = 118 })
      card.addView(action, 400, 1100)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      rows.layout(0, 0, 400, 2200)
      strip.measure(exact(400), exact(1100))
      strip.layout(0, 0, 400, 1100)
      fun stop() = rows.clearRowStop(276, 1280, 276..400, true,
        keepGroups = false, minimumPreview = 126, keepRailText = true)
      assertEquals("Clear eight painted rows without skipping the photo", 284, stop())
      assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS, art.importantForAccessibility)
      score.visibility = View.INVISIBLE
      assertEquals("Hidden siblings cannot move fresh focus", 276, stop())
      score.visibility = View.VISIBLE
      art.alpha = 0f
      assertEquals("Skip invisible artwork", 276, stop())
    }
  }

  @Test fun competingTallRailsProtectTheSaveActionsAndLeaveTheFocusedLinkInView() {
    ReactNativeFeatureFlagsForTests.setUp()
    checkEachDirection { activity, region ->
      val pane = ScrollView(activity)
      val content = FrameLayout(activity)
      val group = MaterialReaderGroup(BridgeReactContext(activity)).apply { keepRowsVisible = true }
      val target = Button(activity)
      val touch = kotlin.math.ceil(PlatformLayout.minimumHitTarget * activity.resources.displayMetrics.density).toInt()
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      activity.setContentView(region)
      region.addView(pane, 400, 600)
      pane.addView(content)
      content.addView(group, 400, 1800)
      group.addView(target)
      fun rail(start: Int, height: Int): FrameLayout {
        val strip = HorizontalScrollView(activity)
        val cells = FrameLayout(activity)
        val card = FrameLayout(activity).apply {
          setTag(com.facebook.react.R.id.accessibility_role, AccessibilityRole.BUTTON)
        }
        group.addView(strip)
        strip.addView(cells, 400, height)
        cells.addView(Button(activity), 400, touch)
        cells.addView(card, FrameLayout.LayoutParams(400, height - touch).apply { topMargin = touch })
        strip.measure(exact(400), exact(height))
        strip.layout(0, start, 400, start + height)
        return card
      }
      region.measure(exact(400), exact(600))
      region.layout(0, 0, 400, 600)
      target.layout(0, 640, 400, 800)
      val upper = rail(250 - touch, 350 + touch)
      rail(836, 650)
      pane.scrollTo(0, 250)
      val limits = 200..640
      assertNull(group.clearRowStop(250, 600, limits, true))
      assertNull(group.clearRowStop(250, 600, limits, false))
      group.alignRows(pane, target, 600)
      assertEquals("Reveal all of Save, with no fragment of Open", 836 + touch, pane.scrollY + 600)
      assertTrue(target.top >= pane.scrollY && target.bottom <= pane.scrollY + 600)
      val caption = TextView(activity).apply { text = "Venue title" }
      upper.addView(caption)
      caption.layout(0, touch - 30, 380, touch + 30)
      pane.scrollTo(0, 250)
      group.alignRows(pane, target, 600)
      assertTrue("The new edge must clear the caption", pane.scrollY >= 250 + caption.bottom)
      assertTrue(target.top >= pane.scrollY && target.bottom <= pane.scrollY + 600)
    }
  }
}
