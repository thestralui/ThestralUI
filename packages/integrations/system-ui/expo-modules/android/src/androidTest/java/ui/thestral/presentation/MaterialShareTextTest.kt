package ui.thestral.presentation

import android.os.Bundle
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.FrameLayout
import android.widget.TextView
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.filters.SdkSuppress
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialShareTextTest {
  @Test @SdkSuppress(minSdkVersion = 29)
  fun aLatePreviewFieldKeepsItsActionAcrossDelegateChangesUntilDetached() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val panel = FrameLayout(activity)
        activity.setContentView(panel)
        watchSharePreview(panel)
        panel.viewTreeObserver.dispatchOnPreDraw()

        val action = object : View.AccessibilityDelegate() {
          override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
            super.onInitializeAccessibilityNodeInfo(host, info)
            info.isLongClickable = false
            info.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_LONG_CLICK)
          }
        }
        val label = TextView(activity).apply {
          setTextIsSelectable(true)
          text = "First"
          setTag(com.facebook.react.R.id.accessibility_actions, listOf("longpress"))
          accessibilityDelegate = action
        }
        panel.addView(label)
        // The delayed child receives one layout callback, then a same-size
        // text commit replaces React's delegate without another callback.
        prepareShareText(label, "First")
        assertTrue(label.createAccessibilityNodeInfo().isLongClickable)
        label.accessibilityDelegate = action
        assertFalse(label.createAccessibilityNodeInfo().isLongClickable)
        panel.viewTreeObserver.dispatchOnPreDraw()
        assertTrue(label.createAccessibilityNodeInfo().isLongClickable)

        label.text = "Other"
        label.accessibilityDelegate = action
        panel.viewTreeObserver.dispatchOnPreDraw()
        assertSame(action, label.accessibilityDelegate)
        prepareShareText(label, "Other")
        prepareShareText(label, "First")
        label.accessibilityDelegate = action
        panel.viewTreeObserver.dispatchOnPreDraw()
        assertTrue(label.createAccessibilityNodeInfo().isLongClickable)

        panel.removeView(label)
        panel.addView(label)
        label.accessibilityDelegate = action
        panel.viewTreeObserver.dispatchOnPreDraw()
        assertSame("A recycled field needs a fresh registration", action, label.accessibilityDelegate)
      }
    }
  }

  @Test @SdkSuppress(minSdkVersion = 29)
  fun previewKeepsTheLatestReaderActionAfterASameSizeTextUpdate() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        var dispatched = ""
        fun action(name: String) = object : View.AccessibilityDelegate() {
          override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
            super.onInitializeAccessibilityNodeInfo(host, info)
            info.isLongClickable = false
            info.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_LONG_CLICK)
          }

          override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
            if (action != AccessibilityNodeInfo.ACTION_LONG_CLICK) {
              return super.performAccessibilityAction(host, action, args)
            }
            dispatched = name
            return true
          }
        }
        val panel = FrameLayout(activity)
        val label = TextView(activity).apply {
          setTextIsSelectable(true)
          text = "مشاركة"
          setTag(com.facebook.react.R.id.accessibility_actions, listOf("longpress"))
          accessibilityDelegate = action("initial")
        }
        val untouched = action("plain")
        val plain = TextView(activity).apply {
          setTextIsSelectable(true)
          text = "Other text"
          accessibilityDelegate = untouched
        }
        panel.addView(label)
        panel.addView(plain)
        activity.setContentView(panel)
        watchSharePreview(panel)
        assertTrue(label.createAccessibilityNodeInfo().isLongClickable)
        assertSame(untouched, plain.accessibilityDelegate)

        // React replaces the delegate after updating spans without resizing.
        label.text = label.text.toString()
        label.accessibilityDelegate = action("latest")
        assertFalse(label.createAccessibilityNodeInfo().isLongClickable)
        panel.viewTreeObserver.dispatchOnPreDraw()
        assertTrue(label.createAccessibilityNodeInfo().isLongClickable)
        val installed = label.accessibilityDelegate
        panel.viewTreeObserver.dispatchOnPreDraw()
        assertSame(installed, label.accessibilityDelegate)
        assertTrue(label.performAccessibilityAction(AccessibilityNodeInfo.ACTION_LONG_CLICK, null))
        assertEquals("latest", dispatched)

        val replacement = action("different")
        label.text = "Another item"
        label.accessibilityDelegate = replacement
        panel.viewTreeObserver.dispatchOnPreDraw()
        assertSame(replacement, label.accessibilityDelegate)
        activity.setContentView(View(activity))
        label.text = "مشاركة"
        activity.window.decorView.viewTreeObserver.dispatchOnPreDraw()
        assertSame(replacement, label.accessibilityDelegate)
      }
    }
  }

  @Test fun focusChangeCannotSelectAReplacementItem() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val value = "Old item"
        var selections = 0
        val label = object : TextView(activity) {
          override fun onTextContextMenuItem(id: Int): Boolean {
            if (id != android.R.id.selectAll) return super.onTextContextMenuItem(id)
            selections++
            return true
          }
        }.apply {
          setTextIsSelectable(true)
          text = value
        }
        val panel = FrameLayout(activity).apply {
          isFocusableInTouchMode = true
          addView(label)
        }
        activity.setContentView(panel)
        assertTrue(panel.requestFocus())
        label.setOnFocusChangeListener { _, focused ->
          if (focused) label.text = "Replacement"
        }
        assertFalse(selectShareText(label, value))
        assertEquals("Replacement", label.text.toString())
        assertEquals(0, selections)
      }
    }
  }

  @Test @SdkSuppress(minSdkVersion = 29)
  fun selectablePreviewKeepsTheRegisteredActionAndReportsItsLongClick() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        var offered = true
        var calls = 0
        val original = object : View.AccessibilityDelegate() {
          override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
            super.onInitializeAccessibilityNodeInfo(host, info)
            info.isLongClickable = false
            info.removeAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_LONG_CLICK)
            if (offered) info.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_LONG_CLICK)
          }

          override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
            if (action != AccessibilityNodeInfo.ACTION_LONG_CLICK) {
              return super.performAccessibilityAction(host, action, args)
            }
            calls++
            return true
          }
        }
        val label = TextView(activity).apply {
          setTextIsSelectable(true)
          text = "مشاركة"
          accessibilityDelegate = original
        }
        activity.setContentView(label)
        val value = label.text.toString()
        prepareShareText(label, "old")
        assertSame(original, label.accessibilityDelegate)
        assertFalse(label.createAccessibilityNodeInfo().isLongClickable)
        prepareShareText(label, value)
        val installed = label.accessibilityDelegate
        prepareShareText(label, value)
        assertSame(installed, label.accessibilityDelegate)
        assertTrue(label.createAccessibilityNodeInfo().isLongClickable)
        assertTrue(label.performAccessibilityAction(AccessibilityNodeInfo.ACTION_LONG_CLICK, null))
        assertEquals(1, calls)
        offered = false
        assertFalse(label.createAccessibilityNodeInfo().isLongClickable)
        offered = true
        label.isEnabled = false
        assertFalse(label.createAccessibilityNodeInfo().isLongClickable)
        label.isEnabled = true
        label.setTextIsSelectable(false)
        assertFalse(label.createAccessibilityNodeInfo().isLongClickable)
      }
    }
  }

  @Test fun readerSelectsTheCurrentItemWithoutATouchLocation() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var label: TextView
      val value = "موقع https://example.org/"
      scenario.onActivity { activity ->
        label = TextView(activity).apply {
          setTextIsSelectable(true)
          text = value
        }
        activity.setContentView(label)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity {
        assertFalse(selectShareText(label, "replaced"))
        assertFalse(label.hasSelection())
        assertTrue(selectShareText(label, value))
        assertEquals(0, label.selectionStart)
        assertEquals(value.length, label.selectionEnd)
        label.isEnabled = false
        assertFalse(selectShareText(label, value))
      }
    }
  }
}
