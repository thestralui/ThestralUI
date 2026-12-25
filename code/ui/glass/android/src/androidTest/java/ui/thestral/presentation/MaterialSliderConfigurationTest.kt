package ui.thestral.presentation

import android.content.Context
import android.graphics.Color
import android.os.Bundle
import android.view.ContextThemeWrapper
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction.ACTION_SET_PROGRESS
import android.view.accessibility.AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE
import android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_FORWARD
import android.widget.FrameLayout
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.R as Material
import expo.modules.kotlin.records.recordFromMap
import expo.modules.kotlin.types.ConverterContext
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialSliderConfigurationTest {
  private fun onMain(check: (Context) -> Unit) {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (theme in listOf(Material.style.Theme_Material3_Light_NoActionBar, Material.style.Theme_Material3_Dark_NoActionBar)) {
        check(ContextThemeWrapper(runner.targetContext, theme))
      }
    }
  }

  private fun Context.input(vararg entries: Pair<String, Any>) =
    recordFromMap<InputConfiguration>(mapOf(*entries), object : ConverterContext {
      override val applicationContext = this@input.applicationContext
      override val runtime = null
    })

  private fun View.layoutSlider() {
    val w = (320 * resources.displayMetrics.density).roundToInt()
    val h = (48 * resources.displayMetrics.density).roundToInt()
    val card = FrameLayout(context)
    card.addView(this, FrameLayout.LayoutParams(w, h))
    card.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY))
    card.layout(0, 0, w, h)
  }

  @Test fun authoredThumbAndTrackResetOnTheSameSingleAndRangeControls() = onMain { context ->
    val single = MaterialRangeSlider(context) { error("Unexpected edit") }
    val range = MaterialMultiThumbSlider(context) { error("Unexpected edit") }
    val width = single.thumbWidth
    val height = single.thumbHeight
    val track = range.trackHeight
    val tint = range.trackInactiveTintList
    val config = context.input("thumbSize" to 30.0, "trackHeight" to 7.0,
      "sliderThumbTint" to Color.RED, "sliderActiveTint" to Color.GREEN, "sliderTrackTint" to Color.BLUE)
    config.value = "10"
    single.bind(config)
    config.value = "[10,90]"
    range.bind(config)
    val density = context.resources.displayMetrics.density
    assertEquals((30 * density).roundToInt(), single.thumbWidth)
    assertEquals(single.thumbWidth, range.thumbHeight)
    assertEquals((7 * density).roundToInt(), range.trackHeight)
    assertEquals(range.trackHeight, single.trackHeight)
    assertEquals(Color.RED, single.thumbTintList.defaultColor)
    assertEquals(Color.BLUE, range.trackInactiveTintList.defaultColor)
    assertEquals(Color.GREEN, single.trackActiveTintList.defaultColor)
    single.bind(context.input("value" to "10"))
    range.bind(context.input("value" to "[10,90]"))
    assertEquals(width, single.thumbWidth)
    assertEquals(height, single.thumbHeight)
    assertEquals(track, range.trackHeight)
    assertEquals(tint, range.trackInactiveTintList)
  }

  @Test fun virtualThumbSpeechKeepsRangeAndDropsOldTextDuringADrag() = onMain { context ->
    val config = context.input("value" to "10", "step" to 1.0,
      "thumbs" to listOf(mapOf("valueText" to "Low", "hint" to "Minimum"),
        mapOf("valueText" to "High", "hint" to "Maximum")))
    val single = MaterialRangeSlider(context) {}
    single.bind(config)
    single.layoutSlider()
    val first = requireNotNull(single.accessibilityNodeProvider?.createAccessibilityNodeInfo(0))
    assertEquals("Low", AccessibilityNodeInfoCompat.wrap(first).stateDescription)
    assertEquals("Minimum", first.hintText)
    assertEquals(10f, first.rangeInfo!!.current, 0f)
    val range = MaterialMultiThumbSlider(context) {}
    config.value = "[10,90]"
    range.bind(config)
    range.layoutSlider()
    val reader = requireNotNull(range.accessibilityNodeProvider)
    fun second() = requireNotNull(reader.createAccessibilityNodeInfo(1))
    assertEquals("High", AccessibilityNodeInfoCompat.wrap(second()).stateDescription)
    assertEquals("Maximum", second().hintText)
    assertEquals(90f, second().rangeInfo!!.current, 0f)
    range.values = listOf(10f, 92f)
    assertFalse(AccessibilityNodeInfoCompat.wrap(second()).stateDescription == "High")
    range.bind(context.input("value" to "[10,90]"))
    assertTrue(second().hintText.isNullOrEmpty())
  }

  @Test fun keyboardEntryAndRebindingSkipLockedEndpointsInBothDirections() = onMain { context ->
    fun config(vararg locked: Int) = context.input("value" to "[20,50,80]",
      "step" to 1.0, "disabledThumbs" to locked.map { it.toDouble() })
    fun enter(direction: Int, locked: Int) =
      MaterialMultiThumbSlider(context) { error("Focus must not edit a value") }.apply {
        bind(config(locked))
        layoutSlider()
        isFocusableInTouchMode = true
        assertTrue(requestFocus(direction))
      }
    val forward = enter(View.FOCUS_FORWARD, 0)
    assertEquals(1, forward.focusedThumbIndex)
    forward.bind(config(0, 1))
    assertEquals(2, forward.focusedThumbIndex)
    val backward = enter(View.FOCUS_BACKWARD, 2)
    assertEquals(1, backward.focusedThumbIndex)
  }

  @Test fun lockedHandlesRejectDragsKeysAndReaderEditsBeforeTheFirstSample() = onMain { context ->
    val events = mutableListOf<String>()
    val range = MaterialMultiThumbSlider(context) { events.add(it) }
    range.bind(context.input("value" to "[20,50,80]", "step" to 1.0, "disabledThumbs" to listOf(0.0, 1.0)))
    range.layoutSlider()
    fun touch(action: Int, fraction: Float) {
      val x = range.trackSidePadding + fraction * range.trackWidth
      val event = MotionEvent.obtain(0, 0, action, x, range.height / 2f, 0)
      try { range.onTouchEvent(event) } finally { event.recycle() }
    }
    touch(MotionEvent.ACTION_DOWN, 0.2f)
    touch(MotionEvent.ACTION_MOVE, 0.3f)
    assertEquals(listOf(20f, 50f, 80f), range.values)
    touch(MotionEvent.ACTION_UP, 0.3f)
    // Material's virtual focus setter requests host focus too. Enter first
    // so this reproduces a stale virtual focus without a second entry.
    range.isFocusableInTouchMode = true
    assertTrue(range.requestFocus(View.FOCUS_FORWARD))
    range.focusedThumbIndex = 0
    assertEquals(0, range.focusedThumbIndex)
    fun key(code: Int) = range.onKeyDown(code, KeyEvent(KeyEvent.ACTION_DOWN, code))
    key(KeyEvent.KEYCODE_ENTER)
    key(KeyEvent.KEYCODE_DPAD_RIGHT)
    assertEquals(2, range.focusedThumbIndex)
    val reader = requireNotNull(range.accessibilityNodeProvider)
    val locked = requireNotNull(reader.createAccessibilityNodeInfo(0))
    assertFalse(locked.isEnabled)
    assertFalse(locked.actionList.contains(ACTION_SET_PROGRESS))
    assertFalse(reader.performAction(0, ACTION_SCROLL_FORWARD, null))
    assertFalse(reader.performAction(1, ACTION_SET_PROGRESS.id, Bundle().apply {
      putFloat(ACTION_ARGUMENT_PROGRESS_VALUE, 60f)
    }))
    assertTrue(events.isEmpty())
    touch(MotionEvent.ACTION_DOWN, 0.8f)
    touch(MotionEvent.ACTION_MOVE, 0.9f)
    touch(MotionEvent.ACTION_UP, 0.9f)
    assertTrue(events.isNotEmpty())
    assertEquals(listOf(20f, 50f, 90f), range.values)

    // Once a thumb is already pressed, Material normally bypasses thumb
    // selection on MOVE. Locking it must also retire that in-flight gesture.
    touch(MotionEvent.ACTION_DOWN, 0.9f)
    assertEquals(2, range.activeThumbIndex)
    range.bind(context.input("value" to "[20,50,90]", "step" to 1.0, "disabledThumbs" to listOf(2.0)))
    events.clear()
    touch(MotionEvent.ACTION_MOVE, 0.95f)
    touch(MotionEvent.ACTION_UP, 0.95f)
    assertEquals(listOf(20f, 50f, 90f), range.values)
    assertTrue(events.isEmpty())
    touch(MotionEvent.ACTION_DOWN, 0.2f)
    touch(MotionEvent.ACTION_UP, 0.3f)
    assertEquals(listOf(30f, 50f, 90f), range.values)
  }
}
