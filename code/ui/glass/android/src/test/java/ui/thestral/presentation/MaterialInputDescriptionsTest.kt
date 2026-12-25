package ui.thestral.presentation

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MaterialInputDescriptionsTest {
  @Test fun selectUsesTheSpokenTitleWithoutInventingPunctuationOrRepeatingAPlaceholder() {
    assertEquals("都市・東京", pickerDescription("都市・東京", "都市", "東京"))
    assertEquals("東京", pickerDescription("東京", "選択", "東京"))
    assertEquals("東京", pickerDescription(null, "", "東京"))
    assertEquals("選択", pickerDescription(null, "選択", "選択"))
  }

  @Test fun rangeNamesAreIndexedAndRetiredOrUnnamedThumbsKeepMaterialsOwnDescription() {
    val labels = listOf("Départ", "2 sur 3", "Arrivée")
    assertEquals("Départ", thumbDescription(labels, 0))
    assertEquals("2 sur 3", thumbDescription(labels, 1))
    assertEquals("Arrivée", thumbDescription(labels, 2))
    assertNull(thumbDescription(labels.take(2), 2))
    assertNull(thumbDescription(listOf("  "), 0))
    assertNull(thumbDescription(labels, -1))
  }

  @Test fun stepperChoosesEachCommandIndependentlyAndFallsBackToResourcesWhenMissing() {
    val decrease = "Retirer une place"
    val increase = "Ajouter une place"
    assertEquals(decrease, stepperDescription(-1, decrease, increase) { error("Unexpected fallback") })
    assertEquals(increase, stepperDescription(1, decrease, increase) { error("Unexpected fallback") })
    assertEquals("Less", stepperDescription(-1, null, increase) { "Less" })
    assertEquals("More", stepperDescription(1, decrease, "  ") { "More" })
  }
}
