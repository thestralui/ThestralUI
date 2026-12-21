package ui.thestral.presentation

import android.content.DialogInterface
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

/** Android uses light system ink above a floating dimming window that stops below the status bar. */
internal fun protectFloatingStatusContrast(window: Window?, lightUnderlay: Boolean) {
  if (!lightUnderlay || window == null) return
  val layout = window.attributes
  if (layout.height != WindowManager.LayoutParams.MATCH_PARENT &&
    layout.flags and WindowManager.LayoutParams.FLAG_DIM_BEHIND != 0 && layout.dimAmount < 0.56f) {
    window.setDimAmount(0.56f)
  }
}

@Suppress("DEPRECATION")
internal fun showMaterialAlert(dialog: AlertDialog, activityDecor: View) {
  val token = (activityDecor.layoutParams as? WindowManager.LayoutParams)?.token
  val underlay = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && token != null) {
    WindowInspector.getGlobalWindowViews().lastOrNull {
      it.hasWindowFocus() && (it.layoutParams as? WindowManager.LayoutParams)?.token == token
    } ?: activityDecor
  } else activityDecor
  val lightUnderlay = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
    (underlay.windowInsetsController?.systemBarsAppearance ?: 0) and WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS != 0
  } else underlay.systemUiVisibility and View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR != 0
  dialog.show()
  dialog.window?.decorView?.let { matchStatusBarForeground(underlay, it) }
  protectFloatingStatusContrast(dialog.window, lightUnderlay)
}

private fun AlertDialog.prepareAlertActions(cancel: View?) {
  // The Material action viewport can take keyboard focus before any named
  // choice. Keep its scrolling and its descendants' focus handling intact.
  (findViewById<View>(androidx.appcompat.R.id.buttonPanel) as? ScrollView)?.isFocusable = false
  if (cancel == null) return
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) cancel.isFocusedByDefault = true
  val confirm = getButton(DialogInterface.BUTTON_POSITIVE) ?: return
  val bar = confirm.parent as? LinearLayout ?: return
  if (confirm === cancel || cancel.parent !== bar) return

  // AppCompat reverses the children whenever the bar stacks or unstacks.
  // Keep the real confirmation button last, including after a width change.
  bar.viewTreeObserver.addOnPreDrawListener {
    if (bar.indexOfChild(confirm) < bar.indexOfChild(cancel)) {
      confirm.bringToFront()
      false
    } else true
  }
}

internal fun createMaterialAlert(
  builder: MaterialAlertDialogBuilder,
  labels: List<String>,
  cancelIndex: Int,
  finish: (AlertDialog, Int?) -> Unit
): AlertDialog {
  val positiveIndex = labels.indices.lastOrNull { it != cancelIndex } ?: cancelIndex
  val negativeIndex = if (cancelIndex >= 0) cancelIndex else labels.indices.lastOrNull { it != positiveIndex }
  fun buttonFor(index: Int) = when (index) {
    positiveIndex -> DialogInterface.BUTTON_POSITIVE
    negativeIndex -> DialogInterface.BUTTON_NEGATIVE
    else -> DialogInterface.BUTTON_NEUTRAL
  }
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
  dialog.prepareAlertActions(if (cancelIndex in labels.indices) dialog.getButton(buttonFor(cancelIndex)) else null)
  dialog.window?.guardSingleTouch()
  // AppCompat normally posts the click and dismissal as separate messages.
  // A second queued button must never turn a cancellation into an approval.
  for (index in labels.indices) {
    dialog.getButton(buttonFor(index)).setOnClickListener {
      if (dialog.isShowing && selected == null) {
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
  private var current: AlertDialog? = null
  private val main = Handler(Looper.getMainLooper())
  private var observingBlur = false
  private var blurWindow: WindowManager? = null
  private val onBlurChanged = Consumer<Boolean> { enabled ->
    if (observingBlur && blurWindow != null) {
      sendEvent("transparencyChanged", mapOf("reduced" to !enabled))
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
    Events("transparencyChanged")
    Function("previewTextSp") { dp: Double ->
      appContext.reactContext?.resources?.displayMetrics?.let { previewTextSp(dp, it) }
    }
    Function("extendLineSp") { sp: Double, extraDp: Double ->
      appContext.reactContext?.resources?.displayMetrics?.let { extendLineSp(sp, extraDp, it) }
    }
    Function("choiceInkOffset") { label: String, role: MaterialTypography ->
      appContext.reactContext?.let { role.choiceInkOffset(it, label) }
    }
    Function("isTransparencyReduced") {
      Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
        appContext.currentActivity?.windowManager?.isCrossWindowBlurEnabled == false
    }
    OnStartObserving("transparencyChanged") {
      main.post {
        observingBlur = true
        bindBlurWindow(appContext.currentActivity?.windowManager)
      }
    }
    OnStopObserving("transparencyChanged") {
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

    AsyncFunction("focusSelectedTab") { view: View ->
      scheduleTabFocus(view)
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

    Constant("presentationWindowAvailable") { true }
    View(MaterialPresentationWindow::class) {
      Name("MaterialPresentationWindow")
      Events("onRequestClose", "onViewport")
      GroupView<MaterialPresentationWindow> {
        AddChildView<View> { parent, child, index -> parent.windowHost.addView(child, index) }
        GetChildCount { it.windowHost.childCount }
        GetChildViewAt<View> { parent, index -> parent.windowHost.getChildAt(index) }
        RemoveChildViewAt { parent, index -> parent.windowHost.removeViewAt(index) }
        RemoveChildView<View> { parent, child -> parent.windowHost.removeView(child) }
      }
    }

    Constant("pageControlAvailable") { true }
    Constant("pageSelectionRevisions") { true }
    View(MaterialPageControl::class) {
      Name("MaterialPageControl")
      Events("onPageChange")
      Prop("page") { view: MaterialPageControl, page: Int -> view.adjustments.page = page }
      Prop("count") { view: MaterialPageControl, count: Int -> view.adjustments.count = count }
      Prop("selectionRevision") { view: MaterialPageControl, value: Int -> view.adjustments.acknowledge(value) }
      OnViewDidUpdateProps { view: MaterialPageControl -> view.refreshRange() }
      GroupView<MaterialPageControl> {}
    }

    Constant("disabledButtonAvailable") { true }
    View(MaterialDisabledButton::class) {
      Name("MaterialDisabledButton")
      GroupView<MaterialDisabledButton> {}
    }

    Constant("focusRegionAvailable") { true }
    View(MaterialFocusRegion::class) {
      Name("MaterialFocusRegion")
      GroupView<MaterialFocusRegion> {}
    }
    Constant("readerGroupAvailable") { true }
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
    Constant("sheetBackdropBoundsAvailable") { true }
    Constant("sheetPaneTitleAvailable") { Build.VERSION.SDK_INT >= Build.VERSION_CODES.P }
    Constant("sheetKeyboardBoundsAvailable") { true }
    Constant("sectionViewportAvailable") { true }
    View(MaterialSectionViewport::class) {
      Name("MaterialSectionViewport")
      GroupView<MaterialSectionViewport> {}
    }
    Constant("sheetFrameAvailable") { true }
    View(MaterialSheetFrame::class) {
      Name("MaterialSheetFrame")
      GroupView<MaterialSheetFrame> {}
    }
    Constant("sheetLayout") { appContext.reactContext?.let(::initialSheetLayout) }
    View(MaterialSheetBackdropAnchor::class) {
      Name("MaterialSheetBackdropAnchor")
      Events("onPeekInset", "onKeyboardViewport")
      Prop("paneTitle") { view: MaterialSheetBackdropAnchor, title: String? -> view.paneTitle = title }
      Prop("avoidKeyboard") { view: MaterialSheetBackdropAnchor, avoid: Boolean -> view.avoidKeyboard = avoid }
      Prop("fitToContents") { view: MaterialSheetBackdropAnchor, fit: Boolean -> view.fitToContents = fit }
      Prop("startExpanded") { view: MaterialSheetBackdropAnchor, expanded: Boolean -> view.startExpanded = expanded }
      Prop("didAppear") { view: MaterialSheetBackdropAnchor, appeared: Boolean -> view.didAppear = appeared }
    }

    Constant("inputsAvailable") { true }

    Constant("gaugeAvailable") { true }
    View(GaugeTrackView::class) {
      Name("GaugeTrackView")
      Prop("configuration") { view: GaugeTrackView, config: GaugeConfiguration -> view.configuration = config }
      Prop("controlAccent") { view: GaugeTrackView, color: Int? -> view.accent = color }
      OnViewDidUpdateProps { view: GaugeTrackView -> view.update() }
    }

    View(MaterialInputView::class) {
      Name("MaterialInputView")
      Events("onInputChange", "onInputSize")
      Prop("configuration") { view: MaterialInputView, configuration: InputConfiguration ->
        view.applyConfig(configuration)
      }
    }

    AsyncFunction("alert") { title: String, message: String?, labels: List<String>, cancelIndex: Int, dark: Boolean, actionColor: String?, promise: Promise ->
      showAlert(title, message, labels, cancelIndex, dark, actionColor, null, promise)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("themedAlert") { request: MaterialAlertRequest, promise: Promise ->
      showAlert(request.title, request.message, request.labels, request.cancelIndex, request.dark,
        request.actionColor, request.typography, promise)
    }.runOnQueue(Queues.MAIN)

    OnActivityDestroys {
      bindBlurWindow(null)
      dismiss()
    }
    OnDestroy {
      main.post {
        observingBlur = false
        bindBlurWindow(null)
      }
      dismiss()
    }
  }

  private fun showAlert(title: String, message: String?, labels: List<String>, cancelIndex: Int,
    dark: Boolean, actionColor: String?, typography: DialogTypography?, promise: Promise) {
    val activity = appContext.currentActivity
    if (activity == null || activity.isFinishing || activity.isDestroyed) {
      promise.reject("E_ACTIVITY", "A visible activity is required.", null)
      return
    }
    if (current != null || labels.size !in 1..3) {
      promise.reject("E_ALERT", "A Material alert requires one to three actions and a free window.", null)
      return
    }
    val theme = if (dark) com.google.android.material.R.style.Theme_Material3_Dark_NoActionBar
      else com.google.android.material.R.style.Theme_Material3_Light_NoActionBar
    val builder = MaterialAlertDialogBuilder(ContextThemeWrapper(activity, theme))
      .setTitle(title).setMessage(message)
    val dialog = createMaterialAlert(builder, labels, cancelIndex) { finished, selected ->
      if (current === finished) current = null
      promise.resolve(selected)
    }
    showMaterialAlert(dialog, activity.window.decorView)
    dialog.applyInputTitle(typography?.title)
    dialog.findViewById<TextView>(android.R.id.message)?.let { typography?.body?.applyTo(it) }
    val primary = activity.getColor(if (dark) com.google.android.material.R.color.m3_sys_color_dark_primary
      else com.google.android.material.R.color.m3_sys_color_light_primary)
    val surface = activity.getColor(if (dark) com.google.android.material.R.color.m3_sys_color_dark_surface_container_high
      else com.google.android.material.R.color.m3_sys_color_light_surface_container_high)
    val requested = actionColor?.let { runCatching { Color.parseColor(it) }.getOrNull() }
    val ink = requested?.takeIf { ColorUtils.calculateContrast(it, surface) >= 4.5 } ?: primary
    for (which in listOf(DialogInterface.BUTTON_POSITIVE, DialogInterface.BUTTON_NEGATIVE, DialogInterface.BUTTON_NEUTRAL)) {
      dialog.getButton(which)?.let { button ->
        typography?.label?.applyTo(button)
        button.setTextColor(ink)
      }
    }
    current = dialog
  }

  private fun dismiss() {
    if (Looper.myLooper() == Looper.getMainLooper()) current?.dismiss()
    else Handler(Looper.getMainLooper()).post { current?.dismiss() }
  }
}
