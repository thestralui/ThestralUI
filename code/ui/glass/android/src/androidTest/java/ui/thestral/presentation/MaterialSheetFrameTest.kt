package ui.thestral.presentation

import android.app.Activity
import android.graphics.Rect
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.view.accessibility.AccessibilityEvent
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import com.google.android.material.R
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

@RunWith(AndroidJUnit4::class)
class MaterialSheetFrameTest {
  @Test fun sheetControlsDoNotClaimInitialReaderFocus() = withInputReader {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var frame: MaterialSheetFrame
      lateinit var decrease: Button
      lateinit var increase: Button
      lateinit var outside: Button
      scenario.onActivity { activity ->
        fun action(name: String) = Button(activity).apply {
          contentDescription = name
          inputIdentifier(null, revealOnFocus = true)
        }
        frame = MaterialSheetFrame(BridgeReactContext(activity))
        decrease = action("Decrease")
        increase = action("Increase")
        outside = action("Other")
        val host = FrameLayout(activity)
        host.addView(frame, 480, 160)
        host.addView(outside, FrameLayout.LayoutParams(240, 160).apply { topMargin = 180 })
        frame.addView(decrease)
        frame.addView(increase)
        activity.setContentView(host)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity {
        decrease.layout(0, 0, 240, 160)
        increase.layout(240, 0, 480, 160)
        fun hint(view: View) = AccessibilityNodeInfoCompat.wrap(view.createAccessibilityNodeInfo())
          .hasRequestInitialAccessibilityFocus()
        assertFalse(hint(decrease))
        assertFalse(hint(increase))
        assertTrue(requestReaderFocus(decrease))
        assertTrue(decrease.isAccessibilityFocused)
        assertFalse(hint(decrease))
        assertFalse(hint(increase))
        assertTrue(requestReaderFocus(increase))
        assertFalse(hint(decrease))
        assertTrue(increase.isAccessibilityFocused)
        assertFalse(hint(increase))
        frame.beginEntry {}
        assertFalse("A pending frame must withhold the prior hint", hint(increase))
        frame.cancelEntry()
        assertTrue(requestReaderFocus(outside))
        assertFalse(hint(increase))
        assertFalse("Input in the activity retains normal entry behavior", hint(outside))
        assertTrue(outside.isAccessibilityFocused)
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun enteringWindowKeepsItsTitleWithoutCollectingUnpaintedEditorText() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var frame: MaterialSheetFrame
      fun windowText(): List<String> {
        val event = AccessibilityEvent.obtain(AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED)
        return try {
          event.text.add("Payment")
          frame.dispatchPopulateAccessibilityEvent(event)
          event.text.map { it.toString() }
        } finally {
          event.recycle()
        }
      }
      val painted = CountDownLatch(1)
      scenario.onActivity { activity ->
        frame = MaterialSheetFrame(BridgeReactContext(activity))
        activity.setContentView(frame)
        frame.addView(TextView(activity).apply {
          importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
          text = "Bill amount"
        })
        frame.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        assertEquals(listOf("Payment"), windowText())
        frame.beginEntry { painted.countDown() }
        frame.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
        frame.commitEntry()
        assertEquals(listOf("Payment"), windowText())
        frame.invalidate()
      }
      assertTrue(painted.await(4, TimeUnit.SECONDS))
      scenario.onActivity { assertEquals(listOf("Payment", "Bill amount"), windowText()) }
    }
  }

  @Test fun onlyACommittedFullHeightSlideCanSkipTheExtraAppearanceDraw() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val painted = CountDownLatch(1)
      lateinit var frame: MaterialSheetFrame
      fun needsDraw() = frame.needsAppearanceFrame(singleExpanded = true, needsViewport = false)
      scenario.onActivity { activity ->
        frame = MaterialSheetFrame(BridgeReactContext(activity))
        activity.setContentView(frame)
        assertTrue("No native slide observed", needsDraw())
        frame.beginEntry { painted.countDown() }
        assertTrue("Waiting for the slide", needsDraw())
        frame.commitEntry()
        assertTrue("Waiting for the compositor", needsDraw())
        frame.invalidate()
      }
      assertTrue(painted.await(4, TimeUnit.SECONDS))
      scenario.onActivity {
        assertFalse("The expanded editor is already visible", needsDraw())
        assertTrue("An inset replay still needs a frame", frame.needsAppearanceFrame(false, false))
        assertTrue("An open keyboard still needs a frame", frame.needsAppearanceFrame(true, true))
        frame.cancelEntry()
        assertTrue("A new attachment cannot reuse an old frame", needsDraw())
      }
    }
  }

  @Test fun settledSlidePublishesControlsOnCommitEvenWithALateAppearanceEvent() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val painted = CountDownLatch(1)
      lateinit var frame: MaterialSheetFrame
      lateinit var action: View
      val targets = ArrayList<View>()
      scenario.onActivity { activity ->
        val host = FrameLayout(activity)
        val panel = FrameLayout(activity)
        frame = MaterialSheetFrame(BridgeReactContext(activity))
        action = View(activity).apply { importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES }
        activity.setContentView(host)
        host.addView(panel)
        panel.addView(frame)
        frame.addView(action)
        host.layout(0, 0, 600, 900)
        panel.layout(0, 240, 600, 900)
        val bounds = MaterialSheetBackdropBounds(host, panel, View(activity), View(activity))
        frame.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        frame.beginEntry { painted.countDown() }
        fun draw(offset: Float): Boolean {
          panel.translationY = offset
          val settled = bounds.checkEntry(didAppear = false, animatorsEnabled = true)
          if (settled) frame.commitEntry()
          return settled
        }
        assertFalse("Initial layout precedes the slide", draw(0f))
        assertFalse(draw(660f))
        assertFalse("Rounding to a whole pixel would publish early", draw(0.25f))
        assertTrue(draw(0f))
        frame.addChildrenForAccessibility(targets)
        assertTrue("The compositor has not received the frame yet", targets.isEmpty())
        frame.invalidate()
        bounds.restore()
      }
      assertTrue(painted.await(4, TimeUnit.SECONDS))
      scenario.onActivity {
        frame.addChildrenForAccessibility(targets)
        assertEquals(listOf(action), targets)
        assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO, frame.importantForAccessibility)
      }
    }
  }

  @Test fun entryPublishesReaderActionsAfterTheCurrentWindowFrameOnly() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      val painted = CountDownLatch(1)
      var oldFrames = 0
      var newFrames = 0
      lateinit var frame: MaterialSheetFrame
      val targets = ArrayList<View>()
      scenario.onActivity { activity ->
        frame = MaterialSheetFrame(BridgeReactContext(activity))
        activity.setContentView(frame)
        frame.addView(View(activity).apply { importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES })
        frame.beginEntry { oldFrames++ }
        frame.commitEntry()
        frame.cancelEntry()
        frame.beginEntry { newFrames++; painted.countDown() }
        frame.commitEntry()
        frame.commitEntry()
        frame.addChildrenForAccessibility(targets)
        assertTrue(targets.isEmpty())
        frame.invalidate()
      }
      assertTrue(painted.await(4, TimeUnit.SECONDS))
      scenario.onActivity {
        frame.addChildrenForAccessibility(targets)
        assertEquals(1, targets.size)
        assertEquals(0, oldFrames)
        assertEquals(1, newFrames)
      }
    }
  }

  @Test fun paneVisibilityTracksTheActualScrollEdgesThroughResizeAndReaderReveal() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val root = FrameLayout(activity).apply { clipChildren = false }
        val viewport = MaterialSectionViewport(BridgeReactContext(activity))
        val pane = ScrollView(activity).apply { clipChildren = false }
        val content = FrameLayout(activity).apply { clipChildren = false }
        val row = View(activity).apply { isClickable = true }
        activity.setContentView(root)
        root.addView(viewport)
        viewport.addView(pane)
        pane.addView(content)
        content.addView(View(activity), 320, 900)
        content.addView(row, FrameLayout.LayoutParams(320, 96).apply { topMargin = 302 })
        val exact = View.MeasureSpec.EXACTLY
        fun resize(height: Int) {
          val widthSpec = View.MeasureSpec.makeMeasureSpec(320, exact)
          val heightSpec = View.MeasureSpec.makeMeasureSpec(height, exact)
          root.measure(widthSpec, View.MeasureSpec.makeMeasureSpec(650, exact))
          root.layout(0, 0, 320, 650)
          viewport.layout(0, 100, 320, 100 + height)
          pane.measure(widthSpec, heightSpec)
          pane.layout(0, 0, 320, height)
        }
        val visible = Rect()
        resize(420)
        assertTrue(row.getGlobalVisibleRect(visible))
        assertEquals(96, visible.height())
        resize(316)
        assertTrue(row.getGlobalVisibleRect(visible))
        assertEquals(14, visible.height())
        resize(300)
        assertFalse("The row starts two pixels beyond the pane", row.getGlobalVisibleRect(visible))
        assertFalse(row.createAccessibilityNodeInfo().isVisibleToUser)
        assertTrue(row.requestRectangleOnScreen(Rect(0, 0, row.width, row.height), true))
        assertTrue(row.getGlobalVisibleRect(visible))
        assertEquals(96, visible.height())
        pane.scrollTo(0, 400)
        assertFalse("The row ends two pixels above the pane", row.getGlobalVisibleRect(visible))
        assertEquals(content, row.parent)
      }
    }
  }

  @Test fun entryKeepsTheRealControlsMountedUntilTheirReaderBoundsAreStable() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val frame = MaterialSheetFrame(BridgeReactContext(activity))
        val close = View(activity).apply { importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES }
        activity.setContentView(frame)
        frame.addView(close)
        val targets = ArrayList<View>()
        frame.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        frame.addChildrenForAccessibility(targets)
        assertTrue(targets.isEmpty())
        assertEquals(frame, close.parent)
        frame.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
        frame.addChildrenForAccessibility(targets)
        assertEquals(listOf(close), targets)
      }
    }
  }

  @Test fun reverseDragsStayWithTheTouchedPaneAndCancelReleasesTheSheet() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        var intercepted = 0
        val host = object : FrameLayout(activity) {
          override fun onInterceptTouchEvent(event: MotionEvent): Boolean {
            if (event.actionMasked != MotionEvent.ACTION_MOVE) return false
            intercepted++
            return true
          }
        }
        val sheet = FrameLayout(activity).apply { id = R.id.design_bottom_sheet }
        val reactRoot = object : FrameLayout(activity) {
          override fun requestDisallowInterceptTouchEvent(disallowIntercept: Boolean) = Unit
        }
        val frame = MaterialSheetFrame(BridgeReactContext(activity))
        activity.setContentView(host)
        host.addView(sheet)
        sheet.addView(reactRoot)
        reactRoot.addView(frame)
        val exact = View.MeasureSpec.EXACTLY
        host.measure(View.MeasureSpec.makeMeasureSpec(600, exact), View.MeasureSpec.makeMeasureSpec(700, exact))
        host.layout(0, 0, 600, 700)
        fun pane(left: Int, width: Int): ScrollView {
          val scroll = ScrollView(activity)
          frame.addView(scroll)
          val content = FrameLayout(activity)
          content.addView(View(activity), width, 1300)
          scroll.addView(content)
          scroll.measure(View.MeasureSpec.makeMeasureSpec(width, exact), View.MeasureSpec.makeMeasureSpec(500, exact))
          scroll.layout(left, 100, left + width, 600)
          return scroll
        }
        val rail = pane(0, 150)
        val options = pane(150, 450)
        fun drag(x: Float, y: Float, end: Int = MotionEvent.ACTION_CANCEL) {
          val start = SystemClock.uptimeMillis()
          fun send(action: Int, elapsed: Long, offset: Float) {
            val event = MotionEvent.obtain(start, start + elapsed, action, x, y + offset, 0)
            try { host.dispatchTouchEvent(event) } finally { event.recycle() }
          }
          send(MotionEvent.ACTION_DOWN, 0, 0f)
          send(MotionEvent.ACTION_MOVE, 40, 48f)
          send(MotionEvent.ACTION_MOVE, 80, 80f)
          send(end, 320, 80f)
        }
        options.scrollTo(0, 300)
        drag(390f, 230f)
        assertTrue("The options receive the first reverse movement", options.scrollY in 1..299)
        assertEquals(0, rail.scrollY)
        assertEquals(0, intercepted)
        drag(70f, 230f)
        assertEquals("A rail at its leading edge can drag the sheet", 1, intercepted)
        rail.scrollTo(0, 300)
        drag(70f, 230f, MotionEvent.ACTION_UP)
        assertTrue("The independently scrolled rail can also reverse", rail.scrollY in 1..299)
        assertEquals(1, intercepted)
        drag(390f, 40f)
        assertEquals("The header remains draggable", 2, intercepted)
        options.scrollTo(0, 0)
        drag(390f, 230f)
        assertEquals("A scrolled sibling does not block dismissal", 3, intercepted)
      }
    }
  }
}
