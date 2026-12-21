package ui.thestral.presentation

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MaterialInputEditsTest {
  @Test fun queuedEditsKeepTheFieldThatReceivedTheGestureAcrossRebinding() {
    val edits = MaterialInputEdits()
    edits.reconcile("false", "reminders")
    val reminder = requireNotNull(edits.change("true"))
    edits.reconcile("false", "offers")
    val offer = requireNotNull(edits.change("true"))
    edits.reconcile("false", "")
    assertEquals("reminders", reminder["inputID"])
    assertEquals("offers", offer["inputID"])
    assertEquals("", edits.change("true")?.get("inputID"))
  }

  @Test fun reversalsBeforeTheFirstRenderReturnToTheStartingSelection() {
    for ((initial, other) in listOf("false" to "true", "all" to "food", "2" to "3", "" to "one")) {
      val edits = MaterialInputEdits()
      edits.reconcile(initial)
      repeat(8) {
        assertNull(edits.change(initial))
        assertEquals(mapOf("value" to other, "previousValue" to initial), edits.change(other))
        assertNull(edits.change(other))
        assertEquals(mapOf("value" to initial, "previousValue" to other), edits.change(initial))
      }
    }
  }

  @Test fun ownerRejectionAndExternalUpdatesReplacePendingInput() {
    val edits = MaterialInputEdits()
    edits.reconcile("all")
    assertEquals("food", edits.change("food")?.get("value"))
    edits.reconcile("all")
    assertEquals("all", edits.change("food")?.get("previousValue"))
    edits.reconcile("ambience")
    assertNull(edits.change("ambience"))
    assertEquals("ambience", edits.change("all")?.get("previousValue"))
  }

  @Test fun queuedDialogsRetainTheLastControlledValueAcrossRapidReversals() {
    val edits = MaterialInputEdits()
    edits.reconcile("Dining")
    assertEquals("Dining", edits.change("Movies", dialog = true)?.get("dialogValue"))
    assertEquals(
      mapOf("previousValue" to "Movies", "value" to "Dining", "dialogValue" to "Dining"),
      edits.change("Dining", dialog = true)
    )
    edits.reconcile("Sports")
    assertEquals("Sports", edits.change("Movies", dialog = true)?.get("dialogValue"))
    assertNull(edits.change("Dining")?.get("dialogValue"))
  }
}
