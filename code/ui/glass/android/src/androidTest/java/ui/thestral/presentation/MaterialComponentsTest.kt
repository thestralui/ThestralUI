package ui.thestral.presentation

import android.graphics.Color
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
