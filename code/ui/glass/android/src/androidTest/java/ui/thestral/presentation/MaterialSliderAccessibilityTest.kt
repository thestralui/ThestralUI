package ui.thestral.presentation

import android.accessibilityservice.AccessibilityServiceInfo
import android.graphics.Rect
import android.os.Bundle
import android.os.SystemClock
import android.view.ContextThemeWrapper
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction.ACTION_SET_PROGRESS
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction.ACTION_SHOW_ON_SCREEN
import android.view.accessibility.AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS
import android.view.accessibility.AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE
import android.view.accessibility.AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS
import android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD
import android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_FORWARD
import android.view.accessibility.AccessibilityNodeProvider
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.core.view.allViews
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

internal fun withInputReader(block: () -> Unit) {
  val runner = InstrumentationRegistry.getInstrumentation()
  val service = checkNotNull(runner.uiAutomation)
  val info = checkNotNull(service.serviceInfo)
  val flags = info.flags
  val manager = checkNotNull(runner.targetContext.getSystemService(AccessibilityManager::class.java))
  val ready = CountDownLatch(1)
  val listener = AccessibilityManager.TouchExplorationStateChangeListener { if (it) ready.countDown() }
  manager.addTouchExplorationStateChangeListener(listener)
  try {
    info.flags = flags or AccessibilityServiceInfo.FLAG_REQUEST_TOUCH_EXPLORATION_MODE
    service.setServiceInfo(info)
    assertTrue("Enable the real Material virtual focus path",
      manager.isTouchExplorationEnabled || ready.await(5, TimeUnit.SECONDS))
    block()
  } finally {
    manager.removeTouchExplorationStateChangeListener(listener)
    info.flags = flags
    service.setServiceInfo(info)
  }
}

class MaterialSliderAccessibilityTest {
  @Test fun rotationRecoversOnlyTheDisplacedReaderTargetInTheSameWindow() = withInputReader {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var decor: View
      lateinit var slider: MaterialRangeSlider
      lateinit var reader: AccessibilityNodeProvider
      lateinit var confirm: Button
      lateinit var cancel: Button
      var orientation = 1
      val ready = CountDownLatch(1)
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val pane = FrameLayout(context)
        activity.setContentView(pane)
        decor = activity.window.decorView
        slider = MaterialRangeSlider(context) { error("Moving reader focus must not edit a channel") }
        slider.contentDescription = "B"
        slider.applyRange(MaterialInputRange(0.0, 255.0, 1.0), 213.0, true)
        reader = requireNotNull(slider.accessibilityNodeProvider)
        confirm = Button(context).apply { text = "OK" }
        cancel = Button(context).apply { text = "Cancel" }
        for ((index, control) in listOf(slider, confirm, cancel).withIndex()) {
          pane.addView(control, FrameLayout.LayoutParams(600, 160).apply { topMargin = index * 160 })
        }
        watchInputRotation(decor, listOf(slider, confirm)) { orientation }
        decor.viewTreeObserver.addOnWindowFocusChangeListener { if (it) ready.countDown() }
        if (decor.hasWindowFocus()) ready.countDown()
      }
      assertTrue(ready.await(5, TimeUnit.SECONDS))
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      fun draw() = decor.viewTreeObserver.dispatchOnPreDraw()
      fun rotate(onMove: () -> Unit, afterLayout: () -> Unit = {}) {
        val checked = CountDownLatch(1)
        scenario.onActivity {
          draw()
          orientation = if (orientation == 1) 2 else 1
          onMove()
          draw()
          afterLayout()
          decor.postOnAnimation { checked.countDown() }
        }
        assertTrue(checked.await(5, TimeUnit.SECONDS))
      }
      fun thumb() = requireNotNull(reader.createAccessibilityNodeInfo(0))
      fun clearThumb() = assertTrue(reader.performAction(0, ACTION_CLEAR_ACCESSIBILITY_FOCUS, null))
      fun clearAction() = assertTrue(confirm.performAccessibilityAction(ACTION_CLEAR_ACCESSIBILITY_FOCUS, null))
      scenario.onActivity { assertTrue(reader.performAction(0, ACTION_ACCESSIBILITY_FOCUS, null)) }
      rotate(::clearThumb)
      scenario.onActivity {
        assertTrue(thumb().isAccessibilityFocused)
        assertEquals(213f, thumb().rangeInfo!!.current, 0f)
      }
      // A fresh target in the same window always wins, even after layout.
      rotate(::clearThumb) { assertTrue(requestReaderFocus(cancel)) }
      scenario.onActivity {
        assertTrue(cancel.isAccessibilityFocused)
        assertFalse(thumb().isAccessibilityFocused)
        assertTrue(requestReaderFocus(confirm))
      }
      rotate(::clearAction)
      scenario.onActivity {
        assertTrue(confirm.isAccessibilityFocused)
        // A deliberate clear in a stable frame cannot survive as a request
        // for a later orientation, even when the control remains attached.
        clearAction()
        draw()
      }
      rotate({})
      scenario.onActivity {
        assertFalse(confirm.isAccessibilityFocused)
        assertTrue(reader.performAction(0, ACTION_ACCESSIBILITY_FOCUS, null))
      }
      rotate(::clearThumb) { slider.visibility = View.INVISIBLE }
      scenario.onActivity { assertFalse(thumb().isAccessibilityFocused) }
    }
  }

  @Test fun lateRotationClearRestoresBlueOnceAndRespectsAnInterveningVirtualTarget() = withInputReader {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var decor: View
      lateinit var blue: AccessibilityNodeProvider
      lateinit var other: AccessibilityNodeProvider
      var orientation = 1
      val ready = CountDownLatch(1)
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val pane = FrameLayout(context)
        activity.setContentView(pane)
        decor = activity.window.decorView
        fun channel(name: String, amount: Double, y: Int): MaterialRangeSlider {
          val slider = MaterialRangeSlider(context) { error("Reader movement changed a channel") }
          slider.contentDescription = name
          slider.applyRange(MaterialInputRange(0.0, 255.0, 1.0), amount, true)
          pane.addView(slider, FrameLayout.LayoutParams(600, 160).apply { topMargin = y })
          return slider
        }
        val target = channel("B", 213.0, 0)
        blue = requireNotNull(target.accessibilityNodeProvider)
        other = requireNotNull(channel("G", 149.0, 160).accessibilityNodeProvider)
        // Like a clock dial, the second virtual target is not in the list
        // of controls eligible for automatic restoration.
        watchInputRotation(decor, listOf(target)) { orientation }
        decor.viewTreeObserver.addOnWindowFocusChangeListener { if (it) ready.countDown() }
        if (decor.hasWindowFocus()) ready.countDown()
      }
      assertTrue(ready.await(5, TimeUnit.SECONDS))
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      fun draw() = decor.viewTreeObserver.dispatchOnPreDraw()
      fun thumb() = requireNotNull(blue.createAccessibilityNodeInfo(0))
      fun finishMove() {
        val settled = CountDownLatch(1)
        scenario.onActivity {
          val duration = decor.resources.getInteger(android.R.integer.config_mediumAnimTime).toLong()
          decor.postOnAnimationDelayed({ settled.countDown() }, duration)
        }
        assertTrue(settled.await(5, TimeUnit.SECONDS))
      }
      fun beginMove() {
        val first = CountDownLatch(1)
        scenario.onActivity {
          draw()
          orientation = if (orientation == 1) 2 else 1
          draw()
          decor.postOnAnimation { first.countDown() }
        }
        assertTrue(first.await(5, TimeUnit.SECONDS))
        scenario.onActivity {
          assertTrue("The first frame still owns focus", thumb().isAccessibilityFocused)
          assertTrue(blue.performAction(0, ACTION_CLEAR_ACCESSIBILITY_FOCUS, null))
          draw()
        }
      }
      scenario.onActivity { assertTrue(blue.performAction(0, ACTION_ACCESSIBILITY_FOCUS, null)) }
      beginMove()
      finishMove()
      scenario.onActivity {
        assertTrue("The window cleared its thumb after the first frame", thumb().isAccessibilityFocused)
        assertEquals(213f, thumb().rangeInfo!!.current, 0f)
      }
      beginMove()
      scenario.onActivity {
        assertTrue(other.performAction(0, ACTION_ACCESSIBILITY_FOCUS, null))
        draw()
        assertTrue(other.performAction(0, ACTION_CLEAR_ACCESSIBILITY_FOCUS, null))
        draw()
      }
      finishMove()
      scenario.onActivity {
        assertFalse("A later reader choice cancelled the stale request", thumb().isAccessibilityFocused)
        assertFalse(requireNotNull(other.createAccessibilityNodeInfo(0)).isAccessibilityFocused)
      }
    }
  }

  @Test fun virtualFocusFollowsScreenMotionAndReleasesAfterAHiddenReflow() = withInputReader {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var feed: ScrollView
      lateinit var row: FrameLayout
      lateinit var prior: Button
      lateinit var slider: MaterialRangeSlider
      var updates = 0
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val pane = FrameLayout(context)
        val content = FrameLayout(context)
        feed = ScrollView(context)
        prior = Button(context)
        slider = MaterialRangeSlider(context) { error("A reflow cannot edit the selected value") }
        slider.inputIdentifier("radius")
        slider.applyRange(MaterialInputRange(1.0, 20.0, 1.0), 5.0, true)
        val unit = (48 * slider.resources.displayMetrics.density).roundToInt()
        row = object : FrameLayout(context) {
          override fun onRequestSendAccessibilityEvent(child: View, event: AccessibilityEvent): Boolean {
            if (child === slider && event.eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED &&
              event.contentChangeTypes == AccessibilityEvent.CONTENT_CHANGE_TYPE_SUBTREE) updates++
            return super.onRequestSendAccessibilityEvent(child, event)
          }
        }
        activity.setContentView(pane)
        pane.addView(feed, 600, 3 * unit)
        feed.addView(content)
        content.addView(View(context), 600, 8 * unit)
        content.addView(prior, 600, unit)
        content.addView(row, FrameLayout.LayoutParams(600, unit).apply { topMargin = unit })
        row.addView(slider, 600, unit)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity {
        feed.scrollTo(0, 0)
        val reader = requireNotNull(slider.accessibilityNodeProvider)
        fun thumb() = requireNotNull(reader.createAccessibilityNodeInfo(0))
        fun draw() = feed.viewTreeObserver.dispatchOnPreDraw()
        fun move(y: Int) {
          row.layout(row.left, y, row.right, y + row.height)
          draw()
        }
        val start = row.top
        assertTrue(prior.performAccessibilityAction(ACTION_ACCESSIBILITY_FOCUS, null))
        assertTrue(reader.performAction(0, ACTION_ACCESSIBILITY_FOCUS, null))
        assertFalse(prior.isAccessibilityFocused)
        assertTrue(thumb().isAccessibilityFocused)
        val original = Rect().also { thumb().getBoundsInScreen(it) }
        updates = 0
        // A centred dialog can move without laying out any child again.
        row.translationY = 12f
        draw()
        val shifted = Rect().also { thumb().getBoundsInScreen(it) }
        assertEquals(original.top + 12, shifted.top)
        assertEquals(1, updates)
        draw()
        assertEquals("A stationary thumb sends no further changes", 1, updates)
        move(feed.height * 2)
        move(start)
        assertTrue("The editor revealed its channel during reflow", thumb().isAccessibilityFocused)
        move(feed.height * 2)
        draw()
        assertFalse(thumb().isVisibleToUser)
        assertFalse("The entire row is now outside the viewport", thumb().isAccessibilityFocused)
        assertEquals(0, feed.scrollY)
        move(start)
        assertTrue(reader.performAction(0, ACTION_ACCESSIBILITY_FOCUS, null))
        assertTrue(prior.performAccessibilityAction(ACTION_ACCESSIBILITY_FOCUS, null))
        updates = 0
        move(feed.height * 2)
        draw()
        assertTrue(prior.isAccessibilityFocused)
        assertEquals(0, updates)
        assertEquals(5f, thumb().rangeInfo!!.current, 0f)
      }
    }
  }

  private fun exercise(block: (MaterialRangeSlider, MutableList<Double>) -> Unit) {
    ActivityScenario.launch(FragmentActivity::class.java).use { scene ->
      scene.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val changes = mutableListOf<Double>()
        val slider = MaterialRangeSlider(context) { changes.add(it.toDouble()) }
        slider.inputIdentifier("radius")
        activity.setContentView(FrameLayout(context).apply { addView(slider, 600, 128) })
        slider.layout(0, 0, 600, 128)
        block(slider, changes)
      }
    }
  }

  private fun AccessibilityNodeProvider.setAmount(value: Float): Boolean {
    val args = Bundle().apply { putFloat(ACTION_ARGUMENT_PROGRESS_VALUE, value) }
    val result = performAction(0, ACTION_SET_PROGRESS.id, args)
    assertEquals(value, args.getFloat(ACTION_ARGUMENT_PROGRESS_VALUE), 0f)
    return result
  }

  @Test fun clippedVirtualThumbRevealsOnNewFocusOrExplicitRequestAndLeavesManualScrollingAlone() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val scroll = ScrollView(context)
        val content = FrameLayout(context)
        val range = MaterialInputRange(1.0, 20.0, 1.0)
        val slider = MaterialRangeSlider(context) { error("Revealing the thumb must not edit it") }
        slider.applyRange(range, 5.0, true)
        val thumbSize = (48 * slider.resources.displayMetrics.density).roundToInt()
        val pane = FrameLayout(context).apply {
          clipChildren = false
          addView(scroll, 600, 3 * thumbSize)
        }
        activity.setContentView(pane)
        scroll.addView(content)
        content.addView(View(context), 600, 6 * thumbSize)
        content.addView(slider, FrameLayout.LayoutParams(600, thumbSize).apply { topMargin = 3 * thumbSize - 19 })
        val exact = View.MeasureSpec.EXACTLY
        pane.measure(View.MeasureSpec.makeMeasureSpec(600, exact), View.MeasureSpec.makeMeasureSpec(3 * thumbSize, exact))
        pane.layout(0, 0, 600, 3 * thumbSize)
        scroll.scrollTo(0, 0)
        val reader = requireNotNull(slider.accessibilityNodeProvider)
        fun thumbHeight(): Int {
          val node = requireNotNull(reader.createAccessibilityNodeInfo(0))
          assertTrue(node.actionList.contains(ACTION_SHOW_ON_SCREEN))
          val bounds = Rect()
          node.getBoundsInScreen(bounds)
          return bounds.height()
        }
        assertEquals(19, thumbHeight())
        assertTrue(reader.performAction(0, ACTION_SHOW_ON_SCREEN.id, null))
        assertEquals(thumbSize, thumbHeight())
        assertTrue(reader.performAction(0, ACTION_SHOW_ON_SCREEN.id, null))
        scroll.scrollTo(0, 0)
        // Acceptance depends on the connected service's exploration mode.
        // Simulate the two possible responses using the same real viewport.
        var accept = true
        val service = object : AccessibilityNodeProvider() {
          override fun performAction(id: Int, action: Int, args: Bundle?): Boolean {
            assertEquals(0, id)
            assertEquals(ACTION_ACCESSIBILITY_FOCUS, action)
            return accept
          }
        }
        val provider = MaterialSliderAccessibility(slider, service) { range }
        assertTrue(provider.performAction(0, ACTION_ACCESSIBILITY_FOCUS, null))
        assertEquals(thumbSize, thumbHeight())
        scroll.scrollTo(0, 0)
        accept = false
        assertFalse(provider.performAction(0, ACTION_ACCESSIBILITY_FOCUS, null))
        assertEquals(19, thumbHeight())
        assertEquals(0, scroll.scrollY)
      }
    }
  }

  @Test fun continuousKeysAndReaderActionsAdjustWithoutSkippingTheWholeTrack() = exercise { slider, changes ->
    for (direction in listOf(View.LAYOUT_DIRECTION_LTR, View.LAYOUT_DIRECTION_RTL)) {
      slider.layoutDirection = direction
      slider.layout(0, 0, 600, 128)
      slider.applyRange(MaterialInputRange(0.0, 200.0, null), 100.0, true)
      val reader = requireNotNull(slider.accessibilityNodeProvider)
      changes.clear()
      assertTrue(reader.performAction(0, ACTION_SCROLL_FORWARD, null))
      assertEquals(110f, reader.createAccessibilityNodeInfo(0)!!.rangeInfo!!.current, 0f)
      assertTrue(reader.performAction(0, ACTION_SCROLL_BACKWARD, null))
      val key = if (direction == View.LAYOUT_DIRECTION_LTR) KeyEvent.KEYCODE_DPAD_RIGHT else KeyEvent.KEYCODE_DPAD_LEFT
      repeat(2) {
        slider.onKeyDown(key, KeyEvent(KeyEvent.ACTION_DOWN, key))
        slider.onKeyUp(key, KeyEvent(KeyEvent.ACTION_UP, key))
      }
      assertTrue(reader.setAmount(104.25f))
      assertEquals(listOf(110.0, 100.0, 102.0, 104.0, 104.25), changes)
    }
  }

  @Test fun fixedSliderReportsItsActualValueUntilItBecomesEditable() = exercise { slider, changes ->
    for (range in listOf(MaterialInputRange(5.0, 5.0, null), MaterialInputRange(5.0, 5.5, 1.0))) {
      slider.applyRange(range, 5.0, true)
      val reader = requireNotNull(slider.accessibilityNodeProvider)
      val node = requireNotNull(reader.createAccessibilityNodeInfo(0))
      assertFalse(node.isEnabled)
      val fixed = requireNotNull(node.rangeInfo)
      assertEquals(5f, fixed.min, 0f)
      assertEquals(5f, fixed.max, 0f)
      assertEquals(5f, fixed.current, 0f)
      assertFalse(reader.setAmount(6f))
      assertFalse(reader.performAction(0, ACTION_SCROLL_FORWARD, null))
    }
    slider.applyRange(MaterialInputRange(5.0, 25.0, 1.0), 5.0, true)
    val reader = requireNotNull(slider.accessibilityNodeProvider)
    assertTrue(reader.performAction(0, ACTION_SCROLL_FORWARD, null))
    assertEquals(listOf(6.0), changes)
  }

  @Test fun readerNamesMatchTheLiveValueEvenWhenTheTrackFractionRoundsToZero() = exercise { slider, changes ->
    slider.applyRange(MaterialInputRange(0.0, 256.0, null), 1.0, true)
    val reader = requireNotNull(slider.accessibilityNodeProvider)
    val thumb = requireNotNull(reader.createAccessibilityNodeInfo(0))
    assertEquals(1f, thumb.rangeInfo!!.current, 0f)
    assertTrue(thumb.contentDescription.toString().endsWith(materialNumberText(1.0)))
    assertTrue(reader.setAmount(255f))
    val updated = requireNotNull(reader.createAccessibilityNodeInfo(0))
    assertTrue(updated.contentDescription.toString().endsWith(materialNumberText(255.0)))
    assertEquals(listOf(255.0), changes)
  }

  @Test fun aCachedThumbCannotEditAHiddenOrReplacedSlider() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scene ->
      val changes = mutableListOf<Double>()
      lateinit var pane: FrameLayout
      lateinit var slider: MaterialRangeSlider
      scene.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        pane = FrameLayout(context)
        slider = MaterialRangeSlider(context) { changes.add(it.toDouble()) }
        slider.applyRange(MaterialInputRange(0.0, 10.0, 1.0), 5.0, true)
        pane.addView(slider, 600, 160)
        activity.setContentView(pane)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scene.onActivity {
        val reader = requireNotNull(slider.accessibilityNodeProvider)
        fun rejectEdit() {
          assertFalse(reader.setAmount(8f))
          assertFalse(reader.performAction(0, ACTION_SCROLL_FORWARD, null))
          assertFalse(reader.performAction(0, ACTION_SCROLL_BACKWARD, null))
          assertTrue(changes.isEmpty())
          assertEquals(5f, slider.value, 0f)
        }
        pane.visibility = View.INVISIBLE
        rejectEdit()
        pane.visibility = View.VISIBLE
        pane.removeView(slider)
        rejectEdit()
        pane.addView(slider)
        rejectEdit()
        val current = requireNotNull(slider.accessibilityNodeProvider)
        assertTrue(current.setAmount(7f))
        assertEquals(listOf(7.0), changes)
      }
    }
  }

  @Test fun staleThumbIdsDoNotIndexTheMaterialValueListOrChangeTheSelection() = exercise { slider, changes ->
    slider.applyRange(MaterialInputRange(1.0, 20.0, 1.0), 5.0, true)
    val reader = requireNotNull(slider.accessibilityNodeProvider)
    for (id in listOf(1, Int.MAX_VALUE, Int.MIN_VALUE)) {
      assertNull(reader.createAccessibilityNodeInfo(id))
      assertFalse(reader.performAction(id, ACTION_ACCESSIBILITY_FOCUS, null))
      assertFalse(reader.performAction(id, ACTION_SHOW_ON_SCREEN.id, null))
      assertFalse(reader.performAction(id, ACTION_SCROLL_FORWARD, null))
    }
    assertTrue(changes.isEmpty())
    assertEquals(5f, reader.createAccessibilityNodeInfo(0)!!.rangeInfo!!.current, 0f)
  }

  @Test fun readerEditsEachColorChannelOnceAndCommitsTheHexFieldInEitherDirection() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      for (layoutDirection in listOf(View.LAYOUT_DIRECTION_LTR, View.LAYOUT_DIRECTION_RTL)) {
        lateinit var dialog: AlertDialog
        val changes = mutableListOf<String>()
        scenario.onActivity { activity ->
          val context = ContextThemeWrapper(activity, inputDialogTheme(false))
          dialog = showInputColor(context, InputConfiguration().apply {
            label = "Color"
            value = "#6b51ff"
            direction = if (layoutDirection == View.LAYOUT_DIRECTION_RTL) "rtl" else "ltr"
          }) { changes.add(it) }
        }
        InstrumentationRegistry.getInstrumentation().waitForIdleSync()
        scenario.onActivity {
          val views = dialog.window!!.decorView.allViews.toList()
          val input = views.filterIsInstance<EditText>().single()
          val sliders = views.filterIsInstance<MaterialRangeSlider>()
          assertEquals(3, sliders.size)
          for ((index, channel) in listOf("R", "G", "B").withIndex()) {
            val label = views.filterIsInstance<TextView>().single { it.text.toString() == channel }
            assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO, label.importantForAccessibility)
            val slider = sliders[index]
            assertEquals(layoutDirection, slider.layoutDirection)
            val reader = requireNotNull(slider.accessibilityNodeProvider)
            val thumb = requireNotNull(reader.createAccessibilityNodeInfo(0))
            assertTrue(thumb.isImportantForAccessibility)
            val name = slider.context.getString(listOf(R.string.thestral_color_red, R.string.thestral_color_green, R.string.thestral_color_blue)[index])
            assertTrue(thumb.contentDescription.toString().contains(name))
            assertTrue(thumb.actionList.contains(ACTION_SET_PROGRESS))
            assertEquals(0f, thumb.rangeInfo!!.min, 0f)
            assertEquals(255f, thumb.rangeInfo!!.max, 0f)
            fun checkTarget() {
              val bounds = Rect()
              reader.createAccessibilityNodeInfo(0)!!.getBoundsInScreen(bounds)
              val stock = com.google.android.material.slider.Slider(slider.context).apply {
                this.layoutDirection = slider.layoutDirection
                valueTo = slider.valueTo
                stepSize = slider.stepSize
                value = slider.value
              }
              val parent = slider.parent as android.view.ViewGroup
              parent.addView(stock, slider.width, slider.height)
              try {
                val exact = View.MeasureSpec.EXACTLY
                stock.measure(View.MeasureSpec.makeMeasureSpec(slider.width, exact),
                  View.MeasureSpec.makeMeasureSpec(slider.height, exact))
                stock.layout(slider.left, slider.top, slider.right, slider.bottom)
                val expected = Rect()
                requireNotNull(stock.accessibilityNodeProvider).createAccessibilityNodeInfo(0)!!.getBoundsInScreen(expected)
                assertEquals("Stock $channel thumb geometry at ${slider.value}", expected, bounds)
              } finally { parent.removeView(stock) }
            }
            checkTarget()
            assertTrue(reader.setAmount(0f))
            checkTarget()
            assertTrue(reader.performAction(0, ACTION_SCROLL_FORWARD, null))
            assertTrue(slider.value > 0f)
            assertTrue(reader.performAction(0, ACTION_SCROLL_BACKWARD, null))
            assertEquals(0f, slider.value, 0f)
            val target = listOf(58f, 149f, 213f)[index]
            assertTrue(reader.setAmount(target))
            assertEquals(target, reader.createAccessibilityNodeInfo(0)!!.rangeInfo!!.current, 0f)
            assertEquals(listOf("#3A51FF", "#3A95FF", "#3A95D5")[index], input.text.toString())
          }
          assertTrue(changes.isEmpty())
          dialog.getButton(AlertDialog.BUTTON_POSITIVE).performClick()
          assertEquals(listOf("#3a95d5"), changes)
        }
      }
    }
  }

  @Test fun cancelledTouchEndsTrackingWithoutCommittingTheCancellationCoordinates() = exercise { slider, changes ->
    slider.layoutDirection = View.LAYOUT_DIRECTION_LTR
    slider.applyRange(MaterialInputRange(0.0, 20.0, 1.0), 5.0, true)
    val now = SystemClock.uptimeMillis()
    fun send(action: Int, fraction: Float) {
      val x = slider.trackSidePadding + slider.trackWidth * fraction
      val event = MotionEvent.obtain(now, SystemClock.uptimeMillis(), action, x, slider.height / 2f, 0)
      try {
        assertTrue(slider.onTouchEvent(event))
      } finally {
        event.recycle()
      }
    }
    send(MotionEvent.ACTION_DOWN, .25f)
    send(MotionEvent.ACTION_MOVE, .5f)
    assertEquals(10f, slider.value, 0f)
    val live = changes.toList()
    assertEquals(10.0, live.last(), 0.0)
    send(MotionEvent.ACTION_CANCEL, 1f)
    assertEquals(10f, slider.value, 0f)
    assertEquals(live, changes)
    assertEquals(-1, slider.activeThumbIndex)
    send(MotionEvent.ACTION_DOWN, 0f)
    send(MotionEvent.ACTION_UP, 0f)
    assertEquals(0f, slider.value, 0f)
    assertEquals(0.0, changes.last(), 0.0)
  }

  @Test fun formattedThumbValueKeepsUnitsWithoutAnnouncingAnOldEdit() = exercise { slider, changes ->
    val range = MaterialInputRange(1.0, 20.0, 1.0)
    for (rtl in listOf(false, true)) {
      slider.layoutDirection = if (rtl) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
      slider.contentDescription = if (rtl) "نطاق البحث" else "Search radius"
      val initial = if (rtl) "٥ كم" else "5 km"
      val updated = if (rtl) "٦ كم" else "6 km"
      slider.applyRange(range, 5.0, true, initial)
      val reader = requireNotNull(slider.accessibilityNodeProvider)
      fun node() = AccessibilityNodeInfoCompat.wrap(requireNotNull(reader.createAccessibilityNodeInfo(0)))
      assertEquals(slider.contentDescription, node().contentDescription)
      assertEquals(initial, node().stateDescription)
      changes.clear()
      assertTrue(reader.performAction(0, ACTION_SCROLL_FORWARD, null))
      assertEquals(listOf(6.0), changes)
      assertTrue(node().contentDescription.toString().endsWith(materialNumberText(6.0)))
      assertTrue(node().stateDescription != initial)
      slider.applyRange(range, 6.0, false, updated)
      assertEquals(updated, node().stateDescription)
      assertFalse(node().isEnabled)
      slider.applyRange(range, 6.0, true, updated)
      assertEquals(updated, node().stateDescription)
      assertEquals(6f, node().rangeInfo!!.current, 0f)
    }
  }

  @Test fun readerAndVisibleRadiusUseTheSameUnitsInEitherDirection() = exercise { slider, changes ->
    for (direction in listOf(View.LAYOUT_DIRECTION_LTR, View.LAYOUT_DIRECTION_RTL)) {
      slider.layoutDirection = direction
      slider.layout(0, 0, 600, 128)
      slider.applyRange(MaterialInputRange(1.0, 20.0, 1.0), 5.0, true)
      val reader = requireNotNull(slider.accessibilityNodeProvider)
      val thumb = requireNotNull(reader.createAccessibilityNodeInfo(0))
      assertTrue(thumb.isImportantForAccessibility)
      val info = requireNotNull(thumb.rangeInfo)
      assertEquals(1f, info.min, 0f)
      assertEquals(5f, info.current, 0f)
      assertEquals(20f, info.max, 0f)
      changes.clear()
      assertTrue(reader.setAmount(12f))
      assertTrue(reader.performAction(0, ACTION_SCROLL_FORWARD, null))
      assertTrue(reader.performAction(0, ACTION_SCROLL_BACKWARD, null))
      assertTrue(reader.setAmount(1f))
      assertFalse(reader.performAction(0, ACTION_SCROLL_BACKWARD, null))
      assertTrue(reader.performAction(0, ACTION_SCROLL_FORWARD, null))
      assertTrue(reader.setAmount(20f))
      assertFalse(reader.performAction(0, ACTION_SCROLL_FORWARD, null))
      assertTrue(reader.performAction(0, ACTION_SCROLL_BACKWARD, null))
      assertEquals(listOf(12.0, 13.0, 12.0, 1.0, 2.0, 20.0, 19.0), changes)
    }
  }

  @Test fun readerRefreshesAfterRangeChangeAndIgnoresInvalidAndDisabledActions() = exercise { slider, changes ->
    slider.applyRange(MaterialInputRange(5.0, 16.0, 3.0), 5.0, true)
    val reader = requireNotNull(slider.accessibilityNodeProvider)
    assertEquals(14f, reader.createAccessibilityNodeInfo(0)!!.rangeInfo!!.max, 0f)
    assertTrue(reader.setAmount(10.4f))
    assertEquals(11.0, changes.single(), 0.0)
    assertFalse(reader.setAmount(Float.NaN))
    assertFalse(reader.setAmount(Float.POSITIVE_INFINITY))
    assertFalse(reader.performAction(0, ACTION_SET_PROGRESS.id, Bundle()))
    slider.applyRange(MaterialInputRange(-2.0, 2.0, null), 0.0, true)
    assertTrue(reader.setAmount(-0.5f))
    assertEquals(-0.5, changes.last(), 0.0)
    slider.applyRange(MaterialInputRange(0.0, 5.0, 1.0), 2.0, false)
    val disabled = reader.createAccessibilityNodeInfo(0)!!
    assertFalse(disabled.isEnabled)
    assertFalse(disabled.actionList.contains(ACTION_SET_PROGRESS))
    assertFalse(reader.setAmount(3f))
    assertEquals(2, changes.size)
  }

  @Test fun readerKeepsInteriorTicksDistinctEvenWithRepresentableEndpoints() = exercise { slider, changes ->
    // Both endpoint checks pass, but ticks two and three round to 100000016f.
    slider.applyRange(MaterialInputRange(100_000_000.0, 100_000_024.0, 6.0), 100_000_000.0, true)
    val reader = requireNotNull(slider.accessibilityNodeProvider)
    assertEquals(4f, reader.createAccessibilityNodeInfo(0)!!.rangeInfo!!.max, 0f)
    assertTrue(reader.setAmount(2f))
    assertTrue(reader.setAmount(3f))
    assertEquals(listOf(100_000_012.0, 100_000_018.0), changes)
  }

  @Test fun readerKeepsDistinctTicksWhenEpochValuesCollapseToOneFloat() = exercise { slider, changes ->
    val start = 1_765_000_000_000.0
    slider.applyRange(MaterialInputRange(start, start + 1000, 0.25), start, true)
    val reader = requireNotNull(slider.accessibilityNodeProvider)
    assertEquals(4000f, reader.createAccessibilityNodeInfo(0)!!.rangeInfo!!.max, 0f)
    assertTrue(reader.setAmount(1.2f))
    assertEquals(start + 0.25, changes.single(), 0.0)
  }
}
