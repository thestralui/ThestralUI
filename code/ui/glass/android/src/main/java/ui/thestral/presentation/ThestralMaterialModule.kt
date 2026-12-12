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
import android.view.inspector.WindowInspector
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.core.graphics.ColorUtils
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class DialogTypography : Record {
  @Field var title: MaterialTypography? = null
  @Field var body: MaterialTypography? = null
  @Field var label: MaterialTypography? = null
}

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

class ThestralMaterialModule : Module() {
  private var current: AlertDialog? = null

  override fun definition() = ModuleDefinition {
    Name("ThestralMaterial")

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

    Constant("sheetBackdropBoundsAvailable") { true }
    View(MaterialSheetBackdropAnchor::class) { Name("MaterialSheetBackdropAnchor") }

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

    OnActivityDestroys { dismiss() }
    OnDestroy { dismiss() }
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
    val positiveIndex = labels.indices.lastOrNull { it != cancelIndex } ?: cancelIndex
    val negativeIndex = if (cancelIndex >= 0) cancelIndex else labels.indices.lastOrNull { it != positiveIndex }
    var selected: Int? = null
    labels.forEachIndexed { index, label ->
      val select = DialogInterface.OnClickListener { _, _ -> selected = index }
      when (index) {
        positiveIndex -> builder.setPositiveButton(label, select)
        negativeIndex -> builder.setNegativeButton(label, select)
        else -> builder.setNeutralButton(label, select)
      }
    }
    val dialog = builder.create()
    dialog.setOnDismissListener {
      if (current === dialog) current = null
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
