package ui.thestral.presentation

import android.app.Activity
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ScrollView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.filters.SdkSuppress
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
@SdkSuppress(minSdkVersion = Build.VERSION_CODES.Q)
class MaterialSheetFocusTest {
  private class Action(activity: Activity) : Button(activity) {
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

  @Suppress("DEPRECATION")
  private fun FrameLayout.send(child: View, type: Int) {
    val event = AccessibilityEvent.obtain(type)
    try {
      assertTrue(accessibilityDelegate!!.onRequestSendAccessibilityEvent(this, child, event))
    } finally {
      event.recycle()
    }
  }

  private fun FrameLayout.resize(height: Int) {
    val exact = View.MeasureSpec.EXACTLY
    measure(View.MeasureSpec.makeMeasureSpec(400, exact), View.MeasureSpec.makeMeasureSpec(height, exact))
    layout(0, 0, 400, height)
  }

  @Test fun swipingAChoiceOutOfTheEditorPreservesFocusAndTheNewPosition() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val sheet = FrameLayout(activity)
        val editor = ScrollView(activity)
        val content = FrameLayout(activity)
        val choice = Action(activity)
        activity.setContentView(sheet)
        sheet.addView(editor, 400, 300)
        editor.addView(content, 400, 900)
        content.addView(View(activity), 400, 900)
        content.addView(choice, 320, 126)
        sheet.resize(300)
        val listener = SheetScrollFocus()
        listener.attach(sheet)
        sheet.send(editor, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        editor.scrollTo(0, 500)
        sheet.send(editor, AccessibilityEvent.TYPE_VIEW_SCROLLED)
        sheet.send(editor, AccessibilityEvent.TYPE_VIEW_SCROLLED)
        assertEquals(500, editor.scrollY)
        assertEquals(0, choice.clears)
        assertTrue(choice.reading)
        sheet.send(editor, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED)
        choice.reading = true
        sheet.send(editor, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        assertEquals(0, editor.scrollY)
        assertTrue(choice.reading)
        listener.detach()
      }
    }
  }

  @Test fun fixedActionIsRecheckedAfterResizeAndPendingChecksEndOnDetach() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val sheet = FrameLayout(activity)
        val apply = Action(activity)
        activity.setContentView(sheet)
        sheet.addView(apply, FrameLayout.LayoutParams(320, 126).apply { topMargin = 370 })
        sheet.resize(500)
        val listener = SheetScrollFocus()
        listener.attach(sheet)
        sheet.send(apply, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        sheet.resize(300)
        sheet.resize(500)
        sheet.viewTreeObserver.dispatchOnPreDraw()
        assertTrue("A correction in the same frame must keep focus", apply.reading)
        sheet.resize(300)
        sheet.viewTreeObserver.dispatchOnPreDraw()
        assertEquals(0, apply.clears)
        sheet.resize(500)
        apply.reading = true
        sheet.send(apply, AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
        sheet.resize(300)
        listener.detach()
        sheet.viewTreeObserver.dispatchOnPreDraw()
        assertEquals(0, apply.clears)
        assertTrue(apply.reading)
      }
    }
  }
}
