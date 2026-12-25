package ui.thestral.presentation

import android.app.Activity
import android.text.InputType
import android.text.method.PasswordTransformationMethod
import android.view.inputmethod.BaseInputConnection
import android.view.inputmethod.EditorInfo
import android.view.View
import android.widget.LinearLayout
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.textfield.TextInputEditText
import com.google.android.material.textfield.TextInputLayout
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialEditorBridgeTest {
  private class Fixture(val activity: Activity) {
    val edits = mutableListOf<Map<String, Any>>()
    val proposed = mutableListOf<Map<String, Any>>()
    var keyboardShows = 0
    val focus = mutableListOf<Pair<String, Boolean>>()
    val ranges = mutableListOf<Triple<String, Int, Int>>()
    val container = LinearLayout(activity).apply { isFocusableInTouchMode = true }
    val host = MaterialEditor(container, { edits.add(it) },
      { binding, focused -> focus.add(binding to focused) },
      { binding, start, end -> ranges.add(Triple(binding, start, end)) },
      { proposed.add(it) }, { keyboardShows++ })
    val field get() = (container.getChildAt(0) as TextInputLayout).editText as TextInputEditText

    fun configure(text: String, count: Int = 0, record: String = "first",
                  setup: TextFieldConfiguration.() -> Unit = {}) {
      host.applyConfig(TextFieldConfiguration().apply {
        stepContext = record
        value = text
        textEventCount = count
        setup()
      }, activity)
    }
  }

  private fun withEditor(test: Fixture.() -> Unit) = withEditorSteps(test)

  // Each step runs on the same activity after the preceding IME request's
  // delayed callback has had a chance to run on the view's message queue.
  private fun withEditorSteps(vararg steps: Fixture.() -> Unit) {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var fixture: Fixture
      val windowFocus = CountDownLatch(1)
      scenario.onActivity { activity ->
        fixture = Fixture(activity)
        activity.setContentView(fixture.container)
        fixture.container.requestFocus()
        fixture.configure("a🚂b")
        if (steps.size > 1) {
          fixture.container.viewTreeObserver.addOnWindowFocusChangeListener { if (it) windowFocus.countDown() }
          if (fixture.container.hasWindowFocus()) windowFocus.countDown()
        }
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      if (steps.size > 1) assertTrue("Activity window gained focus", windowFocus.await(10, TimeUnit.SECONDS))
      for ((index, step) in steps.withIndex()) {
        if (index > 0) {
          val ready = CountDownLatch(1)
          scenario.onActivity { fixture.field.postDelayed({ ready.countDown() }, 250) }
          assertTrue(ready.await(5, TimeUnit.SECONDS))
        }
        scenario.onActivity { fixture.step() }
      }
    }
  }

  @Test fun eachEditCapturesTheRecordAndRebindingRetiresItsCounter() = withEditor {
    field.setText("old edit")
    val queued = edits.single()
    configure("new record", record = "second")
    assertEquals("new record", field.text.toString())
    field.setText("new edit")
    assertEquals(mapOf("value" to "old edit", "stepContext" to "first", "textEventCount" to 1), queued)
    assertEquals(mapOf("value" to "new edit", "stepContext" to "second", "textEventCount" to 1), edits.last())
    assertEquals(2, edits.size)
  }

  @Test fun staleEchoUpdatesTheHintWithoutErasingNewerTypingOrComposition() = withEditor {
    field.setText("hello")
    field.append("!")
    assertEquals(listOf(1, 2), edits.map { it["textEventCount"] })
    configure("hello", 1) { placeholder = "Updated" }
    assertEquals("Updated", field.hint)
    assertEquals("hello!", field.text.toString())
    configure("hello", 2)
    assertEquals("hello", field.text.toString())
    host.focusEditor("first")
    val connection = requireNotNull(field.onCreateInputConnection(EditorInfo()))
    assertTrue(connection.setComposingText("ni", 1))
    val draft = field.text.toString()
    configure("echo", edits.size)
    assertEquals(draft, field.text.toString())
    assertTrue(BaseInputConnection.getComposingSpanStart(requireNotNull(field.text)) >= 0)
    connection.finishComposingText()
  }

  @Test fun focusAndBlurTargetOnlyTheEnabledBoundEditor() = withEditor {
    host.focusEditor("stale")
    assertFalse(field.hasFocus())
    host.focusEditor("first")
    assertTrue(field.hasFocus())
    assertTrue(field.showSoftInputOnFocus)
    host.blurEditor("stale")
    assertTrue(field.hasFocus())
    host.blurEditor("first")
    assertFalse(field.hasFocus())
    configure("locked") { disabled = true }
    host.focusEditor("first")
    assertFalse(field.hasFocus())
    assertEquals(listOf("first" to true, "first" to false), focus)
  }

  @Test fun selectionCommandsAndEventsUseBoundUtf16Offsets() = withEditor {
    host.focusEditor("first")
    host.selectEditor("first", 1, 3)
    assertEquals("🚂", field.text!!.subSequence(field.selectionStart, field.selectionEnd).toString())
    assertEquals(Triple("first", 1, 3), ranges.last())
    host.selectEditor("stale", 0, 0)
    assertEquals(1, field.selectionStart)
    assertEquals(3, field.selectionEnd)
    field.setSelection(4)
    assertEquals(Triple("first", 4, 4), ranges.last())
  }

  @Test fun securePhoneKeepsItsKeypadAndMasksWithoutChangingTheInputClass() = withEditor {
    val number = "+12#*34"
    for (secure in listOf(false, true, false, true)) {
      configure(number) { keyboardType = "phone-pad"; secureTextEntry = secure }
      assertEquals(InputType.TYPE_CLASS_PHONE, field.inputType and InputType.TYPE_MASK_CLASS)
      assertEquals(number, field.text.toString())
      assertEquals(secure, field.transformationMethod is PasswordTransformationMethod)
      val node = field.createAccessibilityNodeInfo()
      assertEquals(secure, node.isPassword)
      assertEquals(if (secure) "•".repeat(number.length) else number, node.text.toString())
      val displayed = field.transformationMethod?.getTransformation(field.text, field) ?: field.text
      if (secure) assertFalse(displayed.toString().any { it.isDigit() })
      else assertEquals(number, displayed.toString())
    }
    assertTrue(edits.isEmpty())
  }


  @Test fun readOnlyStillReceivesFocusAndSelectsForCopyWithoutAKeyboard() = withEditor {
    configure("a🚂b") { readOnly = true; selectTextOnFocus = true }
    host.focusEditor("first")
    assertTrue(field.hasFocus())
    assertTrue(field.isTextSelectable)
    assertFalse(field.showSoftInputOnFocus)
    assertEquals(0, field.selectionStart)
    assertEquals(4, field.selectionEnd)
    assertTrue(field.createAccessibilityNodeInfo().isFocused)
    assertTrue(field.onCreateInputConnection(EditorInfo()) == null)
  }

  @Test fun actionAndFullscreenFlagsAreIndependent() = withEditor {
    for (disabled in listOf(true, false)) {
      configure("field") { disableFullscreenUI = disabled }
      val flags = field.imeOptions
      assertEquals(EditorInfo.IME_ACTION_DONE, flags and EditorInfo.IME_MASK_ACTION)
      assertEquals(disabled, flags and EditorInfo.IME_FLAG_NO_FULLSCREEN != 0)
    }
  }

  @Test fun customKeypadAllowsFocusButBlocksTheSystemRequest() = withEditorSteps(
    {
      configure("custom") { showSoftInputOnFocus = false }
      host.focusEditor("first")
      assertTrue(field.hasFocus())
      assertFalse(field.showSoftInputOnFocus)
    },
    { assertEquals(0, keyboardShows) }
  )

  @Test fun withdrawnKeyboardRequestCannotReviveWhenTheFieldBecomesEditableAgain() = withEditorSteps(
    {
      host.focusEditor("first")
      assertTrue(field.hasFocus())
    },
    {
      assertEquals("An uninterrupted focus request must show the keyboard", 1, keyboardShows)
      keyboardShows = 0
      val original = field
      host.focusEditor("first")
      configure("sample") { readOnly = true }
      assertFalse(field.showSoftInputOnFocus)
      configure("sample")
      assertTrue(field.showSoftInputOnFocus)
      // Changing selectability can drop focus. Restore it directly so the
      // old request cannot pass merely because its view lost focus, and do
      // not schedule another MaterialEditor keyboard request.
      assertTrue(field === original)
      assertTrue(field.requestFocus())
    },
    {
      assertTrue(field.hasFocus() && field.hasWindowFocus())
      assertEquals("The withdrawn request must stay cancelled", 0, keyboardShows)
    }
  )

  @Test fun controlledReplacementClampsBothSelectionEnds() = withEditor {
    host.focusEditor("first")
    host.selectEditor("first", 1, 4)
    configure("xyz")
    assertEquals(1, field.selectionStart)
    assertEquals(3, field.selectionEnd)
    assertEquals("yz", field.text!!.subSequence(field.selectionStart, field.selectionEnd).toString())
  }

  @Test fun inputConnectionReportsProposalsAndFlushesOnlyTheLastResetAtCommit() = withEditor {
    host.focusEditor("first")
    host.selectEditor("first", 1, 3)
    val connection = requireNotNull(field.onCreateInputConnection(EditorInfo()))
    assertTrue(connection.setComposingText("に", 1))
    assertTrue(connection.setComposingText("日本", 1))
    val draft = field.text.toString()
    configure("earlier", edits.size)
    configure("", edits.size)
    assertEquals(draft, field.text.toString())
    assertTrue(connection.finishComposingText())
    assertEquals("", field.text.toString())
    assertEquals(mapOf("start" to 1, "end" to 3), proposed.first()["range"])
    assertEquals("に", proposed.first()["data"])
    assertEquals(listOf("beforeinput", "compositionstart", "compositionupdate", "beforeinput",
      "compositionupdate", "compositionend"), proposed.map { it["type"] })
    assertTrue(proposed.all { it["stepContext"] == "first" })
    assertEquals("日本", proposed.last()["data"])
    assertEquals(2, edits.size)
  }

  @Test fun paletteChangePreservesTheFocusedConnectionAndComposingSpans() = withEditor {
    configure("hello") { dark = false }
    host.focusEditor("first")
    val original = field
    val color = field.currentTextColor
    val connection = requireNotNull(field.onCreateInputConnection(EditorInfo()))
    assertTrue(connection.setComposingRegion(1, 4))
    field.setSelection(2, 3)
    configure("hello") { dark = true }
    assertTrue(original === field)
    assertTrue(field.hasFocus())
    assertTrue(field.currentTextColor != color)
    assertEquals(2, field.selectionStart)
    assertEquals(3, field.selectionEnd)
    assertEquals(1, BaseInputConnection.getComposingSpanStart(requireNotNull(field.text)))
    assertTrue(connection.commitText("i", 1))
    assertEquals("hio", field.text.toString())
  }

  @Test fun passwordKeyboardUsesTheRequestedVariationAndKeepsTheDecimalFlag() = withEditor {
    configure("visible") { keyboardType = "visible-password" }
    assertEquals(InputType.TYPE_CLASS_TEXT, field.inputType and InputType.TYPE_MASK_CLASS)
    assertEquals(InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD, field.inputType and InputType.TYPE_MASK_VARIATION)
    for (layout in listOf("decimal-pad", "number-pad", "numeric")) {
      configure("12") { keyboardType = layout; secureTextEntry = true }
      assertEquals(InputType.TYPE_NUMBER_VARIATION_PASSWORD, field.inputType and InputType.TYPE_MASK_VARIATION)
      assertEquals(layout != "number-pad", field.inputType and InputType.TYPE_NUMBER_FLAG_DECIMAL != 0)
      assertTrue(field.createAccessibilityNodeInfo().isPassword)
    }
  }

  @Test fun plainFieldCoversTheHostAndFloatingLabelRestoresIntrinsicLayout() = withEditor {
    val height = (activity.resources.displayMetrics.density * 160).toInt()
    val width = container.width
    fun layout() {
      container.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
        View.MeasureSpec.makeMeasureSpec(height, View.MeasureSpec.EXACTLY))
      container.layout(0, 0, width, height)
    }
    layout()
    assertEquals(height, container.getChildAt(0).height)
    assertEquals(height, field.height)
    configure("with hint") { floatingLabel = "Name" }
    layout()
    assertTrue(field.height < height)
  }

  @Test fun hostScreenOriginAndKeyboardIdentityBelongToTheSameWindow() = withEditor {
    val metrics = requireNotNull(field.keyboardWindowMetrics())
    assertEquals(activity.window.decorView.keyboardWindowId(), metrics["windowID"])
    val screen = IntArray(2)
    val local = IntArray(2)
    field.getLocationOnScreen(screen)
    field.getLocationInWindow(local)
    val scale = field.resources.displayMetrics.density
    assertEquals((screen[0] - local[0]) / scale, metrics["x"])
    assertEquals((screen[1] - local[1]) / scale, metrics["y"])
  }
}
