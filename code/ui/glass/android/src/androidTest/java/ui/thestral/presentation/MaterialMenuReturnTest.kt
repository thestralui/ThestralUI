package ui.thestral.presentation

import android.app.Activity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.R
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialMenuReturnTest {
  @Test fun committedChoiceRestoresOnlyTheLiveTriggerWithoutMovingANewerReaderTarget() = withInputReader {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var save: Button
      lateinit var next: Button
      scenario.onActivity { activity ->
        val content = LinearLayout(activity).apply { orientation = LinearLayout.VERTICAL }
        save = Button(activity).apply {
          text = "Save"
          setTag(R.id.react_test_id, "save")
        }
        next = Button(activity).apply { text = "Next" }
        content.addView(save)
        content.addView(next)
        activity.setContentView(content)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      val first = CountDownLatch(1)
      scenario.onActivity { activity ->
        val root = activity.window.decorView
        MaterialMenuReturn.prepare(root, "save")
        val sheet = checkNotNull(MaterialMenuReturn.claim(root))
        assertNull(MaterialMenuReturn.claim(root))
        sheet.restore()
        save.postOnAnimation { first.countDown() }
      }
      assertTrue(first.await(5, TimeUnit.SECONDS))
      val checked = CountDownLatch(1)
      scenario.onActivity { activity ->
        assertTrue(save.isAccessibilityFocused)
        val root = activity.window.decorView
        MaterialMenuReturn.prepare(root, "save")
        val sheet = checkNotNull(MaterialMenuReturn.claim(root))
        assertTrue(requestReaderFocus(next))
        sheet.restore()
        save.postOnAnimation { checked.countDown() }
      }
      assertTrue(checked.await(5, TimeUnit.SECONDS))
      scenario.onActivity {
        assertFalse(save.isAccessibilityFocused)
        assertTrue(next.isAccessibilityFocused)
      }
    }
  }

  @Test fun staleAmbiguousRecycledAndDetachedTriggersCannotBeClaimed() = withInputReader {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val root = activity.window.decorView
        val content = LinearLayout(activity)
        val trigger = Button(activity).apply { setTag(R.id.view_tag_native_id, "menu") }
        val other = Button(activity).apply { setTag(R.id.view_tag_native_id, "menu") }
        content.addView(trigger)
        content.addView(other)
        activity.setContentView(content)
        MaterialMenuReturn.prepare(root, "menu")
        assertNull(MaterialMenuReturn.claim(root))
        content.removeView(other)
        MaterialMenuReturn.prepare(root, "menu", 0L)
        assertNull(MaterialMenuReturn.claim(root, Long.MAX_VALUE))
        MaterialMenuReturn.prepare(root, "menu")
        trigger.setTag(R.id.view_tag_native_id, "different")
        assertNull(MaterialMenuReturn.claim(root))
        MaterialMenuReturn.prepare(root, "different")
        content.removeView(trigger)
        content.addView(trigger)
        assertNull(MaterialMenuReturn.claim(root))
        MaterialMenuReturn.prepare(root, "different")
        assertNotNull(MaterialMenuReturn.claim(root))
      }
    }
  }
}
