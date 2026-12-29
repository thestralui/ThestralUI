package ui.thestral.presentation

import android.content.res.Configuration
import android.graphics.Rect
import android.os.Build
import android.os.LocaleList
import android.text.InputType
import android.view.ContextThemeWrapper
import android.view.LayoutInflater
import android.view.View
import android.view.ViewStub
import android.view.WindowInsets
import android.view.WindowManager
import android.view.accessibility.AccessibilityNodeInfo
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.TextView
import androidx.constraintlayout.widget.ConstraintLayout
import androidx.core.view.allViews
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.filters.SdkSuppress
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.R as Material
import com.google.android.material.chip.Chip
import com.google.android.material.timepicker.MaterialTimePicker
import com.google.android.material.timepicker.TimeFormat
import java.util.Locale
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MaterialTimeKeyboardTest {
  @Test fun timeDigitsGrowTogetherWithinTheNativeSlotsInEitherEntryMode() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      for (locale in listOf(Locale.US, Locale.forLanguageTag("ar-EG"))) {
        for (keyboardFirst in listOf(false, true)) {
          for (scale in listOf(1f, 1.3f, 2f)) {
            val config = Configuration(base.resources.configuration).apply {
              fontScale = scale
              setLocale(locale)
            }
            val context = ContextThemeWrapper(base.createConfigurationContext(config),
              if (keyboardFirst) R.style.ThestralTimeDark else R.style.ThestralTimeLight)
            val root = LayoutInflater.from(context).inflate(Material.layout.material_timepicker_dialog,
              FrameLayout(context), false) as ConstraintLayout
            val hour = root.findViewById<Chip>(Material.id.material_hour_tv)
            val original = hour.textSize
            val stub = root.findViewById<ViewStub>(Material.id.material_textinput_timepicker)
            if (keyboardFirst) stub.inflate()
            MaterialTimeKeyboard(root).watch(root)
            if (!keyboardFirst) stub.inflate()
            val digits = root.allViews.filterIsInstance<TextView>().filter { it is Chip || it is EditText }.toList()
            assertEquals(6, digits.size)
            for (view in digits) {
              val slot = view.layoutParams
              assertEquals(hour.textSize, view.textSize, 0.01f)
              if (scale == 1f) assertEquals(original, view.textSize, 0.01f)
              else assertTrue("$locale $scale $original → ${view.textSize}", view.textSize > original)
              for (value in listOf("00", "15", "19", "28", "٥٩", "٢٣")) {
                // A blank chip can have no padding until its first real value.
                // Measure the same populated layout that draws the glyphs.
                if (view is Chip) view.text = value
                val available = slot.width - view.compoundPaddingLeft - view.compoundPaddingRight
                val advance = view.paint.measureText(value)
                assertTrue("$locale $scale $value needs $advance in $available", advance <= available)
              }
              val metrics = view.paint.fontMetricsInt
              assertTrue(metrics.descent - metrics.ascent <= slot.height)
            }
          }
        }
      }
    }
  }

  @Test fun keyboardHeightSurvivesHostReattachmentAndAsynchronousWindowResize() {
    assertEquals(782, clockKeyboardHeight(null, 782))
    assertEquals(782, clockKeyboardHeight(0, 782))
    assertEquals(782, clockKeyboardHeight(782, 0))
    assertEquals(782, clockKeyboardHeight(637, 782))
    assertEquals(782, clockKeyboardHeight(782, 637))
    assertEquals(0, clockKeyboardHeight(null, 0))
  }

  @SdkSuppress(minSdkVersion = Build.VERSION_CODES.R)
  @Test fun clockWindowAvoidsTheKeyboardAndSystemBarsOnEntryAndReopen() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val manager = activity.supportFragmentManager
        val windows = WindowInsets.Type.systemBars() or WindowInsets.Type.ime()
        val host = activity.window.attributes.fitInsetsTypes
        for (dark in listOf(false, true)) {
          MaterialDatePresentation().open(manager, ContextThemeWrapper(activity, inputDialogTheme(dark)),
            InputConfiguration().apply { mode = "time"; label = "Starts at"; this.dark = dark }) {
            error("Dismissing the editor must not commit the time")
          }
          manager.executePendingTransactions()
          val picker = manager.fragments.filterIsInstance<MaterialTimePicker>().single()
          val policy = requireNotNull(picker.requireDialog().window).attributes
          assertEquals(windows, policy.fitInsetsTypes and windows)
          @Suppress("DEPRECATION")
          assertEquals(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE,
            policy.softInputMode and WindowManager.LayoutParams.SOFT_INPUT_MASK_ADJUST)
          assertFalse(policy.isFitInsetsIgnoringVisibility)
          assertEquals(host, activity.window.attributes.fitInsetsTypes)
          picker.dismissNow()
        }
      }
    }
  }

  @Test fun tabletKeyboardClearsActionsEvenWhenTheDialogFitsButItsOriginIsStale() {
    val pane = Rect(0, 48, 2560, 818)
    val height = 470
    val inset = requireNotNull(clockKeyboardInset(pane, 512, height, false))
    val top = pane.top + inset
    assertEquals(198, top)
    assertTrue(top + height <= pane.bottom)
    assertEquals(inset, clockKeyboardInset(pane, top, height, true))
    assertEquals(inset, clockKeyboardInset(pane, 512, height, true))
    assertEquals(null, clockKeyboardInset(pane, top, height, false))
    assertEquals(null, clockKeyboardInset(pane, 512, pane.height() + 1, false))
  }

  @Test fun alreadyResizedWindowStillMovesTheEditorBesideTheActions() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialTimePicker
      scenario.onActivity { activity ->
        picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeDark)
          .setTimeFormat(TimeFormat.CLOCK_24H).setInputMode(MaterialTimePicker.INPUT_MODE_KEYBOARD)
          .setHour(17).setMinute(42).build()
        picker.showNow(activity.supportFragmentManager, "resized")
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        val root = picker.requireView() as ConstraintLayout
        val editor = root.findViewById<View>(Material.id.material_textinput_timepicker)
        val original = editor.layoutParams
        val density = root.resources.displayMetrics.density
        val width = (840 * density).toInt()
        val height = (180 * density).toInt()
        fun layout(limit: Int, mode: Int) {
          root.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.AT_MOST),
            View.MeasureSpec.makeMeasureSpec(limit, mode))
          root.layout(0, 0, root.measuredWidth, root.measuredHeight)
        }
        layout(0, View.MeasureSpec.UNSPECIFIED)
        val natural = root.height
        assertTrue(natural > height)
        layout(height, View.MeasureSpec.EXACTLY)
        assertEquals(height, root.height)
        val keyboard = MaterialTimeKeyboard(root)
        keyboard.fit(width, height)
        layout(height, View.MeasureSpec.AT_MOST)
        val digits = Rect().also { editor.getHitRect(it) }
        val pane = Rect(0, 0, root.width, height)
        assertTrue(pane.contains(digits) && !digits.isEmpty)
        for (id in listOf(Material.id.material_timepicker_mode_button, Material.id.material_timepicker_cancel_button,
          Material.id.material_timepicker_ok_button)) {
          val bounds = Rect().also { root.findViewById<View>(id).getHitRect(it) }
          assertTrue("Obscured action $bounds", pane.contains(bounds) && !bounds.isEmpty)
          assertFalse("Overlapping editor $digits and action $bounds", Rect.intersects(digits, bounds))
        }
        keyboard.fit(width, natural)
        assertSame(original, editor.layoutParams)
        assertEquals(17, picker.hour)
        assertEquals(42, picker.minute)
        picker.dismissNow()
      }
    }
  }

  @Test fun keyboardAndDialEntryKeepLiveDigitsSeparateFromTheTimeUnit() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      for (start in listOf(MaterialTimePicker.INPUT_MODE_KEYBOARD, MaterialTimePicker.INPUT_MODE_CLOCK)) {
        lateinit var picker: MaterialTimePicker
        scenario.onActivity { activity ->
          picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeLight)
            .setTimeFormat(TimeFormat.CLOCK_24H).setInputMode(start).setHour(19).setMinute(0).build()
          picker.showNow(activity.supportFragmentManager, "units")
          val root = picker.requireView() as ConstraintLayout
          MaterialTimeKeyboard(root).watch(activity.window.decorView)
          if (start == MaterialTimePicker.INPUT_MODE_CLOCK) {
            assertTrue(root.findViewById<View>(Material.id.material_timepicker_mode_button).performClick())
          }
        }
        runner.waitForIdleSync()
        scenario.onActivity {
          fun checkField(id: Int, initial: Int, replacement: String) {
            val group = picker.requireView().findViewById<View>(id)
            val label = group.findViewById<TextView>(Material.id.material_label).text.toString()
            val field = group.allViews.filterIsInstance<EditText>().single()
            if (!field.isShown) assertTrue(group.allViews.filterIsInstance<Chip>().single().performClick())
            assertTrue(field.isShown)
            assertTrue(label.isNotBlank())
            fun checkNode() {
              field.selectAll()
              val node = field.createAccessibilityNodeInfo()
              assertEquals(label, node.hintText.toString())
              assertEquals(field.text.toString(), node.text?.toString().orEmpty())
              assertTrue(node.isEditable)
              assertTrue(node.actionList.contains(AccessibilityNodeInfo.AccessibilityAction.ACTION_SET_TEXT))
              assertEquals(field.selectionStart, node.textSelectionStart)
              assertEquals(field.selectionEnd, node.textSelectionEnd)
            }
            assertEquals(initial, field.text.toString().toInt())
            checkNode()
            field.text.clear()
            checkNode()
            field.append(replacement)
            checkNode()
          }
          checkField(Material.id.material_hour_text_input, 19, "17")
          checkField(Material.id.material_minute_text_input, 0, "42")
          assertEquals(17, picker.hour)
          assertEquals(42, picker.minute)
          picker.dismissNow()
        }
      }
    }
  }

  @Test fun arabicTimeDigitsStayOnTheChipBaselineWhileEditing() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialTimePicker
      lateinit var field: EditText
      lateinit var chip: Chip
      scenario.onActivity { activity ->
        picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeDark)
          .setTimeFormat(TimeFormat.CLOCK_24H).setInputMode(MaterialTimePicker.INPUT_MODE_KEYBOARD)
          .setHour(19).setMinute(19).build()
        picker.showNow(activity.supportFragmentManager, "baseline")
        val root = picker.requireView() as ConstraintLayout
        field = root.findViewById<View>(Material.id.material_hour_text_input).allViews.filterIsInstance<EditText>().single()
        chip = root.findViewById<View>(Material.id.material_minute_text_input).allViews.filterIsInstance<Chip>().single()
        val arabic = LocaleList(Locale.forLanguageTag("ar-EG-u-nu-arab"))
        field.imeHintLocales = arabic
        field.textLocales = arabic
        chip.textLocales = arabic
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM) {
          field.setLocalePreferredLineHeightForMinimumUsed(true)
        }
        MaterialTimeKeyboard(root).watch(activity.window.decorView)
        field.setText("١٩")
        chip.text = "١٩"
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertTrue(field.isShown && chip.isShown)
        assertEquals("١٩", field.createAccessibilityNodeInfo().text.toString())
        assertEquals(chip.height, field.height)
        assertEquals(chip.baseline - chip.scrollY, field.baseline - field.scrollY)
        picker.dismissNow()
      }
    }
  }

  @Test fun asciiMinuteKeepsItsBaselineWhenTheHourUsesLocalDigits() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialTimePicker
      lateinit var minute: EditText
      lateinit var hour: Chip
      val arabic = LocaleList(Locale.forLanguageTag("ar-EG-u-nu-arab"))
      scenario.onActivity { activity ->
        picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeLight)
          .setTimeFormat(TimeFormat.CLOCK_24H).setInputMode(MaterialTimePicker.INPUT_MODE_KEYBOARD)
          .setHour(17).setMinute(0).build()
        picker.showNow(activity.supportFragmentManager, "mixed")
        val root = picker.requireView() as ConstraintLayout
        minute = root.findViewById<View>(Material.id.material_minute_text_input).allViews.filterIsInstance<EditText>().single()
        hour = root.findViewById<View>(Material.id.material_hour_text_input).allViews.filterIsInstance<Chip>().single()
        minute.imeHintLocales = arabic
        MaterialTimeKeyboard(root).watch(activity.window.decorView)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        val group = picker.requireView().findViewById<View>(Material.id.material_minute_text_input)
        assertTrue(group.allViews.filterIsInstance<Chip>().single().performClick())
        hour.textLocale = Locale.US
        hour.text = "17"
        minute.textLocale = Locale.US
        minute.selectAll()
        assertTrue(requireNotNull(minute.onCreateInputConnection(EditorInfo())).commitText("42", 1))
      }
      runner.waitForIdleSync()
      var latinBaseline = 0
      scenario.onActivity {
        assertTrue(minute.isShown && hour.isShown)
        assertEquals("42", minute.text.toString())
        latinBaseline = minute.baseline - minute.scrollY
        assertEquals(hour.baseline - hour.scrollY, latinBaseline)
        hour.textLocales = arabic
        hour.text = "١٧"
        minute.textLocales = arabic
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertEquals("١٧", hour.text.toString())
        assertEquals("42", minute.createAccessibilityNodeInfo().text.toString())
        assertEquals(latinBaseline, minute.baseline - minute.scrollY)
        assertEquals(42, picker.minute)
        minute.setText("٤٢")
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        assertEquals("٤٢", minute.text.toString())
        assertEquals(hour.baseline - hour.scrollY, minute.baseline - minute.scrollY)
        assertEquals(42, picker.minute)
        // A late cursor reveal can pan after the alignment pre-draw.
        val horizontal = minute.scrollX + 2
        minute.scrollTo(horizontal, minute.scrollY + 31)
        assertEquals(horizontal, minute.scrollX)
        assertEquals(hour.baseline - hour.scrollY, minute.baseline - minute.scrollY)
        assertEquals("٤٢", minute.text.toString())
        assertEquals(42, picker.minute)
        picker.dismissNow()
      }
    }
  }

  @Test fun arabicEditorsRequestNumbersAndAcceptLocalAndAsciiDigitsThroughTheIme() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeDark)
          .setTimeFormat(TimeFormat.CLOCK_24H).setInputMode(MaterialTimePicker.INPUT_MODE_KEYBOARD)
          .setHour(19).setMinute(25).build()
        picker.showNow(activity.supportFragmentManager, "digits")
        val root = picker.requireView() as ConstraintLayout
        val editor = root.findViewById<View>(Material.id.material_textinput_timepicker)
        val fields = editor.allViews.filterIsInstance<EditText>().toList()
        assertEquals(2, fields.size)
        val arabic = LocaleList(Locale.forLanguageTag("ar-EG-u-nu-arab"))
        for (field in fields) field.imeHintLocales = arabic
        MaterialTimeKeyboard(root).watch(activity.window.decorView)
        assertEquals(19, picker.hour)
        assertEquals(25, picker.minute)
        fun enter(field: EditText, digits: String, action: Int) {
          val info = EditorInfo()
          val connection = requireNotNull(field.onCreateInputConnection(info))
          assertEquals(InputType.TYPE_CLASS_NUMBER, info.inputType and InputType.TYPE_MASK_CLASS)
          assertEquals(action, info.imeOptions and EditorInfo.IME_MASK_ACTION)
          field.selectAll()
          assertTrue(connection.commitText(digits, 1))
          assertEquals(digits, field.text.toString())
        }
        val (hour, minute) = fields
        enter(hour, "٠٨", EditorInfo.IME_ACTION_NEXT)
        assertEquals(8, picker.hour)
        enter(hour, "21", EditorInfo.IME_ACTION_NEXT)
        assertEquals(21, picker.hour)
        hour.onEditorAction(EditorInfo.IME_ACTION_NEXT)
        assertEquals(View.VISIBLE, minute.visibility)
        enter(minute, "36", EditorInfo.IME_ACTION_DONE)
        assertEquals(36, picker.minute)
        enter(minute, "٥", EditorInfo.IME_ACTION_DONE)
        minute.append("٩")
        assertEquals(59, picker.minute)
        minute.append("4")
        assertEquals("٥٩", minute.text.toString())
        enter(minute, "6", EditorInfo.IME_ACTION_DONE)
        minute.append("0")
        assertEquals(6, picker.minute)
        picker.dismissNow()
      }
    }
  }

  @Test fun switchingFromCompactKeyboardRetainsOnlyBoundsThatFitTheDial() {
    // The Arabic tablet editor wraps to 1001 × 327 px above the keyboard.
    // Reusing that frame for a 768 px dial cuts off the inner hour ring.
    assertFalse(canRetainDialBounds(1001, 327, 768))
    assertFalse(canRetainDialBounds(327, 1001, 768))
    assertFalse(canRetainDialBounds(1001, 1001, 0))
    assertTrue(canRetainDialBounds(768, 768, 768))
    assertTrue(canRetainDialBounds(1424, 1041, 768))
  }

  @Test fun shortKeyboardPaneKeepsNativeActionsAndRestoresOriginalConstraints() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialTimePicker
      scenario.onActivity { activity ->
        picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeLight)
          .setTimeFormat(TimeFormat.CLOCK_24H).setInputMode(MaterialTimePicker.INPUT_MODE_KEYBOARD)
          .setHour(19).setMinute(25).build()
        picker.showNow(activity.supportFragmentManager, "typing")
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        val root = picker.requireView() as ConstraintLayout
        val views = listOf(Material.id.header_title, Material.id.material_textinput_timepicker,
          Material.id.material_timepicker_mode_button, Material.id.material_timepicker_cancel_button,
          Material.id.material_timepicker_ok_button).map { id -> root.findViewById<View>(id) }
        val original = views.associateWith { it.layoutParams }
        val density = root.resources.displayMetrics.density
        val width = (840 * density).toInt()
        val height = (180 * density).toInt()
        fun layout() {
          root.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.AT_MOST),
            View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED))
          root.layout(0, 0, root.measuredWidth, root.measuredHeight)
        }
        for (direction in listOf(View.LAYOUT_DIRECTION_LTR, View.LAYOUT_DIRECTION_RTL)) {
          root.layoutDirection = direction
          layout()
          val baseline = root.height
          val padding = Rect(root.paddingLeft, root.paddingTop, root.paddingRight, root.paddingBottom)
          val gap = (PlatformLayout.pickerGap * density).roundToInt()
          assertTrue("The keyboard would cover the original footer", baseline > height)
          val column = MaterialTimeKeyboard(root)
          column.fit(root.width, height)
          for (view in views) assertSame(original[view], view.layoutParams)
          column.fit(width, height)
          layout()
          val available = Rect(0, 0, width, height)
          val seen = mutableListOf<Rect>()
          assertTrue("Dialog must clear the keyboard, height was ${root.height}", root.height <= height)
          for (view in views) {
            val box = Rect().also { view.getHitRect(it) }
            assertTrue("Missing or obscured control $box", available.contains(box) && !box.isEmpty)
            assertTrue("Overlapping controls $seen and $box", seen.none { Rect.intersects(it, box) })
            seen.add(box)
          }
          assertEquals(2 * gap, seen.minOf { it.left })
          assertEquals(2 * gap, root.width - seen.maxOf { it.right })
          // Exercise the last few pixels of spare height while the IME is
          // already active, then grow the pane and restore the native frame.
          val tight = root.height - gap
          column.fit(width, tight)
          layout()
          assertTrue(root.height <= tight)
          for (view in views) {
            val box = Rect().also { view.getHitRect(it) }
            assertTrue("Obscured in a shallow pane $box", Rect(0, 0, root.width, tight).contains(box))
          }
          column.fit(width, height)
          layout()
          assertEquals(padding.top + gap, root.paddingTop)
          assertEquals(19, picker.hour)
          assertEquals(25, picker.minute)
          column.fit(width, baseline)
          layout()
          for (view in views) assertSame(original[view], view.layoutParams)
          assertEquals(baseline, root.height)
          assertEquals(padding, Rect(root.paddingLeft, root.paddingTop, root.paddingRight, root.paddingBottom))
        }
        picker.dismissNow()
      }
    }
  }
}
