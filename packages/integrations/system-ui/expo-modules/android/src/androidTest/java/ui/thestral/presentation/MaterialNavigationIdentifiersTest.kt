package ui.thestral.presentation

import android.app.Activity
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Rect
import android.view.View
import android.view.inputmethod.BaseInputConnection
import android.view.inputmethod.EditorInfo
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.TextView
import androidx.appcompat.widget.Toolbar
import androidx.core.view.allViews
import androidx.core.view.children
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.views.view.ReactViewGroup
import com.google.android.material.appbar.CollapsingToolbarLayout
import com.google.android.material.navigation.NavigationBarView
import com.google.android.material.search.SearchBar
import com.google.android.material.search.SearchView
import com.google.android.material.tabs.TabLayout
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

@Suppress("DEPRECATION")
class MaterialNavigationIdentifiersTest {
  private fun withNavigation(check: (MaterialNavigationView) -> Unit) {
    ReactNativeFeatureFlagsForTests.setUp()
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = object : BridgeReactContext(runner.targetContext) {
        override fun isBridgeless() = true
        override fun getNativeModules() = emptyList<com.facebook.react.bridge.NativeModule>()
      }
      val themed = ThemedReactContext(react, runner.targetContext, null, 1)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      check(MaterialNavigationView(themed, app))
    }
  }

  private fun View.layoutForTest() {
    measure(View.MeasureSpec.makeMeasureSpec(1080, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec(1800, View.MeasureSpec.AT_MOST))
    layout(0, 0, measuredWidth, measuredHeight)
  }

  private fun destinations(count: Int) = List(count) { index ->
    MaterialNavigationItem().apply {
      id = "route-$index"
      label = "Route $index"
      accessibilityLabel = "Destination $index"
      testID = "tab-$index"
      selected = index == 1
    }
  }

  @Test fun fourAndFiveDestinationsKeepEveryLabelUnlessIconsAloneWereRequested() = withNavigation { host ->
    for (count in 4..5) for (icons in listOf(false, true)) {
      val routes = destinations(count).onEach { it.systemImage = "star" }
      host.configure(MaterialNavigationConfig().apply {
        kind = "tabs"
        items = routes
        iconOnly = icons
      })
      val bar = host.getChildAt(0) as NavigationBarView
      bar.layoutForTest()
      for ((index, route) in routes.withIndex()) {
        val item = bar.findViewById<View>(index + 1)
        val labels = item.allViews.filterIsInstance<android.widget.TextView>()
          .filter { label ->
            label.text.toString() == route.label && label.width > 0 && label.height > 0 &&
              generateSequence<View>(label) { it.parent as? View }.all { it.visibility == View.VISIBLE }
          }
        assertEquals("Visible labels for ${route.label} with $count tabs", if (icons) 0 else 1, labels.count())
      }
    }
  }

  @Test fun tabsAndRailsExposeTheDestinationIdOnTheActualMaterialItem() = withNavigation { host ->
    for (type in listOf("tabs", "rail")) {
      host.configure(MaterialNavigationConfig().apply { kind = type; items = destinations(3) })
      val bar = host.getChildAt(0) as NavigationBarView
      bar.layoutForTest()
      repeat(3) { index ->
        val item = bar.findViewById<View>(index + 1)
        val node = item.createAccessibilityNodeInfo()
        assertEquals("tab-$index", node.viewIdResourceName)
        assertEquals("Destination $index", item.contentDescription.toString())
        assertEquals(index == 1, item.isSelected)
        assertEquals(index == 1, bar.menu.getItem(index).isChecked)
      }
    }
  }

  @Test fun scrollingTabAndSidebarDestinationsKeepTheirOwnIdentifiers() = withNavigation { host ->
    host.configure(MaterialNavigationConfig().apply { kind = "tabs"; items = destinations(6) })
    val strip = host.getChildAt(0) as TabLayout
    strip.layoutForTest()
    repeat(6) { index ->
      val tab = requireNotNull(strip.getTabAt(index))
      assertEquals("tab-$index", tab.view.createAccessibilityNodeInfo().viewIdResourceName)
      assertEquals(index == 1, tab.isSelected)
    }
    host.configure(MaterialNavigationConfig().apply { kind = "rail"; items = destinations(10) })
    val sidebar = host.getChildAt(0) as NavigationBarView
    sidebar.layoutForTest()
    val entries = sidebar.allViews.filter { it.id in 1..10 }.toList()
    assertEquals(10, entries.size)
    for (entry in entries) {
      assertEquals("tab-${entry.id - 1}", entry.createAccessibilityNodeInfo().viewIdResourceName)
    }
  }

  @Test fun largeTitlePaintsWhenFabricLaysOutTheBarBeforeMountingIt() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var activity: Activity
      lateinit var title: CollapsingToolbarLayout
      scenario.onActivity { activity = it }
      withNavigation { host ->
        val parent = ReactViewGroup(host.context)
        activity.setContentView(parent)
        host.configure(MaterialNavigationConfig().apply { kind = "large"; this.title = "Library" })
        val height = (152 * host.resources.displayMetrics.density).toInt()
        host.measure(View.MeasureSpec.makeMeasureSpec(1080, View.MeasureSpec.EXACTLY),
          View.MeasureSpec.makeMeasureSpec(height, View.MeasureSpec.EXACTLY))
        host.layout(0, 0, host.measuredWidth, height)
        title = host.findViewById(R.id.thestral_collapsing)
        assertFalse(title.isAttachedToWindow)
        // ReactViewGroup will not lay its child out again when it attaches.
        parent.addView(host)
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity {
        assertTrue(title.isAttachedToWindow)
        // Compare just the expanded region below the small toolbar. The
        // accessibility title alone does not guarantee any text was drawn.
        fun expanded() = Bitmap.createBitmap(title.width, title.height / 2, Bitmap.Config.ARGB_8888).also {
          title.draw(Canvas(it).apply { translate(0f, -it.height.toFloat()) })
        }
        val painted = expanded()
        title.title = ""
        assertFalse("Empty expanded title on first mount", painted.sameAs(expanded()))
      }
    }
  }

  @Test fun backToolbarAndStandaloneActionsUseTheActionIdAndKeepTheNativeLabel() = withNavigation { host ->
    val add = MaterialNavigationItem().apply { id = "new"; label = "Add"; systemImage = "plus" }
    val pop = MaterialNavigationItem().apply { id = "previous"; label = "Go back" }
    for (type in listOf("bar", "large", "toolbar")) {
      host.configure(MaterialNavigationConfig().apply {
        kind = type
        back = pop
        items = listOf(add)
      })
      val root = host.getChildAt(0)
      root.layoutForTest()
      val bar = root.allViews.filterIsInstance<Toolbar>().single()
      val back = bar.children.filterIsInstance<ImageButton>().single()
      assertEquals("previous", back.createAccessibilityNodeInfo().viewIdResourceName)
      assertEquals("Go back", back.contentDescription)
      val action = bar.findViewById<View>(bar.menu.getItem(0).itemId)
      assertEquals("new", action.createAccessibilityNodeInfo().viewIdResourceName)
      assertEquals("Add", action.contentDescription)
      assertTrue(action.isClickable)
    }
    for (type in listOf("circle", "accessory")) {
      host.configure(MaterialNavigationConfig().apply { kind = type; items = listOf(add) })
      val button = host.getChildAt(0)
      assertEquals("new", button.createAccessibilityNodeInfo().viewIdResourceName)
      assertEquals("Add", button.contentDescription)
    }
  }

  @Test fun barsAndTabsResolvePlatformSymbolsAndTheAppsOwnDrawables() = withNavigation { host ->
    val names = listOf("person", "chart.bar.fill", "square.grid.2x2", "thestral_star", "missing_symbol")
    val routes = destinations(names.size).onEachIndexed { index, item -> item.systemImage = names[index] }
    val size = (24 * host.resources.displayMetrics.density).roundToInt()
    for (name in names.take(3)) {
      val resource = materialIcon(name, host.context)
      assertEquals("Bundled vector for $name", host.resources.getResourcePackageName(R.drawable.thestral_star),
        host.resources.getResourcePackageName(resource))
    }
    for (type in listOf("bar", "tabs")) {
      host.configure(MaterialNavigationConfig().apply { kind = type; items = routes })
      val bar = host.getChildAt(0)
      val menu = if (bar is Toolbar) bar.menu else (bar as NavigationBarView).menu
      for ((index, name) in names.withIndex()) {
        val item = menu.getItem(index)
        assertEquals("$type icon for $name", name != "missing_symbol", item.icon != null)
        item.icon?.let { icon ->
          assertEquals("$type width for $name", size, icon.intrinsicWidth)
          assertEquals("$type height for $name", size, icon.intrinsicHeight)
        }
        assertEquals(routes[index].label, item.title)
      }
    }

    // Toolbar and ActionMenuItemView otherwise use the drawable's intrinsic
    // dimensions, including the framework camera's larger 32dp artwork.
    val photo = MaterialNavigationItem().apply { label = "Camera"; systemImage = "ic_menu_camera" }
    for (type in listOf("bar", "large", "toolbar")) {
      host.configure(MaterialNavigationConfig().apply { kind = type; back = photo; items = listOf(photo) })
      val root = host.getChildAt(0)
      root.layoutForTest()
      val bar = root.allViews.filterIsInstance<Toolbar>().single()
      val button = bar.children.filterIsInstance<ImageButton>().single()
      val action = bar.findViewById<TextView>(bar.menu.getItem(0).itemId)
      for (icon in listOf(requireNotNull(button.drawable), action.compoundDrawables.filterNotNull().single())) {
        assertEquals("$type toolbar width", size, icon.bounds.width())
        assertEquals("$type toolbar height", size, icon.bounds.height())
      }
    }
  }

  @Test fun searchBindsAndClearsIdentifiersOnTheReusedBarEditorAndActions() = withNavigation { host ->
    fun render(identifier: String?) {
      host.configure(MaterialNavigationConfig().apply {
        kind = "search"
        title = "Search stations"
        testID = identifier
        dismissTestID = identifier?.let { "$it-close" }
        items = if (identifier == null) emptyList() else listOf(MaterialNavigationItem().apply {
          id = "$identifier-filter"
          label = "Filter"
          systemImage = "more"
        })
      })
      host.getChildAt(0).layoutForTest()
    }
    render("first")
    val bar = host.allViews.filterIsInstance<SearchBar>().single()
    val search = host.allViews.filterIsInstance<SearchView>().single()
    val dismiss = search.toolbar.children.filterIsInstance<ImageButton>().first()
    for (id in listOf("first", "second")) {
      if (id == "second") render(id)
      assertSame(search, host.allViews.filterIsInstance<SearchView>().single())
      assertEquals(id, bar.createAccessibilityNodeInfo().viewIdResourceName)
      assertEquals(id, search.editText.createAccessibilityNodeInfo().viewIdResourceName)
      assertEquals("$id-close", dismiss.createAccessibilityNodeInfo().viewIdResourceName)
      for (toolbar in listOf(bar, search.toolbar)) {
        val action = toolbar.findViewById<View>(toolbar.menu.getItem(0).itemId)
        assertEquals("$id-filter", action.createAccessibilityNodeInfo().viewIdResourceName)
      }
    }
    render(null)
    assertNotEquals("second", bar.createAccessibilityNodeInfo().viewIdResourceName)
    assertNotEquals("second", search.editText.createAccessibilityNodeInfo().viewIdResourceName)
    assertNotEquals("second-close", dismiss.createAccessibilityNodeInfo().viewIdResourceName)
    assertFalse(search.toolbar.menu.hasVisibleItems())
    assertFalse(bar.menu.hasVisibleItems())
  }

  @Test fun labeledDismissFollowsTheSearchEditorAndClosesItWithoutHidingResults() = withNavigation { host ->
    host.configure(MaterialNavigationConfig().apply {
      kind = "search"
      title = "Search"
      testID = "query"
      dismissLabel = "Close"
      dismissTestID = "close-query"
    })
    val root = host.getChildAt(0) as FrameLayout
    val bar = root.allViews.filterIsInstance<SearchBar>().single()
    val field = root.allViews.filterIsInstance<SearchView>().single()
    val result = View(host.context).apply { importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES }
    host.addView(result)
    val original = bar.importantForAccessibility
    field.setVisible(true)
    root.layoutForTest()
    val close = field.toolbar.allViews.single { it.contentDescription == "Close" }
    assertEquals("close-query", close.createAccessibilityNodeInfo().viewIdResourceName)
    fun bounds(view: View) = Rect().also {
      view.getDrawingRect(it)
      root.offsetDescendantRectToMyCoords(view, it)
    }
    val queryBounds = bounds(field.editText)
    val closeBounds = bounds(close)
    assertTrue("Editor $queryBounds should precede dismiss $closeBounds",
      queryBounds.width() > 0 && closeBounds.width() > 0 && queryBounds.right <= closeBounds.left)
    assertEquals("query", field.editText.createAccessibilityNodeInfo().viewIdResourceName)
    assertNotEquals("query", bar.createAccessibilityNodeInfo().viewIdResourceName)
    assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS, bar.importantForAccessibility)
    assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_YES, result.importantForAccessibility)
    assertTrue(close.performClick())
    assertFalse(field.isShowing)
    field.setVisible(false)
    assertEquals(original, bar.importantForAccessibility)
    assertEquals("query", bar.createAccessibilityNodeInfo().viewIdResourceName)
    host.configure(MaterialNavigationConfig().apply { kind = "search" })
    assertEquals(0, field.toolbar.menu.size())
    assertTrue(field.toolbar.children.filterIsInstance<ImageButton>().single().isClickable)
  }

  @Test fun staleSearchEchoesCannotUndoTypingDeletionOrSelection() = withNavigation { host ->
    fun render(query: String, count: Int) {
      host.configure(MaterialNavigationConfig().apply {
        kind = "search"
        value = query
        eventCount = count
      })
    }
    render("", 0)
    val editor = host.allViews.filterIsInstance<SearchView>().single().editText
    editor.text.append("S")
    editor.text.append("af")
    editor.text.append("fron")
    editor.text.delete(1, 2)
    editor.setSelection(1, 3)
    for ((index, stale) in listOf("", "S", "Saf", "Saffron").withIndex()) {
      render(stale, index)
      assertEquals("Stale event $index", "Sffron", editor.text.toString())
      assertEquals(1, editor.selectionStart)
      assertEquals(3, editor.selectionEnd)
    }
    // The current owner can reject the deletion or replace a later edit.
    render("Saffron", 4)
    assertEquals("Saffron", editor.text.toString())
    editor.text.append(" Orbit")
    render("Orbit", 5)
    assertEquals("Orbit", editor.text.toString())
    assertEquals(editor.length(), editor.selectionStart)
  }

  private fun MaterialNavigationView.renderQuery(query: String, count: Int) {
    configure(MaterialNavigationConfig().apply {
      kind = "search"
      value = query
      eventCount = count
      testID = "query"
    })
  }

  @Test fun deferredSearchPreservesTheEditorCaretAndComposingText() = withNavigation { host ->
    host.renderQuery("maps", 0)
    val editor = host.allViews.filterIsInstance<SearchView>().single().editText
    editor.setSelection(3)
    val input = requireNotNull(editor.onCreateInputConnection(EditorInfo()))
    assertTrue(input.setComposingText("le", 1))
    val composing = editor.text

    fun assertComposing() {
      assertSame(editor, host.allViews.filterIsInstance<SearchView>().single().editText)
      assertSame(composing, editor.text)
      assertEquals("maples", editor.text.toString())
      assertEquals(5, editor.selectionStart)
      assertEquals(5, editor.selectionEnd)
      assertEquals(3, BaseInputConnection.getComposingSpanStart(editor.text))
      assertEquals(5, BaseInputConnection.getComposingSpanEnd(editor.text))
      assertEquals("query", editor.createAccessibilityNodeInfo().viewIdResourceName)
    }
    assertComposing()
    host.renderQuery("maps", 0)
    assertComposing()
    host.renderQuery("maples", 1)
    assertComposing()
  }

  @Test fun currentSearchAcknowledgementCanRejectOrTransformAnEdit() = withNavigation { host ->
    host.renderQuery("", 0)
    val editor = host.allViews.filterIsInstance<SearchView>().single().editText
    editor.text.append("a")
    host.renderQuery("", 1)
    assertEquals("", editor.text.toString())
    assertEquals(0, editor.selectionStart)
    assertEquals(0, editor.selectionEnd)
    editor.text.append("map")
    host.renderQuery("MAP", 2)
    assertEquals("MAP", editor.text.toString())
    assertEquals(3, editor.selectionStart)
    assertEquals(3, editor.selectionEnd)
  }
}
