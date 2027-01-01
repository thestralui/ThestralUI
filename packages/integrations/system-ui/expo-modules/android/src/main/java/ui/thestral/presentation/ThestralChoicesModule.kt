package ui.thestral.presentation

import android.content.Context
import android.text.InputType
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.BaseInputConnection
import android.view.inputmethod.CompletionInfo
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputConnection
import android.view.inputmethod.InputConnectionWrapper
import android.widget.AdapterView
import android.widget.BaseAdapter
import android.widget.Filter
import android.widget.Filterable
import android.widget.ListView
import android.widget.TextView
import androidx.core.view.SoftwareKeyboardControllerCompat
import androidx.core.widget.doAfterTextChanged
import com.google.android.material.R as M
import com.google.android.material.color.MaterialColors
import com.google.android.material.textfield.MaterialAutoCompleteTextView
import com.google.android.material.textfield.TextInputLayout
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import java.lang.ref.WeakReference

@OptimizedRecord
class ChoiceSnapshot : Record {
  @Field var revision = 0
  @Field var textEventCount = 0
  @Field var options: List<InputChoice> = emptyList()
  @Field var query = ""
  @Field var displayText = ""
  @Field var expanded = false
  @Field var enabled = true
  @Field var readOnly = false
  @Field var hint = ""
  @Field var label = ""
  @Field var testID: String? = null
  @Field var direction = "ltr"
  @Field var autoFocus = false
  @Field var dark = false
}

class ThestralChoicesModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ThestralChoices")
    View(MaterialChoicesView::class) {
      Events("onChoice", "onEmptyBackspace")
      Prop("configuration") { view: MaterialChoicesView, next: ChoiceSnapshot -> view.editor.applySnapshot(next) }
      AsyncFunction("focus") { view: MaterialChoicesView -> view.editor.focusEditor() }
      AsyncFunction("blur") { view: MaterialChoicesView -> view.editor.clearFocus() }
    }
  }
}

class MaterialChoicesView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true
  private val onChoice by EventDispatcher<Map<String, Any?>>()
  private val onEmptyBackspace by EventDispatcher<Map<String, Int>>()
  private val field = TextInputLayout((appContext.currentActivity ?: context).materialTheme())
  internal val editor = ChoiceEditor(field.context, { onChoice(it) }, { onEmptyBackspace(mapOf("revision" to it)) })

  init {
    alignMaterialFrame()
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
    field.isHintEnabled = false
    field.addView(editor, LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    addView(field, LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
  }
}

private class ChoiceRow(context: Context) : TextView(context) {
  var choice: InputChoice? = null
  val disabledAlpha = context.obtainStyledAttributes(intArrayOf(android.R.attr.disabledAlpha)).let {
    try { it.getFloat(0, 1f) } finally { it.recycle() }
  }
}

private class ChoiceRows(private val nearEnd: (ChoiceSnapshot) -> Unit) : BaseAdapter(), Filterable {
  @Volatile var snapshot = ChoiceSnapshot()
  private var popup: WeakReference<ListView>? = null

  fun enterKeyboardMode() {
    // The popup has its own window. Focusing just the editor can leave the
    // list in touch mode, where setSelection only saves a future position.
    popup?.get()?.takeIf { it.isShown && it.isInTouchMode }?.requestFocusFromTouch()
  }

  override fun getCount() = snapshot.options.size
  override fun getItem(index: Int) = snapshot.options[index]
  // An IME may return a completion after the same position has been rebound.
  override fun getItemId(index: Int) = (snapshot.revision.toLong() shl 32) or index.toLong()
  override fun areAllItemsEnabled() = false
  override fun isEnabled(index: Int) =
    snapshot.enabled && !snapshot.readOnly && snapshot.options.getOrNull(index)?.disabled == false

  // JS supplies the filtered sequence. A late platform filter must never
  // replace the accepted snapshot or ask for another page of an old query.
  private val unchanged = object : Filter() {
    override fun performFiltering(constraint: CharSequence?) = FilterResults().apply {
      val current = snapshot
      values = current
      count = current.options.size
    }

    override fun publishResults(constraint: CharSequence?, results: FilterResults) {
      if (results.values === snapshot) notifyDataSetChanged()
    }
  }
  override fun getFilter(): Filter = unchanged

  override fun getView(index: Int, recycled: View?, parent: ViewGroup): View {
    if (parent is ListView && popup?.get() !== parent) popup = WeakReference(parent)
    val source = snapshot
    val item = getItem(index)
    val row = recycled as? ChoiceRow ?: ChoiceRow(parent.context).apply {
      val dp = resources.displayMetrics.density
      minimumHeight = (PlatformLayout.minimumHitTarget * dp).toInt()
      val inset = (PlatformLayout.listItemInset * dp).toInt()
      val gap = (PlatformLayout.pickerGap * dp).toInt()
      setPaddingRelative(inset, gap, inset, gap)
      gravity = Gravity.CENTER_VERTICAL or Gravity.START
      setTextAppearance(M.style.TextAppearance_Material3_BodyLarge)
    }
    val theme = parent.context.materialTheme(source.dark)
    row.choice = item
    row.tag = item.testID
    row.inputIdentifier(item.testID)
    row.setTag(com.facebook.react.R.id.react_test_id, item.testID)
    row.layoutDirection = if (source.direction == "rtl") View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
    row.text = item.label
    row.isEnabled = isEnabled(index)
    row.alpha = if (row.isEnabled) 1f else row.disabledAlpha
    row.setTextColor(MaterialColors.getColor(theme, M.attr.colorOnSurface, "Combobox"))
    if (parent is ListView && index >= count - 5) {
      row.post {
        if (snapshot === source && row.choice === item && row.isShown &&
            parent.lastVisiblePosition >= source.options.size - 5) nearEnd(source)
      }
    }
    return row
  }
}

internal class ChoiceEditor(
  context: Context,
  private val send: (Map<String, Any?>) -> Unit,
  private val backspace: (Int) -> Unit,
) : MaterialAutoCompleteTextView(context) {
  private var updating = false
  private var picking = false
  private var composing = false
  private var edits = 0
  private var reached = false
  private var pendingFocus = false
  private var pendingOpen: Boolean? = null
  private var modalLostFocus = false
  private var active: String? = null
  private val rows = ChoiceRows { snapshot ->
    if (!reached && snapshot.expanded && isAttachedToWindow) {
      reached = true
      event("endReached", "loaded" to snapshot.options.size)
    }
  }
  private val config get() = rows.snapshot
  private val open get() = isEnabled && config.expanded && config.options.isNotEmpty()
  private val editable get() = isEnabled && !config.readOnly && isAttachedToWindow
  private val present = Runnable {
    if (open && isAttachedToWindow && hasFocus() && !picking) {
      showDropDown()
      active?.let { key ->
        val retained = config.options.indexOfFirst { it.value == key && !it.disabled }
        if (retained < 0) highlight(-1) else if (retained != listSelection) listSelection = retained
      }
    }
  }

  private fun event(kind: String, vararg fields: Pair<String, Any?>) {
    if (!updating && isAttachedToWindow) send(mapOf("kind" to kind, "revision" to config.revision, *fields))
  }

  private fun requestOpen(next: Boolean) {
    if (updating || picking || !isAttachedToWindow || pendingOpen == next || config.expanded == next) return
    pendingOpen = next
    event("open", "open" to next)
  }

  private fun highlight(index: Int) {
    val value = config.options.getOrNull(index)?.takeUnless { it.disabled }?.value
    if (open && value != active) {
      active = value
      event("active", "value" to value)
    }
  }

  init {
    setSingleLine()
    imeOptions = EditorInfo.IME_ACTION_SEARCH
    setAdapter(rows)
    doAfterTextChanged {
      if (updating || isPerformingCompletion || !editable) return@doAfterTextChanged
      composing = BaseInputConnection.getComposingSpanStart(editableText) >= 0
      if (!composing) query()
    }
    setOnClickListener { requestOpen(true) }
    setOnFocusChangeListener { _, focused ->
      event("focus", "focused" to focused)
      requestOpen(focused)
    }
    setOnItemClickListener { _, view, index, id ->
      // A recycled view from the preceding page must not select by position.
      val option = config.options.getOrNull(index)
      if (id == rows.getItemId(index) && (view == null || (view as? ChoiceRow)?.choice === option)) pick(index)
    }
    onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
      override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
        val option = config.options.getOrNull(position) ?: return
        if (view == null || (view as? ChoiceRow)?.choice === option) highlight(position)
      }
      override fun onNothingSelected(parent: AdapterView<*>?) = highlight(-1)
    }
    setOnEditorActionListener { _, action, _ ->
      if (action != EditorInfo.IME_ACTION_SEARCH || !open || composing) false
      else pick(if (listSelection >= 0) listSelection else config.options.indexOfFirst { !it.disabled })
    }
    setOnDismissListener { if (open && hasFocus()) requestOpen(false) }
  }

  private fun pick(index: Int): Boolean {
    val option = config.options.getOrNull(index) ?: return false
    if (!open || !editable || option.disabled || composing || picking || edits > config.textEventCount) return false
    picking = true
    event("pick", "value" to option.value)
    return true
  }

  private fun query() {
    edits++
    event("query", "text" to text.toString(), "textEventCount" to edits)
  }

  // Both standard and touch-exploration popups leave completion to JS.
  override fun showDropDown() {
    if (open && hasFocus() && !picking && isAttachedToWindow) super.showDropDown()
  }
  override fun onWindowFocusChanged(hasWindowFocus: Boolean) {
    super.onWindowFocusChanged(hasWindowFocus)
    // Material owns a separate modal ListPopupWindow for touch exploration
    // and switch access. Its dismissal returns focus to this window.
    if (!hasWindowFocus && open && !isPopupShowing) modalLostFocus = true
    if (hasWindowFocus && modalLostFocus) {
      modalLostFocus = false
      if (open) requestOpen(false)
    }
  }
  override fun enoughToFilter() = true
  override fun convertSelectionToString(selectedItem: Any?) = (selectedItem as? InputChoice)?.label.orEmpty()
  override fun setText(text: CharSequence?, filter: Boolean) {
    if (updating || filter) super.setText(text, filter)
  }
  override fun replaceText(text: CharSequence?) = Unit
  override fun onFilterComplete(count: Int) = Unit

  override fun onCommitCompletion(completion: CompletionInfo) {
    val index = completion.id.toInt()
    if (completion.id == rows.getItemId(index)) pick(index)
  }

  override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
    if (keyCode == KeyEvent.KEYCODE_DEL && editable && length() == 0) backspace(config.revision)
    if (keyCode == KeyEvent.KEYCODE_TAB && isPopupShowing) dismissDropDown()
    val firstDown = keyCode == KeyEvent.KEYCODE_DPAD_DOWN && event.hasNoModifiers() &&
      open && isPopupShowing && listSelection < 0 && !composing
    val consumed = super.onKeyDown(keyCode, event)
    if (firstDown && isPopupShowing && listSelection < 0) {
      val first = config.options.indexOfFirst { !it.disabled }
      if (first >= 0) {
        rows.enterKeyboardMode()
        listSelection = first
        highlight(listSelection)
        return true
      }
    }
    // The framework popup stores the item listener but some versions only
    // dispatch it for Material's accessibility popup.
    if (keyCode == KeyEvent.KEYCODE_DPAD_DOWN || keyCode == KeyEvent.KEYCODE_DPAD_UP) {
      highlight(listSelection)
    }
    return consumed
  }

  override fun onCreateInputConnection(outAttrs: EditorInfo): InputConnection? {
    val input = super.onCreateInputConnection(outAttrs) ?: return null
    return object : InputConnectionWrapper(input, false) {
      override fun finishComposingText(): Boolean {
        val done = super.finishComposingText()
        if (composing && editable && BaseInputConnection.getComposingSpanStart(editableText) < 0) {
          composing = false
          query()
        }
        return done
      }
      override fun deleteSurroundingText(beforeLength: Int, afterLength: Int): Boolean {
        if (editable && beforeLength > 0 && length() == 0) backspace(config.revision)
        return super.deleteSurroundingText(beforeLength, afterLength)
      }
    }
  }

  fun applySnapshot(next: ChoiceSnapshot) {
    val previous = config
    if (next.revision < previous.revision) return
    updating = true
    try {
      picking = false
      pendingOpen = null
      if (next.query != previous.query || next.options.size != previous.options.size) reached = false
      rows.snapshot = next
      isEnabled = next.enabled
      layoutDirection = if (next.direction == "rtl") LAYOUT_DIRECTION_RTL else LAYOUT_DIRECTION_LTR
      contentDescription = next.label
      hint = next.hint
      tag = next.testID
      inputIdentifier(next.testID)
      setTag(com.facebook.react.R.id.react_test_id, next.testID)
      if (previous.revision == 0 || previous.dark != next.dark) {
        val theme = context.materialTheme(next.dark)
        fun color(attr: Int) = MaterialColors.getColor(theme, attr, "Combobox")
        setTextColor(color(M.attr.colorOnSurface))
        setHintTextColor(color(M.attr.colorOnSurfaceVariant))
        setDropDownBackgroundTint(color(M.attr.colorSurface))
        (parent?.parent as? TextInputLayout)?.let { field ->
          field.boxBackgroundColor = color(M.attr.colorSurface)
          field.boxStrokeColor = color(androidx.appcompat.R.attr.colorPrimary)
        }
      }
      if (previous.revision == 0 || next.readOnly != previous.readOnly) {
        // The outlined TextInputLayout removes its editor's background insets.
        val inset = (PlatformLayout.listItemInset * resources.displayMetrics.density).toInt()
        setPaddingRelative(inset, paddingTop, inset, paddingBottom)
        inputType = InputType.TYPE_CLASS_TEXT
        if (next.readOnly) keyListener = null
        setTextIsSelectable(next.readOnly)
        isFocusableInTouchMode = true
        showSoftInputOnFocus = !next.readOnly
      }
      if (!open) {
        active = null
        modalLostFocus = false
        dismissDropDown()
      }
      val value = if (next.expanded) next.query else next.displayText
      if (!composing && next.textEventCount >= edits && text.toString() != value) {
        setText(value, false)
        setSelection(value.length)
      }
      rows.notifyDataSetChanged()
    } finally {
      updating = false
    }
    // A second keystroke can cross the bridge while the first is being
    // acknowledged. Replay only the latest unacknowledged edit on this revision.
    if (editable && edits > next.textEventCount && !composing) {
      event("query", "text" to text.toString(), "textEventCount" to edits)
    }
    if (!next.enabled) pendingFocus = false
    if (next.enabled && ((next.autoFocus && !previous.autoFocus) || (next.expanded && !previous.expanded))) {
      focusEditor()
    }
    removeCallbacks(present)
    if (open) post(present)
  }

  fun focusEditor() {
    pendingFocus = !isAttachedToWindow
    if (!pendingFocus && isEnabled && requestFocus() && showSoftInputOnFocus) {
      SoftwareKeyboardControllerCompat(this).show()
    }
  }

  override fun onDetachedFromWindow() {
    removeCallbacks(present)
    updating = true
    dismissDropDown()
    super.onDetachedFromWindow()
    updating = false
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    if (pendingFocus) focusEditor()
    if (open) post(present)
  }
}
