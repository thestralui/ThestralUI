package ui.thestral.presentation

import android.app.Activity
import android.app.Dialog
import android.content.DialogInterface
import android.text.InputType
import android.view.ContextThemeWrapper
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowManager
import android.view.inputmethod.EditorInfo
import android.widget.ArrayAdapter
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.google.android.material.R as M
import com.google.android.material.bottomsheet.BottomSheetDialog
import com.google.android.material.bottomsheet.BottomSheetDragHandleView
import com.google.android.material.color.MaterialColors
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.textfield.TextInputEditText
import com.google.android.material.textfield.TextInputLayout
import com.google.android.material.textview.MaterialTextView
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import kotlin.math.roundToInt
import ui.thestral.presentation.PlatformLayout.zero

@OptimizedRecord
class DialogAction : Record {
  @Field var id = ""
  @Field var title = ""
  @Field var role: String? = null
  @Field var disabled = false
}

@OptimizedRecord
class DialogField : Record {
  @Field var id = ""
  @Field var label: String? = null
  @Field var placeholder: String? = null
  @Field var value: String? = null
  @Field var secure = false
}

@OptimizedRecord
class MaterialDialogRequest : Record {
  @Field var id: String? = null
  @Field var title = ""
  @Field var message: String? = null
  @Field var cancelable = true
  @Field var actions: List<DialogAction> = emptyList()
  @Field var fields: List<DialogField> = emptyList()
}

internal class MaterialDialogSession(val window: Dialog, private val id: String? = null) {
  fun dismissAlert(request: String) {
    // Dialog.dismiss() posts the same one-shot onDismiss listener as Back.
    // No choice has been made, so the pending action resolves to null.
    if (id == request && window.isShowing) window.dismiss()
  }

  companion object {
    fun present(
      activity: Activity, request: MaterialDialogRequest, sheet: Boolean, dark: Boolean,
      finish: (Dialog, String?, Map<String, String>) -> Unit
    ) = MaterialDialogSession(
      presentMaterialDialog(activity, request, sheet, dark, finish),
      if (sheet) null else request.id
    )
  }
}

internal fun presentMaterialDialog(
  activity: Activity, request: MaterialDialogRequest, sheet: Boolean, dark: Boolean,
  finish: (Dialog, String?, Map<String, String>) -> Unit
): Dialog {
  val context = activity.materialTheme(dark)
  fun dp(size: Int) = (size * context.resources.displayMetrics.density).roundToInt()
  val inset = dp(PlatformLayout.dialogInset)
  val body = LinearLayout(context).apply {
    orientation = LinearLayout.VERTICAL
    gravity = Gravity.CENTER_HORIZONTAL
  }
  fun append(view: View, top: Int = zero, height: Int = WRAP_CONTENT) {
    body.addView(view, LinearLayout.LayoutParams(MATCH_PARENT, height).apply { topMargin = dp(top) })
  }
  fun styleAction(button: TextView, action: DialogAction) {
    button.isEnabled = !action.disabled
    // A sheet uses list rows. Alert buttons keep the Material dialog palette.
    if (sheet && action.role == "destructive") {
      button.setTextColor(MaterialColors.getColor(button, androidx.appcompat.R.attr.colorError))
    }
  }
  val editors = linkedMapOf<String, TextInputEditText>()
  fun fields() {
    for (field in request.fields) {
      val layout = TextInputLayout(context)
      val editor = TextInputEditText(layout.context).apply {
        isSingleLine = true
        inputType = InputType.TYPE_CLASS_TEXT or if (field.secure) InputType.TYPE_TEXT_VARIATION_PASSWORD
          else InputType.TYPE_TEXT_FLAG_CAP_SENTENCES or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
        imeOptions = if (field === request.fields.last()) EditorInfo.IME_ACTION_DONE else EditorInfo.IME_ACTION_NEXT
        contentDescription = field.label
        setText(field.value)
        setSelection(text?.length ?: 0)
      }
      editors[field.id] = editor
      layout.addView(editor, MATCH_PARENT, WRAP_CONTENT)
      layout.hint = field.placeholder ?: field.label
      append(layout, PlatformLayout.dialogContentGap)
    }
  }
  fun values() = editors.mapValues { it.value.text.toString() }
  val dialog = if (sheet) {
    val panel = BottomSheetDialog(context)
    body.setPadding(inset, zero, inset, dp(PlatformLayout.actionSheetBottomInset))
    body.addView(BottomSheetDragHandleView(context))
    append(MaterialTextView(context).apply { text = request.title; textSize = PlatformLayout.titleLargeSize.toFloat() })
    request.message?.let { message ->
      append(MaterialTextView(context).apply { text = message; textSize = PlatformLayout.bodyMediumSize.toFloat() }, PlatformLayout.dialogSubtitleGap)
    }
    fields()
    var chosen: String? = null
    request.actions.forEachIndexed { i, action ->
      val row = LayoutInflater.from(context).inflate(android.R.layout.simple_list_item_1, body, false) as TextView
      row.text = action.title
      row.setPaddingRelative(zero, zero, zero, zero)
      row.setOnClickListener {
        if (it.isEnabled && panel.isShowing && chosen == null) {
          chosen = action.id
          panel.dismiss()
        }
      }
      styleAction(row, action)
      append(row, if (i == 0) PlatformLayout.dialogContentGap else zero, dp(PlatformLayout.actionSheetRowHeight))
    }
    panel.setContentView(ScrollView(context).apply { addView(body, MATCH_PARENT, WRAP_CONTENT) })
    panel.setOnDismissListener { finish(panel, chosen, values()) }
    panel.show()
    panel
  } else if (request.actions.size > 3) {
    val builder = MaterialAlertDialogBuilder(context).setTitle(request.title).setCancelable(request.cancelable)
    if (request.message != null || request.fields.isNotEmpty()) {
      body.setPadding(inset, zero, inset, zero)
      request.message?.let { message ->
        append(MaterialTextView(context).apply {
          text = message
          setTextAppearance(M.style.TextAppearance_Material3_BodyMedium)
        }, PlatformLayout.dialogSubtitleGap)
      }
      fields()
      builder.setView(ScrollView(context).apply { addView(body, MATCH_PARENT, WRAP_CONTENT) })
    }
    val choices = object : ArrayAdapter<String>(builder.context, M.layout.mtrl_alert_select_dialog_item,
      android.R.id.text1, request.actions.map { it.title }) {
      override fun areAllItemsEnabled() = request.actions.none { it.disabled }
      override fun isEnabled(position: Int) = request.actions.getOrNull(position)?.disabled == false
      override fun getView(position: Int, convertView: View?, parent: ViewGroup): View =
        super.getView(position, convertView, parent).also { it.isEnabled = isEnabled(position) }
    }
    var selection: String? = null
    val alert = builder.setAdapter(choices, null).create()
    alert.setOnDismissListener { finish(alert, selection, values()) }
    showMaterialAlert(alert, activity.window.decorView)
    alert.listView.setOnItemClickListener { _, _, index, _ ->
      if (selection == null && alert.isShowing && choices.isEnabled(index)) {
        selection = request.actions[index].id
        alert.dismiss()
      }
    }
    alert
  } else {
    val builder = MaterialAlertDialogBuilder(context).setTitle(request.title).setMessage(request.message)
      .setCancelable(request.cancelable)
    if (request.fields.isNotEmpty()) {
      body.setPadding(inset, zero, inset, zero)
      fields()
      builder.setView(ScrollView(context).apply { addView(body, MATCH_PARENT, WRAP_CONTENT) })
    }
    val cancel = request.actions.indexOfFirst { it.role == "cancel" }
    val alert = createMaterialAlert(builder, request.actions.map { it.title }, cancel) { window, index ->
      finish(window, index?.let { request.actions[it].id }, values())
    }
    request.actions.forEachIndexed { i, action -> styleAction(alert.getButton(alertButton(request.actions.size, cancel, i)), action) }
    showMaterialAlert(alert, activity.window.decorView)
    alert
  }
  editors.values.firstOrNull()?.let { first ->
    val window = dialog.window ?: return@let
    window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE or
      WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING)
    first.requestFocus()
    first.post {
      if (dialog.isShowing && first.hasFocus()) WindowInsetsControllerCompat(window, first).show(WindowInsetsCompat.Type.ime())
    }
  }
  return dialog
}

internal fun alertButton(count: Int, cancelIndex: Int, index: Int): Int {
  val positive = (0 until count).lastOrNull { it != cancelIndex } ?: cancelIndex
  val negative = if (cancelIndex >= 0) cancelIndex else (0 until count).lastOrNull { it != positive }
  return when (index) {
    positive -> DialogInterface.BUTTON_POSITIVE
    negative -> DialogInterface.BUTTON_NEGATIVE
    else -> DialogInterface.BUTTON_NEUTRAL
  }
}
