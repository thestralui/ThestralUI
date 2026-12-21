package ui.thestral.presentation

import android.content.DialogInterface
import android.os.SystemClock
import android.view.ContextThemeWrapper
import android.view.InputDevice
import android.view.MotionEvent
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import androidx.appcompat.app.AlertDialog
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialAlertResponseTest {
  private val negative = DialogInterface.BUTTON_NEGATIVE
  private val positive = DialogInterface.BUTTON_POSITIVE
  private val neutral = DialogInterface.BUTTON_NEUTRAL

  @Test fun keyboardEntryFocusesCancelAndTabReachesApproval() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var opener: Button
      lateinit var dialog: AlertDialog
      scenario.onActivity { activity ->
        opener = Button(activity)
        activity.setContentView(opener)
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val builder = MaterialAlertDialogBuilder(context).setTitle("Review").setMessage("Amount due")
        dialog = createMaterialAlert(builder, listOf("Pay", "Cancel"), 1) { _, _ -> }
      }
      runner.waitForIdleSync()
      val touch = opener.isInTouchMode
      try {
        scenario.onActivity { assertTrue(opener.requestFocusFromTouch()) }
        runner.waitForIdleSync()
        scenario.onActivity { activity -> showMaterialAlert(dialog, activity.window.decorView) }
        runner.waitForIdleSync()
        scenario.onActivity {
          val panel = requireNotNull(dialog.findViewById<ScrollView>(androidx.appcompat.R.id.buttonPanel))
          val cancel = dialog.getButton(negative)
          val pay = dialog.getButton(positive)
          assertFalse(panel.isFocusable)
          assertSame(cancel, dialog.currentFocus)
          assertSame(pay, cancel.focusSearch(View.FOCUS_FORWARD))
          assertTrue(pay.requestFocus())
          assertSame(cancel, pay.focusSearch(View.FOCUS_BACKWARD))
        }
      } finally {
        scenario.onActivity { dialog.dismiss() }
        if (touch) runner.setInTouchMode(true)
      }
    }
  }

  @Test fun enlargedArabicActionsKeepCancelBeforeApprovalAcrossWidthChanges() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val dialog = createMaterialAlert(MaterialAlertDialogBuilder(context).setTitle("مراجعة"),
          listOf("إلغاء", "ادفع الفاتورة"), 0) { _, _ -> }
        val cancel = dialog.getButton(negative)
        val pay = dialog.getButton(positive)
        val bar = pay.parent as LinearLayout
        bar.layoutDirection = View.LAYOUT_DIRECTION_RTL
        for (button in listOf(cancel, pay)) button.textSize = 32f
        // Measure the row itself. Each Material action adds an 8 dp start
        // margin outside its measured width, and the bar owns the spacer.
        bar.measure(0, 0)
        assertEquals(View.LAYOUT_DIRECTION_RTL, bar.layoutDirection)
        val wide = bar.measuredWidth + 32
        val narrow = bar.measuredWidth - minOf(cancel.measuredWidth, pay.measuredWidth)
        fun layout(width: Int) {
          val exact = View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY)
          repeat(2) {
            bar.measure(exact, 0)
            bar.layout(0, 0, width, bar.measuredHeight)
            if (!bar.viewTreeObserver.dispatchOnPreDraw()) return
          }
          error("The actions did not settle after reordering")
        }
        repeat(2) {
          layout(narrow)
          assertEquals(View.LAYOUT_DIRECTION_RTL, bar.layoutDirection)
          assertEquals(LinearLayout.VERTICAL, bar.orientation)
          assertTrue(bar.indexOfChild(cancel) < bar.indexOfChild(pay))
          assertTrue(cancel.height > 0 && pay.top >= cancel.top + cancel.height)
          layout(wide)
          assertEquals(View.LAYOUT_DIRECTION_RTL, bar.layoutDirection)
          assertEquals(LinearLayout.HORIZONTAL, bar.orientation)
          assertTrue(bar.indexOfChild(cancel) < bar.indexOfChild(pay))
          assertTrue(pay.width > 0 && pay.right <= cancel.left)
        }
      }
    }
  }

  @Test fun anAdditionalPointerCannotApproveOrCancelTheDialog() {
    val results = mutableListOf<Int?>()
    val instrumentation = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var dialog: AlertDialog
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        dialog = createMaterialAlert(MaterialAlertDialogBuilder(context).setTitle("Review"),
          listOf("Cancel", "Pay"), 0) { _, index -> results.add(index) }
        showMaterialAlert(dialog, activity.window.decorView)
      }
      instrumentation.waitForIdleSync()
      fun gesture(second: Int?) {
        scenario.onActivity {
          val down = SystemClock.uptimeMillis()
          val properties = Array(2) { index ->
            MotionEvent.PointerProperties().apply { id = index; toolType = MotionEvent.TOOL_TYPE_FINGER }
          }
          val points = arrayOf(positive, second ?: positive).mapIndexed { index, which ->
            val button = dialog.getButton(which)
            val location = IntArray(2)
            button.getLocationInWindow(location)
            MotionEvent.PointerCoords().apply {
              x = location[0] + button.width * (if (index == 0) 0.3f else 0.7f)
              y = location[1] + button.height / 2f
              pressure = 1f
            }
          }.toTypedArray()
          fun send(action: Int, count: Int) {
            val event = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, count, properties,
              points, 0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0)
            try {
              requireNotNull(dialog.window?.callback).dispatchTouchEvent(event)
            } finally {
              event.recycle()
            }
          }
          send(MotionEvent.ACTION_DOWN, 1)
          if (second != null) {
            val index = 1 shl MotionEvent.ACTION_POINTER_INDEX_SHIFT
            send(MotionEvent.ACTION_POINTER_DOWN or index, 2)
            send(MotionEvent.ACTION_POINTER_UP or index, 2)
          }
          send(MotionEvent.ACTION_UP, 1)
        }
        instrumentation.waitForIdleSync()
      }
      for (second in listOf(positive, negative)) {
        gesture(second)
        assertTrue(results.isEmpty())
        scenario.onActivity { assertTrue(dialog.isShowing) }
      }
      gesture(null)
      assertEquals(listOf(1), results)
    }
  }

  @Test fun cancelCannotBeOverwrittenByAPendingApproval() {
    exercise(listOf("Cancel", "Pay"), 0, 0) { button ->
      button(negative).performClick()
      repeat(4) { button(positive).performClick() }
    }
  }

  @Test fun threeActionsPreserveTheFirstChoiceAndItsOriginalIndex() {
    exercise(listOf("Details", "Cancel", "Continue"), 1, 0) { button ->
      button(neutral).performClick()
      button(negative).performClick()
      button(positive).performClick()
    }
    exercise(listOf("Continue", "Cancel"), 1, 0) { button ->
      button(positive).performClick()
      button(negative).performClick()
    }
  }

  @Test fun outsideDismissalRejectsAlreadyQueuedActions() {
    exercise(listOf("Confirm"), -1, null, cancelFirst = true) { button ->
      button(positive).performClick()
    }
  }

  private fun exercise(
    labels: List<String>,
    cancel: Int,
    expected: Int?,
    cancelFirst: Boolean = false,
    perform: ((Int) -> Button) -> Unit
  ) {
    val results = mutableListOf<Int?>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val builder = MaterialAlertDialogBuilder(context).setTitle("Review")
        val dialog = createMaterialAlert(builder, labels, cancel) { _, index -> results.add(index) }
        showMaterialAlert(dialog, activity.window.decorView)
        assertTrue(dialog.isShowing)
        if (cancelFirst) dialog.cancel()
        perform { dialog.getButton(it) }
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      assertEquals(listOf(expected), results)
    }
  }
}
