package ui.thestral.presentation

import androidx.appcompat.app.AlertDialog

import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.os.Build
import android.text.Spanned
import android.text.TextPaint
import android.text.style.MetricAffectingSpan
import android.util.TypedValue
import android.view.ContextThemeWrapper
import android.view.KeyEvent
import android.view.LayoutInflater
import android.view.View
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.TextView
import androidx.fragment.app.DialogFragment
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.TouchTargetHelper
import com.google.android.material.R as Material
import com.google.android.material.button.MaterialButton
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

@RunWith(AndroidJUnit4::class)
class InputDialogThemeTest {
  @Suppress("DEPRECATION")
  @Test fun reactHitTestingStopsAtInputHostWhileNativeSegmentsScrollAndSelect() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(context)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val root = FrameLayout(context).apply { id = View.generateViewId() }
      val host = MaterialInputView(context, app).apply { id = View.generateViewId() }
      root.addView(host, 460, 160)
      val group = materialSegmentGroup(context).apply { layoutDirection = View.LAYOUT_DIRECTION_LTR }
      val strip = MaterialSegmentScroll(context, group)
      host.addView(strip, 460, 160)
      val buttons = listOf("All", "Food", "Ambience").map { label ->
        MaterialButton(context, null, Material.attr.materialButtonOutlinedStyle).apply {
          id = View.generateViewId()
          text = label
          group.addView(this, 320, 160)
        }
      }
      root.measure(View.MeasureSpec.makeMeasureSpec(460, View.MeasureSpec.EXACTLY),
        View.MeasureSpec.makeMeasureSpec(160, View.MeasureSpec.EXACTLY))
      root.layout(0, 0, 460, 160)
      for (button in buttons) {
        strip.scrollTo(button.left, 0)
        val x = button.left + button.width / 2f - strip.scrollX
        assertTrue(button.id > 0 && button.id != host.id)
        assertTrue(x in 0f..460f)
        assertEquals(host.id, TouchTargetHelper.findTargetTagForTouch(x, 80f, root))
        button.performClick()
        assertEquals(button.id, group.checkedButtonId)
      }
      assertTrue(strip.scrollX > 0)
    }
  }

  @Test fun attachedArabicSegmentsRevealTheSelectedLabelAfterParentLayout() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      val ready = CountDownLatch(1)
      lateinit var strip: MaterialSegmentScroll
      lateinit var selected: MaterialButton
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val group = materialSegmentGroup(context).apply { layoutDirection = View.LAYOUT_DIRECTION_RTL }
        for (label in listOf("الكل", "الطعام", "الأجواء")) {
          val button = MaterialButton(context, null, Material.attr.materialButtonOutlinedStyle).apply {
            id = View.generateViewId()
            text = label
          }
          group.addView(button, 320, 160)
        }
        selected = group.getChildAt(0) as MaterialButton
        group.check(selected.id)
        strip = MaterialSegmentScroll(context, group)
        strip.showSelection(0)
        val host = FrameLayout(context).apply {
          layoutDirection = View.LAYOUT_DIRECTION_RTL
          addView(strip, 460, 160)
          addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ ->
            // Restore an earlier offset during parent traversal, after child layout.
            strip.scrollTo(0, 0)
          }
        }
        activity.setContentView(host)
        strip.post { strip.postOnAnimation { strip.postOnAnimation { ready.countDown() } } }
      }
      assertTrue(ready.await(10, TimeUnit.SECONDS))
      scenario.onActivity {
        assertTrue(strip.group.width > strip.width)
        assertTrue(selected.left > strip.width)
        val visible = Rect()
        assertTrue(selected.getGlobalVisibleRect(visible))
        assertEquals(selected.width, visible.width())
      }
    }
  }

  @Test fun overflowingSegmentsRevealSelectionAndPreserveManualScroll() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      for (direction in listOf(View.LAYOUT_DIRECTION_LTR, View.LAYOUT_DIRECTION_RTL)) {
        val group = materialSegmentGroup(context).apply { layoutDirection = direction }
        val cells = listOf("الكل", "الطعام", "الأجواء").map { label ->
          MaterialButton(context, null, Material.attr.materialButtonOutlinedStyle).apply {
            id = View.generateViewId()
            text = label
            group.addView(this, 320, 160)
          }
        }
        val strip = MaterialSegmentScroll(context, group)
        fun place(width: Int) {
          strip.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
            View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED))
          strip.layout(0, 0, width, strip.measuredHeight)
        }
        fun assertVisible(index: Int) {
          val item = cells[index]
          assertTrue(item.width > 0)
          assertTrue(group.left + item.left >= strip.scrollX)
          assertTrue(group.left + item.right <= strip.scrollX + strip.width)
        }
        strip.showSelection(0)
        place(0)
        place(460)
        assertTrue(group.width > strip.width)
        assertVisible(0)
        strip.scrollTo(if (direction == View.LAYOUT_DIRECTION_RTL) 0 else group.width, 0)
        val manual = strip.scrollX
        strip.showSelection(0)
        strip.requestLayout()
        place(460)
        assertEquals(manual, strip.scrollX)
        strip.showSelection(2)
        strip.showSelection(1)
        place(460)
        assertVisible(1)
        place(340)
        assertVisible(1)
        strip.showSelection(2)
        place(340)
        assertVisible(2)
      }
    }
  }

  @Test fun adjoiningSegmentsShareOnlyTheMaterialStrokeAndKeepOneSelection() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      for (direction in listOf(View.LAYOUT_DIRECTION_LTR, View.LAYOUT_DIRECTION_RTL)) {
        val group = materialSegmentGroup(context).apply { layoutDirection = direction }
        val cells = listOf("All", "Food", "Ambience").map { label ->
          MaterialButton(context, null, Material.attr.materialButtonOutlinedStyle).apply {
            id = View.generateViewId()
            text = label
            group.addView(this)
          }
        }
        val free = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
        group.measure(free, free)
        group.layout(0, 0, group.measuredWidth, group.measuredHeight)
        cells.sortedBy { it.left }.zipWithNext().forEach { (first, second) ->
          val seam = minOf(first.strokeWidth, second.strokeWidth)
          assertTrue(seam > 0)
          assertEquals(seam, first.right - second.left)
        }
        group.check(cells[0].id)
        group.check(cells[1].id)
        assertEquals(listOf(cells[1].id), group.checkedButtonIds)
      }
    }
  }

  @Test fun systemRoleKeepsItsRequestedWeightAndScaledPoints() {
    val instrumentation = InstrumentationRegistry.getInstrumentation()
    instrumentation.runOnMainSync {
      val view = TextView(instrumentation.targetContext)
      val role = MaterialTypography().apply {
        family = "sans-serif"
        weight = "600"
        size = 15.0
        lineHeight = 18.75
      }
      role.applyTo(view)
      val expected = kotlin.math.ceil(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 15f, view.resources.displayMetrics))
      assertEquals(expected, view.textSize, 0.001f)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) assertEquals(600, view.typeface.weight)
    }
  }

  @Test fun wheelAndSelectedEditorUseTheSameRequestedFaceAndSize() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (dark in listOf(false, true)) {
        val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(dark))
        fun label(weight: String) = MaterialTypography().apply {
          family = "sans-serif"
          this.weight = weight
          size = 15.0
        }
        val wheel = MaterialWheel(context, label("600"), arrayOf("Dining", "Movies", "Events"))
        wheel.value = 1
        assertTrue(wheel.usesRole(label("600")))
        assertTrue(!wheel.usesRole(label("400")))
        val free = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
        wheel.measure(free, free)
        wheel.layout(0, 0, wheel.measuredWidth, wheel.measuredHeight)
        val editor = (0 until wheel.childCount).map { wheel.getChildAt(it) }.filterIsInstance<EditText>().single()
        val expected = kotlin.math.ceil(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 15f, context.resources.displayMetrics))
        assertEquals(expected, editor.textSize, 0.001f)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) assertEquals(600, editor.typeface.weight)

        // Read the framework's draw calls too. Changing only the visible editor
        // after inflation leaves the moving values in the original typeface.
        val values = mutableMapOf<String, Paint>()
        val bitmap = Bitmap.createBitmap(wheel.width, wheel.height, Bitmap.Config.ARGB_8888)
        wheel.draw(object : Canvas(bitmap) {
          override fun drawText(text: String, x: Float, y: Float, paint: Paint) {
            values[text] = Paint(paint)
            super.drawText(text, x, y, paint)
          }
        })
        bitmap.recycle()
        for (label in listOf("Dining", "Events")) {
          val paint = values.getValue(label)
          assertEquals(editor.typeface, paint.typeface)
          assertEquals(expected, paint.textSize, 0.001f)
        }
      }
    }
  }

  @Test fun enlargedArabicWheelRetainsTheRequestedTypeSizeAtEverySelection() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(true))
      val labels = arrayOf("مطاعم", "أفلام", "فعاليات")
      val role = MaterialTypography().apply {
        family = "sans-serif"
        weight = "600"
        size = 46.8
        lineHeight = 59.28
      }
      val wheel = MaterialWheel(context, role, labels).apply {
        layoutDirection = View.LAYOUT_DIRECTION_RTL
      }
      val editor = (0 until wheel.childCount).map { wheel.getChildAt(it) }.filterIsInstance<EditText>().single()
      val density = context.resources.displayMetrics.density
      val width = View.MeasureSpec.makeMeasureSpec((348 * density).toInt(), View.MeasureSpec.EXACTLY)
      val free = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
      val size = editor.textSize
      for ((i, label) in labels.withIndex()) {
        wheel.value = i
        wheel.measure(width, free)
        wheel.layout(0, 0, wheel.measuredWidth, wheel.measuredHeight)
        assertEquals(size, editor.textSize, 0f)
        val ink = Rect()
        editor.paint.getTextBounds(label, 0, label.length, ink)
        ink.offset(0, editor.top + editor.baseline)
        val requested = kotlin.math.ceil(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, role.size.toFloat(), context.resources.displayMetrics))
        assertEquals(requested, editor.textSize, 0f)
        assertEquals(label, editor.text.toString())
        assertTrue(ink.height() > 0)
      }
    }
  }

  @Test fun materialKeyboardStepsKeepTheirUnitsAndResumeAfterAFixedRange() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val changes = mutableListOf<Double>()
      val slider = MaterialRangeSlider(context) { changes.add(it.toDouble()) }.apply {
        layoutDirection = View.LAYOUT_DIRECTION_LTR
      }
      fun press(key: Int) {
        slider.onKeyDown(key, KeyEvent(KeyEvent.ACTION_DOWN, key))
        slider.onKeyUp(key, KeyEvent(KeyEvent.ACTION_UP, key))
      }
      val range = MaterialInputRange(0.0, 4e-7, 1e-7)
      slider.applyRange(range, 0.0, true)
      press(KeyEvent.KEYCODE_DPAD_RIGHT)
      press(KeyEvent.KEYCODE_DPAD_RIGHT)
      press(KeyEvent.KEYCODE_DPAD_LEFT)
      assertEquals(listOf(1e-7, 2e-7, 1e-7), changes)
      slider.applyRange(MaterialInputRange(1e-12, 1e-12, 1e-12), 1e-12, true)
      assertTrue(!slider.isEnabled)
      press(KeyEvent.KEYCODE_DPAD_RIGHT)
      assertEquals(3, changes.size)
      slider.applyRange(range, 0.0, true)
      assertEquals(0f, slider.value, 0f)
      press(KeyEvent.KEYCODE_DPAD_RIGHT)
      assertEquals(4, changes.size)
      assertEquals(1e-7, changes.last(), 0.0)
    }
  }


  @Test fun compactMenuKeepsTheMaterialWidthCapAndPaddingForLongAndShortWords() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val density = context.resources.displayMetrics.density
      val free = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
      for (direction in listOf(View.LAYOUT_DIRECTION_LTR, View.LAYOUT_DIRECTION_RTL)) {
        val menu = materialInputButton(context)
        val peer = MaterialButton(context, null, Material.attr.materialButtonOutlinedStyle)
        FrameLayout(context).apply { addView(menu); addView(peer) }
        for (label in listOf("Recommended", "Near me")) {
          for (button in listOf(menu, peer)) {
            button.layoutDirection = direction
            button.setTextSize(TypedValue.COMPLEX_UNIT_DIP, 47f)
            button.text = label
            button.measure(View.MeasureSpec.makeMeasureSpec((380 * density).toInt(), View.MeasureSpec.AT_MOST), free)
            button.layout(0, 0, button.measuredWidth, button.measuredHeight)
          }
          assertEquals(peer.maxWidth, menu.maxWidth)
          assertEquals(peer.paddingStart, menu.paddingStart)
          assertEquals(peer.paddingEnd, menu.paddingEnd)
          assertEquals(peer.height, menu.height)
          assertEquals(peer.width, menu.width)
          assertEquals(peer.layout.lineCount, menu.layout.lineCount)
          assertEquals(peer.layout.getEllipsisCount(0), menu.layout.getEllipsisCount(0))
          assertEquals(peer.icon, menu.icon)
        }
      }
    }
  }

  @Test fun choiceDialogRendersItsProvidedTitleRole() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val config = InputConfiguration().apply {
        label = "Sort"
        titleTypography = MaterialTypography().apply {
          size = 22.0
          family = "sans-serif"
          weight = "700"
        }
      }
      val dialog = createInputChoiceDialog(context, config) {}
      val title = dialog.findViewById<TextView>(androidx.appcompat.R.id.alertTitle)!!
      assertEquals("Sort", title.text)
      val expected = kotlin.math.ceil(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 22f, context.resources.displayMetrics))
      assertEquals(expected, title.textSize, 0.001f)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) assertEquals(700, title.typeface.weight)
      val cancel = dialog.getButton(AlertDialog.BUTTON_NEGATIVE)
      assertEquals(context.getString(android.R.string.cancel), cancel.text.toString())
      for (label in listOf(title.text, cancel.text)) {
        assertTrue(label !is Spanned || label.getSpans(0, label.length, MetricAffectingSpan::class.java).isEmpty())
      }
    }
  }

  @Test fun longDialogTitleWrapsAtItsRequestedSizeAfterMeasurement() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      val settings = Configuration(base.resources.configuration).apply { fontScale = 2f }
      val context = ContextThemeWrapper(base.createConfigurationContext(settings), inputDialogTheme(false))
      val config = InputConfiguration().apply {
        label = "Explore by category"
        titleTypography = MaterialTypography().apply { family = "sans-serif"; size = 22.0; weight = "700" }
      }
      val dialog = createInputChoiceDialog(context, config) {}
      val title = dialog.findViewById<TextView>(androidx.appcompat.R.id.alertTitle)!!
      val metrics = context.resources.displayMetrics
      val width = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, 170f, metrics).toInt()
      val expected = kotlin.math.ceil(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 22f, metrics))
      title.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
        View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED))
      title.layout(0, 0, title.measuredWidth, title.measuredHeight)
      assertTrue(title.lineCount > 1)
      assertEquals(config.label.length, title.layout.getLineEnd(title.lineCount - 1))
      assertEquals(0, title.layout.getEllipsisCount(title.lineCount - 1))
      assertEquals(expected, title.textSize, 0.001f)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) assertEquals(700, title.typeface.weight)
    }
  }

  @Test fun calendarTextEntryRetainsTheWholeFormattedDate() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (dark in listOf(false, true)) {
        val themed = ContextThemeWrapper(runner.targetContext, inputDialogTheme(dark))
        val date = LayoutInflater.from(themed).inflate(Material.layout.mtrl_picker_text_input_date, FrameLayout(themed), false)
        val input = date.findViewById<com.google.android.material.textfield.TextInputLayout>(Material.id.mtrl_picker_text_input_date).editText!!
        val formatted = "12/09/2026"
        input.setText(formatted)
        assertEquals(formatted, input.text.toString())
      }
    }
  }

  @Test fun calendarAndClockIgnoreAuthoredTypographyAndRetainMaterialTextAppearances() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      for (mode in listOf("date", "time")) {
        lateinit var picker: DialogFragment
        val ready = CountDownLatch(1)
        scenario.onActivity { activity ->
          val config = InputConfiguration().apply {
            this.mode = mode
            label = "موعد البدء"
            titleTypography = MaterialTypography().apply { family = "sans-serif"; size = 48.0; lineHeight = 56.0 }
            typography = MaterialTypography().apply { family = "sans-serif"; size = 40.0; lineHeight = 48.0 }
          }
          val themed = ContextThemeWrapper(activity, inputDialogTheme(false))
          showInputDate(activity.supportFragmentManager, themed, config, { picker = it }) {}
          activity.supportFragmentManager.executePendingTransactions()
          val root = picker.requireView()
          root.post { root.postOnAnimation { root.postOnAnimation { ready.countDown() } } }
        }
        assertTrue("The displayed picker must complete layout", ready.await(20, TimeUnit.SECONDS))
        scenario.onActivity {
          val root = picker.requireView()
          val date = mode == "date"
          val title = root.findViewById<TextView>(if (date) Material.id.mtrl_picker_title_text else Material.id.header_title)
          fun bounds(view: View): Rect = Rect().also { assertTrue(view.getGlobalVisibleRect(it)) }
          assertEquals("موعد البدء", title.text.toString())
          assertTrue(title.text !is android.text.Spanned || (title.text as android.text.Spanned)
            .getSpans(0, title.length(), android.text.style.MetricAffectingSpan::class.java).isEmpty())
          assertEquals(title.height, bounds(title).height())
          val reference = LayoutInflater.from(root.context).inflate(
            if (date) Material.layout.mtrl_picker_dialog else Material.layout.material_timepicker_dialog,
            FrameLayout(root.context), false)
          val stock = reference.findViewById<TextView>(title.id)
          assertEquals(stock.textSize, title.textSize, 0f)
          assertEquals(stock.typeface, title.typeface)
          val buttons = if (date) listOf(Material.id.cancel_button, Material.id.confirm_button) else listOf(Material.id.material_timepicker_cancel_button, Material.id.material_timepicker_ok_button)
          for (id in buttons) {
            val button = root.findViewById<TextView>(id)
            val peer = reference.findViewById<TextView>(id)
            assertEquals(peer.textSize, button.textSize, 0f)
            assertEquals(peer.typeface, button.typeface)
            for (state in listOf(intArrayOf(), intArrayOf(android.R.attr.state_enabled))) {
              assertEquals(peer.textColors.getColorForState(state, 0), button.textColors.getColorForState(state, 0))
            }
            assertTrue("The $mode label must remain visible", bounds(button).height() >= button.layout.height)
            assertEquals(0, button.layout.getEllipsisCount(0))
          }
          if (!date) {
            val switch = root.findViewById<View>(Material.id.material_timepicker_mode_button)
            assertTrue("The clock mode switch must leave its actions clear", buttons.none { Rect.intersects(bounds(switch), bounds(root.findViewById(it))) })
          }
          picker.dismissNow()
        }
      }
    }
  }

  @Test fun calendarAndClockInflateInAnAppCompatActivityInEachAppearance() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val app = ContextThemeWrapper(runner.targetContext, androidx.appcompat.R.style.Theme_AppCompat)
      for (dark in listOf(false, true)) {
        val themed = ContextThemeWrapper(app, inputDialogTheme(dark))
        val inflater = LayoutInflater.from(themed)
        val parent = FrameLayout(themed)
        val calendar = inflater.inflate(Material.layout.mtrl_picker_dialog, parent, false)
        assertNotNull(calendar.findViewById<View>(Material.id.mtrl_picker_header_toggle))
        val clock = inflater.inflate(Material.layout.material_timepicker_dialog, parent, false)
        assertNotNull(clock.findViewById<View>(Material.id.material_timepicker_view))
        val primary = themed.getColor(if (dark) Material.color.m3_sys_color_dark_primary else Material.color.m3_sys_color_light_primary)
        assertEquals(primary, calendar.findViewById<TextView>(Material.id.confirm_button).currentTextColor)
        assertEquals(primary, clock.findViewById<TextView>(Material.id.material_timepicker_ok_button).currentTextColor)
      }
    }
  }
}
