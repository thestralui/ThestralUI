package ui.thestral.presentation

import android.view.View
import android.widget.FrameLayout
import androidx.core.view.MenuItemCompat
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.material.R as M
import com.google.android.material.button.MaterialButton
import com.google.android.material.color.MaterialColors
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialChoiceButtonTest {
  private fun assertContained(control: MaterialButton) {
    val card = FrameLayout(control.context)
    val width = (160 * card.resources.displayMetrics.density).roundToInt()
    card.addView(control, FrameLayout.LayoutParams(-2, -2))
    card.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED))
    card.layout(0, 0, width, card.measuredHeight)
    assertTrue(control.width > 0 && control.height > 0)
    assertTrue(control.left >= 0 && control.right <= width)
  }

  @Test fun nativeActionsUseTheMaterialVariantsAndPreserveDisabledInk() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      for (dark in listOf(false, true)) {
        val theme = runner.targetContext.materialTheme(dark)
        for ((variant, style) in mapOf(
          "filled" to M.attr.materialButtonStyle,
          "tinted" to M.attr.materialButtonTonalStyle,
          "bordered" to M.attr.materialButtonOutlinedStyle,
          "plain" to androidx.appcompat.R.attr.borderlessButtonStyle,
          "destructive" to M.attr.materialButtonStyle
        )) {
          val config = MaterialActionConfig().apply { buttonVariant = variant; controlSize = "md" }
          val control = materialActionButton(theme, config, false)
          val stock = MaterialButton(theme, null, style)
          control.text = "Save the next available reservation"
          control.setIconResource(materialIcon("checkmark"))
          assertContained(control)
          assertEquals(stock.strokeWidth, control.strokeWidth)
          if (variant == "destructive") {
            assertEquals(MaterialColors.getColor(control, M.attr.colorOnError), control.currentTextColor)
            assertEquals(MaterialColors.getColor(control, androidx.appcompat.R.attr.colorError),
              control.backgroundTintList!!.defaultColor)
          } else {
            assertEquals(stock.currentTextColor, control.currentTextColor)
            assertEquals(stock.backgroundTintList?.defaultColor, control.backgroundTintList?.defaultColor)
          }
          control.isEnabled = false
          stock.isEnabled = false
          assertEquals(stock.currentTextColor, control.currentTextColor)
        }
      }
    }
  }

  @Test fun dropdownKeepsSelectionGroupsDisabledOptionsAndTheMaterialAnchor() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val theme = runner.targetContext.materialTheme()
      val anchor = materialInputButton(theme).apply { text = "Home" }
      assertContained(anchor)
      val config = InputConfiguration().apply {
        kind = "picker"
        presentation = "dropdown"
        value = "home"
        options = listOf(
          InputChoice().apply { value = "home"; label = "Home"; group = 1; groupLabel = "Recent" },
          InputChoice().apply { value = "work"; label = "Work"; group = 2; disabled = true },
          InputChoice().apply { value = "park"; label = "Park"; group = 2 }
        )
      }
      val changes = mutableListOf<String>()
      val popup = materialChoiceDropdown(theme, anchor, config) { changes.add(it) }
      val menu = popup.menu
      assertEquals(3, menu.size())
      assertTrue(menu.getItem(0).isChecked)
      assertEquals("Recent, Home", MenuItemCompat.getContentDescription(menu.getItem(0)))
      assertEquals(1, menu.getItem(0).groupId)
      assertEquals(2, menu.getItem(1).groupId)
      assertFalse(menu.getItem(1).isEnabled)
      menu.performIdentifierAction(menu.getItem(1).itemId, 0)
      assertTrue(changes.isEmpty())
      menu.performIdentifierAction(menu.getItem(2).itemId, 0)
      assertEquals(listOf("park"), changes)
    }
  }
}
