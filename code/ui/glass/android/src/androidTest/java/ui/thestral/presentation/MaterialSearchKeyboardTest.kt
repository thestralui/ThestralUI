package ui.thestral.presentation

import android.app.Activity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MaterialSearchKeyboardTest {
  @Test fun closingSearchOnlyDismissesTheHardwareFocusedRowsKeyboard() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var row: LinearLayout
      lateinit var query: EditText
      lateinit var close: Button
      lateinit var other: EditText
      scenario.onActivity { activity ->
        row = LinearLayout(activity)
        query = EditText(activity).apply { showSoftInputOnFocus = false }
        close = Button(activity)
        other = EditText(activity).apply { showSoftInputOnFocus = false }
        row.addView(query, 160, 96)
        row.addView(close, 120, 96)
        activity.setContentView(LinearLayout(activity).apply {
          orientation = LinearLayout.VERTICAL
          addView(row, 320, 96)
          addView(other, 320, 96)
        })
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity {
        val touch = row.isInTouchMode
        try {
          assertTrue(close.requestFocusFromTouch())
          assertTrue(canHideRestoredSearchKeyboard(row))
          assertTrue(query.requestFocus())
          assertTrue(canHideRestoredSearchKeyboard(row))
          assertTrue(query.isFocused)
          assertTrue(other.requestFocus())
          assertFalse(canHideRestoredSearchKeyboard(row))
          assertTrue(other.isFocused)
          row.visibility = View.GONE
          assertFalse(canHideRestoredSearchKeyboard(row))
        } finally {
          // requestFocusFromTouch changes the input mode for the entire display.
          if (touch) InstrumentationRegistry.getInstrumentation().setInTouchMode(true)
        }
      }
    }
  }

  @Test fun delayedDismissalRespectsTheCurrentNativeFocusOwner() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var row: LinearLayout
      lateinit var query: EditText
      lateinit var close: Button
      lateinit var back: Button
      lateinit var other: EditText
      scenario.onActivity { activity ->
        val page = LinearLayout(activity).apply { orientation = LinearLayout.VERTICAL }
        row = LinearLayout(activity)
        query = EditText(activity).apply { showSoftInputOnFocus = false }
        close = Button(activity).apply { isFocusableInTouchMode = true }
        back = Button(activity).apply { isFocusableInTouchMode = true }
        other = EditText(activity).apply { showSoftInputOnFocus = false }
        row.addView(query, 160, 96)
        row.addView(close, 120, 96)
        page.addView(back, 120, 96)
        page.addView(row, 320, 96)
        page.addView(other, 280, 96)
        activity.setContentView(page)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity {
        assertTrue(query.requestFocus())
        assertFalse(canHideSearchKeyboard(row))
        assertTrue(close.requestFocus())
        assertFalse("Close belongs to the same field", canHideSearchKeyboard(row))
        assertTrue(back.requestFocus())
        assertTrue(canHideSearchKeyboard(row))
        assertTrue(other.requestFocus())
        assertFalse("Preserve a new editor's keyboard", canHideSearchKeyboard(row))
        assertTrue(other.isFocused)
        assertTrue(query.requestFocus())
        assertFalse("The field was revisited", canHideSearchKeyboard(row))
        assertTrue(back.requestFocus())
        row.visibility = View.GONE
        assertFalse("The old page has left", canHideSearchKeyboard(row))
      }
    }
  }
}
