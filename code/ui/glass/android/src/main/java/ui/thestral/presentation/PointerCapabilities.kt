package ui.thestral.presentation

import android.hardware.input.InputManager
import android.os.Handler
import android.os.Looper
import android.view.InputDevice

internal class PointerCapabilities(
  private val manager: InputManager,
  private val emit: (Map<String, Boolean>) -> Unit
) : InputManager.InputDeviceListener {
  val snapshot: Map<String, Boolean>
    get() = capabilities(manager.inputDeviceIds.asList().mapNotNull { id ->
      manager.getInputDevice(id)?.takeIf { it.isEnabled && !it.isVirtual }?.sources
    })

  fun start() {
    manager.registerInputDeviceListener(this, Handler(Looper.getMainLooper()))
    emit(snapshot)
  }

  fun stop() = manager.unregisterInputDeviceListener(this)
  override fun onInputDeviceAdded(deviceId: Int) = emit(snapshot)
  override fun onInputDeviceRemoved(deviceId: Int) = emit(snapshot)
  override fun onInputDeviceChanged(deviceId: Int) = emit(snapshot)

  companion object {
    fun capabilities(sources: List<Int>): Map<String, Boolean> {
      fun supports(source: Int) = sources.any { it and source == source }
      return mapOf(
        "hover" to (supports(InputDevice.SOURCE_MOUSE) || supports(InputDevice.SOURCE_TOUCHPAD)),
        "touch" to supports(InputDevice.SOURCE_TOUCHSCREEN)
      )
    }
  }
}
