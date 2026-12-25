package ui.thestral.presentation

import android.app.Activity
import android.content.Context
import android.text.InputType
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.webkit.RenderProcessGoneDetail
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.core.view.allViews
import androidx.fragment.app.FragmentActivity
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.bridge.BridgeReactContext
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsForTests
import com.google.android.material.R as M
import com.google.android.material.color.MaterialColors
import com.google.android.material.button.MaterialButton
import com.google.android.material.card.MaterialCardView
import com.google.android.material.checkbox.MaterialCheckBox
import com.google.android.material.materialswitch.MaterialSwitch
import com.google.android.material.navigationrail.NavigationRailView
import com.google.android.material.radiobutton.MaterialRadioButton
import com.google.android.material.textfield.TextInputEditText
import expo.modules.core.ModuleRegistry
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.ModulesProvider
import expo.modules.kotlin.modules.Module
import java.lang.ref.WeakReference
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotSame
import org.junit.Assert.assertTrue
import org.junit.Test

@Suppress("DEPRECATION")
class MaterialPlatformContractTest {
  @Test fun shareExclusionsApplyToTheChooserAndKeepOnlyDistinctAndroidComponents() {
    val send = android.content.Intent(android.content.Intent.ACTION_SEND)
    val plain = android.content.Intent.createChooser(send, "Share").excludeShareTargets(emptyList())
    assertFalse(plain.hasExtra(android.content.Intent.EXTRA_EXCLUDE_COMPONENTS))
    val chooser = android.content.Intent.createChooser(send, "Share").excludeShareTargets(
      listOf("com.example/.Receive", "com.example/com.example.Receive", "non-android", "broken/"))
    val excluded = requireNotNull(chooser.getParcelableArrayExtra(android.content.Intent.EXTRA_EXCLUDE_COMPONENTS))
    assertEquals(1, excluded.size)
    assertEquals(android.content.ComponentName("com.example", "com.example.Receive"), excluded.single())
    assertFalse(send.hasExtra(android.content.Intent.EXTRA_EXCLUDE_COMPONENTS))
  }

  private fun app(context: Context): AppContext {
    ReactNativeFeatureFlagsForTests.setUp()
    val provider = object : ModulesProvider {
      override fun getModulesMap() = emptyMap<Class<out Module>, String?>()
    }
    val react: ReactApplicationContext = object : BridgeReactContext(context) {
      override fun isBridgeless() = true
      override fun getNativeModules() = emptyList<com.facebook.react.bridge.NativeModule>()
    }
    return AppContext(provider, ModuleRegistry(emptyList(), emptyList()), WeakReference(react))
  }

  @Test fun aDeadRendererIsRetiredAndCannotRemoveItsReplacement() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { activity ->
        val host = DocumentWebView(activity, app(activity))
        val initial = host.allViews.filterIsInstance<DocumentBrowser>().single()
        val client = initial.webViewClient
        assertTrue(initial.webChromeClient != null)
        val lost = object : RenderProcessGoneDetail() {
          override fun didCrash() = true
          override fun rendererPriorityAtExit() = 0
        }
        assertTrue(client.onRenderProcessGone(initial, lost))
        assertTrue(initial.parent == null)
        assertFalse(host.allViews.any { it is DocumentBrowser })
        host.open(mapOf("html" to "<p>New page</p>"))
        val next = host.allViews.filterIsInstance<DocumentBrowser>().single()
        assertNotSame(initial, next)
        assertTrue(client.onRenderProcessGone(initial, lost))
        assertTrue(next.parent != null)
        assertFalse(next.settings.javaScriptEnabled)
        host.dispose()
        assertTrue(next.parent == null)
      }
    }
  }

  @Test fun bundledLivePhotoCoverDecodesTheReactNativeAssetPath() {
    val bitmap = android.graphics.Bitmap.createBitmap(2, 1, android.graphics.Bitmap.Config.ARGB_8888)
    bitmap.setPixel(0, 0, android.graphics.Color.MAGENTA)
    val bytes = java.io.ByteArrayOutputStream().also {
      assertTrue(bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it))
    }.toByteArray()
    for (location in listOf("asset:/stills/a%20b.png", "asset:///stills/a%20b.png", "asset://stills/a%20b.png")) {
      val photo = requireNotNull(bundledPhoto(android.net.Uri.parse(location)) { path ->
        assertEquals("stills/a b.png", path)
        bytes.inputStream()
      })
      assertEquals(android.graphics.Color.MAGENTA, photo.getPixel(0, 0))
      assertEquals(2, photo.width)
    }
    for (location in listOf("asset:/../private", "https://example.org/photo.jpg", "asset:/")) {
      assertEquals(null, bundledPhoto(android.net.Uri.parse(location)) { error("Unexpected open: " + it) })
    }
    assertEquals(null, bundledPhoto(android.net.Uri.parse("asset:/missing.jpg")) { throw java.io.FileNotFoundException(it) })
  }

  @Test fun cardsUseTheMaterialShapeToneAndElevationWithoutSamplingAnotherView() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = runner.targetContext
      val surface = MaterialSurfaceView(context, app(context))
      for (dark in listOf(false, true)) for (elevated in listOf(false, true)) {
        surface.dark = dark
        surface.elevated = elevated
        surface.updateSurface()
        val card = surface.getChildAt(0) as MaterialCardView
        val color = if (elevated) M.attr.colorSurfaceContainerLow else M.attr.colorSurfaceContainerHighest
        assertEquals(MaterialColors.getColor(context.materialTheme(dark), color, "card"), card.cardBackgroundColor.defaultColor)
        assertEquals(255, android.graphics.Color.alpha(card.cardBackgroundColor.defaultColor))
        assertEquals(12f * card.resources.displayMetrics.density, card.radius, 1f)
        assertEquals(if (elevated) card.resources.displayMetrics.density else 0f, card.cardElevation, 1f)
        assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS, surface.importantForAccessibility)
      }
    }
  }

  @Test fun materialServiceButtonsMapAndPhotoUseHumanReadableContent() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = runner.targetContext
      val app = app(context)
      val service = MaterialServiceButtonView(context, app)
      for ((kind, name) in mapOf("appleSignIn" to R.string.thestral_apple_sign_in,
        "appleWallet" to R.string.thestral_apple_wallet, "applePay" to R.string.thestral_apple_pay)) {
        service.kind = kind
        service.update()
        assertEquals(context.getString(name), (service.getChildAt(0) as MaterialButton).text.toString())
      }
      val map = MaterialMapView(context, app).apply {
        label = "Ferry terminal"
        places = listOf(MaterialPlace().apply { id = "station"; title = "Central Station" })
        update()
      }
      assertTrue(map.getChildAt(0) is MaterialCardView)
      val density = context.resources.displayMetrics.density
      for (dark in listOf(false, true)) {
        map.dark = dark
        map.update()
        val width = (340 * density).toInt()
        val height = (260 * density).toInt()
        map.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
          View.MeasureSpec.makeMeasureSpec(height, View.MeasureSpec.EXACTLY))
        map.layout(0, 0, width, height)
        val label = map.allViews.filterIsInstance<TextView>().single { it.text.toString() == "Ferry terminal" }
        val place = map.allViews.filterIsInstance<MaterialButton>().single()
        assertEquals("Central Station", place.text.toString())
        val inset = (16 * density).toInt()
        assertTrue(label.left >= inset && place.left >= inset)
        assertTrue(label.right <= width - inset && place.right <= width - inset)
        assertTrue(place.top - label.bottom >= (8 * density).toInt())
        assertTrue(place.height >= (48 * density).toInt())
      }
      val photo = MaterialPhotoView(context, app).apply {
        label = "Station entrance"
        source = mapOf("identifier" to "unresolved")
        update()
      }
      assertTrue(photo.getChildAt(0) is MaterialCardView)
      assertEquals("Station entrance", photo.allViews.filterIsInstance<TextView>().single().text.toString())
    }
  }

  @Test fun pickerAndStepperExposeCatalogSpeechWithoutChangingVisibleTitles() {
    ActivityScenario.launch(Activity::class.java).use { scenario ->
      scenario.onActivity { context ->
        val host = app(context)
        val react = requireNotNull(host.reactContext) as ReactApplicationContext
        val input = MaterialInputView(com.facebook.react.uimanager.ThemedReactContext(react, context, null, 1), host)
        context.setContentView(input)
        fun picker(name: String, spoken: String?) = input.applyConfig(InputConfiguration().apply {
          kind = "picker"
          presentation = "dropdown"
          label = name
          accessibilityLabel = spoken
          value = "tokyo"
          options = listOf(InputChoice().apply { label = "東京"; value = "tokyo" })
        })
        picker("都市", "都市・東京")
        val button = input.getChildAt(0) as MaterialButton
        assertEquals("東京", button.text.toString())
        assertEquals("都市・東京", button.createAccessibilityNodeInfo().contentDescription)
        picker("", null)
        assertEquals("東京", button.createAccessibilityNodeInfo().contentDescription)

        fun stepper(decrease: String?, increase: String?) = input.applyConfig(InputConfiguration().apply {
          kind = "stepper"
          value = "2"
          label = "Voyageurs"
          decreaseLabel = decrease
          increaseLabel = increase
        })
        stepper("Retirer un voyageur", "Ajouter un voyageur")
        val buttons = input.allViews.filterIsInstance<MaterialButton>().toList()
        assertEquals(listOf("Retirer un voyageur", "Ajouter un voyageur"),
          buttons.map { it.createAccessibilityNodeInfo().contentDescription })
        stepper(null, null)
        assertEquals(listOf(R.string.thestral_stepper_decrease, R.string.thestral_stepper_increase)
          .map { context.getString(it, "Voyageurs") }, buttons.map { it.contentDescription })
      }
    }
  }

  @Test fun switchFitsItsHostAndRetainsTheFocusedChildAcrossNamesAndPalettes() {
    ActivityScenario.launch(Activity::class.java).use { scene ->
      scene.onActivity { activity ->
        val app = app(activity)
        val react = requireNotNull(app.reactContext) as ReactApplicationContext
        val input = MaterialInputView(com.facebook.react.uimanager.ThemedReactContext(react, activity, null, 1), app)
        activity.setContentView(input)
        fun bind(name: String, night: Boolean) {
          input.applyConfig(InputConfiguration().apply {
            kind = "toggle"
            testID = name
            dark = night
            value = "true"
          })
        }
        bind("first", false)
        val child = input.getChildAt(0) as MaterialSwitch
        assertTrue(child.requestFocusFromTouch())
        bind("second", true)
        assertTrue(child === input.getChildAt(0))
        assertTrue(child.isFocused)
        assertEquals("second", child.createAccessibilityNodeInfo().viewIdResourceName)
        val width = (24 * activity.resources.displayMetrics.density).toInt()
        input.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
          View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED))
        input.layout(0, 0, width, input.measuredHeight)
        assertTrue(child.width * child.scaleX <= width + 0.5f)
        assertEquals(child.scaleX, child.scaleY, 0.0f)
        assertTrue(input.naturalWidth > width)
      }
    }
  }

  @Test fun independentRadioReadsItsExternalCaptionInTheActiveWindow() {
    val automation = InstrumentationRegistry.getInstrumentation().uiAutomation
    ActivityScenario.launch(Activity::class.java).use { scene ->
      scene.onActivity { activity ->
        val host = app(activity)
        val react = requireNotNull(host.reactContext) as ReactApplicationContext
        val context = com.facebook.react.uimanager.ThemedReactContext(react, activity, null, 1)
        val group = android.widget.LinearLayout(activity).apply {
          orientation = android.widget.LinearLayout.VERTICAL
        }
        group.addView(TextView(activity).apply {
          text = "Central Station"
          setTag(com.facebook.react.R.id.view_tag_native_id, "station")
          importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
        })
        val radio = MaterialInputView(context, host)
        group.addView(radio, android.view.ViewGroup.LayoutParams.MATCH_PARENT,
          (56 * activity.resources.displayMetrics.density).toInt())
        radio.applyConfig(InputConfiguration().apply {
          kind = "radio"
          label = "Northbound"
          labelledBy = "station"
        })
        activity.setContentView(group)
      }
      // Wait for WindowManager to publish the radio, then inspect the relation
      // as an accessibility service would, independently of the visible title.
      fun choice() = automation.rootInActiveWindow?.findAccessibilityNodeInfosByText("Northbound")
        ?.firstOrNull { it.isCheckable }
      val deadline = android.os.SystemClock.uptimeMillis() + 5000
      var node = choice()
      while (node == null && android.os.SystemClock.uptimeMillis() < deadline) {
        android.os.SystemClock.sleep(50)
        node = choice()
      }
      val button = requireNotNull(node) { "Radio button missing from the active accessibility window" }
      assertEquals("Central Station", AccessibilityNodeInfoCompat.wrap(button).labeledByList.single().text.toString())
    }
  }

  @Test fun independentRadioExposesTheSharedCollectionAndExternalName() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = runner.targetContext
      val host = app(context)
      val react = requireNotNull(host.reactContext) as ReactApplicationContext
      val group = android.widget.LinearLayout(react)
      group.setTag(com.facebook.react.R.id.view_tag_native_id, "journey")
      val label = TextView(react).apply {
        text = "Station"
        setTag(com.facebook.react.R.id.view_tag_native_id, "station")
      }
      group.addView(label)
      val radio = MaterialInputView(com.facebook.react.uimanager.ThemedReactContext(react, context, null, 1), host)
      group.addView(radio)
      radio.applyConfig(InputConfiguration().apply {
        kind = "radio"
        value = "true"
        labelledBy = "station"
        radioGroupID = "journey"
        radioIndex = 1
        radioCount = 4
      })
      val button = radio.getChildAt(0)
      val info = button.createAccessibilityNodeInfo()
      assertEquals(1, info.collectionItemInfo.rowIndex)
      assertTrue(info.collectionItemInfo.isSelected)
      assertEquals(4, group.createAccessibilityNodeInfo().collectionInfo.rowCount)
      assertEquals(AccessibilityNodeInfo.CollectionInfo.SELECTION_MODE_SINGLE, group.createAccessibilityNodeInfo().collectionInfo.selectionMode)
      assertEquals(label, com.facebook.react.uimanager.util.ReactFindViewUtil.findView(button.rootView, "station"))
    }
  }

  @Test fun materialSliderDragsReportValueSpaceAtFirstAndLastContact() {
    ActivityScenario.launch(Activity::class.java).use { scene ->
      scene.onActivity { activity ->
        val context = activity.materialTheme()
        val host = android.widget.FrameLayout(context)
        activity.setContentView(host)
        val reports = mutableListOf<Pair<String, Double>>()
        val report: (String, Double) -> Unit = { phase, value -> reports.add(phase to value) }
        val single = MaterialRangeSlider(context) {}.apply {
          applyRange(MaterialInputRange(10.0, 30.0, 1.0), 20.0, true)
          onSlide = report
        }
        val multiple = MaterialMultiThumbSlider(context) {}.apply {
          bind(InputConfiguration().apply {
            min = 10.0
            max = 30.0
            step = 1.0
            value = "[10,20]"
          })
          onSlide = report
        }
        for (slider in listOf<View>(single, multiple)) {
          reports.clear()
          host.addView(slider)
          val w = 720
          val h = 168
          slider.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY),
            View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY))
          slider.layout(0, 0, w, h)
          fun event(action: Int, x: Float) {
            val e = android.view.MotionEvent.obtain(0, 0, action, x, h / 2f, 0)
            try { slider.dispatchTouchEvent(e) } finally { e.recycle() }
          }
          event(android.view.MotionEvent.ACTION_DOWN, w / 2f)
          event(android.view.MotionEvent.ACTION_MOVE, w * 0.75f)
          event(android.view.MotionEvent.ACTION_UP, w * 0.75f)
          assertEquals("start", reports.first().first)
          assertTrue(reports.any { it.first == "move" })
          assertEquals("end", reports.last().first)
          assertTrue(reports.last().second in 21.0..30.0)
          host.removeView(slider)
        }
      }
    }
  }

  @Test fun nativeToggleIsAMaterialSwitchThatFitsANarrowCard() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = runner.targetContext
      val host = app(context)
      val react = requireNotNull(host.reactContext) as ReactApplicationContext
      val input = MaterialInputView(com.facebook.react.uimanager.ThemedReactContext(react, context, null, 1), host)
      val width = (160 * context.resources.displayMetrics.density).toInt()
      input.applyConfig(InputConfiguration().apply {
        kind = "toggle"
        value = "true"
        disabled = true
      })
      input.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
        View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED))
      input.layout(0, 0, width, input.measuredHeight)
      val toggle = input.allViews.filterIsInstance<MaterialSwitch>().single()
      assertTrue(toggle.isChecked)
      assertFalse(toggle.isEnabled)
      assertTrue(toggle.width > 0 && toggle.left >= 0 && toggle.right <= width)
      assertEquals(toggle.measuredWidth, input.naturalWidth)
      assertTrue(input.naturalWidth < width)
      input.applyConfig(InputConfiguration().apply { kind = "checkbox" })
      input.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
        View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED))
      assertEquals(0, input.naturalWidth)
    }
  }

  @Test fun selectionControlsAndTextEntryKeepTheirPlatformClasses() {
    val runner = InstrumentationRegistry.getInstrumentation()
    runner.runOnMainSync {
      val context = runner.targetContext
      val app = app(context)
      val input = MaterialInputView(context, app)
      input.applyConfig(InputConfiguration().apply { kind = "checkbox"; value = "mixed" })
      assertEquals(MaterialCheckBox.STATE_INDETERMINATE, (input.getChildAt(0) as MaterialCheckBox).checkedState)
      input.applyConfig(InputConfiguration().apply { kind = "radio"; label = "Train"; value = "true" })
      val radio = input.getChildAt(0) as MaterialRadioButton
      assertTrue(radio.isChecked)
      assertEquals("Train", radio.text.toString())
      val field = MaterialTextFieldView(context, app)
      field.applyConfig(TextFieldConfiguration().apply { value = "Ada"; readOnly = true })
      val editor = field.allViews.filterIsInstance<TextInputEditText>().single()
      assertTrue(editor.isTextSelectable)
      assertTrue(editor.keyListener == null)
      field.applyConfig(TextFieldConfiguration().apply { value = "32.5"; keyboardType = "decimal-pad" })
      assertTrue(editor.keyListener != null)
      assertEquals(InputType.TYPE_CLASS_NUMBER, editor.inputType and InputType.TYPE_MASK_CLASS)
      assertTrue(editor.inputType and InputType.TYPE_NUMBER_FLAG_DECIMAL != 0)
      field.applyConfig(TextFieldConfiguration().apply { secureTextEntry = true; autoComplete = "current-password" })
      assertEquals(View.AUTOFILL_HINT_PASSWORD, requireNotNull(editor.autofillHints).single())
      val navigation = MaterialNavigationView(context, app)
      navigation.configure(MaterialNavigationConfig().apply {
        kind = "rail"
        items = listOf(MaterialNavigationItem().apply { id = "one"; label = "One"; selected = true })
      })
      val rail = navigation.getChildAt(0) as NavigationRailView
      assertEquals("One", rail.menu.getItem(0).title)
      assertTrue(rail.menu.getItem(0).isChecked)
    }
  }

  @Test fun manyActionsUseOneMaterialListAndPreserveDisabledChoicesAndFields() {
    val runner = InstrumentationRegistry.getInstrumentation()
    val responses = mutableListOf<Pair<String?, Map<String, String>>>()
    ActivityScenario.launch(FragmentActivity::class.java).use { scenario ->
      lateinit var dialog: AlertDialog
      scenario.onActivity { activity ->
        val request = MaterialDialogRequest().apply {
          title = "Choose a station"
          message = "Destination"
          fields = listOf(DialogField().apply { id = "note"; value = "Express" })
          actions = (1..5).map { position ->
            DialogAction().apply { title = "Station $position"; id = position.toString(); disabled = position == 2 }
          }
        }
        dialog = presentMaterialDialog(activity, request, false, false) { _, action, fields ->
          responses += action to fields
        } as AlertDialog
      }
      runner.waitForIdleSync()
      scenario.onActivity {
        val list = dialog.listView
        assertEquals(5, list.count)
        assertFalse(list.adapter.isEnabled(1))
        assertTrue(list.adapter.isEnabled(2))
        assertTrue(list.height > 0)
        assertTrue(dialog.window!!.decorView.allViews.any { it is TextInputEditText })
        list.performItemClick(list.adapter.getView(1, null, list), 1, 1L)
        assertTrue(dialog.isShowing)
        list.performItemClick(list.adapter.getView(2, null, list), 2, 2L)
      }
      runner.waitForIdleSync()
      assertEquals(listOf("3" to mapOf("note" to "Express")), responses)
    }
  }
}
