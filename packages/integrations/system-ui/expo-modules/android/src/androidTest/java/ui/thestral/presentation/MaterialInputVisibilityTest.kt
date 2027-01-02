package ui.thestral.presentation

import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Rect
import android.view.ContextThemeWrapper
import android.view.LayoutInflater
import android.view.View
import android.view.accessibility.AccessibilityEvent
import android.view.animation.AnimationUtils
import android.view.animation.Transformation
import android.widget.FrameLayout
import android.widget.TextView
import androidx.core.graphics.ColorUtils
import androidx.core.view.allViews
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.R as Material
import com.google.android.material.color.MaterialColors
import com.google.android.material.slider.TickVisibilityMode
import com.google.android.material.textfield.TextInputLayout
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialInputVisibilityTest {
  @Test fun disabledValuesMatchMaterialThroughEnableAndDisable() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (theme in listOf(Material.style.Theme_Material3_Light_NoActionBar, Material.style.Theme_Material3_Dark_NoActionBar)) {
        val context = ContextThemeWrapper(runner.targetContext, theme)
        val button = materialInputButton(context).apply {
          text = "#3A95D5"
          setIconResource(R.drawable.input_add)
        }
        val slider = MaterialRangeSlider(context) { error("Changing appearance must leave the slider untouched") }
        val stockButton = com.google.android.material.button.MaterialButton(context, null,
          Material.attr.materialButtonOutlinedStyle).apply {
          setIconResource(R.drawable.input_add)
        }
        val stockSlider = com.google.android.material.slider.Slider(context)
        for (enabled in listOf(true, false, true)) {
          button.isEnabled = enabled
          slider.applyRange(MaterialInputRange(1.0, 20.0, 1.0), 5.0, enabled)
          val icon = requireNotNull(button.iconTint).getColorForState(button.drawableState, Color.TRANSPARENT)
          val thumb = slider.thumbTintList.getColorForState(slider.drawableState, Color.TRANSPARENT)
          stockButton.isEnabled = enabled
          stockSlider.isEnabled = enabled
          assertEquals(stockButton.currentTextColor, button.currentTextColor)
          assertEquals(requireNotNull(stockButton.iconTint).getColorForState(stockButton.drawableState, Color.TRANSPARENT), icon)
          assertEquals(stockSlider.thumbTintList.getColorForState(stockSlider.drawableState, Color.TRANSPARENT), thumb)
        }
      }
    }
  }

  @Test fun sliderRetainsMaterialTrackColorsAcrossTickVisibilitySizeAndEnabledStates() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (theme in listOf(Material.style.Theme_Material3_Light_NoActionBar, Material.style.Theme_Material3_Dark_NoActionBar)) {
        val context = ContextThemeWrapper(runner.targetContext, theme)
        val slider = MaterialRangeSlider(context) { error("A style change must not edit the value") }
        slider.layoutDirection = View.LAYOUT_DIRECTION_LTR
        val standard = slider.trackInactiveTintList
        val dots = slider.tickInactiveTintList
        val active = slider.trackActiveTintList
        val surface = MaterialColors.getColor(slider, Material.attr.colorSurface)
        val steps = MaterialInputRange(1.0, 20.0, 1.0)
        val continuous = MaterialInputRange(0.0, 1.0, null)
        fun resize(width: Int) {
          slider.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
            View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED))
          slider.layout(0, 0, width, slider.measuredHeight)
        }
        fun checkNative() {
          assertSame(standard, slider.trackInactiveTintList)
          assertSame(dots, slider.tickInactiveTintList)
          assertSame(active, slider.trackActiveTintList)
        }
        slider.applyRange(steps, 5.0, true)
        resize(1200)
        checkNative()
        slider.applyRange(continuous, .25, true)
        checkNative()
        val bitmap = Bitmap.createBitmap(slider.width, slider.height, Bitmap.Config.ARGB_8888)
        try {
          bitmap.eraseColor(surface)
          slider.draw(Canvas(bitmap))
          val rail = slider.trackSidePadding + 3 * slider.trackWidth / 4
          val native = com.google.android.material.slider.Slider(context)
          val inactive = native.trackInactiveTintList.getColorForState(slider.drawableState, Color.TRANSPARENT)
          assertEquals(ColorUtils.compositeColors(inactive, surface), bitmap.getPixel(rail, slider.height / 2))
        } finally {
          bitmap.recycle()
        }
        slider.applyRange(continuous, .25, false)
        checkNative()
        slider.isEnabled = true
        checkNative()
        slider.applyRange(steps, 5.0, true)
        checkNative()
        slider.setTickVisibilityMode(TickVisibilityMode.TICK_VISIBILITY_HIDDEN)
        checkNative()
        slider.setTickVisibilityMode(TickVisibilityMode.TICK_VISIBILITY_AUTO_HIDE)
        checkNative()
        resize(180)
        checkNative()
        resize(1200)
        checkNative()
        slider.applyRange(MaterialInputRange(2.0, 2.0, null), 2.0, true)
        checkNative()
      }
    }
  }

  @Test fun focusRevealsOnlyTheNewChoiceEvenWithoutTestIdentifiers() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, inputDialogTheme(false))
      val group = materialSegmentGroup(context)
      val strip = MaterialSegmentScroll(context, group)
      repeat(3) {
        val segment = materialSegmentButton(context)
        group.addView(segment, 220, 120)
        segment.inputIdentifier(null, revealOnFocus = true)
      }
      val exact = View.MeasureSpec.EXACTLY
      strip.measure(View.MeasureSpec.makeMeasureSpec(300, exact), View.MeasureSpec.makeMeasureSpec(120, exact))
      strip.layout(0, 0, 300, 120)
      val middle = group.getChildAt(1)
      assertTrue(middle.left < strip.width && middle.right > strip.width)
      middle.sendAccessibilityEvent(AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED)
      assertTrue(middle.left >= strip.scrollX && middle.right <= strip.scrollX + strip.width)
      strip.scrollTo(0, 0)
      middle.sendAccessibilityEvent(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
      assertEquals(0, strip.scrollX)
    }
  }

  @Test fun colorEditorEntryMatchesTheMaterialWindowAnimationAtEveryFrame() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        for (dark in listOf(false, true)) {
          val context = ContextThemeWrapper(activity, inputDialogTheme(dark))
          val dialog = showInputColor(context, InputConfiguration().apply {
            label = "Color"
            value = "#6b51ff"
            this.dark = dark
          }) {}
          try {
            val style = requireNotNull(dialog.window).attributes.windowAnimations
            val attrs = context.obtainStyledAttributes(style, intArrayOf(android.R.attr.windowEnterAnimation))
            val id = try { attrs.getResourceId(0, 0) } finally { attrs.recycle() }
            val peer = com.google.android.material.dialog.MaterialAlertDialogBuilder(context).setTitle("Color").create()
            peer.show()
            val stockStyle = try { requireNotNull(peer.window).attributes.windowAnimations } finally { peer.dismiss() }
            assertEquals(stockStyle, style)
            val stock = AnimationUtils.loadAnimation(context, id).apply {
              initialize(1200, 900, 2560, 1600)
              startTime = 0L
            }
            val entry = AnimationUtils.loadAnimation(context, id)
            entry.initialize(1200, 900, 2560, 1600)
            entry.startTime = 0L
            val frame = Transformation()
            val duration = entry.computeDurationHint()
            assertTrue(duration > 0)
            for (sample in 0..10) {
              frame.clear()
              entry.getTransformation(duration * sample / 10, frame)
              val expected = Transformation()
              stock.getTransformation(duration * sample / 10, expected)
              assertEquals("Window geometry $sample/10", expected.matrix, frame.matrix)
              assertEquals(expected.alpha, frame.alpha, 0f)
            }
            assertEquals(1f, frame.alpha, 0.001f)
          } finally {
            dialog.dismiss()
          }
        }
      }
    }
  }

  @Test fun colorHintStaysInsideTheReaderOutlineThroughInvalidAndCorrectedEdits() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        for (dark in listOf(false, true)) {
          val context = ContextThemeWrapper(activity, inputDialogTheme(dark))
          val dialog = showInputColor(context, InputConfiguration().apply {
            label = "Color"
            value = "#6b51ff"
            this.dark = dark
          }) {}
          try {
            val field = requireNotNull(dialog.window).decorView.allViews.filterIsInstance<TextInputLayout>().single()
            val input = requireNotNull(field.editText)
            for (draft in listOf("#80FFAABB", "#3A95D5")) {
              input.setText(draft)
              assertEquals(TextInputLayout.BOX_BACKGROUND_FILLED, field.boxBackgroundMode)
              assertTrue(field.boxCollapsedPaddingTop > field.boxStrokeWidthFocused)
              assertTrue(input.paddingTop > field.boxCollapsedPaddingTop)
              val node = input.createAccessibilityNodeInfo()
              assertEquals("#RRGGBB", node.hintText?.toString())
              assertEquals(draft, node.text?.toString())
              assertEquals(draft.length != 7, node.isContentInvalid)
            }
          } finally {
            dialog.dismiss()
          }
        }
      }
    }
  }

  @Test fun colorEditorUsesMaterialRailAndWindowMetricsInWideWindows() {
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        for (dark in listOf(false, true)) {
          val settings = Configuration(activity.resources.configuration).apply { screenWidthDp = 1280 }
          val context = ContextThemeWrapper(activity, inputDialogTheme(dark)).apply {
            applyOverrideConfiguration(settings)
          }
          val dialog = showInputColor(context, InputConfiguration().apply {
            label = "Color"
            value = "#6b51ff"
            this.dark = dark
          }) {}
          try {
            val window = requireNotNull(dialog.window)
            val decor = window.decorView
            val insets = Rect()
            decor.background?.getPadding(insets)
            val peer = com.google.android.material.dialog.MaterialAlertDialogBuilder(context).setTitle("Color").show()
            try {
              val peerWindow = requireNotNull(peer.window)
              assertEquals(peerWindow.attributes.width, window.attributes.width)
              val stockInsets = Rect()
              peerWindow.decorView.background?.getPadding(stockInsets)
              assertEquals(stockInsets, insets)
            } finally { peer.dismiss() }
            val sliders = decor.allViews.filterIsInstance<MaterialRangeSlider>().toList()
            assertEquals(3, sliders.size)
            val stockSlider = com.google.android.material.slider.Slider(context)
            for (slider in sliders) {
              assertEquals(stockSlider.trackInactiveTintList.defaultColor, slider.trackInactiveTintList.defaultColor)
              assertEquals(stockSlider.trackActiveTintList.defaultColor, slider.trackActiveTintList.defaultColor)
            }
          } finally {
            dialog.dismiss()
          }
        }
      }
    }
  }

  @Test fun landscapeDateKeepsTheHeadingClearWhenThereIsTooLittleBaselinePadding() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val base = runner.targetContext
      for (locale in listOf(Locale.US, Locale.forLanguageTag("ar"))) {
        val settings = Configuration(base.resources.configuration).apply {
          orientation = Configuration.ORIENTATION_LANDSCAPE
          densityDpi = 320
          screenWidthDp = 1280
          screenHeightDp = 800
          setLocale(locale)
        }
        val context = ContextThemeWrapper(base.createConfigurationContext(settings), inputDialogTheme(false))
        val root = LayoutInflater.from(context).inflate(Material.layout.mtrl_picker_dialog, FrameLayout(context), false)
        val title = root.findViewById<TextView>(Material.id.mtrl_picker_title_text)
        val date = root.findViewById<TextView>(Material.id.mtrl_picker_header_selection_text)
        title.text = "Start"
        date.text = "19 Dec 2026"
        date.setPaddingRelative(0, 1, 0, 0)
        fun layout() {
          val exact = View.MeasureSpec.EXACTLY
          root.measure(View.MeasureSpec.makeMeasureSpec(1100, exact), View.MeasureSpec.makeMeasureSpec(900, exact))
          root.layout(0, 0, 1100, 900)
        }
        layout()
        assertTrue(title.bottom > date.top + date.paddingTop)
        repeat(2) {
          fitMaterialPickerLayout(root, InputConfiguration())
          layout()
          assertTrue(title.bottom <= date.top)
          assertTrue(date.height > 0 && date.bottom <= (date.parent as View).height)
        }
      }
    }
  }
}
