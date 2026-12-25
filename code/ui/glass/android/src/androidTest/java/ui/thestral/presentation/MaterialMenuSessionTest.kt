package ui.thestral.presentation

import android.app.Activity
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.view.Gravity
import android.view.View
import android.widget.Button
import androidx.appcompat.widget.PopupMenu
import androidx.core.view.MenuItemCompat
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.R as ReactR
import org.junit.Assert.*
import org.junit.Test

class MaterialMenuSessionTest {
  private val runner get() = InstrumentationRegistry.getInstrumentation()

  @Test fun mixedDestructiveRowsAndSectionBoundariesRemainDistinct() = runner.runOnMainSync {
    val context = runner.targetContext.materialTheme()
    val menu = PopupMenu(context, View(context)).menu
    val session = MaterialMenuSession({}, {}, { _, _ -> })
    session.items = """[{"id":"a","type":"section","title":"Places","items":[
      {"id":"one","title":"All","state":"mixed"},{"id":"two","title":"Other","state":"off"}]},
      {"id":"b","type":"section","title":"Actions","items":[
      {"id":"x","title":"Delete","systemImage":"trash","destructive":true},
      {"id":"y","title":"Clear","disabled":true,"destructive":true}]}]"""
    session.populate(menu, context = context)
    assertEquals(6, menu.size())
    assertFalse(menu.getItem(0).isEnabled)
    assertEquals(menu.getItem(0).groupId, menu.getItem(1).groupId)
    assertNotEquals(menu.getItem(0).groupId, menu.getItem(3).groupId)
    val mixed = menu.getItem(1)
    assertEquals("− All", mixed.title)
    assertFalse(mixed.isCheckable)
    assertEquals("All, " + context.getString(ReactR.string.state_mixed_description), MenuItemCompat.getContentDescription(mixed))
    assertTrue(menu.getItem(2).isCheckable)
    fun tint(index: Int): Int {
      val text = menu.getItem(index).title as Spanned
      return text.getSpans(0, text.length, ForegroundColorSpan::class.java).single().foregroundColor
    }
    assertNotEquals(tint(4), tint(5))
    assertFalse(menu.getItem(5).isEnabled)
  }

  @Test fun lazyRequestsReplaceOnlyTheirOwnSlotAndCloseCancelsTheRemainder() = runner.runOnMainSync {
    val context = runner.targetContext.materialTheme()
    val menu = PopupMenu(context, View(context)).menu
    val requests = mutableMapOf<String,String>()
    val session = MaterialMenuSession({}, {}, { id, token -> requests[id] = token })
    session.items = """[{"id":"1","type":"deferred"},{"id":"m","title":"Middle"},
      {"id":"2","type":"deferred"},{"id":"sub","type":"submenu","title":"More",
      "items":[{"id":"late","type":"deferred"}]}]"""
    session.populate(menu)
    assertEquals(setOf("1","2"), requests.keys)
    MaterialMenuSession.resolve(requests.getValue("2"), """[{"id":"b","title":"Last"}]""")
    MaterialMenuSession.resolve(requests.getValue("1"), """[{"id":"a","title":"First"},{"id":"c","title":"Second"}]""")
    assertEquals(listOf("First","Second","Middle","Last","More"), (0 until menu.size()).map { menu.getItem(it).title })
    val sub = menu.getItem(4)
    menu.performIdentifierAction(sub.itemId, 0)
    val request = requests.getValue("late")
    session.close()
    MaterialMenuSession.resolve(request, """[{"id":"z","title":"Stale"}]""")
    assertFalse(requireNotNull(sub.subMenu).getItem(0).isEnabled)
  }

  @Test fun submenuPathEntersAndReturnsByStableIDAcrossSections() = runner.runOnMainSync {
    val context = runner.targetContext.materialTheme()
    val requests = mutableListOf<List<String>>()
    val actions = mutableListOf<String>()
    val session = MaterialMenuSession({}, { actions.add(it) }, { _, _ -> })
    session.onSubmenuChange = { requests.add(it) }
    session.items = """[{"id":"section","type":"section","items":[
      {"id":"more","type":"submenu","title":"More","items":[
        {"id":"places","type":"submenu","title":"Places","items":[
          {"id":"save","title":"Save","state":"on"}]}]}]}]"""
    fun level(vararg path: String): android.view.Menu {
      session.submenuPath = path.toList()
      return PopupMenu(context, View(context)).menu.apply { session.populate(this, context = context) }
    }
    val more = level("more")
    assertEquals("Places", more.getItem(1).title)
    more.performIdentifierAction(more.getItem(1).itemId, 0)
    val places = level("more", "places")
    assertTrue(places.getItem(1).isChecked)
    places.performIdentifierAction(places.getItem(0).itemId, 0)
    places.performIdentifierAction(places.getItem(1).itemId, 0)
    assertEquals(listOf(listOf("more", "places"), listOf("more")), requests)
    assertEquals(listOf("save"), actions)
    assertEquals("Places", level("more", "stale").getItem(1).title)
  }

  @Test fun changingPalettePreservesTheOpenPopupUntilUserDismissal() {
    ActivityScenario.launch(Activity::class.java).use { scene ->
      var dismissed = 0
      var displays = 0
      val session = MaterialMenuSession({ displays++ }, {}, { _, _ -> })
      lateinit var anchor: Button
      scene.onActivity {
        anchor = Button(it).apply { layoutDirection = View.LAYOUT_DIRECTION_RTL }
        it.setContentView(anchor)
      }
      runner.waitForIdleSync()
      scene.onActivity {
        session.items = """[{"id":"current","title":"Selected","state":"on"}]"""
        session.show(anchor, true, it.materialTheme(false)) { dismissed++ }
        assertEquals(Gravity.RIGHT, Gravity.getAbsoluteGravity(session.gravity, anchor.layoutDirection))
        session.retheme(it.materialTheme(true))
      }
      runner.waitForIdleSync()
      scene.onActivity {
        assertEquals(1, displays)
        assertEquals(0, dismissed)
        assertTrue(session.showing)
        session.dismiss()
        assertEquals(1, dismissed)
      }
    }
  }
}
