package ui.thestral.presentation

import android.content.Context
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.os.Build
import android.view.inputmethod.EditorInfo
import androidx.core.view.SoftwareKeyboardControllerCompat
import androidx.core.widget.doAfterTextChanged
import com.google.android.material.textfield.TextInputEditText
import com.google.android.material.textfield.TextInputLayout
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

@OptimizedRecord
class TextFieldConfiguration : Record {
  @Field var value = ""
  @Field var placeholder: String? = null
  @Field var floatingLabel: String? = null
  @Field var label: String? = null
  @Field var disabled = false
  @Field var autoFocus = false
  @Field var secureTextEntry = false
  @Field var caretHidden = false
  @Field var autoCorrect = true
  @Field var dark: Boolean? = null
  @Field var keyboardType: String? = null
  @Field var readOnly = false
  @Field var autoComplete: String? = null
}

class MaterialTextFieldView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  init { alignMaterialFrame() }

  override val shouldUseAndroidLayout = true

  private val onInputChange by EventDispatcher<Map<String, String>>()
  private var config: TextFieldConfiguration? = null
  private lateinit var editor: TextInputEditText
  private var updating = false

  fun applyConfig(next: TextFieldConfiguration) {
    val previous = config
    config = next
    val restoreFocus = previous != null && editor.hasFocus()
    if (previous == null || previous.dark != next.dark) {
      removeAllViews()
      val activity = appContext.currentActivity ?: context
      val themed = next.dark?.let { activity.materialTheme(it) } ?: activity.materialTheme()
      val field = TextInputLayout(themed).apply { isHintEnabled = false }
      editor = TextInputEditText(field.context).apply {
        isSingleLine = true
        imeOptions = EditorInfo.IME_ACTION_DONE
        doAfterTextChanged { text ->
          if (!updating && this === editor && isEnabled && config?.readOnly != true) onInputChange(mapOf("value" to text.toString()))
        }
      }
      field.addView(editor, LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT)
      addView(field, LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT)
    }
    updating = true
    try {
      val input = when (next.keyboardType) {
        "decimal-pad", "numeric", "number-pad" -> InputType.TYPE_CLASS_NUMBER or when {
          next.secureTextEntry -> InputType.TYPE_NUMBER_VARIATION_PASSWORD
          next.keyboardType == "number-pad" -> 0
          else -> InputType.TYPE_NUMBER_FLAG_DECIMAL
        }
        "phone-pad" -> InputType.TYPE_CLASS_PHONE
        else -> InputType.TYPE_CLASS_TEXT or when {
          next.secureTextEntry -> InputType.TYPE_TEXT_VARIATION_PASSWORD
          next.keyboardType == "email-address" -> InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS
          next.keyboardType == "url" -> InputType.TYPE_TEXT_VARIATION_URI
          else -> InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
        } or (if (!next.autoCorrect) InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS else 0)
      }
      if (previous == null || previous.readOnly != next.readOnly || editor.inputType != input) {
        editor.inputType = input
        editor.showSoftInputOnFocus = !next.readOnly
        if (next.readOnly) editor.keyListener = null
        editor.setTextIsSelectable(next.readOnly)
        editor.isFocusableInTouchMode = true
        editor.isClickable = true
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val hint = when (val complete = next.autoComplete) {
          "off", "none" -> null
          "email" -> View.AUTOFILL_HINT_EMAIL_ADDRESS
          "tel", "tel-national", "phone" -> View.AUTOFILL_HINT_PHONE
          "current-password", "password", "password-current" -> View.AUTOFILL_HINT_PASSWORD
          "new-password", "password-new" -> "newPassword"
          "one-time-code", "sms-otp" -> "smsOTPCode"
          "username-new" -> "newUsername"
          null -> if (next.secureTextEntry) View.AUTOFILL_HINT_PASSWORD else null
          else -> complete
        }
        editor.importantForAutofill = when {
          next.readOnly || next.autoComplete == "off" || next.autoComplete == "none" -> View.IMPORTANT_FOR_AUTOFILL_NO
          hint == null -> View.IMPORTANT_FOR_AUTOFILL_AUTO
          else -> View.IMPORTANT_FOR_AUTOFILL_YES
        }
        editor.setAutofillHints(*listOfNotNull(hint).toTypedArray())
      }
      val field = getChildAt(0) as TextInputLayout
      field.isEnabled = !next.disabled
      editor.isCursorVisible = !next.caretHidden && !next.readOnly
      val floatingLabel = next.floatingLabel?.takeIf { it.isNotBlank() }
      // A floating hint adds intrinsic space above the outline. Center that
      // measured layout in the larger label slot, and restore ordinary top
      // placement when this host is reused for a plain TextInputEditText.
      gravity = if (floatingLabel == null) Gravity.TOP else Gravity.CENTER_VERTICAL
      if (floatingLabel == null) {
        if (field.isHintEnabled) {
          field.isHintEnabled = false
          field.placeholderText = null
        }
        editor.hint = next.placeholder
      } else {
        editor.hint = null
        field.isHintEnabled = true
        field.hint = floatingLabel
        field.placeholderText = next.placeholder
      }
      editor.contentDescription = next.label
      if (editor.text.toString() != next.value) {
        val caret = editor.selectionStart.takeIf { it >= 0 && editor.hasFocus() }
        editor.setText(next.value)
        editor.setSelection(caret?.coerceAtMost(next.value.length) ?: next.value.length)
      }
    } finally {
      updating = false
    }
    if ((restoreFocus && previous?.dark != next.dark) || (next.autoFocus && previous?.autoFocus != true)) {
      val target = editor
      target.post {
        if (target !== editor || !target.isAttachedToWindow || config?.readOnly == true || !target.isEnabled || !target.requestFocus()) return@post
        // A newly attached editor can take focus before the input method
        // has switched from the previous window to this input connection.
        target.postDelayed({
          if (target === editor && target.isAttachedToWindow && target.hasWindowFocus() && target.hasFocus() && target.isEnabled)
            SoftwareKeyboardControllerCompat(target).show()
        }, 120)
      }
    }
  }
}
