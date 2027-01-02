package ui.thestral.presentation

import android.content.Context
import android.graphics.Color
import android.graphics.Rect
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.text.InputFilter
import android.util.TypedValue
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.Window
import android.view.WindowInsets
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.ArrayAdapter
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ListView
import android.widget.ScrollView
import android.widget.TextView
import android.view.Gravity
import androidx.appcompat.app.AlertDialog
import androidx.constraintlayout.widget.ConstraintLayout
import androidx.core.view.OneShotPreDrawListener
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.core.view.doOnLayout
import androidx.core.widget.doAfterTextChanged
import androidx.fragment.app.DialogFragment
import androidx.fragment.app.Fragment
import androidx.fragment.app.FragmentManager
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import com.google.android.material.datepicker.CalendarConstraints
import com.google.android.material.datepicker.CompositeDateValidator
import com.google.android.material.datepicker.DateValidatorPointBackward
import com.google.android.material.datepicker.DateValidatorPointForward
import com.google.android.material.datepicker.MaterialDatePicker
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.slider.TickVisibilityMode
import com.google.android.material.textfield.TextInputEditText
import com.google.android.material.textfield.TextInputLayout
import com.google.android.material.timepicker.MaterialTimePicker
import com.google.android.material.timepicker.TimeFormat
import java.text.DateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.math.roundToInt

// Keep the localized day period with its clock on either side of the digits.
// The date and the separator remain independent line-break opportunities.
internal fun inputClockLabel(formatted: String, is24Hour: Boolean): String =
  if (is24Hour) formatted else formatted.replace(' ', '\u00a0')

internal fun inputDateLabel(context: Context, config: InputConfiguration): String {
  val date = Date(config.value.toLongOrNull() ?: return config.label)
  fun clock() = inputClockLabel(
    android.text.format.DateFormat.getTimeFormat(context).format(date),
    android.text.format.DateFormat.is24HourFormat(context)
  )
  return when (config.mode) {
    "time" -> clock()
    "datetime" -> DateFormat.getDateInstance(DateFormat.MEDIUM).format(date) + " · " + clock()
    else -> DateFormat.getDateInstance(DateFormat.MEDIUM).format(date)
  }
}

private val utc = TimeZone.getTimeZone("UTC")

// Material represents a selected calendar day as midnight UTC; JS Date uses local wall time.
private fun utcDay(localMillis: Long): Long {
  val local = Calendar.getInstance().apply { timeInMillis = localMillis }
  return Calendar.getInstance(utc).apply {
    clear()
    set(local[Calendar.YEAR], local[Calendar.MONTH], local[Calendar.DAY_OF_MONTH])
  }.timeInMillis
}

internal fun inputDialogTheme(dark: Boolean): Int =
  if (dark) R.style.ThestralInputDark else R.style.ThestralInputLight

// A split-pane resize can remove and reinsert a field in one UI turn.
// Post on the window queue, since a removed field may never attach again.
private fun View.onWindowDeparture(action: () -> Unit) {
  val token = windowToken
  val queue = handler
  if (token == null || queue == null) action()
  else queue.post { if (!isAttachedToWindow || windowToken !== token) action() }
}

private fun View.revealInputField() {
  val visible = Rect()
  if (!getLocalVisibleRect(visible) || visible.height() < height || visible.width() < width) {
    getDrawingRect(visible)
    requestRectangleOnScreen(visible, true)
  }
}

internal class MaterialDatePresentation(private val field: View? = null) {
  private var current: DialogFragment? = null
  private var latest: InputConfiguration? = null
  private var generation = 0

  fun update(previous: InputConfiguration, next: InputConfiguration) {
    if (current == null) return
    // A live clock can advance a "today" boundary on each render without
    // changing any selectable calendar day.
    fun changed(a: Double?, b: Double?) = a != b && (next.mode != "date" ||
      a == null || b == null || utcDay(a.toLong()) != utcDay(b.toLong()))
    if (previous.value != next.value || previous.mode != next.mode ||
      changed(previous.min, next.min) || changed(previous.max, next.max)) {
      dismiss()
    } else {
      latest = next
    }
  }

  fun open(manager: FragmentManager, context: Context, config: InputConfiguration,
    trigger: View? = null, emit: (String) -> Unit) {
    // show() enqueues the transaction. A second click in this frame arrives
    // before isAdded becomes true, so reserve the field immediately.
    if (current != null || manager.isStateSaved || manager.isDestroyed) return
    val token = field?.windowToken
    if (field != null && token == null) return
    val session = ++generation
    latest = config
    val reader = trigger?.takeIf { it.isAccessibilityFocused && it.parent === field && it.windowToken === token }
    showInputDate(manager, context, config, { picker ->
      current = picker
      picker.lifecycle.addObserver(object : DefaultLifecycleObserver {
        override fun onDestroy(owner: LifecycleOwner) {
          // The date stage can finish after its clock has already opened.
          if (current !== picker) return
          current = null
          latest = null
          // Restore after the final stage, including Back and Cancel. A
          // replacement control or a new presentation owns its own focus.
          if (field == null || trigger == null) return
          fun ownsField() = session == generation && current == null && trigger.parent === field &&
            trigger.windowToken === token && !manager.isDestroyed && !manager.isStateSaved
          // Resizing the obscured scroll view can strand the trigger beyond
          // its viewport. Reveal it before a reader checks its visible bounds.
          field.post {
            if (ownsField() && field.isShown && trigger.isEnabled) {
              field.revealInputField()
              reader?.restoreInputReaderFocus(::ownsField)
            }
          }
        }
      })
    }, canAccept = {
      session == generation && (field == null || (field.isAttachedToWindow && field.windowToken === token))
    }, limits = { latest ?: config }, underlay = trigger?.rootView, emit = emit)
  }

  fun onDetach() {
    val picker = current ?: return
    field?.onWindowDeparture { if (current === picker) dismiss() } ?: dismiss()
  }

  fun dismiss() {
    generation++
    latest = null
    current?.dismissAllowingStateLoss()
    current = null
  }
}

// A keyboard-to-dial transition changes visibility before the previous
// window bounds are replaced. Only a frame that could fit the whole dial
// can serve as the retained size for a later rotation.
internal fun canRetainDialBounds(oldWidth: Int, oldHeight: Int, diameter: Int): Boolean =
  diameter > 0 && oldWidth >= diameter && oldHeight >= diameter

internal fun showInputDate(
  manager: FragmentManager,
  context: Context,
  config: InputConfiguration,
  present: (DialogFragment) -> Unit,
  canAccept: () -> Boolean = { true },
  limits: () -> InputConfiguration = { config },
  underlay: View? = null,
  emit: (String) -> Unit
) {
  val min = config.min?.toLong() ?: Long.MIN_VALUE
  val max = (config.max?.toLong() ?: Long.MAX_VALUE).coerceAtLeast(min)
  // The opening month, calendar bounds and clock must use the same legal date.
  // A single supplied bound can lie beyond Material's default 1900–2100 range.
  val day = Calendar.getInstance().apply {
    timeInMillis = (config.value.toLongOrNull() ?: timeInMillis).coerceIn(min, max)
  }
  // A plain AppCompat activity lacks Material's required picker attributes.
  // A Material 3 activity already owns the complete calendar and time overlays.
  val activity = generateSequence(context) { (it as? android.content.ContextWrapper)?.baseContext }
    .filterIsInstance<android.app.Activity>().firstOrNull() ?: context
  val flag = TypedValue()
  val material = activity.theme.resolveAttribute(com.google.android.material.R.attr.isMaterial3Theme, flag, true) &&
    flag.data != 0 && activity.materialTheme(config.dark) === activity
  val title = config.label
  val tag = "thestral-input-${System.identityHashCode(config)}"
  // A queued activation can outlive the window even while the fragment is
  // still attached. Consume each stage once, before advancing or emitting.
  var pending: DialogFragment? = null
  fun accept(picker: DialogFragment): Boolean {
    if (picker !== pending || picker.dialog?.isShowing != true || manager.isStateSaved || manager.isDestroyed || !canAccept()) return false
    pending = null
    return true
  }
  fun show(picker: DialogFragment, suffix: String) {
    pending = picker
    picker.lifecycle.addObserver(object : DefaultLifecycleObserver {
      override fun onStart(owner: LifecycleOwner) {
        val activity = picker.requireActivity().window.decorView
        picker.dialog?.window?.let { window ->
          matchStatusBarForeground(underlay ?: activity, window.decorView)
          if (picker is MaterialTimePicker && Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.attributes = window.attributes.apply {
              fitInsetsTypes = fitInsetsTypes or WindowInsets.Type.ime()
              softInputMode = (softInputMode and WindowManager.LayoutParams.SOFT_INPUT_MASK_ADJUST.inv()) or
                WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
            }
          }
        }
        if (picker is MaterialDatePicker<*>) {
          val children = picker.childFragmentManager
          val observer = object : FragmentManager.FragmentLifecycleCallbacks() {
            override fun onFragmentViewCreated(manager: FragmentManager, fragment: Fragment, view: View, state: Bundle?) {
              exposeCalendarSelection(view) { picker.selection as? Long }
            }
          }
          children.registerFragmentLifecycleCallbacks(observer, false)
          picker.view?.let { root ->
            keepCalendarTitleInset(root)
            exposeCalendarSelection(root) { picker.selection as? Long }
          }
          picker.lifecycle.addObserver(object : DefaultLifecycleObserver {
            override fun onStop(owner: LifecycleOwner) {
              children.unregisterFragmentLifecycleCallbacks(observer)
              owner.lifecycle.removeObserver(this)
            }
          })
        }
      }
    })
    present(picker)
    picker.show(manager, "$tag-$suffix")
  }
  fun finish() {
    // A same-day change leaves the visible calendar valid. Confirm against
    // the owner's live time window, even when the day itself did not move.
    val live = limits()
    val lower = live.min?.toLong() ?: Long.MIN_VALUE
    val upper = (live.max?.toLong() ?: Long.MAX_VALUE).coerceAtLeast(lower)
    // A date-only selection has no time of its own. Preserve the previous
    // wall clock where possible. Never change a time the user chose explicitly.
    val instant = if (config.mode == "date") day.timeInMillis.coerceIn(lower, upper) else day.timeInMillis
    emit(instant.toString())
  }
  fun time() {
    if (manager.isStateSaved || manager.isDestroyed) return
    val picker = MaterialTimePicker.Builder().apply {
      if (!material) setTheme(if (config.dark) R.style.ThestralTimeDark else R.style.ThestralTimeLight)
    }.setTitleText(title)
      .setTimeFormat(if (android.text.format.DateFormat.is24HourFormat(context)) TimeFormat.CLOCK_24H else TimeFormat.CLOCK_12H)
      .setHour(day[Calendar.HOUR_OF_DAY]).setMinute(day[Calendar.MINUTE]).build()
    picker.addOnPositiveButtonClickListener {
      if (!accept(picker)) return@addOnPositiveButtonClickListener
      day.set(Calendar.HOUR_OF_DAY, picker.hour)
      day.set(Calendar.MINUTE, picker.minute)
      finish()
    }
    show(picker, "time")
  }
  if (config.mode == "time") { time(); return }

  val selection = utcDay(day.timeInMillis)
  val constraints = CalendarConstraints.Builder().setOpenAt(selection)
  val checks = mutableListOf<CalendarConstraints.DateValidator>()
  if (config.min != null) {
    val start = utcDay(min)
    checks.add(DateValidatorPointForward.from(start))
    constraints.setStart(start)
  }
  if (config.max != null) {
    val end = utcDay(max)
    checks.add(DateValidatorPointBackward.before(end))
    constraints.setEnd(end)
  }
  // The built-in default interval is 1900–2100. Include out-of-range supplied selections.
  if (config.min == null && day[Calendar.YEAR] < 1900) constraints.setStart(selection)
  if (config.max == null && day[Calendar.YEAR] > 2100) constraints.setEnd(selection)
  if (checks.isNotEmpty()) constraints.setValidator(CompositeDateValidator.allOf(checks))
  val picker = MaterialDatePicker.Builder.datePicker().apply {
    if (!material) setTheme(inputDialogTheme(config.dark))
  }.setTitleText(title)
    .setSelection(selection).setCalendarConstraints(constraints.build()).build()
  picker.addOnPositiveButtonClickListener { value ->
    if (!accept(picker)) return@addOnPositiveButtonClickListener
    val selected = Calendar.getInstance(utc).apply { timeInMillis = value }
    day.set(selected[Calendar.YEAR], selected[Calendar.MONTH], selected[Calendar.DAY_OF_MONTH])
    if (config.mode == "datetime") time() else finish()
  }
  show(picker, "day")
}

internal fun AlertDialog.applyInputTitle(role: MaterialTypography?) {
  if (role == null || role.size <= 0) return
  findViewById<TextView>(androidx.appcompat.R.id.alertTitle)?.let { title ->
    // DialogTitle substitutes its smaller template size when its final line ellipsizes.
    // Let the native heading wrap at the requested size, including at accessibility scales.
    title.setSingleLine(false)
    title.maxLines = Int.MAX_VALUE
    title.ellipsize = null
    role.applyTo(title)
  }
}

private fun inputAlert(context: Context) = MaterialAlertDialogBuilder(context).also { builder ->
  // AppCompat can inflate framework buttons without the Material text-button
  // overlay. Provide its color roles on the dialog's own themed context.
  builder.context.theme.applyStyle(com.google.android.material.R.style.ThemeOverlay_Material3_Button_TextButton, true)
}

private fun AlertDialog.prepareInputActions() {
  guardActionButtons()
  // AppCompat posts dismissal to the UI queue. Close immediately so a
  // pending row or confirmation click cannot commit a cancelled edit.
  getButton(AlertDialog.BUTTON_NEGATIVE).setOnClickListener { dismiss() }
}

/** Keep the current draft through a same-window move of the native field. */
internal class MaterialInputDialogHost(private val field: View, private val emit: (String) -> Unit) {
  private var active: AlertDialog? = null

  fun open(trigger: View? = null, present: ((String) -> Unit) -> AlertDialog) {
    val token = field.windowToken ?: return
    if (!field.isAttachedToWindow || active?.isShowing == true) return
    lateinit var dialog: AlertDialog
    var committed = false
    fun restoreReader() {
      trigger?.restoreInputReaderFocus {
        active === dialog && !dialog.isShowing && field.windowToken === token && trigger.parent === field
      }
    }
    dialog = present { value ->
      if (active === dialog && field.isAttachedToWindow && field.windowToken === token) {
        committed = true
        emit(value)
        // Changing panes while the dialog is up can put its field outside
        // the restored scroll viewport. Reveal the committed value once.
        field.post {
          if (active === dialog && field.isShown && field.windowToken === token) {
            field.revealInputField()
            restoreReader()
          }
        }
      }
    }
    active = dialog
    if (dialog.isShowing && field.releaseCoveredReaderFocus()) {
      // Back and Cancel skip the value callback. Return to the live trigger
      // only if this presentation displaced a reader in the first place.
      dialog.setOnDismissListener { if (!committed) restoreReader() }
    }
  }

  // A replacement invalidates an open draft. A completed dialog still
  // owns the posted focus restoration after its controlled value updates.
  fun dismissShowing() {
    if (active?.isShowing == true) dismiss()
  }

  fun dismiss() {
    val dialog = active
    active = null
    dialog?.dismiss()
  }

  fun onDetach() {
    val dialog = active ?: return
    if (!dialog.isShowing) dismiss()
    else field.onWindowDeparture { if (active === dialog) dismiss() }
  }
}

internal fun createInputChoiceDialog(themed: Context, config: InputConfiguration, emit: (String) -> Unit): AlertDialog {
  val choices = config.options
  // The dialog overlay supplies its list typography and checked text colors.
  val builder = inputAlert(themed)
  val adapter = object : ArrayAdapter<String>(builder.context, com.google.android.material.R.layout.mtrl_alert_select_dialog_singlechoice,
    android.R.id.text1, choices.map { it.label }) {
    override fun areAllItemsEnabled() = choices.none { it.disabled }
    override fun isEnabled(position: Int) = choices.getOrNull(position)?.disabled == false
    private var binding: OneShotPreDrawListener? = null

    private fun bindIdentifiers(list: ListView) {
      if (binding != null) return
      // AbsListView installs its item delegate after getView returns. Wrapping
      // earlier prevents native click actions and collection metadata. Wait
      // for the final child order, including any rows recycled during layout.
      binding = OneShotPreDrawListener.add(list) {
        binding = null
        val first = list.firstVisiblePosition
        for (index in 0 until list.childCount) {
          list.getChildAt(index).inputIdentifier(choices.getOrNull(first + index)?.testID)
        }
      }
    }

    override fun getView(position: Int, convertView: View?, parent: ViewGroup): View =
      super.getView(position, convertView, parent).also { row ->
        if (parent is ListView) bindIdentifiers(parent)
        row.isEnabled = isEnabled(position)
        row.findViewById<TextView>(android.R.id.text1)?.let { config.typography?.applyTo(it) }
      }
  }
  return builder.setTitle(config.label)
    .setSingleChoiceItems(adapter, config.options.indexOfFirst { it.value == config.value }) { window, i ->
      if (window is AlertDialog && window.isShowing && choices.getOrNull(i)?.disabled == false) {
        window.dismiss()
        emit(choices[i].value)
      }
    }.setNegativeButton(android.R.string.cancel, null).create().apply {
      create()
      val direction = when (config.direction) {
        "rtl" -> View.LAYOUT_DIRECTION_RTL
        "ltr" -> View.LAYOUT_DIRECTION_LTR
        else -> View.LAYOUT_DIRECTION_INHERIT
      }
      window?.decorView?.layoutDirection = direction
      listView.layoutDirection = direction
      prepareInputActions()
      applyInputTitle(config.titleTypography)
      config.typography?.applyTo(getButton(AlertDialog.BUTTON_NEGATIVE))
    }
}

internal fun showInputColor(context: Context, config: InputConfiguration, emit: (String) -> Unit): AlertDialog {
  val density = context.resources.displayMetrics.density
  val pad = (PlatformLayout.dialogInset * density).roundToInt()
  val layout = LinearLayout(context).apply {
    orientation = LinearLayout.VERTICAL
    layoutDirection = when (config.direction) {
      "rtl" -> View.LAYOUT_DIRECTION_RTL
      "ltr" -> View.LAYOUT_DIRECTION_LTR
      else -> View.LAYOUT_DIRECTION_INHERIT
    }
    setPadding(pad, pad / 2, pad, PlatformLayout.zero)
  }
  val sample = View(context)
  val swatch = GradientDrawable().apply { cornerRadius = PlatformLayout.dialogSwatchRadius * density }
  sample.background = swatch
  layout.addView(sample, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, (PlatformLayout.dialogSwatchHeight * density).roundToInt()))
  // Android draws the reader focus ring on the edit rectangle. An outlined
  // field places its floating hint across that same edge. The Material filled
  // style reserves a separate line inside the field for the format.
  val field = TextInputLayout(context, null, com.google.android.material.R.attr.textInputFilledStyle).apply {
    hint = context.getString(R.string.thestral_color_hint)
  }
  val input = TextInputEditText(field.context).apply {
    config.typography?.applyTo(this)
    setSingleLine()
    // Keep an excess code point so an unsupported paste cannot turn into a
    // valid RGB value by truncation. Bound the draft even for very long input.
    filters = arrayOf(InputFilter.LengthFilter("#RRGGBBAA".length))
    setSelectAllOnFocus(true)
  }
  field.addView(input)
  // Material publishes the error string, but leaves the editable node valid.
  // Keep its hint, selection and editing actions while exposing the same
  // validation state to services that query the invalid flag directly.
  field.setTextInputAccessibilityDelegate(object : TextInputLayout.AccessibilityDelegate(field) {
    override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfoCompat) {
      super.onInitializeAccessibilityNodeInfo(host, info)
      info.isContentInvalid = !field.error.isNullOrEmpty()
    }
  })
  layout.addView(field, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
    topMargin = (PlatformLayout.dialogContentGap * density).roundToInt()
    bottomMargin = topMargin
  })
  var syncing = false
  val channels = mutableListOf<MaterialRangeSlider>()
  val channelRange = MaterialInputRange(0.0, 255.0, 1.0)
  // At large font scales a single initial can exceed the dialog inset.
  // Share the widest natural column so the three tracks stay aligned.
  val free = View.MeasureSpec.makeMeasureSpec(PlatformLayout.zero, View.MeasureSpec.UNSPECIFIED)
  val labels = listOf("R", "G", "B").map { channel ->
    TextView(context).apply {
      text = channel
      // The adjustable thumb supplies the channel name and current value.
      importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
      config.typography?.applyTo(this)
      measure(free, free)
    }
  }
  val labelWidth = labels.maxOf { it.measuredWidth }.coerceAtLeast(pad)
  val descriptions = listOf(R.string.thestral_color_red, R.string.thestral_color_green, R.string.thestral_color_blue)
  for ((index, label) in labels.withIndex()) {
    val row = LinearLayout(context).apply {
      gravity = Gravity.CENTER_VERTICAL
      layout.addView(this)
    }
    row.addView(label, LinearLayout.LayoutParams(labelWidth, ViewGroup.LayoutParams.WRAP_CONTENT))
    channels += MaterialRangeSlider(context) {
      if (!syncing) {
        val rgb = Color.rgb(channels[0].value.toInt(), channels[1].value.toInt(), channels[2].value.toInt())
        input.setText(String.format(Locale.ROOT, "#%06x", rgb and 0xffffff))
      }
    }.apply {
      contentDescription = context.getString(descriptions[index])
      setTickVisibilityMode(TickVisibilityMode.TICK_VISIBILITY_HIDDEN)
      applyRange(channelRange, 0.0, true)
      row.addView(this, LinearLayout.LayoutParams(PlatformLayout.zero, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
    }
  }
  var color = Color.BLACK
  // Leave the actions pinned when a landscape window or keyboard limits height.
  val editor = ScrollView(context).apply { addView(layout) }
  val dialog = inputAlert(context).setTitle(config.label).setView(editor)
    .setNegativeButton(android.R.string.cancel, null).setPositiveButton(android.R.string.ok, null).create()
  fun refresh() {
    if (syncing) return
    val hex = input.text?.toString().orEmpty()
    val valid = Regex("#[0-9a-fA-F]{6}").matches(hex)
    val confirm = dialog.getButton(AlertDialog.BUTTON_POSITIVE)
    if (!valid) {
      // Material exposes this message on the editable node and below the
      // field. Keep the same live region through consecutive invalid edits.
      if (field.error == null) field.error = context.getString(R.string.thestral_color_format_error)
      if (confirm?.isEnabled == true && confirm.isAccessibilityFocused) requestReaderFocus(input)
      confirm?.isEnabled = false
      return
    }
    field.isErrorEnabled = false
    confirm?.isEnabled = true
    syncing = true
    color = Color.parseColor(hex)
    swatch.setColor(color)
    val rgb = intArrayOf(Color.red(color), Color.green(color), Color.blue(color))
    var changed = false
    for ((index, channel) in channels.withIndex()) {
      val value = rgb[index].toFloat()
      if (channel.value == value) continue
      channel.value = value
      changed = true
    }
    syncing = false
    // Programmatic updates move Material's thumbs without invalidating their
    // virtual nodes. Publish the complete new triplet after the text edit.
    // A drag already updated its own thumb, so it needs no extra event.
    if (changed && editor.isAttachedToWindow && context.getSystemService(AccessibilityManager::class.java)?.isEnabled == true) {
      @Suppress("DEPRECATION")
      editor.sendAccessibilityEventUnchecked(AccessibilityEvent.obtain(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED).apply {
        contentChangeTypes = AccessibilityEvent.CONTENT_CHANGE_TYPE_SUBTREE
      })
    }
  }
  input.doAfterTextChanged { refresh() }
  input.setText(config.value)
  dialog.show()
  dialog.prepareInputActions()
  dialog.window?.let { watchInputRotation(it.decorView, channels) }
  refresh()
  // The default positive listener posts the action and dismissal separately.
  // Consume the visible editor synchronously before another activation arrives.
  dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener { button ->
    if (dialog.isShowing && button.isEnabled) {
      dialog.dismiss()
      emit(String.format(Locale.ROOT, "#%06x", color and 0xffffff))
    }
  }
  return dialog
}
