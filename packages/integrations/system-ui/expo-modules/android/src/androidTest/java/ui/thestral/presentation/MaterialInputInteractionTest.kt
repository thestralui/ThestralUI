package ui.thestral.presentation

import android.app.Activity
import android.content.res.ColorStateList
import android.graphics.Color
import android.view.View
import android.view.KeyEvent
import androidx.test.core.app.ActivityScenario
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import com.facebook.react.uimanager.ThemedReactContext
import com.google.android.material.materialswitch.MaterialSwitch
import expo.modules.kotlin.records.recordFromMap
import expo.modules.kotlin.types.ConverterContext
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

  @Test fun materialSwitchRetainsItsGeometryAndRestoresTheCurrentThemeAfterOverrides() = withInput { activity, host ->
    val converter = object : ConverterContext {
      override val applicationContext = activity.applicationContext
      override val runtime = null
    }
    fun bind(dark: Boolean, checked: Boolean, disabled: Boolean, colors: Map<String, Any>) {
      host.applyConfig(recordFromMap<InputConfiguration>(mapOf(
        "kind" to "toggle", "dark" to dark, "value" to checked.toString(),
        "disabled" to disabled, "direction" to "rtl"
      ) + colors, converter))
    }
    fun measure(view: View): Pair<Int, Int> {
      val free = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
      view.measure(free, free)
      return view.measuredWidth to view.measuredHeight
    }
    bind(false, false, false, emptyMap())
    val toggle = host.getChildAt(0) as MaterialSwitch
    val thumb = toggle.thumbDrawable
    val track = toggle.trackDrawable
    val size = measure(toggle)
    for (dark in listOf(false, true, false)) {
      val palette = MaterialSwitch(activity.materialTheme(dark))
      for (disabled in listOf(false, true)) for (checked in listOf(false, true)) {
        val states = intArrayOf(if (!disabled) android.R.attr.state_enabled else -android.R.attr.state_enabled,
          if (checked) android.R.attr.state_checked else -android.R.attr.state_checked)
        fun tint(list: ColorStateList?) = requireNotNull(list).let { it.getColorForState(states, it.defaultColor) }
        val baseThumb = tint(palette.thumbTintList)
        val baseTrack = tint(palette.trackTintList)
        fun verify(colors: Map<String, Any>, expectedThumb: Int, expectedTrack: Int) {
          bind(dark, checked, disabled, colors)
          assertTrue(toggle === host.getChildAt(0))
          assertEquals(checked, toggle.isChecked)
          assertEquals(!disabled, toggle.isEnabled)
          assertEquals(View.LAYOUT_DIRECTION_RTL, host.layoutDirection)
          assertTrue(thumb === toggle.thumbDrawable)
          assertTrue(track === toggle.trackDrawable)
          assertEquals(size, measure(toggle))
          assertEquals(if (disabled) baseThumb else expectedThumb, tint(toggle.thumbTintList))
          assertEquals(if (disabled) baseTrack else expectedTrack, tint(toggle.trackTintList))
        }
        verify(mapOf("thumbColor" to Color.RED.toDouble(), "trackColor" to mapOf(
          "true" to Color.BLUE.toDouble(), "false" to Color.GREEN.toDouble())),
          Color.RED, if (checked) Color.BLUE else Color.GREEN)
        verify(mapOf("trackColor" to mapOf("true" to Color.MAGENTA.toDouble())),
          baseThumb, if (checked) Color.MAGENTA else baseTrack)
        verify(mapOf("switchColorResources" to mapOf(
          "thumb" to listOf("@android:color/white"), "false" to listOf("@android:color/black"))),
          Color.WHITE, if (checked) baseTrack else Color.BLACK)
        verify(emptyMap(), baseThumb, baseTrack)
      }
    }
  }

  @Test fun pickerTriggersUseMaterialOutlinesAndCompactDatesReportTheirNaturalWidth() = withInput { activity, host ->
    val width = (420 * activity.resources.displayMetrics.density).toInt()
    for (night in listOf(false, true)) {
      val stock = com.google.android.material.button.MaterialButton(activity.materialTheme(night), null,
        com.google.android.material.R.attr.materialButtonOutlinedStyle)
      for (type in listOf("date", "time", "color", "dropdown", "menu")) {
        host.applyConfig(InputConfiguration().apply {
          dark = night
          kind = when (type) {
            "menu", "dropdown" -> "picker"
            "time" -> "date"
            else -> type
          }
          mode = if (type == "time") "time" else "date"
          presentation = if (kind == "date") "compact" else type
          options = listOf(InputChoice().apply { value = "one"; label = "One" })
          value = when (kind) {
            "picker" -> "one"
            "color" -> "#123456"
            else -> System.currentTimeMillis().toString()
          }
        })
        host.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
          View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED))
        val field = host.getChildAt(0) as com.google.android.material.button.MaterialButton
        assertEquals(type, stock.strokeWidth, field.strokeWidth)
        assertEquals(type, stock.backgroundTintList?.defaultColor, field.backgroundTintList?.defaultColor)
        assertEquals(type, stock.currentTextColor, field.currentTextColor)
        if (type == "date" || type == "time") {
          assertTrue(type, host.naturalWidth in 1 until width)
        }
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
