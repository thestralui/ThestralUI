package ui.thestral.presentation

import android.content.Context
import android.view.ContextThemeWrapper
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction.ACTION_SET_PROGRESS
import android.widget.FrameLayout
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.R as Material
import com.google.android.material.button.MaterialButton
import org.json.JSONArray
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialMultiInputTest {
  private fun onMain(test: (Context) -> Unit) {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (theme in listOf(Material.style.Theme_Material3_Light_NoActionBar, Material.style.Theme_Material3_Dark_NoActionBar)) {
        test(ContextThemeWrapper(runner.targetContext, theme))
      }
    }
  }

  private fun checkCard(control: View, height: Int = 48) {
    val density = control.resources.displayMetrics.density
    val w = (160 * density).toInt()
    val h = (height * density).toInt()
    val card = FrameLayout(control.context)
    card.addView(control, FrameLayout.LayoutParams(w, h))
    card.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY))
    card.layout(0, 0, w, h)
    assertTrue(control.width > 0 && control.left >= 0 && control.right <= card.width)
    assertTrue(control.height > 0 && control.top >= 0 && control.bottom <= card.height)
    card.removeView(control)
  }

  @Test fun virtualThumbsKeepDistinctNamesValuesAndActionsAcrossRebinding() = onMain { context ->
    val config = InputConfiguration().apply {
      value = "[0.5,0.5,3.5]"
      min = 0.0
      max = 4.0
      step = 0.5
      thumbLabels = listOf("Départ", "2 sur 3", "Arrivée")
    }
    val range = MaterialMultiThumbSlider(context) { error("Naming thumbs cannot edit a value") }
    range.inputIdentifier("budget")
    range.contentDescription = "Budget"
    range.bind(config)
    checkCard(range)
    val nodes = requireNotNull(range.accessibilityNodeProvider)
    for (index in config.thumbLabels.indices) {
      val thumb = requireNotNull(nodes.createAccessibilityNodeInfo(index))
      assertEquals(config.thumbLabels[index], thumb.contentDescription)
      assertEquals(materialNumberText(if (index == 2) 3.5 else 0.5),
        AccessibilityNodeInfoCompat.wrap(thumb).stateDescription)
      assertTrue(thumb.rangeInfo != null)
      assertTrue(thumb.actionList.contains(ACTION_SET_PROGRESS))
    }
    config.value = "[1,2]"
    config.thumbLabels = listOf("Bas", "Haut")
    range.bind(config)
    assertEquals("Haut", requireNotNull(nodes.createAccessibilityNodeInfo(1)).contentDescription)
    assertTrue(nodes.createAccessibilityNodeInfo(2) == null)
    assertFalse(nodes.performAction(2, ACTION_SET_PROGRESS.id, null))
  }

  @Test fun fractionalRangeSharesOneTrackAndKeepsTheSeparationInTicks() = onMain { context ->
    val config = InputConfiguration().apply {
      value = "[0.5,2,3.5]"
      min = 0.0
      max = 4.0
      step = 0.5
      minStepsBetweenThumbs = 2.0
    }
    val range = MaterialMultiThumbSlider(context) { error("Binding the owner value must not send an edit") }
    range.bind(config)
    checkCard(range)
    assertEquals(listOf(1f, 4f, 7f), range.values)
    assertEquals(8f, range.valueTo)
    assertEquals(1f, range.stepSize)
    assertEquals(2f, range.minSeparation)
    range.values = listOf(2f, 4f, 6f)
    range.bind(config)
    assertEquals(listOf(1f, 4f, 7f), range.values)
    config.disabled = true
    config.orientation = "vertical"
    range.bind(config)
    assertFalse(range.isEnabled)
    assertTrue(range.isVertical)
    checkCard(range, 160)
    val single = MaterialRangeSlider(context) { error("Binding a slider must be silent") }
    single.applyRange(MaterialInputRange(0.0, 4.0, 0.5), 2.0, true)
    checkCard(single)
  }

  @Test fun materialSegmentsSupportMultipleSelectionsDisabledItemsAndControlledReset() = onMain { context ->
    val config = InputConfiguration().apply {
      kind = "multiSegments"
      fullWidth = true
      value = "[\"one\"]"
      options = listOf("one", "two", "three").map { title ->
        InputChoice().apply { label = title; value = title; disabled = title == "three" }
      }
    }
    val events = mutableListOf<String>()
    val group = materialInputSegments(context, config) { _, event -> events.add(event) }
    group.bindInputSegments(config)
    checkCard(group)
    for (index in config.options.indices) {
      val button = group.getChildAt(index)
      assertTrue(button.left >= 0 && button.right <= group.width)
    }
    val first = group.getChildAt(0) as MaterialButton
    val second = group.getChildAt(1) as MaterialButton
    assertFalse(group.isSingleSelection)
    assertTrue(first.isChecked)
    assertFalse(group.getChildAt(2).isEnabled)
    assertTrue(second.performClick())
    assertTrue(first.isChecked && second.isChecked)
    val checked = JSONArray(events.single())
    assertEquals(listOf("one", "two"), List(checked.length(), checked::getString))
    group.bindInputSegments(config)
    assertTrue(first.isChecked)
    assertFalse(second.isChecked)
    assertTrue(first.performClick())
    assertEquals("[]", events.last())
    config.kind = "segments"
    config.value = "one"
    config.allowDeselect = true
    val single = materialInputSegments(context, config) { _, event -> events.add(event) }
    single.bindInputSegments(config)
    checkCard(single)
    assertTrue(single.isSingleSelection)
    assertTrue(single.getChildAt(0).performClick())
    assertEquals("", events.last())
    config.disabled = true
    single.bindInputSegments(config)
    assertFalse(single.getChildAt(0).isEnabled)
  }
}
