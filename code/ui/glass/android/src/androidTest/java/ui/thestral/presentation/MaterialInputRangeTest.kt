package ui.thestral.presentation

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Locale

class MaterialInputRangeTest {
  @Test fun continuousSliderHasIntermediateKeyAndReaderPositionsWithoutTouchSnapping() {
    val range = MaterialInputRange(0.0, 200.0, null).sliderTrack()
    assertFalse(range.discrete)
    val middle = range.position(100.0)
    assertEquals(102.0, range.amount(middle + 1f), 0.0)
    assertEquals(110.0, range.amount(middle + range.trackEnd / 20), 0.0)
    assertEquals(100.25, range.amount(range.position(100.25)), 0.0)
    val discrete = MaterialInputRange(1.0, 20.0, 1.0).sliderTrack()
    assertEquals(19f, discrete.trackEnd)
    assertEquals(6.0, discrete.amount(discrete.position(5.0) + 1f), 0.0)
    for (minimum in listOf(0.0, -1.5e308)) {
      val wide = MaterialInputRange(minimum, 1.5e308, null).sliderTrack()
      val halfway = minimum / 2 + 7.5e307
      assertEquals(halfway, wide.amount(wide.position(halfway)), 0.0)
    }
  }

  @Test fun fullWidthSignedRangesRetainTheirEndpointsAndCenter() {
    for (step in listOf(null, 1e307, 1e300)) {
      val range = MaterialInputRange(-1.5e308, 1.5e308, step)
      for (value in listOf(-1.5e308, 0.0, 1.5e308)) {
        val native = range.position(value)
        assertTrue(native.isFinite())
        assertEquals(value, range.amount(native), 0.0)
      }
      if (step == null) assertEquals(-7.5e307, range.amount(0.25f), Math.ulp(7.5e307))
    }
  }

  @Test fun discreteTracksKeepTheOffsetAndStopBeforeAPartialStep() {
    val start = 1_765_000_000_000.0
    val time = MaterialInputRange(start, start + 1000, 0.25)
    assertEquals(4000f, time.trackEnd)
    assertEquals(1000f, time.position(start + 250))
    assertEquals(start + 0.25, time.amount(1f), 0.0)
    val partial = MaterialInputRange(5.0, 16.0, 3.0)
    assertEquals(14.0, partial.amount(partial.trackEnd), 0.0)
    assertNull(partial.adjacent(14.0, 1))
    assertFalse(MaterialInputRange(5.0, 5.5, 1.0).editable)
  }

  @Test fun tinyIncrementsStopAtTheExactBoundaryAndAreNotSpokenAsZero() {
    for (step in listOf(1e-7, 1e-12, 1e-100, 1e-310)) {
      val range = MaterialInputRange(0.0, 4 * step, step)
      assertEquals(4f, range.trackEnd)
      assertEquals(step, range.amount(1f), 0.0)
      assertEquals(step, range.adjacent(0.0, 1))
      assertNull(range.adjacent(0.0, -1))
      assertNull(range.adjacent(4 * step, 1))
      assertEquals(step, materialNumberText(step, Locale.US).toDouble(), 0.0)
    }
    val fixed = MaterialInputRange(1e-12, 1e-12, 1e-12)
    assertFalse(fixed.editable)
    assertNull(fixed.adjacent(1e-12, 1))
    assertEquals(1e-12, fixed.amount(0f), 0.0)
  }

  @Test fun decimalStepsUseTheInputPrecisionAndCurrentLocale() {
    val range = MaterialInputRange(0.1, 0.3, 0.1)
    assertEquals(0.3, range.adjacent(0.2, 1))
    assertEquals(0.2, range.adjacent(0.3, -1))
    assertEquals("0,3", materialNumberText(range.amount(2f), Locale.GERMANY))
    assertEquals("0.000001", materialNumberText(1e-6, Locale.US))
  }
}
