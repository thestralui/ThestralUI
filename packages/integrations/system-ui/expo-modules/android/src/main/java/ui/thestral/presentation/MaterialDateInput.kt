package ui.thestral.presentation

import android.content.Context
import android.text.format.DateFormat
import android.view.Gravity
import android.view.LayoutInflater
import android.widget.DatePicker
import android.widget.LinearLayout
import android.widget.TimePicker
import java.util.Calendar

/** Compact inputs use a Material dialog. Embedded inputs retain the framework's local date and time. */
internal class MaterialDateInput(
  context: Context,
  config: InputConfiguration,
  private val change: (MaterialDateInput, String) -> Unit
) : LinearLayout(context) {
  private val value = Calendar.getInstance()
  private val min = config.min?.toLong() ?: Long.MIN_VALUE
  private val max = (config.max?.toLong() ?: Long.MAX_VALUE).coerceAtLeast(min)
  private val hasCalendar = config.presentation == "inline" && config.mode != "time"
  private val date: DatePicker?
  private val time: TimePicker?
  private var applying = false

  init {
    orientation = VERTICAL
    gravity = Gravity.CENTER_HORIZONTAL
    val inflater = LayoutInflater.from(context)
    date = if (config.mode == "time") null else {
      val layout = if (config.presentation == "wheels") R.layout.thestral_date_spinner else R.layout.thestral_date_calendar
      (inflater.inflate(layout, this, false) as DatePicker).also { picker ->
        // Establish the far end first for ranges wholly beyond the framework defaults.
        if (min > picker.maxDate) picker.maxDate = if (config.max != null) max else min
        if (config.min != null) picker.minDate = min
        if (config.max != null) picker.maxDate = max
        addView(picker)
      }
    }
    time = if (config.mode == "date") null else {
      (inflater.inflate(R.layout.thestral_time_spinner, this, false) as TimePicker).also { picker ->
        picker.setIs24HourView(DateFormat.is24HourFormat(context))
        picker.setOnTimeChangedListener { _, hour, minute ->
          if (!applying && isEnabled) {
            value.set(Calendar.HOUR_OF_DAY, hour)
            value.set(Calendar.MINUTE, minute)
            submit()
          }
        }
        addView(picker)
      }
    }
    update(config)
    date?.init(value[Calendar.YEAR], value[Calendar.MONTH], value[Calendar.DAY_OF_MONTH]) { _, year, month, day ->
      if (!applying && isEnabled) {
        value.set(year, month, day)
        submit()
      }
    }
  }

  // The framework month pager needs a window token to populate its pages.
  // A detached Fabric layout must not measure or position an empty pager.
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val empty = MeasureSpec.getMode(widthMeasureSpec) != MeasureSpec.UNSPECIFIED &&
      MeasureSpec.getSize(widthMeasureSpec) == 0
    if (hasCalendar && (!isAttachedToWindow || empty)) {
      setMeasuredDimension(resolveSize(0, widthMeasureSpec), resolveSize(0, heightMeasureSpec))
      return
    }
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    if (hasCalendar && (!isAttachedToWindow || r <= l || b <= t)) return
    super.onLayout(changed, l, t, r, b)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    if (hasCalendar) requestLayout()
  }

  private fun submit() {
    val bounded = value.timeInMillis.coerceIn(min, max)
    // Reaching an end stop can leave the owner value unchanged. In that
    // case there is no React update to put the clock back on the boundary.
    if (value.timeInMillis != bounded) {
      value.timeInMillis = bounded
      syncPickers()
    }
    change(this, bounded.toString())
  }

  fun update(config: InputConfiguration) {
    value.timeInMillis = (config.value.toLongOrNull() ?: value.timeInMillis).coerceIn(min, max)
    isEnabled = !config.disabled
    syncPickers()
  }

  private fun syncPickers() {
    applying = true
    try {
      date?.let {
        it.isEnabled = isEnabled
        if (it.year != value[Calendar.YEAR] || it.month != value[Calendar.MONTH] || it.dayOfMonth != value[Calendar.DAY_OF_MONTH])
          it.updateDate(value[Calendar.YEAR], value[Calendar.MONTH], value[Calendar.DAY_OF_MONTH])
      }
      time?.let {
        it.isEnabled = isEnabled
        if (it.hour != value[Calendar.HOUR_OF_DAY]) it.hour = value[Calendar.HOUR_OF_DAY]
        if (it.minute != value[Calendar.MINUTE]) it.minute = value[Calendar.MINUTE]
      }
    } finally {
      applying = false
    }
  }
}
