package ui.thestral.presentation

import android.app.Activity
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.view.View
import android.view.ViewTreeObserver
import android.widget.FrameLayout
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.google.android.material.progressindicator.CircularProgressIndicator
import com.google.android.material.progressindicator.LinearProgressIndicator
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class GaugeTrackTest {
  @Suppress("DEPRECATION")
  private fun attachGauge(activity: Activity, height: Int): GaugeTrackView {
    val provider = object : ModulesProvider {
      override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
    }
    val react: ReactApplicationContext = BridgeReactContext(activity)
    val context = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
    val host = GaugeTrackView(activity, context)
    // Yoga assigns the host bounds once. Replacing a native child does not change them.
    val parent = object : FrameLayout(activity) {
      override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {}
    }
    activity.setContentView(parent)
    parent.addView(host, FrameLayout.LayoutParams(400, height))
    host.accent = Color.MAGENTA
    host.configuration.fraction = 2.0 / 3
    host.update()
    host.layout(0, 0, 400, height)
    host.measureAndLayout()
    return host
  }

  @Test fun invalidProgressClearsThePreviousReadingAndAcceptsTheNextUpdate() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity {
        val host = attachGauge(it, 48)
        val track = host.getChildAt(0) as LinearProgressIndicator
        for ((input, expected) in listOf(Double.NaN to 0, Double.POSITIVE_INFINITY to 10000,
            Double.NEGATIVE_INFINITY to 0, 0.375 to 3750)) {
          host.configuration.fraction = input
          host.update()
          assertEquals(expected, track.progress)
        }
      }
    }
  }

  @Test fun changingStyleOrAppearanceLaysOutTheNewTrackInAnUnchangedHost() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var host: GaugeTrackView
      scenario.onActivity { host = attachGauge(it, 48) }
      for ((variant, scheme) in listOf("capacity" to "light", "capacity" to "dark", "linear" to "dark")) {
        scenario.onActivity {
          val previous = host.getChildAt(0) as LinearProgressIndicator
          val previousAppearance = host.configuration.scheme
          host.configuration.variant = variant
          host.configuration.scheme = scheme
          host.update()
          assertEquals("The replacement must have bounds on its first frame", 400, host.getChildAt(0).width)
          val current = host.getChildAt(0) as LinearProgressIndicator
          if (scheme == previousAppearance) {
            assertSame("The two linear styles share their mounted indicator", previous, current)
            assertSame(previous.progressDrawable, current.progressDrawable)
          }
          assertEquals(6667, current.progress)
        }
        runner.waitForIdleSync()
        scenario.onActivity {
          val child = host.getChildAt(0)
          assertEquals(400, child.width)
          assertTrue(child.height > 0 && child.height <= host.height)
          assertEquals(View.VISIBLE, child.visibility)
        }
      }
    }
  }

  @Test fun paintedFillSurvivesEveryFrameOfStyleAndThemeChanges() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var host: GaugeTrackView
      scenario.onActivity { host = attachGauge(it, 160) }
      for ((variant, scheme) in listOf("capacity" to "light", "capacity" to "dark", "circular" to "dark",
          "circular" to "light", "linear" to "light")) {
        val samples = mutableListOf<Int>()
        val done = CountDownLatch(1)
        scenario.onActivity {
          host.configuration.variant = variant
          host.configuration.scheme = scheme
          host.update()
          val bitmap = Bitmap.createBitmap(host.width, host.height, Bitmap.Config.ARGB_8888)
          val pixels = IntArray(host.width * host.height)
          val canvas = Canvas(bitmap)
          host.viewTreeObserver.addOnPreDrawListener(object : ViewTreeObserver.OnPreDrawListener {
            override fun onPreDraw(): Boolean {
              bitmap.eraseColor(Color.TRANSPARENT)
              host.draw(canvas)
              bitmap.getPixels(pixels, 0, host.width, 0, 0, host.width, host.height)
              samples.add(pixels.count { it == Color.MAGENTA })
              if (samples.size == 5) {
                host.viewTreeObserver.removeOnPreDrawListener(this)
                bitmap.recycle()
                done.countDown()
              } else host.postInvalidateOnAnimation()
              return true
            }
          })
          host.invalidate()
        }
        assertTrue("Five frames of the $scheme $variant gauge painted", done.await(15, TimeUnit.SECONDS))
        val settled = samples.last()
        assertTrue("The $scheme $variant fill must stay visible across frames: $samples",
          settled > 200 && samples.all { it >= settled * 0.95 })
      }
    }
  }

  @Test fun capacityHasItsOwnTrackInEachMaterialTheme() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (scheme in listOf("dark", "light")) {
        val reading = GaugeConfiguration().also { it.scheme = scheme }
        val linear = reading.makeIndicator(runner.targetContext) as LinearProgressIndicator
        reading.variant = "capacity"
        val capacity = reading.makeIndicator(runner.targetContext) as LinearProgressIndicator
        assertTrue(capacity.trackThickness > linear.trackThickness)
        assertEquals(LinearProgressIndicator.INDICATOR_DIRECTION_START_TO_END, capacity.indicatorDirection)
        reading.variant = "circular"
        assertTrue(reading.makeIndicator(runner.targetContext) is CircularProgressIndicator)
      }
    }
  }
}
