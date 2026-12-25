package ui.thestral.presentation

import android.content.Context
import android.os.Build
import android.text.InputType
import android.text.method.PasswordTransformationMethod
import android.view.Gravity
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.view.inputmethod.BaseInputConnection
import android.view.inputmethod.EditorInfo
import android.widget.LinearLayout
import android.widget.LinearLayout.LayoutParams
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
  @Field var stepContext = ""
  @Field var textEventCount = 0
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

  private val onInputChange by EventDispatcher<Map<String, Any>>()
  private val onInputFocus by EventDispatcher<Map<String, String>>()
  private val onInputBlur by EventDispatcher<Map<String, String>>()
  private val onInputSelection by EventDispatcher<Map<String, Any>>()
  internal val editor = MaterialEditor(this, { onInputChange(it) }, { binding, focused ->
    val event = mapOf("stepContext" to binding)
    if (focused) onInputFocus(event) else onInputBlur(event)
  }, { binding, start, end ->
    onInputSelection(mapOf("stepContext" to binding, "selection" to mapOf("start" to start, "end" to end)))
  })

  fun applyConfig(next: TextFieldConfiguration) {
    editor.applyConfig(next, appContext.currentActivity ?: context)
  }
}

private class ObservedEditText(context: Context) : TextInputEditText(context) {
  var selectionChanged: ((Int, Int) -> Unit)? = null

  override fun createAccessibilityNodeInfo(): AccessibilityNodeInfo {
    val node = super.createAccessibilityNodeInfo()
    // Material's delegate can put the untransformed value back in a password
    // node. Mask it after the delegate runs, keeping the empty field's hint.
    if (transformationMethod is PasswordTransformationMethod && length() > 0) {
      node.text = "•".repeat(length())
    }
    return node
  }

  override fun onSelectionChanged(start: Int, end: Int) {
    super.onSelectionChanged(start, end)
    if (start >= 0 && end >= 0) selectionChanged?.invoke(start, end)
  }
}

/** Owns the field and its edit history across theme changes in the same Expo view. */
internal class MaterialEditor(
  private val container: LinearLayout,
  private val onInputChange: (Map<String, Any>) -> Unit,
  private val onFocus: (String, Boolean) -> Unit,
  private val onSelection: (String, Int, Int) -> Unit
) {
  private var config: TextFieldConfiguration? = null
  private lateinit var editor: ObservedEditText
  private var updating = false
  private var textEventCount = 0
  private var pendingFocus = false

  fun applyConfig(next: TextFieldConfiguration, activity: Context) {
    val previous = config
    val rebound = previous?.stepContext != next.stepContext
    val rebuild = rebound || previous?.dark != next.dark
    val restoreFocus = rebuild && !rebound && editor.hasFocus()
    val previousRange = if (restoreFocus) editor.selectionStart to editor.selectionEnd else null
    val pendingText = if (rebuild && !rebound && next.textEventCount < textEventCount) editor.text.toString() else null
    if (rebound) textEventCount = 0
    if (rebuild || next.disabled) pendingFocus = false
    config = next
    updating = true
    try {
      if (rebuild) {
        container.removeAllViews()
        val themed = next.dark?.let { activity.materialTheme(it) } ?: activity.materialTheme()
        val field = TextInputLayout(themed).apply { isHintEnabled = false }
        editor = ObservedEditText(field.context)
        editor.apply {
          isSingleLine = true
          imeOptions = EditorInfo.IME_ACTION_DONE
          val binding = next.stepContext
          doAfterTextChanged { text ->
            if (!updating && this === editor && isEnabled && config?.readOnly != true) {
              textEventCount++
              onInputChange(mapOf("value" to text.toString(), "stepContext" to binding,
                "textEventCount" to textEventCount))
            }
          }
          setOnFocusChangeListener { _, focused ->
            if (!updating && this === editor) {
              onFocus(binding, focused)
              if (focused && selectionStart >= 0 && selectionEnd >= 0) {
                onSelection(binding, selectionStart, selectionEnd)
              }
            }
          }
          selectionChanged = { start, end ->
            if (!updating && this === editor) onSelection(binding, start, end)
          }
        }
        field.addView(editor, LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT)
        container.addView(field, LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT)
      }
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
      if (rebuild || previous?.readOnly != next.readOnly || editor.inputType != input) {
        editor.inputType = input
        editor.showSoftInputOnFocus = !next.readOnly
        if (next.readOnly) editor.keyListener = null
        editor.setTextIsSelectable(next.readOnly)
        editor.isFocusableInTouchMode = true
        editor.isClickable = true
      }
      // TYPE_CLASS_PHONE has no password variation. Selectability can also
      // replace TextView's transformation, so apply the mask after both.
      if (next.keyboardType == "phone-pad") {
        if (next.secureTextEntry) {
          editor.transformationMethod = PasswordTransformationMethod.getInstance()
        } else if (editor.transformationMethod is PasswordTransformationMethod) {
          editor.transformationMethod = null
        }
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
      val field = container.getChildAt(0) as TextInputLayout
      field.isEnabled = !next.disabled
      editor.isCursorVisible = !next.caretHidden && !next.readOnly
      val floatingLabel = next.floatingLabel?.takeIf { it.isNotBlank() }
      // A floating hint adds intrinsic space above the outline. Center that
      // measured layout in the larger label slot, and restore ordinary top
      // placement when this host is reused for a plain TextInputEditText.
      container.gravity = if (floatingLabel == null) Gravity.TOP else Gravity.CENTER_VERTICAL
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
      val value = pendingText ?: next.value
      if ((rebuild || next.textEventCount >= textEventCount) && !composing() && editor.text.toString() != value) {
        val caret = editor.selectionStart.takeIf { it >= 0 && editor.hasFocus() }
        editor.setText(value)
        editor.setSelection(caret?.coerceAtMost(value.length) ?: value.length)
      }
    } finally {
      updating = false
    }
    if (restoreFocus || (next.autoFocus && (rebound || previous?.autoFocus != true))) {
      val target = editor
      pendingFocus = true
      target.post {
        if (target === editor && pendingFocus) {
          focusEditor(next.stepContext)
          if (previousRange != null) selectEditor(next.stepContext, previousRange.first, previousRange.second)
        }
      }
    }
  }

  private fun composing() = editor.text?.let { BaseInputConnection.getComposingSpanStart(it) >= 0 } == true

  fun focusEditor(binding: String) {
    if (binding != config?.stepContext || !editor.isEnabled) return
    val target = editor
    if (!target.isAttachedToWindow) {
      pendingFocus = true
      target.post {
        if (target === editor && target.isAttachedToWindow && pendingFocus) focusEditor(binding)
      }
      return
    }
    pendingFocus = false
    if (!target.requestFocus() || config?.readOnly == true) return
    // A newly attached editor can take focus before the input method has
    // switched from the previous window to this input connection.
    target.postDelayed({
      if (target === editor && target.isAttachedToWindow && target.hasWindowFocus() &&
          target.hasFocus() && target.isEnabled && config?.readOnly != true) {
        SoftwareKeyboardControllerCompat(target).show()
      }
    }, 120)
  }

  fun blurEditor(binding: String) {
    if (binding != config?.stepContext) return
    pendingFocus = false
    if (editor.hasFocus()) {
      SoftwareKeyboardControllerCompat(editor).hide()
      editor.clearFocus()
    }
  }

  fun selectEditor(binding: String, start: Int, end: Int) {
    if (binding != config?.stepContext || !editor.isEnabled || composing()) return
    val length = editor.length()
    editor.setSelection(start.coerceIn(0, length), end.coerceIn(0, length))
  }
}
