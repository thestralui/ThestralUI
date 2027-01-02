package ui.thestral.presentation

import android.content.Context
import android.content.res.Configuration
import android.os.Handler
import android.os.Looper
import android.view.View
import android.widget.CalendarView
import android.widget.LinearLayout
import androidx.core.util.Pair
import androidx.fragment.app.FragmentActivity
import com.google.android.material.button.MaterialButton
import com.google.android.material.datepicker.CalendarConstraints
import com.google.android.material.datepicker.CompositeDateValidator
import com.google.android.material.datepicker.DateValidatorPointBackward
import com.google.android.material.datepicker.DateValidatorPointForward
import com.google.android.material.datepicker.MaterialDatePicker
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher
import java.text.DateFormat
import java.util.Calendar
import java.util.Date
import java.util.GregorianCalendar
import java.util.Locale
import java.util.TimeZone

@OptimizedRecord
class ThestralCalendarConfig : Record {
  @Field var revision = 0
  @Field var label = ""
  @Field var locale = ""
  @Field var firstDay = 0
  @Field var min: String? = null
  @Field var max: String? = null
  @Field var start: String? = null
  @Field var end: String? = null
  @Field var range = false
  @Field var enabled = true
  @Field var readOnly = false
  @Field var dark = false
  @Field var selectLabel: String? = null
  @Field var emptyLabel: String? = null
}

// CalendarView works in local time. Material range selections are UTC midnight.
// Encode and decode the same civil components in the appropriate calendar.
private fun calendarClock(utc: Boolean) = GregorianCalendar(
  if (utc) TimeZone.getTimeZone("UTC") else TimeZone.getDefault(), Locale.ROOT
).apply { gregorianChange = Date(Long.MIN_VALUE) }

private fun calendarKey(year: Int, month: Int, day: Int) =
  String.format(Locale.ROOT, "%04d-%02d-%02d", year, month + 1, day)

internal fun calendarKey(millis: Long, utc: Boolean) = calendarClock(utc).run {
  timeInMillis = millis
  calendarKey(get(Calendar.YEAR), get(Calendar.MONTH), get(Calendar.DAY_OF_MONTH))
}

internal fun calendarMillis(key: String?, utc: Boolean): Long? {
  val fields = key?.split('-')?.map { it.toIntOrNull() ?: return null } ?: return null
  if (fields.size != 3) return null
  return runCatching {
    calendarClock(utc).apply {
      clear()
      isLenient = false
      set(fields[0], fields[1] - 1, fields[2], if (utc) 0 else 12, 0, 0)
    }.timeInMillis
  }.getOrNull()
}

class ThestralCalendarView(context: Context, appContext: AppContext) :
  MaterialControlHost(context, appContext) {
  private val onDay by EventDispatcher<Map<String, Any>>()
  private val onIntrinsicSize by EventDispatcher<Map<String, Double>>()
  private var active: ThestralCalendarConfig? = null
  private lateinit var calendar: CalendarView
  private lateinit var select: MaterialButton
  private lateinit var column: LinearLayout
  private var reported = 0

  fun configure(next: ThestralCalendarConfig) {
    val old = active
    active = next
    val language = next.locale.takeIf { it.isNotEmpty() }?.let(Locale::forLanguageTag) ?: Locale.getDefault()
    if (old == null || old.dark != next.dark || old.locale != next.locale ||
      old.min != next.min || old.max != next.max) {
      if (old != null) unbind()
      val settings = Configuration(resources.configuration).apply { setLocale(language) }
      val theme = context.createConfigurationContext(settings).materialTheme(next.dark)
      calendar = CalendarView(theme)
      select = MaterialButton(theme).apply {
        isAllCaps = false
        setSingleLine(false)
      }
      column = LinearLayout(theme).apply {
        orientation = LinearLayout.VERTICAL
        addView(calendar, LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT)
        addView(select, LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT)
      }
      replace(column)
    }
    unbind()
    val accepted = calendarMillis(next.start, false)
    val today = calendarMillis(calendarKey(System.currentTimeMillis(), false), false)!!
    val cursor = accepted ?: today
    val last = calendarMillis(next.max, false)
    val lower = calendarMillis(next.min, false) ?: minOf(calendar.minDate, last ?: cursor, cursor)
    val upper = maxOf(lower, last ?: maxOf(calendar.maxDate, cursor))
    if (lower > calendar.maxDate) calendar.maxDate = upper
    calendar.minDate = lower
    calendar.maxDate = upper
    calendar.firstDayOfWeek = next.firstDay + 1
    calendar.isEnabled = next.enabled || next.readOnly
    val shown = cursor.coerceIn(lower, upper)
    if (calendarKey(calendar.date, false) != calendarKey(shown, false)) {
      calendar.setDate(shown, false, false)
    }
    calendar.contentDescription = listOfNotNull(next.label, next.emptyLabel?.takeIf { accepted == null })
      .joinToString(", ")
    select.visibility = if (accepted == null) View.VISIBLE else View.GONE
    select.isEnabled = next.enabled
    val date = DateFormat.getDateInstance(DateFormat.LONG, language).format(Date(shown))
    select.text = next.selectLabel?.replace("{date}", date) ?: date
    fun propose(key: String) {
      if (active !== next || !isAttachedToWindow) return
      // Restore the owner's cursor before emitting so a refusal needs no prop update.
      if (calendarKey(calendar.date, false) != calendarKey(shown, false)) {
        calendar.setOnDateChangeListener(null)
        calendar.setDate(shown, false, false)
        bind()
      }
      if (!next.enabled || key == next.start) return
      val picked = calendarMillis(key, false) ?: return
      if (picked in lower..upper) onDay(mapOf("revision" to next.revision, "day" to key))
    }
    proposal = ::propose
    if (isAttachedToWindow) bind()
    requestLayout()
  }

  private var proposal: ((String) -> Unit)? = null

  private fun bind() {
    val propose = proposal ?: return
    calendar.setOnDateChangeListener { _, y, m, d -> propose(calendarKey(y, m, d)) }
    select.setOnClickListener { propose(calendarKey(calendar.date, false)) }
  }

  private fun unbind() {
    if (!::calendar.isInitialized) return
    calendar.setOnDateChangeListener(null)
    select.setOnClickListener(null)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    bind()
  }

  override fun onDetachedFromWindow() {
    unbind()
    super.onDetachedFromWindow()
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
    if (::column.isInitialized) column.measure(
      MeasureSpec.makeMeasureSpec(measuredWidth, MeasureSpec.EXACTLY),
      MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)
    )
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    if (!::column.isInitialized || column.measuredHeight <= 0 || reported == column.measuredHeight) return
    reported = column.measuredHeight
    onIntrinsicSize(mapOf("height" to reported / resources.displayMetrics.density.toDouble()))
  }
}

class ThestralCalendarModule : Module() {
  private class Request(val config: ThestralCalendarConfig, val promise: Promise) {
    val tag = "thestral-calendar-range-${config.revision}"
    var picker: MaterialDatePicker<*>? = null
  }

  private val main = Handler(Looper.getMainLooper())
  private var active: Request? = null

  override fun definition() = ModuleDefinition {
    Name("ThestralCalendar")
    View(ThestralCalendarView::class) {
      Events("onDay", "onIntrinsicSize")
      Prop("configuration") { view: ThestralCalendarView, config: ThestralCalendarConfig ->
        view.configure(config)
      }
    }
    AsyncFunction("openRange") { config: ThestralCalendarConfig, promise: Promise ->
      active?.let { cancel(it) }
      val request = Request(config, promise)
      active = request
      show(request)
    }.runOnQueue(Queues.MAIN)
    Function("dismissRange") { revision: Int ->
      main.post { active?.takeIf { it.config.revision == revision }?.let { cancel(it) } }
      Unit
    }
    OnActivityEntersForeground {
      val request = active ?: return@OnActivityEntersForeground
      main.post {
        if (active !== request) return@post
        val activity = appContext.currentActivity as? FragmentActivity ?: return@post
        val restored = activity.supportFragmentManager.findFragmentByTag(request.tag)
        if (restored is MaterialDatePicker<*> && request.picker !== restored) {
          listen(request, restored)
        } else if (restored == null && (request.picker?.activity !== activity ||
            request.picker?.isAdded != true)) {
          // A destroyed activity can leave an old picker without a dismiss event.
          // There is no fragment to dismiss on the replacement activity.
          request.picker = null
          cancel(request)
        }
      }
    }
    OnActivityDestroys {
      val activity = appContext.currentActivity
      if (activity?.isFinishing == true) {
        main.post { active?.takeIf { it.picker?.activity === activity }?.let { cancel(it) } }
      }
    }
    OnDestroy { main.post { active?.let { cancel(it) } } }
  }

  private fun cancel(request: Request) {
    if (request !== active) return
    active = null
    request.picker?.dismissAllowingStateLoss()
    request.promise.resolve(mapOf("revision" to request.config.revision, "cancelled" to true))
  }

  private fun show(request: Request) {
    val config = request.config
    val manager = (appContext.currentActivity as? FragmentActivity)?.supportFragmentManager
    if (manager == null || manager.isDestroyed || manager.isStateSaved || !config.enabled || config.readOnly) {
      return cancel(request)
    }
    val start = calendarMillis(config.start, true)
    val end = calendarMillis(config.end, true)
    val lower = calendarMillis(config.min, true)
    val upper = calendarMillis(config.max, true)
    if (lower != null && upper != null && lower > upper) return cancel(request)
    val constraints = CalendarConstraints.Builder().setFirstDayOfWeek(config.firstDay + 1)
    val validators = mutableListOf<CalendarConstraints.DateValidator>()
    if (lower != null) validators.add(DateValidatorPointForward.from(lower))
    if (upper != null) validators.add(DateValidatorPointBackward.before(upper))
    if (validators.isNotEmpty()) constraints.setValidator(CompositeDateValidator.allOf(validators))
    val valid = start != null && end != null && start <= end &&
      start >= (lower ?: Long.MIN_VALUE) && end <= (upper ?: Long.MAX_VALUE)
    val cursor = (if (valid) start!! else MaterialDatePicker.todayInUtcMilliseconds())
      .coerceIn(lower ?: Long.MIN_VALUE, upper ?: Long.MAX_VALUE)
    constraints.setStart(lower ?: minOf(calendarMillis("1900-01-01", true)!!, cursor))
    constraints.setEnd(upper ?: maxOf(calendarMillis("2100-12-31", true)!!, cursor, if (valid) end!! else cursor))
    constraints.setOpenAt(cursor)
    val builder = MaterialDatePicker.Builder.dateRangePicker()
      .setTitleText(config.label)
      .setTheme(inputDialogTheme(config.dark))
      .setCalendarConstraints(constraints.build())
    if (valid) builder.setSelection(Pair(start!!, end!!))
    val picker = builder.build()
    listen(request, picker)
    picker.show(manager, request.tag)
  }

  private fun <S> listen(request: Request, picker: MaterialDatePicker<S>) {
    request.picker = picker
    // Range dialogs bypass the single-date input presenter. Apply the same
    // title spacing to both the initial view and any restored fragment view.
    picker.viewLifecycleOwnerLiveData.observe(picker) {
      picker.view?.let(::keepCalendarTitleInset)
    }
    picker.addOnPositiveButtonClickListener { selection ->
      val pair = selection as? Pair<*, *>
      val first = pair?.first as? Long
      val last = pair?.second as? Long
      if (active === request && request.picker === picker && picker.dialog?.isShowing == true &&
        picker.isAdded && !picker.parentFragmentManager.isStateSaved &&
        first != null && last != null && first <= last) {
        active = null
        request.promise.resolve(mapOf(
          "revision" to request.config.revision,
          "start" to calendarKey(first, true),
          "end" to calendarKey(last, true)
        ))
      }
    }
    picker.addOnDismissListener {
      if (request.picker === picker && active === request) {
        request.picker = null
        if (picker.activity?.isChangingConfigurations != true) cancel(request)
      }
    }
  }
}
