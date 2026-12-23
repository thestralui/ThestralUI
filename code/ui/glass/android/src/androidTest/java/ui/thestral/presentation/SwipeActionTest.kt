package ui.thestral.presentation

import android.app.Activity
import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import android.widget.FrameLayout
import android.widget.TextView
import androidx.coordinatorlayout.widget.CoordinatorLayout
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import com.facebook.react.uimanager.RootView
import com.google.android.material.behavior.SwipeDismissBehavior
import com.google.android.material.button.MaterialButton
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class SwipeActionTest {
  @Test fun cancellationPastTheThresholdRestoresTheSavedRow() = swipe(MotionEvent.ACTION_CANCEL)
  @Test fun aSecondFingerCannotRemoveTheSavedRow() = swipe(MotionEvent.ACTION_POINTER_DOWN)
  @Test fun aCompletedSwipeRemovesTheSavedRowOnce() = swipe(MotionEvent.ACTION_UP)
  @Test fun aPlainTextRowRevealsTheMaterialAction() = swipe(MotionEvent.ACTION_CANCEL, clickable = false)

  @Suppress("DEPRECATION")
  private fun createHost(activity: Activity): SwipeActionView {
    val provider = object : ModulesProvider {
      override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
    }
    val react: ReactApplicationContext = object : BridgeReactContext(activity) {
      override fun isBridgeless() = true
      override fun getNativeModules() = emptyList<com.facebook.react.bridge.NativeModule>()
    }
    val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
    return SwipeActionView(com.facebook.react.uimanager.ThemedReactContext(react, activity, null, 1), app)
  }

  @Test fun onlyOneNamedRemoveActionIsAvailableWithOrWithoutAnExplicitButton() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ReactNativeFeatureFlagsForTests.setUp()
    lateinit var host: SwipeActionView
    lateinit var remove: Button
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        host = createHost(activity)
        host.actionTitle = "Remove"
        host.rowLabel = "Saved place"
        remove = Button(activity).apply { text = "Remove" }
        host.row.addView(remove, 300, 150)
        activity.setContentView(FrameLayout(activity).apply { addView(host, 600, 150) })
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        val wrapper = host.row.createAccessibilityNodeInfo()
        val dismiss = AccessibilityNodeInfo.ACTION_DISMISS
        assertTrue(wrapper.actionList.none { it.id == dismiss })
        assertTrue(!wrapper.isImportantForAccessibility)
        assertTrue(!host.row.performAccessibilityAction(dismiss, null))
        assertTrue(remove.createAccessibilityNodeInfo().actionList.any { it.id == AccessibilityNodeInfo.ACTION_CLICK })
        host.row.removeView(remove)
        val available = host.row.createAccessibilityNodeInfo()
        assertEquals("Saved place", available.contentDescription)
        assertEquals("Remove", available.actionList.single { it.id == dismiss }.label)
      }
    }
  }

  @Test fun delegatedRemoveButtonSuppressesOnlyTheMatchingMaterialCommand() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ReactNativeFeatureFlagsForTests.setUp()
    lateinit var host: SwipeActionView
    lateinit var control: View
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        host = createHost(activity)
        host.actionTitle = "إزالة"
        host.rowLabel = "Saffron Orbit"
        control = View(activity).apply {
          importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
          accessibilityDelegate = object : View.AccessibilityDelegate() {
            override fun onInitializeAccessibilityNodeInfo(view: View, info: AccessibilityNodeInfo) {
              super.onInitializeAccessibilityNodeInfo(view, info)
              info.viewIdResourceName = "remove-venues-0"
              info.className = "android.widget.Button"
              info.contentDescription = "إزالة"
              info.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_CLICK)
            }
          }
        }
        host.row.addView(FrameLayout(activity).apply { addView(control, 120, 120) }, 600, 150)
        activity.setContentView(FrameLayout(activity).apply { addView(host, 600, 150) })
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        val dismiss = AccessibilityNodeInfo.ACTION_DISMISS
        val child = control.createAccessibilityNodeInfo()
        assertEquals("remove-venues-0", child.viewIdResourceName)
        assertEquals("android.widget.Button", child.className)
        assertTrue(child.actionList.any { it.id == AccessibilityNodeInfo.ACTION_CLICK })
        val shell = host.row.createAccessibilityNodeInfo()
        assertTrue(shell.actionList.none { it.id == dismiss })
        assertTrue(!shell.isImportantForAccessibility)
        assertTrue(!host.row.performAccessibilityAction(dismiss, null))
        host.actionTitle = "Archive"
        assertEquals("Archive", host.row.createAccessibilityNodeInfo().actionList.single { it.id == dismiss }.label)
      }
    }
  }

  @Test fun anUnremovedDismissedRowIsRestoredOnTheNextFrame() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ReactNativeFeatureFlagsForTests.setUp()
    val restored = CountDownLatch(1)
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var host: SwipeActionView
      scenario.onActivity { activity ->
        host = createHost(activity)
        host.actionTitle = "Archive"
        host.updateReveal()
        activity.setContentView(FrameLayout(activity).apply { addView(host, 600, 150) })
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertTrue(host.row.performAccessibilityAction(AccessibilityNodeInfo.ACTION_DISMISS, null))
        assertEquals(600, kotlin.math.abs(host.row.left))
        host.postOnAnimation { host.postOnAnimation { restored.countDown() } }
      }
      assertTrue(restored.await(3, TimeUnit.SECONDS))
      scenario.onActivity {
        assertEquals(0, host.row.left)
        assertEquals(1f, host.row.alpha, 0f)
        assertEquals(View.INVISIBLE, (host.row.parent as CoordinatorLayout).getChildAt(0).visibility)
        assertTrue(host.row.performAccessibilityAction(AccessibilityNodeInfo.ACTION_DISMISS, null))
      }
    }
  }

  @Test fun heldSwipeAcrossFullWidthRtlButtonCancelsTheReactPress() =
    swipe(MotionEvent.ACTION_UP, rtlRoot = true)

  @Test fun interruptedRtlDragReleasesTheReactResponder() =
    swipe(MotionEvent.ACTION_CANCEL, rtlRoot = true)

  @Suppress("DEPRECATION")
  private fun swipe(end: Int, rtlRoot: Boolean = false, clickable: Boolean = true) {
    val runner = InstrumentationRegistry.getInstrumentation()
    ReactNativeFeatureFlagsForTests.setUp()
    val idle = CountDownLatch(1)
    var removed = 0
    var opens = 0
    val ownership = mutableListOf<Int>()
    lateinit var host: SwipeActionView
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        host = createHost(activity)
        host.layoutDirection = if (rtlRoot) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
        host.actionTitle = "Remove"
        host.actionIcon = "trash"
        host.destructive = true
        host.updateReveal()
        host.row.addView(TextView(activity).apply {
          text = "Saved place"
          val inset = (16 * resources.displayMetrics.density).toInt()
          setPaddingRelative(inset, 0, inset, 0)
          gravity = android.view.Gravity.START or android.view.Gravity.CENTER_VERTICAL
          if (clickable) setOnClickListener { opens++ }
        }, 600, 150)
        val layout = host.row.layoutParams as CoordinatorLayout.LayoutParams
        val behavior = layout.behavior as SwipeDismissBehavior<*>
        behavior.setListener(object : SwipeDismissBehavior.OnDismissListener {
          override fun onDragStateChanged(state: Int) {
            // Material dispatches onDismiss from its next animation pass,
            // after ViewDragHelper has already posted the idle state.
            if (state == SwipeDismissBehavior.STATE_IDLE) {
              host.postOnAnimation { host.postOnAnimation { idle.countDown() } }
            }
          }
          override fun onDismiss(view: View) { removed++ }
        })
        val root = if (rtlRoot) object : FrameLayout(activity), RootView {
          override fun onChildStartedNativeGesture(childView: View?, ev: MotionEvent) {
            assertTrue(childView === host)
            ownership.add(ev.actionMasked)
          }
          override fun onChildEndedNativeGesture(childView: View, ev: MotionEvent) {
            assertTrue(childView === host)
            ownership.add(ev.actionMasked)
          }
          override fun handleException(t: Throwable) { throw t }
        } else FrameLayout(activity)
        activity.setContentView(root.apply { addView(host, 600, 150) })
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        val down = SystemClock.uptimeMillis()
        val ids = Array(2) { i ->
          MotionEvent.PointerProperties().apply { id = i; toolType = MotionEvent.TOOL_TYPE_FINGER }
        }
        val points = Array(2) { MotionEvent.PointerCoords().apply { x = 165f; y = 75f; pressure = 1f } }
        var time = down
        fun send(action: Int, x: Float, count: Int = 1) {
          points[0].x = if (rtlRoot) 600f - x else x
          val event = MotionEvent.obtain(down, time, action, count, ids, points, 0, 0,
            1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0)
          try {
            assertTrue(host.dispatchTouchEvent(event))
            assertEquals(action, event.action)
          } finally {
            event.recycle()
          }
          time += 20L
        }
        val label = host.row.getChildAt(0) as TextView
        fun textBounds(): android.graphics.Rect {
          val location = IntArray(2)
          label.getLocationOnScreen(location)
          val origin = location[0] + label.compoundPaddingLeft
          return android.graphics.Rect(origin + label.layout.getLineLeft(0).toInt(), location[1],
            origin + label.layout.getLineRight(0).toInt(), location[1] + label.height)
        }
        val resting = textBounds()
        val rowOrigin = IntArray(2)
        host.row.getLocationOnScreen(rowOrigin)
        val start = if (rtlRoot) rowOrigin[0] + host.row.width - resting.right else resting.left - rowOrigin[0]
        assertTrue("The text starts at the view's leading inset: $start", kotlin.math.abs(label.paddingStart - start) <= 1)
        send(MotionEvent.ACTION_DOWN, 555f)
        for (x in 500 downTo 300 step 50) send(MotionEvent.ACTION_MOVE, x.toFloat())
        val moving = textBounds()
        val visible = android.graphics.Rect()
        assertTrue(host.row.getGlobalVisibleRect(visible))
        assertTrue("Label slides toward the leading edge", if (rtlRoot) moving.left > resting.left else moving.left < resting.left)
        assertTrue("The whole label remains on the moving row: $moving within $visible",
          moving.left >= visible.left && moving.right <= visible.right)
        for (x in 250 downTo 50 step 50) send(MotionEvent.ACTION_MOVE, x.toFloat())
        assertTrue("The swipe crossed the distance threshold", if (rtlRoot) host.row.left > 300 else host.row.left < -300)
        val reveal = (host.row.parent as CoordinatorLayout).getChildAt(0) as MaterialButton
        assertTrue(reveal.isShown)
        assertEquals("Remove", reveal.text.toString())
        assertTrue(reveal.icon != null)
        assertEquals(kotlin.math.abs(host.row.left), reveal.clipBounds!!.width())
        if (rtlRoot) {
          assertEquals(listOf(MotionEvent.ACTION_MOVE), ownership)
          time += 600L
          send(MotionEvent.ACTION_MOVE, 50f)
          assertEquals(listOf(MotionEvent.ACTION_MOVE), ownership)
        }
        if (end == MotionEvent.ACTION_POINTER_DOWN) {
          val second = 1 shl MotionEvent.ACTION_POINTER_INDEX_SHIFT
          send(end or second, 50f, 2)
          send(MotionEvent.ACTION_POINTER_UP or second, 50f, 2)
          send(MotionEvent.ACTION_UP, 50f)
        } else send(end, 50f)
      }
      assertTrue("The row settled", idle.await(3, TimeUnit.SECONDS))
      runner.waitForIdleSync()
      scenario.onActivity {
        val committed = end == MotionEvent.ACTION_UP
        assertEquals("Remove callbacks", if (committed) 1 else 0, removed)
        assertEquals("Nested opens", 0, opens)
        if (rtlRoot) assertEquals(listOf(MotionEvent.ACTION_MOVE, end), ownership)
        val distance = if (rtlRoot) 600 else -600
        assertEquals(if (committed) distance else 0, host.row.left)
        if (!committed) assertEquals(0, host.row.scrollX)
        assertEquals(if (committed) 0f else 1f, host.row.alpha, 0.001f)
      }
    }
  }
}
