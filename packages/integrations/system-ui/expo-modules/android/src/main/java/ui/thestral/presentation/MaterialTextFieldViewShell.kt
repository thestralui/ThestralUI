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
import android.view.inputmethod.InputConnection
import android.view.inputmethod.InputConnectionWrapper
import android.view.inputmethod.TextAttribute
import androidx.annotation.RequiresApi
import com.google.android.material.R as M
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
  @Field var testID: String? = null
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
  @Field var selectTextOnFocus = false
  @Field var disableFullscreenUI = false
  @Field var showSoftInputOnFocus = true
  @Field var autoComplete: String? = null
}

class MaterialTextFieldView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  init { alignMaterialFrame() }

  override val shouldUseAndroidLayout = true

  private val onInputChange by EventDispatcher<Map<String, Any>>()
  private val onInputFocus by EventDispatcher<Map<String, String>>()
  private val onInputBlur by EventDispatcher<Map<String, String>>()
  private val onInputEdit by EventDispatcher<Map<String, Any>>()
  private val onInputSelection by EventDispatcher<Map<String, Any>>()
  internal val editor = MaterialEditor(this, { onInputChange(it) }, { binding, focused ->
    val event = mapOf("stepContext" to binding)
    if (focused) onInputFocus(event) else onInputBlur(event)
  }, { binding, start, end ->
    onInputSelection(mapOf("stepContext" to binding, "selection" to mapOf("start" to start, "end" to end)))
  }, { onInputEdit(it) })

  fun applyConfig(next: TextFieldConfiguration) {
    editor.applyConfig(next, appContext.currentActivity ?: context)
  }
}

private class ObservedEditText(context: Context) : TextInputEditText(context) {
  // Match React Native's test ID on the editable view itself.
  fun setTestID(identifier: String?) {
    tag = identifier
    setTag(com.facebook.react.R.id.react_test_id, identifier)
  }

  var selectionChanged: ((Int, Int) -> Unit)? = null
  var proposed: ((Int, Int, String) -> Unit)? = null
  var compositionChanged: (() -> Unit)? = null
  var detached: (() -> Unit)? = null

  override fun onDetachedFromWindow() {
    detached?.invoke()
    super.onDetachedFromWindow()
  }

  override fun onCreateInputConnection(outAttrs: EditorInfo): InputConnection? {
    val connection = super.onCreateInputConnection(outAttrs) ?: return null
    return object : InputConnectionWrapper(connection, false) {
      private fun replace(text: CharSequence?, apply: () -> Boolean): Boolean {
        val value = editableText
        val start = BaseInputConnection.getComposingSpanStart(value)
        val end = BaseInputConnection.getComposingSpanEnd(value)
        val first = if (start >= 0) start else selectionStart
        val last = if (end >= 0) end else selectionEnd
        proposed?.invoke(minOf(first, last), maxOf(first, last), text?.toString().orEmpty())
        return apply().also { compositionChanged?.invoke() }
      }

      override fun setComposingText(text: CharSequence?, newCursorPosition: Int) =
        replace(text) { super.setComposingText(text, newCursorPosition) }

      override fun commitText(text: CharSequence?, newCursorPosition: Int) =
        replace(text) { super.commitText(text, newCursorPosition) }

      @RequiresApi(33)
      override fun setComposingText(text: CharSequence, newCursorPosition: Int, textAttribute: TextAttribute?) =
        replace(text) { super.setComposingText(text, newCursorPosition, textAttribute) }

      @RequiresApi(33)
      override fun commitText(text: CharSequence, newCursorPosition: Int, textAttribute: TextAttribute?) =
        replace(text) { super.commitText(text, newCursorPosition, textAttribute) }

      override fun setComposingRegion(start: Int, end: Int) =
        super.setComposingRegion(start, end).also { compositionChanged?.invoke() }

      @RequiresApi(33)
      override fun setComposingRegion(start: Int, end: Int, textAttribute: TextAttribute?) =
        super.setComposingRegion(start, end, textAttribute).also { compositionChanged?.invoke() }

      override fun finishComposingText() = super.finishComposingText().also { compositionChanged?.invoke() }

      override fun deleteSurroundingText(beforeLength: Int, afterLength: Int): Boolean {
        val left = minOf(selectionStart, selectionEnd)
        val right = maxOf(selectionStart, selectionEnd)
        if (beforeLength > 0) proposed?.invoke((left - beforeLength).coerceAtLeast(0), left, "")
        if (afterLength > 0) proposed?.invoke(right, right + minOf(afterLength, length() - right), "")
        return super.deleteSurroundingText(beforeLength, afterLength).also { compositionChanged?.invoke() }
      }
    }
  }

  override fun createAccessibilityNodeInfo(): AccessibilityNodeInfo {
    val node = super.createAccessibilityNodeInfo()
    node.viewIdResourceName = getTag(com.facebook.react.R.id.react_test_id) as? String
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
  private val onSelection: (String, Int, Int) -> Unit,
  private val onEdit: (Map<String, Any>) -> Unit = {},
  private val showKeyboard: (View) -> Unit = { SoftwareKeyboardControllerCompat(it).show() }
) {
  private var config: TextFieldConfiguration? = null
  private lateinit var editor: ObservedEditText
  private var updating = false
  private var textEventCount = 0
  private var pendingFocus = false
  private var keyboardRequest: Runnable? = null
  private var pendingValue: String? = null
  private var marked: Triple<Int, Int, String>? = null

  fun applyConfig(next: TextFieldConfiguration, activity: Context) {
    val previous = config
    val rebound = previous?.stepContext != next.stepContext
    if (rebound || next.disabled || next.readOnly || !next.showSoftInputOnFocus) cancelKeyboard()
    if (rebound || next.disabled || previous?.autoFocus == true && !next.autoFocus) pendingFocus = false
    config = next
    updating = true
    try {
      if (rebound) {
        textEventCount = 0
        pendingValue = null
        marked = null
        if (::editor.isInitialized) editor.setTestID(null)
        container.removeAllViews()
        val themed = next.dark?.let { activity.materialTheme(it) } ?: activity.materialTheme()
        val field = TextInputLayout(themed).apply { isHintEnabled = false }
        editor = ObservedEditText(field.context)
        editor.apply {
          isSingleLine = true
          imeOptions = EditorInfo.IME_ACTION_DONE
          val binding = next.stepContext
          detached = { if (this === editor) cancelKeyboard() }
          proposed = { start, end, data ->
            if (this === editor && start >= 0) editEvent("beforeinput", start, end, data)
          }
          compositionChanged = { if (this === editor) updateComposition() }
          doAfterTextChanged { text ->
            if (!updating && this === editor && isEnabled && config?.readOnly != true) {
              textEventCount++
              onInputChange(mapOf("value" to text.toString(), "stepContext" to binding,
                "textEventCount" to textEventCount))
            }
          }
          setOnFocusChangeListener { _, focused ->
            if (!updating && this === editor) {
              if (!focused) cancelKeyboard()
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
      editor.setTestID(next.testID)
      val input = when (next.keyboardType) {
        "decimal-pad", "numeric", "number-pad" -> InputType.TYPE_CLASS_NUMBER or
          (if (next.keyboardType == "number-pad") 0 else InputType.TYPE_NUMBER_FLAG_DECIMAL) or
          (if (next.secureTextEntry) InputType.TYPE_NUMBER_VARIATION_PASSWORD else 0)
        "phone-pad" -> InputType.TYPE_CLASS_PHONE
        else -> InputType.TYPE_CLASS_TEXT or when {
          next.secureTextEntry -> InputType.TYPE_TEXT_VARIATION_PASSWORD
          next.keyboardType == "visible-password" -> InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
          next.keyboardType == "email-address" -> InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS
          next.keyboardType == "url" -> InputType.TYPE_TEXT_VARIATION_URI
          else -> InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
        } or (if (!next.autoCorrect) InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS else 0)
      }
      if (rebound || previous?.readOnly != next.readOnly || previous.keyboardType != next.keyboardType ||
          previous.autoCorrect != next.autoCorrect || previous.secureTextEntry != next.secureTextEntry) {
        editor.inputType = input
        if (next.readOnly) editor.keyListener = null
        editor.setTextIsSelectable(next.readOnly)
        editor.isFocusableInTouchMode = true
        editor.isClickable = true
      }
      val options = if (next.disableFullscreenUI) editor.imeOptions or EditorInfo.IME_FLAG_NO_FULLSCREEN
        else editor.imeOptions and EditorInfo.IME_FLAG_NO_FULLSCREEN.inv()
      if (editor.imeOptions != options) editor.imeOptions = options
      editor.showSoftInputOnFocus = next.showSoftInputOnFocus && !next.readOnly && !next.disabled
      if (rebound || previous?.selectTextOnFocus != next.selectTextOnFocus || previous.readOnly != next.readOnly) {
        editor.setSelectAllOnFocus(next.selectTextOnFocus)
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
      if (!rebound && previous?.dark != next.dark) {
        val themed = next.dark?.let { activity.materialTheme(it) } ?: activity.materialTheme()
        updatePalette(field, themed)
      }
      field.isEnabled = !next.disabled
      editor.isCursorVisible = !next.caretHidden && !next.readOnly
      val floatingLabel = next.floatingLabel?.takeIf { it.isNotBlank() }
      // A floating hint adds intrinsic space above the outline. Center that
      // measured layout in the larger label slot, and restore ordinary top
      // placement when this host is reused for a plain TextInputEditText.
      container.gravity = if (floatingLabel == null) Gravity.TOP else Gravity.CENTER_VERTICAL
      val height = if (floatingLabel == null) LayoutParams.MATCH_PARENT else LayoutParams.WRAP_CONTENT
      // TextInputLayout wraps the editor in its own FrameLayout.
      for (view in listOf(field, editor.parent as View, editor)) {
        if (view.layoutParams.height != height) {
          view.layoutParams = view.layoutParams.apply { this.height = height }
        }
      }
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
      if (next.textEventCount >= textEventCount) {
        pendingValue = next.value.takeIf { editor.text.toString() != it }
        if (!composing()) reconcile()
      }
    } finally {
      updating = false
    }
    if (!next.disabled && next.autoFocus && (rebound || previous?.autoFocus != true)) {
      val target = editor
      pendingFocus = true
      target.post {
        if (target === editor && pendingFocus) focusEditor(next.stepContext)
      }
    }
  }

  private fun updatePalette(field: TextInputLayout, themed: Context) {
    // Resolve the same styled attributes the Material constructors use.
    // Keep the live hierarchy and its InputConnection attached throughout.
    val colors = themed.obtainStyledAttributes(null,
      intArrayOf(M.attr.boxStrokeColor, M.attr.boxBackgroundColor, android.R.attr.textColorHint,
        M.attr.hintTextColor, M.attr.cursorColor, M.attr.placeholderTextColor),
      M.attr.textInputStyle, M.style.Widget_MaterialComponents_TextInputLayout_FilledBox)
    try {
      colors.getColorStateList(0)?.let { field.setBoxStrokeColorStateList(it) }
      colors.getColorStateList(1)?.let { field.setBoxBackgroundColorStateList(it) }
      colors.getColorStateList(2)?.let { field.defaultHintTextColor = it }
      colors.getColorStateList(3)?.let { field.hintTextColor = it }
      colors.getColorStateList(4)?.let { field.cursorColor = it }
      colors.getColorStateList(5)?.let { field.placeholderTextColor = it }
    } finally {
      colors.recycle()
    }
    val text = TextInputEditText(themed)
    editor.setTextColor(text.textColors)
    editor.setHintTextColor(text.hintTextColors)
    editor.highlightColor = text.highlightColor
  }

  private fun editEvent(type: String, start: Int, end: Int, data: String) {
    val current = config ?: return
    if (updating || current.readOnly || current.disabled) return
    onEdit(mapOf("stepContext" to current.stepContext, "type" to type, "data" to data,
      "range" to mapOf("start" to start, "end" to end)))
  }

  private fun updateComposition() {
    if (updating) return
    val text = editor.editableText
    val start = BaseInputConnection.getComposingSpanStart(text)
    val end = BaseInputConnection.getComposingSpanEnd(text)
    val previous = marked
    if (start >= 0 && end >= start) {
      val data = text.subSequence(start, end).toString()
      val next = Triple(start, end, data)
      if (previous == next) return
      marked = next
      if (previous == null) editEvent("compositionstart", start, end, data)
      editEvent("compositionupdate", start, end, data)
    } else {
      marked = null
      if (previous != null) editEvent("compositionend", previous.first, previous.second, previous.third)
      reconcile()
    }
  }

  private fun reconcile() {
    val value = pendingValue ?: return
    pendingValue = null
    if (editor.text.toString() == value) return
    val start = editor.selectionStart
    val end = editor.selectionEnd
    val restore = editor.hasFocus() && start >= 0 && end >= 0
    val wasUpdating = updating
    updating = true
    try {
      editor.setText(value)
      if (restore) editor.setSelection(start.coerceAtMost(value.length), end.coerceAtMost(value.length))
      else editor.setSelection(value.length)
    } finally {
      updating = wasUpdating
    }
  }

  private fun cancelKeyboard() {
    keyboardRequest?.let { editor.removeCallbacks(it) }
    keyboardRequest = null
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
    cancelKeyboard()
    if (!target.requestFocus() || !target.showSoftInputOnFocus) return
    // A newly attached editor can take focus before the input method has
    // switched from the previous window to this input connection.
    keyboardRequest = Runnable {
      keyboardRequest = null
      if (target === editor && target.isAttachedToWindow && target.hasWindowFocus() &&
          target.hasFocus() && target.isEnabled && config?.readOnly == false &&
          config?.showSoftInputOnFocus == true && target.showSoftInputOnFocus) {
        showKeyboard(target)
      }
    }.also { target.postDelayed(it, 120) }
  }

  fun blurEditor(binding: String) {
    if (binding != config?.stepContext) return
    pendingFocus = false
    cancelKeyboard()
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
