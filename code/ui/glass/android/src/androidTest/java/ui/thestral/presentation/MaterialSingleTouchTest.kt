package ui.thestral.presentation

import android.os.SystemClock
import android.view.ContextThemeWrapper
import android.view.InputDevice
import android.view.MotionEvent
import android.view.View
import android.widget.LinearLayout
import androidx.appcompat.app.AlertDialog
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialSingleTouchTest {
  private fun gesture(first: View, other: View?, dispatch: (MotionEvent) -> Boolean) {
    val down = SystemClock.uptimeMillis()
    val ids = Array(2) { index ->
      MotionEvent.PointerProperties().apply { id = index; toolType = MotionEvent.TOOL_TYPE_FINGER }
    }
    val points = arrayOf(first, other ?: first).mapIndexed { i, view ->
      val xy = IntArray(2)
      view.getLocationInWindow(xy)
      MotionEvent.PointerCoords().apply {
        x = xy[0] + view.width * (if (i == 0) 0.36f else 0.67f)
        y = xy[1] + view.height / 2f
        pressure = 1f
      }
    }.toTypedArray()
    fun send(action: Int, count: Int) {
      val event = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, count, ids,
        points, 0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0)
      try {
        assertTrue(dispatch(event))
        assertEquals(action, event.action)
      } finally {
        event.recycle()
      }
    }
    send(MotionEvent.ACTION_DOWN, 1)
    if (other != null) {
      val second = 1 shl MotionEvent.ACTION_POINTER_INDEX_SHIFT
      repeat(2) {
        send(MotionEvent.ACTION_POINTER_DOWN or second, 2)
        send(MotionEvent.ACTION_POINTER_UP or second, 2)
        send(MotionEvent.ACTION_MOVE, 1)
      }
    }
    send(MotionEvent.ACTION_UP, 1)
  }

  @Suppress("DEPRECATION")
  private fun stepper(activity: FragmentActivity): MaterialInputView {
    val context = ContextThemeWrapper(activity, inputDialogTheme(false))
    val provider = object : ModulesProvider {
      override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
    }
    val react: ReactApplicationContext = object : BridgeReactContext(context) {
      override fun isBridgeless() = true
      override fun getNativeModules() = emptyList<com.facebook.react.bridge.NativeModule>()
    }
    val themed = com.facebook.react.uimanager.ThemedReactContext(react, context, null, 1)
    val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
    val host = MaterialInputView(themed, app)
    host.applyConfig(InputConfiguration().apply { kind = "stepper"; value = "2"; label = "Guests" })
    return host
  }

  @Test fun aStepperCancelsBeforeTheContactCanSplitAcrossItsButtons() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ReactNativeFeatureFlagsForTests.setUp()
    val edits = mutableListOf<Int>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scene ->
      lateinit var minus: View
      lateinit var plus: View
      lateinit var sibling: View
      scene.onActivity { activity ->
        val host = stepper(activity)
        val row = host.getChildAt(0) as LinearLayout
        minus = row.getChildAt(0)
        plus = row.getChildAt(2)
        minus.setOnClickListener { edits.add(-1) }
        plus.setOnClickListener { edits.add(1) }
        // A sibling can claim the extra pointer before the field sees it.
        val context = host.context
        val pane = MaterialFocusRegion(context)
        val content = LinearLayout(context)
        sibling = android.widget.Button(context).apply { setOnClickListener { edits.add(2) } }
        content.addView(host, 500, 200)
        content.addView(sibling, 180, 200)
        pane.addView(content)
        activity.setContentView(pane)
        // Fabric normally supplies the pane's child layout.
        val exact = View.MeasureSpec.EXACTLY
        content.measure(View.MeasureSpec.makeMeasureSpec(680, exact), View.MeasureSpec.makeMeasureSpec(200, exact))
        // The edge-to-edge activity can draw its action bar over the
        // first row. Put the test surface in the middle of the window.
        pane.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ ->
          val top = (pane.height - content.measuredHeight) / 2
          content.layout(0, top, content.measuredWidth, top + content.measuredHeight)
        }
      }
      runner.waitForIdleSync()
      for (other in listOf(minus, plus, sibling, null)) {
        scene.onActivity { activity ->
          if (other == null) assertEquals(listOf(2, 2, 1), edits) else assertTrue(edits.isEmpty())
          assertTrue(plus.isShown && plus.width > 0)
          gesture(plus, other, activity::dispatchTouchEvent)
        }
        // A real Android button posts its click to the attached view.
        runner.waitForIdleSync()
      }
      scene.onActivity { minus.performClick() }
      assertEquals(listOf(2, 2, 1, 1, -1), edits)
    }
  }

  @Test fun aSecondPaneRetainsItsIndependentStepperGesture() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ReactNativeFeatureFlagsForTests.setUp()
    val edits = mutableListOf<Int>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scene ->
      lateinit var minus: View
      lateinit var plus: View
      lateinit var sidebar: View
      lateinit var root: LinearLayout
      scene.onActivity { activity ->
        val host = stepper(activity)
        val row = host.getChildAt(0) as LinearLayout
        minus = row.getChildAt(0)
        plus = row.getChildAt(2)
        minus.setOnClickListener { edits.add(-1) }
        plus.setOnClickListener { edits.add(1) }
        // Android splits the pointer stream before the field can see
        // that another pane already owns the first contact.
        root = LinearLayout(activity).apply { gravity = android.view.Gravity.CENTER_VERTICAL }
        sidebar = View(activity).apply { isClickable = true }
        root.addView(sidebar, 160, 200)
        root.addView(host, 500, 200)
        activity.setContentView(root)
      }
      runner.waitForIdleSync()
      scene.onActivity { activity ->
        assertTrue(minus.isShown && minus.width > 0)
        gesture(sidebar, minus, requireNotNull(activity.window.callback)::dispatchTouchEvent)
      }
      runner.waitForIdleSync()
      assertEquals(listOf(-1, -1), edits)
      scene.onActivity { activity ->
        gesture(plus, null, requireNotNull(activity.window.callback)::dispatchTouchEvent)
      }
      runner.waitForIdleSync()
      assertEquals(listOf(-1, -1, 1), edits)
      scene.onActivity { activity ->
        root.removeAllViews()
        assertTrue(activity.window.callback === activity)
      }
    }
  }

  @Test fun twoFingersCannotCommitOrDismissAColorDraft() {
    val runner = InstrumentationRegistry.getInstrumentation()
    val edits = mutableListOf<String>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scene ->
      lateinit var dialog: AlertDialog
      scene.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        dialog = showInputColor(context, InputConfiguration().apply {
          value = "#6b51ff"
          label = "List color"
        }) { edits.add(it) }
      }
      runner.waitForIdleSync()
      for (second in listOf(AlertDialog.BUTTON_POSITIVE, AlertDialog.BUTTON_NEGATIVE, null)) {
        scene.onActivity {
          assertTrue(dialog.isShowing)
          assertTrue(edits.isEmpty())
          val target = dialog.getButton(AlertDialog.BUTTON_POSITIVE)
          gesture(target, second?.let { dialog.getButton(it) }, requireNotNull(dialog.window?.callback)::dispatchTouchEvent)
        }
        runner.waitForIdleSync()
      }
      assertEquals(listOf("#6b51ff"), edits)
    }
  }
}
