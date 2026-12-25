package ui.thestral.presentation

import android.content.DialogInterface
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.core.view.allViews
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.bottomsheet.BottomSheetDialog
import com.google.android.material.textfield.TextInputLayout
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialDialogsTest {
  private val runner = InstrumentationRegistry.getInstrumentation()

  @Suppress("DEPRECATION")
  @Test fun lockedAlertsRequireAnExplicitChoice() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      val results = mutableListOf<String?>()
      scenario.onActivity { activity ->
        val request = MaterialDialogRequest().apply {
          title = "Save changes?"
          cancelable = false
          actions = listOf(DialogAction().apply { id = "save"; title = "Save" })
        }
        val dialog = presentMaterialDialog(activity, request, false, false) { _, action, _ ->
          results.add(action)
        } as AlertDialog
        dialog.onBackPressed()
        assertTrue(dialog.isShowing)
        assertTrue(dialog.getButton(DialogInterface.BUTTON_POSITIVE).performClick())
      }
      runner.waitForIdleSync()
      assertEquals(listOf("save"), results)
    }
  }

  @Test fun materialAlertReturnsTheEditedValueWithTheChosenAction() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      val results = mutableListOf<Pair<String?, Map<String, String>>>()
      scenario.onActivity { activity ->
        val request = MaterialDialogRequest().apply {
          title = "Rename trip"
          actions = listOf(
            DialogAction().apply { id = "save"; title = "Save" },
            DialogAction().apply { id = "cancel"; title = "Cancel"; role = "cancel" }
          )
          fields = listOf(DialogField().apply { id = "trip"; value = "Portland"; placeholder = "Trip title" })
        }
        val dialog = presentMaterialDialog(activity, request, false, true) { _, action, values ->
          results.add(action to values)
        } as AlertDialog
        val input = dialog.window!!.decorView.allViews.filterIsInstance<TextInputLayout>().single()
        val editor = requireNotNull(input.editText)
        assertEquals("Trip title", input.hint)
        assertEquals("Portland", editor.text.toString())
        editor.setText("Seattle")
        assertTrue(dialog.getButton(DialogInterface.BUTTON_POSITIVE).performClick())
        dialog.getButton(DialogInterface.BUTTON_NEGATIVE).performClick()
      }
      runner.waitForIdleSync()
      assertEquals(listOf("save" to mapOf("trip" to "Seattle")), results)
    }
  }

  @Test fun bottomSheetRespectsDisabledRowsAndReturnsTheSelectedIdOnce() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      val results = mutableListOf<String?>()
      scenario.onActivity { activity ->
        val request = MaterialDialogRequest().apply {
          title = "Trip options"
          actions = listOf(
            DialogAction().apply { id = "archive"; title = "Archive"; disabled = true },
            DialogAction().apply { id = "remove"; title = "Delete trip"; role = "destructive" }
          )
        }
        val dialog = presentMaterialDialog(activity, request, true, false) { _, action, _ ->
          results.add(action)
        } as BottomSheetDialog
        val rows = dialog.window!!.decorView.allViews.filterIsInstance<TextView>()
        val disabled = rows.single { it.text == "Archive" }
        assertFalse(disabled.isEnabled)
        disabled.performClick()
        assertTrue(dialog.isShowing)
        assertTrue(rows.single { it.text == "Delete trip" }.performClick())
        dialog.dismiss()
      }
      runner.waitForIdleSync()
      assertEquals(listOf("remove"), results)
    }
  }
}
