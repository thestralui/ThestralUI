package ui.thestral.presentation

import android.app.Activity
import android.view.KeyEvent
import android.view.View
import android.view.inputmethod.CompletionInfo
import android.view.inputmethod.EditorInfo
import android.widget.LinearLayout
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.textfield.TextInputLayout
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialChoicesTest {
  private class Fixture(activity: Activity) {
    val events = mutableListOf<Map<String, Any?>>()
    var nextKey: Int? = null
    val root = LinearLayout(activity).apply { isFocusableInTouchMode = true }
    val editor = ChoiceEditor(activity.materialTheme(), { events.add(it) }, {})
    val rows get() = requireNotNull(editor.adapter)

    init {
      root.addView(TextInputLayout(editor.context).apply {
        isHintEnabled = false
        addView(editor)
      }, LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
      activity.setContentView(root)
      root.requestFocus()
    }

    fun configure(revision: Int, count: Int = 3, setup: ChoiceSnapshot.() -> Unit = {}) {
      editor.applySnapshot(ChoiceSnapshot().apply {
        this.revision = revision
        expanded = true
        label = "Find a person"
        hint = "Search"
        testID = "person-search"
        options = List(count) { index ->
          InputChoice().apply {
            value = "person-$index"
            label = "Alex"
            testID = "option-$index"
            disabled = index == 1
          }
        }
        setup()
      })
      editor.showSoftInputOnFocus = false
    }

    fun click(index: Int, row: View = rows.getView(index, null, root)) {
      requireNotNull(editor.onItemClickListener).onItemClick(null, row, index, rows.getItemId(index))
    }

    fun events(kind: String) = events.filter { it["kind"] == kind }
  }

  private fun withPopup(vararg steps: Fixture.() -> Unit) {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var fixture: Fixture
      scenario.onActivity {
        fixture = Fixture(it)
        fixture.configure(1)
      }
      val runner = InstrumentationRegistry.getInstrumentation()
      val touch = fixture.editor.isInTouchMode
      try {
        for (step in steps) {
          runner.waitForIdleSync()
          scenario.onActivity { fixture.step() }
          // Inject through the window so the popup actually leaves touch mode.
          fixture.nextKey?.let { key ->
            fixture.nextKey = null
            // The popup posts a selector reset after its first layout. Idle
            // alone can occur before the next frame is delivered.
            val frame = CountDownLatch(1)
            fixture.editor.postOnAnimation { fixture.editor.postOnAnimation { frame.countDown() } }
            assertTrue(frame.await(5, TimeUnit.SECONDS))
            runner.waitForIdleSync()
            runner.sendKeyDownUpSync(key)
          }
        }
      } finally {
        if (touch && !fixture.editor.isInTouchMode) runner.setInTouchMode(true)
      }
    }
  }

  @Test fun popupPreservesIdsAndSkipsUnavailableRowsOnHardwareNavigation() = withPopup(
    {
      assertTrue(editor.isPopupShowing)
      assertEquals("Find a person", editor.createAccessibilityNodeInfo().contentDescription)
      assertEquals("person-search", editor.tag)
      assertTrue(editor.paddingStart > 0)
      assertEquals(editor.paddingStart, editor.paddingEnd)
      val first = rows.getView(0, null, root)
      assertEquals("option-0", first.tag)
      val recycled = rows.getView(1, first, root)
      assertEquals("option-1", recycled.createAccessibilityNodeInfo().viewIdResourceName)
      assertEquals("option-1", recycled.tag)
      assertTrue(rows.isEnabled(0))
      assertFalse(rows.isEnabled(1))
      assertFalse(rows.getView(1, null, root).createAccessibilityNodeInfo().isEnabled)
      click(1)
      assertTrue(events("pick").isEmpty())
      nextKey = KeyEvent.KEYCODE_DPAD_DOWN
    },
    {
      assertTrue("The keyboard must stay in the search field", editor.hasFocus())
      assertTrue("Navigation must leave the popup open", editor.isPopupShowing)
      assertEquals("Active events: ${events("active")}", 0, editor.listSelection)
      nextKey = KeyEvent.KEYCODE_DPAD_DOWN
    },
    {
      assertEquals(2, editor.listSelection)
      assertEquals("person-2", events("active").last()["value"])
      editor.performCompletion()
      assertEquals("person-2", events("pick").single()["value"])
      assertTrue(events("query").isEmpty())
      configure(2)
    },
    {
      assertTrue("A multiple pick may leave the popup open", editor.isPopupShowing)
      assertEquals(3, events("endReached").single()["loaded"])
      configure(3, 4)
    },
    { assertEquals(listOf(3, 4), events("endReached").map { it["loaded"] }) }
  )

  @Test fun oldRowsAndProgrammaticUpdatesCannotCommitANewerResult() = withPopup(
    {
      val stale = rows.getView(0, null, root)
      val completion = CompletionInfo(rows.getItemId(0), 0, "Alex")
      configure(2, 10_000) {
        query = "al"
        direction = "rtl"
      }
      click(0, stale)
      editor.onCommitCompletion(completion)
      assertEquals(View.LAYOUT_DIRECTION_RTL, editor.layoutDirection)
      assertEquals(10_000, rows.count)
      assertTrue(events("pick").isEmpty())
      assertTrue(events("query").isEmpty())
      configure(1) { query = "old" }
      assertEquals("al", editor.text.toString())
      editor.append("e")
      assertEquals("ale", events("query").single()["text"])
      configure(3) { query = "stale echo" }
      assertEquals("ale", editor.text.toString())
      configure(4) {
        query = "al"
        textEventCount = 1
      }
      assertEquals("al", editor.text.toString())
      configure(5) {
        textEventCount = 1
        expanded = false
        displayText = "Alex"
      }
    },
    {
      assertFalse(editor.isPopupShowing)
      assertEquals("Alex", editor.text.toString())
      assertTrue(events("query").all { it["text"] == "ale" })
    }
  )

  @Test fun compositionAndReadOnlyInspectionDoNotSubmitDrafts() = withPopup({
    val input = requireNotNull(editor.onCreateInputConnection(EditorInfo()))
    assertTrue(input.setComposingText("に", 1))
    assertTrue(events("query").isEmpty())
    assertTrue(input.finishComposingText())
    assertEquals("に", events("query").single()["text"])
    configure(2) {
      textEventCount = 1
      readOnly = true
      query = "に"
    }
    assertTrue(editor.isTextSelectable)
    assertFalse(editor.showSoftInputOnFocus)
    click(2)
    assertTrue(events("pick").isEmpty())
  })

  @Test fun activityRecreationDropsOldPopupsAndRestoresTheAcceptedQuery() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var old: Fixture
      lateinit var current: Fixture
      scenario.onActivity {
        old = Fixture(it)
        old.configure(1) { query = "A" }
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity { assertTrue(old.editor.isPopupShowing) }
      scenario.recreate()
      scenario.onActivity {
        assertFalse(old.editor.isAttachedToWindow)
        assertFalse(old.editor.isPopupShowing)
        current = Fixture(it)
        current.configure(2) { query = "Al" }
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity {
        assertTrue(current.editor.isPopupShowing)
        assertEquals("Al", current.editor.text.toString())
        assertTrue(current.events("query").isEmpty())
      }
    }
  }
}
