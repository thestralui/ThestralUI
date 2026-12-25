package ui.thestral.presentation

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.res.Configuration
import android.os.Bundle
import android.text.Selection
import android.text.Spannable
import android.view.ActionMode
import android.view.View
import android.widget.FrameLayout
import android.widget.TextView
import androidx.core.view.AccessibilityDelegateCompat
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat.AccessibilityActionCompat.ACTION_COLLAPSE
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat.AccessibilityActionCompat.ACTION_EXPAND
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.R as ReactR
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import com.facebook.react.uimanager.ThemedReactContext
import com.google.android.material.button.MaterialButton
import com.google.android.material.chip.Chip
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.records.recordFromMap
import expo.modules.kotlin.types.ConverterContext
import java.lang.ref.WeakReference
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class MaterialActionBridgeTest {
  private class Fixture(val activity: Activity, fontScale: Float) {
    private val context = activity.createConfigurationContext(Configuration().apply { this.fontScale = fontScale })
    private val provider = object : ModulesProvider {
      override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
    }
    // Expo consults the React module registry synchronously when emitting events.
    var onDispatch: () -> Unit = {}
    private val react: ReactApplicationContext = object : BridgeReactContext(activity) {
      override fun isBridgeless() = true
      override fun getNativeModules(): List<com.facebook.react.bridge.NativeModule> {
        onDispatch()
        return emptyList()
      }
    }
    val app = AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
    val themed = ThemedReactContext(react, context.materialTheme(), null, 1)
    val frame = FrameLayout(activity)
    val host = MaterialActionView(themed, app)
    val child get() = host.getChildAt(0) as TextView
    fun dp(value: Int) = (value * themed.resources.displayMetrics.density).roundToInt()

    init {
      frame.addView(host, dp(300), dp(48))
      activity.setContentView(frame)
    }
  }

  private fun mounted(fontScale: Float = 1f, test: (Fixture, ActivityScenario<Activity>) -> Unit) {
    ReactNativeFeatureFlagsForTests.setUp()
    ActivityScenario.launch(Activity::class.java).use { scene ->
      lateinit var fixture: Fixture
      scene.onActivity { fixture = Fixture(it, fontScale) }
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      test(fixture, scene)
    }
  }

  @Test fun rejectedChipTapsRestoreTheCommittedValueBeforeActivationOrMenuDisplay() = mounted { f, scene ->
    scene.onActivity {
      for (hasMenu in listOf(false, true)) for (selected in listOf(false, true)) {
        f.host.menu.items = if (hasMenu) """[{"id":"1/a","title":"One"}]""" else null
        f.host.configure(MaterialActionConfig().apply {
          title = "Saved"
          filterChip = true
          this.selected = selected
        })
        val chip = f.child as Chip
        assertTrue(chip.isCheckable)
        val dispatches = mutableListOf<Boolean>()
        f.onDispatch = { dispatches.add(chip.isChecked) }
        assertTrue(chip.performClick())
        assertEquals(listOf(selected), dispatches)
        assertEquals(selected, chip.isChecked)
        assertEquals(hasMenu, f.host.menu.showing)
        f.onDispatch = {}
        f.host.menu.close()
      }
    }
  }

  @Test fun anIconOnlySingleChoiceKeepsItsImageWhileATitledChoiceSuppressesIt() = mounted { f, scene ->
    scene.onActivity {
      f.host.menu.items = """[{"id":"1/a","title":"One"}]"""
      fun choice(text: String?): MaterialButton {
        f.host.configure(MaterialActionConfig().apply {
          title = text
          label = "Saved"
          systemImage = "star"
          single = true
        })
        return f.child as MaterialButton
      }
      assertNotNull(choice(null).icon)
      assertTrue(f.child.text.isNullOrEmpty())
      assertEquals("Saved", f.child.contentDescription)
      assertNull(choice("One").icon)
      assertNotNull(choice(null).icon)
    }
  }

  @Test fun talkBackSeesTheLiveChildRoleHintAndMenuActionAndNoRecycledOverrides() = mounted { f, scene ->
    val converter = object : ConverterContext {
      override val applicationContext = f.activity.applicationContext
      override val runtime = null
    }
    scene.onActivity {
      for (chip in listOf(false, true)) {
        f.host.menu.items = """[{"id":"1/a","title":"One"}]"""
        val base = mapOf("filterChip" to chip, "title" to "Places", "label" to "Station",
          "testID" to "places", "selected" to true)
        fun configure(overrides: Map<String, Any>) {
          f.host.configure(recordFromMap<MaterialActionConfig>(base + overrides, converter))
        }
        fun node() = AccessibilityNodeInfoCompat.wrap(f.child.createAccessibilityNodeInfo())
        configure(emptyMap())
        val child = f.child
        val original = node()
        val customAction = View.generateViewId()
        ViewCompat.setAccessibilityDelegate(child, object : AccessibilityDelegateCompat() {
          override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean =
            action == customAction || super.performAccessibilityAction(host, action, args)
        })
        val semantics = mapOf("role" to "combobox", "hint" to "Choose a station")
        configure(semantics + ("expanded" to false))
        val collapsed = node()
        assertTrue(child.performAccessibilityAction(customAction, null))
        assertEquals("places", collapsed.viewIdResourceName)
        assertEquals("Station", collapsed.contentDescription)
        assertEquals(f.themed.getString(ReactR.string.combobox_description), collapsed.roleDescription)
        assertEquals("Choose a station", collapsed.hintText)
        assertEquals(f.themed.getString(ReactR.string.state_collapsed_description), collapsed.stateDescription)
        assertTrue(collapsed.isSelected && collapsed.isClickable)
        assertTrue(collapsed.actionList.contains(ACTION_EXPAND))
        assertTrue(child.performAccessibilityAction(ACTION_EXPAND.id, null))
        assertTrue(f.host.menu.showing)
        configure(semantics + ("expanded" to true))
        assertEquals(f.themed.getString(ReactR.string.state_expanded_description), node().stateDescription)
        assertTrue(node().actionList.contains(ACTION_COLLAPSE))
        assertFalse(node().actionList.contains(ACTION_EXPAND))
        assertTrue(child.performAccessibilityAction(ACTION_COLLAPSE.id, null))
        assertFalse(f.host.menu.showing)
        configure(mapOf("role" to "switch", "disabled" to true, "expanded" to false))
        assertEquals("android.widget.Switch", node().className)
        assertFalse(node().isEnabled)
        assertFalse(node().actionList.contains(ACTION_EXPAND))
        assertFalse(child.performAccessibilityAction(ACTION_EXPAND.id, null))
        configure(emptyMap())
        assertSame(child, f.child)
        assertEquals(original.className, node().className)
        assertEquals(original.roleDescription, node().roleDescription)
        assertEquals(original.hintText, node().hintText)
        assertEquals(original.stateDescription, node().stateDescription)
        assertFalse(node().actionList.any { it == ACTION_EXPAND || it == ACTION_COLLAPSE })
      }
    }
  }

  @Test fun copyReadsTheLiveRangeAndLeavesTheClipboardAloneWithoutASelection() = mounted { f, scene ->
    lateinit var text: TextView
    scene.onActivity {
      val edit = MaterialInteractionView(f.themed, f.app).apply {
        mode = "edit"
        selectedText = "Central Station"
      }
      text = TextView(f.themed).apply { this.text = edit.selectedText }
      edit.addView(text)
      f.frame.addView(edit, f.dp(300), f.dp(64))
      text.layout(0, 0, f.dp(300), f.dp(64))
    }
    InstrumentationRegistry.getInstrumentation().waitForIdleSync()
    scene.onActivity {
      val clipboard = it.getSystemService(ClipboardManager::class.java)
      val callback = requireNotNull(text.customSelectionActionModeCallback)
      fun copy(start: Int, end: Int, expected: String) {
        clipboard.setPrimaryClip(ClipData.newPlainText(null, "untouched"))
        val mode = requireNotNull(text.startActionMode(callback, ActionMode.TYPE_FLOATING))
        val copyItem = requireNotNull(mode.menu.findItem(android.R.id.copy))
        val value = text.text as Spannable
        if (start < 0) Selection.removeSelection(value) else Selection.setSelection(value, start, end)
        assertTrue(callback.onActionItemClicked(mode, copyItem))
        assertEquals(expected, clipboard.primaryClip?.getItemAt(0)?.text.toString())
      }
      copy(8, 15, "Station")
      copy(7, 0, "Central")
      copy(4, 4, "untouched")
      copy(-1, -1, "untouched")
    }
  }

  @Test fun defaultButtonRemeasuresWrappedTextAtLargeFontScaleAndShrinksAgain() = mounted(1.6f) { f, scene ->
    val measurements = mutableListOf<Pair<Int, Int>>()
    scene.onActivity {
      f.host.configure(MaterialActionConfig().apply { title = "Save next stop" })
      assertEquals(1.6f, f.child.resources.configuration.fontScale, 0.01f)
      f.onDispatch = { measurements.add(f.child.measuredWidth to f.child.measuredHeight) }
    }
    fun resize(width: Int) {
      val resized = CountDownLatch(1)
      scene.onActivity {
        f.host.addOnLayoutChangeListener(object : View.OnLayoutChangeListener {
          override fun onLayoutChange(v: View, l: Int, t: Int, r: Int, b: Int,
            oldL: Int, oldT: Int, oldR: Int, oldB: Int) {
            if (v.width == f.dp(width)) {
              v.removeOnLayoutChangeListener(this)
              v.post { resized.countDown() }
            }
          }
        })
        f.host.layoutParams = f.host.layoutParams.apply { this.width = f.dp(width) }
      }
      assertTrue(resized.await(5, TimeUnit.SECONDS))
      InstrumentationRegistry.getInstrumentation().waitForIdleSync()
      scene.onActivity {
        assertEquals(f.dp(width), f.child.measuredWidth)
        assertEquals(f.host.height, f.child.measuredHeight)
      }
    }
    InstrumentationRegistry.getInstrumentation().waitForIdleSync()
    val natural = measurements.single()
    resize(126)
    assertEquals(2, measurements.size)
    assertEquals(f.dp(126), measurements.last().first)
    assertTrue(measurements.last().second > natural.second)
    resize(300)
    assertEquals(3, measurements.size)
    assertEquals(natural, measurements.last())
  }
}
