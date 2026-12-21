package ui.thestral.presentation

import android.app.Activity
import android.os.SystemClock
import android.view.MotionEvent
import android.view.ViewConfiguration
import android.widget.FrameLayout
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class CardDragGestureTest {
  private val gesture = CardDragGesture(12)
  private val held = ViewConfiguration.getLongPressTimeout().toLong() + 10L

  private fun send(action: Int, time: Long, x: Float, item: String = "movie"): Boolean {
    val event = MotionEvent.obtain(0L, time, action, x, 50f, 0)
    return try { gesture.handle(event, item) } finally { event.recycle() }
  }

  private fun batch(firstTime: Long, firstX: Float, lastX: Float): Boolean {
    val event = MotionEvent.obtain(0L, firstTime, MotionEvent.ACTION_MOVE, firstX, 50f, 0)
    return try {
      event.addBatch(held + 20L, lastX, 50f, 1f, 1f, 0)
      assertTrue(event.historySize == 1)
      gesture.handle(event, "movie")
    } finally {
      event.recycle()
    }
  }

  @Test fun aBatchedScrollCrossingSlopBeforeTheHoldCannotLiftTheCard() {
    assertFalse(send(MotionEvent.ACTION_DOWN, 0L, 50f))
    assertFalse(batch(held - 20L, 75f, 90f))
    assertFalse(gesture.pending)
    assertFalse(send(MotionEvent.ACTION_MOVE, held + 30L, 100f))
  }

  @Test fun theFirstCrossingCountsEvenWhenTheFingerReturnsToTheOrigin() {
    assertFalse(send(MotionEvent.ACTION_DOWN, 0L, 50f))
    assertFalse(batch(held - 20L, 75f, 50f))
    assertFalse(gesture.pending)
    assertFalse(send(MotionEvent.ACTION_DOWN, 0L, 50f))
    assertTrue(batch(held, 75f, 50f))
    assertFalse(gesture.pending)
    assertFalse(send(MotionEvent.ACTION_DOWN, 0L, 50f))
    assertTrue(batch(held - 20L, 52f, 90f))
  }

  @Suppress("DEPRECATION")
  @Test fun rebindingAHeldCardReleasesItsScrollerEvenIfTheOriginalReturns() {
    ReactNativeFeatureFlagsForTests.setUp()
    val heldByCard = CountDownLatch(1)
    var reserved = false
    lateinit var card: CardInteractionView
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val provider = object : ModulesProvider {
          override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
        }
        val react: ReactApplicationContext = BridgeReactContext(activity)
        val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
        val parent = object : FrameLayout(activity) {
          override fun requestDisallowInterceptTouchEvent(disallowIntercept: Boolean) {
            reserved = disallowIntercept
            if (reserved) heldByCard.countDown()
            super.requestDisallowInterceptTouchEvent(disallowIntercept)
          }
        }
        card = CardInteractionView(activity, app).apply { value = "movie" }
        parent.addView(card, 300, 200)
        activity.setContentView(parent)
        val now = SystemClock.uptimeMillis()
        val down = MotionEvent.obtain(now, now, MotionEvent.ACTION_DOWN, 50f, 50f, 0)
        try { assertTrue(card.dispatchTouchEvent(down)) } finally { down.recycle() }
      }
      assertTrue(heldByCard.await(held + 2000L, TimeUnit.MILLISECONDS))
      scenario.onActivity {
        card.value = "movie"
        assertTrue(reserved)
        card.value = "another"
        card.value = "movie"
        assertFalse(reserved)
      }
    }
  }

  @Test fun onlyOneStationaryContactCanLiftTheSameCard() {
    for (interruption in listOf(MotionEvent.ACTION_POINTER_DOWN, MotionEvent.ACTION_CANCEL,
      MotionEvent.ACTION_UP, MotionEvent.ACTION_MOVE)) {
      assertFalse(send(MotionEvent.ACTION_DOWN, 0L, 50f))
      assertTrue(gesture.pending)
      assertFalse(send(interruption, 40L, 75f))
      assertFalse(gesture.pending)
      if (interruption == MotionEvent.ACTION_POINTER_DOWN) {
        assertFalse(send(MotionEvent.ACTION_POINTER_UP, 60L, 50f))
      }
      assertFalse(send(MotionEvent.ACTION_MOVE, held, 90f))
    }
    assertFalse(send(MotionEvent.ACTION_DOWN, 0L, 50f))
    assertFalse(send(MotionEvent.ACTION_MOVE, held, 100f, "new movie"))
    assertFalse(send(MotionEvent.ACTION_DOWN, 0L, 50f))
    assertFalse(send(MotionEvent.ACTION_MOVE, 50L, 52f))
    assertTrue(send(MotionEvent.ACTION_MOVE, held, 90f))
    assertFalse(send(MotionEvent.ACTION_MOVE, held + 20L, 95f))
  }
}
