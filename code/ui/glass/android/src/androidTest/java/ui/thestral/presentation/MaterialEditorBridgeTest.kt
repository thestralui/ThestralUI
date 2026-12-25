package ui.thestral.presentation

import android.app.Activity
import android.text.InputType
import android.text.method.PasswordTransformationMethod
import android.view.inputmethod.BaseInputConnection
import android.view.inputmethod.EditorInfo
import android.widget.LinearLayout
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
    val focus = mutableListOf<Pair<String, Boolean>>()
    val ranges = mutableListOf<Triple<String, Int, Int>>()
    val container = LinearLayout(activity).apply { isFocusableInTouchMode = true }
    val host = MaterialEditor(container, { edits.add(it) },
      { binding, focused -> focus.add(binding to focused) },
      { binding, start, end -> ranges.add(Triple(binding, start, end)) })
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

  private fun withEditor(test: Fixture.() -> Unit) {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      lateinit var fixture: Fixture
      scenario.onActivity { activity ->
        fixture = Fixture(activity)
        activity.setContentView(fixture.container)
        fixture.container.requestFocus()
        fixture.configure("a🚂b")
      }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scenario.onActivity { fixture.test() }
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
}
