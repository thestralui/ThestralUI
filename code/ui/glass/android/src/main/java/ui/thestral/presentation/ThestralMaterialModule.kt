package ui.thestral.presentation

import android.content.ClipData
import android.content.ClipboardManager
import android.content.DialogInterface
import android.content.Intent
import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.view.ContextThemeWrapper
import android.os.Build
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.Window
import android.view.WindowInsetsController
import android.view.WindowManager
import android.view.accessibility.AccessibilityNodeInfo
import android.view.inputmethod.InputMethodManager
import android.view.inspector.WindowInspector
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.util.function.Consumer
import androidx.appcompat.app.AlertDialog
import androidx.core.graphics.ColorUtils
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

@OptimizedRecord
class DialogTypography : Record {
  @Field var title: MaterialTypography? = null
  @Field var body: MaterialTypography? = null
  @Field var label: MaterialTypography? = null
}

@OptimizedRecord
class MaterialAlertRequest : Record {
  @Field var title = ""
  @Field var message: String? = null
  @Field var labels: List<String> = emptyList()
  @Field var cancelIndex = -1
  @Field var dark = false
  @Field var actionColor: String? = null
  @Field var typography: DialogTypography? = null
}

@Suppress("DEPRECATION")
internal fun focusedMaterialWindow(activityDecor: View): View {
  val token = (activityDecor.layoutParams as? WindowManager.LayoutParams)?.token
  return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && token != null) {
    WindowInspector.getGlobalWindowViews().lastOrNull {
      it.hasWindowFocus() && (it.layoutParams as? WindowManager.LayoutParams)?.token == token
    } ?: activityDecor
  } else activityDecor
}

internal fun showMaterialAlert(dialog: AlertDialog, activityDecor: View) {
  val underlay = focusedMaterialWindow(activityDecor)
  dialog.show()
  dialog.window?.decorView?.let { matchStatusBarForeground(underlay, it) }

}

private fun AlertDialog.prepareAlertActions(cancel: View?) {
  // The Material action viewport can take keyboard focus before any named
  // choice. Keep its scrolling and its descendants' focus handling intact.
  (findViewById<View>(androidx.appcompat.R.id.buttonPanel) as? ScrollView)?.isFocusable = false
  if (cancel == null) return
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) cancel.isFocusedByDefault = true

}

internal fun createMaterialAlert(
  builder: MaterialAlertDialogBuilder,
  labels: List<String>,
  cancelIndex: Int,
  finish: (AlertDialog, Int?) -> Unit
): AlertDialog {
  fun buttonFor(index: Int) = alertButton(labels.size, cancelIndex, index)
  labels.forEachIndexed { index, label ->
    when (buttonFor(index)) {
      DialogInterface.BUTTON_POSITIVE -> builder.setPositiveButton(label, null)
      DialogInterface.BUTTON_NEGATIVE -> builder.setNegativeButton(label, null)
      else -> builder.setNeutralButton(label, null)
    }
  }
  var selected: Int? = null
  val dialog = builder.create()
  dialog.create()
  dialog.guardActionButtons()
  dialog.prepareAlertActions(if (cancelIndex in labels.indices) dialog.getButton(buttonFor(cancelIndex)) else null)
  // AppCompat normally posts the click and dismissal as separate messages.
  // A second queued button must never turn a cancellation into an approval.
  for (index in labels.indices) {
    dialog.getButton(buttonFor(index)).setOnClickListener {
      if (it.isEnabled && dialog.isShowing && selected == null) {
        selected = index
        dialog.dismiss()
      }
    }
  }
  dialog.setOnDismissListener { finish(dialog, selected) }
  return dialog
}

internal fun requestReaderFocus(view: View): Boolean =
  view.isAccessibilityFocused || view.performAccessibilityAction(AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null)

// The editor has already blurred by the time the row reports departure.
// Recheck input focus on the UI thread before hiding the window's IME.
internal fun canHideSearchKeyboard(row: View): Boolean {
  if (!row.isShown || !row.hasWindowFocus() || row.hasFocus()) return false
  val destination = row.rootView.findFocus() ?: return false
  return !destination.onCheckIsTextEditor()
}

// Close and the editor are in the same row. The queued focus command may
// still be in flight, but a switch to another row must cancel this request.
internal fun canHideRestoredSearchKeyboard(row: View): Boolean =
  row.isShown && row.hasWindowFocus() && row.hasFocus() && !row.isInTouchMode

class ThestralMaterialModule : Module() {
  private var current: MaterialDialogSession? = null
  private val chooser = MaterialShareChooser()
  private val main = Handler(Looper.getMainLooper())
  private var observingBlur = false
  private fun isBold(configuration: android.content.res.Configuration?) =
    Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && configuration != null &&
      configuration.fontWeightAdjustment != android.content.res.Configuration.FONT_WEIGHT_ADJUSTMENT_UNDEFINED &&
      configuration.fontWeightAdjustment > 0
  private val textSettings = object : android.content.ComponentCallbacks {
    override fun onConfigurationChanged(next: android.content.res.Configuration) {
      sendEvent("boldTextChanged", mapOf("enabled" to isBold(next)))
    }
    override fun onLowMemory() = Unit
  }
  private var blurWindow: WindowManager? = null
  private val onBlurChanged = Consumer<Boolean> { enabled ->
    if (observingBlur && blurWindow != null) {
      sendEvent("blurChanged", mapOf("available" to enabled))
    }
  }

  // System policy can turn blur off at runtime, including in battery saver.
  // Keep the listener on the current window only for as long as JS needs it.
  private fun bindBlurWindow(window: WindowManager?) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || window === blurWindow) return
    blurWindow?.removeCrossWindowBlurEnabledListener(onBlurChanged)
    blurWindow = window
    window?.addCrossWindowBlurEnabledListener(onBlurChanged)
  }

  override fun definition() = ModuleDefinition {
    Name("ThestralMaterial")
    Events("transparencyChanged", "blurChanged", "boldTextChanged")
    OnStartObserving("boldTextChanged") {
      appContext.reactContext?.registerComponentCallbacks(textSettings)
    }
    OnStopObserving("boldTextChanged") {
      appContext.reactContext?.unregisterComponentCallbacks(textSettings)
    }
    Function("previewTextSp") { dp: Double ->
      appContext.reactContext?.resources?.displayMetrics?.let { previewTextSp(dp, it) }
    }
    Function("extendLineSp") { sp: Double, extraDp: Double ->
      appContext.reactContext?.resources?.displayMetrics?.let { extendLineSp(sp, extraDp, it) }
    }
    Function("choiceInkOffset") { label: String, role: MaterialTypography ->
      appContext.reactContext?.let { role.choiceInkOffset(it, label) }
    }
    // Cross-window blur is a graphics and power policy, not a user
    // accessibility preference. Android has no general reduce-transparency toggle.
    Function("isTransparencyReduced") { false }
    Function("isBlurAvailable") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
        appContext.currentActivity?.windowManager?.isCrossWindowBlurEnabled == true
    }
    Function("isBoldTextEnabled") { isBold(appContext.reactContext?.resources?.configuration) }
    OnStartObserving("blurChanged") {
      main.post {
        observingBlur = true
        bindBlurWindow(appContext.currentActivity?.windowManager)
      }
    }
    OnStopObserving("blurChanged") {
      main.post {
        observingBlur = false
        bindBlurWindow(null)
      }
    }
    OnActivityEntersForeground {
      if (observingBlur) bindBlurWindow(appContext.currentActivity?.windowManager)
    }

    AsyncFunction("setRailReadingOrder") { view: View, rtl: Boolean ->
      setRailReadingOrder(view, rtl)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("setTabReadingOrder") { view: View, rtl: Boolean ->
      setTabReadingOrder(view, rtl)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("revealSelection") { view: View ->
      revealSelection(view)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("revealSelectionWithContext") { view: View, related: List<View> ->
      revealSelection(view, related)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("hideRestoredSearchKeyboard") { row: View ->
      if (canHideRestoredSearchKeyboard(row)) {
        row.context.getSystemService(InputMethodManager::class.java)?.hideSoftInputFromWindow(row.windowToken, 0)
      }
      Unit
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("hideSearchKeyboard") { row: View ->
      if (canHideSearchKeyboard(row)) {
        row.context.getSystemService(InputMethodManager::class.java)?.hideSoftInputFromWindow(row.windowToken, 0)
      }
      Unit
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("requestReaderFocus") { view: View ->
      requestReaderFocus(view)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("prepareShareText") { view: View, value: String ->
      prepareShareText(view, value)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("selectShareText") { view: View, value: String ->
      selectShareText(view, value)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("prepareMenuReturn") { anchor: String ->
      appContext.currentActivity?.window?.decorView?.let { MaterialMenuReturn.prepare(it, anchor) }
      Unit
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("feedback") { kind: String ->
      val feedback = when (kind) {
        "selection", "light" -> HapticFeedbackConstants.CLOCK_TICK
        "medium", "heavy" -> HapticFeedbackConstants.LONG_PRESS
        "success" -> if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.VIRTUAL_KEY
        "warning", "error" -> if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.REJECT else HapticFeedbackConstants.LONG_PRESS
        else -> return@AsyncFunction
      }
      appContext.currentActivity?.window?.decorView?.performHapticFeedback(feedback)
      Unit
    }.runOnQueue(Queues.MAIN)

    Constant("portalRelay") { true }
    Constant("retainedPortals") { true }
    View(PortalRelayView::class) {
      Name("PortalRelayView")
      Prop("portalName") { view: PortalRelayView, name: String? -> view.portalName = name }
      Prop("destination") { view: PortalRelayView, value: Boolean -> view.destination = value }
      Prop("passThrough") { view: PortalRelayView, value: Boolean -> view.passThrough = value }
      OnViewDidUpdateProps { view: PortalRelayView -> view.connect() }
      GroupView<PortalRelayView> {
        AddChildView<View> { parent, child, index -> parent.mount(child, index) }
        GetChildCount { it.owned.size }
        GetChildViewAt<View> { parent, index -> parent.owned[index] }
        RemoveChildViewAt { parent, index -> parent.unmount(parent.owned[index]) }
        RemoveChildView<View> { parent, child -> parent.unmount(child) }
      }
    }
    View(MaterialPresentationWindow::class) {
      Name("MaterialPresentationWindow")
      Events("onRequestClose", "onViewport")
      Prop("open") { view: MaterialPresentationWindow, value: Boolean? -> view.open = value }
      Prop("readerHidden") { view: MaterialPresentationWindow, value: Boolean? -> view.readerHidden = value == true }
      OnViewDidUpdateProps { view: MaterialPresentationWindow -> view.updateWindow() }
      GroupView<MaterialPresentationWindow> {
        AddChildView<View> { parent, child, index -> parent.windowHost.addView(child, index) }
        GetChildCount { it.windowHost.childCount }
        GetChildViewAt<View> { parent, index -> parent.windowHost.getChildAt(index) }
        RemoveChildViewAt { parent, index -> parent.windowHost.removeViewAt(index) }
        RemoveChildView<View> { parent, child -> parent.windowHost.removeView(child) }
      }
    }

    View(MaterialPageTabs::class) {
      Name("MaterialPageTabs")
      Prop("page") { view: MaterialPageTabs, page: Int -> view.page = page }
      Prop("count") { view: MaterialPageTabs, count: Int -> view.count = count }
      Prop("dark") { view: MaterialPageTabs, dark: Boolean -> view.dark = dark }
      Prop("rtl") { view: MaterialPageTabs, rtl: Boolean -> view.rtl = rtl }
      OnViewDidUpdateProps { view: MaterialPageTabs -> view.update() }
    }

    Constant("pageSelectionRevisions") { true }
    Constant("dialogCancellation") { true }
    View(MaterialPageControl::class) {
      Name("MaterialPageControl")
      Events("onPageChange")
      Prop("page") { view: MaterialPageControl, page: Int -> view.adjustments.page = page }
      Prop("count") { view: MaterialPageControl, count: Int -> view.adjustments.count = count }
      Prop("selectionRevision") { view: MaterialPageControl, value: Int -> view.adjustments.acknowledge(value) }
      OnViewDidUpdateProps { view: MaterialPageControl -> view.refreshRange() }
      GroupView<MaterialPageControl> {}
    }

    View(MaterialDisabledButton::class) {
      Name("MaterialDisabledButton")
      GroupView<MaterialDisabledButton> {}
    }

    View(MaterialFocusRegion::class) {
      Name("MaterialFocusRegion")
      GroupView<MaterialFocusRegion> {}
    }
    View(MaterialReaderGroup::class) {
      Name("MaterialReaderGroup")
      Prop("revealFromStart") { view: MaterialReaderGroup, enabled: Boolean? ->
        view.revealFromStart = enabled == true
      }
      Prop("keepRowsVisible") { view: MaterialReaderGroup, enabled: Boolean? ->
        view.keepRowsVisible = enabled == true
      }
      GroupView<MaterialReaderGroup> {}
    }

    Function("sheetStateOwner") {
      SheetState.owner(appContext.currentActivity)
    }
    Function("writeOwnedSheetState") { owner: Int, key: String, value: String? ->
      SheetState.writeOwned(appContext.currentActivity, owner, key, value)
    }
    Function("readSheetState") { key: String ->
      SheetState.read(appContext.currentActivity, key)
    }
    Function("writeSheetState") { key: String, value: String? ->
      SheetState.write(appContext.currentActivity, key, value)
    }
    View(MaterialSectionViewport::class) {
      Name("MaterialSectionViewport")
      GroupView<MaterialSectionViewport> {}
    }
    View(MaterialSheetFrame::class) {
      Name("MaterialSheetFrame")
      GroupView<MaterialSheetFrame> {}
    }
    Constant("sheetLayout") { appContext.reactContext?.let(::initialSheetLayout) }
    View(MaterialSheetBackdropAnchor::class) {
      Name("MaterialSheetBackdropAnchor")
      Events("onPeekInset", "onKeyboardViewport", "onSnap")
      Prop("snapFractions") { view: MaterialSheetBackdropAnchor, fractions: List<Double>? ->
        view.snapFractions = fractions.orEmpty()
      }
      Prop("selectedDetent") { view: MaterialSheetBackdropAnchor, index: Int? ->
        view.selectedDetent = index ?: 0
      }
      Prop("snapRevision") { view: MaterialSheetBackdropAnchor, revision: Int ->
        view.snapRevision = revision
      }
      Prop("paneTitle") { view: MaterialSheetBackdropAnchor, title: String? -> view.paneTitle = title }
      Prop("cancelable") { view: MaterialSheetBackdropAnchor, value: Boolean -> view.cancelable = value }
      Prop("allowBackgroundInteraction") { view: MaterialSheetBackdropAnchor, allowed: Boolean ->
        view.allowBackgroundInteraction = allowed
      }
      Prop("dismissOnTouchOutside") { view: MaterialSheetBackdropAnchor, value: Boolean -> view.dismissOnTouchOutside = value }
      Prop("disableDrag") { view: MaterialSheetBackdropAnchor, value: Boolean -> view.disableDrag = value }
      Prop("hideable") { view: MaterialSheetBackdropAnchor, value: Boolean -> view.hideable = value }
      Prop("avoidKeyboard") { view: MaterialSheetBackdropAnchor, avoid: Boolean -> view.avoidKeyboard = avoid }
      Prop("fitToContents") { view: MaterialSheetBackdropAnchor, fit: Boolean -> view.fitToContents = fit }
      Prop("startExpanded") { view: MaterialSheetBackdropAnchor, expanded: Boolean -> view.startExpanded = expanded }
      Prop("didAppear") { view: MaterialSheetBackdropAnchor, appeared: Boolean -> view.didAppear = appeared }
    }

    View(MaterialTextFieldView::class) {
      Name("MaterialTextFieldView")
      Events("onInputChange", "onInputFocus", "onInputBlur", "onInputSelection", "onInputEdit")
      Prop("configuration") { view: MaterialTextFieldView, config: TextFieldConfiguration -> view.applyConfig(config) }
      AsyncFunction("focus") { view: MaterialTextFieldView, binding: String ->
        view.editor.focusEditor(binding)
      }
      AsyncFunction("blur") { view: MaterialTextFieldView, binding: String ->
        view.editor.blurEditor(binding)
      }
      AsyncFunction("setSelection") { view: MaterialTextFieldView, binding: String, start: Int, end: Int ->
        view.editor.selectEditor(binding, start, end)
      }
    }

    View(GaugeTrackView::class) {
      Name("GaugeTrackView")
      Events("onGaugeSize")
      Prop("configuration") { view: GaugeTrackView, config: GaugeConfiguration -> view.configuration = config }
      Prop("controlAccent") { view: GaugeTrackView, color: Int? -> view.accent = color }
      OnViewDidUpdateProps { view: GaugeTrackView -> view.update() }
    }

    View(MaterialInputView::class) {
      Name("MaterialInputView")
      Events("onInputChange", "onInputSize", "onInputSlide", "onInputKeyDown")
      Prop("configuration") { view: MaterialInputView, configuration: InputConfiguration ->
        view.applyConfig(configuration)
      }
    }

    AsyncFunction("copy") { text: String ->
      val context = requireNotNull(appContext.reactContext) { "Copy requires an active Android application." }
      val clipboard = requireNotNull(context.getSystemService(ClipboardManager::class.java)) {
        "Android clipboard service is unavailable."
      }
      clipboard.setPrimaryClip(ClipData.newPlainText(null, text))
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("shareText") { title: String?, message: String, excludedActivityTypes: List<String>, promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null || activity.isFinishing || activity.isDestroyed) {
        promise.reject("E_ACTIVITY", "A visible activity is required.", null)
      } else {
        val send = Intent(Intent.ACTION_SEND).apply {
          type = "text/plain"
          putExtra(Intent.EXTRA_TEXT, message)
          title?.let { putExtra(Intent.EXTRA_TITLE, it) }
        }
        if (activity is androidx.activity.ComponentActivity) chooser.present(activity, send, title, excludedActivityTypes, promise)
        else promise.reject("E_ACTIVITY", "The share chooser requires a ComponentActivity.", null)
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("dismissAlert") { id: String ->
      current?.dismissAlert(id)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("dialog") { request: MaterialDialogRequest, sheet: Boolean, dark: Boolean, promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null || activity.isFinishing || activity.isDestroyed) {
        promise.reject("E_ACTIVITY", "A visible activity is required.", null)
      } else if (current != null || request.actions.isEmpty()) {
        promise.reject("E_ALERT", "A dialog requires actions and a free window.", null)
      } else {
        current = MaterialDialogSession.present(activity, request, sheet, dark) { window, action, values ->
          if (current?.window === window) current = null
          promise.resolve(mapOf("action" to action, "values" to values))
        }
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("alert") { title: String, message: String?, labels: List<String>, cancelIndex: Int, dark: Boolean, actionColor: String?, promise: Promise ->
      showAlert(title, message, labels, cancelIndex, dark, promise)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("themedAlert") { request: MaterialAlertRequest, promise: Promise ->
      showAlert(request.title, request.message, request.labels, request.cancelIndex, request.dark, promise)
    }.runOnQueue(Queues.MAIN)

    OnActivityDestroys {
      chooser.close()
      bindBlurWindow(null)
      dismiss()
    }
    OnDestroy {
      appContext.reactContext?.unregisterComponentCallbacks(textSettings)
      main.post {
        chooser.close()
        observingBlur = false
        bindBlurWindow(null)
      }
      dismiss()
    }
  }

  private fun showAlert(title: String, message: String?, labels: List<String>, cancelIndex: Int,
    dark: Boolean, promise: Promise) {
    val activity = appContext.currentActivity
    if (activity == null || activity.isFinishing || activity.isDestroyed) {
      promise.reject("E_ACTIVITY", "A visible activity is required.", null)
      return
    }
    if (current != null || labels.size !in 1..3) {
      promise.reject("E_ALERT", "A Material alert requires one to three actions and a free window.", null)
      return
    }
    val builder = MaterialAlertDialogBuilder(activity.materialTheme(dark))
      .setTitle(title).setMessage(message)
    val dialog = createMaterialAlert(builder, labels, cancelIndex) { finished, selected ->
      if (current?.window === finished) current = null
      promise.resolve(selected)
    }
    showMaterialAlert(dialog, activity.window.decorView)
    current = MaterialDialogSession(dialog)
  }

  private fun dismiss() {
    if (Looper.myLooper() == Looper.getMainLooper()) current?.window?.dismiss()
    else Handler(Looper.getMainLooper()).post { current?.window?.dismiss() }
  }
}
