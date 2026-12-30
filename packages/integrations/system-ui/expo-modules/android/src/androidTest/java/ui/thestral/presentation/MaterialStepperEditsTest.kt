package ui.thestral.presentation

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MaterialStepperEditsTest {
  private val guests = MaterialInputRange(1.0, 12.0, 1.0)

  @Test fun nineTapsBeforeTheFirstCommitAdvanceTwoGuestsToEleven() {
    val edits = MaterialStepperEdits()
    edits.add(1)
    assertEquals(3.0, edits.next(0, 2.0, guests))
    repeat(8) {
      edits.add(1)
      assertNull(edits.next(0, 2.0, guests))
    }
    for (revision in 1..8) {
      assertEquals(3.0 + revision, edits.next(revision, 2.0 + revision, guests))
      assertNull(edits.next(revision, 2.0 + revision, guests))
    }
    assertNull(edits.next(9, 11.0, guests))
  }

  @Test fun declinedOrCorrectedValuesStayAuthoritativeAndReversalsSurviveBounds() {
    val edits = MaterialStepperEdits()
    for (offset in listOf(1, 1, 1, 1, -1)) edits.add(offset)
    assertEquals(3.0, edits.next(0, 2.0, guests))
    assertEquals(3.0, edits.next(1, 2.0, guests))
    assertEquals(12.0, edits.next(2, 11.0, guests))
    assertEquals(11.0, edits.next(3, 12.0, guests))
    assertNull(edits.next(4, 11.0, guests))
  }

  @Test fun replacingOrDisablingAControlClearsQueuedTapsAndInFlightState() {
    val edits = MaterialStepperEdits()
    repeat(5) { edits.add(1) }
    assertEquals(3.0, edits.next(12, 2.0, guests))
    edits.clear()
    assertNull(edits.next(12, 2.0, guests))
    edits.add(-1)
    assertEquals(1.0, edits.next(12, 2.0, guests))
    assertNull(edits.next(13, 1.0, guests))
  }
}
