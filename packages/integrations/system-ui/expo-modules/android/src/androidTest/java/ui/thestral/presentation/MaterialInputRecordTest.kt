package ui.thestral.presentation

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import expo.modules.kotlin.records.recordFromMap
import expo.modules.kotlin.types.ConverterContext
import expo.modules.kotlin.types.descriptors.typeDescriptorOf
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MaterialInputRecordTest {
  private val context = object : ConverterContext {
    override val applicationContext = InstrumentationRegistry.getInstrumentation().targetContext.applicationContext
    override val runtime = null
  }

  @Test fun firstPickerMountHasGeneratedConvertersForTheEntireConfiguration() {
    // A missing nested descriptor sends the first native prop assignment
    // through Kotlin member discovery on the UI thread.
    assertNotNull(typeDescriptorOf<InputConfiguration>().typeInfo.introspection)
    assertNotNull(typeDescriptorOf<InputChoice>().typeInfo.introspection)
    assertNotNull(typeDescriptorOf<MaterialTypography>().typeInfo.introspection)
  }

  @Test fun firstChartGaugeAndAlertUseGeneratedConvertersIncludingNestedRecords() {
    assertNotNull(typeDescriptorOf<GaugeConfiguration>().typeInfo.introspection)
    assertNotNull(typeDescriptorOf<ChartConfig>().typeInfo.introspection)
    assertNotNull(typeDescriptorOf<ChartPoint>().typeInfo.introspection)
    assertNotNull(typeDescriptorOf<ChartTick>().typeInfo.introspection)
    assertNotNull(typeDescriptorOf<MaterialAlertRequest>().typeInfo.introspection)
    assertNotNull(typeDescriptorOf<DialogTypography>().typeInfo.introspection)
  }

  @Test fun generatedRecordsKeepLocalizedChartDataAndAlertDefaults() {
    val plot = recordFromMap<ChartConfig>(mapOf(
      "direction" to "rtl",
      "points" to listOf(mapOf("label" to "الظهر", "value" to 0.75, "valueLabel" to "٧٥٪")),
      "ticks" to listOf(mapOf("label" to "٥٠٪", "value" to 0.5))
    ), context)
    assertEquals("bar", plot.mark)
    assertEquals("rtl", plot.direction)
    assertNull(plot.summary)
    assertEquals("الظهر", plot.points.single().label)
    assertEquals("٧٥٪", plot.points.single().valueLabel)
    assertEquals(0.75, plot.points.single().value, 0.0)
    assertEquals(0.5, plot.ticks.single().value, 0.0)
    assertEquals("٥٠٪", plot.ticks.single().label)
    val gauge = recordFromMap<GaugeConfiguration>(mapOf("fraction" to 0.75), context)
    assertEquals(0.75, gauge.fraction, 0.0)
    assertEquals("linear", gauge.variant)
    val alert = recordFromMap<MaterialAlertRequest>(mapOf(
      "labels" to listOf("Cancel", "Confirm"),
      "typography" to mapOf("title" to mapOf("size" to 18.0))
    ), context)
    assertEquals(listOf("Cancel", "Confirm"), alert.labels)
    assertEquals(18.0, alert.typography!!.title!!.size, 0.0)
    assertNull(alert.typography!!.body)
    assertNull(alert.message)
    assertEquals(-1, alert.cancelIndex)
  }

  @Test fun inlinePickerDecodesNestedChoicesAndRetainsOmittedDefaults() {
    val input = recordFromMap<InputConfiguration>(mapOf(
      "kind" to "picker",
      "presentation" to "inline",
      "androidInlineColumns" to 2.0,
      "value" to "rating",
      "direction" to "rtl",
      "options" to listOf(
        mapOf("label" to "المسافة", "value" to "distance"),
        mapOf("label" to "التقييم", "value" to "rating", "testID" to "sort-rating")
      ),
      "typography" to mapOf("family" to "sans-serif", "size" to 13.5, "weight" to "500"),
      "revision" to 3.0
    ), context)
    assertEquals("picker", input.kind)
    assertEquals("inline", input.presentation)
    assertEquals(2, input.androidInlineColumns)
    assertEquals("rtl", input.direction)
    assertEquals(3, input.revision)
    assertEquals(listOf("المسافة", "التقييم"), input.options.map { it.label })
    assertNull(input.options.first().testID)
    assertEquals("sort-rating", input.options.single { it.value == input.value }.testID)
    assertEquals(13.5, input.typography!!.size, 0.0)
    assertEquals("500", input.typography!!.weight)
    assertNull(input.titleTypography)
    assertTrue(input.showValue)
  }
}
