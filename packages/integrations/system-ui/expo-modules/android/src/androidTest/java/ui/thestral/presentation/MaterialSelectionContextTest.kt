package ui.thestral.presentation

import android.app.Activity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ScrollView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MaterialSelectionContextTest {
  // In keyboard mode a ScrollView can report success after focusing a
  // child. Establish the same initial owner in either input mode, then
  // restore normal focus search before exercising the reveal.
  private fun ScrollView.focusPane(activity: Activity) {
    val previous = descendantFocusability
    descendantFocusability = ViewGroup.FOCUS_BEFORE_DESCENDANTS
    try {
      assertTrue(requestFocus())
    } finally {
      descendantFocusability = previous
    }
    assertSame(this, activity.currentFocus)
  }

  @Test fun aLateNativeSelectionWaitsForTheCommitButYieldsToASwipe() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val pane = ScrollView(activity).apply {
          isVerticalFadingEdgeEnabled = false
          isFocusableInTouchMode = true
        }
        val content = FrameLayout(activity)
        val choice = Button(activity)
        activity.setContentView(pane)
        pane.addView(content, 400, 1400)
        content.addView(View(activity), 400, 1400)
        content.addView(choice, FrameLayout.LayoutParams(300, 100).apply { topMargin = 900 })
        fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
        pane.measure(exact(400), exact(500))
        pane.layout(0, 0, 400, 500)
        pane.focusPane(activity)
        pane.scrollTo(0, 0)
        assertFalse(revealSelection(choice))
        pane.viewTreeObserver.dispatchOnPreDraw()
        assertEquals("A pending choice cannot move the list", 0, pane.scrollY)
        choice.isSelected = true
        pane.viewTreeObserver.dispatchOnPreDraw()
        assertEquals("The choice committed without another layout", 500, pane.scrollY)
        assertSame(pane, activity.currentFocus)
        assertFalse(choice.isAccessibilityFocused)

        choice.isSelected = false
        pane.viewTreeObserver.dispatchOnPreDraw()
        pane.scrollTo(0, 0)
        assertFalse(revealSelection(choice))
        pane.scrollTo(0, 130)
        choice.isSelected = true
        pane.viewTreeObserver.dispatchOnPreDraw()
        assertEquals("An intervening scroll wins", 130, pane.scrollY)
      }
    }
  }

  @Test fun aFittingSelectionLeavesNoActionSliverAtEitherEdge() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val pane = ScrollView(activity).apply {
          isVerticalFadingEdgeEnabled = false
          isFocusableInTouchMode = true
        }
        val content = FrameLayout(activity)
        val group = MaterialReaderGroup(BridgeReactContext(activity)).apply { revealFromStart = true }
        val choice = Button(activity).apply { isSelected = true }
        activity.setContentView(pane)
        pane.addView(content, 400, 1400)
        content.addView(View(activity), 400, 1400)
        val before = Button(activity)
        val after = Button(activity)
        content.addView(before, FrameLayout.LayoutParams(300, 101).apply { topMargin = 200 })
        content.addView(group, FrameLayout.LayoutParams(400, 355).apply { topMargin = 365 })
        group.addView(choice)
        content.addView(after, FrameLayout.LayoutParams(300, 117).apply { topMargin = 803 })
        fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
        pane.measure(exact(400), exact(500))
        pane.layout(0, 0, 400, 500)
        choice.measure(exact(300), exact(100))
        choice.layout(0, 45, 300, 145)
        pane.focusPane(activity)
        pane.scrollTo(0, 300)
        assertTrue(revealSelection(choice))
        assertEquals(before.bottom, pane.scrollY)
        pane.scrollTo(0, 304)
        assertTrue(revealSelection(choice))
        assertEquals(after.top, pane.scrollY + pane.height)

        // No gap can accommodate the whole group between these neighbours.
        before.layout(0, 200, 300, 320)
        after.layout(0, 797, 300, 920)
        pane.scrollTo(0, 300)
        assertFalse(revealSelection(choice))
        assertEquals(300, pane.scrollY)
        assertSame(pane, activity.currentFocus)
        assertFalse(choice.isAccessibilityFocused)
      }
    }
  }

  @Test fun aReflowRevealsTheWholeOptedInGroupWhenItFits() {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val pane = ScrollView(activity).apply {
          isVerticalFadingEdgeEnabled = false
          isFocusableInTouchMode = true
        }
        val content = FrameLayout(activity)
        val group = MaterialReaderGroup(BridgeReactContext(activity))
        val choice = Button(activity).apply { isSelected = true }
        activity.setContentView(pane)
        pane.addView(content, 400, 1200)
        content.addView(View(activity), 400, 1200)
        content.addView(group, FrameLayout.LayoutParams(400, 500).apply { topMargin = 200 })
        group.addView(choice)
        fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
        pane.measure(exact(400), exact(500))
        pane.layout(0, 0, 400, 500)
        choice.measure(exact(240), exact(100))
        choice.layout(0, 200, 240, 300)
        assertTrue(pane.requestFocus())
        val focus = activity.currentFocus
        pane.scrollTo(0, 325)
        assertFalse(revealSelection(choice))
        assertEquals(325, pane.scrollY)
        group.revealFromStart = true
        assertTrue(revealSelection(choice))
        assertEquals(200, pane.scrollY)
        group.layout(0, 240, 400, 740)
        pane.viewTreeObserver.dispatchOnPreDraw()
        assertEquals(240, pane.scrollY)
        group.layout(0, 200, 400, 701)
        pane.scrollTo(0, 325)
        assertFalse(revealSelection(choice))
        assertEquals(325, pane.scrollY)
        assertSame(focus, activity.currentFocus)
        assertFalse(choice.isAccessibilityFocused)
      }
    }
  }

  @Test fun changingLanguageKeepsOtherSelectionsVisibleOnlyWhenTheyFit() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        for (direction in listOf(View.LAYOUT_DIRECTION_LTR, View.LAYOUT_DIRECTION_RTL)) {
          val pane = ScrollView(activity).apply {
            layoutDirection = direction
            isVerticalFadingEdgeEnabled = false
            isFocusableInTouchMode = true
          }
          val content = FrameLayout(activity)
          activity.setContentView(pane)
          pane.addView(content, 400, 1200)
          content.addView(View(activity), 400, 1200)
          fun choice(y: Int) = Button(activity).apply {
            isSelected = true
            content.addView(this, FrameLayout.LayoutParams(300, 100).apply { topMargin = y })
          }
          val mode = choice(200)
          val language = choice(410)
          val size = choice(660)
          val exact = View.MeasureSpec.EXACTLY
          pane.measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(500, exact))
          pane.layout(0, 0, 400, 500)
          assertTrue(pane.requestFocus())
          val focus = activity.currentFocus
          pane.scrollTo(0, 225)
          fun fits(item: View) = item.top >= pane.scrollY && item.bottom <= pane.scrollY + pane.height
          assertTrue(fits(language))
          assertFalse(fits(mode))
          assertFalse(fits(size))
          assertTrue(revealSelection(language, listOf(size, mode)))
          assertTrue(fits(language) && fits(size))
          assertFalse("The first related selection has priority", fits(mode))

          // The active language stays stationary through another layout.
          // Its related choices can now share a single viewport.
          size.layout(0, 580, 300, 680)
          pane.viewTreeObserver.dispatchOnPreDraw()
          assertTrue(fits(language) && fits(mode) && fits(size))
          assertSame(focus, activity.currentFocus)
          assertFalse(language.isAccessibilityFocused)

          // A swipe supersedes the pending reveal, even if labels move again.
          pane.scrollTo(0, 380)
          size.layout(0, 680, 300, 780)
          pane.viewTreeObserver.dispatchOnPreDraw()
          assertEquals(380, pane.scrollY)
          mode.isSelected = false
          content.removeView(size)
          assertFalse(revealSelection(language, listOf(mode, size)))
          assertEquals(380, pane.scrollY)
        }
      }
    }
  }
}
