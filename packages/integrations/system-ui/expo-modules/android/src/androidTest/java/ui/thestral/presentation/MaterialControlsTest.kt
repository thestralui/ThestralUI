package ui.thestral.presentation

import android.view.MotionEvent
import android.view.View
import android.widget.FrameLayout
import android.widget.TextView
import androidx.appcompat.widget.PopupMenu
import androidx.core.view.allViews
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.google.android.material.appbar.CollapsingToolbarLayout
import com.google.android.material.appbar.MaterialToolbar
import com.google.android.material.bottomappbar.BottomAppBar
import com.google.android.material.bottomnavigation.BottomNavigationView
import com.google.android.material.button.MaterialButton
import com.google.android.material.chip.Chip
import com.google.android.material.floatingactionbutton.FloatingActionButton
import com.google.android.material.search.SearchBar
import com.google.android.material.search.SearchView
import com.google.android.material.tabs.TabLayout
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialControlsTest {
  @Test fun moveChevronsUsePairedMaterialIcons() {
    assertEquals(R.drawable.thestral_expand_less, materialIcon("chevron.up"))
    assertEquals(R.drawable.thestral_expand_more, materialIcon("chevron.down"))
  }

  @Test fun navigationMeasurementMatchesAWrappedMaterialBarAndAccessory() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = runner.targetContext.materialTheme()
      val display = context.resources.displayMetrics
      val width = View.MeasureSpec.makeMeasureSpec(display.widthPixels, View.MeasureSpec.EXACTLY)
      val height = View.MeasureSpec.makeMeasureSpec(display.heightPixels, View.MeasureSpec.AT_MOST)
      val row = android.widget.LinearLayout(context)
      val tabs = BottomNavigationView(context).apply {
        listOf("Library", "Saved", "Search").forEachIndexed { index, name ->
          menu.add(0, index + 1, index, name).setIcon(R.drawable.thestral_add)
        }
        selectedItemId = 1
      }
      val action = FloatingActionButton(context).apply { setImageResource(R.drawable.thestral_add) }
      row.addView(tabs, android.widget.LinearLayout.LayoutParams(0, -2, 1f))
      row.addView(action, -2, -2)
      row.measure(width, height)
      val nativeTabs = tabs.measuredWidth to tabs.measuredHeight
      val nativeAction = action.measuredWidth to action.measuredHeight
      assertEquals(nativeTabs, measureNavigationControl(tabs,
        View.MeasureSpec.makeMeasureSpec(nativeTabs.first, View.MeasureSpec.EXACTLY), display.heightPixels))
      assertEquals(nativeAction, measureNavigationControl(action, width, display.heightPixels))
    }
  }

  @Suppress("DEPRECATION")
  @Test fun materialWidgetsOwnTheirIconsTitlesAndSelectionInBothThemes() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(runner.targetContext)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val sampleText = MaterialSelectableTextView(react, app)
      sampleText.text = "Central Station"
      sampleText.size = 22f
      sampleText.update()
      val nativeLabel = sampleText.getChildAt(0) as com.google.android.material.textview.MaterialTextView
      assertTrue(nativeLabel.isTextSelectable)
      assertEquals("Central Station", nativeLabel.text.toString())
      android.text.Selection.setSelection(nativeLabel.text as android.text.Spannable, 0, 7)
      sampleText.update()
      assertEquals(7, nativeLabel.selectionEnd)
      sampleText.selectable = false
      sampleText.update()
      assertFalse(nativeLabel.isTextSelectable)
      val action = MaterialActionView(react, app)
      val nav = MaterialNavigationView(react, app)
      for (night in listOf(false, true)) {
        action.configure(MaterialActionConfig().apply {
          title = "Add"
          dark = night
          systemImage = "plus"
        })
        val button = action.getChildAt(0) as MaterialButton
        assertEquals("Add", button.text.toString())
        assertNotNull(button.icon)
        assertTrue(button.isFocusable)
        assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_YES, button.importantForAccessibility)
        action.configure(MaterialActionConfig().apply {
          title = "Add"
          dark = night
          focusable = false
          accessible = false
        })
        assertFalse(button.isFocusable)
        assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO, button.importantForAccessibility)
        action.configure(MaterialActionConfig().apply { title = "Add"; dark = night })
        assertTrue(button.isFocusable)
        assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_YES, button.importantForAccessibility)
        action.configure(MaterialActionConfig().apply {
          title = "Saved"
          dark = night
          filterChip = true
          systemImage = "chevron.down"
          leadingSystemImage = "star.fill"
          imagePlacement = "trailing"
        })
        val chip = action.getChildAt(0) as Chip
        assertTrue(chip.isChipIconVisible && chip.isCloseIconVisible)
        val add = MaterialNavigationItem().apply { id = "add"; label = "Add"; systemImage = "plus" }
        fun mount(type: String): View {
          nav.configure(MaterialNavigationConfig().apply {
            dark = night
            kind = type
            title = "Directory"
            items = listOf(add)
          })
          return nav.getChildAt(0)
        }
        assertEquals("Directory", (mount("bar") as MaterialToolbar).title)
        assertEquals("Directory", mount("large").allViews.filterIsInstance<CollapsingToolbarLayout>().single().title)
        val toolbar = mount("toolbar") as BottomAppBar
        assertNotNull(toolbar.menu.getItem(0).icon)
        assertNotNull((mount("circle") as MaterialButton).icon)
        assertNotNull((mount("accessory") as FloatingActionButton).drawable)
        val tabs = mount("tabs") as BottomNavigationView
        assertEquals("Add", tabs.menu.getItem(0).title)
        nav.configure(MaterialNavigationConfig().apply {
          dark = night
          kind = "tabs"
          items = List(6) { index -> MaterialNavigationItem().apply {
            id = index.toString()
            label = "Tab $index"
            selected = index == 5
          } }
        })
        val strip = nav.getChildAt(0) as TabLayout
        assertEquals(6, strip.tabCount)
        assertEquals(5, strip.selectedTabPosition)
        strip.getTabAt(1)!!.select()
        assertEquals("An unconfirmed press cannot change routes", 5, strip.selectedTabPosition)
        val search = mount("search")
        assertEquals("Directory", search.allViews.filterIsInstance<SearchBar>().single().hint)
        val field = search.allViews.filterIsInstance<SearchView>().single()
        assertEquals("Directory", field.hint)
        nav.configure(MaterialNavigationConfig().apply {
          dark = night
          kind = "search"
          dismissLabel = "Dismiss search"
          dismissTestID = "close-search"
          items = listOf(add)
        })
        assertEquals("Dismiss search", field.toolbar.navigationContentDescription)
        assertEquals("Add", field.toolbar.menu.getItem(0).title)
        assertNotNull(field.toolbar.menu.getItem(0).icon)
        nav.configure(MaterialNavigationConfig().apply { dark = night; kind = "search" })
        assertEquals(0, field.toolbar.menu.size())
      }
    }
  }

  @Suppress("DEPRECATION")
  @Test fun contextTriggerOwnsPaddingWhileEditTriggerUsesTextViewSelection() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val provider = object : ModulesProvider {
        override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
      }
      val react: ReactApplicationContext = BridgeReactContext(runner.targetContext)
      val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
      val host = MaterialInteractionView(react, app)
      val text = TextView(react).apply { text = "Central Station" }
      host.addView(FrameLayout(react).apply { addView(text) })
      val down = MotionEvent.obtain(0, 0, MotionEvent.ACTION_DOWN, 28f, 40f, 0)
      try {
        assertFalse(host.onInterceptTouchEvent(down))
        host.menu.items = """[{"id":"1/a","title":"Saved"}]"""
        assertTrue(host.onInterceptTouchEvent(down))
        host.mode = "edit"
        host.selectedText = "Central Station"
        assertFalse(host.onInterceptTouchEvent(down))
        assertTrue(text.isTextSelectable)
        assertNotNull(text.customSelectionActionModeCallback)
        host.selectedText = null
        assertTrue(host.onInterceptTouchEvent(down))
        assertEquals(null, text.customSelectionActionModeCallback)
        assertFalse(text.isTextSelectable)
        host.selectedText = "Central Station"
        text.setTextIsSelectable(true)
        val original = object : android.view.ActionMode.Callback {
          override fun onCreateActionMode(mode: android.view.ActionMode, menu: android.view.Menu) = true
          override fun onPrepareActionMode(mode: android.view.ActionMode, menu: android.view.Menu) = false
          override fun onActionItemClicked(mode: android.view.ActionMode, item: android.view.MenuItem) = false
          override fun onDestroyActionMode(mode: android.view.ActionMode) {}
        }
        text.customSelectionActionModeCallback = original
        assertFalse(host.onInterceptTouchEvent(down))
        host.mode = "context"
        assertTrue(text.isTextSelectable)
        assertTrue(original === text.customSelectionActionModeCallback)
        host.colorScheme = "light"
        val light = host.commandTheme()
        host.colorScheme = "dark"
        val dark = host.commandTheme()
        fun surface(theme: android.content.Context) = com.google.android.material.color.MaterialColors.getColor(
          theme, com.google.android.material.R.attr.colorSurface, 0)
        assertTrue(surface(light) != surface(dark))
        host.mode = "context"
        host.removeAllViews()
        val touch = mutableListOf<Int>()
        val action = MaterialButton(react.materialTheme()).apply {
          setOnTouchListener { _, event -> touch.add(event.actionMasked); true }
        }
        host.addView(action)
        host.layout(0, 0, 200, 100)
        action.layout(0, 0, 200, 100)
        assertTrue(host.dispatchTouchEvent(down))
        val up = MotionEvent.obtain(down).apply { this.action = MotionEvent.ACTION_UP }
        try {
          assertTrue(host.dispatchTouchEvent(up))
        } finally {
          up.recycle()
        }
        assertEquals(listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP), touch)
        host.mode = "command"
        assertTrue(host.isClickable)
        assertFalse(host.isLongClickable)
        assertTrue(host.onInterceptTouchEvent(down))
        // Managed context submenus use a command popup on hold. A short
        // tap must still reach the native button inside their trigger.
        host.menu.submenuPath = emptyList()
        host.menuLongPress = true
        assertFalse(host.isClickable)
        assertTrue(host.isLongClickable)
        touch.clear()
        assertTrue(host.dispatchTouchEvent(down))
        val release = MotionEvent.obtain(down).apply { this.action = MotionEvent.ACTION_UP }
        try {
          assertTrue(host.dispatchTouchEvent(release))
        } finally {
          release.recycle()
        }
        assertEquals(listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP), touch)
        host.menuOpen = true
        host.updateCommand()
        assertFalse("A detached trigger cannot present a popup", host.menu.showing)
        host.mode = "context"
        assertFalse(host.isClickable)
        assertTrue(host.isLongClickable)
      } finally {
        down.recycle()
      }
    }
  }

  @Test fun nativeMenuActionsAndDeferredResultsStayWithTheOriginalPopup() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val theme = runner.targetContext.materialTheme()
      val popup = PopupMenu(theme, View(theme))
      val actions = mutableListOf<String>()
      var request = ""
      val session = MaterialMenuSession({}, { actions.add(it) }, { _, token -> request = token })
      session.items = """[
        {"id":"1/a","title":"Saved","state":"on","systemImage":"bookmark","accessibilityLabel":"Saved places"},
        {"id":"1/b","title":"Unavailable","disabled":true},
        {"id":"1/c","type":"deferred"}
      ]"""
      session.populate(popup.menu)
      val first = popup.menu.getItem(0)
      assertEquals("Saved", first.title)
      assertEquals("Saved places", androidx.core.view.MenuItemCompat.getContentDescription(first))
      assertTrue(first.isChecked)
      assertNotNull(first.icon)
      assertFalse(popup.menu.getItem(1).isEnabled)
      session.items = """[{"id":"2/a","title":"Other"}]"""
      assertTrue(popup.menu.performIdentifierAction(first.itemId, 0))
      assertEquals(listOf("1/a"), actions)
      session.close()
      MaterialMenuSession.resolve(request, """[{"id":"1/c/d","title":"Late"}]""")
      assertEquals(3, popup.menu.size())
    }
  }
}
