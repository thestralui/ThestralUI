package ui.thestral.presentation

import android.app.Activity
import android.view.KeyEvent
import androidx.test.core.app.ActivityScenario
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import com.facebook.react.uimanager.ThemedReactContext
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialInputInteractionTest {
  private fun withInput(test: (Activity, MaterialInputView) -> Unit) {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        ReactNativeFeatureFlagsForTests.setUp()
        val provider = object : ModulesProvider {
          override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
        }
        val react: ReactApplicationContext = object : BridgeReactContext(activity) {
          override fun isBridgeless() = true
          override fun getNativeModules() = emptyList<com.facebook.react.bridge.NativeModule>()
        }
        val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
        val host = MaterialInputView(ThemedReactContext(react, activity, null, 1), app)
        test(activity, host)
      }
    }
  }

  @Test fun onlyTheEnabledCheckedRadioUsesTheAccentUntilCleared() = withInput { _, host ->
    fun bind(accent: Int?) {
      host.applyConfig(InputConfiguration().apply {
        kind = "radio"
        value = "true"
        accentColor = accent
      })
    }
    bind(null)
    val radio = host.getChildAt(0) as com.google.android.material.radiobutton.MaterialRadioButton
    val palette = requireNotNull(radio.buttonTintList)
    bind(android.graphics.Color.RED)
    val actual = requireNotNull(radio.buttonTintList)
    for (enabled in listOf(false, true)) for (checked in listOf(false, true)) {
      val states = intArrayOf(if (enabled) android.R.attr.state_enabled else -android.R.attr.state_enabled,
        if (checked) android.R.attr.state_checked else -android.R.attr.state_checked)
      val expected = if (enabled && checked) android.graphics.Color.RED
        else palette.getColorForState(states, palette.defaultColor)
      assertEquals(expected, actual.getColorForState(states, actual.defaultColor))
    }
    bind(null)
    assertTrue(radio === host.getChildAt(0))
    assertTrue(palette === radio.buttonTintList)
  }

  @Test fun focusedRadioDispatchesOneKeyDownWithModifiersBeforeAndroidNavigation() = withInput { activity, host ->
    val keys = mutableListOf<Map<String, Any>>()
    host.sendRadioKey = { keys.add(it) }
    host.applyConfig(InputConfiguration().apply { kind = "radio" })
    activity.setContentView(host)
    val button = host.getChildAt(0)
    button.isFocusableInTouchMode = true
    assertTrue(button.requestFocus())
    val down = KeyEvent(0, 0, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_DPAD_RIGHT, 0,
      KeyEvent.META_SHIFT_ON or KeyEvent.META_CTRL_ON)
    host.dispatchKeyEvent(down)
    host.dispatchKeyEvent(KeyEvent.changeAction(down, KeyEvent.ACTION_UP))
    host.applyConfig(InputConfiguration().apply { kind = "radio"; disabled = true })
    host.dispatchKeyEvent(down)
    val key = keys.single()
    assertEquals("ArrowRight", key["key"])
    assertEquals("ArrowRight", key["code"])
    assertEquals(true, key["ctrlKey"])
    assertEquals(true, key["shiftKey"])
    assertEquals(false, key["metaKey"])
    assertEquals(false, key["altKey"])
  }
}
