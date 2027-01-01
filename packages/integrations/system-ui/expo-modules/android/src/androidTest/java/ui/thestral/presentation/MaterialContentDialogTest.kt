package ui.thestral.presentation

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Rect
import android.graphics.drawable.InsetDrawable
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ScrollView
import androidx.appcompat.app.AlertDialog
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.R as M
import com.google.android.material.color.MaterialColors
import com.google.android.material.shape.MaterialShapeDrawable
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialContentDialogTest {
  @Test fun anchoredContentFollowsTheResizedTriggerAndClosesWithoutCancelling() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      val runner = InstrumentationRegistry.getInstrumentation()
      lateinit var window: MaterialDialogWindow
      lateinit var trigger: Button
      lateinit var body: Button
      var dismissed = 0
      var initialTop = 0
      val growth = 48
      scenario.onActivity { activity ->
        trigger = Button(activity).apply { text = "Open" }
        activity.setContentView(trigger, android.view.ViewGroup.LayoutParams(
          android.view.ViewGroup.LayoutParams.WRAP_CONTENT, android.view.ViewGroup.LayoutParams.WRAP_CONTENT
        ))
        body = Button(activity).apply { text = "Details" }
        window = MaterialDialogWindow(body, { error("Unexpected cancellation") }, { dismissed++ }) { _, _ -> }
      }
      runner.waitForIdleSync()
      try {
        scenario.onActivity { activity ->
          window.update(activity, open = true, dark = false, cancelable = false, outside = false, anchor = trigger)
        }
        runner.waitForIdleSync()
        scenario.onActivity { activity ->
          val source = IntArray(2).also { trigger.getLocationOnScreen(it) }
          val content = IntArray(2).also { body.getLocationOnScreen(it) }
          assertTrue(body.isShown)
          assertTrue(content[1] >= source[1] + trigger.height)
          assertTrue(body.width < activity.window.decorView.width)
          val frame = (body.parent as ScrollView).parent as View
          val shape = frame.background as MaterialShapeDrawable
          assertEquals(
            MaterialColors.getColor(activity.materialTheme(false), M.attr.colorSurfaceContainer, "Popover"),
            shape.fillColor?.defaultColor
          )
          assertEquals(
            MaterialColors.getColor(activity.materialTheme(false), M.attr.colorOutlineVariant, "Popover"),
            shape.strokeColor?.defaultColor
          )
          assertEquals(1f, shape.strokeWidth, 0f)
          initialTop = content[1]
          trigger.layoutParams = trigger.layoutParams.apply { height = trigger.height + growth }
        }
        runner.waitForIdleSync()
        scenario.onActivity { activity ->
          val updated = IntArray(2).also { body.getLocationOnScreen(it) }
          assertEquals(initialTop + growth, updated[1])
          window.update(activity, open = false, dark = false, cancelable = false, outside = false)
          assertEquals(1, dismissed)
          assertTrue(body.parent == null)
        }
      } finally {
        scenario.onActivity { window.detach() }
      }
    }
  }

  @Test fun openPopupRedrawsItsFillAndOnePixelOutlineWhenTheLightPaletteChanges() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      val runner = InstrumentationRegistry.getInstrumentation()
      lateinit var trigger: Button
      lateinit var body: View
      lateinit var window: MaterialDialogWindow
      scenario.onActivity { activity ->
        trigger = Button(activity).apply { text = "Open" }
        activity.setContentView(trigger, android.view.ViewGroup.LayoutParams(200, 100))
        body = View(activity).apply { minimumWidth = 200; minimumHeight = 100 }
        window = MaterialDialogWindow(body, { error("Unexpected cancellation") }, {
          error("Unexpected dismissal")
        }) { _, _ -> }
      }
      runner.waitForIdleSync()
      try {
        var frame: View? = null
        for ((fill, border) in listOf(
          0xffe2f8f3.toInt() to 0xff184732.toInt(),
          0xfffff1d8.toInt() to 0xff704315.toInt()
        )) {
          scenario.onActivity { activity ->
            window.update(activity, open = true, dark = false, cancelable = true, outside = true,
              anchor = trigger, popoverBackground = fill, popoverBorderColor = border)
          }
          runner.waitForIdleSync()
          scenario.onActivity {
            val current = (body.parent as ScrollView).parent as View
            if (frame != null) assertSame(frame, current)
            frame = current
            assertTrue(current.isShown)
            val bitmap = Bitmap.createBitmap(current.width, current.height, Bitmap.Config.ARGB_8888)
            try {
              current.draw(Canvas(bitmap))
              assertEquals(border, bitmap.getPixel(current.width / 2, 0))
              assertEquals(fill, bitmap.getPixel(current.width / 2, 1))
            } finally {
              bitmap.recycle()
            }
          }
        }
      } finally {
        scenario.onActivity { window.detach() }
      }
    }
  }

  @Test fun closingAndReopeningInOneFrameReportsTheNewViewportAtTheSameSize() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      val first = CountDownLatch(1)
      val reopened = CountDownLatch(1)
      val sizes = mutableListOf<Pair<Int, Int>>()
      var dismissed = 0
      lateinit var body: View
      lateinit var window: MaterialDialogWindow
      scenario.onActivity { activity ->
        body = View(activity).apply { minimumHeight = 80 }
        window = MaterialDialogWindow(body, { error("Unexpected cancellation") }, { dismissed++ }) { w, h ->
          sizes.add(w to h)
          if (dismissed == 0) first.countDown() else reopened.countDown()
        }
        window.update(activity, open = true, dark = false, cancelable = true, outside = true)
      }
      try {
        assertTrue(first.await(5, TimeUnit.SECONDS))
        scenario.onActivity { activity ->
          assertTrue(body.isShown)
          window.update(activity, open = false, dark = false, cancelable = true, outside = true)
          window.update(activity, open = true, dark = false, cancelable = true, outside = true)
        }
        assertTrue("Missing enter completion on reopen", reopened.await(5, TimeUnit.SECONDS))
        InstrumentationRegistry.getInstrumentation().waitForIdleSync()
        scenario.onActivity {
          assertEquals(sizes.first(), sizes.last())
          assertEquals(1, dismissed)
          assertTrue(body.isShown)
        }
      } finally {
        scenario.onActivity { window.detach() }
      }
    }
  }

  @Test fun closingBeforeAttachmentOrAfterDetachmentReportsExactlyOneRemovalPerRequest() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val body = View(activity)
        var dismissed = 0
        val window = MaterialDialogWindow(body, { error("Unexpected cancellation") }, { dismissed++ }) { _, _ -> }
        fun request(open: Boolean, attached: Boolean = false) {
          window.update(if (attached) activity else null, open, dark = true, cancelable = false, outside = false)
        }
        request(false)
        assertEquals(0, dismissed)
        request(true)
        request(true)
        request(false)
        request(false, attached = true)
        assertEquals(1, dismissed)
        assertFalse(body.isAttachedToWindow)
        request(true, attached = true)
        assertTrue(body.parent != null)
        window.detach()
        assertEquals(1, dismissed)
        request(false)
        request(false)
        assertEquals(2, dismissed)
        assertTrue(body.parent == null)
      }
    }
  }

  @Test fun dialogUsesTheMaterialSurfaceAndBoundsChangingContent() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var body: View
      lateinit var dialog: AlertDialog
      var width = 0
      var height = 0
      scenario.onActivity { activity ->
        val context = activity.materialTheme(false)
        body = View(context).apply { minimumHeight = 80 }
        dialog = createMaterialContentDialog(context, body) { w, h -> width = w; height = h }
        showMaterialAlert(dialog, activity.window.decorView)
      }
      try {
        runner.waitForIdleSync()
        scenario.onActivity { activity ->
          val window = requireNotNull(dialog.window)
          val background = window.decorView.background as InsetDrawable
          assertTrue(background.drawable is MaterialShapeDrawable)
          assertTrue(window.attributes.flags and WindowManager.LayoutParams.FLAG_DIM_BEHIND != 0)
          assertEquals(80, body.height)
          assertEquals(width, body.width)
          assertTrue(width in 1..activity.window.decorView.width)
          body.minimumHeight = activity.window.decorView.height * 2
        }
        runner.waitForIdleSync()
        scenario.onActivity { activity ->
          val viewport = body.parent as ScrollView
          assertTrue(height in 81..activity.window.decorView.height)
          assertEquals(height, viewport.height)
          assertEquals(width, viewport.width)
          assertTrue(viewport.canScrollVertically(1))
          assertTrue(body.height > viewport.height)
        }
      } finally {
        scenario.onActivity { dialog.dismiss() }
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun backDismissesOnlyTheTopWindowAndHonoursTheParentsLock() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var parent: AlertDialog
      lateinit var child: AlertDialog
      lateinit var trigger: Button
      scenario.onActivity { activity ->
        val context = activity.materialTheme(true)
        trigger = Button(context).apply { text = "Details"; isFocusableInTouchMode = true }
        parent = createMaterialContentDialog(context, trigger) { _, _ -> }
        parent.configureContentDismissal(cancelable = false, outside = true)
        showMaterialAlert(parent, activity.window.decorView)
      }
      try {
        runner.waitForIdleSync()
        scenario.onActivity { activity ->
          assertTrue(trigger.requestFocus())
          val context = activity.materialTheme(true)
          child = createMaterialContentDialog(context, Button(context)) { _, _ -> }
          child.configureContentDismissal(cancelable = true, outside = false)
          showMaterialAlert(child, activity.window.decorView)
        }
        try {
          runner.waitForIdleSync()
          scenario.onActivity {
            val now = SystemClock.uptimeMillis()
            val outside = MotionEvent.obtain(now, now, MotionEvent.ACTION_OUTSIDE, -1f, -1f, 0)
            try {
              child.onTouchEvent(outside)
              assertTrue(child.isShowing)
              child.onBackPressed()
              assertFalse(child.isShowing)
              parent.onTouchEvent(outside)
              parent.onBackPressed()
              assertTrue(parent.isShowing)
            } finally {
              outside.recycle()
            }
          }
          runner.waitForIdleSync()
          scenario.onActivity {
            assertSame(trigger, parent.currentFocus)
            parent.configureContentDismissal(cancelable = true, outside = true)
            parent.onBackPressed()
            assertFalse(parent.isShowing)
          }
        } finally {
          scenario.onActivity { child.dismiss() }
        }
      } finally {
        scenario.onActivity { parent.dismiss() }
      }
    }
  }

  @Test fun aLateEditorCanConnectToTheDialogInputMethod() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var body: FrameLayout
      lateinit var window: MaterialDialogWindow
      scenario.onActivity { activity ->
        body = FrameLayout(activity).apply { minimumHeight = 120 }
        window = MaterialDialogWindow(body, {}, {}) { _, _ -> }
        window.update(activity, open = true, dark = false, cancelable = true, outside = true)
      }
      try {
        InstrumentationRegistry.getInstrumentation().waitForIdleSync()
        scenario.onActivity { activity ->
          val flags = (body.rootView.layoutParams as WindowManager.LayoutParams).flags
          assertEquals(0, flags and WindowManager.LayoutParams.FLAG_ALT_FOCUSABLE_IM)
          val field = EditText(activity)
          body.addView(field)
          assertTrue(field.requestFocus())
          assertTrue(field.onCreateInputConnection(android.view.inputmethod.EditorInfo()) != null)
        }
      } finally {
        scenario.onActivity { window.detach() }
      }
    }
  }

  @Test fun requestedSideOffsetsTheWholeContentAndClampsToTheVisibleWindow() {
    val source = Rect(130, 140, 170, 180)
    val frame = Rect(20, 35, 285, 295)
    assertEquals(100 to 80, popupOrigin("top", source, frame, 100, 60))
    assertEquals(100 to 180, popupOrigin("bottom", source, frame, 100, 60))
    assertEquals(30 to 130, popupOrigin("left", source, frame, 100, 60))
    assertEquals(170 to 130, popupOrigin("right", source, frame, 100, 60))
    assertEquals(20 to 35, popupOrigin("top", Rect(0, 0, 30, 30), frame, 100, 60))
    assertEquals(185 to 235, popupOrigin("right", Rect(245, 270, 285, 295), frame, 100, 60))
  }
}
