package ui.thestral.presentation

import android.content.Context
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.text.InputFilter
import android.view.View
import android.view.ViewGroup
import android.widget.ArrayAdapter
import android.widget.LinearLayout
import android.widget.TextView
import android.view.Gravity
import androidx.appcompat.app.AlertDialog
import androidx.core.widget.doAfterTextChanged
import androidx.fragment.app.DialogFragment
import androidx.fragment.app.FragmentManager
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import com.google.android.material.datepicker.CalendarConstraints
import com.google.android.material.datepicker.CompositeDateValidator
import com.google.android.material.datepicker.DateValidatorPointBackward
import com.google.android.material.datepicker.DateValidatorPointForward
import com.google.android.material.datepicker.MaterialDatePicker
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.slider.Slider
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

internal fun inputDateLabel(context: Context, config: InputConfiguration): String {
  val date = Date(config.value.toLongOrNull() ?: return config.label)
  return when (config.mode) {
    "time" -> android.text.format.DateFormat.getTimeFormat(context).format(date)
    "datetime" -> DateFormat.getDateInstance(DateFormat.MEDIUM).format(date) + " · " +
      android.text.format.DateFormat.getTimeFormat(context).format(date)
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

internal fun showInputDate(
  manager: FragmentManager,
  context: Context,
  config: InputConfiguration,
  present: (DialogFragment) -> Unit,
  emit: (String) -> Unit
) {
  val day = Calendar.getInstance().apply { timeInMillis = config.value.toLongOrNull() ?: timeInMillis }
  val min = config.min?.toLong() ?: Long.MIN_VALUE
  val max = (config.max?.toLong() ?: Long.MAX_VALUE).coerceAtLeast(min)
  val theme = inputDialogTheme(config.dark)
  val title = config.titleTypography?.attributed(context, config.label) ?: config.label
  val positive = config.typography?.attributed(context, context.getString(android.R.string.ok))
  val negative = config.typography?.attributed(context, context.getString(android.R.string.cancel))
  val tag = "thestral-input-${System.identityHashCode(config)}"
  fun show(picker: DialogFragment, suffix: String) {
    picker.lifecycle.addObserver(object : DefaultLifecycleObserver {
      override fun onStart(owner: LifecycleOwner) {
        protectFloatingStatusContrast(picker.dialog?.window, !config.dark)
        picker.view?.let { fitMaterialPickerLayout(it, config) }
      }
    })
    present(picker)
    picker.show(manager, "$tag-$suffix")
  }
  fun finish() = emit(day.timeInMillis.coerceIn(min, max).toString())
  fun time() {
    if (manager.isStateSaved) return
    val timeTheme = if (config.dark) R.style.ThestralTimeDark else R.style.ThestralTimeLight
    val picker = MaterialTimePicker.Builder().setTheme(timeTheme).setTitleText(title)
      .apply {
        positive?.let { setPositiveButtonText(it) }
        negative?.let { setNegativeButtonText(it) }
      }
      .setTimeFormat(if (android.text.format.DateFormat.is24HourFormat(context)) TimeFormat.CLOCK_24H else TimeFormat.CLOCK_12H)
      .setHour(day[Calendar.HOUR_OF_DAY]).setMinute(day[Calendar.MINUTE]).build()
    picker.addOnPositiveButtonClickListener {
      day.set(Calendar.HOUR_OF_DAY, picker.hour)
      day.set(Calendar.MINUTE, picker.minute)
      finish()
    }
    show(picker, "time")
  }
  if (config.mode == "time") { time(); return }

  val selection = utcDay(day.timeInMillis.coerceIn(min, max))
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
  val picker = MaterialDatePicker.Builder.datePicker().setTheme(theme).setTitleText(title)
    .apply {
      positive?.let { setPositiveButtonText(it) }
      negative?.let { setNegativeButtonText(it) }
    }
    .setSelection(selection).setCalendarConstraints(constraints.build()).build()
  picker.addOnPositiveButtonClickListener { value ->
    val selected = Calendar.getInstance(utc).apply { timeInMillis = value }
    day.set(selected[Calendar.YEAR], selected[Calendar.MONTH], selected[Calendar.DAY_OF_MONTH])
    if (config.mode == "datetime") time() else finish()
  }
  show(picker, "day")
}

internal fun inputActionColors(context: Context, dark: Boolean) =
  context.getColorStateList(if (dark) R.color.thestral_input_action_dark else R.color.thestral_input_action_light)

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

internal fun createInputChoiceDialog(themed: Context, config: InputConfiguration, emit: (String) -> Unit): AlertDialog {
  val choices = config.options
  val adapter = object : ArrayAdapter<String>(themed, com.google.android.material.R.layout.mtrl_alert_select_dialog_singlechoice,
    android.R.id.text1, choices.map { it.label }) {
    override fun getView(position: Int, convertView: View?, parent: ViewGroup): View =
      super.getView(position, convertView, parent).also { row ->
        row.inputIdentifier(choices[position].testID)
        row.findViewById<TextView>(android.R.id.text1)?.let { config.typography?.applyTo(it) }
      }
  }
  return MaterialAlertDialogBuilder(themed).setTitle(config.label)
    .setSingleChoiceItems(adapter, config.options.indexOfFirst { it.value == config.value }) { window, i ->
      emit(config.options[i].value)
      window.dismiss()
    }.setNegativeButton(android.R.string.cancel, null).create().apply {
      create()
      applyInputTitle(config.titleTypography)
      config.typography?.applyTo(getButton(AlertDialog.BUTTON_NEGATIVE))
      getButton(AlertDialog.BUTTON_NEGATIVE).setTextColor(inputActionColors(themed, config.dark))
    }
}

internal fun showInputColor(context: Context, config: InputConfiguration, emit: (String) -> Unit): AlertDialog {
  val density = context.resources.displayMetrics.density
  val pad = (PlatformLayout.dialogInset * density).roundToInt()
  val layout = LinearLayout(context).apply {
    orientation = LinearLayout.VERTICAL
    setPadding(pad, pad / 2, pad, PlatformLayout.zero)
  }
  val sample = View(context)
  val swatch = GradientDrawable().apply { cornerRadius = PlatformLayout.dialogSwatchRadius * density }
  sample.background = swatch
  layout.addView(sample, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, (PlatformLayout.dialogSwatchHeight * density).roundToInt()))
  val field = TextInputLayout(context).apply { hint = "#RRGGBB" }
  val input = TextInputEditText(field.context).apply {
    config.typography?.applyTo(this)
    setSingleLine()
    filters = arrayOf(InputFilter.LengthFilter(7))
    setSelectAllOnFocus(true)
  }
  field.addView(input)
  layout.addView(field)
  val channels = listOf("R", "G", "B").map { channel ->
    val row = LinearLayout(context).apply {
      gravity = Gravity.CENTER_VERTICAL
      layout.addView(this)
    }
    row.addView(TextView(context).apply {
      text = channel
      config.typography?.applyTo(this)
    }, LinearLayout.LayoutParams(pad, ViewGroup.LayoutParams.WRAP_CONTENT))
    Slider(context).apply {
      contentDescription = channel
      valueTo = 255f
      stepSize = 1f
      isTickVisible = false
      row.addView(this, LinearLayout.LayoutParams(PlatformLayout.zero, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
    }
  }
  var syncing = false
  var color = Color.BLACK
  val dialog = MaterialAlertDialogBuilder(context).setTitle(config.label).setView(layout)
    .setNegativeButton(android.R.string.cancel, null).setPositiveButton(android.R.string.ok) { _, _ ->
      emit(String.format(Locale.ROOT, "#%06x", color and 0xffffff))
    }.create()
  fun refresh() {
    if (syncing) return
    val hex = input.text?.toString().orEmpty()
    val valid = Regex("#[0-9a-fA-F]{6}").matches(hex)
    dialog.getButton(AlertDialog.BUTTON_POSITIVE)?.isEnabled = valid
    if (!valid) return
    syncing = true
    color = Color.parseColor(hex)
    swatch.setColor(color)
    channels[0].value = Color.red(color).toFloat()
    channels[1].value = Color.green(color).toFloat()
    channels[2].value = Color.blue(color).toFloat()
    syncing = false
  }
  channels.forEach { slider ->
    slider.addOnChangeListener { _, _, fromUser ->
      if (!syncing && fromUser) {
        val rgb = Color.rgb(channels[0].value.toInt(), channels[1].value.toInt(), channels[2].value.toInt())
        input.setText(String.format(Locale.ROOT, "#%06X", rgb and 0xffffff))
      }
    }
  }
  input.doAfterTextChanged { refresh() }
  input.setText(config.value)
  dialog.setOnShowListener {
    dialog.applyInputTitle(config.titleTypography)
    val colors = inputActionColors(context, config.dark)
    for (which in listOf(AlertDialog.BUTTON_POSITIVE, AlertDialog.BUTTON_NEGATIVE)) {
      dialog.getButton(which).let { button ->
        config.typography?.applyTo(button)
        button.setTextColor(colors)
      }
    }
    refresh()
  }
  dialog.show()
  protectFloatingStatusContrast(dialog.window, !config.dark)
  return dialog
}
