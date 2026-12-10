package ui.thestral.presentation

import android.content.res.Configuration
import android.graphics.Rect
import android.os.Build
import android.text.Spanned
import android.text.TextPaint
import android.text.style.MetricAffectingSpan
import android.util.TypedValue
import android.view.ContextThemeWrapper
import android.view.LayoutInflater
import android.view.View
import android.widget.FrameLayout
import android.widget.TextView
import androidx.fragment.app.DialogFragment
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.R as Material
import com.google.android.material.button.MaterialButton
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

@RunWith(AndroidJUnit4::class)
class InputDialogThemeTest {
  @Test fun adjoiningSegmentsHaveDisjointBoundsAndKeepOneSelection() {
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
          assertTrue(first.right <= second.left)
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


  @Test fun compactMenuEnlargesOnlyWhenAWordExceedsTheMaterialWidthCap() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val density = context.resources.displayMetrics.density
      val free = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
      for (direction in listOf(View.LAYOUT_DIRECTION_LTR, View.LAYOUT_DIRECTION_RTL)) {
        val menu = MaterialMenuButton(context).apply {
          layoutDirection = direction
          setIconResource(Material.drawable.mtrl_dropdown_arrow)
          iconGravity = MaterialButton.ICON_GRAVITY_TEXT_END
        }
        FrameLayout(context).addView(menu)
        val cap = menu.maxWidth
        val themedStart = menu.paddingStart
        val themedEnd = menu.paddingEnd
        menu.setTextSize(TypedValue.COMPLEX_UNIT_DIP, 47f)
        menu.text = "Recommended"
        menu.fitLabel()
        menu.measure(View.MeasureSpec.makeMeasureSpec((380 * density).toInt(), View.MeasureSpec.AT_MOST), free)
        menu.layout(0, 0, menu.measuredWidth, menu.measuredHeight)
        assertEquals(1, menu.layout.lineCount)
        assertEquals(0, menu.layout.getEllipsisCount(0))
        assertTrue(menu.measuredHeight >= 48 * density)
        assertTrue(menu.measuredWidth > cap)
        assertEquals(MaterialButton.ICON_GRAVITY_TEXT_END, menu.iconGravity)

        menu.text = "Near me"
        menu.fitLabel()
        assertEquals(cap, menu.maxWidth)
        assertEquals(themedStart, menu.paddingStart)
        assertEquals(themedEnd, menu.paddingEnd)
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
      val pickerTitle = config.titleTypography!!.attributed(context, config.label) as Spanned
      val paint = TextPaint()
      pickerTitle.getSpans(0, pickerTitle.length, MetricAffectingSpan::class.java).forEach { it.updateMeasureState(paint) }
      assertEquals(expected, paint.textSize, 0.001f)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) assertEquals(700, paint.typeface.weight)
      val action = MaterialTypography().apply { family = "sans-serif"; weight = "600"; size = 15.0 }
      val localized = context.getString(android.R.string.ok)
      val actionLabel = action.attributed(context, localized) as Spanned
      assertEquals(localized, actionLabel.toString())
      actionLabel.getSpans(0, actionLabel.length, MetricAffectingSpan::class.java).forEach { it.updateMeasureState(paint) }
      assertEquals(kotlin.math.ceil(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 15f, context.resources.displayMetrics)), paint.textSize, 0.001f)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) assertEquals(600, paint.typeface.weight)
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

  @Test fun enlargedCalendarAndClockKeepTheirTitlesAndActionsInsideTheDialog() {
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
          val next = root.findViewById<View>(if (date) Material.id.mtrl_picker_header_selection_text else Material.id.material_timepicker_view)
          fun bounds(view: View): Rect = Rect().also { assertTrue(view.getGlobalVisibleRect(it)) }
          val heading = bounds(title)
          assertTrue("The $mode heading must end before its content: $heading / ${bounds(next)}", heading.bottom <= bounds(next).top)
          val buttons = if (date) listOf(Material.id.cancel_button, Material.id.confirm_button) else listOf(Material.id.material_timepicker_cancel_button, Material.id.material_timepicker_ok_button)
          for (id in buttons) {
            val button = root.findViewById<TextView>(id)
            assertEquals("The entire $mode action must remain visible", button.height, bounds(button).height())
            assertTrue("The $mode action must contain the complete label", button.layout.height <= button.height - button.compoundPaddingTop - button.compoundPaddingBottom + 1)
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
