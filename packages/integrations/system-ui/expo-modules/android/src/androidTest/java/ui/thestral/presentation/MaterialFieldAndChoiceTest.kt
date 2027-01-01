package ui.thestral.presentation

import android.app.Activity
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.LinearLayout
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.textfield.TextInputLayout
import expo.modules.kotlin.records.recordFromMap
import expo.modules.kotlin.types.ConverterContext
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialFieldAndChoiceTest {
  @Test fun testIdentifierFollowsOnlyTheEditableNodeAcrossRebindAndRemoval() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val container = LinearLayout(activity)
        activity.setContentView(container)
        val host = MaterialEditor(container, {}, { _, _ -> }, { _, _, _ -> })
        val converter = object : ConverterContext {
          override val applicationContext = activity.applicationContext
          override val runtime = null
        }
        var previous: View? = null
        for ((context, id) in listOf("one" to "first", "one" to "second", "one" to null, "two" to "name", "three" to "last")) {
          val record = mutableMapOf("stepContext" to context)
          id?.let { record["testID"] = it }
          host.applyConfig(recordFromMap<TextFieldConfiguration>(record, converter), activity)
          val field = requireNotNull((container.getChildAt(0) as TextInputLayout).editText)
          assertEquals(id, field.tag)
          assertEquals(id, field.getTag(com.facebook.react.R.id.react_test_id))
          if (previous !== field) {
            assertEquals(null, previous?.tag)
            assertEquals(null, previous?.getTag(com.facebook.react.R.id.react_test_id))
          }
          previous = field
          val node = field.createAccessibilityNodeInfo()
          assertEquals(id, node.viewIdResourceName)
          assertTrue(node.isEditable)
          assertTrue(node.actionList.contains(AccessibilityNodeInfo.AccessibilityAction.ACTION_SET_TEXT))
          assertEquals(null, container.tag)
          assertEquals(null, container.getTag(com.facebook.react.R.id.react_test_id))
        }
      }
    }
  }

  @Test fun menuWindowAndRowsUseTheRequestedDirectionAndKeepTheCheckedChoice() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      for ((dir, expected) in listOf("rtl" to View.LAYOUT_DIRECTION_RTL, "ltr" to View.LAYOUT_DIRECTION_LTR)) {
        lateinit var dialog: androidx.appcompat.app.AlertDialog
        scenario.onActivity { activity ->
          val config = InputConfiguration().apply {
            direction = dir
            label = "Order"
            value = "b"
            options = listOf("a", "b").map { item -> InputChoice().apply { label = item; value = item } }
          }
          dialog = createInputChoiceDialog(activity.materialTheme(false), config) {}
          assertEquals(expected, dialog.window!!.decorView.layoutDirection)
          assertEquals(expected, dialog.listView.layoutDirection)
          dialog.show()
        }
        InstrumentationRegistry.getInstrumentation().waitForIdleSync()
        scenario.onActivity {
          try {
            assertEquals(expected, dialog.listView.getChildAt(1).layoutDirection)
            assertTrue(dialog.listView.isItemChecked(1))
          } finally {
            dialog.dismiss()
          }
        }
      }
    }
  }
}
