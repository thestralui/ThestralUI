package ui.thestral.presentation

import android.app.Activity
import android.os.Build
import android.view.ContextThemeWrapper
import android.view.View
import android.view.WindowInsetsController
import android.widget.FrameLayout
import android.widget.TextView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.bottomsheet.BottomSheetDialog
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.Assume.assumeTrue
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

@RunWith(AndroidJUnit4::class)
class MaterialSheetBackdropTest {
  @Suppress("DEPRECATION")
  @Test fun sheetStatusInkFollowsTheUnderlyingWindowWithoutChangingNavigationInk() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val activity = View(runner.targetContext)
      val sheet = View(runner.targetContext)
      val status = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
      val navigation = View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
      sheet.systemUiVisibility = navigation
      activity.systemUiVisibility = status
      matchStatusBarForeground(activity, sheet)
      assertEquals(status or navigation, sheet.systemUiVisibility)
      activity.systemUiVisibility = 0
      matchStatusBarForeground(activity, sheet)
      assertEquals(navigation, sheet.systemUiVisibility)
    }
  }

  @Test fun floatingAlertPreservesTheFocusedSheetForeground() {
    assumeTrue(Build.VERSION.SDK_INT >= Build.VERSION_CODES.R)
    val mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var sheet: BottomSheetDialog
      val focused = CountDownLatch(1)
      scenario.onActivity { activity ->
        activity.window.insetsController!!.setSystemBarsAppearance(0, mask)
        val context = ContextThemeWrapper(activity, com.google.android.material.R.style.Theme_Material3_Light_NoActionBar)
        sheet = BottomSheetDialog(context).apply {
          setContentView(TextView(context).apply { text = "Checkout" })
          show()
        }
        sheet.window!!.insetsController!!.setSystemBarsAppearance(mask, mask)
        val decor = sheet.window!!.decorView
        decor.viewTreeObserver.addOnWindowFocusChangeListener { hasFocus ->
          if (hasFocus) focused.countDown()
        }
        if (decor.hasWindowFocus()) focused.countDown()
      }
      assertTrue("The sheet must own focus before opening the alert", focused.await(15, TimeUnit.SECONDS))
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, com.google.android.material.R.style.Theme_Material3_Light_NoActionBar)
        val alert = MaterialAlertDialogBuilder(context).setTitle("Payment").setPositiveButton("OK", null).create()
        try {
          assertTrue(sheet.window!!.decorView.hasWindowFocus())
          showMaterialAlert(alert, activity.window.decorView)
          assertEquals(mask, alert.window!!.insetsController!!.systemBarsAppearance and mask)
          assertTrue("Light status ink must remain legible over a white sheet", alert.window!!.attributes.dimAmount >= 0.56f)
          assertEquals(0, activity.window.insetsController!!.systemBarsAppearance and mask)
          alert.window!!.setDimAmount(0.75f)
          protectFloatingStatusContrast(alert.window, true)
          assertEquals(0.75f, alert.window!!.attributes.dimAmount, 0f)
          alert.window!!.setDimAmount(0.32f)
          protectFloatingStatusContrast(alert.window, false)
          assertEquals(0.32f, alert.window!!.attributes.dimAmount, 0f)
        } finally {
          alert.dismiss()
          sheet.dismiss()
        }
      }
    }
  }

  @Test fun movingEdgeRetainsOneOutsideActionAndRestoresTheOriginalViews() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val ctx = runner.targetContext
      val host = FrameLayout(ctx)
      val outside = View(ctx).apply { isClickable = true }
      var clicks = 0
      val scrim = View(ctx).apply { setOnClickListener { clicks++ } }
      val sheet = FrameLayout(ctx)
      listOf(outside,scrim,sheet).forEach { host.addView(it) }
      host.layout(0,0,600,900)
      outside.layout(0,0,600,900)
      scrim.layout(0,0,600,900)
      sheet.layout(0,240,600,900)
      val bounds = MaterialSheetBackdropBounds(host,sheet,scrim,outside)
      bounds.update()
      assertEquals(240,scrim.height)
      assertEquals(240,outside.height)
      assertFalse(outside.isClickable)
      assertTrue(scrim.performClick())
      assertEquals(1,clicks)
      sheet.translationY = -240f
      bounds.update()
      assertEquals(0,scrim.height)
      sheet.translationY = 80f
      bounds.update()
      assertEquals(320,scrim.height)
      sheet.layout(40,240,560,900)
      bounds.update()
      assertEquals(900,scrim.height)
      bounds.restore()
      assertTrue(outside.isClickable)
      assertEquals(900,outside.height)
    }
  }
}
