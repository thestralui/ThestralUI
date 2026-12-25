package ui.thestral.presentation

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.RectF
import android.os.Bundle
import android.view.MotionEvent
import android.text.Selection
import android.text.Spannable
import android.view.ActionMode
import android.view.View
import android.widget.FrameLayout
import android.widget.TextView
import androidx.core.view.AccessibilityDelegateCompat
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat.AccessibilityActionCompat.ACTION_COLLAPSE
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat.AccessibilityActionCompat.ACTION_EXPAND
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.R as ReactR
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import com.facebook.react.uimanager.ThemedReactContext
import com.google.android.material.button.MaterialButton
import com.google.android.material.chip.Chip
import com.google.android.material.card.MaterialCardView
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.records.recordFromMap
import expo.modules.kotlin.types.ConverterContext
import java.lang.ref.WeakReference
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialActionBridgeTest {
  private class Fixture(val activity: Activity, fontScale: Float) {
    private val context = activity.createConfigurationContext(Configuration().apply { this.fontScale = fontScale })
    private val provider = object : ModulesProvider {
      override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
    }
    // Expo consults the React module registry synchronously when emitting events.
    var onDispatch: () -> Unit = {}
    private val react: ReactApplicationContext = object : BridgeReactContext(activity) {
      override fun isBridgeless() = true
      override fun getNativeModules(): List<com.facebook.react.bridge.NativeModule> {
        onDispatch()
        return emptyList()
      }
    }
    val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
    val themed = ThemedReactContext(react, context.materialTheme(), null, 1)
    val frame = FrameLayout(activity)
    val host = MaterialActionView(themed, app)
    val child get() = host.getChildAt(0) as TextView
    fun dp(value: Int) = (value * themed.resources.displayMetrics.density).roundToInt()

    init {
      frame.addView(host, dp(300), dp(48))
      activity.setContentView(frame)
    }
  }

  private fun mounted(fontScale: Float = 1f, test: (Fixture, ActivityScenario<Activity>) -> Unit) {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scene ->
      lateinit var fixture: Fixture
      scene.onActivity { fixture = Fixture(it, fontScale) }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      test(fixture, scene)
    }
  }

  @Test fun iconReplacementsAnimateInPlaceAndRespectReducedMotion() = mounted { f, scene ->
    val converter = object : ConverterContext {
      override val applicationContext = f.activity.applicationContext
      override val runtime = null
    }
    scene.onActivity {
      fun apply(icon: String, effect: String) = f.host.configure(recordFromMap<MaterialActionConfig>(
        mapOf("title" to "Save", "systemImage" to icon, "symbolEffect" to effect), converter))
      apply("star", "bounce")
      val button = f.child as MaterialActionButton
      assertFalse(button.animatingSymbol)
      for ((name, effect) in listOf("heart" to "bounce", "star" to "pulse", "heart" to "replace")) {
        apply(name, effect)
        assertSame(button, f.child)
        assertTrue(button.animatingSymbol)
        apply(name, effect)
        assertTrue(button.animatingSymbol)
      }
      button.updateSymbol(materialIcon("star"), MaterialSymbolEffect.REPLACE, motion = false)
      assertFalse(button.animatingSymbol)
      assertEquals(255, requireNotNull(button.icon).alpha)
      button.updateSymbol(materialIcon("heart"), null)
      assertFalse(button.animatingSymbol)
    }
  }

  @Test fun detachingARowRetiresItsPopupExactlyOnceBeforeReuse() = mounted { f, scene ->
    scene.onActivity {
      var dismissals = 0
      f.host.menu.items = """[{"id":"row-1","title":"First item"}]"""
      f.host.menu.show(f.host, false, f.themed) { dismissals++ }
      assertTrue(f.host.menu.showing)
      f.frame.removeView(f.host)
      assertFalse(f.host.menu.showing)
      assertEquals(1, dismissals)
      f.host.menu.dismiss()
      assertEquals(1, dismissals)
    }
  }

  @Test fun surfacesFitAsymmetricCornersAndRestoreTintAfterTransparencyChanges() = mounted { f, scene ->
    scene.onActivity {
      val surface = MaterialSurfaceView(f.themed, f.app)
      surface.layout(0, 0, f.dp(80), f.dp(40))
      surface.tintColor = Color.RED
      surface.surfaceColor = Color.BLUE
      surface.materialCorners = listOf(18.0, 0.0, 12.0, 4.0)
      surface.updateSurface()
      val card = surface.getChildAt(0) as MaterialCardView
      assertEquals(Color.RED, card.cardBackgroundColor.defaultColor)
      fun radii() = with(card.shapeAppearanceModel) {
        val bounds = RectF(0f, 0f, surface.width.toFloat(), surface.height.toFloat())
        listOf(topLeftCornerSize, topRightCornerSize, bottomRightCornerSize, bottomLeftCornerSize)
          .map { it.getCornerSize(bounds).roundToInt() }
      }
      assertEquals(listOf(f.dp(18), 0, f.dp(12), f.dp(4)), radii())
      surface.reduced = true
      surface.updateSurface()
      assertEquals(Color.BLUE, card.cardBackgroundColor.defaultColor)
      surface.layout(0, 0, f.dp(80), f.dp(11))
      assertEquals(f.dp(9).toFloat(), radii().first().toFloat(), 1f)
      surface.reduced = false
      surface.updateSurface()
      assertEquals(Color.RED, card.cardBackgroundColor.defaultColor)
      surface.dark = true
      surface.updateSurface()
      assertEquals(Color.RED, (surface.getChildAt(0) as MaterialCardView).cardBackgroundColor.defaultColor)
    }
  }

  @Test fun tintPaintsAfterBlurAndBeforeTheClickableForeground() = mounted { f, scene ->
    scene.onActivity {
      val host = MaterialBlurView(f.themed, f.app)
      val blur = View(f.themed).apply { setBackgroundColor(Color.WHITE) }
      var clicks = 0
      val control = View(f.themed).apply {
        setBackgroundColor(Color.BLUE)
        setOnClickListener { clicks++ }
      }
      host.addView(blur)
      host.addView(control)
      host.layout(0, 0, 80, 40)
      blur.layout(0, 0, 80, 40)
      control.layout(10, 10, 20, 20)
      val image = Bitmap.createBitmap(80, 40, Bitmap.Config.ARGB_8888)
      host.overlayColor = Color.RED
      host.draw(Canvas(image))
      assertEquals(Color.RED, image.getPixel(5, 5))
      assertEquals(Color.BLUE, image.getPixel(12, 12))
      assertSame(host, control.parent)
      assertTrue(control.performClick())
      assertEquals(1, clicks)
      host.overlayColor = null
      host.draw(Canvas(image))
      assertEquals(Color.WHITE, image.getPixel(5, 5))
    }
  }

  @Test fun defaultAndVariantActionsMeasureTypographyBeforeCenteringTheirOpticalFace() = mounted { f, scene ->
    scene.onActivity {
      for (variant in listOf(null, "filled")) {
        fun render(shape: String): MaterialButton {
          f.host.configure(MaterialActionConfig().apply {
            title = "Hi"
            buttonVariant = variant
            controlSize = "xs"
            controlShape = shape
            compactHeight = 30.0
            compactWidth = 72.0
            typography = MaterialTypography().apply { family = "sans-serif"; size = 11.0; weight = "500" }
          })
          f.host.measureAndLayout()
          return f.child as MaterialButton
        }
        val button = render("capsule")
        assertEquals(f.dp(72), button.width)
        assertEquals(f.dp(30), button.height)
        assertEquals(f.dp(11).toFloat(), button.textSize, 1f)
        assertEquals(f.host.width / 2f, button.left + button.width / 2f, 1f)
        assertEquals(f.host.height / 2f, button.top + button.height / 2f, 1f)
        val bounds = RectF(0f, 0f, button.width.toFloat(), button.height.toFloat())
        fun radius(b: MaterialButton) = b.shapeAppearanceModel.topLeftCornerSize.getCornerSize(bounds)
        val round = radius(button)
        assertEquals(button.height / 2f, round, 1f)
        assertTrue(radius(render("roundedRectangle")) < round)
        val circle = render("circle")
        assertEquals(f.dp(30), circle.width)
        assertEquals(circle.height, circle.width)
      }
    }
  }

  @Test fun configuredInkAppliesToTextAndIconsAndPressedFillDoesNotLeakOnReuse() = mounted { f, scene ->
    scene.onActivity {
      fun render(custom: Boolean, disabled: Boolean): MaterialButton {
        f.host.configure(MaterialActionConfig().apply {
          title = "Go"
          systemImage = "check"
          this.disabled = disabled
          if (custom) {
            foregroundColor = Color.MAGENTA
            disabledForegroundColor = Color.YELLOW
            highlightedTint = Color.CYAN
          }
        })
        return f.child as MaterialButton
      }
      val initial = render(false, false)
      val stockText = initial.textColors
      val stockIcon = initial.iconTint
      val stockFill = initial.backgroundTintList
      val active = render(true, false)
      assertEquals(Color.MAGENTA, active.currentTextColor)
      assertEquals(Color.MAGENTA, active.iconTint!!.getColorForState(active.drawableState, 0))
      active.isPressed = true
      assertEquals(Color.CYAN, active.backgroundTintList!!.getColorForState(active.drawableState, 0))
      active.isPressed = false
      assertEquals(stockFill!!.defaultColor, active.backgroundTintList!!.getColorForState(active.drawableState, 0))
      val disabled = render(true, true)
      assertEquals(Color.YELLOW, disabled.currentTextColor)
      assertEquals(Color.YELLOW, disabled.iconTint!!.getColorForState(disabled.drawableState, 0))
      assertSame(initial, render(false, false))
      assertEquals(stockText, initial.textColors)
      assertEquals(stockIcon, initial.iconTint)
      assertEquals(stockFill, initial.backgroundTintList)
    }
  }

  @Test fun delayedPressTracksTheWholeRowAndRetainsSmallExcursions() = mounted { f, scene ->
    val dispatch = CountDownLatch(1)
    fun touch(action: Int, x: Float) {
      val time = android.os.SystemClock.uptimeMillis()
      val event = MotionEvent.obtain(time, time, action, x, f.dp(20).toFloat(), 0)
      try { assertTrue(f.host.dispatchTouchEvent(event)) } finally { event.recycle() }
    }
    scene.onActivity {
      f.host.configure(MaterialActionConfig().apply {
        title = "Go"
        compactHeight = 24.0
        compactWidth = 60.0
        delayPressIn = 40.0
        delayPressOut = 40.0
        pressRetentionOffset = mapOf("left" to 12.0)
      })
      f.host.measureAndLayout()
      touch(MotionEvent.ACTION_DOWN, 1f)
      assertFalse(f.child.drawableState.contains(android.R.attr.state_pressed))
    }
    android.os.SystemClock.sleep(180)
    scene.onActivity {
      assertTrue(f.child.drawableState.contains(android.R.attr.state_pressed))
      f.onDispatch = { dispatch.countDown() }
      touch(MotionEvent.ACTION_MOVE, -f.dp(6).toFloat())
      touch(MotionEvent.ACTION_UP, -f.dp(6).toFloat())
    }
    assertTrue(dispatch.await(2, TimeUnit.SECONDS))
    android.os.SystemClock.sleep(150)
    scene.onActivity { assertFalse(f.child.drawableState.contains(android.R.attr.state_pressed)) }
  }

  @Test fun talkBackReadsExternalCaptionOnTheFocusedChild() = mounted { f, scene ->
    val automation = InstrumentationRegistry.getInstrumentation().uiAutomation
    scene.onActivity {
      val caption = TextView(f.themed).apply {
        text = "Book title"
        setTag(ReactR.id.view_tag_native_id, "caption")
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
      }
      f.frame.addView(caption, FrameLayout.LayoutParams(f.dp(200), f.dp(40)).apply { topMargin = f.dp(60) })
      f.host.configure(MaterialActionConfig().apply { title = "Read"; labelledBy = listOf("caption") })
    }
    // ActivityScenario can resume before WindowManager publishes the active
    // accessibility root. Wait for the real button, then inspect its relation.
    val deadline = android.os.SystemClock.uptimeMillis() + 5000
    fun action() = automation.rootInActiveWindow?.findAccessibilityNodeInfosByText("Read")?.firstOrNull { it.isClickable }
    var node = action()
    while (node == null && android.os.SystemClock.uptimeMillis() < deadline) {
      android.os.SystemClock.sleep(50)
      node = action()
    }
    val focused = requireNotNull(node) { "Read button missing from the active accessibility window" }
    assertEquals("Book title", AccessibilityNodeInfoCompat.wrap(focused).labeledByList.single().text.toString())
  }

  @Test fun talkBackSeesRangeMixedBusyAndInvokesOnlyCurrentActionsOnButtonsAndChips() = mounted { f, scene ->
    val converter = object : ConverterContext {
      override val applicationContext = f.activity.applicationContext
      override val runtime = null
    }
    scene.onActivity {
      for (chip in listOf(false, true)) {
        val base = mapOf("filterChip" to chip, "title" to "Rating")
        f.host.configure(recordFromMap<MaterialActionConfig>(base + mapOf(
          "selected" to true, "checked" to "mixed", "busy" to true,
          "value" to mapOf("min" to 0.0, "max" to 10.0, "now" to 4.0, "text" to "Four"),
          "actions" to listOf(mapOf("name" to "mark", "label" to "Bookmark"))
        ), converter))
        val child = f.child
        val node = AccessibilityNodeInfoCompat.wrap(child.createAccessibilityNodeInfo())
        assertTrue(node.isSelected)
        assertTrue(node.isCheckable)
        assertEquals(android.view.accessibility.AccessibilityNodeInfo.CHECKED_STATE_PARTIAL, node.checked)
        assertEquals(4f, node.rangeInfo!!.current, 0f)
        assertTrue(node.stateDescription.toString().contains("Four"))
        assertTrue(node.stateDescription.toString().contains(child.context.getString(ReactR.string.state_mixed_description)))
        assertTrue(node.stateDescription.toString().contains(child.context.getString(ReactR.string.state_busy_description)))
        val action = node.actionList.single { it.label == "Bookmark" }
        var count = 0
        f.onDispatch = { count++ }
        assertTrue(child.performAccessibilityAction(action.id, null))
        assertEquals(1, count)
        f.onDispatch = {}
        f.host.configure(recordFromMap<MaterialActionConfig>(base, converter))
        assertSame(child, f.child)
        val clean = AccessibilityNodeInfoCompat.wrap(child.createAccessibilityNodeInfo())
        assertNull(clean.rangeInfo)
        assertFalse(clean.actionList.any { it.id == action.id })
        assertFalse(child.performAccessibilityAction(action.id, null))
      }
    }
  }

  @Test fun rejectedChipTapsRestoreTheCommittedValueBeforeActivationOrMenuDisplay() = mounted { f, scene ->
    scene.onActivity {
      for (hasMenu in listOf(false, true)) for (selected in listOf(false, true)) {
        f.host.menu.items = if (hasMenu) """[{"id":"1/a","title":"One"}]""" else null
        f.host.configure(MaterialActionConfig().apply {
          title = "Saved"
          filterChip = true
          this.selected = selected
        })
        val chip = f.child as Chip
        assertTrue(chip.isCheckable)
        val dispatches = mutableListOf<Boolean>()
        f.onDispatch = { dispatches.add(chip.isChecked) }
        assertTrue(chip.performClick())
        assertEquals(listOf(selected), dispatches)
        assertEquals(selected, chip.isChecked)
        assertEquals(hasMenu, f.host.menu.showing)
        f.onDispatch = {}
        f.host.menu.close()
      }
    }
  }

  @Test fun anIconOnlySingleChoiceKeepsItsImageWhileATitledChoiceSuppressesIt() = mounted { f, scene ->
    scene.onActivity {
      f.host.menu.items = """[{"id":"1/a","title":"One"}]"""
      fun choice(text: String?): MaterialButton {
        f.host.configure(MaterialActionConfig().apply {
          title = text
          label = "Saved"
          systemImage = "star"
          single = true
        })
        return f.child as MaterialButton
      }
      assertNotNull(choice(null).icon)
      assertTrue(f.child.text.isNullOrEmpty())
      assertEquals("Saved", f.child.contentDescription)
      assertNull(choice("One").icon)
      assertNotNull(choice(null).icon)
    }
  }

  @Test fun talkBackSeesTheLiveChildRoleHintAndMenuActionAndNoRecycledOverrides() = mounted { f, scene ->
    val converter = object : ConverterContext {
      override val applicationContext = f.activity.applicationContext
      override val runtime = null
    }
    scene.onActivity {
      for (chip in listOf(false, true)) {
        f.host.menu.items = """[{"id":"1/a","title":"One"}]"""
        val base = mapOf("filterChip" to chip, "title" to "Places", "label" to "Station",
          "testID" to "places", "selected" to true)
        fun configure(overrides: Map<String, Any>) {
          f.host.configure(recordFromMap<MaterialActionConfig>(base + overrides, converter))
        }
        fun node() = AccessibilityNodeInfoCompat.wrap(f.child.createAccessibilityNodeInfo())
        configure(emptyMap())
        val child = f.child
        val original = node()
        val customAction = View.generateViewId()
        ViewCompat.setAccessibilityDelegate(child, object : AccessibilityDelegateCompat() {
          override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean =
            action == customAction || super.performAccessibilityAction(host, action, args)
        })
        val semantics = mapOf("role" to "combobox", "hint" to "Choose a station")
        configure(semantics + ("expanded" to false))
        val collapsed = node()
        assertTrue(child.performAccessibilityAction(customAction, null))
        assertEquals("places", collapsed.viewIdResourceName)
        assertEquals("Station", collapsed.contentDescription)
        assertEquals(f.themed.getString(ReactR.string.combobox_description), collapsed.roleDescription)
        assertEquals("Choose a station", collapsed.hintText)
        assertEquals(f.themed.getString(ReactR.string.state_collapsed_description), collapsed.stateDescription)
        assertTrue(collapsed.isSelected && collapsed.isClickable)
        assertTrue(collapsed.actionList.contains(ACTION_EXPAND))
        assertTrue(child.performAccessibilityAction(ACTION_EXPAND.id, null))
        assertTrue(f.host.menu.showing)
        configure(semantics + ("expanded" to true))
        assertEquals(f.themed.getString(ReactR.string.state_expanded_description), node().stateDescription)
        assertTrue(node().actionList.contains(ACTION_COLLAPSE))
        assertFalse(node().actionList.contains(ACTION_EXPAND))
        assertTrue(child.performAccessibilityAction(ACTION_COLLAPSE.id, null))
        assertFalse(f.host.menu.showing)
        configure(mapOf("role" to "switch", "disabled" to true, "expanded" to false))
        assertEquals("android.widget.Switch", node().className)
        assertFalse(node().isEnabled)
        assertFalse(node().actionList.contains(ACTION_EXPAND))
        assertFalse(child.performAccessibilityAction(ACTION_EXPAND.id, null))
        configure(emptyMap())
        assertSame(child, f.child)
        assertEquals(original.className, node().className)
        assertEquals(original.roleDescription, node().roleDescription)
        assertEquals(original.hintText, node().hintText)
        assertEquals(original.stateDescription, node().stateDescription)
        assertFalse(node().actionList.any { it == ACTION_EXPAND || it == ACTION_COLLAPSE })
      }
    }
  }

  @Test fun copyReadsTheLiveRangeAndLeavesTheClipboardAloneWithoutASelection() = mounted { f, scene ->
    lateinit var text: TextView
    scene.onActivity {
      val edit = MaterialInteractionView(f.themed, f.app).apply {
        mode = "edit"
        selectedText = "Central Station"
      }
      text = TextView(f.themed).apply { this.text = edit.selectedText }
      edit.addView(text)
      f.frame.addView(edit, f.dp(300), f.dp(64))
      text.layout(0, 0, f.dp(300), f.dp(64))
    }
    InstrumentationRegistry.getInstrumentation().waitForIdleSync()
    scene.onActivity {
      val clipboard = it.getSystemService(ClipboardManager::class.java)
      val callback = requireNotNull(text.customSelectionActionModeCallback)
      fun copy(start: Int, end: Int, expected: String) {
        clipboard.setPrimaryClip(ClipData.newPlainText(null, "untouched"))
        val mode = requireNotNull(text.startActionMode(callback, ActionMode.TYPE_FLOATING))
        val copyItem = requireNotNull(mode.menu.findItem(android.R.id.copy))
        val value = text.text as Spannable
        if (start < 0) Selection.removeSelection(value) else Selection.setSelection(value, start, end)
        assertTrue(callback.onActionItemClicked(mode, copyItem))
        assertEquals(expected, clipboard.primaryClip?.getItemAt(0)?.text.toString())
      }
      copy(8, 15, "Station")
      copy(7, 0, "Central")
      copy(4, 4, "untouched")
      copy(-1, -1, "untouched")
    }
  }

  @Test fun defaultButtonRemeasuresWrappedTextAtLargeFontScaleAndShrinksAgain() = mounted(1.6f) { f, scene ->
    val measurements = mutableListOf<Pair<Int, Int>>()
    scene.onActivity {
      f.host.configure(MaterialActionConfig().apply { title = "Save next stop" })
      assertEquals(1.6f, f.child.resources.configuration.fontScale, 0.01f)
      f.onDispatch = { measurements.add(f.child.measuredWidth to f.child.measuredHeight) }
    }
    fun resize(width: Int) {
      val resized = CountDownLatch(1)
      scene.onActivity {
        f.host.addOnLayoutChangeListener(object : View.OnLayoutChangeListener {
          override fun onLayoutChange(v: View, l: Int, t: Int, r: Int, b: Int,
            oldL: Int, oldT: Int, oldR: Int, oldB: Int) {
            if (v.width == f.dp(width)) {
              v.removeOnLayoutChangeListener(this)
              v.post { resized.countDown() }
            }
          }
        })
        f.host.layoutParams = f.host.layoutParams.apply { this.width = f.dp(width) }
      }
      assertTrue(resized.await(5, TimeUnit.SECONDS))
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scene.onActivity {
        assertEquals(f.dp(width), f.child.measuredWidth)
        assertEquals(f.host.height, f.child.measuredHeight)
      }
    }
    InstrumentationRegistry.getInstrumentation().waitForIdleSync()
    val natural = measurements.single()
    resize(126)
    assertEquals(2, measurements.size)
    assertEquals(f.dp(126), measurements.last().first)
    assertTrue(measurements.last().second > natural.second)
    resize(300)
    assertEquals(3, measurements.size)
    assertEquals(natural, measurements.last())
  }
}
