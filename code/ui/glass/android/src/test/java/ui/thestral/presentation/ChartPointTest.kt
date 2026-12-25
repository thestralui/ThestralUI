package ui.thestral.presentation

import org.junit.Assert.assertEquals
import org.junit.Test

class ChartPointTest {
  @Test fun spokenValueIsIndependentOfThePlottedCategoryAndNumber() {
    val point = ChartPoint().apply {
      label = "12 Uhr"
      value = 16.0
      valueLabel = "16 Besuche"
      spokenValue = "16 Besuche um 12 Uhr"
    }
    assertEquals("16 Besuche um 12 Uhr", point.description())
    assertEquals("12 Uhr", point.label)
    assertEquals("16 Besuche", point.valueLabel)
    point.spokenValue = null
    assertEquals("12 Uhr 16 Besuche", point.description())
    point.label = ""
    assertEquals("16 Besuche", point.description())
  }
}
