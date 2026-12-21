package ui.thestral.presentation

import android.view.ContextThemeWrapper
import android.widget.TextView
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.Lifecycle
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.google.android.material.R
import com.google.android.material.bottomsheet.BottomSheetDialog
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MaterialSheetLifecycleTest {
  @Test fun activityRecreationDismissesBeforeTheDelayedFabricDrop() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var original: BottomSheetDialog
      val binding = MaterialSheetLifecycle()
      scenario.onActivity { activity ->
        val theme = ContextThemeWrapper(activity, R.style.Theme_Material3_DayNight_NoActionBar)
        val content = TextView(theme)
        original = BottomSheetDialog(theme)
        original.setContentView(content)
        original.show()
        binding.attach(activity, content)
      }
      scenario.moveToState(Lifecycle.State.CREATED)
      scenario.moveToState(Lifecycle.State.RESUMED)
      scenario.onActivity { assertTrue("Backgrounding preserves the sheet", original.isShowing) }
      scenario.recreate()
      scenario.onActivity {
        assertFalse("Dialog must close before window removal", original.isShowing)
        original.dismiss()
        binding.detach()
      }
    }
  }

  @Test fun detachedContentCannotDismissAReusedDialog() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val theme = ContextThemeWrapper(activity, R.style.Theme_Material3_DayNight_NoActionBar)
        val content = TextView(theme)
        val dialog = BottomSheetDialog(theme)
        val binding = MaterialSheetLifecycle()
        dialog.setContentView(content)
        dialog.show()
        try {
          binding.attach(activity, content)
          binding.detach()
          binding.onDestroy(activity)
          assertTrue(dialog.isShowing)
        } finally {
          dialog.dismiss()
        }
      }
    }
  }
}
