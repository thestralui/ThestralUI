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
    }, limits = { latest ?: config }, emit = emit)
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

// Material replaces the calendar fragment when the user switches from typing
// back to the grid. Fit each new grid, including the first one.
private object CalendarLayout : FragmentManager.FragmentLifecycleCallbacks() {
  override fun onFragmentViewCreated(fm: FragmentManager, f: Fragment, v: View, savedInstanceState: Bundle?) {
    fitMaterialWeekdays(v)
    val picker = f.parentFragment as? MaterialDatePicker<*> ?: return
    fitMaterialMonthPages(v) { picker.selection as? Long }
  }
}

// The trigger can sit outside the opening calendar or clock. A burst can last longer
// than one double-tap interval, so wait for a quiet interval after the last
// outside press. Leave Material's own inset listener and all actions intact.
private fun protectPickerEntry(picker: DialogFragment, root: View) {
  val dialog = picker.requireDialog()
  val window = dialog.window ?: return
  val original = window.callback ?: return
  val interval = ViewConfiguration.getDoubleTapTimeout().toLong()
  val guard = object : Window.Callback by original, Runnable {
    override fun dispatchTouchEvent(event: MotionEvent): Boolean {
      val decor = window.decorView
      if (event.actionMasked == MotionEvent.ACTION_OUTSIDE ||
        (event.actionMasked == MotionEvent.ACTION_DOWN &&
          (event.x < 0 || event.y < 0 || event.x >= decor.width || event.y >= decor.height))) {
        root.removeCallbacks(this)
        root.postDelayed(this, interval)
      }
      return original.dispatchTouchEvent(event)
    }

    override fun run() {
      if (window.callback === this) window.callback = original
      if (picker.dialog === dialog && picker.isCancelable) dialog.setCanceledOnTouchOutside(true)
    }
  }
  dialog.setCanceledOnTouchOutside(false)
  window.callback = guard
  root.postDelayed(guard, interval)
}

// A keyboard-to-dial transition changes visibility before the previous
// window bounds are replaced. Only a frame that could fit the whole dial
// can serve as the retained size for a later rotation.
internal fun canRetainDialBounds(oldWidth: Int, oldHeight: Int, diameter: Int): Boolean =
  diameter > 0 && oldWidth >= diameter && oldHeight >= diameter

// The activity handles rotation without recreating the active picker. Keep
// Material's original grid or dial and let a shorter window scroll over it.
private fun watchPickerViewport(picker: DialogFragment, root: View) {
  // Install before the short-lived outside-press guard so its restoration
  // keeps the same single-touch policy for the lifetime of the dialog.
  picker.dialog?.window?.guardSingleTouch()
  if (picker.isCancelable) protectPickerEntry(picker, root)
  if (picker is MaterialTimePicker) {
    val pane = root.resources.configuration
    val density = root.resources.displayMetrics.density
    fitMaterialClockTargets(root, (pane.screenWidthDp * density).toInt(), (pane.screenHeightDp * density).toInt())
    if (root is ConstraintLayout) MaterialTimeKeyboard(root).watch(picker.requireActivity().window.decorView, picker.dialog?.window)
    guardMaterialClock(picker, root)
    localizeMaterialClock(root)
    picker.dialog?.window?.let { window ->
      // Panning to the focused digits can leave all three actions covered.
      // Let Android place the entire window above the keyboard, including
      // on immediate reopen while the previous keyboard is disappearing.
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        window.attributes = window.attributes.apply {
          fitInsetsTypes = fitInsetsTypes or WindowInsets.Type.ime()
          // A floating window defaults to cursor-only pan on some tablets.
          @Suppress("DEPRECATION")
          softInputMode = (softInputMode and WindowManager.LayoutParams.SOFT_INPUT_MASK_ADJUST.inv()) or
            WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
        }
      }
      watchInputRotation(window.decorView, listOfNotNull(
        root.findViewById<View>(com.google.android.material.R.id.material_timepicker_mode_button),
        root.findViewById<View>(com.google.android.material.R.id.material_timepicker_cancel_button),
        root.findViewById<View>(com.google.android.material.R.id.material_timepicker_ok_button)
      ))
    }
  }
  val content = root.parent as? FrameLayout ?: return
  if (content.id != android.R.id.content) return
  val dial = root.findViewById<ViewGroup>(com.google.android.material.R.id.material_clock_face)
  var diameter = PlatformLayout.zero
  dial?.doOnLayout { diameter = it.width }
  var screenHeight = root.resources.configuration.screenHeightDp
  content.addOnLayoutChangeListener(object : View.OnLayoutChangeListener {
    override fun onLayoutChange(view: View, l: Int, t: Int, r: Int, b: Int,
      oldL: Int, oldT: Int, oldR: Int, oldB: Int) {
      val available = root.resources.configuration.screenHeightDp
      val fixed = (picker.dialog?.window?.attributes?.height ?: PlatformLayout.zero) > 0
      val smaller = available < screenHeight || fixed
      screenHeight = available
      // Window bounds and Resources can arrive in either order on rotation.
      // A shrinking, still visible dial needs its original frame even when
      // the configuration has not changed yet. Switching to text hides it.
      // A keyboard layout can shrink deliberately to clear the IME. Its
      // width and height must stay flexible for the switch back to a dial.
      if (dial != null && (!dial.isShown ||
          !canRetainDialBounds(oldR - oldL, oldB - oldT, maxOf(diameter, dial.width, dial.height)))) return
      if (b - t >= oldB - oldT || (!smaller && dial == null)) return
      content.removeOnLayoutChangeListener(this)
      content.post {
        if (!content.isAttachedToWindow || root.parent !== content) return@post
        val params = root.layoutParams
        content.removeView(root)
        if (dial != null) retainMaterialDial(dial, diameter)
        val columns = dial?.let { retainedClockColumns(root, it, oldR - oldL, oldB - oldT) }
        // The clock's action margin runs into the template's own padding.
        // Use the viewport as the clipping boundary for those last pixels.
        if (picker is MaterialTimePicker && root is ViewGroup) root.clipToPadding = false
        val viewport = object : ScrollView(root.context) {
          // Material replaces its chip delegates as the clock mode changes.
          // Observe the native event here so its localized actions survive.
          override fun onRequestSendAccessibilityEvent(child: View, event: AccessibilityEvent): Boolean {
            val accepted = super.onRequestSendAccessibilityEvent(child, event)
            if (accepted && dial != null && event.eventType == AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED) {
              revealClockValue(root, height)
            }
            return accepted
          }

          override fun measureChildWithMargins(child: View, widthSpec: Int, widthUsed: Int,
            heightSpec: Int, heightUsed: Int) {
            if (columns != null) {
              // Android first probes a floating window at its preferred dialog
              // width. Report the full content width on that pass so the
              // parent can retry at the available pane width.
              val wrap = picker.dialog?.window?.attributes?.width == ViewGroup.LayoutParams.WRAP_CONTENT
              val width = if (wrap && MeasureSpec.getMode(widthSpec) == MeasureSpec.AT_MOST)
                (resources.configuration.screenWidthDp * resources.displayMetrics.density).roundToInt()
              else MeasureSpec.getSize(widthSpec)
              if (columns(width - widthUsed, MeasureSpec.getSize(heightSpec) - heightUsed)) return
            }
            // An unbounded first pass collapses the recycled month to a
            // single week. Use the last complete grid and dial measurements.
            child.measure(MeasureSpec.makeMeasureSpec(oldR - oldL, MeasureSpec.EXACTLY),
              MeasureSpec.makeMeasureSpec(oldB - oldT, MeasureSpec.EXACTLY))
          }
        }
        viewport.isFillViewport = true
        viewport.minimumWidth = oldR - oldL
        viewport.addView(root, FrameLayout.LayoutParams(params.width, ViewGroup.LayoutParams.WRAP_CONTENT))
        if (dial != null) {
          // Reader focus can reach the footer while the dial fills the window.
          // Preserve Material's delegates and reveal only on a new focus event.
          for (id in listOf(com.google.android.material.R.id.material_timepicker_mode_button,
            com.google.android.material.R.id.material_timepicker_cancel_button,
            com.google.android.material.R.id.material_timepicker_ok_button)) {
            root.findViewById<View>(id)?.inputIdentifier(null, revealOnFocus = true)
          }
          val clock = root.findViewById<View>(com.google.android.material.R.id.material_timepicker_view)
          viewport.addOnLayoutChangeListener { _, _, top, _, end, _, oldTop, _, oldEnd ->
            val height = end - top
            if (height == oldEnd - oldTop || height < dial.height || !dial.isShown) return@addOnLayoutChangeListener
            // The retained portrait title can push the last three hours past
            // the window edge. Start at the time controls when they fit with
            // the dial. Leave subsequent scrolling and keyboard mode alone.
            val face = Rect()
            dial.getDrawingRect(face)
            viewport.offsetDescendantRectToMyCoords(dial, face)
            val reveal = face.top + face.height() - height
            if (reveal > viewport.scrollY) viewport.scrollTo(viewport.scrollX, maxOf(clock.top, reveal))
          }
        }
        content.addView(viewport, params)
        val months = root.findViewById<ViewGroup>(com.google.android.material.R.id.mtrl_calendar_months)
        if (months != null) {
          for (i in 0 until months.childCount) months.getChildAt(i).forceLayout()
        }
      }
    }
  })
}

internal fun showInputDate(
  manager: FragmentManager,
  context: Context,
  config: InputConfiguration,
  present: (DialogFragment) -> Unit,
  canAccept: () -> Boolean = { true },
  limits: () -> InputConfiguration = { config },
  emit: (String) -> Unit
) {
  val min = config.min?.toLong() ?: Long.MIN_VALUE
  val max = (config.max?.toLong() ?: Long.MAX_VALUE).coerceAtLeast(min)
  // The opening month, calendar bounds and clock must use the same legal date.
  // A single supplied bound can lie beyond Material's default 1900–2100 range.
  val day = Calendar.getInstance().apply {
    timeInMillis = (config.value.toLongOrNull() ?: timeInMillis).coerceIn(min, max)
  }
  val theme = inputDialogTheme(config.dark)
  val title = config.titleTypography?.attributed(context, config.label) ?: config.label
  val positive = config.typography?.attributed(context, context.getString(android.R.string.ok))
  val negative = config.typography?.attributed(context, context.getString(android.R.string.cancel))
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
      private var watched: View? = null

      override fun onCreate(owner: LifecycleOwner) {
        if (picker is MaterialDatePicker<*>) {
          picker.childFragmentManager.registerFragmentLifecycleCallbacks(CalendarLayout, false)
        }
      }

      override fun onStart(owner: LifecycleOwner) {
        protectFloatingStatusContrast(picker.dialog?.window, !config.dark)
        picker.view?.let { root ->
          fitMaterialPickerLayout(root, config)
          if (watched !== root) {
            watchPickerViewport(picker, root)
            watched = root
          }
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
    emit(day.timeInMillis.coerceIn(lower, upper).toString())
  }
  fun time() {
    if (manager.isStateSaved || manager.isDestroyed) return
    val timeTheme = if (config.dark) R.style.ThestralTimeDark else R.style.ThestralTimeLight
    val picker = MaterialTimePicker.Builder().setTheme(timeTheme).setTitleText(title)
      .apply {
        positive?.let { setPositiveButtonText(it) }
        negative?.let { setNegativeButtonText(it) }
      }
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
  val picker = MaterialDatePicker.Builder.datePicker().setTheme(theme).setTitleText(title)
    .apply {
      positive?.let { setPositiveButtonText(it) }
      negative?.let { setNegativeButtonText(it) }
    }
    .setSelection(selection).setCalendarConstraints(constraints.build()).build()
  picker.addOnPositiveButtonClickListener { value ->
    if (!accept(picker)) return@addOnPositiveButtonClickListener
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

private fun inputAlert(context: Context): MaterialAlertDialogBuilder {
  // Material resolves its tall-window insets just once. A dialog opened in
  // portrait otherwise reserves 80 dp at each edge even after rotation.
  val resources = context.resources
  val natural = resources.getDimensionPixelSize(com.google.android.material.R.dimen.mtrl_alert_dialog_background_inset_top)
  val compact = (PlatformLayout.dialogInset * resources.displayMetrics.density).roundToInt() / 2
  val inset = minOf(natural, compact)
  return MaterialAlertDialogBuilder(context).setBackgroundInsetTop(inset).setBackgroundInsetBottom(inset)
}

private fun AlertDialog.prepareInputActions() {
  window?.guardSingleTouch()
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
  val adapter = object : ArrayAdapter<String>(themed, com.google.android.material.R.layout.mtrl_alert_select_dialog_singlechoice,
    android.R.id.text1, choices.map { it.label }) {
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
          list.getChildAt(index).inputIdentifier(choices.getOrNull(first + index)?.testID, revealOnFocus = true)
        }
      }
    }

    override fun getView(position: Int, convertView: View?, parent: ViewGroup): View =
      super.getView(position, convertView, parent).also { row ->
        if (parent is ListView) bindIdentifiers(parent)
        row.findViewById<TextView>(android.R.id.text1)?.let { config.typography?.applyTo(it) }
      }
  }
  return inputAlert(themed).setTitle(config.label)
    .setSingleChoiceItems(adapter, config.options.indexOfFirst { it.value == config.value }) { window, i ->
      if (window is AlertDialog && window.isShowing) {
        window.dismiss()
        emit(choices[i].value)
      }
    }.setNegativeButton(android.R.string.cancel, null).create().apply {
      create()
      prepareInputActions()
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
    hint = "#RRGGBB"
    // Keep every pasted digit visible at large type. The native error
    // caption and indicator explain the problem without narrowing the input.
    errorIconDrawable = null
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
  layout.addView(field)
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
  for (label in labels) {
    val row = LinearLayout(context).apply {
      gravity = Gravity.CENTER_VERTICAL
      layout.addView(this)
    }
    row.addView(label, LinearLayout.LayoutParams(labelWidth, ViewGroup.LayoutParams.WRAP_CONTENT))
    channels += MaterialRangeSlider(context) {
      if (!syncing) {
        val rgb = Color.rgb(channels[0].value.toInt(), channels[1].value.toInt(), channels[2].value.toInt())
        input.setText(String.format(Locale.ROOT, "#%06X", rgb and 0xffffff))
      }
    }.apply {
      contentDescription = label.text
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
  // Android scales the entire dialog during entry, including the virtual
  // slider thumbs and action bounds published to accessibility services.
  // Fade in at full size so each 48 dp target is usable on the first frame.
  dialog.window?.setWindowAnimations(R.style.ThestralColorDialogMotion)
  dialog.show()
  dialog.prepareInputActions()
  dialog.window?.let { watchInputRotation(it.decorView, channels) }
  // A custom MATCH_PARENT editor otherwise stretches across the tablet.
  // Cap the surface, leaving the dialog drawable's own insets outside it.
  dialog.window?.let { window ->
    val insets = android.graphics.Rect()
    window.decorView.background?.getPadding(insets)
    val limit = (PlatformLayout.dialogMaxWidth * density).roundToInt() + insets.left + insets.right
    var screenWidth = PlatformLayout.zero
    fun fitWidth() {
      val pane = context.resources.configuration
      val next = (pane.screenWidthDp * density).toInt()
      if (next <= 0 || screenWidth == next && window.attributes.width in 1..minOf(next, limit)) return
      screenWidth = next
      // Restoring WRAP_CONTENT can resolve the dialog's minimum fraction
      // against the previous landscape display. Resolve it against this pane
      // instead, and keep Material's outer insets inside its real width.
      val width = if (next >= limit) limit else {
        val attr = if (pane.screenWidthDp > pane.screenHeightDp) android.R.attr.windowMinWidthMajor
          else android.R.attr.windowMinWidthMinor
        val minimum = TypedValue()
        dialog.context.theme.resolveAttribute(attr, minimum, true)
        when (minimum.type) {
          TypedValue.TYPE_FRACTION -> minimum.getFraction(next.toFloat(), next.toFloat()).toInt()
          TypedValue.TYPE_DIMENSION -> minimum.getDimension(context.resources.displayMetrics).roundToInt()
          else -> next
        }.takeIf { it in 1..next } ?: next
      }
      if (window.attributes.width != width) window.setLayout(width, window.attributes.height)
    }
    fitWidth()
    editor.addOnLayoutChangeListener { _, l, t, r, b, oldL, oldT, oldR, oldB ->
      fitWidth()
      if (r - l != oldR - oldL || b - t != oldB - oldT) {
        // ScrollView follows keyboard focus during resize, but Material's
        // adjustable thumb is a virtual reader target. Wait for the final
        // row heights and reveal only the channel that still owns focus.
        OneShotPreDrawListener.add(editor) {
          val focused = channels.firstOrNull { channel ->
            channel.accessibilityNodeProvider?.findFocus(AccessibilityNodeInfo.FOCUS_ACCESSIBILITY) != null
          }
          if (focused != null) {
            val bounds = Rect()
            focused.getDrawingRect(bounds)
            focused.requestRectangleOnScreen(bounds, true)
          }
        }
      }
    }
  }
  dialog.applyInputTitle(config.titleTypography)
  val colors = inputActionColors(context, config.dark)
  for (which in listOf(AlertDialog.BUTTON_POSITIVE, AlertDialog.BUTTON_NEGATIVE)) {
    dialog.getButton(which).let { button ->
      config.typography?.applyTo(button)
      button.setTextColor(colors)
    }
  }
  refresh()
  // The default positive listener posts the action and dismissal separately.
  // Consume the visible editor synchronously before another activation arrives.
  dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener { button ->
    if (dialog.isShowing && button.isEnabled) {
      dialog.dismiss()
      emit(String.format(Locale.ROOT, "#%06x", color and 0xffffff))
    }
  }
  protectFloatingStatusContrast(dialog.window, !config.dark)
  return dialog
}
