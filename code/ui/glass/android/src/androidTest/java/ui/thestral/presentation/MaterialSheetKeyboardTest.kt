package ui.thestral.presentation

import android.app.Activity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ScrollView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MaterialSheetKeyboardTest {
  @Test fun reducedViewportKeepsEditorAndSubmitTogetherOncePerKeyboardSession() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val sheet = FrameLayout(activity)
        val scroll = ScrollView(activity)
        val form = FrameLayout(activity)
        val editor = EditText(activity).apply { showSoftInputOnFocus = false }
        val submit = Button(activity).apply {
          isEnabled = false
          importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
        }
        activity.setContentView(sheet)
        sheet.addView(scroll, FrameLayout.LayoutParams(600, -1).apply { topMargin = 112 })
        scroll.addView(form, 600, 630)
        form.addView(View(activity), 600, 630)
        form.addView(editor, FrameLayout.LayoutParams(600, 137).apply { topMargin = 125 })
        form.addView(submit, FrameLayout.LayoutParams(600, 138).apply { topMargin = 452 })
        fun layout(height: Int) {
          val exact = View.MeasureSpec.EXACTLY
          sheet.measure(View.MeasureSpec.makeMeasureSpec(600, exact), View.MeasureSpec.makeMeasureSpec(height, exact))
          sheet.layout(0, 0, 600, height)
        }
        layout(1344)
        assertTrue(editor.requestFocus())
        val events = mutableListOf<Int>()
        val keyboard = MaterialSheetKeyboard { events.add(it) }
        keyboard.applyViewport(sheet, 586)
        assertEquals("Wait for the React layout", 0, scroll.scrollY)
        layout(586)
        assertEquals(474, scroll.height)
        keyboard.applyViewport(sheet, 586)
        assertTrue("The disabled action must be fully exposed", submit.bottom - scroll.scrollY <= scroll.height)
        assertTrue("The focused field must also be visible", editor.top >= scroll.scrollY)
        editor.setText("Garden")
        submit.isEnabled = true
        // Android can request the caret rectangle after the first edited frame.
        keyboard.applyViewport(sheet, 586)
        scroll.scrollBy(0, -20)
        assertTrue(submit.bottom - scroll.scrollY > scroll.height)
        keyboard.applyViewport(sheet, 586)
        assertTrue("Typing exposes the entire active action", submit.bottom - scroll.scrollY <= scroll.height)
        assertTrue("The edited field must also be visible", editor.top >= scroll.scrollY)
        scroll.scrollBy(0, -20)
        keyboard.applyViewport(sheet, 586)
        assertEquals("The next small swipe is manual", editor.top - 20, scroll.scrollY)
        editor.setText("Park")
        keyboard.applyViewport(sheet, 586)
        assertEquals("Editing after a manual swipe preserves it", editor.top - 20, scroll.scrollY)
        scroll.scrollTo(0, 0)
        keyboard.applyViewport(sheet, 586)
        assertEquals("Preserve a manual swipe", 0, scroll.scrollY)
        keyboard.applyViewport(sheet, 0)
        submit.isEnabled = true
        keyboard.applyViewport(sheet, 586)
        assertTrue("The next keyboard session reveals Search again", submit.bottom - scroll.scrollY <= scroll.height)
        assertEquals(listOf(586, 0, 586), events)
        scroll.scrollTo(0, 0)
        layout(490)
        keyboard.applyViewport(sheet, 490)
        assertEquals("A distant action must never displace the editor", 0, scroll.scrollY)
      }
    }
  }
}
