package ui.thestral.presentation

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Rect
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.view.accessibility.AccessibilityNodeInfo
import android.view.MotionEvent
import android.view.View
import android.widget.FrameLayout
import android.widget.ImageView
import androidx.core.view.ViewCompat
import androidx.core.view.allViews
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import com.facebook.react.uimanager.RootView
import com.facebook.react.views.view.ReactViewGroup
import com.google.android.material.R as M
import com.google.android.material.card.MaterialCardView
import com.google.android.material.checkbox.MaterialCheckBox
import com.google.android.material.color.MaterialColors
import com.google.android.material.divider.MaterialDivider
import com.google.android.material.progressindicator.CircularProgressIndicator
import com.google.android.material.progressindicator.LinearProgressIndicator
import com.google.android.material.radiobutton.MaterialRadioButton
import com.google.android.material.tabs.TabLayout
import com.google.android.material.textfield.TextInputEditText
import com.google.android.material.textfield.TextInputLayout
import com.google.android.material.textview.MaterialTextView
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

@Suppress("DEPRECATION")
class MaterialComponentsTest {
  private fun onMain(test: (ReactApplicationContext, AppContext) -> Unit) {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      ReactNativeFeatureFlagsForTests.setUp()
      val context: ReactApplicationContext = object : BridgeReactContext(runner.targetContext) {
        override fun isBridgeless() = true
        override fun getNativeModules() = emptyList<com.facebook.react.bridge.NativeModule>()
      }
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(context))
      test(context, app)
    }
  }

  private fun View.fit(widthDp: Int, heightDp: Int) {
    val w = (widthDp * resources.displayMetrics.density).roundToInt()
    val h = (heightDp * resources.displayMetrics.density).roundToInt()
    measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY))
    layout(0, 0, w, h)
    assertEquals(w, width)
    assertEquals(h, height)
  }

  @Test fun containKeepsImageViewFractionalCenterInWideAndTallFrames() = onMain { context, _ ->
    val source = object : ColorDrawable(Color.WHITE) {
      override fun getIntrinsicWidth() = 120
      override fun getIntrinsicHeight() = 90
    }
    val stock = ImageView(context).apply {
      scaleType = ImageView.ScaleType.FIT_CENTER
      setImageDrawable(source)
    }
    for (bounds in listOf(Rect(0, 0, 241, 130), Rect(0, 0, 87, 151))) {
      stock.layout(bounds.left, bounds.top, bounds.right, bounds.bottom)
      val transform = ImageViewFitCenter.getTransform(Matrix(), bounds, source.intrinsicWidth, source.intrinsicHeight, 0f, 0f)
      assertEquals(stock.imageMatrix, transform)
    }
  }

  @Test fun brushRecomputesItsSegmentWhenTheFrameChanges() = onMain { context, app ->
    val brush = MaterialGradientView(context, app)
    brush.configure(GradientConfiguration().apply {
      colors = listOf(Color.RED, Color.GREEN, Color.BLUE)
      positions = listOf(0f, .25f, 1f)
      start = listOf(.2f, .5f)
      end = listOf(.8f, .5f)
    })
    for (width in listOf(80, 160)) {
      brush.fit(width, 30)
      val bitmap = Bitmap.createBitmap(brush.width, brush.height, Bitmap.Config.ARGB_8888)
      brush.draw(Canvas(bitmap))
      assertEquals(Color.RED, bitmap.getPixel(0, 1))
      assertEquals(Color.BLUE, bitmap.getPixel(brush.width - 1, 1))
      assertTrue(Color.green(bitmap.getPixel((brush.width * .35f).toInt(), 1)) > 245)
      bitmap.recycle()
    }
  }

  @Test fun materialCenterResolvesOnlyHalfPixelTiesAndPreservesTouchBounds() = onMain { context, app ->
    val parent = ReactViewGroup(context)
    val host = MaterialActionView(context, app)
    parent.addView(host)
    host.configure(MaterialActionConfig().apply { title = "Save" })
    parent.layout(0, 0, 300, 200)
    fun place(x: Int, y: Int, w: Int, h: Int) {
      host.layout(x, y, x + w, y + h)
      host.viewTreeObserver.dispatchOnPreDraw()
      assertEquals(w, host.width)
      assertEquals(h, host.height)
    }
    place(51, 26, 199, 149)
    assertEquals(50, host.left)
    assertEquals(25, host.top)
    // A parent resize may keep the previous rounded Yoga origin.
    parent.layout(0, 0, 301, 201)
    host.viewTreeObserver.dispatchOnPreDraw()
    assertEquals(51, host.left)
    assertEquals(26, host.top)
    parent.layout(0, 0, 300, 200)
    host.viewTreeObserver.dispatchOnPreDraw()
    assertEquals(50, host.left)
    assertEquals(25, host.top)
    parent.layout(0, 0, 299, 199)
    host.viewTreeObserver.dispatchOnPreDraw()
    assertEquals(50, host.left)
    assertEquals(25, host.top)
    parent.layout(0, 0, 300, 200)
    place(51, 26, 199, 149)
    place(50, 25, 200, 150)
    assertEquals(50, host.left)
    assertEquals(25, host.top)
    place(0, 11, 199, 149)
    assertEquals(0, host.left)
    assertEquals(11, host.top)
  }

  @Test fun paddedSurfaceCentersItsFillAndBodyAsOneFrame() = onMain { context, app ->
    val page = ReactViewGroup(context)
    val panel = ReactViewGroup(context)
    val label = MaterialLabelView(context, app)
    page.addView(panel)
    panel.addView(label)
    label.configure(MaterialLabelConfiguration().apply { typography = "bodyLarge"; text = "Cabin" })
    page.layout(0, 0, 400, 280)
    panel.layout(95, 81, 305, 200)
    label.layout(20, 20, 190, 99)
    label.viewTreeObserver.dispatchOnPreDraw()
    assertEquals(95, panel.left)
    assertEquals(80, panel.top)
    assertEquals(20, label.top)
    page.layout(0, 0, 400, 281)
    label.viewTreeObserver.dispatchOnPreDraw()
    assertEquals(81, panel.top)
    assertEquals(20, label.top)
  }

  @Test fun staticLabelsFollowMaterialTextAppearanceAndLinkSemantics() = onMain { context, app ->
    val host = MaterialLabelView(context, app)
    for (night in listOf(false, true)) {
      val config = MaterialLabelConfiguration().apply {
        text = "Station"
        label = "Rail station"
        dark = night
      }
      host.identifier = "station"
      host.configure(config)
      val label = host.getChildAt(0) as MaterialTextView
      val stock = MaterialTextView(context.materialTheme(night))
      assertEquals(stock.textSize, label.textSize, 0f)
      assertEquals(stock.currentTextColor, label.currentTextColor)
      assertFalse(label.isTextSelectable)
      assertEquals("Station", label.text.toString())
      assertEquals("Rail station", label.contentDescription)
      assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_YES, label.importantForAccessibility)
      assertEquals("station", label.tag)
      assertEquals("station", label.createAccessibilityNodeInfo().viewIdResourceName)
      assertEquals("station", label.getTag(com.facebook.react.R.id.react_test_id))
      assertEquals(null, host.tag)
      host.identifier = null
      assertEquals(null, label.getTag(com.facebook.react.R.id.react_test_id))
      config.label = null
      host.configure(config)
      assertEquals(null, label.tag)
      assertEquals(null, label.contentDescription)
      assertEquals(null, label.createAccessibilityNodeInfo().viewIdResourceName)
      host.identifier = "link"
      config.typography = "link"
      config.href = "https://example.org/"
      config.accessible = false
      host.configure(config)
      val link = host.getChildAt(0) as MaterialTextView
      assertEquals("link", link.tag)
      assertEquals(config.href, link.urls.single().url)
      assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO, link.importantForAccessibility)
      config.typography = "badge"
      config.text = "24"
      host.configure(config)
      val badge = host.getChildAt(0) as MaterialTextView
      assertFalse(badge.includeFontPadding)
      assertEquals(MaterialColors.getColor(badge, M.attr.colorOnError), badge.currentTextColor)
      assertTrue(badge.minHeight >= badge.textSize)
    }
  }

  @Test fun progressFitsANarrowCardAndRestoresItsMaterialThemeAfterOverrides() = onMain { context, app ->
    val host = MaterialProgressView(context, app)
    for (night in listOf(false, true)) {
      host.configuration = ProgressConfiguration().apply { value = 0.6; dark = night }
      host.update()
      host.fit(120, 4)
      val bar = host.getChildAt(0) as LinearProgressIndicator
      val reference = LinearProgressIndicator(context.materialTheme(night))
      assertEquals(host.width, bar.width)
      assertEquals(6000, bar.progress)
      assertEquals(reference.trackColor, bar.trackColor)
      assertEquals(reference.indicatorColor.first(), bar.indicatorColor.first())
      host.track = Color.BLUE
      host.tint = Color.YELLOW
      host.configuration.indeterminate = true
      host.update()
      assertTrue(bar.isIndeterminate)
      assertEquals(Color.BLUE, bar.trackColor)
      assertEquals(Color.YELLOW, bar.indicatorColor.first())
      host.configuration.indeterminate = false
      host.configuration.value = 1.2
      host.track = null
      host.tint = null
      host.update()
      assertFalse(bar.isIndeterminate)
      assertEquals(bar.max, bar.progress)
      assertEquals(reference.trackColor, bar.trackColor)
      assertEquals(reference.indicatorColor.first(), bar.indicatorColor.first())
    }
  }

  @Test fun linearProgressAppliesAndRemovesThicknessOnBothThemes() = onMain { context, app ->
    val host = MaterialProgressView(context, app)
    for (night in listOf(false, true)) {
      host.configuration = ProgressConfiguration().apply { dark = night }
      host.update()
      val bar = host.getChildAt(0) as LinearProgressIndicator
      val original = bar.trackThickness
      host.configuration.trackThickness = 12.0
      host.update()
      host.fit(120, 12)
      assertEquals((12 * context.resources.displayMetrics.density).roundToInt(), bar.trackThickness)
      assertEquals(bar.trackThickness, bar.height)
      host.configuration.indeterminate = true
      host.update()
      assertEquals(bar.height, bar.trackThickness)
      host.configuration.trackThickness = null
      host.update()
      assertEquals(original, bar.trackThickness)
      assertSame(bar, host.getChildAt(0))
    }
  }

  @Test fun circularProgressUsesTheMaterialRingAndCanReturnToALinearTrack() = onMain { context, app ->
    val host = MaterialProgressView(context, app)
    host.configuration = ProgressConfiguration().apply { circular = "large"; indeterminate = true }
    host.update()
    val ring = host.getChildAt(0) as CircularProgressIndicator
    assertTrue(ring.isIndeterminate)
    val reference = CircularProgressIndicator(context.materialTheme(false))
    assertEquals(reference.indicatorSize, ring.indicatorSize)
    assertEquals(reference.indicatorColor.first(), ring.indicatorColor.first())
    host.configuration.circular = "small"
    host.tint = Color.BLUE
    host.update()
    val compact = host.getChildAt(0) as CircularProgressIndicator
    assertTrue(compact.indicatorSize < ring.indicatorSize)
    assertEquals(Color.BLUE, compact.indicatorColor.first())
    host.configuration.circular = null
    host.update()
    assertTrue(host.getChildAt(0) is LinearProgressIndicator)
  }

  @Test fun horizontalAndVerticalDividersUseMaterialThicknessAndOutlineVariant() = onMain { context, app ->
    val host = MaterialDividerView(context, app)
    for (night in listOf(false, true)) for (verticalAxis in listOf(false, true)) {
      host.configure(DividerConfiguration().apply { dark = night; vertical = verticalAxis })
      if (verticalAxis) host.fit(1, 48) else host.fit(160, 1)
      val divider = host.getChildAt(0) as MaterialDivider
      assertEquals(divider.dividerThickness, if (verticalAxis) divider.width else divider.height)
      assertEquals(host.width, divider.width)
      assertEquals(host.height, divider.height)
      assertEquals(MaterialColors.getColor(divider, M.attr.colorOutlineVariant), divider.dividerColor)
    }
  }

  @Test fun listItemHasOneAccessibleRowWithAMaterialRippleAndTwoAccessories() = onMain { context, app ->
    val host = MaterialListItemView(context, app)
    for (night in listOf(false, true)) {
      val config = ListItemConfiguration().apply {
        dark = night
        title = "Inbox"
        subtitle = "Unread"
        image = "star"
        accessory = "disclosure"
        interactive = true
        separator = true
      }
      host.configure(config)
      host.fit(160, 72)
      val row = host.getChildAt(0)
      assertEquals(host.width, row.width)
      assertNull(row.background)
      assertTrue(row.foreground is RippleDrawable)
      assertTrue(row.isClickable)
      assertEquals("Inbox, Unread", row.contentDescription)
      assertEquals(listOf("Inbox", "Unread"), row.allViews.filterIsInstance<MaterialTextView>().map { it.text }.toList())
      for (label in row.allViews.filterIsInstance<MaterialTextView>()) {
        assertFalse(label.includeFontPadding)
        assertTrue(label.minHeight >= label.lineHeight)
      }
      val images = row.allViews.filterIsInstance<ImageView>().filter { it.visibility == View.VISIBLE }.toList()
      assertEquals(2, images.size)
      assertTrue(images.all { it.drawable != null && it.left >= 0 && it.right <= row.width })
      val divider = row.allViews.filterIsInstance<MaterialDivider>().single()
      assertEquals(host.height, divider.bottom)
      config.direction = "rtl"
      config.title = "A long headline for a narrow column"
      host.configure(config)
      host.fit(160, 72)
      assertEquals(View.LAYOUT_DIRECTION_RTL, row.layoutDirection)
      assertTrue(images.first().left > images.last().left)
      assertTrue(host.naturalHeight > host.height)
      val desired = host.naturalHeight
      host.measure(View.MeasureSpec.makeMeasureSpec(host.width, View.MeasureSpec.EXACTLY),
        View.MeasureSpec.makeMeasureSpec(desired, View.MeasureSpec.EXACTLY))
      host.layout(0, 0, host.measuredWidth, desired)
      val labels = row.allViews.filterIsInstance<MaterialTextView>().toList()
      assertTrue(labels.all { it.textAlignment == View.TEXT_ALIGNMENT_VIEW_START })
      assertTrue(labels.first().lineCount > 1)
      assertTrue(labels.sumOf { it.height } <= host.height)
      config.disabled = true
      config.separator = false
      config.accessory = "none"
      host.configure(config)
      assertFalse(row.isEnabled)
      assertEquals(View.GONE, divider.visibility)
      assertEquals(View.GONE, images.last().visibility)
    }
  }

  @Test fun disclosureUsesMaterialTextRippleIndicatorsAndHeadingSemantics() = onMain { context, app ->
    val host = MaterialListItemView(context, app)
    val config = ListItemConfiguration().apply {
      title = "Details"
      expanded = false
      heading = true
      interactive = true
      direction = "rtl"
    }
    host.configure(config)
    host.fit(160, 56)
    val row = host.getChildAt(0)
    assertTrue(ViewCompat.isAccessibilityHeading(row))
    assertTrue(row.foreground is RippleDrawable)
    assertEquals("Details", row.allViews.filterIsInstance<MaterialTextView>().first().text)
    val indicator = row.allViews.filterIsInstance<ImageView>().single { it.visibility == View.VISIBLE }
    assertTrue(indicator.left < row.width / 2)
    val closed = indicator.drawable
    assertTrue(row.createAccessibilityNodeInfo().actionList.contains(AccessibilityNodeInfo.AccessibilityAction.ACTION_EXPAND))
    config.expanded = true
    config.interactive = false
    host.configure(config)
    assertTrue(row.isEnabled)
    assertFalse(row.isClickable)
    assertTrue(indicator.drawable !== closed)
    assertFalse(row.createAccessibilityNodeInfo().actionList.contains(AccessibilityNodeInfo.AccessibilityAction.ACTION_COLLAPSE))
    config.interactive = true
    config.heading = false
    host.configure(config)
    assertFalse(ViewCompat.isAccessibilityHeading(row))
    assertTrue(row.createAccessibilityNodeInfo().actionList.contains(AccessibilityNodeInfo.AccessibilityAction.ACTION_COLLAPSE))
  }

  @Test fun everyCardVariantKeepsReactChildPositionsAndUsesItsNativeShapeAndElevation() = onMain { context, app ->
    val host = MaterialCardHost(context, app)
    val child = View(context)
    host.content.addView(child)
    child.layout(7, 10, 75, 79)
    for (night in listOf(false, true)) for ((kind, attribute) in mapOf(
      "filled" to M.attr.materialCardViewFilledStyle,
      "elevated" to M.attr.materialCardViewElevatedStyle,
      "outlined" to M.attr.materialCardViewOutlinedStyle
    )) {
      host.configure(CardConfiguration().apply { variant = kind; dark = night })
      host.fit(160, 64)
      val card = host.getChildAt(0) as MaterialCardView
      val reference = MaterialCardView(context.materialTheme(night), null, attribute)
      assertEquals(reference.cardBackgroundColor.defaultColor, card.cardBackgroundColor.defaultColor)
      assertEquals(reference.strokeWidth, card.strokeWidth)
      assertEquals(reference.cardElevation, card.cardElevation, 0f)
      assertEquals(reference.radius, card.radius, 0f)
      assertSame(card, host.content.parent)
      assertSame(host.content, child.parent)
      assertEquals(host.width, card.width)
      assertEquals(listOf(7, 10, 75, 79), listOf(child.left, child.top, child.right, child.bottom))
    }
  }

  @Test fun controlStateAndAccessibleNameAreIndependentOfAVisibleLabel() = onMain { context, app ->
    val host = MaterialInputView(context, app)
    for (night in listOf(false, true)) {
      host.applyConfig(InputConfiguration().apply {
        kind = "checkbox"; value = "mixed"; accessibilityLabel = "Select all"; dark = night
      })
      val box = host.getChildAt(0) as MaterialCheckBox
      assertEquals(MaterialCheckBox.STATE_INDETERMINATE, box.checkedState)
      assertEquals("Select all", box.contentDescription)
      host.applyConfig(InputConfiguration().apply { kind = "checkbox"; value = "true"; dark = night })
      assertTrue(box.isChecked)
      host.applyConfig(InputConfiguration().apply {
        kind = "radio"; value = "true"; accessibilityLabel = "Train"; dark = night
      })
      val radio = host.getChildAt(0) as MaterialRadioButton
      assertTrue(radio.isChecked)
      assertEquals("Train", radio.contentDescription)
      assertTrue(radio.text.isEmpty())
      host.applyConfig(InputConfiguration().apply { kind = "radio"; value = "false"; disabled = true; dark = night })
      assertFalse(radio.isEnabled)
      assertFalse(radio.isChecked)
    }
  }

  @Test fun tooltipUsesThePlatformRecognizerAndPreservesReactTouches() = onMain { context, app ->
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val host = MaterialTooltipView(context, app)
      val child = ReactViewGroup(context)
      host.text = "Details"
      host.addView(child, 160, 48)
      host.fit(160, 48)
      assertEquals("Details", host.tooltipText)
      val seen = mutableListOf<Int>()
      child.setOnTouchListener { _, event -> seen.add(event.actionMasked); false }
      for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP)) {
        val event = MotionEvent.obtain(0, 0, action, 15f, 15f, 0)
        try { assertTrue(host.dispatchTouchEvent(event)) } finally { event.recycle() }
      }
      assertEquals(listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP), seen)
      host.text = null
      assertEquals(null, host.tooltipText)
    }
  }

  @Test fun consumedTooltipHoldCancelsNativeAndReactPressThenAllowsANewTap() = onMain { context, app ->
    val host = MaterialTooltipView(context, app)
    val rootEvents = mutableListOf<Int>()
    val root = object : FrameLayout(context), RootView {
      override fun onChildStartedNativeGesture(childView: View?, ev: MotionEvent) {
        assertSame(host, childView)
        rootEvents.add(ev.actionMasked)
      }
      override fun onChildEndedNativeGesture(childView: View, ev: MotionEvent) {
        assertSame(host, childView)
        rootEvents.add(ev.actionMasked)
      }
      override fun handleException(t: Throwable) = throw t
    }
    val childEvents = mutableListOf<Int>()
    val child = ReactViewGroup(context)
    child.setOnTouchListener { _, event -> childEvents.add(event.actionMasked); true }
    root.addView(host)
    host.addView(child, 160, 48)
    host.text = "Details"
    host.fit(160, 48)
    fun dispatch(action: Int) {
      val event = MotionEvent.obtain(0, 0, action, 15f, 15f, 0)
      try { assertTrue(host.dispatchTouchEvent(event)) } finally { event.recycle() }
    }
    // Exercise Android's consumed long-click callback without requiring
    // the standalone test fixture to have an application window token.
    host.setOnLongClickListener { true }
    dispatch(MotionEvent.ACTION_DOWN)
    assertTrue(host.performLongClick(15f, 15f))
    dispatch(MotionEvent.ACTION_UP)
    assertEquals(listOf(MotionEvent.ACTION_CANCEL, MotionEvent.ACTION_UP), rootEvents)
    assertEquals(listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_CANCEL), childEvents)
    childEvents.clear()
    dispatch(MotionEvent.ACTION_DOWN)
    dispatch(MotionEvent.ACTION_UP)
    assertEquals(listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP), childEvents)
    assertEquals(2, rootEvents.size)
  }

  @Test fun tabsFollowControlledSelectionAndScrollIfTheTargetsDoNotFit() = onMain { context, app ->
    val host = MaterialTabsView(context, app)
    for (night in listOf(false, true)) {
      val config = InputConfiguration().apply {
        options = listOf("One", "Two").map { InputChoice().apply { label = it; value = it } }
        dark = night
        value = "One"
      }
      host.configure(config)
      host.fit(160, 48)
      val tabs = host.getChildAt(0) as TabLayout
      assertEquals(host.width, tabs.width)
      assertEquals(0, tabs.selectedTabPosition)
      assertTrue(tabs.getTabAt(0)!!.view.isSelected)
      tabs.getTabAt(1)!!.select()
      config.revision++
      host.configure(config)
      assertEquals(0, tabs.selectedTabPosition)
      config.value = "Two"
      config.options.first().disabled = true
      host.configure(config)
      assertFalse(tabs.getTabAt(0)!!.view.isEnabled)
      assertEquals(1, tabs.selectedTabPosition)
      config.options += listOf("Three", "Four").map { InputChoice().apply { label = it; value = it } }
      host.configure(config)
      host.fit(160, 48)
      assertEquals(TabLayout.MODE_SCROLLABLE, tabs.tabMode)
      assertEquals(host.width, tabs.width)
      assertEquals(1, tabs.selectedTabPosition)
    }
  }

  @Test fun floatingLabelAndPlaceholderUseSeparateOutlinedFieldRoles() = onMain { context, app ->
    val host = MaterialTextFieldView(context, app)
    host.applyConfig(TextFieldConfiguration().apply {
      floatingLabel = "Name"; placeholder = "Ada"; label = "Full name"
    })
    val field = host.getChildAt(0) as TextInputLayout
    assertEquals(TextInputLayout.BOX_BACKGROUND_OUTLINE, field.boxBackgroundMode)
    assertEquals("Name", field.hint)
    assertEquals("Ada", field.placeholderText)
    host.measure(
      View.MeasureSpec.makeMeasureSpec(720, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec(320, View.MeasureSpec.EXACTLY)
    )
    host.layout(0, 0, host.measuredWidth, host.measuredHeight)
    assertTrue(kotlin.math.abs(field.top - (host.height - field.bottom)) <= 1)
    val editor = field.editText as TextInputEditText
    assertEquals("Full name", editor.contentDescription)
    host.applyConfig(TextFieldConfiguration().apply { placeholder = "Name" })
    assertFalse(field.isHintEnabled)
    assertEquals("Name", editor.hint)
  }
}
