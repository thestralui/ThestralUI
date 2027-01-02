package ui.thestral.presentation

import android.graphics.Rect
import android.os.SystemClock
import android.view.ContextThemeWrapper
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.GridView
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.core.view.allViews
import androidx.fragment.app.DialogFragment
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.R as Material
import com.google.android.material.datepicker.MaterialDatePicker
import com.google.android.material.timepicker.MaterialTimePicker
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialInputDialogGuardTest {
  @Test fun clockLabelsKeepTheDayPeriodOnTheSameLineInLocalOrder() {
    assertEquals("٣:٠٠\u00a0م", inputClockLabel("٣:٠٠ م", false))
    assertEquals("12:00\u00a0AM", inputClockLabel("12:00 AM", false))
    assertEquals("오후\u00a03:00", inputClockLabel("오후 3:00", false))
    assertEquals("3:00\u202fPM", inputClockLabel("3:00\u202fPM", false))
    assertEquals("00:00", inputClockLabel("00:00", true))
    assertEquals("15 h 00", inputClockLabel("15 h 00", true))
  }

  @Test fun aCombinedLabelLeavesTheSystemDateAndSeparatorBreakableAtEpochZero() {
    val context = InstrumentationRegistry.getInstrumentation().targetContext
    val config = InputConfiguration().apply { value = "0" }
    val date = java.util.Date(0L)
    val calendar = java.text.DateFormat.getDateInstance(java.text.DateFormat.MEDIUM).format(date)
    val clock = android.text.format.DateFormat.getTimeFormat(context).format(date)
    assertEquals(calendar, inputDateLabel(context, config))
    config.mode = "datetime"
    val combined = inputDateLabel(context, config)
    assertTrue(combined.startsWith("$calendar · "))
    config.mode = "time"
    val time = inputDateLabel(context, config)
    assertEquals("$calendar · $time", combined)
    assertEquals(clock.replace('\u00a0', ' '), time.replace('\u00a0', ' '))
  }

  @Test fun openingChoicesReleasesTheCoveredReaderBeforeTheFirstFrameAndCancelReturnsToTheTrigger() = withInputReader {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var guests: View
      lateinit var category: View
      lateinit var choice: AlertDialog
      val restored = CountDownLatch(1)
      var cancelling = false
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(true))
        val field = FrameLayout(context)
        val owner = MaterialInputDialogHost(field) { error("Cancel must not change the category") }
        guests = materialInputButton(context).apply { text = "Increase guests" }
        category = materialInputButton(context).apply {
          text = "Dining"
          accessibilityDelegate = object : View.AccessibilityDelegate() {
            override fun sendAccessibilityEvent(host: View, eventType: Int) {
              super.sendAccessibilityEvent(host, eventType)
              if (cancelling && eventType == AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED) {
                restored.countDown()
              }
            }
          }
          setOnClickListener { trigger ->
            owner.open(trigger) { commit ->
              createInputChoiceDialog(context, InputConfiguration().apply {
                label = "Category"
                value = "Dining"
                options = listOf("Dining", "Movies").map { InputChoice().apply { label = it; value = it } }
              }, commit).also { choice = it; it.show() }
            }
          }
        }
        field.addView(category, FrameLayout.LayoutParams(600, 160))
        activity.setContentView(FrameLayout(context).apply {
          addView(field, FrameLayout.LayoutParams(600, 160))
          addView(guests, FrameLayout.LayoutParams(600, 160).apply { topMargin = 200 })
        })
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertTrue(requestReaderFocus(guests))
        assertTrue(guests.isAccessibilityFocused)
        assertTrue(category.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null))
        assertTrue(choice.isShowing)
        // Check in the same UI turn, before Android's delayed window cleanup.
        assertFalse(guests.isAccessibilityFocused)
        assertFalse(category.isAccessibilityFocused)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertTrue(requestReaderFocus(choice.listView.getChildAt(1)))
        assertTrue(choice.listView.getChildAt(1).isAccessibilityFocused)
        cancelling = true
        choice.getButton(AlertDialog.BUTTON_NEGATIVE).performClick()
      }
      assertTrue("Restore the category on cancellation", restored.await(5, TimeUnit.SECONDS))
      scenario.onActivity {
        assertTrue(category.isAccessibilityFocused)
        assertFalse(guests.isAccessibilityFocused)
      }
    }
  }

  @Test fun cancellingTheClockRevealsAFieldDisplacedDuringResize() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var field: FrameLayout
      lateinit var trigger: View
      lateinit var scroll: ScrollView
      lateinit var picker: MaterialTimePicker
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        field = FrameLayout(context)
        trigger = materialInputButton(context).apply { text = "Starts at" }
        field.addView(trigger, FrameLayout.LayoutParams(600, 160))
        val content = FrameLayout(context)
        content.addView(field, FrameLayout.LayoutParams(600, 160).apply { topMargin = 960 })
        scroll = ScrollView(context)
        scroll.addView(content, FrameLayout.LayoutParams(600, 1300))
        activity.setContentView(scroll, FrameLayout.LayoutParams(600, 540))
      }
      runner.waitForIdleSync()
      scenario.onActivity { activity ->
        scroll.scrollTo(0, 700)
        assertTrue(trigger.getGlobalVisibleRect(Rect()))
        val manager = activity.supportFragmentManager
        MaterialDatePresentation(field).open(manager, trigger.context,
          InputConfiguration().apply { mode = "time"; label = "Starts at" }, trigger) {
          error("Cancel must not change the time")
        }
        manager.executePendingTransactions()
        picker = manager.fragments.filterIsInstance<MaterialTimePicker>().single()
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        scroll.scrollTo(0, 0)
        assertFalse(trigger.getGlobalVisibleRect(Rect()))
        picker.requireDialog().cancel()
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        val visible = Rect()
        assertTrue(trigger.getGlobalVisibleRect(visible))
        assertEquals(trigger.height, visible.height())
      }
    }
  }

  @Test fun cancellingTheFinalDateOrClockStageRestoresTheInitiatingReaderControl() = withInputReader {
    val runner = InstrumentationRegistry.getInstrumentation()
    for (mode in listOf("date", "datetime")) {
      ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
        lateinit var field: FrameLayout
        lateinit var trigger: View
        lateinit var picker: DialogFragment
        val restored = CountDownLatch(1)
        var awaitingReturn = false
        scenario.onActivity { activity ->
          val context = ContextThemeWrapper(activity, inputDialogTheme(false))
          field = FrameLayout(context)
          trigger = materialInputButton(context).apply {
            text = "Starts at"
            accessibilityDelegate = object : View.AccessibilityDelegate() {
              override fun sendAccessibilityEvent(host: View, eventType: Int) {
                super.sendAccessibilityEvent(host, eventType)
                if (awaitingReturn && eventType == AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED) {
                  restored.countDown()
                }
              }
            }
          }
          field.addView(trigger, FrameLayout.LayoutParams(600, 160))
          activity.setContentView(field)
        }
        runner.waitForIdleSync()
        scenario.onActivity { activity ->
          assertTrue(requestReaderFocus(trigger))
          val manager = activity.supportFragmentManager
          MaterialDatePresentation(field).open(manager, trigger.context,
            InputConfiguration().apply { this.mode = mode; label = "Starts at" }, trigger) {
            error("Cancel must not commit a value")
          }
          manager.executePendingTransactions()
          picker = manager.fragments.filterIsInstance<MaterialDatePicker<*>>().single()
          trigger.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS, null)
          assertFalse(trigger.isAccessibilityFocused)
          if (mode == "datetime") {
            picker.requireView().findViewById<View>(Material.id.confirm_button).performClick()
            manager.executePendingTransactions()
            picker = manager.fragments.filterIsInstance<MaterialTimePicker>().single()
          }
        }
        runner.waitForIdleSync()
        scenario.onActivity {
          assertFalse(trigger.isAccessibilityFocused)
          assertTrue(picker.requireDialog().isShowing)
          awaitingReturn = true
          picker.requireDialog().cancel()
        }
        assertTrue("Return from $mode to the original field", restored.await(5, TimeUnit.SECONDS))
        scenario.onActivity { assertTrue(trigger.isAccessibilityFocused) }
      }
    }
  }

  @Test fun theFirstOutsidePressDismissesTheCalendarWithoutCommitting() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      val finished = CountDownLatch(1)
      val interval = ViewConfiguration.getDoubleTapTimeout().toLong()
      val changes = mutableListOf<String>()
      lateinit var picker: MaterialDatePicker<*>
      fun tapOutside() {
        val window = requireNotNull(picker.requireDialog().window)
        val time = SystemClock.uptimeMillis()
        for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP)) {
          val event = MotionEvent.obtain(time, time, action, -100f, -100f, 0)
          try { requireNotNull(window.callback).dispatchTouchEvent(event) } finally { event.recycle() }
        }
      }
      scenario.onActivity { activity ->
        val manager = activity.supportFragmentManager
        MaterialDatePresentation().open(manager, ContextThemeWrapper(activity, inputDialogTheme(false)),
          InputConfiguration().apply { mode = "date"; label = "Starts at" }) { changes.add(it) }
        manager.executePendingTransactions()
        picker = manager.fragments.filterIsInstance<MaterialDatePicker<*>>().single()
        val root = picker.requireView()
        // Four further presses separated by half the system double-tap interval.
        for (n in 1..4) {
          root.postDelayed({ if (picker.dialog?.isShowing == true) tapOutside() }, n * interval / 2)
        }
        root.postDelayed({ finished.countDown() }, 4 * interval)
      }
      assertTrue(finished.await(5, TimeUnit.SECONDS))
      scenario.onActivity { activity ->
        assertTrue(activity.supportFragmentManager.fragments.isEmpty())
        assertFalse(picker.isAdded)
        assertTrue(changes.isEmpty())
      }
    }
  }

  @Test fun theFirstOutsidePressDismissesTheClockWithoutCommitting() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      val interval = ViewConfiguration.getDoubleTapTimeout().toLong()
      val quiet = CountDownLatch(1)
      lateinit var picker: MaterialTimePicker
      fun outside() {
        val window = requireNotNull(picker.requireDialog().window)
        val time = SystemClock.uptimeMillis()
        val y = window.decorView.height + 100f
        for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP)) {
          val event = MotionEvent.obtain(time, time, action, window.decorView.width / 2f, y, 0)
          try { requireNotNull(window.callback).dispatchTouchEvent(event) } finally { event.recycle() }
        }
      }
      scenario.onActivity { activity ->
        val manager = activity.supportFragmentManager
        MaterialDatePresentation().open(manager, ContextThemeWrapper(activity, inputDialogTheme(false)),
          InputConfiguration().apply { mode = "time"; label = "Starts at" }) {
          error("Presses below the dialog must never set the time")
        }
        manager.executePendingTransactions()
        picker = manager.fragments.filterIsInstance<MaterialTimePicker>().single()
        val root = picker.requireView()
        for (n in 1..4) {
          root.postDelayed({ if (picker.dialog?.isShowing == true) outside() }, n * interval / 2)
        }
        root.postDelayed({ quiet.countDown() }, 4 * interval)
      }
      assertTrue(quiet.await(5, TimeUnit.SECONDS))
      scenario.onActivity { activity ->
        assertTrue(activity.supportFragmentManager.fragments.isEmpty())
        assertFalse(picker.isAdded)
        assertTrue(picker.isCancelable)
      }
    }
  }

  @Test fun calendarReservesOneOpeningAndImmediatelyAllowsOutsideDismissal() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialDatePicker<*>
      val elapsed = CountDownLatch(1)
      fun outside(): Boolean {
        val time = SystemClock.uptimeMillis()
        val event = MotionEvent.obtain(time, time, MotionEvent.ACTION_OUTSIDE, -100f, -100f, 0)
        return try { picker.requireDialog().onTouchEvent(event) } finally { event.recycle() }
      }
      scenario.onActivity { activity ->
        val manager = activity.supportFragmentManager
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val config = InputConfiguration().apply { mode = "date"; label = "Starts at" }
        val presentation = MaterialDatePresentation()
        repeat(5) { presentation.open(manager, context, config) { error("A tap outside cannot select a day") } }
        manager.executePendingTransactions()
        picker = manager.fragments.filterIsInstance<MaterialDatePicker<*>>().single()
        val dialog = picker.requireDialog()
        assertTrue(dialog.isShowing)
        assertTrue(picker.isCancelable)
        assertTrue(outside())
        assertFalse(dialog.isShowing)
        activity.window.decorView.postDelayed({ elapsed.countDown() }, ViewConfiguration.getDoubleTapTimeout().toLong())
      }
      assertTrue(elapsed.await(5, TimeUnit.SECONDS))
      scenario.onActivity { activity ->
        assertTrue(activity.supportFragmentManager.fragments.isEmpty())
      }
    }
  }

  @Test fun committingAColorReturnsReaderFocusToTheButtonAndRespectsANewerTarget() = withInputReader {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var trigger: View
      lateinit var next: View
      lateinit var dialog: AlertDialog
      val restored = CountDownLatch(1)
      val checked = CountDownLatch(1)
      val changes = mutableListOf<String>()
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val field = FrameLayout(context).apply { importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }
        trigger = materialInputButton(context).apply {
          text = "List color"
          accessibilityDelegate = object : View.AccessibilityDelegate() {
            override fun sendAccessibilityEvent(host: View, eventType: Int) {
              super.sendAccessibilityEvent(host, eventType)
              if (eventType == AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED) restored.countDown()
            }
          }
        }
        next = materialInputButton(context).apply { text = "Date" }
        field.addView(trigger, FrameLayout.LayoutParams(600, 160))
        field.addView(next, FrameLayout.LayoutParams(600, 160).apply { topMargin = 160 })
        activity.setContentView(field)
        val owner = MaterialInputDialogHost(field) { changes.add(it) }
        owner.open(trigger) { commit ->
          showInputColor(context, InputConfiguration().apply { label = "List color"; value = "#6b51ff" }, commit)
            .also { dialog = it }
        }
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity {
        val editor = dialog.window!!.decorView.allViews.filterIsInstance<EditText>().single()
        editor.setText("#3A95D5")
        assertTrue(requestReaderFocus(editor))
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).performClick()
      }
      assertTrue("The native trigger must regain focus after confirmation", restored.await(5, TimeUnit.SECONDS))
      scenario.onActivity {
        assertEquals(listOf("#3a95d5"), changes)
        assertTrue(trigger.isAccessibilityFocused)
        assertTrue(requestReaderFocus(next))
        trigger.restoreInputReaderFocus { true }
        trigger.postOnAnimation { checked.countDown() }
      }
      assertTrue(checked.await(5, TimeUnit.SECONDS))
      scenario.onActivity {
        assertTrue(next.isAccessibilityFocused)
        assertFalse(trigger.isAccessibilityFocused)
      }
    }
  }

  @Test fun returningFromClockActionsPreservesTheNativeTimeRowOnReaderFocus() = withInputReader {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: DialogFragment
      val ready = CountDownLatch(1)
      val resized = CountDownLatch(1)
      scenario.onActivity { activity ->
        val manager = activity.supportFragmentManager
        showInputDate(manager, ContextThemeWrapper(activity, inputDialogTheme(false)),
          InputConfiguration().apply { mode = "time"; label = "Starts at" }, { picker = it }) {}
        manager.executePendingTransactions()
        val root = picker.requireView()
        root.post { root.postOnAnimation { root.postOnAnimation { ready.countDown() } } }
      }
      assertTrue(ready.await(5, TimeUnit.SECONDS))
      scenario.onActivity {
        val window = requireNotNull(picker.requireDialog().window)
        val decor = window.decorView
        window.setLayout(decor.width, decor.height * 2 / 3)
        decor.postOnAnimation { decor.postOnAnimation { decor.postOnAnimation { resized.countDown() } } }
      }
      assertTrue(resized.await(5, TimeUnit.SECONDS))
      scenario.onActivity {
        val root = picker.requireView()
        val viewport = root.parent as FrameLayout
        assertEquals(android.R.id.content, viewport.id)
        val confirm = root.findViewById<View>(Material.id.material_timepicker_ok_button)
        val hour = root.findViewById<View>(Material.id.material_hour_tv)
        val minute = root.findViewById<View>(Material.id.material_minute_tv)
        val initialBounds = listOf(hour, minute).associateWith { chip ->
          Rect().also { assertTrue(chip.getGlobalVisibleRect(it)) }
        }
        for (chip in listOf(hour, minute)) {
          assertTrue(requestReaderFocus(confirm))
          val rect = Rect()
          assertTrue(chip.getGlobalVisibleRect(rect))
          assertEquals(initialBounds[chip], rect)
          assertTrue(requestReaderFocus(chip))
          assertTrue(chip.isAccessibilityFocused)
          for (value in listOf(hour, minute)) {
            assertTrue(value.getGlobalVisibleRect(rect))
            assertEquals("Focus leaves Material's row position unchanged", initialBounds[value], rect)
          }
          assertTrue(chip.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null))
        }
        picker.dismissNow()
      }
    }
  }

  @Test fun clockShrinkBeforeConfigurationUpdateDoesNotOverlapTheActions() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: DialogFragment
      val ready = CountDownLatch(1)
      val resized = CountDownLatch(1)
      scenario.onActivity { activity ->
        val manager = activity.supportFragmentManager
        showInputDate(manager, ContextThemeWrapper(activity, inputDialogTheme(false)),
          InputConfiguration().apply { mode = "time"; label = "Starts at" }, { picker = it }) {}
        manager.executePendingTransactions()
        val root = picker.requireView()
        root.post { root.postOnAnimation { root.postOnAnimation { ready.countDown() } } }
      }
      assertTrue(ready.await(10, TimeUnit.SECONDS))
      scenario.onActivity {
        val content = picker.requireView().parent as FrameLayout
        // A window manager can lay out a shorter frame before Resources
        // switches orientation. The window is still WRAP_CONTENT here.
        content.layout(content.left, content.top, content.right, content.top + content.height * 2 / 3)
        content.post { content.postOnAnimation { content.postOnAnimation { resized.countDown() } } }
      }
      assertTrue(resized.await(10, TimeUnit.SECONDS))
      scenario.onActivity {
        val root = picker.requireView()
        assertEquals("Material owns the clock hierarchy", android.R.id.content, (root.parent as View).id)
        val clock = root.findViewById<View>(Material.id.material_timepicker_view)
        val confirm = root.findViewById<View>(Material.id.material_timepicker_ok_button)
        assertTrue("Confirmation must remain below the clock", clock.bottom <= confirm.top)
        picker.dismissNow()
      }
    }
  }

  @Test fun shorterWindowsMatchTheStockGridDialAndActionGeometry() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      for (kind in listOf("date", "time")) {
        val calendar = kind == "date"
        val surface = if (calendar) Material.id.mtrl_calendar_frame else Material.id.material_clock_face
        val action = if (calendar) Material.id.confirm_button else Material.id.material_timepicker_ok_button
        lateinit var picker: DialogFragment
        val initial = CountDownLatch(1)
        val resized = CountDownLatch(1)
        var height = 0
        var width = 0
        scenario.onActivity { activity ->
          val manager = activity.supportFragmentManager
          val themed = ContextThemeWrapper(activity, inputDialogTheme(false))
          showInputDate(manager, themed, InputConfiguration().apply {
            label = "Start"
            mode = kind
          }, { picker = it }) {}
          manager.executePendingTransactions()
          val root = picker.requireView()
          root.post { root.postOnAnimation { root.postOnAnimation { initial.countDown() } } }
        }
        assertTrue(initial.await(10, TimeUnit.SECONDS))
        scenario.onActivity {
          val root = picker.requireView()
          height = root.findViewById<View>(surface).height
          width = root.width
          assertTrue(height > 0)
          val window = requireNotNull(picker.requireDialog().window)
          val decor = window.decorView
          window.setLayout(decor.width, decor.height * 2 / 3)
          decor.postOnAnimation { decor.postOnAnimation { decor.postOnAnimation { resized.countDown() } } }
        }
        assertTrue(resized.await(10, TimeUnit.SECONDS))
        lateinit var stock: DialogFragment
        scenario.onActivity {
          val root = picker.requireView()
          stock = if (calendar) MaterialDatePicker.Builder.datePicker()
            .setTitleText("Start").setTheme(inputDialogTheme(false))
            .setSelection((picker as MaterialDatePicker<*>).selection as Long).build()
          else MaterialTimePicker.Builder().setTitleText("Start").setTheme(R.style.ThestralTimeLight)
            .setHour((picker as MaterialTimePicker).hour).setMinute((picker as MaterialTimePicker).minute)
            .setTimeFormat(if (android.text.format.DateFormat.is24HourFormat(root.context))
              com.google.android.material.timepicker.TimeFormat.CLOCK_24H else com.google.android.material.timepicker.TimeFormat.CLOCK_12H)
            .build()
          stock.showNow(picker.parentFragmentManager, "stock-resized")
        }
        InstrumentationRegistry.getInstrumentation().waitForIdleSync()
        scenario.onActivity {
          val window = requireNotNull(stock.requireDialog().window)
          val decor = window.decorView
          window.setLayout(decor.width, decor.height * 2 / 3)
        }
        InstrumentationRegistry.getInstrumentation().waitForIdleSync()
        scenario.onActivity {
          val root = picker.requireView()
          val confirm = root.findViewById<View>(action)
          val viewport = root.parent as FrameLayout
          assertEquals(android.R.id.content, viewport.id)
          assertEquals(width, root.width)
          try {
            val reference = stock.requireView()
            assertEquals(root.width, reference.width)
            assertEquals(root.height, reference.height)
            val ids = if (calendar) listOf(surface, action, Material.id.cancel_button, Material.id.mtrl_calendar_months)
              else listOf(surface, action, Material.id.material_timepicker_cancel_button, Material.id.material_timepicker_mode_button)
            for (id in ids) {
              val current = root.findViewById<View>(id)
              val expected = reference.findViewById<View>(id)
              assertEquals("Stock width for $kind / $id", expected.width, current.width)
              assertEquals("Stock height for $kind / $id", expected.height, current.height)
              assertEquals("Stock top for $kind / $id", expected.top, current.top)
              assertEquals("Stock left for $kind / $id", expected.left, current.left)
              current.sendAccessibilityEvent(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
              assertEquals(0, viewport.scrollY)
            }
            if (calendar) {
              val actual = root.allViews.filterIsInstance<GridView>().first { it.id == Material.id.month_grid }
              val expected = reference.allViews.filterIsInstance<GridView>().first { it.id == Material.id.month_grid }
              assertTrue(actual.adapter.count >= 28)
              assertEquals(expected.adapter.count, actual.adapter.count)
              assertEquals(expected.childCount, actual.childCount)
              for (index in 0 until actual.childCount) {
                val day = actual.getChildAt(index)
                val peer = expected.getChildAt(index)
                assertEquals(peer.width, day.width)
                assertEquals(peer.height, day.height)
                assertEquals(peer.top, day.top)
              }
            }
            assertTrue(confirm.isEnabled && confirm.isClickable)
          } finally { stock.dismissNow() }
          picker.dismissNow()
        }
      }
    }
  }

  @Test fun oversizedColorPastesCannotCommitAValidPrefixAndCanBeCorrected() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val changes = mutableListOf<String>()
        val themed = ContextThemeWrapper(activity, inputDialogTheme(false))
        val dialog = showInputColor(themed, InputConfiguration().apply {
          label = "List color"
          value = "#6b51ff"
        }) { changes.add(it) }
        try {
          val input = dialog.window!!.decorView.allViews.filterIsInstance<EditText>().single()
          val confirm = dialog.getButton(AlertDialog.BUTTON_POSITIVE)
          for (paste in listOf("#80FFAABB", "#443322🌐", "#112233" + "f".repeat(8192))) {
            input.setText(paste)
            assertTrue(input.length() > 7 && input.length() <= 9)
            assertTrue(!confirm.isEnabled)
            repeat(3) { confirm.performClick() }
            assertTrue(changes.isEmpty())
            assertTrue(dialog.isShowing)
          }
          input.setText("#3A95D5")
          assertTrue(confirm.isEnabled)
          confirm.performClick()
          assertEquals(listOf("#3a95d5"), changes)
        } finally {
          dialog.dismiss()
        }
      }
    }
  }

  @Test fun invalidColorExplainsTheFormatAndReturnsReaderFocusFromDisabledConfirmation() = withInputReader {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var dialog: AlertDialog
      scenario.onActivity { activity ->
        dialog = showInputColor(ContextThemeWrapper(activity, inputDialogTheme(false)),
          InputConfiguration().apply { label = "List color"; value = "#6b51ff" }) {
          error("Editing a draft must not commit it")
        }
      }
      runner.waitForIdleSync()
      scenario.onActivity { activity ->
        val root = dialog.window!!.decorView
        val input = root.allViews.filterIsInstance<EditText>().single()
        val confirm = dialog.getButton(AlertDialog.BUTTON_POSITIVE)
        assertTrue(requestReaderFocus(confirm))
        assertNull(input.createAccessibilityNodeInfo().error)
        input.setText("#80FFAABB")
        assertFalse(confirm.isEnabled)
        assertTrue(input.isAccessibilityFocused)
        assertFalse(confirm.isAccessibilityFocused)
        val explanation = activity.getString(R.string.thestral_color_format_error)
        assertEquals(explanation, input.createAccessibilityNodeInfo().error?.toString())
        val message = requireNotNull(root.findViewById<TextView>(Material.id.textinput_error))
        assertEquals(explanation, message.text.toString())
        assertTrue(message.isShown)
        assertTrue(message.accessibilityLiveRegion != View.ACCESSIBILITY_LIVE_REGION_NONE)
        input.setText("#3A95D5")
        assertTrue(confirm.isEnabled)
        assertNull(input.createAccessibilityNodeInfo().error)
        assertFalse(message.isShown)
        val cancel = dialog.getButton(AlertDialog.BUTTON_NEGATIVE)
        assertTrue(requestReaderFocus(cancel))
        input.setText("#3A9")
        assertTrue(cancel.isAccessibilityFocused)
        assertEquals(explanation, input.createAccessibilityNodeInfo().error?.toString())
        dialog.dismiss()
      }
    }
  }

  @Test fun typedColorRefreshesTheThreeVirtualThumbsAsOneReaderUpdate() {
    val runner = InstrumentationRegistry.getInstrumentation()
    checkNotNull(runner.uiAutomation.serviceInfo)
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var dialog: AlertDialog
      scenario.onActivity { activity ->
        val themed = ContextThemeWrapper(activity, inputDialogTheme(false))
        dialog = showInputColor(themed, InputConfiguration().apply {
          label = "List color"
          value = "#6b51ff"
        }) {}
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        try {
          val controls = dialog.window!!.decorView.allViews.toList()
          val input = controls.filterIsInstance<EditText>().single()
          val editor = controls.filterIsInstance<ScrollView>().single { input in it.allViews }
          val channels = controls.filterIsInstance<MaterialRangeSlider>()
          val updates = mutableListOf<List<Int>>()
          editor.accessibilityDelegate = object : View.AccessibilityDelegate() {
            override fun sendAccessibilityEventUnchecked(host: View, event: AccessibilityEvent) {
              if (event.eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED &&
                event.contentChangeTypes == AccessibilityEvent.CONTENT_CHANGE_TYPE_SUBTREE) {
                updates.add(channels.map {
                  val thumb = requireNotNull(it.accessibilityNodeProvider?.createAccessibilityNodeInfo(0))
                  requireNotNull(thumb.rangeInfo).current.toInt()
                })
              }
              super.sendAccessibilityEventUnchecked(host, event)
            }
          }
          input.setText("#80FFAABB")
          assertTrue(updates.isEmpty())
          input.setText("#3A95D5")
          assertEquals(listOf(listOf(58, 149, 213)), updates)
        } finally {
          dialog.dismiss()
        }
      }
    }
  }

  @Test fun colorDialogActionsAndTracksReachTheMaterialTouchSizeInEachTheme() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      for (night in listOf(false, true)) {
        lateinit var dialog: AlertDialog
        scenario.onActivity { activity ->
          val themed = ContextThemeWrapper(activity, inputDialogTheme(night))
          dialog = showInputColor(themed, InputConfiguration().apply {
            label = "List color"
            value = "#6b51ff"
            dark = night
            typography = MaterialTypography().apply { family = "sans-serif"; size = 15.0; weight = "600" }
          }) {}
        }
        runner.waitForIdleSync()
        scenario.onActivity {
          try {
            val surface = dialog.window!!.decorView
            val touch = surface.resources.getDimensionPixelSize(Material.dimen.mtrl_min_touch_target_size)
            val tracks = surface.allViews.filterIsInstance<MaterialRangeSlider>().toList()
            assertEquals(3, tracks.size)
            val hex = surface.allViews.filterIsInstance<EditText>().single()
            assertEquals("#6b51ff", hex.text.toString())
            assertTrue(requireNotNull(tracks.first().accessibilityNodeProvider)
              .performAction(0, android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_FORWARD, null))
            assertTrue(hex.text.toString() != "#6b51ff" && hex.text.endsWith("51ff"))
            val actions = listOf(dialog.getButton(AlertDialog.BUTTON_NEGATIVE), dialog.getButton(AlertDialog.BUTTON_POSITIVE))
            for (view in tracks + actions) {
              val visible = Rect()
              assertTrue(view.getGlobalVisibleRect(visible))
              assertTrue("Insufficient target $visible for $view", visible.height() >= touch && visible.width() >= touch)
            }
          } finally {
            dialog.dismiss()
          }
        }
      }
    }
  }

  @Test fun confirmingAColorRevealsTheFieldAfterTheContainingPaneScrollsAway() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var field: View
      lateinit var dialog: AlertDialog
      lateinit var viewport: ScrollView
      val edits = mutableListOf<String>()
      scenario.onActivity { activity ->
        viewport = ScrollView(activity)
        val pane = FrameLayout(activity)
        field = View(activity)
        pane.addView(field, FrameLayout.LayoutParams(300, 126).apply {
          topMargin = activity.resources.displayMetrics.heightPixels * 2
        })
        viewport.addView(pane)
        activity.setContentView(viewport)
      }
      runner.waitForIdleSync()
      scenario.onActivity { activity ->
        viewport.scrollTo(0, field.top)
        assertTrue(field.getGlobalVisibleRect(Rect()))
        val owner = MaterialInputDialogHost(field) { edits.add(it) }
        owner.open { commit ->
          val context = ContextThemeWrapper(activity, inputDialogTheme(false))
          showInputColor(context, InputConfiguration().apply {
            label = "Color"
            value = "#3a95d5"
          }, commit).also { dialog = it }
        }
        viewport.scrollTo(0, 0)
        assertTrue(!field.getGlobalVisibleRect(Rect()))
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).performClick()
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        val rect = Rect()
        assertEquals(listOf("#3a95d5"), edits)
        assertTrue(field.getGlobalVisibleRect(rect))
        assertEquals(field.height, rect.height())
      }
    }
  }

  @Test fun reparentingKeepsTheDateAndClockWhileRemovalRejectsPendingConfirmation() {
    val runner = InstrumentationRegistry.getInstrumentation()
    val edits = mutableListOf<String>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var pane: FrameLayout
      lateinit var field: View
      lateinit var presentation: MaterialDatePresentation
      lateinit var date: MaterialDatePicker<*>
      lateinit var clock: MaterialTimePicker
      scenario.onActivity { activity ->
        pane = FrameLayout(activity)
        activity.setContentView(pane)
        field = object : View(activity) {
          override fun onDetachedFromWindow() {
            presentation.onDetach()
            super.onDetachedFromWindow()
          }
        }
        presentation = MaterialDatePresentation(field)
        pane.addView(field)
        val manager = activity.supportFragmentManager
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        presentation.open(manager, context, InputConfiguration().apply {
          mode = "datetime"
          label = "Start"
          value = System.currentTimeMillis().toString()
        }) { edits.add(it) }
        manager.executePendingTransactions()
        date = manager.fragments.filterIsInstance<MaterialDatePicker<*>>().single()
        pane.removeView(field)
        pane.addView(field)
      }
      runner.waitForIdleSync()
      scenario.onActivity { activity ->
        assertTrue(date.dialog?.isShowing == true)
        date.requireView().findViewById<View>(Material.id.confirm_button).performClick()
        val manager = activity.supportFragmentManager
        manager.executePendingTransactions()
        clock = manager.fragments.filterIsInstance<MaterialTimePicker>().single()
        pane.removeView(field)
        pane.addView(field)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertTrue(clock.dialog?.isShowing == true)
        val confirm = clock.requireView().findViewById<View>(Material.id.material_timepicker_ok_button)
        pane.removeView(field)
        confirm.performClick()
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertTrue(edits.isEmpty())
        assertTrue(clock.dialog?.isShowing != true)
      }
    }
  }

  @Test fun movingTheFieldWithinItsWindowKeepsTheDraftButRemovingItInvalidatesConfirmation() {
    val runner = InstrumentationRegistry.getInstrumentation()
    val edits = mutableListOf<String>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var field: View
      lateinit var pane: FrameLayout
      lateinit var owner: MaterialInputDialogHost
      lateinit var dialog: AlertDialog
      fun open() {
        owner.open { commit ->
          val themed = ContextThemeWrapper(field.context, inputDialogTheme(false))
          showInputColor(themed, InputConfiguration().apply {
            label = "Color"
            value = "#6b51ff"
          }, commit).also { dialog = it }
        }
      }
      fun input() = dialog.window!!.decorView.allViews.filterIsInstance<EditText>().single()
      scenario.onActivity { activity ->
        pane = FrameLayout(activity)
        val other = FrameLayout(activity)
        activity.setContentView(FrameLayout(activity).apply { addView(other); addView(pane) })
        field = object : View(activity) {
          override fun onDetachedFromWindow() {
            owner.onDetach()
            super.onDetachedFromWindow()
          }
        }
        owner = MaterialInputDialogHost(field) { edits.add(it) }
        other.addView(field)
        open()
        input().setText("#3A95D5")
        other.removeView(field)
        pane.addView(field)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertTrue(dialog.isShowing)
        assertEquals("#3A95D5", input().text.toString())
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).performClick()
        assertEquals(listOf("#3a95d5"), edits)
        open()
        val stale = dialog.getButton(AlertDialog.BUTTON_POSITIVE)
        pane.removeView(field)
        stale.performClick()
        assertEquals(listOf("#3a95d5"), edits)
        pane.addView(field)
        open()
        pane.removeView(field)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertTrue(!dialog.isShowing)
        assertEquals(listOf("#3a95d5"), edits)
      }
    }
  }

  @Test fun colorChannelsFitRestoredWindowsWithoutOverridingTheHostWidth() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var dialog: AlertDialog
      var original = 0
      scenario.onActivity { activity ->
        dialog = showInputColor(ContextThemeWrapper(activity, inputDialogTheme(false)), InputConfiguration().apply {
          label = "List color"
          value = "#3a95d5"
          direction = "rtl"
        }) {}
      }
      runner.waitForIdleSync()
      scenario.onActivity { activity ->
        val window = requireNotNull(dialog.window)
        original = window.decorView.width
        val screen = activity.resources.displayMetrics.widthPixels
        assertTrue("The editor needs a resolved window width", original in 1..screen)
        // A late window update can arrive after Resources already reports
        // portrait. No second configuration change will repair this width.
        window.setLayout(screen * 2, window.attributes.height)
        window.setLayout(original, window.attributes.height)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        try {
          val window = requireNotNull(dialog.window)
          assertEquals(original, window.attributes.width)
          val tracks = window.decorView.allViews.filterIsInstance<MaterialRangeSlider>().toList()
          assertEquals(3, tracks.size)
          for (track in tracks) {
            val frame = Rect()
            assertTrue(track.getGlobalVisibleRect(frame))
            assertEquals(track.width, frame.width())
          }
        } finally {
          dialog.dismiss()
        }
      }
    }
  }

  @Test fun shortColorWindowCanRevealTheLastChannelWithActionsStillInView() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var dialog: AlertDialog
      scenario.onActivity { activity ->
        val themed = ContextThemeWrapper(activity, inputDialogTheme(false))
        dialog = showInputColor(themed, InputConfiguration().apply {
          label = "Color"
          value = "#6b51ff"
          direction = "rtl"
          typography = MaterialTypography().apply { family = "sans-serif"; size = 26.0 }
        }) {}
        val density = activity.resources.displayMetrics.density
        dialog.window!!.setLayout((330 * density).toInt(), (340 * density).toInt())
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity {
        try {
          val views = dialog.window!!.decorView.allViews.toList()
          val last = views.filterIsInstance<MaterialRangeSlider>().last()
          val viewport = views.filterIsInstance<ScrollView>().single { last in it.allViews }
          viewport.scrollTo(0, 0)
          assertTrue(viewport.canScrollVertically(1))
          last.requestRectangleOnScreen(Rect(0, 0, last.width, last.height), true)
          assertTrue(viewport.scrollY > 0)
          for (view in listOf(last, dialog.getButton(AlertDialog.BUTTON_POSITIVE),
            dialog.getButton(AlertDialog.BUTTON_NEGATIVE))) {
            val visible = Rect()
            assertTrue(view.getGlobalVisibleRect(visible))
            assertEquals("${view.javaClass.simpleName} visible $visible, viewport ${viewport.height}, scroll ${viewport.scrollY}",
              view.height, visible.height())
          }
        } finally {
          dialog.dismiss()
        }
      }
    }
  }

  @Test fun cancelWinsOverQueuedColorAndChoiceActionsInTheSameTurn() {
    val changes = mutableListOf<String>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val color = showInputColor(context, InputConfiguration().apply {
          label = "Color"
          value = "#6b51ff"
        }) { changes.add(it) }
        val save = color.getButton(AlertDialog.BUTTON_POSITIVE)
        assertTrue(save.isEnabled)
        color.getButton(AlertDialog.BUTTON_NEGATIVE).performClick()
        repeat(5) { save.performClick() }
        assertTrue(!color.isShowing)

        val choice = createInputChoiceDialog(context, InputConfiguration().apply {
          label = "Category"
          value = "Dining"
          options = listOf("Dining", "Movies").map { InputChoice().apply { label = it; value = it } }
        }) { changes.add(it) }
        choice.show()
        val list = choice.listView
        val adapter = list.adapter
        val row = adapter.getView(1, null, list)
        choice.getButton(AlertDialog.BUTTON_NEGATIVE).performClick()
        repeat(5) { list.performItemClick(row, 1, adapter.getItemId(1)) }
        assertTrue(!choice.isShowing)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      assertEquals(emptyList<String>(), changes)
    }
  }

  @Test fun enlargedColorInitialsFitWithoutMisaligningTheTracks() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      for (readingOrder in listOf("rtl", "ltr")) {
        lateinit var dialog: AlertDialog
        scenario.onActivity { activity ->
          val context = ContextThemeWrapper(activity, inputDialogTheme(false))
          dialog = showInputColor(context, InputConfiguration().apply {
            label = "Color"
            value = "#6b51ff"
            direction = readingOrder
            typography = MaterialTypography().apply { family = "sans-serif"; size = 48.0; weight = "700" }
          }) {}
        }
        InstrumentationRegistry.getInstrumentation().waitForIdleSync()
        scenario.onActivity {
          try {
            val views = dialog.window!!.decorView.allViews.toList()
            val sliders = views.filterIsInstance<MaterialRangeSlider>()
            assertEquals(3, sliders.size)
            assertTrue(sliders.first().width > 0)
            for ((index, slider) in sliders.withIndex()) {
              val channel = listOf("R", "G", "B")[index]
              val full = listOf(R.string.thestral_color_red, R.string.thestral_color_green, R.string.thestral_color_blue)[index]
              assertEquals(slider.context.getString(full), slider.contentDescription)
              val label = views.filterIsInstance<TextView>().single { it.text.toString() == channel }
              val available = label.width - label.compoundPaddingLeft - label.compoundPaddingRight
              val required = label.paint.measureText(channel)
              assertTrue("$channel needs $required px in a $available px column", required <= available)
              assertEquals(1, label.lineCount)
              assertEquals(0, label.layout.getEllipsisCount(0))
              assertEquals(sliders.first().left, slider.left)
              assertEquals(sliders.first().right, slider.right)
            }
          } finally {
            dialog.dismiss()
          }
        }
      }
    }
  }
}
