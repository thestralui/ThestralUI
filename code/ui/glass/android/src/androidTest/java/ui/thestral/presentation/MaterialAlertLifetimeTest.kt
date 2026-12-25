package ui.thestral.presentation

import android.content.DialogInterface
import androidx.appcompat.app.AlertDialog
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialAlertLifetimeTest {
  @Test fun onlyMatchingWindowsCloseAndRetiredButtonsCannotChooseAnAction() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      val results = mutableListOf<String?>()
      scenario.onActivity { activity ->
        fun show(token: String): MaterialDialogSession {
          val request = MaterialDialogRequest().apply {
            id = token
            title = "Remove trip?"
            cancelable = false
            actions = listOf(DialogAction().apply { id = "yes"; title = "Remove" })
          }
          return MaterialDialogSession.present(activity, request, false, false) { _, action, _ ->
            results.add(action)
          }
        }
        val first = show("alert-1")
        val window = first.window as AlertDialog
        first.dismissAlert("toast-1")
        assertTrue(window.isShowing)
        val button = window.getButton(DialogInterface.BUTTON_POSITIVE)
        first.dismissAlert("alert-1")
        assertFalse(window.isShowing)
        button.performClick()
        first.dismissAlert("alert-1")
        val next = show("alert-2")
        next.dismissAlert("alert-1")
        assertTrue(next.window.isShowing)
        (next.window as AlertDialog).getButton(DialogInterface.BUTTON_POSITIVE).performClick()
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      assertEquals(listOf(null, "yes"), results)
    }
  }
}
