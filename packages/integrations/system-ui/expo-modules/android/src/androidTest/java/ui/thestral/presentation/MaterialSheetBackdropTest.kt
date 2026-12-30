package ui.thestral.presentation

import android.app.Activity
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Rect
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.view.MotionEvent
import android.os.Build
import android.view.ContextThemeWrapper
import android.view.InputDevice
import android.view.View
import android.view.WindowInsetsController
import android.view.WindowManager
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.FrameLayout
import android.widget.TextView
import android.widget.ScrollView
import androidx.coordinatorlayout.widget.CoordinatorLayout
import androidx.core.view.doOnPreDraw
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.R
import com.google.android.material.bottomsheet.BottomSheetBehavior
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.bottomsheet.BottomSheetDialog
import com.google.android.material.shape.MaterialShapeDrawable
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.Assume.assumeTrue
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

@RunWith(AndroidJUnit4::class)
class MaterialSheetBackdropTest {
  @Test @Suppress("DEPRECATION")
  fun screensUsesTheSameWindowInsetsAsTheStockMaterialDialog() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      for (bar in listOf(Color.BLACK, Color.TRANSPARENT)) {
        lateinit var dialog: BottomSheetDialog
        scenario.onActivity { activity ->
          val context = ContextThemeWrapper(activity, R.style.Theme_Material3_DayNight_NoActionBar)
          dialog = BottomSheetDialog(context)
          dialog.setContentView(TextView(context))
          requireNotNull(dialog.window).navigationBarColor = bar
          dialog.show()
        }
        try {
          // Material applies the window policy at attachment, after show() returns.
          InstrumentationRegistry.getInstrumentation().waitForIdleSync()
          scenario.onActivity {
            val window = requireNotNull(dialog.window)
            assertTrue(window.decorView.isAttachedToWindow)
            val container = requireNotNull(dialog.findViewById<View>(R.id.container))
            val coordinator = requireNotNull(dialog.findViewById<View>(R.id.coordinator))
            val stockContainer = container.fitsSystemWindows
            val stockCoordinator = coordinator.fitsSystemWindows
            // Standalone Screens dialogs unconditionally force edge to edge.
            container.fitsSystemWindows = false
            coordinator.fitsSystemWindows = false
            androidx.core.view.WindowCompat.setDecorFitsSystemWindows(window, false)
            fitMaterialSheetWindow(dialog)
            assertEquals("Container, navigation bar $bar", stockContainer, container.fitsSystemWindows)
            assertEquals("Coordinator, navigation bar $bar", stockCoordinator, coordinator.fitsSystemWindows)
          }
        } finally {
          scenario.onActivity { dialog.dismiss() }
        }
      }
    }
  }

  @Test fun fittedNavigationBarIsChargedOnceForContentAndFractionalStops() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, R.style.Theme_Material3_DayNight_NoActionBar)
      val decor = FrameLayout(context)
      val parent = CoordinatorLayout(context)
      decor.addView(parent)
      val panel = FrameLayout(context).apply { id = R.id.design_bottom_sheet }
      val content = View(context)
      panel.addView(content)
      val sheetBehavior = BottomSheetBehavior<FrameLayout>().apply { maxHeight = 1450; peekHeight = 840 }
      parent.addView(panel, CoordinatorLayout.LayoutParams(1080, FrameLayout.LayoutParams.MATCH_PARENT).apply {
        behavior = sheetBehavior
      })
      fun bind() = MaterialSheetBackdropBounds(parent, panel, View(context), View(context))
      decor.layout(0, 0, 1080, 1600)
      parent.layout(0, 0, 1080, 1500)
      panel.layout(0, 660, 1080, 2010)
      content.layout(0, 0, 1080, 840)
      val bounds = bind()
      assertTrue(bounds.fitPanel(100, false))
      assertEquals(1350, panel.layoutParams.height)
      assertFalse("No repeated layout while parked", bounds.fitPanel(100, false))
      assertEquals(100, bounds.collapsedInset(100))
      assertTrue(MaterialSheetOpening().canDraw(content, 100, 0L, fitToContents = false))
      val replacement = bind()
      assertTrue(replacement.fitPanel(100, false))
      assertEquals("A replacement must not subtract a second inset", 1350, panel.layoutParams.height)
      parent.layout(0, 0, 1080, 1600)
      assertTrue(replacement.fitPanel(100, false))
      assertEquals(FrameLayout.LayoutParams.MATCH_PARENT, panel.layoutParams.height)
      parent.layout(0, 0, 1080, 1500)
      assertFalse("Content fitting already excludes the bar", replacement.fitPanel(100, true))
      panel.layout(0, 660, 1080, 1500)
      content.layout(0, 0, 1080, 840)
      assertTrue(MaterialSheetOpening().canDraw(content, 100, 0L))
      replacement.restore()
    }
  }

  @Test fun outsideScrimRemainsHiddenFromReadersAndRespectsAuthoredOrder() {
    assumeTrue(Build.VERSION.SDK_INT >= Build.VERSION_CODES.P)
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = runner.targetContext
      val parent = FrameLayout(context)
      val outside = View(context)
      val scrim = View(context).apply { isClickable = true }
      val panel = FrameLayout(context).apply { id = R.id.design_bottom_sheet }
      listOf(outside, scrim, panel).forEach { parent.addView(it) }
      fun attach() = MaterialSheetBackdropBounds(parent, panel, scrim, outside)
      val unnamed = attach()
      assertEquals(View.NO_ID, scrim.accessibilityTraversalAfter)
      unnamed.restore()

      panel.accessibilityPaneTitle = "Pay bill"
      val named = attach()
      assertEquals(View.NO_ID, scrim.accessibilityTraversalAfter)
      assertTrue(scrim.isClickable)
      assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO, scrim.importantForAccessibility)
      assertEquals(null, scrim.createAccessibilityNodeInfo().contentDescription)
      named.restore()
      assertEquals(View.NO_ID, scrim.accessibilityTraversalAfter)

      val other = View.generateViewId()
      scrim.accessibilityTraversalBefore = other
      val authored = attach()
      assertEquals(View.NO_ID, scrim.accessibilityTraversalAfter)
      authored.restore()
      assertEquals(other, scrim.accessibilityTraversalBefore)

      scrim.accessibilityTraversalBefore = View.NO_ID
      val replaced = attach()
      scrim.accessibilityTraversalAfter = other
      replaced.restore()
      assertEquals(other, scrim.accessibilityTraversalAfter)
    }
  }

  @Test fun paneTitleFollowsTheDismissiblePanelWithoutGroupingItsContent() {
    assumeTrue(Build.VERSION.SDK_INT >= Build.VERSION_CODES.P)
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, R.style.Theme_Material3_DayNight_NoActionBar)
        val dialog = BottomSheetDialog(context)
        try {
          val content = FrameLayout(context)
          val heading = TextView(context).apply { text = "Payment" }
          content.addView(heading)
          dialog.setContentView(FrameLayout(context).apply { addView(content) })
          dialog.show()
          val panel = dialog.findViewById<View>(R.id.design_bottom_sheet)!!
          val original = panel.accessibilityPaneTitle
          val pane = MaterialSheetPane(content)
          for (title in listOf("Payment", "الإيصال", null)) {
            pane.update(title)
            val info = panel.createAccessibilityNodeInfo()
            assertEquals(title ?: original, info.paneTitle)
            assertTrue(info.actionList.contains(AccessibilityNodeInfo.AccessibilityAction.ACTION_DISMISS))
            assertEquals(null, info.contentDescription)
            assertEquals(null, content.accessibilityPaneTitle)
            assertEquals("Payment", heading.createAccessibilityNodeInfo().text.toString())
          }
        } finally {
          dialog.dismiss()
        }
      }
    }
  }

  @Test fun customPaneRestoresItsPriorTitleAndRespectsAReplacement() {
    assumeTrue(Build.VERSION.SDK_INT >= Build.VERSION_CODES.P)
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val content = FrameLayout(runner.targetContext).apply { accessibilityPaneTitle = "Original" }
      val pane = MaterialSheetPane(content)
      pane.update("Menu")
      assertEquals("Menu", content.accessibilityPaneTitle)
      pane.update(null)
      assertEquals("Original", content.accessibilityPaneTitle)
      pane.update("Menu")
      content.accessibilityPaneTitle = "Replacement"
      pane.update(null)
      assertEquals("Replacement", content.accessibilityPaneTitle)
    }
  }

  @Test fun replacementPaneOwnsTheTitleEvenWhenTheSameLabelIsReused() {
    assumeTrue(Build.VERSION.SDK_INT >= Build.VERSION_CODES.P)
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (replacement in listOf("Pay bill", "Confirmation")) {
        val panel = FrameLayout(runner.targetContext).apply {
          id = R.id.design_bottom_sheet
          accessibilityPaneTitle = "Original"
        }
        fun attach(): MaterialSheetPane {
          val content = FrameLayout(panel.context)
          panel.addView(content)
          return MaterialSheetPane(content)
        }
        val first = attach()
        first.update("Pay bill")
        val second = attach()
        second.update(replacement)
        first.update(null)
        assertEquals(replacement, panel.accessibilityPaneTitle)
        second.update("Receipt")
        assertEquals("Receipt", panel.accessibilityPaneTitle)
        first.update("Retired")
        assertEquals("Receipt", panel.accessibilityPaneTitle)
        second.update(null)
        assertEquals("Original", panel.accessibilityPaneTitle)
      }
    }
  }

  @Test fun paneHandoffPreservesANewerExternalTitle() {
    assumeTrue(Build.VERSION.SDK_INT >= Build.VERSION_CODES.P)
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (beforeHandoff in listOf(true, false)) {
        val panel = FrameLayout(runner.targetContext).apply { accessibilityPaneTitle = "Original" }
        val first = MaterialSheetPane(panel)
        first.update("Pay bill")
        if (beforeHandoff) panel.accessibilityPaneTitle = "External"
        val second = MaterialSheetPane(panel)
        second.update("Confirmation")
        if (!beforeHandoff) panel.accessibilityPaneTitle = "External"
        first.update(null)
        second.update("Receipt")
        assertEquals("External", panel.accessibilityPaneTitle)
        second.update(null)
        assertEquals("External", panel.accessibilityPaneTitle)
      }
    }
  }

  @Test fun onlyASingleFillScrimCanBlendDirectlyAndRestoreItsOriginalRendering() {
    assumeTrue(Build.VERSION.SDK_INT >= Build.VERSION_CODES.N)
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val host = FrameLayout(runner.targetContext)
      val sheet = FrameLayout(host.context)
      val outside = View(host.context)
      fun solid() = FrameLayout(host.context).apply {
        setBackgroundColor(Color.BLACK)
        alpha = 0.3f
        isClickable = true
      }
      fun attach(scrim: View) = MaterialSheetBackdropBounds(host, sheet, scrim, outside)
      val scrim = solid()
      assertTrue(scrim.getHasOverlappingRendering())
      val bounds = attach(scrim)
      assertFalse(scrim.getHasOverlappingRendering())
      assertEquals(0.3f, scrim.alpha, 0f)
      assertTrue(scrim.isClickable)
      bounds.restore()
      assertTrue(scrim.getHasOverlappingRendering())

      val changed = attach(scrim)
      scrim.addView(View(host.context))
      changed.update()
      assertTrue("A new layer needs normal compositing before drawing", scrim.getHasOverlappingRendering())
      changed.restore()
      for (complex in listOf(
        solid().apply { foreground = ColorDrawable(Color.WHITE) },
        solid().apply { background = GradientDrawable() },
        solid().apply { addView(View(host.context)) },
        solid().apply { setWillNotDraw(false) }
      )) {
        val guarded = attach(complex)
        assertTrue(complex.getHasOverlappingRendering())
        guarded.restore()
      }
      val direct = solid().apply { forceHasOverlappingRendering(false) }
      attach(direct).restore()
      assertFalse(direct.getHasOverlappingRendering())
    }
  }

  @Test fun interactiveSheetPassesASwipeToThePageAndRestoresItsModalScrim() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var page: ScrollView
      lateinit var dialog: BottomSheetDialog
      lateinit var scrim: FrameLayout
      val dim = WindowManager.LayoutParams.FLAG_DIM_BEHIND
      val layouts = CountDownLatch(2)
      val actions = mutableListOf<Int>()
      scenario.onActivity { activity ->
        page = object : ScrollView(activity) {
          override fun dispatchTouchEvent(event: MotionEvent): Boolean {
            actions.add(event.actionMasked)
            return super.dispatchTouchEvent(event)
          }
        }.apply {
          // ScrollView measures its child with UNSPECIFIED height. A bare
          // View needs intrinsic height to create an actual scroll range.
          addView(View(activity).apply { minimumHeight = resources.displayMetrics.heightPixels * 3 })
        }
        activity.setContentView(page)
        page.doOnPreDraw { layouts.countDown() }
        val context = ContextThemeWrapper(activity, R.style.Theme_Material3_DayNight_NoActionBar)
        dialog = BottomSheetDialog(context)
        dialog.setContentView(TextView(context).apply { text = "Quick settings" })
        dialog.show()
        val panel = requireNotNull(dialog.findViewById<View>(R.id.design_bottom_sheet))
        val parent = panel.parent as CoordinatorLayout
        scrim = FrameLayout(activity).apply {
          setBackgroundColor(Color.BLACK)
          alpha = 0.3f
          setOnClickListener { dialog.dismiss() }
        }
        val fill = CoordinatorLayout.LayoutParams.MATCH_PARENT
        parent.addView(scrim, parent.indexOfChild(panel), CoordinatorLayout.LayoutParams(fill, fill))
        scrim.doOnPreDraw { layouts.countDown() }
        requireNotNull(dialog.window).clearFlags(dim)
      }
      try {
        assertTrue("Both the page and the dialog must lay out", layouts.await(5, TimeUnit.SECONDS))
        InstrumentationRegistry.getInstrumentation().waitForIdleSync()
        scenario.onActivity { activity ->
          val window = requireNotNull(dialog.window)
          val bounds = requireNotNull(MaterialSheetBackdropBounds.find(window.decorView))
          bounds.configure(true, false, false, true, activity.window.decorView)
          bounds.update()
          assertEquals(0, window.attributes.flags and dim)
          assertEquals(Color.TRANSPARENT, (scrim.background as ColorDrawable).color)
          assertTrue("The underlying page must have scrollable content", page.canScrollVertically(1))
          assertTrue("The exposed backdrop must have bounds", scrim.width > 0 && scrim.height > 0)
          val now = android.os.SystemClock.uptimeMillis()
          fun touch(action: Int, step: Int, y: Float) {
            val event = MotionEvent.obtain(now, now + step * 30L, action, scrim.width / 2f, scrim.height * y, 0)
            event.source = InputDevice.SOURCE_TOUCHSCREEN
            try { assertTrue(scrim.dispatchTouchEvent(event)) } finally { event.recycle() }
          }
          touch(MotionEvent.ACTION_DOWN, 0, 0.75f)
          touch(MotionEvent.ACTION_MOVE, 1, 0.60f)
          touch(MotionEvent.ACTION_MOVE, 2, 0.45f)
          touch(MotionEvent.ACTION_UP, 3, 0.35f)
          assertEquals(listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE,
            MotionEvent.ACTION_MOVE, MotionEvent.ACTION_UP), actions)
          assertTrue("The original page received a full scroll gesture", page.scrollY > 0)
          assertTrue(dialog.isShowing)
          bounds.configure(true, true, false, true)
          bounds.update()
          assertTrue("Modal dimming was restored", window.attributes.flags and dim != 0)
          assertTrue(scrim.performClick())
          assertFalse(dialog.isShowing)
          bounds.restore()
        }
      } finally {
        scenario.onActivity { dialog.dismiss() }
      }
    }
  }

  @Test fun firstLayoutUsesTheActualMaterialDialogWidthAndNavigationPadding() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, R.style.Theme_Material3_DayNight_NoActionBar)
      val layout = initialSheetLayout(context)
      val dialog = BottomSheetDialog(context)
      try {
        dialog.setContentView(TextView(context))
        val expected = dialog.behavior.maxWidth / context.resources.displayMetrics.density
        assertTrue(expected > 0)
        assertEquals(expected, layout["maxWidth"] as Float, 0.5f)
        assertEquals(true, layout["addsNavigationInset"])
        assertEquals(true, layout["supportsInitialExpansion"])
      } finally {
        dialog.dismiss()
      }
    }
  }

  @Test fun fullHeightEntryFitsOnFirstLayoutWithoutMovingAnExistingPeekOrBypassingTheFrameCheck() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = ContextThemeWrapper(runner.targetContext, R.style.Theme_Material3_DayNight_NoActionBar)
      fun exact(size: Int) = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
      for (fullHeight in listOf(false, true)) {
        val host = CoordinatorLayout(context)
        val sheetBehavior = BottomSheetBehavior<FrameLayout>().apply { peekHeight = 160 }
        val sheet = FrameLayout(context).apply { id = R.id.design_bottom_sheet }
        val editor = View(context)
        sheet.addView(editor, FrameLayout.LayoutParams(1280, 1360).apply { topMargin = 144 })
        host.addView(sheet, CoordinatorLayout.LayoutParams(1280, 1600).apply { behavior = sheetBehavior })
        if (fullHeight) prepareExpandedSheet(editor)
        val opening = MaterialSheetOpening()
        fun draw(time: Long) = opening.canDraw(editor, 96, time, fitToContents = false)
        assertFalse("Wait for the editor's actual bounds", draw(0))
        host.measure(exact(2560), exact(1600))
        host.layout(0, 0, 2560, 1600)
        sheet.translationY = 850f
        if (fullHeight) {
          assertEquals(BottomSheetBehavior.STATE_EXPANDED, sheetBehavior.state)
          assertEquals(0, sheet.top)
          assertTrue("The native slide can begin on the first measured frame", draw(16))
        } else {
          assertEquals(1440, sheet.top)
          assertFalse("A full editor does not fit a peek", draw(16))
          prepareExpandedSheet(editor)
          assertEquals("Do not expand a measured sheet", BottomSheetBehavior.STATE_COLLAPSED, sheetBehavior.state)
          assertEquals(1440, sheet.top)
        }
        assertEquals("The presenter owns the slide", 850f, sheet.translationY, 0f)
      }
    }
  }

  @Test fun rotatingAndResizingReappliesInsetsOnceAtEachNewWindowHeight() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val requests = mutableListOf<Int>()
      val host = object : FrameLayout(runner.targetContext) {
        override fun requestApplyInsets() { requests.add(height) }
      }
      val sheet = FrameLayout(host.context)
      val outside = View(host.context)
      val scrim = View(host.context)
      listOf(outside, scrim, sheet).forEach { host.addView(it) }
      host.layout(0, 0, 1080, 2400)
      val bounds = MaterialSheetBackdropBounds(host, sheet, scrim, outside)
      requests.clear()
      fun resize(width: Int, height: Int) {
        host.layout(0, 0, width, height)
        repeat(4) { bounds.update() }
      }
      resize(1080, 2400)
      resize(2400, 1080)
      resize(860, 1640)
      resize(900, 1640)
      resize(1080, 2400)
      assertEquals(listOf(1080, 1640, 2400), requests)
      bounds.restore()
    }
  }

  @Test fun fractionalEntryWaitsForTheDialogWidthAndTheMeasuredPeekBeforeDrawing() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val host = FrameLayout(runner.targetContext)
      val sheet = FrameLayout(host.context).apply { id = R.id.design_bottom_sheet }
      val container = FrameLayout(host.context)
      val content = View(host.context)
      host.addView(sheet)
      sheet.addView(container)
      container.addView(content)
      host.layout(0, 0, 2560, 1600)
      sheet.layout(640, 640, 1920, 2240)
      sheet.translationY = 260f
      container.layout(0, 96, 1280, 1440)
      val opening = MaterialSheetOpening()
      fun draw(now: Long) = opening.canDraw(content, 112, now, fitToContents = false)
      content.layout(0, 0, 528, 640)
      assertFalse("Stale route width", draw(0))
      content.layout(0, 0, 1280, 640)
      assertFalse("Taskbar reserved twice", draw(16))
      content.layout(0, 0, 1280, 752)
      assertTrue("The full editor can slide in", draw(32))
      assertEquals(260f, sheet.translationY, 0f)
      sheet.offsetTopAndBottom(80)
      assertTrue("Dragging stays interactive", draw(48))
      assertTrue("No repeated entry check", draw(64))
    }
  }

  @Test fun collapsedPeekTracksTheDialogAcrossSplitAndReturnWithoutFollowingTheKeyboard() {
    val events = MaterialPeekInsetEvents()
    val density = 2.625
    fun read(height: Int, inset: Int = 0, appeared: Boolean = true, keyboard: Boolean = false) =
      events.measurement(inset, appeared, false, height, density, keyboard)
    val split = mapOf("inset" to 0.0, "dialogHeight" to 1155 / density)
    val full = mapOf("inset" to 0.0, "dialogHeight" to 2400 / density)
    assertEquals(null, read(0, appeared = false))
    assertEquals(split, read(1155, appeared = false))
    assertEquals(null, read(1155, appeared = false))
    assertEquals("Replay the first size on appearance", split, read(1155))
    assertEquals(null, read(1155))
    assertEquals("The bar did not change", full, read(2400))
    assertEquals(null, read(2400))
    assertEquals(null, read(1400, keyboard = true))
    assertEquals(mapOf("inset" to 48.0), read(1400, inset = 126, keyboard = true))
    val withBar = mapOf("inset" to 48.0, "dialogHeight" to 2400 / density)
    assertEquals(withBar, read(2400, inset = 126))
    events.leaveCollapsed()
    assertEquals("A new collapsed visit owns its own measurement", withBar, read(2400, inset = 126))
    assertEquals(null, read(2400, inset = 126))
    assertEquals(split, read(1155))
  }

  @Test fun physicalZeroReplacesAnEstimatedNavigationInsetEvenWithALateSubscriber() {
    val events = MaterialPeekInsetEvents(confirmZero = true)
    assertTrue(events.shouldEmit(0, false))
    assertFalse(events.shouldEmit(0, false))
    assertTrue(events.shouldEmit(0, true))
    repeat(40) { assertFalse(events.shouldEmit(0, true)) }
    assertTrue(events.shouldEmit(126, true))
    assertTrue(events.shouldEmit(0, true))
    assertFalse(events.shouldEmit(0, true))
  }

  @Test fun collapsedPeekRetriesOnlyWhileInitialLayoutIsPending() {
    val events = MaterialPeekInsetEvents()
    assertFalse("A zero measurement needs no retry", events.shouldEmit(0, false, true))
    assertTrue("Initial measurement", events.shouldEmit(112, false, true))
    assertTrue("Retry before the slide completes", events.shouldEmit(112, false, true))
    repeat(40) { assertFalse("Bounded retry", events.shouldEmit(112, false, true)) }
    assertTrue("Late subscription fallback", events.shouldEmit(112, true, true))
    assertFalse("No retry after appearance", events.shouldEmit(112, true, true))
    assertTrue("Insets change after resize", events.shouldEmit(42, true, false))
    assertFalse("No retry on dismissal", events.shouldEmit(42, false, true))
  }

  @Test fun collapsedPeekReplaysOnceAfterReactAcknowledgesAppearance() {
    val events = MaterialPeekInsetEvents()
    val tablet = measuredPeekInset(1600, 640, 848, 112)
    assertTrue("First layout", events.shouldEmit(tablet, false))
    assertFalse("Steady entry", events.shouldEmit(tablet, false))
    assertTrue("Recover an entry event lost before subscription", events.shouldEmit(tablet, true))
    repeat(40) { assertFalse("No further replay", events.shouldEmit(tablet, true)) }
    assertTrue("Taskbar removed", events.shouldEmit(0, true))
    assertFalse("Unchanged zero", events.shouldEmit(0, true))
    assertTrue("Bar restored after resize", events.shouldEmit(42, true))
    assertFalse("No replay on dismissal", events.shouldEmit(42, false))
    assertFalse("No second replay on this attachment", events.shouldEmit(42, true))

    val late = MaterialPeekInsetEvents()
    assertFalse("The initial React value is zero", late.shouldEmit(0, true))
    assertTrue("First settled measurement", late.shouldEmit(tablet, true))
    assertFalse("No redundant late event", late.shouldEmit(tablet, true))
  }

  @Test fun collapsedPeekCreditsOnlyTheInsetInThePhysicalSheet() {
    assertEquals(112, measuredPeekInset(1600, 688, 800, 112))
    assertEquals(42, measuredPeekInset(2400, 1158, 1200, 42))
    assertEquals(0, measuredPeekInset(1600, 800, 800, 112))
    assertEquals(0, measuredPeekInset(1600, 802, 800, 112))
    assertEquals(0, measuredPeekInset(1600, 688, -1, 112))
    assertEquals(56, measuredPeekInset(1600, 744, 800, 112))
    assertEquals(112, measuredPeekInset(1600, 600, 800, 112))
  }

  @Test fun zeroMotionEntryClearsOnlyTheStaleFullHeightOffsetOnce() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val host = FrameLayout(runner.targetContext)
      val sheet = FrameLayout(host.context)
      val scrim = View(host.context)
      val outside = View(host.context)
      host.addView(sheet)
      host.layout(0, 0, 2560, 1600)
      fun attach() = MaterialSheetBackdropBounds(host, sheet, scrim, outside)
      sheet.layout(640, 0, 1920, 1600)
      var entry = attach()
      sheet.translationY = 1600f
      entry.checkEntry(didAppear = false, animatorsEnabled = false)
      assertEquals("Visible on first draw", 0f, sheet.y, 0f)
      sheet.translationY = 74f
      entry.checkEntry(didAppear = true, animatorsEnabled = false)
      assertEquals("Interactive movement", 74f, sheet.translationY, 0f)
      sheet.translationY = 1600f
      entry.checkEntry(didAppear = true, animatorsEnabled = false)
      assertEquals("Dismissal remains free", 1600f, sheet.translationY, 0f)
      entry.restore()

      entry = attach()
      entry.checkEntry(didAppear = false, animatorsEnabled = true)
      assertEquals("Normal slide starts offscreen", 1600f, sheet.translationY, 0f)
      entry.restore()

      entry = attach()
      sheet.layout(640, 600, 1920, 1600)
      sheet.translationY = 4f
      entry.checkEntry(didAppear = false, animatorsEnabled = false)
      assertEquals("No partial correction", 4f, sheet.translationY, 0f)
      sheet.translationY = 1000f
      entry.checkEntry(didAppear = true, animatorsEnabled = false)
      assertEquals("Delayed appearance at a fractional detent", 600f, sheet.y, 0f)
      entry.restore()

      entry = attach()
      entry.checkEntry(didAppear = true, animatorsEnabled = false)
      sheet.translationY = 1000f
      entry.checkEntry(didAppear = true, animatorsEnabled = false)
      assertEquals("Ordinary completion disarms correction", 1000f, sheet.translationY, 0f)
      entry.restore()

      // Screens captured the inset content height before Material fitted the
      // window and placed the panel at half of the original decor height.
      host.layout(0, 0, 1080, 2274)
      sheet.layout(0, 2274, 1080, 4548)
      sheet.translationY = 2211f
      entry = attach()
      entry.checkEntry(didAppear = true, animatorsEnabled = false)
      assertEquals("Wait for a visible detent", 2211f, sheet.translationY, 0f)
      sheet.layout(0, 1074, 1080, 3348)
      assertEquals(3285f, sheet.y, 0f)
      entry.checkEntry(didAppear = true, animatorsEnabled = false)
      assertEquals("Clear the captured offset at the new detent", 1074f, sheet.y, 0f)
      sheet.translationY = 2211f
      entry.checkEntry(didAppear = false, animatorsEnabled = false)
      assertEquals("Leave the exit alone", 2211f, sheet.translationY, 0f)
      entry.restore()
    }
  }

  @Test fun reducedMotionClearsTheOriginalWindowOffsetAfterMenuContentFits() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val host = FrameLayout(runner.targetContext)
      val sheet = FrameLayout(host.context)
      host.addView(sheet)
      host.layout(0, 0, 1080, 2400)
      sheet.layout(0, 0, 1080, 2400)
      val start = sheet.height.toFloat()
      val entry = MaterialSheetBackdropBounds(host, sheet, View(host.context), View(host.context))
      sheet.layout(0, 1552, 1080, 2400)
      sheet.translationY = start
      assertEquals(3952f, sheet.y, 0f)
      entry.checkEntry(didAppear = true, animatorsEnabled = false)
      assertEquals(1552f, sheet.y, 0f)
      sheet.translationY = start
      entry.checkEntry(didAppear = true, animatorsEnabled = false)
      assertEquals("Leave dismissal alone", start, sheet.translationY, 0f)
      entry.restore()
    }
  }

  @Test fun fittedContentCanGrowOrShrinkAfterScreensCapturedTheEntryHeight() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (start in listOf(818f, 858f)) {
        val container = FrameLayout(runner.targetContext)
        val sheet = FrameLayout(container.context)
        container.addView(sheet)
        container.layout(0, 0, 1080, 2400)
        sheet.layout(0, 1570, 1080, 2400)
        val bounds = MaterialSheetBackdropBounds(container, sheet, View(container.context), View(container.context))
        sheet.translationY = start
        bounds.checkEntry(didAppear = false, animatorsEnabled = false, fitToContents = true)
        assertEquals(start, sheet.translationY, 0f)
        bounds.checkEntry(didAppear = true, animatorsEnabled = false, fitToContents = true)
        assertEquals("Visible after native measurement", 0f, sheet.translationY, 0f)
        sheet.translationY = start
        bounds.checkEntry(didAppear = true, animatorsEnabled = false, fitToContents = true)
        assertEquals("Preserve exit", start, sheet.translationY, 0f)
        bounds.restore()
      }
    }
  }

  @Test fun fitWaitsForMeasuredContentAndItsNativePositionOnlyDuringEntry() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val host = FrameLayout(runner.targetContext)
      val sheet = FrameLayout(host.context).apply { id = R.id.design_bottom_sheet }
      val content = View(host.context)
      host.addView(sheet)
      sheet.addView(content)
      host.layout(0, 0, 600, 900)
      sheet.layout(0, 0, 600, 900)
      val opening = MaterialSheetOpening()
      assertFalse("No React measurement", opening.canDraw(content, 42, 100L))
      content.layout(0, 0, 600, 270)
      assertFalse("Full window placeholder", opening.canDraw(content, 42, 116L))
      sheet.layout(0, 0, 600, 312)
      content.layout(0, 0, 600, 270)
      assertFalse("Fitted height with stale top", opening.canDraw(content, 42, 132L))
      sheet.layout(0, 588, 600, 900)
      content.layout(0, 0, 60, 270)
      assertFalse("Transient narrow content", opening.canDraw(content, 42, 148L))
      content.layout(0, 0, 600, 270)
      sheet.translationY = 82f
      assertTrue("Material is sliding in", opening.canDraw(content, 42, 164L))
      assertEquals(82f, sheet.translationY, 0f)
      content.layout(0, 0, 600, 490)
      assertTrue("A submenu can grow immediately", opening.canDraw(content, 42, 180L))
    }
  }

  @Test fun fitAllowsAFullSheetAndReleasesUnknownOrStalledHosts() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val host = FrameLayout(runner.targetContext)
      val sheet = FrameLayout(host.context)
      val content = View(host.context)
      host.addView(sheet)
      sheet.addView(content)
      host.layout(0, 0, 600, 900)
      sheet.layout(0, 0, 600, 900)
      assertTrue("Unrecognized dialog", MaterialSheetOpening().canDraw(content, 0, 0L))
      sheet.id = R.id.design_bottom_sheet
      content.layout(0, 0, 600, 858)
      assertTrue("Full measured height", MaterialSheetOpening().canDraw(content, 42, 0L))
      val stalled = MaterialSheetOpening()
      content.layout(0, 0, 600, 214)
      assertFalse(stalled.canDraw(content, 42, 0L))
      assertTrue("Never block past entry", stalled.canDraw(content, 42, 250L))
    }
  }

  @Suppress("DEPRECATION")
  @Test fun sheetStatusInkFollowsTheUnderlyingWindowWithoutChangingNavigationInk() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val activity = View(runner.targetContext)
      val sheet = View(runner.targetContext)
      val status = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
      val navigation = View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
      sheet.systemUiVisibility = navigation
      activity.systemUiVisibility = status
      matchStatusBarForeground(activity, sheet)
      assertEquals(status or navigation, sheet.systemUiVisibility)
      activity.systemUiVisibility = 0
      matchStatusBarForeground(activity, sheet)
      assertEquals(navigation, sheet.systemUiVisibility)
    }
  }

  @Test fun floatingAlertPreservesTheFocusedSheetForeground() {
    assumeTrue(Build.VERSION.SDK_INT >= Build.VERSION_CODES.R)
    val mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var sheet: BottomSheetDialog
      val focused = CountDownLatch(1)
      scenario.onActivity { activity ->
        activity.window.insetsController!!.setSystemBarsAppearance(0, mask)
        val context = ContextThemeWrapper(activity, com.google.android.material.R.style.Theme_Material3_Light_NoActionBar)
        sheet = BottomSheetDialog(context).apply {
          setContentView(TextView(context).apply { text = "Checkout" })
          show()
        }
        sheet.window!!.insetsController!!.setSystemBarsAppearance(mask, mask)
        val decor = sheet.window!!.decorView
        decor.viewTreeObserver.addOnWindowFocusChangeListener { hasFocus ->
          if (hasFocus) focused.countDown()
        }
        if (decor.hasWindowFocus()) focused.countDown()
      }
      assertTrue("The sheet must own focus before opening the alert", focused.await(15, TimeUnit.SECONDS))
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, com.google.android.material.R.style.Theme_Material3_Light_NoActionBar)
        val alert = MaterialAlertDialogBuilder(context).setTitle("Payment").setPositiveButton("OK", null).create()
        try {
          assertTrue(sheet.window!!.decorView.hasWindowFocus())
          val stockDim = alert.window!!.attributes.dimAmount
          showMaterialAlert(alert, activity.window.decorView)
          assertEquals(mask, alert.window!!.insetsController!!.systemBarsAppearance and mask)
          assertEquals(stockDim, alert.window!!.attributes.dimAmount, 0f)
          assertEquals(0, activity.window.insetsController!!.systemBarsAppearance and mask)
          alert.window!!.setDimAmount(0.75f)
          matchStatusBarForeground(sheet.window!!.decorView, alert.window!!.decorView)
          assertEquals(0.75f, alert.window!!.attributes.dimAmount, 0f)
          alert.window!!.setDimAmount(0.32f)
          matchStatusBarForeground(activity.window.decorView, alert.window!!.decorView)
          assertEquals(0.32f, alert.window!!.attributes.dimAmount, 0f)
        } finally {
          alert.dismiss()
          sheet.dismiss()
        }
      }
    }
  }

  @Test fun sheetKeepsTheNativeDialogsSystemIconsAcrossResizeAndDragging() {
    assumeTrue(Build.VERSION.SDK_INT >= Build.VERSION_CODES.R)
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val context = ContextThemeWrapper(activity, R.style.Theme_Material3_Light_NoActionBar)
        val dialog = BottomSheetDialog(context)
        try {
          dialog.setContentView(TextView(context))
          dialog.show()
          val status = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
          val nav = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
          val source = activity.window.insetsController!!
          val target = dialog.window!!.insetsController!!
          source.setSystemBarsAppearance(0, status)
          target.setSystemBarsAppearance(status or nav, status or nav)

          val host = FrameLayout(context)
          val surface = MaterialShapeDrawable().apply { fillColor = ColorStateList.valueOf(Color.WHITE) }
          val panel = FrameLayout(context).apply { background = surface }
          host.addView(panel)
          val bounds = MaterialSheetBackdropBounds(host, panel, View(context), View(context))
          fun checkInk(label: String) {
            val stock = target.systemBarsAppearance
            bounds.update()
            assertEquals(label, stock, target.systemBarsAppearance)
          }
          host.layout(0, 0, 2560, 1600)
          panel.layout(640, 0, 1920, 1600)
          checkInk("White tablet panel leaves the dark margins visible")
          host.layout(0, 0, 1080, 2400)
          panel.layout(0, 0, 1080, 2400)
          checkInk("Restored full-width white panel")
          panel.translationY = 200f
          checkInk("Drag reveals the upper edge")
          panel.translationY = 0f
          checkInk("Drag back without a new layout")
          surface.fillColor = ColorStateList.valueOf(Color.BLACK)
          checkInk("Theme changed while expanded")
          source.setSystemBarsAppearance(status, status)
          target.setSystemBarsAppearance(0, status)
          panel.layout(0, 100, 1080, 2400)
          checkInk("Exposed light activity")
          panel.layout(0, 0, 1080, 2400)
          checkInk("Hidden status bar leaves appearance untouched")
          checkInk("Dark sheet covers the light activity")
          assertEquals("Activity remains unchanged", status, source.systemBarsAppearance and status)
          bounds.restore()
          assertEquals("Restoring the backdrop preserves native navigation and status icons", nav,
            target.systemBarsAppearance and (status or nav))
        } finally {
          dialog.dismiss()
        }
      }
    }
  }

  @Test fun disabledOutsideDismissalBlocksOnlyBackdropTaps() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val ctx = runner.targetContext
      val host = FrameLayout(ctx)
      val sheet = View(ctx)
      var clicks = 0
      val scrim = object : View(ctx) {
        override fun onTouchEvent(event: MotionEvent): Boolean {
          if (event.actionMasked == MotionEvent.ACTION_UP) callOnClick()
          return true
        }
      }
      scrim.setOnClickListener { clicks++ }
      val bounds = MaterialSheetBackdropBounds(host, sheet, scrim, View(ctx))
      bounds.configure(true, false, false, true)
      fun send(action: Int, x: Float = 50f) {
        val event = MotionEvent.obtain(0L, 0L, action, x, 120f, 0)
        try { scrim.dispatchTouchEvent(event) } finally { event.recycle() }
      }
      send(MotionEvent.ACTION_DOWN)
      send(MotionEvent.ACTION_MOVE, 800f)
      send(MotionEvent.ACTION_UP)
      send(MotionEvent.ACTION_DOWN)
      send(MotionEvent.ACTION_POINTER_DOWN)
      send(MotionEvent.ACTION_POINTER_UP)
      send(MotionEvent.ACTION_UP)
      send(MotionEvent.ACTION_DOWN)
      send(MotionEvent.ACTION_CANCEL)
      assertEquals(0, clicks)
      bounds.configure(true, true, false, true)
      send(MotionEvent.ACTION_DOWN)
      send(MotionEvent.ACTION_UP)
      assertEquals(1, clicks)
      assertTrue(scrim.performClick())
      assertEquals(2, clicks)
      bounds.restore()
      send(MotionEvent.ACTION_DOWN)
      send(MotionEvent.ACTION_UP, 800f)
      assertEquals(3, clicks)
    }
  }

  @Test fun aCoalescedDragUsesTheNativeScrimClickPolicy() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = runner.targetContext
      var clicks = 0
      val scrim = object : View(context) {
        override fun onTouchEvent(event: MotionEvent): Boolean {
          if (event.actionMasked == MotionEvent.ACTION_UP) callOnClick()
          return true
        }
      }
      scrim.setOnClickListener { clicks++ }
      val bounds = MaterialSheetBackdropBounds(FrameLayout(context), View(context), scrim, View(context))
      fun drag(farthest: Float) {
        fun send(event: MotionEvent) {
          try { assertTrue(scrim.dispatchTouchEvent(event)) } finally { event.recycle() }
        }
        send(MotionEvent.obtain(0L, 0L, MotionEvent.ACTION_DOWN, 50f, 120f, 0))
        // The frame contains a trip past slop and a return to the down point.
        val move = MotionEvent.obtain(0L, 8L, MotionEvent.ACTION_MOVE, farthest, 120f, 0)
        move.addBatch(16L, 50f, 120f, 1f, 1f, 0)
        assertEquals(1, move.historySize)
        send(move)
        send(MotionEvent.obtain(0L, 24L, MotionEvent.ACTION_UP, 50f, 120f, 0))
      }
      drag(800f)
      assertEquals("Android dispatches the release to the scrim", 1, clicks)
      drag(51f)
      assertEquals("Minor motion still lets the next tap dismiss", 2, clicks)
      bounds.restore()
    }
  }

  @Test fun independentPanelAndScrimContactsRetainTheHostSplittingPolicy() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = runner.targetContext
      val host = FrameLayout(context).apply { isMotionEventSplittingEnabled = true }
      var edits = 0
      val panel = object : View(context) {
        // Use the same unsplit contact handling as MaterialInputView.
        private val touches = MaterialSingleTouch(control = this)
        override fun dispatchTouchEvent(event: MotionEvent): Boolean =
          touches.dispatchControl(this, event) { super.dispatchTouchEvent(it) }
        override fun onTouchEvent(event: MotionEvent): Boolean {
          if (event.actionMasked == MotionEvent.ACTION_UP) callOnClick()
          return true
        }
      }
      panel.setOnClickListener { edits++ }
      var clicks = 0
      val scrim = object : View(context) {
        override fun onTouchEvent(event: MotionEvent): Boolean {
          if (event.actionMasked == MotionEvent.ACTION_UP) callOnClick()
          return true
        }
      }
      scrim.setOnClickListener { clicks++ }
      host.addView(scrim)
      host.addView(panel)
      host.layout(0, 0, 480, 640)
      scrim.layout(0, 0, 480, 640)
      panel.layout(0, 280, 480, 640)
      val bounds = MaterialSheetBackdropBounds(host, panel, scrim, View(context))
      val ids = Array(2) { index ->
        MotionEvent.PointerProperties().apply { id = index; toolType = MotionEvent.TOOL_TYPE_FINGER }
      }
      fun gesture(first: Float, second: Float?) {
        val points = listOfNotNull(first, second).map { position ->
          MotionEvent.PointerCoords().apply { x = 120f; y = position; pressure = 1f }
        }.toTypedArray()
        fun send(action: Int, count: Int) {
          val event = MotionEvent.obtain(0L, 0L, action, count, ids, points,
            0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0)
          try { assertTrue(host.dispatchTouchEvent(event)) } finally { event.recycle() }
        }
        send(MotionEvent.ACTION_DOWN, 1)
        if (second != null) {
          val index = 1 shl MotionEvent.ACTION_POINTER_INDEX_SHIFT
          send(MotionEvent.ACTION_POINTER_DOWN or index, 2)
          send(MotionEvent.ACTION_POINTER_UP or index, 2)
        }
        send(MotionEvent.ACTION_UP, 1)
      }
      assertTrue(host.isMotionEventSplittingEnabled)
      gesture(120f, 460f)
      assertEquals(1, clicks)
      assertEquals(1, edits)
      gesture(460f, 120f)
      assertEquals(2, clicks)
      assertEquals(2, edits)
      gesture(460f, null)
      assertEquals(3, edits)
      gesture(120f, null)
      assertEquals(3, clicks)
      assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO, scrim.importantForAccessibility)
      assertTrue(scrim.performClick())
      assertEquals(4, clicks)
      bounds.restore()
      assertTrue(host.isMotionEventSplittingEnabled)
      host.isMotionEventSplittingEnabled = false
      MaterialSheetBackdropBounds(host, panel, scrim, View(context)).restore()
      assertFalse(host.isMotionEventSplittingEnabled)
    }
  }

  @Test fun replacingASheetHostRetiresOnlyItsOwnBackdropBinding() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = runner.targetContext
      val parent = FrameLayout(context).apply { isMotionEventSplittingEnabled = true }
      val nested = FrameLayout(context).apply { isMotionEventSplittingEnabled = true }
      val panel = FrameLayout(context).apply { addView(nested) }
      val scrim = View(context).apply { isClickable = true }
      val outside = View(context).apply { isClickable = true }
      listOf(outside, scrim, panel).forEach { parent.addView(it) }
      fun bind() = MaterialSheetBackdropBounds(parent, panel, scrim, outside).also { it.update() }
      val first = bind()
      val inner = MaterialSheetBackdropBounds(nested, View(context), View(context), View(context))
      val replacement = bind()
      first.restore()
      assertTrue("Outer gesture splitting remains native", parent.isMotionEventSplittingEnabled)
      assertTrue("Nested sheet has its own gesture", nested.isMotionEventSplittingEnabled)
      assertFalse(outside.isClickable)
      assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO, scrim.importantForAccessibility)
      assertEquals(null, scrim.createAccessibilityNodeInfo().contentDescription)
      replacement.restore()
      first.update()
      assertTrue("The original dialog settings return", parent.isMotionEventSplittingEnabled)
      assertTrue(outside.isClickable)
      assertTrue(nested.isMotionEventSplittingEnabled)
      inner.restore()
      assertTrue(nested.isMotionEventSplittingEnabled)
    }
  }

  @Test fun centeredSheetKeepsSideTapsWithoutAnExtraReaderTarget() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val host = FrameLayout(activity)
        activity.setContentView(host)
        val outside = View(activity).apply { isClickable = true }
        val scrim = View(activity).apply { isClickable = true }
        val sheet = View(activity)
        listOf(outside, scrim, sheet).forEach { host.addView(it) }
        host.layout(0, 0, 600, 680)
        outside.layout(0, 0, 600, 680)
        scrim.layout(0, 0, 600, 680)
        sheet.layout(180, 0, 420, 680)
        val bounds = MaterialSheetBackdropBounds(host, sheet, scrim, outside)
        val origin = IntArray(2)
        host.getLocationOnScreen(origin)
        fun read(): Rect {
          bounds.update()
          val info = scrim.createAccessibilityNodeInfo()
          assertTrue(info.isClickable)
          assertEquals(null, info.contentDescription)
          assertFalse(info.isImportantForAccessibility)
          return Rect().apply {
            info.getBoundsInScreen(this)
            offset(-origin[0], -origin[1])
          }
        }
        scrim.layoutDirection = View.LAYOUT_DIRECTION_LTR
        assertEquals(Rect(0, 0, 600, 680), read())
        assertEquals(680, scrim.height)
        assertEquals(0, outside.height)
        scrim.layoutDirection = View.LAYOUT_DIRECTION_RTL
        assertEquals(Rect(0, 0, 600, 680), read())
        sheet.translationY = 360f
        assertEquals(Rect(0, 0, 600, 680), read())
        assertEquals(680, scrim.height)
        bounds.restore()
        assertTrue(outside.isClickable)
        assertTrue(scrim.createAccessibilityNodeInfo().contentDescription == null)
      }
    }
  }

  @Test fun entryKeepsScrimHiddenFromReadersWithoutChangingLiveTouchDispatch() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val host = FrameLayout(activity)
        activity.setContentView(host)
        val outside = View(activity).apply { isClickable = true }
        var recipient: View? = null
        class Target : View(activity) {
          init { isClickable = true }
          override fun onTouchEvent(event: MotionEvent): Boolean {
            if (event.actionMasked == MotionEvent.ACTION_DOWN) recipient = this
            return true
          }
        }
        val scrim = Target()
        val panel = Target()
        listOf(outside, scrim, panel).forEach { host.addView(it) }
        host.layout(0, 0, 600, 720)
        outside.layout(0, 0, 600, 720)
        scrim.layout(0, 0, 600, 720)
        val screen = IntArray(2).also { host.getLocationOnScreen(it) }
        val window = IntArray(2).also { host.getLocationInWindow(it) }
        fun touch(x: Int, y: Int, expected: View) {
          recipient = null
          for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_CANCEL)) {
            val event = MotionEvent.obtain(0L, 0L, action, x.toFloat(), y.toFloat(), 0)
            try { host.dispatchTouchEvent(event) } finally { event.recycle() }
          }
          assertEquals("Live touch at ($x,$y)", expected, recipient)
        }
        for (side in listOf(0, 150)) {
          panel.layout(side, 260, 600 - side, 720)
          val bounds = MaterialSheetBackdropBounds(host, panel, scrim, outside)
          fun draw(shift: Int, appeared: Boolean): Rect {
            panel.translationY = shift.toFloat()
            bounds.checkEntry(appeared, animatorsEnabled = true)
            bounds.update()
            val info = scrim.createAccessibilityNodeInfo()
            assertTrue(info.isClickable)
            val area = Rect().apply {
              info.getBoundsInScreen(this)
              offset(-screen[0], -screen[1])
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
              val local = Rect().apply {
                info.getBoundsInWindow(this)
                offset(-window[0], -window[1])
              }
              assertEquals("Window and screen expose the same action", area, local)
            }
            touch(300, 259 + shift, scrim)
            touch(300, 260 + shift, panel)
            if (side > 0) touch(side - 1, 500, scrim)
            return area
          }
          for ((shift, appeared) in listOf(153 to false, 68 to false, 0 to false, 35 to false, 80 to true, 105 to false)) {
            val frame = draw(shift, appeared)
            assertEquals(Rect(0, 0, 600, if (side > 0) 720 else 260 + shift), frame)
            assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO, scrim.importantForAccessibility)
            assertFalse(scrim.createAccessibilityNodeInfo().isImportantForAccessibility)
          }
          bounds.restore()
        }
      }
    }
  }

  @Test fun roundedSheetDimsTheExposedCornersWithoutExpandingTheDismissTarget() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val host = FrameLayout(activity)
        activity.setContentView(host)
        val outside = View(activity).apply { isClickable = true }
        val scrim = View(activity).apply { isClickable = true }
        val surface = MaterialShapeDrawable().apply {
          shapeAppearanceModel = shapeAppearanceModel.toBuilder()
            .setTopLeftCornerSize(28f).setTopRightCornerSize(48f).build()
        }
        val sheet = FrameLayout(activity).apply { background = surface }
        listOf(outside, scrim, sheet).forEach { host.addView(it) }
        host.layout(0, 0, 600, 900)
        outside.layout(0, 0, 600, 900)
        scrim.layout(0, 0, 600, 900)
        sheet.layout(0, 240, 600, 900)
        val bounds = MaterialSheetBackdropBounds(host, sheet, scrim, outside)
        val origin = IntArray(2)
        host.getLocationOnScreen(origin)
        fun checkEdge(paintEnd: Int, actionEnd: Int) {
          bounds.update()
          assertEquals(paintEnd, scrim.height)
          assertEquals(actionEnd, outside.height)
          val frame = Rect()
          scrim.createAccessibilityNodeInfo().getBoundsInScreen(frame)
          assertEquals(paintEnd, frame.bottom - origin[1])
          assertFalse(scrim.createAccessibilityNodeInfo().isImportantForAccessibility)
        }
        checkEdge(288, 240)
        sheet.translationY = 42f
        surface.interpolation = 0.5f
        checkEdge(306, 282)
        surface.interpolation = 0f
        checkEdge(282, 282)
        surface.interpolation = 1f
        sheet.translationY = -240f
        checkEdge(48, 0)
        assertFalse("Exposed corners alone cannot receive focus", scrim.createAccessibilityNodeInfo().isImportantForAccessibility)
        sheet.translationY = 649f
        checkEdge(900, 889)
        bounds.restore()
        assertEquals(900, outside.height)
        assertTrue(outside.isClickable)
      }
    }
  }

  @Test fun movingEdgeRetainsOneOutsideActionAndRestoresTheOriginalViews() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val ctx = runner.targetContext
      val host = FrameLayout(ctx)
      val outside = View(ctx).apply { isClickable = true }
      var clicks = 0
      val scrim = View(ctx).apply { setOnClickListener { clicks++ } }
      val sheet = FrameLayout(ctx)
      listOf(outside,scrim,sheet).forEach { host.addView(it) }
      host.layout(0,0,600,900)
      outside.layout(0,0,600,900)
      scrim.layout(0,0,600,900)
      sheet.layout(0,240,600,900)
      val bounds = MaterialSheetBackdropBounds(host,sheet,scrim,outside)
      bounds.update()
      assertEquals(240,scrim.height)
      assertEquals(240,outside.height)
      assertFalse(outside.isClickable)
      assertTrue(scrim.performClick())
      assertEquals(1,clicks)
      sheet.translationY = -240f
      bounds.update()
      assertEquals(0,scrim.height)
      sheet.translationY = 80f
      bounds.update()
      assertEquals(320,scrim.height)
      sheet.layout(40,240,560,900)
      bounds.update()
      assertEquals(900,scrim.height)
      bounds.restore()
      assertTrue(outside.isClickable)
      assertEquals(900,outside.height)
    }
  }
}
