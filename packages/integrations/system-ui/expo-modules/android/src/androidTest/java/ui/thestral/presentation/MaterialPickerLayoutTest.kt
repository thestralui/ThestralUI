package ui.thestral.presentation

import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.text.Spanned
import android.text.style.LineHeightSpan
import android.view.ContextThemeWrapper
import android.view.KeyEvent
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeProvider
import android.view.inspector.WindowInspector
import android.widget.ArrayAdapter
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.GridView
import android.widget.LinearLayout
import android.widget.RadioGroup
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.core.graphics.ColorUtils
import androidx.core.view.ViewCompat
import androidx.core.view.allViews
import androidx.core.widget.TextViewCompat
import androidx.fragment.app.DialogFragment
import androidx.fragment.app.FragmentActivity
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.filters.SdkSuppress
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.google.android.material.R as Material
import com.google.android.material.button.MaterialButton
import com.google.android.material.button.MaterialButtonToggleGroup
import com.google.android.material.chip.Chip
import com.google.android.material.color.MaterialColors
import com.google.android.material.datepicker.MaterialDatePicker
import com.google.android.material.radiobutton.MaterialRadioButton
import com.google.android.material.timepicker.MaterialTimePicker
import com.google.android.material.timepicker.TimeFormat
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MaterialPickerLayoutTest {
  private fun View.place(width: Int) {
    measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED))
    layout(0, 0, width, measuredHeight)
  }

  @Test fun firstInlineMonthWaitsForItsWindowAndThenAcceptsADay() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: android.widget.DatePicker
      val changes = mutableListOf<Long>()
      val date = Calendar.getInstance().apply { clear(); set(2032, Calendar.MAY, 18, 14, 30) }
      scenario.onActivity { activity ->
        val context = activity.materialTheme(false)
        val config = InputConfiguration().apply {
          kind = "date"
          presentation = "inline"
          value = date.timeInMillis.toString()
        }
        val field = MaterialDateInput(context, config) { _, value -> changes.add(value.toLong()) }
        picker = field.getChildAt(0) as android.widget.DatePicker
        // Fabric can lay out a complete page before adding it to the window.
        val width = (360 * context.resources.displayMetrics.density).toInt()
        field.place(width)
        assertEquals(0, picker.width)
        activity.setContentView(FrameLayout(activity).apply { addView(field, width, ViewGroup.LayoutParams.WRAP_CONTENT) })
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity {
        assertTrue(picker.isShown && picker.width > 0 && picker.height > 0)
        assertEquals(18, picker.dayOfMonth)
        assertTrue(changes.isEmpty())
        picker.updateDate(2032, Calendar.MAY, 19)
        date.add(Calendar.DAY_OF_MONTH, 1)
        assertEquals(date.timeInMillis, changes.single())
      }
    }
  }

  @Test fun embeddedDatesUsePlatformCalendarAndSpinnersAndRetainLocalTime() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, Material.style.Theme_Material3_Light_NoActionBar)
      val date = Calendar.getInstance().apply { clear(); set(2032, Calendar.MAY, 18, 14, 30) }
      val changes = mutableListOf<Long>()
      val config = InputConfiguration().apply {
        kind = "date"
        value = date.timeInMillis.toString()
        mode = "datetime"
        presentation = "wheels"
      }
      val wheels = MaterialDateInput(context, config) { _, value -> changes.add(value.toLong()) }
      val day = wheels.getChildAt(0) as android.widget.DatePicker
      val clock = wheels.getChildAt(1) as android.widget.TimePicker
      assertTrue(day.allViews.any { it is android.widget.NumberPicker })
      assertTrue(clock.allViews.any { it is android.widget.NumberPicker })
      assertEquals(18, day.dayOfMonth)
      assertEquals(14, clock.hour)
      assertEquals(30, clock.minute)
      assertTrue(changes.isEmpty())
      clock.minute = 31
      date.set(Calendar.MINUTE, 31)
      assertEquals(date.timeInMillis, changes.single())
      wheels.update(config)
      assertEquals(30, clock.minute)
      assertEquals(1, changes.size)
      config.presentation = "inline"
      config.mode = "date"
      val inline = MaterialDateInput(context, config) { _, value -> changes.add(value.toLong()) }
      assertEquals(1, inline.childCount)
      val calendar = inline.getChildAt(0) as android.widget.DatePicker
      assertFalse(calendar.allViews.any { it is android.widget.NumberPicker })
      calendar.updateDate(2032, Calendar.MAY, 19)
      date.set(2032, Calendar.MAY, 19, 14, 30)
      assertEquals(date.timeInMillis, changes.last())
    }
  }

  @Suppress("DEPRECATION")
  @Test fun nativeChoicesAndTextFieldsOwnTheirIndicatorsAndInputViews() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, Material.style.Theme_Material3_Dark_NoActionBar)
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(context)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val host = MaterialInputView(context, app)
      val items = listOf("A", "B", "C").map { name -> InputChoice().apply { value = name; label = name } }
      host.applyConfig(InputConfiguration().apply {
        kind = "picker"
        presentation = "inline"
        inlineIndicator = "checkmark"
        options = items
        value = "B"
      })
      val list = host.getChildAt(0) as android.widget.ListView
      assertEquals(android.widget.ListView.CHOICE_MODE_SINGLE, list.choiceMode)
      assertEquals(1, list.checkedItemPosition)
      host.applyConfig(InputConfiguration().apply {
        kind = "segments"
        fullWidth = true
        options = items
        value = "C"
      })
      val row = host.getChildAt(0) as MaterialSegmentScroll
      val width = (400 * context.resources.displayMetrics.density).toInt()
      row.place(width)
      val strip = row.group
      assertEquals(width, row.width)
      assertEquals(width, strip.width)
      assertEquals(0, strip.spacing)
      assertTrue(strip.getChildAt(0).right > strip.getChildAt(1).left)
      assertEquals(strip.getChildAt(2).id, strip.checkedButtonId)
      for (hex in listOf("#e9b349", "#3a95d5")) {
        host.applyConfig(InputConfiguration().apply { kind = "color"; label = "Ink"; value = hex })
        val trigger = host.getChildAt(0) as MaterialButton
        trigger.place(width)
        assertEquals(hex, trigger.layout.text.toString())
        assertEquals("Ink, $hex", trigger.contentDescription)
      }
      val pages = MaterialPageTabs(context, app).apply { dark = true; count = 7; page = 2; update() }
      val tabs = pages.getChildAt(0) as com.google.android.material.tabs.TabLayout
      assertEquals(7, tabs.tabCount)
      assertEquals(2, tabs.selectedTabPosition)
      assertTrue((0 until tabs.tabCount).all { tabs.getTabAt(it)?.icon != null })
      val text = MaterialTextFieldView(context, app)
      text.applyConfig(TextFieldConfiguration().apply { value = "Morning"; dark = true })
      val layout = text.getChildAt(0) as com.google.android.material.textfield.TextInputLayout
      assertTrue(layout.editText is com.google.android.material.textfield.TextInputEditText)
      assertEquals("Morning", layout.editText?.text.toString())
    }
  }

  @Test fun checkedSegmentInkAndRippleMatchMaterialThroughPressAndRelease() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (dark in listOf(false, true)) {
        val context = ContextThemeWrapper(runner.targetContext,
          if (dark) Material.style.Theme_Material3_Dark_NoActionBar else Material.style.Theme_Material3_Light_NoActionBar)
        val group = materialSegmentGroup(context)
        val buttons = listOf("Menu", "Wheel").map { name ->
          materialSegmentButton(context).apply {
            id = View.generateViewId()
            text = name
            group.addView(this)
          }
        }
        group.check(buttons.first().id)
        val option = buttons.last()
        val ripple = requireNotNull(option.rippleColor)
        val incoming = ripple.getColorForState(intArrayOf(android.R.attr.state_pressed) + option.drawableState,
          ripple.defaultColor)
        assertTrue(Color.alpha(incoming) > 0)
        option.performClick()
        assertEquals(option.id, group.checkedButtonId)
        val native = MaterialButton(context, null, Material.attr.materialButtonOutlinedStyle)
        val stock = requireNotNull(native.rippleColor)
        for (state in listOf(android.R.attr.state_pressed, android.R.attr.state_focused, android.R.attr.state_hovered, 0)) {
          val states = intArrayOf(state) + option.drawableState
          assertEquals(stock.getColorForState(states, stock.defaultColor), ripple.getColorForState(states, ripple.defaultColor))
          assertEquals(native.textColors.getColorForState(states, Color.TRANSPARENT),
            option.textColors.getColorForState(states, Color.TRANSPARENT))
          assertEquals(requireNotNull(native.backgroundTintList).getColorForState(states, Color.TRANSPARENT),
            requireNotNull(option.backgroundTintList).getColorForState(states, Color.TRANSPARENT))
        }
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun fullWidthChoicesScrollWholeLabelsAndRevealTheControlledSelection() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val labels = listOf("Checked in", "Awaiting payment", "Needs attention", "Cancelled late")
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      for (scale in listOf(1f, 1.5f)) {
        val context = runner.targetContext.createConfigurationContext(Configuration().apply { fontScale = scale })
        val react: ReactApplicationContext = BridgeReactContext(context)
        val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
        val host = MaterialInputView(context, app)
        val width = (300 * context.resources.displayMetrics.density).toInt()
        for (type in listOf("segments", "multiSegments")) for (dir in listOf("rtl", "ltr")) {
          host.applyConfig(InputConfiguration().apply {
            kind = type
            fullWidth = true
            direction = dir
            options = listOf("Today", "Tomorrow").map { name -> InputChoice().apply { value = name; label = name } }
            value = if (type == "segments") "Tomorrow" else "[\"Tomorrow\"]"
          })
          val days = host.getChildAt(0)
          val dayGroup = days.allViews.filterIsInstance<MaterialButtonToggleGroup>().single()
          val today = dayGroup.getChildAt(0) as MaterialButton
          val tomorrow = dayGroup.getChildAt(1) as MaterialButton
          for (available in listOf(width * 2, width / 2, width * 2)) {
            days.place(available)
            assertEquals(0, today.layout.getEllipsisCount(0))
            assertEquals(0, tomorrow.layout.getEllipsisCount(0))
            assertTrue(tomorrow.isChecked)
            if (available > width) {
              assertEquals(available, dayGroup.width)
              assertEquals(0, days.scrollX)
              assertTrue(kotlin.math.abs(today.width - tomorrow.width) <= 1)
            } else {
              assertTrue(today.width < tomorrow.width)
              assertTrue(dayGroup.width > available)
              assertTrue(days.canScrollHorizontally(-1) || days.canScrollHorizontally(1))
              // Both labels fit the row, but Tomorrow cannot fit half of it.
              val medium = dayGroup.width + (tomorrow.width - today.width) / 2
              days.place(medium)
              assertEquals(medium, dayGroup.width)
              assertTrue(today.width < tomorrow.width)
              assertEquals(0, tomorrow.layout.getEllipsisCount(0))
            }
          }
          for (selected in listOf(3, 0)) {
            host.applyConfig(InputConfiguration().apply {
              kind = type
              fullWidth = true
              direction = dir
              options = labels.mapIndexed { i, name -> InputChoice().apply { value = i.toString(); label = name } }
              value = if (type == "segments") selected.toString() else "[\"$selected\"]"
            })
            val row = host.getChildAt(0)
            row.place(width)
            val group = row.allViews.filterIsInstance<MaterialButtonToggleGroup>().single()
            for (i in labels.indices) {
              val button = group.getChildAt(i) as MaterialButton
              assertEquals(labels[i], button.text.toString())
              assertEquals(labels[i], 0, button.layout.getEllipsisCount(0))
              assertEquals(i == selected, button.isChecked)
            }
            assertEquals(if (dir == "rtl") View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR, group.layoutDirection)
            assertTrue(group.width > width)
            assertTrue(row.canScrollHorizontally(-1) || row.canScrollHorizontally(1))
            val active = group.getChildAt(selected)
            assertTrue(group.left + active.left >= row.scrollX)
            assertTrue(group.left + active.right <= row.scrollX + row.width)
          }
        }
      }
    }
  }

  @Test fun nearFitKeepsEveryOutlineAndRestoresInsetsForRealOverflow() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, Material.style.Theme_Material3_Light_NoActionBar)
      for (direction in listOf(View.LAYOUT_DIRECTION_RTL, View.LAYOUT_DIRECTION_LTR)) {
        val group = materialSegmentGroup(context).apply { layoutDirection = direction }
        val buttons = listOf("مدمج", "مضمن", "عجلات").map { name ->
          materialSegmentButton(context).apply {
            id = View.generateViewId()
            text = name
            textSize = 32f
            group.addView(this)
          }
        }
        val strip = MaterialSegmentScroll(context, group)
        strip.showSelection(0)
        strip.place(4096)
        val natural = group.width
        val initialPadding = buttons.map { it.paddingStart to it.paddingEnd }
        repeat(3) {
          strip.place(natural - 3)
          assertTrue(group.left >= 0 && group.right <= strip.width)
          assertEquals(0, strip.scrollX)
          for (button in buttons) {
            assertTrue(button.width >= 48 * context.resources.displayMetrics.density)
            assertEquals(1, button.lineCount)
            assertEquals(0, button.layout.getEllipsisCount(0))
          }
          strip.place(natural / 2)
          assertEquals(natural, group.width)
          assertTrue(group.width > strip.width)
          assertEquals(initialPadding, buttons.map { it.paddingStart to it.paddingEnd })
          strip.place(natural)
          assertEquals(natural, group.width)
          assertEquals(0, strip.scrollX)
        }
      }
    }
  }

  @Test fun largeSegmentLabelsFitBeforeFocusWithoutChangingTheTypeOrTheSelection() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, Material.style.Theme_Material3_Light_NoActionBar)
      val density = context.resources.displayMetrics.density
      val names = listOf(listOf("قائمة", "عجلة", "مضمّن"), listOf("الكل", "الطعام", "الأجواء"))
      for (labels in names) {
        val group = materialSegmentGroup(context).apply { layoutDirection = View.LAYOUT_DIRECTION_RTL }
        val buttons = labels.map { name ->
          materialSegmentButton(context).apply {
            id = View.generateViewId()
            text = name
            textSize = 48f
            group.addView(this)
          }
        }
        val strip = MaterialSegmentScroll(context, group)
        group.check(buttons.first().id)
        strip.showSelection(0)
        strip.place(4096)
        val natural = group.width
        val insets = buttons.map { it.paddingStart to it.paddingEnd }
        val textSizes = buttons.map { it.textSize }
        // Recover 14 dp per side from Material's 24 dp default. Every
        // label has room to remain on one line, including the last option.
        val width = natural - 2 * buttons.size * (14 * density).toInt()
        repeat(2) {
          strip.place(width)
          assertEquals(0, strip.scrollX)
          assertEquals(width, group.right)
          assertTrue(group.left >= 0)
          assertEquals(buttons.first().id, group.checkedButtonId)
          assertEquals(textSizes, buttons.map { it.textSize })
          for (button in buttons) {
            assertTrue(button.width >= 48 * density)
            assertTrue(minOf(button.paddingStart, button.paddingEnd) >= (8 * density).toInt())
            assertEquals(1, button.lineCount)
            assertEquals(0, button.layout.getEllipsisCount(0))
          }
          // If even compact insets cannot fit, keep a scrollable control.
          strip.place(natural / 2)
          assertEquals(natural, group.width)
          assertEquals(insets, buttons.map { it.paddingStart to it.paddingEnd })
          assertTrue(strip.scrollX > 0)
          strip.place(natural)
          assertEquals(insets, buttons.map { it.paddingStart to it.paddingEnd })
        }
      }
    }
  }

  @Test fun threeLargeDatesShareTheInnerGapBeforeMakingTheLastLabelScroll() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, Material.style.Theme_Material3_Light_NoActionBar)
      val density = context.resources.displayMetrics.density
      for (direction in listOf(View.LAYOUT_DIRECTION_RTL, View.LAYOUT_DIRECTION_LTR)) {
        val group = materialSegmentGroup(context).apply { layoutDirection = direction }
        val buttons = listOf("مدمج", "مضمّن", "عجلات").map { label ->
          materialSegmentButton(context).apply {
            id = View.generateViewId()
            text = label
            textSize = 48f
            group.addView(this)
          }
        }
        val strip = MaterialSegmentScroll(context, group)
        strip.showSelection(0)
        group.check(buttons.first().id)
        strip.place(4096)
        val natural = group.width
        val initial = buttons.map { it.paddingStart to it.paddingEnd }
        // Each half of an interior seam can contribute to the 8 dp
        // separation. Keep full breathing room at the ends of the strip.
        val outer = (8 * density).toInt()
        val inner = (6 * density).toInt()
        val width = natural - initial.sumOf { it.first + it.second } + 2 * outer + 4 * inner
        repeat(2) {
          strip.place(width)
          assertTrue(group.left >= 0 && group.right <= width)
          assertEquals(0, strip.scrollX)
          assertEquals(buttons.first().id, group.checkedButtonId)
          assertTrue(buttons.first().paddingStart >= outer)
          assertTrue(buttons.last().paddingEnd >= outer)
          for ((first, second) in buttons.zipWithNext()) {
            assertTrue(first.paddingEnd + second.paddingStart >= outer)
          }
          for (button in buttons) {
            assertTrue(button.width >= 48 * density)
            assertEquals(1, button.lineCount)
            assertEquals(0, button.layout.getEllipsisCount(0))
          }
          strip.place(width / 2)
          assertTrue(group.width > strip.width)
          assertEquals(initial, buttons.map { it.paddingStart to it.paddingEnd })
          strip.place(natural)
          assertEquals(natural, group.width)
          assertEquals(initial, buttons.map { it.paddingStart to it.paddingEnd })
        }
      }
    }
  }

  @Test fun anOversizedPairWrapsInsideTheStripAndReturnsToNaturalWidthOnResize() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, Material.style.Theme_Material3_Light_NoActionBar)
      val density = context.resources.displayMetrics.density
      for (direction in listOf(View.LAYOUT_DIRECTION_RTL, View.LAYOUT_DIRECTION_LTR)) {
        val group = materialSegmentGroup(context).apply { layoutDirection = direction }
        val taps = mutableListOf<String>()
        val buttons = listOf("الأطباق المطلوبة", "عدد الضيوف").map { label ->
          materialSegmentButton(context).apply {
            id = View.generateViewId()
            text = label
            setOnClickListener { taps.add(label) }
            group.addView(this)
          }
        }
        val first = buttons.first()
        val cap = first.maxWidth
        val normal = first.textSize
        val insets = buttons.map { it.paddingStart to it.paddingEnd }
        // Exercise the real theme limit irrespective of the test device's font.
        val enlarged = first.textSize * cap / first.paint.measureText(first.text.toString())
        for (button in buttons) button.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, enlarged)
        val strip = MaterialSegmentScroll(context, group)
        group.check(first.id)
        strip.showSelection(0)
        repeat(2) {
          strip.place((380 * density).toInt())
          assertEquals(strip.width, group.width)
          assertEquals(0, strip.scrollX)
          assertTrue(first.lineCount > 1)
          assertEquals(buttons.first().height, buttons.last().height)
          for (button in buttons) {
            assertEquals(enlarged, button.textSize, 0.01f)
            assertTrue(button.width >= 48 * density)
            for (line in 0 until button.lineCount) assertEquals(0, button.layout.getEllipsisCount(line))
            assertEquals(button.text.length, button.layout.getLineEnd(button.lineCount - 1))
            assertTrue(button.performClick())
            assertEquals(button.text.toString(), taps.last())
            assertEquals(listOf(button.id), group.checkedButtonIds)
          }
          strip.place((1200 * density).toInt())
          assertTrue(first.width > cap)
          assertEquals(insets, buttons.map { it.paddingStart to it.paddingEnd })
          for (button in buttons) {
            assertEquals(1, button.lineCount)
            assertEquals(0, button.layout.getEllipsisCount(0))
          }
        }
        for (button in buttons) button.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, normal)
        strip.place((380 * density).toInt())
        assertEquals(cap, first.maxWidth)
        assertTrue(group.width < strip.width)
        assertEquals(buttons.last().id, group.checkedButtonId)
      }
    }
  }

  @Test fun adjacentWheelLabelsMatchTheNativeNumberPickerPixelForPixel() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (dark in listOf(false, true)) {
        val context = ContextThemeWrapper(runner.targetContext,
          if (dark) Material.style.Theme_Material3_Dark_NoActionBar else Material.style.Theme_Material3_Light_NoActionBar)
        val labels = arrayOf("Dining", "Movies", "Events")
        val wheel = MaterialWheel(context, null, labels)
        val stock = android.widget.NumberPicker(context).apply {
          maxValue = labels.lastIndex
          displayedValues = labels
        }
        val width = (300 * context.resources.displayMetrics.density).toInt()
        val surface = MaterialColors.getColor(wheel, Material.attr.colorSurface)
        fun render(picker: android.widget.NumberPicker): Bitmap {
          picker.value = 1
          picker.place(width)
          return Bitmap.createBitmap(picker.width, picker.height, Bitmap.Config.ARGB_8888).apply {
            eraseColor(surface)
            picker.draw(Canvas(this))
          }
        }
        val actual = render(wheel)
        val expected = render(stock)
        try {
          assertEquals(stock.verticalFadingEdgeLength, wheel.verticalFadingEdgeLength)
          assertEquals(stock.wrapSelectorWheel, wheel.wrapSelectorWheel)
          assertTrue("Stock wheel pixels, dark=$dark", expected.sameAs(actual))
        } finally {
          expected.recycle()
          actual.recycle()
        }
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun disabledInputsRefreshReaderChildrenAfterBindingInEachDirection() {
    val runner = InstrumentationRegistry.getInstrumentation()
    checkNotNull(runner.uiAutomation.serviceInfo)
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      runner.waitForIdleSync()
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val provider = object : ModulesProvider {
          override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
        }
        // An attached Expo view posts size callbacks after these bindings.
        // Give it a themed React host with no JavaScript modules.
        val react: ReactApplicationContext = object : BridgeReactContext(context) {
          override fun isBridgeless() = true
          override fun getNativeModules() = emptyList<com.facebook.react.bridge.NativeModule>()
        }
        val themed = com.facebook.react.uimanager.ThemedReactContext(react, context, null, 1)
        val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
        val pane = FrameLayout(context)
        activity.setContentView(pane)
        for (type in listOf("slider", "stepper", "color")) {
          val host = MaterialInputView(themed, app)
          fun bind(off: Boolean) = host.applyConfig(InputConfiguration().apply {
            kind = type
            label = "Field"
            value = if (type == "color") "#336699" else "2"
            disabled = off
          })
          bind(false)
          pane.addView(host)
          val states = mutableListOf<Boolean>()
          host.accessibilityDelegate = object : View.AccessibilityDelegate() {
            override fun sendAccessibilityEventUnchecked(host: View, event: AccessibilityEvent) {
              if (event.eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED &&
                event.contentChangeTypes == AccessibilityEvent.CONTENT_CHANGE_TYPE_SUBTREE) {
                val field = (host as ViewGroup).getChildAt(0)
                states.add(when (field) {
                  is MaterialRangeSlider -> requireNotNull(field.accessibilityNodeProvider?.createAccessibilityNodeInfo(0)).isEnabled
                  is LinearLayout -> field.getChildAt(2).isEnabled
                  else -> field.isEnabled
                })
              }
              super.sendAccessibilityEventUnchecked(host, event)
            }
          }
          bind(true)
          bind(true)
          bind(false)
          assertEquals(type, listOf(false, true), states)
          pane.removeView(host)
        }
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test @SdkSuppress(minSdkVersion = 29)
  fun queuedFieldClicksCannotOpenAnEditorAfterEditingIsDisabled() {
    val opened = mutableListOf<String>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      for (type in listOf("picker", "color")) {
        for (eventSource in listOf("touch", "reader")) for (disable in listOf(true, false)) {
          val ready = CountDownLatch(1)
          scenario.onActivity { activity ->
            val context = ContextThemeWrapper(activity, inputDialogTheme(false))
            val provider = object : ModulesProvider {
              override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
            }
            val react: ReactApplicationContext = object : BridgeReactContext(context) {
              override fun isBridgeless() = true
              override fun getNativeModules() = emptyList<com.facebook.react.bridge.NativeModule>()
            }
            val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
            val themed = com.facebook.react.uimanager.ThemedReactContext(react, context, null, 1)
            val host = MaterialInputView(themed, app)
            fun bind(off: Boolean) = host.applyConfig(InputConfiguration().apply {
              kind = type
              label = "Field"
              value = if (type == "color") "#336699" else "one"
              if (type == "picker") options = listOf(InputChoice().apply { label = "One"; value = "one" })
              disabled = off
            })
            bind(false)
            val pane = object : FrameLayout(activity) {
              // Fabric normally places the host. Lay out the real trigger
              // directly without sending a size event to a JS runtime.
              override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) = Unit
            }
            activity.setContentView(pane)
            pane.addView(host)
            val button = host.getChildAt(0) as MaterialButton
            button.place(560)
            val windows = WindowInspector.getGlobalWindowViews().toSet()
            if (eventSource == "touch") {
              val time = android.os.SystemClock.uptimeMillis()
              for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP)) {
                val event = MotionEvent.obtain(time, time, action, 100f, 60f, 0)
                try { assertTrue(button.dispatchTouchEvent(event)) } finally { event.recycle() }
              }
            } else {
              // A service can request the previously advertised action
              // just as the controlled form changes its editing state.
              assertTrue(button.createAccessibilityNodeInfo().actionList.contains(
                AccessibilityNodeInfo.AccessibilityAction.ACTION_CLICK))
              host.post { button.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null) }
            }
            // Android posts performClick from UP. Reconcile editing before
            // the posted callback reaches the Material button.
            if (disable) bind(true)
            host.post {
              if (WindowInspector.getGlobalWindowViews().any { it !in windows }) {
                opened.add(if (disable) "$type $eventSource disabled" else "$type $eventSource active")
              }
              bind(true)
              pane.removeView(host)
              ready.countDown()
            }
          }
          assertTrue(ready.await(5, TimeUnit.SECONDS))
        }
      }
    }
    assertEquals(listOf("picker touch active", "picker reader active", "color touch active", "color reader active"), opened)
  }

  @Suppress("DEPRECATION")
  @Test @SdkSuppress(minSdkVersion = 29)
  fun replacedFieldActionsCannotOpenAnEditorForTheNewControl() {
    val opened = mutableListOf<String>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val provider = object : ModulesProvider {
          override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
        }
        val react: ReactApplicationContext = object : BridgeReactContext(context) {
          override fun isBridgeless() = true
          override fun getNativeModules() = emptyList<com.facebook.react.bridge.NativeModule>()
        }
        val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
        val themed = com.facebook.react.uimanager.ThemedReactContext(react, context, null, 1)
        val host = MaterialInputView(themed, app)
        activity.setContentView(host)
        for (type in listOf("picker", "color")) {
          fun bind(id: String, off: Boolean = false): View {
            host.applyConfig(InputConfiguration().apply {
              kind = type
              label = id
              testID = id
              value = if (type == "color") "#336699" else "one"
              if (type == "picker") options = listOf(InputChoice().apply { label = "One"; value = "one" })
              disabled = off
            })
            return host.getChildAt(0).also { it.place(560) }
          }
          val previous = bind("previous")
          assertTrue(previous.createAccessibilityNodeInfo().actionList.contains(
            AccessibilityNodeInfo.AccessibilityAction.ACTION_CLICK))
          val current = bind("current")
          assertFalse(previous.isAttachedToWindow)
          assertTrue(current.isAttachedToWindow)
          // Deliver the previously advertised activation after a field swap.
          // Also exercise a retained native click without a reader delegate.
          for (source in listOf("reader", "click", "current")) {
            val windows = WindowInspector.getGlobalWindowViews().toSet()
            when (source) {
              "reader" -> previous.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null)
              "click" -> previous.performClick()
              else -> assertTrue(current.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null))
            }
            if (WindowInspector.getGlobalWindowViews().any { it !in windows }) opened.add("$type $source")
            // Close even an incorrectly opened editor before the next action.
            bind("current", true)
            assertSame(current, bind("current"))
          }
        }
        activity.setContentView(View(activity))
      }
    }
    assertEquals(listOf("picker current", "color current"), opened)
  }

  @Suppress("DEPRECATION")
  @Test fun replacedChoicesCannotSendAnEditForTheNewFieldOrConsumeItsFirstAction() {
    val edits = mutableListOf<String>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val provider = object : ModulesProvider {
          override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
        }
        // Expo looks up its event bridge synchronously. Observe dispatch
        // during each click without starting a JavaScript runtime.
        var dispatches = 0
        val react: ReactApplicationContext = object : BridgeReactContext(context) {
          override fun isBridgeless() = true
          override fun getNativeModules(): List<com.facebook.react.bridge.NativeModule> {
            dispatches++
            return emptyList()
          }
        }
        val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
        val themed = com.facebook.react.uimanager.ThemedReactContext(react, context, null, 1)
        val host = MaterialInputView(themed, app)
        activity.setContentView(host)
        for (type in listOf("picker", "segments", "toggle", "slider")) {
          fun bind(id: String): View {
            host.applyConfig(InputConfiguration().apply {
              kind = type
              label = id
              testID = id
              presentation = "inline"
              value = if (type == "slider") "0.0" else "false"
              if (type == "slider") step = 1.0
              if (type == "picker" || type == "segments") options = listOf("false", "true").map { choice ->
                InputChoice().apply { label = choice; value = choice }
              }
            })
            return when (val field = host.getChildAt(0)) {
              is MaterialSegmentScroll -> field.group.getChildAt(1)
              is RadioGroup -> field.getChildAt(1)
              else -> field
            }
          }
          val previous = bind("previous")
          val current = bind("current")
          assertFalse(previous.isAttachedToWindow)
          assertTrue(current.isAttachedToWindow)
          // The two fields have the same choices. A stale edit would
          // also make the real edit look like a duplicate.
          for ((source, target) in listOf("previous" to previous, "current" to current)) {
            val before = dispatches
            if (target is MaterialRangeSlider) {
              val key = KeyEvent.KEYCODE_DPAD_RIGHT
              target.onKeyDown(key, KeyEvent(KeyEvent.ACTION_DOWN, key))
              target.onKeyUp(key, KeyEvent(KeyEvent.ACTION_UP, key))
            } else target.performClick()
            if (dispatches != before) edits.add("$type $source")
          }
        }
        activity.setContentView(View(activity))
      }
    }
    assertEquals(listOf("picker current", "segments current", "toggle current", "slider current"), edits)
  }

  @Suppress("DEPRECATION")
  @Test fun readerFocusDoesNotMoveTheViewportWithoutAShowOnScreenRequest() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(context)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val host = MaterialInputView(context, app)
      val requests = mutableListOf<Rect>()
      val pane = object : FrameLayout(context) {
        override fun requestChildRectangleOnScreen(child: View, rectangle: Rect, immediate: Boolean): Boolean {
          assertTrue(immediate)
          requests.add(Rect(rectangle))
          return true
        }
      }
      pane.addView(host)
      for (type in listOf("picker", "date", "color", "stepper")) {
        host.applyConfig(InputConfiguration().apply {
          kind = type
          label = "Field"
          value = when (type) {
            "color" -> "#336699"
            "date" -> System.currentTimeMillis().toString()
            else -> "2"
          }
          options = listOf(InputChoice().apply { label = "Option"; value = "2" })
        })
        val row = host.getChildAt(0)
        val actions = if (row is LinearLayout) listOf(row.getChildAt(0), row.getChildAt(2)) else listOf(row)
        for (action in actions) {
          action.layout(0, 0, 210, 126)
          requests.clear()
          action.sendAccessibilityEvent(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
          assertEquals(type, emptyList<Rect>(), requests)
          action.sendAccessibilityEvent(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
          assertEquals(0, requests.size)
          assertTrue(action.requestRectangleOnScreen(Rect(0, 0, 210, 126), true))
          assertEquals(type, listOf(Rect(0, 0, 210, 126)), requests)
        }
      }
    }
  }

  @Test fun iconTargetsStaySquareWhileTheStepperValueScalesIndependently() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(context)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val host = MaterialInputView(context, app)
      val target = Math.round(48 * context.resources.displayMetrics.density)
      for (dir in listOf("ltr", "rtl")) {
        for (visible in listOf(false, true, false)) {
          host.applyConfig(InputConfiguration().apply {
            kind = "stepper"
            direction = dir
            label = "Guests"
            value = "11"
            showValue = visible
            typography = MaterialTypography().apply { family = "sans-serif"; size = 58.0 }
          })
          val row = host.getChildAt(0) as LinearLayout
          row.place(5 * target)
          val value = row.getChildAt(1) as TextView
          for (index in listOf(0, 2)) {
            val action = row.getChildAt(index) as MaterialButton
            assertEquals(target, action.width)
            assertEquals(target, action.height)
            assertTrue(action.icon != null)
            assertTrue(kotlin.math.abs(2 * action.top + action.height - row.height) <= 1)
          }
          if (visible) {
            assertEquals(java.text.NumberFormat.getInstance(row.resources.configuration.locales[0]).format(11),
              value.text.toString())
            assertTrue(value.height > target)
            assertEquals(value.height, row.height)
          } else {
            assertEquals(View.GONE, value.visibility)
            assertEquals(target, row.height)
          }
        }
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun stepperActionsExposeTheCommittedLocalizedValueEvenWhenItsLabelIsExternal() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      for (locale in listOf(Locale.US, Locale.forLanguageTag("ar-EG"))) {
        val settings = Configuration(base.resources.configuration).apply { setLocale(locale) }
        val context = ContextThemeWrapper(base.createConfigurationContext(settings), inputDialogTheme(false))
        val react: ReactApplicationContext = BridgeReactContext(context)
        val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
        val host = MaterialInputView(context, app)
        for ((revision, guests) in listOf(2, 11, 12, 1).withIndex()) {
          host.applyConfig(InputConfiguration().apply {
            kind = "stepper"
            label = "Guests"
            value = guests.toString()
            min = 1.0
            max = 12.0
            this.revision = revision
            showValue = guests == 12
          })
          val row = host.getChildAt(0) as LinearLayout
          val expected = java.text.NumberFormat.getInstance(locale).format(guests)
          val dec = row.getChildAt(0)
          val inc = row.getChildAt(2)
          for (action in listOf(dec, inc)) {
            assertEquals(expected, ViewCompat.getStateDescription(action))
          }
          val arabic = locale.language == "ar"
          assertEquals(if (arabic) "تقليل Guests" else "Decrease Guests", dec.contentDescription)
          assertEquals(if (arabic) "زيادة Guests" else "Increase Guests", inc.contentDescription)
          assertEquals(guests > 1, dec.isEnabled)
          assertEquals(guests < 12, inc.isEnabled)
          assertEquals(expected, (row.getChildAt(1) as TextView).text.toString())
        }
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun pairedInlineChoicesKeepOneSelectionAndAdaptToWidthAndDirection() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(context)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val host = MaterialInputView(context, app)
      val density = context.resources.displayMetrics.density
      val wide = (480 * density).toInt()
      val narrow = (92 * density).toInt()
      for (rtl in listOf(false, true)) {
        val labels = if (rtl) listOf("مطاعم", "أفلام", "رياضة") else listOf("Dining", "Films", "Play")
        host.applyConfig(InputConfiguration().apply {
          kind = "picker"
          presentation = "inline"
          androidInlineColumns = 2
          direction = if (rtl) "rtl" else "ltr"
          options = labels.map { name -> InputChoice().apply { value = name; label = name } }
          value = labels.last()
        })
        val group = host.getChildAt(0) as RadioGroup
        group.layoutDirection = if (rtl) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
        val first = group.getChildAt(0) as TextView
        val second = group.getChildAt(1)
        val last = group.getChildAt(2)
        fun verifyRows() {
          group.place(wide)
          assertEquals(first.top, second.top)
          assertEquals(rtl, first.left > second.left)
          assertEquals(first.left, last.left)
          assertTrue(last.top >= first.top + first.height)
          assertTrue(first.height >= (48 * density).toInt())
          assertEquals(last.id, group.checkedRadioButtonId)
          val grid = group.createAccessibilityNodeInfo().collectionInfo!!
          assertEquals(2, grid.rowCount)
          assertEquals(2, grid.columnCount)
          val item = last.createAccessibilityNodeInfo().collectionItemInfo!!
          assertEquals(1, item.rowIndex)
          assertEquals(0, item.columnIndex)
          assertTrue(item.isSelected)
        }
        verifyRows()
        group.place(narrow)
        assertEquals(narrow, first.width)
        assertTrue(first.top < second.top)
        verifyRows()
        first.text = labels.first().repeat(32)
        group.place(wide)
        assertEquals(wide, first.width)
        assertTrue(first.top < second.top)
        assertEquals(last.id, group.checkedRadioButtonId)
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun inlineRadioTargetsLeaveRoomForArabicMarksBeyondTheFinalAdvance() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(true))
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(context)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val host = MaterialInputView(context, app)
      val labels = listOf("الأعلى تقييماً", "الأقرب أولاً")
      host.applyConfig(InputConfiguration().apply {
        kind = "picker"
        presentation = "inline"
        direction = "rtl"
        options = labels.map { name -> InputChoice().apply { value = name; label = name } }
        value = labels.first()
        typography = MaterialTypography().apply { family = "sans-serif"; size = 30.0; weight = "900" }
      })
      val group = host.getChildAt(0) as RadioGroup
      group.layoutDirection = View.LAYOUT_DIRECTION_RTL
      val width = (460 * context.resources.displayMetrics.density).toInt()
      group.place(width)
      for (i in labels.indices) {
        val row = group.getChildAt(i) as TextView
        assertEquals(width, row.width)
        assertEquals(1, row.lineCount)
        assertTrue(row.layout.getLineLeft(0) > row.textSize)
        assertTrue(row.isClickable)
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun inlineRadioKeepsMaterialTextPaddingWhenTypeChanges() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(true))
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(context)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val host = MaterialInputView(context, app)
      val choices = listOf("أكبر خصم", "الأقرب أولاً").map { name ->
        InputChoice().apply { label = name; value = name }
      }
      val density = context.resources.displayMetrics.density
      for (columns in listOf(1, 2)) {
        var initialHeight = 0
        for (sp in listOf(14.0, 40.0, 14.0)) {
          host.applyConfig(InputConfiguration().apply {
            kind = "picker"
            presentation = "inline"
            direction = "rtl"
            androidInlineColumns = columns
            options = choices
            value = choices.last().value
            typography = MaterialTypography().apply { family = "sans-serif"; size = sp; weight = "900" }
          })
          val group = host.getChildAt(0) as RadioGroup
          group.place((960 * density).toInt())
          for (index in choices.indices) {
            val radio = group.getChildAt(index) as TextView
            assertTrue(radio.height >= (48 * density).toInt())
            val peer = MaterialRadioButton(radio.context).apply {
              text = radio.text
              typeface = radio.typeface
              setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, radio.textSize)
              minHeight = radio.minHeight
              place(radio.width)
            }
            assertEquals(peer.totalPaddingTop, radio.totalPaddingTop)
            assertEquals(peer.totalPaddingBottom, radio.totalPaddingBottom)
            assertEquals(index == choices.lastIndex, radio.isSelected)
          }
          if (initialHeight == 0) initialHeight = group.height
          else if (sp == 14.0) assertEquals(initialHeight, group.height)
          else assertTrue(group.height > initialHeight)
        }
      }
    }
  }

  @Test fun inlineRadioRetainsNativeLeadingForDiacritics() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      for (label in listOf("الأقرب أولاً", "أكبر خصم", "مصر مصر")) {
        val option = MaterialInlineOption(context, label)
        val native = MaterialRadioButton(context).apply { text = label }
        for (button in listOf(option, native)) {
          button.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, 76f)
          button.place(1200)
        }
        val text = option.text
        assertTrue(text !is Spanned || text.getSpans(0, label.length, LineHeightSpan::class.java).isEmpty())
        assertEquals(native.baseline, option.baseline)
        assertEquals(native.layout.getLineAscent(0), option.layout.getLineAscent(0))
        assertEquals(native.layout.getLineDescent(0), option.layout.getLineDescent(0))
        assertEquals(native.layout.height, option.layout.height)
      }
    }
  }

  @Test fun inlineRadioMatchesNativeLeadingAndWrappedLinesOnResize() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val density = context.resources.displayMetrics.density
      val label = "مصر مصر"
      val option = MaterialInlineOption(context, label).apply {
        minHeight = (48 * density).toInt()
        textSize = 64f
      }
      val reference = MaterialRadioButton(context).apply {
        text = label
        setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, option.textSize)
      }
      val wide = (720 * density).toInt()
      val narrow = option.compoundPaddingLeft + option.compoundPaddingRight +
        kotlin.math.ceil(option.paint.measureText("مصر ")).toInt()
      for (width in listOf(wide, narrow, wide)) {
        option.place(width)
        reference.place(width)
        assertEquals(reference.lineCount, option.lineCount)
        assertTrue(option.height >= (48 * density).toInt())
        assertEquals(reference.totalPaddingTop, option.totalPaddingTop)
        assertEquals(reference.totalPaddingBottom, option.totalPaddingBottom)
        if (width == wide) {
          assertEquals(1, option.lineCount)
          assertEquals(reference.height, option.height)
          assertEquals(reference.baseline, option.baseline)
        } else {
          assertTrue(option.lineCount > 1)
          assertEquals(reference.layout.height, option.layout.height)
        }
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun resettingAControlledSelectionClearsTheGroupAndAllReaderChildren() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(context)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val host = MaterialInputView(context, app)
      val choices = listOf("مطاعم", "أفلام").map { name -> InputChoice().apply { label = name; value = name } }
      for (type in listOf("segments", "picker")) {
        for (selected in listOf(0, -1, 1, -1, 0)) {
          host.applyConfig(InputConfiguration().apply {
            kind = type
            direction = "rtl"
            presentation = "inline"
            options = choices
            disabled = selected < 0
            value = choices.getOrNull(selected)?.value.orEmpty()
          })
          val field = host.getChildAt(0)
          val group = if (field is MaterialSegmentScroll) field.group else field as RadioGroup
          val checked = if (group is MaterialButtonToggleGroup) group.checkedButtonId
            else (group as RadioGroup).checkedRadioButtonId
          assertEquals(if (selected < 0) View.NO_ID else group.getChildAt(selected).id, checked)
          for (index in choices.indices) {
            val node = group.getChildAt(index).createAccessibilityNodeInfo()
            assertEquals(index == selected, node.isChecked)
            assertEquals(index == selected, node.isSelected)
          }
        }
      }
    }
  }

  @Test fun wheelEditorExposesNativeActionsAndTheCommittedChoice() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var wheel: MaterialWheel
      lateinit var editor: EditText
      val advanced = CountDownLatch(1)
      val labels = arrayOf("مطاعم", "أفلام", "رياضة")
      val forward = AccessibilityNodeInfo.ACTION_SCROLL_FORWARD
      val backward = AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        wheel = MaterialWheel(context, null, labels)
        wheel.contentDescription = "الفئة"
        wheel.setOnValueChangedListener { _, _, value -> if (value == 1) advanced.countDown() }
        activity.setContentView(wheel)
        editor = wheel.allViews.filterIsInstance<EditText>().single()
      }
      runner.waitForIdleSync()
      fun checkChoice(index: Int) {
        val provider = requireNotNull(wheel.accessibilityNodeProvider)
        val nodes = provider.findAccessibilityNodeInfosByText(labels[index], AccessibilityNodeProvider.HOST_VIEW_ID)
        val active = requireNotNull(nodes?.firstOrNull { it.text?.toString() == labels[index] })
        assertEquals(wheel.contentDescription, active.hintText)
        assertEquals(wheel.isEnabled, active.isScrollable)
        fun label(action: Int) = active.actionList.firstOrNull { it.id == action }?.label
        assertEquals(if (wheel.isEnabled) labels.getOrNull(index - 1) else null, label(backward))
        assertEquals(if (wheel.isEnabled) labels.getOrNull(index + 1) else null, label(forward))
      }
      scenario.onActivity {
        checkChoice(0)
        assertFalse(editor.performAccessibilityAction(backward, null))
        assertTrue(editor.performAccessibilityAction(forward, null))
      }
      assertTrue("The native wheel must commit the next choice", advanced.await(5, TimeUnit.SECONDS))
      scenario.onActivity {
        checkChoice(1)
        wheel.value = 2
        checkChoice(2)
        assertFalse(editor.performAccessibilityAction(forward, null))
        wheel.isEnabled = false
        checkChoice(2)
        assertFalse(editor.performAccessibilityAction(backward, null))
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun emptyWheelUsesTheLocalizedLabelAndRecoversWhenChoicesArrive() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(context)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val host = MaterialInputView(context, app)
      fun check(title: String, choices: List<String>, expected: String) {
        host.applyConfig(InputConfiguration().apply {
          kind = "picker"
          presentation = "wheel"
          label = title
          options = choices.map { name -> InputChoice().apply { label = name; value = name } }
          value = choices.lastOrNull().orEmpty()
        })
        val wheel = host.getChildAt(0) as MaterialWheel
        val editor = (0 until wheel.childCount).map { wheel.getChildAt(it) }.filterIsInstance<EditText>().single()
        assertEquals(choices.isNotEmpty(), wheel.isEnabled)
        assertEquals(expected, editor.text.toString())
      }
      check("Category", emptyList(), "Category")
      check("الفئة", emptyList(), "الفئة")
      check("الفئة", listOf("مطاعم", "أفلام"), "أفلام")
      val options = listOf("Day", "Night").map { item -> InputChoice().apply { value = item; label = item } }
      for (value in listOf("Night", "missing", "Night")) {
        host.applyConfig(InputConfiguration().apply {
          kind = "picker"; presentation = "wheel"; this.options = options; this.value = value
        })
        assertEquals(if (value == "Night") 1 else 0, (host.getChildAt(0) as MaterialWheel).value)
      }
      check("Category", emptyList(), "Category")
    }
  }

  @Test fun readingEdgeFollowsDirectionAndResizingDoesNotHideTheSelection() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val group = materialSegmentGroup(context)
      for (name in listOf("الكل", "الطعام", "الأجواء")) {
        group.addView(MaterialButton(context, null, Material.attr.materialButtonOutlinedStyle).apply {
          id = View.generateViewId()
          text = name
        }, 320, 160)
      }
      val strip = MaterialSegmentScroll(context, group)
      strip.setPadding(13, 0, 17, 0)
      strip.showSelection(0)
      val first = group.getChildAt(0)
      for (direction in listOf(View.LAYOUT_DIRECTION_RTL, View.LAYOUT_DIRECTION_LTR, View.LAYOUT_DIRECTION_RTL)) {
        group.layoutDirection = direction
        for (width in listOf(1420, 460, 1260)) {
          strip.place(width)
          val leading = strip.paddingLeft
          val trailing = width - strip.paddingRight
          val left = group.left + first.left - strip.scrollX
          val right = left + first.width
          assertTrue(left >= leading && right <= trailing)
          if (width > group.width) {
            assertEquals(0, strip.scrollX)
            if (direction == View.LAYOUT_DIRECTION_RTL) assertEquals(trailing, group.right)
            else assertEquals(leading, group.left)
          }
        }
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun changingSegmentsInvalidatesAllCachedRadioNodesAfterTheGroupSettles() {
    val runner = InstrumentationRegistry.getInstrumentation()
    checkNotNull(runner.uiAutomation.serviceInfo)
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var group: MaterialButtonToggleGroup
      val updates = mutableListOf<List<Int>>()
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        group = materialSegmentGroup(context)
        for (name in listOf("Standard", "Slow pages", "Fail first load")) {
          val item = materialSegmentButton(context).apply {
            id = View.generateViewId()
            text = name
          }
          group.addView(item)
          item.inputIdentifier(name, revealOnFocus = true)
        }
        group.check(group.getChildAt(1).id)
        activity.setContentView(MaterialSegmentScroll(context, group))
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        group.accessibilityDelegate = object : View.AccessibilityDelegate() {
          override fun sendAccessibilityEventUnchecked(host: View, event: AccessibilityEvent) {
            if (event.eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED &&
              event.contentChangeTypes == AccessibilityEvent.CONTENT_CHANGE_TYPE_SUBTREE) {
              updates.add((0 until group.childCount).filter { index ->
                val node = group.getChildAt(index).createAccessibilityNodeInfo()
                assertEquals(node.isChecked, node.isSelected)
                node.isChecked
              })
            }
            super.sendAccessibilityEventUnchecked(host, event)
          }
        }
      }
      for (index in listOf(2, 0, -1)) {
        scenario.onActivity {
          updates.clear()
          if (index < 0) group.clearChecked() else group.getChildAt(index).performClick()
        }
        runner.waitForIdleSync()
        scenario.onActivity {
          val selected = if (index < 0) emptyList() else listOf(index)
          assertEquals(listOf(selected), updates)
        }
      }
    }
  }

  @Test fun changingTheClockPeriodRefreshesTheWholePairAfterTheSelectionSettles() {
    val runner = InstrumentationRegistry.getInstrumentation()
    // Connect a real accessibility service before exercising the posted event.
    val service = checkNotNull(runner.uiAutomation)
    checkNotNull(service.serviceInfo)
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      val changes = mutableListOf<List<Int>>()
      lateinit var group: MaterialButtonToggleGroup
      val am = Material.id.material_clock_period_am_button
      val pm = Material.id.material_clock_period_pm_button
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, R.style.ThestralTimeDark)
        val root = FrameLayout(context).apply { id = Material.id.material_timepicker_view }
        group = MaterialButtonToggleGroup(context).apply {
          id = Material.id.material_clock_period_toggle
          orientation = LinearLayout.HORIZONTAL
          isSingleSelection = true
          isSelectionRequired = true
        }
        root.addView(group)
        fitMaterialPickerLayout(root, InputConfiguration())
        group.check(pm)
        activity.setContentView(root)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        group.accessibilityDelegate = object : View.AccessibilityDelegate() {
          override fun sendAccessibilityEventUnchecked(host: View, event: AccessibilityEvent) {
            if (event.eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED &&
              event.contentChangeTypes == AccessibilityEvent.CONTENT_CHANGE_TYPE_SUBTREE) {
              changes.add((0 until group.childCount).map { group.getChildAt(it) as MaterialButton }
                .filter { it.isChecked }.map { it.id })
            }
            super.sendAccessibilityEventUnchecked(host, event)
          }
        }
      }
      for (id in listOf(am, pm, am)) {
        scenario.onActivity {
          changes.clear()
          group.findViewById<MaterialButton>(id).performClick()
        }
        runner.waitForIdleSync()
        scenario.onActivity { assertEquals(listOf(listOf(id)), changes) }
      }
    }
  }

  @Test fun clockSeparatesAllTwelveNativeTargetsOnlyWhenTheWindowCanFitThem() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialTimePicker
      lateinit var face: ViewGroup
      scenario.onActivity { activity ->
        picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeLight)
          .setTimeFormat(TimeFormat.CLOCK_12H).setHour(7).setMinute(25).build()
        picker.showNow(activity.supportFragmentManager, "clock-spacing")
        val root = picker.requireView()
        face = root.findViewById(Material.id.material_clock_face)
        val parent = face.parent
        val compact = face.resources.getDimensionPixelSize(Material.dimen.material_clock_size)
        val expanded = compact * 4
        fitMaterialClockTargets(root, compact, expanded)
        fitMaterialClockTargets(root, expanded, compact)
        assertSame(parent, face.parent)
        fitMaterialClockTargets(root, expanded, expanded)
      }
      runner.waitForIdleSync()
      for (id in listOf(Material.id.material_hour_tv, Material.id.material_minute_tv, Material.id.material_hour_tv)) {
        scenario.onActivity { picker.requireView().findViewById<View>(id).performClick() }
        runner.waitForIdleSync()
        scenario.onActivity {
          val minimum = face.resources.getDimensionPixelSize(Material.dimen.mtrl_min_touch_target_size)
          val hand = face.findViewById<View>(Material.id.material_clock_hand)
          assertEquals(face.width, hand.width)
          assertEquals(face.height, hand.height)
          val labels = face.allViews.filterIsInstance<TextView>().filter { it.isShown }.toList()
          assertEquals(12, labels.size)
          val seen = mutableListOf<Rect>()
          for (label in labels) {
            val target = Rect()
            label.getHitRect(target)
            assertTrue(target.width() >= minimum && target.height() >= minimum)
            assertTrue(Rect(0, 0, face.width, face.height).contains(target))
            assertTrue("Overlapping clock target ${label.text} $target", seen.none { Rect.intersects(it, target) })
            seen.add(target)
          }
          assertEquals(7, picker.hour)
          assertEquals(25, picker.minute)
        }
      }
      // Separate rectangles alone do not guarantee that the native hand
      // selects the intended hour. Its integer angle used to route these
      // two inside corners to 2 and 11 even after the rectangles cleared.
      for (hour in listOf(1, 10)) {
        scenario.onActivity { picker.requireView().findViewById<View>(Material.id.material_hour_tv).performClick() }
        runner.waitForIdleSync()
        scenario.onActivity {
          val hand = face.findViewById<View>(Material.id.material_clock_hand)
          val label = face.allViews.filterIsInstance<TextView>().single {
            it.isShown && it.text.toString().toIntOrNull() == hour
          }
          val x = (label.right - 1).toFloat()
          val y = (if (hour == 1) label.bottom - 1 else label.top).toFloat()
          val time = android.os.SystemClock.uptimeMillis()
          for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP)) {
            val event = MotionEvent.obtain(time, time, action, x, y, 0)
            try { assertTrue(hand.dispatchTouchEvent(event)) } finally { event.recycle() }
          }
          assertEquals("Native hour at ($x,$y)", hour, picker.hour)
        }
      }
      scenario.onActivity { picker.dismissNow() }
    }
  }

  @Test fun twentyFourHourDialMovesBetweenRingsByReaderAndTouch() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialTimePicker
      scenario.onActivity { activity ->
        picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeLight)
          .setTimeFormat(TimeFormat.CLOCK_24H).setHour(3).setMinute(25).build()
        picker.showNow(activity.supportFragmentManager, "clock-rings")
        val root = picker.requireView()
        guardMaterialClock(picker, root)
        if (picker.inputMode == MaterialTimePicker.INPUT_MODE_KEYBOARD) {
          root.findViewById<View>(Material.id.material_timepicker_mode_button).performClick()
        }
      }
      runner.waitForIdleSync()
      for (reader in listOf(true, false)) {
        for (target in listOf(15, 3, 6, 18, 6, 3)) {
          scenario.onActivity {
            picker.requireView().findViewById<View>(Material.id.material_hour_tv).performClick()
          }
          runner.waitForIdleSync()
          scenario.onActivity {
            val face = picker.requireView().findViewById<ViewGroup>(Material.id.material_clock_face)
            val labels = face.allViews.filterIsInstance<TextView>().filter { it.isShown }.toList()
            assertEquals(24, labels.size)
            val label = labels.single { it.text.toString().toIntOrNull() == target }
            if (reader) {
              assertTrue(label.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null))
            } else {
              val hand = face.findViewById<View>(Material.id.material_clock_hand)
              val rect = Rect().also { label.getHitRect(it) }
              val time = android.os.SystemClock.uptimeMillis()
              for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP)) {
                val event = MotionEvent.obtain(time, time, action, rect.centerX().toFloat(), rect.centerY().toFloat(), 0)
                try { assertTrue(hand.dispatchTouchEvent(event)) } finally { event.recycle() }
              }
            }
            assertEquals("Wrong hour for reader=$reader", target, picker.hour)
            assertEquals(25, picker.minute)
          }
        }
      }
      scenario.onActivity { picker.dismissNow() }
    }
  }

  @Test fun keyboardFirstClockSeparatesAllTwentyFourTargetsAndRoutesTheirInsideCorners() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialTimePicker
      lateinit var face: ViewGroup
      val targets = mutableMapOf<Int, Rect>()
      scenario.onActivity { activity ->
        picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeLight)
          .setTimeFormat(TimeFormat.CLOCK_24H).setInputMode(MaterialTimePicker.INPUT_MODE_KEYBOARD)
          .setHour(19).setMinute(25).build()
        picker.showNow(activity.supportFragmentManager, "clock-24-spacing")
        val root = picker.requireView()
        face = root.findViewById(Material.id.material_clock_face)
        assertFalse(face.isShown)
        val density = root.resources.displayMetrics.density
        fitMaterialClockTargets(root, (411 * density).toInt(), (890 * density).toInt())
        guardMaterialClock(picker, root)
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        picker.requireView().findViewById<View>(Material.id.material_timepicker_mode_button).performClick()
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        val minimum = face.resources.getDimensionPixelSize(Material.dimen.mtrl_min_touch_target_size)
        val origin = IntArray(2)
        face.getLocationOnScreen(origin)
        for (label in face.allViews.filterIsInstance<TextView>().filter { it.isShown }) {
          val hour = label.text.toString().toInt()
          val target = Rect()
          label.createAccessibilityNodeInfo().getBoundsInScreen(target)
          target.offset(-origin[0], -origin[1])
          assertTrue("Hour $hour too small at $target", target.width() >= minimum && target.height() >= minimum)
          assertTrue(Rect(0, 0, face.width, face.height).contains(target))
          assertTrue("Hour $hour outside $target", target.contains(label.left + label.width / 2, label.top + label.height / 2))
          for ((prior, rect) in targets) {
            assertFalse("Hour $hour at $target overlaps $prior at $rect", Rect.intersects(target, rect))
          }
          targets[hour] = target
        }
        assertEquals((0..23).toSet(), targets.keys)
      }
      // Include same-angle transfers as well as both sides of the diagonal
      // where rounding the hand angle used to select the adjacent hour.
      for (hour in listOf(3, 15, 14, 13, 1, 2, 8, 20, 23, 0, 12)) {
        scenario.onActivity { picker.requireView().findViewById<View>(Material.id.material_hour_tv).performClick() }
        runner.waitForIdleSync()
        scenario.onActivity {
          val hand = face.findViewById<View>(Material.id.material_clock_hand)
          val rect = targets.getValue(hour)
          val x = if (rect.centerX() > face.width / 2) rect.left else rect.right - 1
          val y = if (rect.centerY() > face.height / 2) rect.top else rect.bottom - 1
          val time = android.os.SystemClock.uptimeMillis()
          for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP)) {
            val event = MotionEvent.obtain(time, time, action, x.toFloat(), y.toFloat(), 0)
            try { assertTrue(hand.dispatchTouchEvent(event)) } finally { event.recycle() }
          }
          assertEquals("Hour at ($x,$y) in $rect", hour, picker.hour)
          assertEquals(25, picker.minute)
        }
      }
      scenario.onActivity { picker.dismissNow() }
    }
  }

  @Test fun doubleSizeTabletNumeralsStayInsideTheirOwnActionsOnTheTwoRingClock() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      val settings = Configuration(base.resources.configuration).apply {
        orientation = Configuration.ORIENTATION_LANDSCAPE
        setLocale(Locale.US)
        fontScale = 2f
      }
      val context = ContextThemeWrapper(base.createConfigurationContext(settings), R.style.ThestralTimeLight)
      val inflater = LayoutInflater.from(context)
      val root = inflater.inflate(Material.layout.material_timepicker_dialog, FrameLayout(context), false)
      root.findViewById<View>(Material.id.material_clock_period_toggle).visibility = View.GONE
      val density = context.resources.displayMetrics.density
      fitMaterialClockTargets(root, (1280 * density).toInt(), (800 * density).toInt())
      val diameter = root.findViewById<View>(Material.id.material_clock_face).layoutParams.width
      val touch = context.resources.getDimensionPixelSize(Material.dimen.mtrl_min_touch_target_size)
      val padding = context.resources.getDimensionPixelSize(Material.dimen.material_clock_hand_padding)
      val radius = diameter / 2 - touch / 2 - padding
      // Exercise Material's real type and radius ratio at tablet dimensions
      // even when the instrumentation window is a portrait handset.
      val face = FrameLayout(context)
      face.layout(0, 0, diameter, diameter)
      val label = inflater.inflate(Material.layout.material_clockface_textview, face, false) as TextView
      face.addView(label)
      label.visibility = View.VISIBLE
      val exact = View.MeasureSpec.makeMeasureSpec(touch, View.MeasureSpec.EXACTLY)
      val seen = mutableListOf<Rect>()
      for (hour in 0..23) {
        val text = hour.toString()
        label.text = text
        label.setTag(Material.id.material_value_index, hour)
        label.measure(exact, exact)
        val angle = Math.toRadians(30.0 * hour - 90)
        val ring = if (hour < 12) radius else Math.round(radius * .66f)
        val x = diameter / 2 + Math.round(ring * kotlin.math.cos(angle)).toInt()
        val y = diameter / 2 + Math.round(ring * kotlin.math.sin(angle)).toInt()
        label.layout(x - touch / 2, y - touch / 2, x - touch / 2 + touch, y - touch / 2 + touch)
        val target = Rect()
        assertTrue(clockHourTarget(label, target))
        val ink = Rect()
        label.paint.getTextBounds(text, 0, text.length, ink)
        ink.offset(x - ink.centerX(), y - ink.centerY())
        assertTrue("Hour $hour at $ink outside $target", target.contains(ink))
        assertTrue("Hour $hour shares its action", seen.none { Rect.intersects(it, target) })
        seen.add(target)
      }
    }
  }

  @Test fun interruptedDialGesturesRestoreTheOriginalHourAndMinute() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialTimePicker
      scenario.onActivity { activity ->
        picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeDark)
          .setTimeFormat(TimeFormat.CLOCK_12H).setHour(7).setMinute(25).build()
        picker.showNow(activity.supportFragmentManager, "clock-interruption")
        guardMaterialClock(picker, picker.requireView())
      }
      runner.waitForIdleSync()
      for (field in listOf(Material.id.material_hour_tv, Material.id.material_minute_tv)) {
        scenario.onActivity { picker.requireView().findViewById<View>(field).performClick() }
        runner.waitForIdleSync()
        scenario.onActivity {
          val hand = picker.requireView().findViewById<View>(Material.id.material_clock_hand)
          val time = android.os.SystemClock.uptimeMillis()
          fun send(action: Int, x: Float, y: Float) {
            val event = MotionEvent.obtain(time, time, action, x, y, 0)
            try { assertTrue(hand.dispatchTouchEvent(event)) } finally { event.recycle() }
          }
          for (drag in listOf(false, true)) {
            send(MotionEvent.ACTION_DOWN, hand.width * .85f, hand.height / 2f)
            if (drag) {
              send(MotionEvent.ACTION_MOVE, hand.width / 2f, hand.height * .85f)
              assertTrue("The hand should preview movement before cancellation", picker.hour != 7 || picker.minute != 25)
            }
            send(MotionEvent.ACTION_CANCEL, hand.width * .15f, hand.height / 2f)
            assertEquals(7, picker.hour)
            assertEquals(25, picker.minute)
          }
        }
      }
      scenario.onActivity { picker.dismissNow() }
    }
  }

  @Test fun wideShortWindowsKeepTimeValuesAndActionsBesideTheFullRetainedDial() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      for (rtl in listOf(false, true)) {
        val settings = Configuration(base.resources.configuration).apply {
          orientation = Configuration.ORIENTATION_PORTRAIT
          setLocale(if (rtl) Locale.forLanguageTag("ar") else Locale.US)
          fontScale = if (rtl) 2f else 1f
        }
        val context = ContextThemeWrapper(base.createConfigurationContext(settings),
          if (rtl) R.style.ThestralTimeDark else R.style.ThestralTimeLight)
        val root = LayoutInflater.from(context).inflate(Material.layout.material_timepicker_dialog,
          FrameLayout(context), false) as ViewGroup
        root.layoutDirection = if (rtl) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
        val clock = root.findViewById<View>(Material.id.material_timepicker_view)
        val group = clock.findViewById<MaterialButtonToggleGroup>(Material.id.material_clock_period_toggle)
        val face = clock.findViewById<ViewGroup>(Material.id.material_clock_face)
        clock.visibility = View.VISIBLE
        root.findViewById<MaterialButton>(Material.id.material_timepicker_mode_button)
          .setIconResource(Material.drawable.ic_keyboard_black_24dp)
        group.visibility = View.VISIBLE
        group.check(Material.id.material_clock_period_pm_button)
        fitMaterialPickerLayout(root, InputConfiguration())
        val density = context.resources.displayMetrics.density
        val originalWidth = (400 * density).toInt()
        val diameter = (342 * density).toInt()
        retainMaterialDial(face, diameter)
        root.place(originalWidth)
        val originalHeight = root.height
        val columns = requireNotNull(retainedClockColumns(root, face, originalWidth, originalHeight))
        val availableWidth = (860 * density).toInt()
        val availableHeight = (387 * density).toInt()
        fun bounds(view: View): Rect = Rect().also { rect ->
          view.getDrawingRect(rect)
          root.offsetDescendantRectToMyCoords(view, rect)
        }
        val original = bounds(face)
        for (cycle in 1..2) {
          assertTrue(columns(availableWidth, availableHeight))
          root.layout(0, 0, root.measuredWidth, root.measuredHeight)
          assertTrue(root.width <= availableWidth && root.height <= availableHeight)
          val window = Rect(0, 0, root.width, root.height)
          val dial = bounds(face)
          assertEquals(diameter, dial.width())
          assertEquals(diameter, dial.height())
          assertTrue(window.contains(dial))
          assertEquals(dial, bounds(face.findViewById(Material.id.material_clock_hand)))
          val controls = mutableListOf<Rect>()
          for (id in listOf(Material.id.header_title, Material.id.material_hour_tv, Material.id.material_minute_tv,
            Material.id.material_clock_period_am_button, Material.id.material_clock_period_pm_button,
            Material.id.material_timepicker_mode_button, Material.id.material_timepicker_cancel_button,
            Material.id.material_timepicker_ok_button)) {
            val target = bounds(root.findViewById(id))
            assertTrue("Missing or clipped control $id at $target in $window", !target.isEmpty && window.contains(target))
            assertTrue("Control $id at $target overlaps dial $dial", !Rect.intersects(target, dial))
            for (existing in controls) {
              val overlap = Rect(existing)
              if (overlap.intersect(target)) {
                assertEquals(Material.id.material_clock_period_pm_button, id)
                assertEquals(root.findViewById<MaterialButton>(id).strokeWidth, overlap.height())
              }
            }
            controls.add(target)
          }
          assertEquals(Material.id.material_clock_period_pm_button, group.checkedButtonId)
          if (cycle == 1) {
            clock.visibility = View.GONE
            assertFalse("Keyboard mode uses the original template", columns(availableWidth, availableHeight))
            clock.visibility = View.VISIBLE
          }
          assertFalse(columns(originalWidth, availableHeight))
          root.place(originalWidth)
          assertEquals(original, bounds(face))
        }
      }
    }
  }

  @Test fun resizedClockKeepsItsNativeHandAndAllTwelveTargetsInsideTheOriginalFace() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialTimePicker
      lateinit var face: ViewGroup
      var diameter = 0
      scenario.onActivity { activity ->
        picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeLight)
          .setTimeFormat(TimeFormat.CLOCK_12H).setHour(7).setMinute(25).build()
        picker.showNow(activity.supportFragmentManager, "clock-size")
        face = picker.requireView().findViewById(Material.id.material_clock_face)
        // Simulate the original square being larger than the size Material
        // now derives from the display, without changing global metrics.
        diameter = face.resources.getDimensionPixelSize(Material.dimen.material_clock_size) +
          face.resources.getDimensionPixelSize(Material.dimen.mtrl_min_touch_target_size)
        retainMaterialDial(face, diameter)
      }
      runner.waitForIdleSync()
      val minute = Material.id.material_minute_tv
      val hour = Material.id.material_hour_tv
      for (field in listOf(hour, minute, hour)) {
        scenario.onActivity {
          picker.requireView().findViewById<View>(field).performClick()
        }
        runner.waitForIdleSync()
        scenario.onActivity {
          assertTrue("Use a real mismatch with the display size", face.measuredWidth < diameter)
          assertEquals(diameter, face.width)
          assertEquals(diameter, face.height)
          val hand = face.findViewById<View>(Material.id.material_clock_hand)
          assertEquals(diameter, hand.width)
          assertEquals(diameter, hand.height)
          val centre = face.findViewById<View>(Material.id.circle_center)
          assertEquals(diameter / 2, centre.left)
          assertEquals(diameter / 2, centre.top)
          val digits = face.allViews.filterIsInstance<TextView>().filter { it.visibility == View.VISIBLE }.toList()
          assertEquals(12, digits.size)
          val touch = face.resources.getDimensionPixelSize(Material.dimen.mtrl_min_touch_target_size)
          for (digit in digits) {
            assertTrue("Clipped ${digit.text}", digit.left >= 0 && digit.top >= 0 &&
              digit.right <= face.width && digit.bottom <= face.height)
            assertTrue(digit.width >= touch && digit.height >= touch)
          }
          assertEquals(7, picker.hour)
          assertEquals(25, picker.minute)
        }
      }
      scenario.onActivity { picker.dismissNow() }
    }
  }

  @Test fun singularClockUnitsKeepTheNativePrefixAndOtherLocales() {
    assertEquals("1 hour", materialClockUnit("1 hours", Locale.US))
    assertEquals("Hour 1 hour", materialClockUnit("Hour 1 hours", Locale.UK))
    assertEquals("1 minute", materialClockUnit("1 minutes", Locale.US))
    assertEquals("Minute 1 minute", materialClockUnit("Minute 1 minutes", Locale.UK))
    for (label in listOf("0 hours", "11 hours", "21 hours", "1 o'clock", "Minute 11 minutes", "1 hour")) {
      assertEquals(label, materialClockUnit(label, Locale.US))
    }
    assertEquals("١ ساعة", materialClockUnit("١ ساعة", Locale.forLanguageTag("ar")))
    assertEquals("1 hours", materialClockUnit("1 hours", Locale.GERMAN))
  }

  @Test fun clockFaceAndChipsExposeOneHourAndKeepNativeActions() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialTimePicker
      scenario.onActivity { activity ->
        picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeLight)
          .setTimeFormat(TimeFormat.CLOCK_24H).setInputMode(MaterialTimePicker.INPUT_MODE_CLOCK)
          .setHour(1).setMinute(1).build()
        picker.showNow(activity.supportFragmentManager, "clock-units")
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        val root = picker.requireView()
        val face = root.findViewById<ViewGroup>(Material.id.material_clock_face)
        val hour = root.findViewById<TextView>(Material.id.material_hour_tv)
        val minute = root.findViewById<TextView>(Material.id.material_minute_tv)
        val mode = root.findViewById<View>(Material.id.material_timepicker_mode_button)
        val english = root.resources.configuration.locales[0]?.language == Locale.ENGLISH.language
        fun numeral(value: Int) = face.allViews.filterIsInstance<TextView>().single {
          it.getTag(Material.id.material_value_index) == value
        }
        fun description(view: View) = view.createAccessibilityNodeInfo().contentDescription.toString()
        fun clickActions(view: View) = view.createAccessibilityNodeInfo().actionList
          .filter { it.id == AccessibilityNodeInfo.ACTION_CLICK }.map { it.label?.toString() }
        val controls = listOf(numeral(1), numeral(11), numeral(21), hour, minute)
        val native = controls.map(::clickActions)
        assertTrue(native.all { it.isNotEmpty() })
        val labels = controls.map(::description)
        guardMaterialClock(picker, root)
        localizeMaterialClock(root)
        root.viewTreeObserver.dispatchOnPreDraw()
        assertEquals(native, controls.map(::clickActions))
        assertEquals(labels[1], description(numeral(11)))
        assertEquals(labels[2], description(numeral(21)))
        assertEquals(if (english) "1 hour" else labels[0], description(numeral(1)))
        if (english) {
          assertEquals("1 hour", description(hour))
          assertEquals("1 minute", description(minute))
        }
        assertTrue(mode.performClick())
        root.viewTreeObserver.dispatchOnPreDraw()
        val fields = listOf(Material.id.material_hour_text_input, Material.id.material_minute_text_input).map {
          root.findViewById<View>(it).allViews.filterIsInstance<Chip>().single()
        }
        if (english) assertEquals(listOf("Hour 1 hour", "Minute 1 minute"), fields.map(::description))
        assertTrue(fields.all { clickActions(it).any { action -> !action.isNullOrBlank() } })
        assertTrue(mode.performClick())
        root.viewTreeObserver.dispatchOnPreDraw()
        assertTrue(hour.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null))
        root.viewTreeObserver.dispatchOnPreDraw()
        assertEquals(if (english) "1 hour" else labels[0], description(numeral(1)))
        assertEquals(1, picker.hour)
        assertEquals(1, picker.minute)
        picker.dismissNow()
      }
    }
  }

  @Test fun keyboardFirstClockLocalizesTheEditorAndLateBoundDialValues() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeDark)
          .setTimeFormat(TimeFormat.CLOCK_24H).setInputMode(MaterialTimePicker.INPUT_MODE_KEYBOARD)
          .setHour(17).setMinute(42).build()
        picker.showNow(activity.supportFragmentManager, "keyboard-labels")
        val root = picker.requireView()
        val mode = root.findViewById<View>(Material.id.material_timepicker_mode_button)
        val fields = listOf(Material.id.material_hour_text_input, Material.id.material_minute_text_input).map {
          root.findViewById<View>(it).allViews.filterIsInstance<Chip>().single()
        }
        val dial = listOf(Material.id.material_hour_tv, Material.id.material_minute_tv).map {
          root.findViewById<TextView>(it)
        }
        // The hidden presenter has not supplied its localized digits yet.
        dial[0].text = ""
        localizeMaterialClock(root)
        fun checkValues(chips: List<TextView>) {
          val digits = listOf("١٧", "٤٢")
          for (index in chips.indices) chips[index].text = digits[index]
          root.viewTreeObserver.dispatchOnPreDraw()
          for (index in chips.indices) {
            val info = chips[index].createAccessibilityNodeInfo()
            assertEquals(digits[index], info.contentDescription.toString().filter { it.isDigit() })
            assertTrue(info.actionList.any { it.id == AccessibilityNodeInfo.ACTION_CLICK && !it.label.isNullOrBlank() })
          }
        }
        checkValues(fields)
        assertTrue(mode.performClick())
        checkValues(dial)
        assertTrue(mode.performClick())
        checkValues(fields)
        assertEquals(17, picker.hour)
        assertEquals(42, picker.minute)
        picker.dismissNow()
      }
    }
  }

  @Test fun clockDescriptionsKeepTheDisplayedDigitsAndNativeActionsAcrossFieldChanges() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialTimePicker
      scenario.onActivity { activity ->
        picker = MaterialTimePicker.Builder().setTheme(R.style.ThestralTimeDark)
          .setTimeFormat(TimeFormat.CLOCK_12H).setHour(7).setMinute(25).build()
        picker.showNow(activity.supportFragmentManager, "clock-labels")
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        val root = picker.requireView()
        val hour = root.findViewById<TextView>(Material.id.material_hour_tv)
        val minute = root.findViewById<TextView>(Material.id.material_minute_tv)
        // Keep the real Material presenters even on a device using Latin digits.
        hour.text = "٠٧"
        minute.text = "٢٥"
        fun clickLabel(chip: TextView) = chip.createAccessibilityNodeInfo().actionList
          .first { it.id == AccessibilityNodeInfo.ACTION_CLICK && !it.label.isNullOrBlank() }.label.toString()
        val labels = listOf(clickLabel(hour), clickLabel(minute))
        localizeMaterialClock(root)
        for (chip in listOf(minute, hour, minute)) {
          assertTrue(chip.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null))
          hour.text = "٠٧"
          minute.text = "٢٥"
          root.viewTreeObserver.dispatchOnPreDraw()
          assertEquals("٧", hour.createAccessibilityNodeInfo().contentDescription.toString().filter { it.isDigit() })
          assertEquals("٢٥", minute.createAccessibilityNodeInfo().contentDescription.toString().filter { it.isDigit() })
          assertEquals(labels, listOf(clickLabel(hour), clickLabel(minute)))
          assertTrue(chip.createAccessibilityNodeInfo().isChecked)
        }
        picker.dismissNow()
      }
    }
  }

  @Test fun landscapeClockRetainsPeriodSelectionAndAcceptsChanges() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      for (dark in listOf(false, true)) {
        val settings = Configuration(base.resources.configuration).apply {
          orientation = Configuration.ORIENTATION_LANDSCAPE
          setLocale(if (dark) Locale.forLanguageTag("ar") else Locale.US)
          fontScale = if (dark) 2f else 1f
        }
        val context = ContextThemeWrapper(base.createConfigurationContext(settings),
          if (dark) R.style.ThestralTimeDark else R.style.ThestralTimeLight)
        val root = LayoutInflater.from(context).inflate(Material.layout.material_timepicker_dialog, FrameLayout(context), false)
        val clock = root.findViewById<View>(Material.id.material_timepicker_view)
        clock.visibility = View.VISIBLE
        val group = clock.findViewById<MaterialButtonToggleGroup>(Material.id.material_clock_period_toggle)
        assertEquals(LinearLayout.HORIZONTAL, group.orientation)
        val am = Material.id.material_clock_period_am_button
        val pm = Material.id.material_clock_period_pm_button
        group.check(pm)
        val changes = mutableListOf<Int>()
        group.addOnButtonCheckedListener { _, id, checked -> if (checked) changes.add(id) }
        fitMaterialPickerLayout(root, InputConfiguration())
        assertEquals("A 24-hour clock must retain its hidden toggle", View.GONE, group.visibility)
        group.visibility = View.VISIBLE
        fitMaterialPickerLayout(root, InputConfiguration())
        clock.place((600 * context.resources.displayMetrics.density).toInt())
        assertEquals(2, group.childCount)
        assertTrue(group.height > 0)
        val periods = listOf(group.getChildAt(0), group.getChildAt(1)).sortedBy { it.left }
        assertEquals("Material shares one outline at the seam", periods.first().right -
          (periods.first() as MaterialButton).strokeWidth, periods.last().left)
        assertEquals(listOf(pm), group.checkedButtonIds)
        assertTrue(group.findViewById<MaterialButton>(pm).isChecked)
        for (id in listOf(am, pm)) {
          val button = group.findViewById<MaterialButton>(id)
          assertTrue(button.width > 0 && button.height > 0)
          assertTrue(button.text.isNotBlank())
          button.performClick()
          assertEquals(listOf(id), group.checkedButtonIds)
        }
        assertEquals(listOf(am, pm), changes)
      }
    }
  }

  @Test fun horizontalClockPeriodsKeepRoundedOuterEndsWhenRtlResolvesAfterMeasurement() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      for (dark in listOf(false, true)) {
        val settings = Configuration(base.resources.configuration).apply {
          orientation = Configuration.ORIENTATION_LANDSCAPE
          setLocale(Locale.forLanguageTag("ar"))
          fontScale = if (dark) 2f else 1f
        }
        val context = ContextThemeWrapper(base.createConfigurationContext(settings),
          if (dark) R.style.ThestralTimeDark else R.style.ThestralTimeLight)
        val root = LayoutInflater.from(context).inflate(Material.layout.material_timepicker_dialog, FrameLayout(context), false)
        root.layoutDirection = View.LAYOUT_DIRECTION_LTR
        root.findViewById<View>(Material.id.material_timepicker_view).visibility = View.VISIBLE
        val group = root.findViewById<MaterialButtonToggleGroup>(Material.id.material_clock_period_toggle)
        group.visibility = View.VISIBLE
        fitMaterialPickerLayout(root, InputConfiguration())
        val pm = Material.id.material_clock_period_pm_button
        val am = Material.id.material_clock_period_am_button
        group.check(pm)
        val available = (960 * context.resources.displayMetrics.density).toInt()
        fitMaterialClockTargets(root, available, available)
        assertTrue(group.measuredWidth > 0)
        assertEquals(View.LAYOUT_DIRECTION_LTR, group.layoutDirection)
        root.layoutDirection = View.LAYOUT_DIRECTION_RTL
        group.layoutDirection = View.LAYOUT_DIRECTION_RTL
        root.place(available)
        val left = group.findViewById<MaterialButton>(pm)
        val right = group.findViewById<MaterialButton>(am)
        assertEquals(left.right - minOf(left.strokeWidth, right.strokeWidth), right.left)
        assertTrue(left.isChecked)
        for (button in listOf(left, right)) {
          val rect = RectF(0f, 0f, button.width.toFloat(), button.height.toFloat())
          val shape = button.shapeAppearanceModel
          val start = listOf(shape.topLeftCornerSize, shape.bottomLeftCornerSize)
          val end = listOf(shape.topRightCornerSize, shape.bottomRightCornerSize)
          val outside = if (button === left) start else end
          val join = if (button === left) end else start
          for (corner in outside) assertTrue(corner.getCornerSize(rect) > 0f)
          for (corner in join) assertEquals(0f, corner.getCornerSize(rect), 0f)
        }
        right.performClick()
        assertEquals(listOf(am), group.checkedButtonIds)
      }
    }
  }

  @Test fun selectedClockPeriodsRetainMaterialInkDuringTransitions() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      for (layoutOrientation in listOf(Configuration.ORIENTATION_PORTRAIT, Configuration.ORIENTATION_LANDSCAPE)) {
        for (dark in listOf(true, false)) {
          val settings = Configuration(base.resources.configuration).apply {
            orientation = layoutOrientation
            setLocale(if (dark) Locale.forLanguageTag("ar") else Locale.US)
          }
          val context = ContextThemeWrapper(base.createConfigurationContext(settings),
            if (dark) R.style.ThestralTimeDark else R.style.ThestralTimeLight)
          val root = LayoutInflater.from(context).inflate(Material.layout.material_timepicker_dialog, FrameLayout(context), false)
          val clock = root.findViewById<View>(Material.id.material_timepicker_view)
          val group = clock.findViewById<MaterialButtonToggleGroup>(Material.id.material_clock_period_toggle)
          assertEquals(if (layoutOrientation == Configuration.ORIENTATION_PORTRAIT) LinearLayout.VERTICAL
            else LinearLayout.HORIZONTAL, group.orientation)
          clock.visibility = View.VISIBLE
          group.visibility = View.VISIBLE
          fitMaterialPickerLayout(root, InputConfiguration())
          clock.place((600 * context.resources.displayMetrics.density).toInt())
          val am = Material.id.material_clock_period_am_button
          val pm = Material.id.material_clock_period_pm_button
          val peer = LayoutInflater.from(context).inflate(Material.layout.material_timepicker_dialog, FrameLayout(context), false)
          val stockGroup = peer.findViewById<MaterialButtonToggleGroup>(Material.id.material_clock_period_toggle)
          stockGroup.check(pm)
          group.check(pm)
          for (id in listOf(am, pm, am)) {
            val button = group.findViewById<MaterialButton>(id)
            assertTrue(!button.isChecked && button.width > 0 && button.height > 0)
            val ripple = requireNotNull(button.rippleColor)
            fun wash() = ripple.getColorForState(intArrayOf(android.R.attr.state_pressed) + button.drawableState,
              ripple.defaultColor)
            val incoming = wash()
            button.performClick()
            assertEquals(listOf(id), group.checkedButtonIds)
            val checked = wash()
            assertTrue(Color.alpha(incoming) > 0 && Color.alpha(checked) > 0)
            val native = stockGroup.findViewById<MaterialButton>(id) ?: MaterialButton(context, null, Material.attr.materialButtonOutlinedStyle)
            val stock = requireNotNull(native.rippleColor)
            val state = intArrayOf(android.R.attr.state_pressed) + button.drawableState
            assertEquals(stock.getColorForState(state, stock.defaultColor), checked)
            assertEquals(native.textColors.getColorForState(button.drawableState, Color.TRANSPARENT), button.currentTextColor)
            assertEquals(requireNotNull(native.backgroundTintList).getColorForState(button.drawableState, Color.TRANSPARENT),
              requireNotNull(button.backgroundTintList).getColorForState(button.drawableState, Color.TRANSPARENT))
          }
        }
      }
    }
  }

  @Test fun portraitClockKeepsTwoSeparateFullHeightPeriodTargets() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      val settings = Configuration(base.resources.configuration).apply {
        orientation = Configuration.ORIENTATION_PORTRAIT
        densityDpi = 420
        screenWidthDp = 411
        screenHeightDp = 892
      }
      val context = ContextThemeWrapper(base.createConfigurationContext(settings), R.style.ThestralTimeDark)
      val root = LayoutInflater.from(context).inflate(Material.layout.material_timepicker_dialog, FrameLayout(context), false)
      val clock = root.findViewById<View>(Material.id.material_timepicker_view)
      val group = clock.findViewById<MaterialButtonToggleGroup>(Material.id.material_clock_period_toggle)
      clock.visibility = View.VISIBLE
      group.visibility = View.VISIBLE
      assertEquals(LinearLayout.VERTICAL, group.orientation)
      val am = group.findViewById<MaterialButton>(Material.id.material_clock_period_am_button)
      val pm = group.findViewById<MaterialButton>(Material.id.material_clock_period_pm_button)
      repeat(2) {
        fitMaterialPickerLayout(root, InputConfiguration())
        clock.place(736)
        assertTrue(am.height >= 126 && pm.height >= 126)
        assertEquals(am.bottom - minOf(am.strokeWidth, pm.strokeWidth), pm.top)
        assertTrue(pm.bottom <= group.height)
        assertEquals(am.height + pm.height, group.height)
        assertEquals(group.height, clock.findViewById<View>(Material.id.material_clock_display_and_toggle).height)
      }
    }
  }

  @Test fun fractionalCalendarInsetsLeaveSevenWholeDayTargets() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      for (locale in listOf(Locale.US, Locale.forLanguageTag("ar"))) {
        val settings = Configuration(base.resources.configuration).apply {
          orientation = Configuration.ORIENTATION_PORTRAIT
          densityDpi = 420
          screenWidthDp = 411
          screenHeightDp = 892
          setLocale(locale)
        }
        val context = ContextThemeWrapper(base.createConfigurationContext(settings), inputDialogTheme(true))
        val inflater = LayoutInflater.from(context)
        val root = inflater.inflate(Material.layout.mtrl_picker_dialog, FrameLayout(context), false)
        val frame = root.findViewById<View>(Material.id.mtrl_calendar_frame)
        fitMaterialPickerLayout(root, InputConfiguration())
        val grid = inflater.inflate(Material.layout.mtrl_calendar_days_of_week, FrameLayout(context), false) as GridView
        grid.numColumns = 7
        grid.adapter = ArrayAdapter(context, Material.layout.mtrl_calendar_day_of_week, (1..7).map { it.toString() })
        grid.place(944 - frame.paddingStart - frame.paddingEnd)
        assertEquals(7, grid.childCount)
        val days = (0 until grid.childCount).map { grid.getChildAt(it) }.sortedBy { it.left }
        assertTrue(days.all { it.width == 126 })
        assertEquals(0, days.first().left)
        assertEquals(grid.width, days.last().right)
        days.zipWithNext().forEach { (a, b) -> assertTrue(a.right <= b.left) }
      }
    }
  }

  @Test fun monthPageExpandsAfterAnEarlyShortMeasureAndKeepsPortraitDayTargets() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      val settings = Configuration(base.resources.configuration).apply {
        orientation = Configuration.ORIENTATION_PORTRAIT
        densityDpi = 420
        screenWidthDp = 411
        screenHeightDp = 892
      }
      val portrait = ContextThemeWrapper(base.createConfigurationContext(settings), inputDialogTheme(false))
      val compact = ContextThemeWrapper(base.createConfigurationContext(Configuration(settings).apply {
        orientation = Configuration.ORIENTATION_LANDSCAPE
        screenWidthDp = settings.screenHeightDp
        screenHeightDp = settings.screenWidthDp
      }), inputDialogTheme(false))
      val day = portrait.resources.getDimensionPixelSize(Material.dimen.mtrl_calendar_day_height)
      assertTrue(compact.resources.getDimensionPixelSize(Material.dimen.mtrl_calendar_day_height) < day)
      val pages = RecyclerView(portrait).apply {
        id = Material.id.mtrl_calendar_months
        layoutManager = LinearLayoutManager(portrait, RecyclerView.HORIZONTAL, false)
      }
      // LayoutInflater asks the parent to resolve each cell's dimensions.
      val cells = GridView(compact).apply {
        id = Material.id.month_grid
        numColumns = 7
        adapter = ArrayAdapter(compact, Material.layout.mtrl_calendar_day, (1..42).map { it.toString() })
      }
      pages.adapter = object : RecyclerView.Adapter<RecyclerView.ViewHolder>() {
        override fun getItemCount() = 1
        override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): RecyclerView.ViewHolder {
          val page = FrameLayout(portrait).apply {
            layoutParams = RecyclerView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            addView(cells)
          }
          return object : RecyclerView.ViewHolder(page) {}
        }
        override fun onBindViewHolder(holder: RecyclerView.ViewHolder, position: Int) = Unit
      }
      fitMaterialMonthPages(pages)
      fun placeWeeks(rows: Int) {
        pages.measure(View.MeasureSpec.makeMeasureSpec(7 * day, View.MeasureSpec.EXACTLY),
          View.MeasureSpec.makeMeasureSpec(rows * day, View.MeasureSpec.EXACTLY))
        pages.layout(0, 0, 7 * day, rows * day)
      }
      placeWeeks(2)
      placeWeeks(6)
      assertEquals(6 * day, cells.height)
      assertEquals(42, cells.childCount)
      for (i in 0 until cells.childCount) {
        val cell = cells.getChildAt(i)
        assertEquals(day, cell.width)
        assertEquals(day, cell.height)
        assertEquals(i / 7 * day, cell.top)
      }
    }
  }

  @Test fun calendarAnnouncesTheInitialSelectionAndRebindsItAfterPickingAndChangingModes() {
    val runner = InstrumentationRegistry.getInstrumentation()
    checkNotNull(runner.uiAutomation.serviceInfo)
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialDatePicker<*>
      val start = Calendar.getInstance().apply {
        clear()
        set(2026, Calendar.DECEMBER, 19, 12, 0)
      }
      fun utc(day: Int) = Calendar.getInstance(TimeZone.getTimeZone("UTC")).apply {
        clear()
        set(2026, Calendar.DECEMBER, day)
      }.timeInMillis
      scenario.onActivity { activity ->
        val manager = activity.supportFragmentManager
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        MaterialDatePresentation().open(manager, context, InputConfiguration().apply {
          label = "Starts at"
          value = start.timeInMillis.toString()
        }) { error("Inspecting the calendar must not confirm the date") }
        manager.executePendingTransactions()
        picker = manager.fragments.filterIsInstance<MaterialDatePicker<*>>().single()
      }
      fun checkSelection(day: Int, choose: Int? = null) {
        runner.waitForIdleSync()
        scenario.onActivity {
          val selected = mutableListOf<Long>()
          var next: View? = null
          for (grid in picker.requireView().allViews.filterIsInstance<GridView>()) {
            if (grid.id != Material.id.month_grid) continue
            for (i in 0 until grid.childCount) {
              val date = grid.getItemAtPosition(grid.firstVisiblePosition + i) as? Long ?: continue
              val cell = grid.getChildAt(i)
              val info = cell.createAccessibilityNodeInfo()
              if (info.isSelected) selected.add(date)
              if (choose != null && date == utc(choose)) next = cell
            }
          }
          assertEquals(utc(day), picker.selection)
          assertEquals(listOf(utc(day)), selected)
          if (choose != null) {
            assertTrue(requireNotNull(next).performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null))
          }
        }
      }
      checkSelection(19, choose = 20)
      checkSelection(20)
      repeat(2) {
        scenario.onActivity {
          picker.requireView().findViewById<View>(Material.id.mtrl_picker_header_toggle).performClick()
        }
        runner.waitForIdleSync()
      }
      checkSelection(20)
      scenario.onActivity { picker.dismissNow() }
    }
  }

  @Test fun enlargedDatesKeepTheNormalTitleInsetAndTheWholeSelection() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      fun insets(range: Boolean) = listOf(1f, 2f).map { scale ->
        val settings = Configuration(base.resources.configuration).apply {
          orientation = Configuration.ORIENTATION_PORTRAIT
          fontScale = scale
        }
        val context = ContextThemeWrapper(base.createConfigurationContext(settings), inputDialogTheme(false))
        val root = LayoutInflater.from(context).inflate(Material.layout.mtrl_picker_dialog, FrameLayout(context), false)
        val title = root.findViewById<TextView>(Material.id.mtrl_picker_title_text)
        val date = root.findViewById<TextView>(Material.id.mtrl_picker_header_selection_text)
        title.text = if (range) "Trip" else "Meeting"
        date.text = if (range) "Start date – End date" else "Feb 28, 2024"
        TextViewCompat.setFirstBaselineToTopHeight(title,
          root.resources.getDimensionPixelSize(Material.dimen.mtrl_calendar_title_baseline_to_top))
        TextViewCompat.setFirstBaselineToTopHeight(date,
          root.resources.getDimensionPixelSize(Material.dimen.mtrl_calendar_selection_text_baseline_to_top))
        val width = Math.round(360 * context.resources.displayMetrics.density)
        root.place(width)
        val separation = date.top + date.baseline - title.top - title.baseline
        repeat(2) {
          keepCalendarTitleInset(root)
          root.place(width)
          assertEquals(separation, date.top + date.baseline - title.top - title.baseline)
          assertTrue(date.bottom <= (date.parent as View).height)
        }
        title.top + title.paddingTop
      }
      for (range in listOf(false, true)) {
        val (normal, large) = insets(range)
        assertTrue("Title inset at normal and large text (range=$range): $normal, $large",
          normal > 0 && large >= normal - 2)
      }
    }
  }

  @Test fun calendarHeaderSeparatesTitleAndSelectionWithoutMovingEitherBaseline() {
    val runner = InstrumentationRegistry.getInstrumentation()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var picker: MaterialDatePicker<Long>
      lateinit var title: TextView
      lateinit var selection: TextView
      scenario.onActivity { activity ->
        picker = MaterialDatePicker.Builder.datePicker()
          .setTheme(inputDialogTheme(false))
          .setTitleText("Starts at")
          .setSelection(MaterialDatePicker.todayInUtcMilliseconds())
          .build()
        picker.showNow(activity.supportFragmentManager, "calendar-header")
        val root = picker.requireView()
        title = root.findViewById(Material.id.mtrl_picker_title_text)
        selection = root.findViewById(Material.id.mtrl_picker_header_selection_text)
        // FragmentActivity lacks the app's AppCompat text factory.
        TextViewCompat.setFirstBaselineToTopHeight(title,
          root.resources.getDimensionPixelSize(Material.dimen.mtrl_calendar_title_baseline_to_top))
        TextViewCompat.setFirstBaselineToTopHeight(selection,
          root.resources.getDimensionPixelSize(Material.dimen.mtrl_calendar_selection_text_baseline_to_top))
      }
      runner.waitForIdleSync()
      var titleLine = 0
      var selectionLine = 0
      scenario.onActivity {
        assertTrue(title.height > 0 && selection.height > 0)
        titleLine = title.top + title.baseline
        selectionLine = selection.top + selection.baseline
      }
      repeat(2) {
        scenario.onActivity { fitMaterialPickerLayout(picker.requireView(), InputConfiguration()) }
        // Fitting the grid schedules layout. Moving the selection's padding to
        // its margin during that pass schedules a second traversal.
        runner.waitForIdleSync()
        scenario.onActivity {
          assertTrue("Title ends at ${title.bottom}, selection begins at ${selection.top}",
            title.bottom <= selection.top)
          assertEquals(titleLine, title.top + title.baseline)
          assertEquals(selectionLine, selection.top + selection.baseline)
        }
      }
      scenario.onActivity { picker.dismissNow() }
    }
  }

  @Test fun enlargedArabicWeekdaysFitWithoutTakingSpaceFromTheLastWeek() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      val settings = Configuration(base.resources.configuration).apply {
        orientation = Configuration.ORIENTATION_LANDSCAPE
        setLocale(Locale.forLanguageTag("ar"))
        fontScale = 2f
      }
      val context = ContextThemeWrapper(base.createConfigurationContext(settings), inputDialogTheme(true))
      val calendar = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
      val grid = LayoutInflater.from(context).inflate(Material.layout.mtrl_calendar_days_of_week, calendar, false) as GridView
      val labels = listOf("س", "ح", "ن", "ث", "ر", "خ", "ج")
      grid.numColumns = labels.size
      grid.adapter = ArrayAdapter(context, Material.layout.mtrl_calendar_day_of_week, labels)
      calendar.addView(grid)
      val initial = grid.layoutParams.height
      val width = (336 * context.resources.displayMetrics.density).toInt()
      calendar.minimumHeight = initial + 600
      fitMaterialWeekdays(calendar)
      calendar.place(width)
      calendar.place(width)
      assertEquals(labels.size, grid.childCount)
      assertTrue(grid.height > initial)
      assertEquals(600, calendar.minimumHeight - grid.height)
      for ((index, label) in labels.withIndex()) {
        val text = grid.getChildAt(index) as TextView
        assertEquals(label, text.text.toString())
        val ink = Rect()
        text.paint.getTextBounds(label, 0, label.length, ink)
        ink.offset(0, text.top + text.baseline)
        assertTrue("Weekday $label must be fully visible in the row", ink.top >= 0 && ink.bottom <= grid.height)
      }
    }
  }

  @Test fun oneSidedLimitsOutsideTheDefaultCalendarOpenAtTheLegalDay() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val manager = activity.supportFragmentManager
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val presentation = MaterialDatePresentation()
        fun noon(year: Int) = Calendar.getInstance().apply {
          clear()
          set(year, Calendar.JUNE, 18, 12, 0)
        }.timeInMillis
        for (year in listOf(1800, 2200)) {
          val bound = noon(year)
          val config = InputConfiguration().apply {
            value = noon(2026).toString()
            if (year == 1800) max = bound.toDouble() else min = bound.toDouble()
          }
          val changes = mutableListOf<String>()
          presentation.open(manager, context, config) { changes.add(it) }
          manager.executePendingTransactions()
          val date = manager.fragments.filterIsInstance<MaterialDatePicker<*>>().single()
          val expected = Calendar.getInstance(TimeZone.getTimeZone("UTC")).apply {
            clear()
            set(year, Calendar.JUNE, 18)
          }.timeInMillis
          assertEquals(expected, date.selection)
          date.requireView().findViewById<View>(Material.id.confirm_button).performClick()
          manager.executePendingTransactions()
          assertEquals(listOf(bound.toString()), changes)
        }
      }
    }
  }

  @Test fun sameDayAvailabilityChangesKeepTheCalendarButCommitWithinTheLatestBounds() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val manager = activity.supportFragmentManager
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val noon = Calendar.getInstance().apply {
          clear()
          set(2026, Calendar.JUNE, 18, 12, 0)
        }.timeInMillis
        for (shift in listOf(-60000L, 60000L)) {
          val presentation = MaterialDatePresentation()
          val changes = mutableListOf<String>()
          fun config(at: Long) = InputConfiguration().apply {
            value = noon.toString()
            if (shift < 0) max = at.toDouble() else min = at.toDouble()
          }
          val initial = config(noon)
          presentation.open(manager, context, initial) { changes.add(it) }
          manager.executePendingTransactions()
          val calendar = manager.fragments.filterIsInstance<MaterialDatePicker<*>>().single()
          presentation.update(initial, config(noon + shift))
          manager.executePendingTransactions()
          assertSame(calendar, manager.fragments.single())
          val confirm = calendar.requireView().findViewById<View>(Material.id.confirm_button)
          repeat(3) { confirm.performClick() }
          manager.executePendingTransactions()
          assertEquals(listOf((noon + shift).toString()), changes)
        }
      }
    }
  }

  @Test fun aNewControlledValueRejectsConfirmationFromThePreviousAppointment() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val manager = activity.supportFragmentManager
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val initial = InputConfiguration().apply {
          mode = "datetime"
          value = System.currentTimeMillis().toString()
        }
        val next = InputConfiguration().apply {
          mode = "datetime"
          value = (initial.value.toLong() + 86400000).toString()
        }
        val presentation = MaterialDatePresentation()
        val changes = mutableListOf<String>()
        presentation.open(manager, context, initial) { changes.add(it) }
        manager.executePendingTransactions()
        manager.fragments.single().requireView().findViewById<View>(Material.id.confirm_button).performClick()
        manager.executePendingTransactions()
        val clock = manager.fragments.filterIsInstance<MaterialTimePicker>().single()
        val confirm = clock.requireView().findViewById<View>(Material.id.material_timepicker_ok_button)
        presentation.update(initial, next)
        repeat(3) { confirm.performClick() }
        manager.executePendingTransactions()
        assertTrue(changes.toString(), changes.isEmpty())
        assertTrue(manager.fragments.isEmpty())
        presentation.open(manager, context, next) { changes.add(it) }
        manager.executePendingTransactions()
        assertTrue(manager.fragments.single() is MaterialDatePicker<*>)
        presentation.dismiss()
        manager.executePendingTransactions()
      }
    }
  }

  @Test fun changingAvailabilityInvalidatesTheCalendarAndTheSecondStageClock() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val manager = activity.supportFragmentManager
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val noon = Calendar.getInstance().apply {
          clear()
          set(2026, Calendar.JUNE, 18, 12, 0)
        }.timeInMillis
        fun bounds(end: Long, mode: String) = InputConfiguration().apply {
          value = noon.toString()
          max = end.toDouble()
          this.mode = mode
        }
        val changes = mutableListOf<String>()
        val presentation = MaterialDatePresentation()
        val initial = bounds(noon, "date")
        presentation.open(manager, context, initial) { changes.add(it) }
        manager.executePendingTransactions()
        val calendar = manager.fragments.filterIsInstance<MaterialDatePicker<*>>().single()
        val later = bounds(noon + 1000, "date")
        presentation.update(initial, later)
        manager.executePendingTransactions()
        assertSame(calendar, manager.fragments.single())
        val tomorrow = bounds(noon + 86400000, "date")
        presentation.update(later, tomorrow)
        manager.executePendingTransactions()
        assertTrue(manager.fragments.isEmpty())
        val booking = bounds(noon + 86400000, "datetime")
        presentation.open(manager, context, booking) { changes.add(it) }
        manager.executePendingTransactions()
        manager.fragments.single().requireView().findViewById<View>(Material.id.confirm_button).performClick()
        manager.executePendingTransactions()
        val clock = manager.fragments.filterIsInstance<MaterialTimePicker>().single()
        val confirm = clock.requireView().findViewById<View>(Material.id.material_timepicker_ok_button)
        presentation.update(booking, bounds(noon, "datetime"))
        repeat(3) { confirm.performClick() }
        manager.executePendingTransactions()
        assertTrue(manager.fragments.isEmpty())
        assertTrue(changes.isEmpty())
      }
    }
  }

  @Test fun namedMenuRowsRetainNativeCollectionPositionsAndReaderSelectionAfterScrolling() {
    val runner = InstrumentationRegistry.getInstrumentation()
    checkNotNull(runner.uiAutomation.serviceInfo)
    val changes = mutableListOf<String>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var dialog: AlertDialog
      val config = InputConfiguration().apply {
        label = "Explore by category"
        value = "0"
        options = (0..150).map { index ->
          InputChoice().apply {
            label = if (index == 1) "Movies" else "Category $index"
            value = index.toString()
            testID = if (index % 3 == 2) null else "category-$index"
          }
        }
      }
      scenario.onActivity { activity ->
        val themed = ContextThemeWrapper(activity, inputDialogTheme(false))
        dialog = createInputChoiceDialog(themed, config) { changes.add(it) }
        dialog.show()
      }
      for (target in listOf(0, 90, 0)) {
        scenario.onActivity { dialog.listView.setSelectionFromTop(target, 0) }
        runner.waitForIdleSync()
        scenario.onActivity {
          val list = dialog.listView
          assertEquals(target, list.firstVisiblePosition)
          assertTrue(list.childCount >= 2)
          for (index in 0 until list.childCount) {
            val position = list.firstVisiblePosition + index
            val node = list.getChildAt(index).createAccessibilityNodeInfo()
            val expected = config.options[position].testID
            if (expected == null) assertTrue(node.viewIdResourceName?.startsWith("category-") != true)
            else assertEquals(expected, node.viewIdResourceName)
            assertEquals(position, requireNotNull(node.collectionItemInfo).rowIndex)
            assertTrue(node.isClickable)
            assertTrue(node.actionList.any { it.id == AccessibilityNodeInfo.ACTION_CLICK })
          }
        }
      }
      scenario.onActivity {
        val movies = dialog.listView.getChildAt(1)
        assertTrue(movies.performAccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, null))
        assertEquals(listOf("1"), changes)
        assertTrue(!dialog.isShowing)
      }
    }
  }

  @Test fun recycledChoiceRowsDropStaleIdentifiersAndIgnoreClicksAfterDismissal() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val changes = mutableListOf<String>()
        val config = InputConfiguration().apply {
          label = "Sort"
          options = listOf("near", "price", "rating").map { key ->
            InputChoice().apply {
              label = key
              value = key
              testID = if (key == "price") null else key
            }
          }
        }
        val dialog = createInputChoiceDialog(context, config) { changes.add(it) }
        dialog.show()
        val list = dialog.listView
        val adapter = list.adapter
        val row = adapter.getView(0, null, list)
        row.inputIdentifier(config.options[0].testID)
        val delegate = requireNotNull(ViewCompat.getAccessibilityDelegate(row))
        assertEquals("near", row.createAccessibilityNodeInfo().viewIdResourceName)
        repeat(128) {
          assertSame(row, adapter.getView(1, row, list))
          row.inputIdentifier(config.options[1].testID)
          val id = row.createAccessibilityNodeInfo().viewIdResourceName
          assertTrue(id != "near" && id != "rating")
          assertSame(row, adapter.getView(2, row, list))
          row.inputIdentifier(config.options[2].testID)
          assertSame(delegate, ViewCompat.getAccessibilityDelegate(row))
          assertEquals("rating", row.createAccessibilityNodeInfo().viewIdResourceName)
        }
        repeat(5) { list.performItemClick(row, 2, adapter.getItemId(2)) }
        assertTrue(!dialog.isShowing)
        assertEquals(listOf("rating"), changes)
      }
    }
  }

  @Test fun pickerAndColorActionsUseTheActiveMaterialPalette() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        for (dark in listOf(false, true)) {
          val context = activity.materialTheme(dark)
          val config = InputConfiguration().apply {
            label = "Color"
            value = "#11ccdd"
            options = listOf(InputChoice().apply { label = "Blue"; value = "#11ccdd" })
          }
          fun checkAction(dialog: AlertDialog, which: Int) {
            val button = dialog.getButton(which)
            assertEquals(MaterialColors.getColor(button, androidx.appcompat.R.attr.colorPrimary), button.currentTextColor)
          }
          val menu = createInputChoiceDialog(context, config) {}
          menu.show()
          checkAction(menu, AlertDialog.BUTTON_NEGATIVE)
          menu.dismiss()
          val editor = showInputColor(context, config) {}
          checkAction(editor, AlertDialog.BUTTON_POSITIVE)
          checkAction(editor, AlertDialog.BUTTON_NEGATIVE)
          editor.dismiss()
        }
      }
    }
  }

  @Test fun repeatedOrCancelledColorConfirmationsCannotCommitStaleEdits() {
    val changes = mutableListOf<String>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        fun editor(hex: String) = showInputColor(context, InputConfiguration().apply {
          label = "Color"
          value = hex
        }) { changes.add(it) }
        val cancelled = editor("#00AABB")
        val stale = cancelled.getButton(AlertDialog.BUTTON_POSITIVE)
        cancelled.dismiss()
        stale.performClick()
        val invalid = editor("#12")
        val disabled = invalid.getButton(AlertDialog.BUTTON_POSITIVE)
        assertTrue(!disabled.isEnabled)
        disabled.performClick()
        assertTrue(invalid.isShowing)
        invalid.dismiss()
        val active = editor("#11CCDD")
        val confirm = active.getButton(AlertDialog.BUTTON_POSITIVE)
        repeat(5) { confirm.performClick() }
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      assertEquals(listOf("#11ccdd"), changes)
    }
  }

  @Test fun queuedClicksOpenOnlyOnePickerAndKeepTheClockReservedUntilDismissed() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val manager = activity.supportFragmentManager
        val context = ContextThemeWrapper(activity, inputDialogTheme(false))
        val config = InputConfiguration().apply {
          mode = "datetime"
          label = "Starts at"
          value = System.currentTimeMillis().toString()
        }
        val changes = mutableListOf<String>()
        val presentation = MaterialDatePresentation()
        fun burst(): DialogFragment {
          repeat(8) { presentation.open(manager, context, config) { changes.add(it) } }
          manager.executePendingTransactions()
          return manager.fragments.filterIsInstance<DialogFragment>().single()
        }
        val date = burst()
        assertTrue(date is MaterialDatePicker<*>)
        val confirmDate = date.requireView().findViewById<View>(Material.id.confirm_button)
        repeat(3) { confirmDate.performClick() }
        manager.executePendingTransactions()
        val clock = manager.fragments.filterIsInstance<MaterialTimePicker>().single()
        assertSame(clock, burst())
        clock.dismissNow()
        assertTrue(changes.isEmpty())
        burst().requireView().findViewById<View>(Material.id.confirm_button).performClick()
        manager.executePendingTransactions()
        val second = manager.fragments.filterIsInstance<MaterialTimePicker>().single()
        val confirmTime = second.requireView().findViewById<View>(Material.id.material_timepicker_ok_button)
        repeat(3) { confirmTime.performClick() }
        manager.executePendingTransactions()
        assertEquals(listOf(config.value), changes)
        assertTrue(burst() is MaterialDatePicker<*>)
        presentation.dismiss()
        manager.executePendingTransactions()
        assertTrue(manager.fragments.isEmpty())
      }
    }
  }
}
