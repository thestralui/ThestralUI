package ui.thestral.presentation

import android.view.InputDevice
import org.junit.Assert.assertEquals
import org.junit.Test

class PointerCapabilitiesTest {
  @Test fun hybridAndMouseOnlyDevicesHaveIndependentCapabilities() {
    val touch = InputDevice.SOURCE_TOUCHSCREEN
    val mouse = InputDevice.SOURCE_MOUSE or InputDevice.SOURCE_KEYBOARD
    assertEquals(mapOf("hover" to false, "touch" to true), PointerCapabilities.capabilities(listOf(touch)))
    assertEquals(mapOf("hover" to true, "touch" to true), PointerCapabilities.capabilities(listOf(touch, mouse)))
    assertEquals(mapOf("hover" to true, "touch" to false), PointerCapabilities.capabilities(listOf(mouse)))
    assertEquals(mapOf("hover" to true, "touch" to false), PointerCapabilities.capabilities(listOf(InputDevice.SOURCE_TOUCHPAD)))
    assertEquals(mapOf("hover" to false, "touch" to false), PointerCapabilities.capabilities(emptyList()))
  }
}
