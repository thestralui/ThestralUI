package ui.thestral.presentation

import android.graphics.Paint
import android.graphics.Rect
import android.os.Build
import android.text.InputType
import android.text.method.DigitsKeyListener
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.Window
import android.view.WindowInsets
import android.view.WindowManager
import android.view.ViewStub
import android.view.ViewTreeObserver
import android.widget.TextView
import androidx.constraintlayout.widget.ConstraintLayout
import androidx.core.view.AccessibilityDelegateCompat
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.core.view.allViews
import androidx.core.view.doOnLayout
import androidx.core.widget.doAfterTextChanged
import com.google.android.material.R
import com.google.android.material.chip.Chip
import com.google.android.material.textfield.TextInputLayout
import java.text.DecimalFormatSymbols
import kotlin.math.floor
import kotlin.math.roundToInt

// Material's time presenter replaces the editable node text with the unit.
// Keep EditText's live digits, selection and actions, with the localized
// unit available separately even while the user clears the value.
private class TimeFieldDelegate(private val label: TextView) : AccessibilityDelegateCompat() {
  override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfoCompat) {
    super.onInitializeAccessibilityNodeInfo(host, info)
    info.hintText = label.text
    // Android omits the cursor when the last digit is deleted.
    val field = host as TextView
    if (field.selectionStart >= 0 && field.selectionEnd >= 0) {
      info.setTextSelection(field.selectionStart, field.selectionEnd)
    }
  }
}

// Android can pan a focused EditText inside its fixed frame to expose
// the cursor. With Arabic fallback metrics this moves the digits above
// the matching Material chip. Use the visible peer as the live baseline
// reference, leaving horizontal cursor movement and the IME untouched.
private class TimeDigitAlignment(editor: View) : ViewTreeObserver.OnPreDrawListener {
  private val fields = editor.allViews.filterIsInstance<TextInputLayout>().mapNotNull { it.editText }.toList()
  private val chips = editor.allViews.filterIsInstance<Chip>().toList()
  private val metrics = Paint.FontMetricsInt()

  init {
    // TextView can reveal the cursor after our pre-draw callback on a
    // second edit. Correct that pan immediately, retaining its horizontal
    // position. A script change can also move the baseline without a pan.
    for (field in fields) {
      field.doAfterTextChanged { align(field) }
      field.setOnScrollChangeListener { _, _, y, _, previousY ->
        if (y != previousY) align(field)
      }
    }
  }

  private fun baseline(digits: CharSequence, chip: Chip): Int {
    // The number pad can send ASCII while the other value uses a fallback
    // font for local numerals. Centre the primary font's line as Material
    // does for an unpadded chip displaying the same ASCII digits.
    if (!chip.includeFontPadding && digits.isNotEmpty() && digits.all { it in '0'..'9' } &&
      chip.text.any { it.isDigit() && it !in '0'..'9' }) {
      chip.paint.getFontMetricsInt(metrics)
      val line = metrics.descent - metrics.ascent
      if (line in 1..chip.height) return (chip.height - line) / 2 - metrics.ascent
    }
    return chip.baseline - chip.scrollY
  }

  private fun align(field: TextView) {
    if (!field.isShown || field.height <= 0) return
    val chip = chips.firstOrNull { it.isShown && it.height == field.height } ?: return
    if (field.baseline < 0 || chip.baseline < 0 || field.textSize != chip.textSize) return
    val offset = field.baseline - baseline(field.text, chip)
    if (field.scrollY != offset) field.scrollTo(field.scrollX, offset)
  }

  override fun onPreDraw(): Boolean {
    fields.firstOrNull { it.isShown }?.let(::align)
    return true
  }
}

// Material supplies the display and editor sizes in dp. Follow Android's
// font curve within the fixed two-digit slots. Use one size for every value
// so changing hour, input method or digit script cannot move the baseline.
private fun scaleClockValues(root: View): Float? {
  val hour = root.findViewById<Chip>(R.id.material_hour_tv) ?: return null
  val minute = root.findViewById<Chip>(R.id.material_minute_tv) ?: return null
  val metrics = hour.resources.displayMetrics
  val initial = hour.textSize
  val preferred = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, initial / metrics.density, metrics)
  if (preferred <= initial) return null
  val zero = DecimalFormatSymbols.getInstance(hour.textLocale).zeroDigit
  val paint = hour.paint
  var widest = PlatformLayout.zero.toFloat()
  for (digit in 0..9) {
    widest = maxOf(widest, paint.measureText(digit.toString()), paint.measureText((zero + digit).toString()))
  }
  // Material applies the drawable's horizontal insets to the TextView
  // only after the presenter sets its first value. A blank chip can
  // otherwise size the digits against the full background rectangle.
  fun digitWidth(chip: Chip): Int {
    val start = (chip.chipStartPadding + chip.textStartPadding).roundToInt()
    val end = (chip.chipEndPadding + chip.textEndPadding).roundToInt()
    return chip.layoutParams.width - maxOf(start, chip.compoundPaddingStart) -
      maxOf(end, chip.compoundPaddingEnd)
  }
  val width = minOf(digitWidth(hour), digitWidth(minute))
  val height = hour.layoutParams.height - hour.compoundPaddingTop - hour.compoundPaddingBottom
  val line = paint.descent() - paint.ascent()
  if (width <= 0 || height <= 0 || widest <= 0f || line <= 0f) return null
  val size = floor(minOf(preferred, initial * width / (2 * widest), initial * height / line))
  if (size <= initial) return null
  hour.setTextSize(TypedValue.COMPLEX_UNIT_PX, size)
  minute.setTextSize(TypedValue.COMPLEX_UNIT_PX, size)
  return size
}

private fun prepareTimeDigits(editor: View, size: Float?) {
  if (size != null) {
    for (chip in editor.allViews.filterIsInstance<Chip>()) chip.setTextSize(TypedValue.COMPLEX_UNIT_PX, size)
  }
  for (input in editor.allViews.filterIsInstance<TextInputLayout>()) {
    val field = input.editText ?: continue
    if (size != null) field.setTextSize(TypedValue.COMPLEX_UNIT_PX, size)
    val label = input.findViewById<TextView>(R.id.material_label)
    // The presenter installs its own delegate after the stub inflates.
    if (label != null) field.doOnLayout {
      ViewCompat.setAccessibilityDelegate(field, TimeFieldDelegate(label))
    }
    // Android 15 reserves a full line of the locale's reference script
    // for editable text. Match the chip in this fixed, two-digit slot.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM) {
      field.setLocalePreferredLineHeightForMinimumUsed(false)
    }
    // The localized digit listener can request a text keyboard and reject
    // ASCII digits from a number pad. Keep Material's range and length filters.
    val locale = field.imeHintLocales?.get(0) ?: field.textLocale
    val zero = DecimalFormatSymbols.getInstance(locale).zeroDigit
    if (zero == '0') continue
    val digits = buildString {
      append("0123456789")
      for (digit in 0..9) append(zero + digit)
    }
    field.keyListener = DigitsKeyListener.getInstance(digits)
    field.setRawInputType(InputType.TYPE_CLASS_NUMBER)
  }
}

// The activity can be between attachments while the window still knows
// the IME bounds. During resize either source can lead the other.
internal fun clockKeyboardHeight(host: Int?, window: Int): Int =
  if (host == null) window else maxOf(host, window)

// The system can still center the dialog in the pre-keyboard frame.
// Anchor from the top only after an actual overlap. The absolute inset
// stays stable when WindowManager subsequently updates its own center.
internal fun clockKeyboardInset(available: Rect, top: Int, height: Int, anchored: Boolean): Int? {
  if (height !in 1..available.height()) return null
  if (!anchored && top >= available.top && top + height <= available.bottom) return null
  return (available.height() - height) / 2
}

// A floating time picker pans to the focused digit, even if that leaves
// its confirmation row behind the IME. Keep Material's original editors,
// listeners and selection. In a wide, short pane move the editor beside
// the title and actions until there is room for the normal layout again.
internal class MaterialTimeKeyboard(private val root: ConstraintLayout) {
  private val title = root.findViewById<View>(R.id.header_title)
  private val mode = root.findViewById<View>(R.id.material_timepicker_mode_button)
  private val cancel = root.findViewById<View>(R.id.material_timepicker_cancel_button)
  private val ok = root.findViewById<View>(R.id.material_timepicker_ok_button)
  private val frame = Rect()
  private val gap = (PlatformLayout.pickerGap * root.resources.displayMetrics.density).roundToInt()
  private var compact: Compact? = null
  private var alignment: TimeDigitAlignment? = null
  private var watching = false

  private fun prepareEditor(editor: View, size: Float?) {
    prepareTimeDigits(editor, size)
    // Cursor reveal can scroll a field independently of the newer
    // locale-specific line height setting.
    val listener = TimeDigitAlignment(editor)
    alignment = listener
    if (watching) root.viewTreeObserver.addOnPreDrawListener(listener)
  }

  private class Compact(val stackedHeight: Int, val requiredWidth: Int,
    val fit: (Int) -> Unit, val restore: () -> Unit)

  fun watch(host: View, window: Window? = null) {
    // A picker can start in keyboard mode or inflate the fields later when
    // the user leaves the dial. Configure them before the first IME request.
    val size = scaleClockValues(root)
    val input = root.findViewById<View>(R.id.material_textinput_timepicker)
    if (input is ViewStub) input.setOnInflateListener { _, editor -> prepareEditor(editor, size) }
    else if (input != null) prepareEditor(input, size)

    // The floating window pans independently as the keyboard and divider
    // move. Its own visible frame can still include the covered actions.
    val gravity = window?.attributes?.gravity ?: Gravity.CENTER
    val offset = window?.attributes?.y ?: 0
    var anchored = false
    val location = IntArray(2)
    fun position() {
      if (window == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.R || !root.isAttachedToWindow) return
      val decor = window.decorView
      val ime = WindowInsets.Type.ime()
      val hostInsets = host.rootWindowInsets
      val shown = hostInsets?.isVisible(ime) == true || decor.rootWindowInsets?.isVisible(ime) == true
      val input = root.findViewById<View>(R.id.material_textinput_timepicker)
      val editing = input != null && input !is ViewStub && input.isShown
      val inset = if (shown && editing) {
        // Activity content may already have resized. Subtract the IME
        // once from the full window bounds, including in split screen.
        val metrics = host.context.getSystemService(WindowManager::class.java)?.currentWindowMetrics
        if (metrics != null) {
          val keyboard = clockKeyboardHeight(hostInsets?.getInsets(ime)?.bottom, metrics.windowInsets.getInsets(ime).bottom)
          if (keyboard > 0) frame.bottom = minOf(frame.bottom, metrics.bounds.bottom - keyboard)
        }
        decor.getLocationOnScreen(location)
        clockKeyboardInset(frame, location[1], decor.height, anchored)
      } else null
      if (inset == null && !anchored) return
      anchored = inset != null
      val target = if (anchored) (gravity and Gravity.VERTICAL_GRAVITY_MASK.inv()) or Gravity.TOP else gravity
      val params = window.attributes
      if (params.gravity == target && params.y == (inset ?: offset)) return
      params.gravity = target
      params.y = inset ?: offset
      window.attributes = params
    }
    val observer = ViewTreeObserver.OnGlobalLayoutListener {
      host.getWindowVisibleDisplayFrame(frame)
      position()
      fit(frame.width(), frame.height())
    }
    // Rotation can temporarily reparent the original picker into a scroll
    // viewport. Follow the same views for the full lifetime of the dialog.
    val listener = object : View.OnAttachStateChangeListener {
      override fun onViewAttachedToWindow(view: View) {
        watching = true
        alignment?.let { view.viewTreeObserver.addOnPreDrawListener(it) }
        view.viewTreeObserver.addOnGlobalLayoutListener(observer)
        host.viewTreeObserver.addOnGlobalLayoutListener(observer)
      }

      override fun onViewDetachedFromWindow(view: View) {
        watching = false
        alignment?.let { view.viewTreeObserver.removeOnPreDrawListener(it) }
        host.viewTreeObserver.removeOnGlobalLayoutListener(observer)
        view.viewTreeObserver.removeOnGlobalLayoutListener(observer)
      }
    }
    root.addOnAttachStateChangeListener(listener)
    if (root.isAttachedToWindow) listener.onViewAttachedToWindow(root)
  }

  fun fit(width: Int, height: Int) {
    // Material inflates the text editor only when keyboard mode is first used.
    val editor = root.findViewById<View>(R.id.material_textinput_timepicker)
    val editing = editor != null && editor !is ViewStub && editor.visibility == View.VISIBLE
    compact?.let {
      if (!editing || width < it.requiredWidth || height >= it.stackedHeight) {
        it.restore()
        compact = null
      } else it.fit(height)
      return
    }
    if (!editing || editor.width == 0 || height <= 0 || root.isLayoutRequested) return
    // WindowManager can constrain the root to the available height before
    // this callback. Its measured height then fits even when the editor and
    // actions overlap. Include the complete space between the constraints.
    val slot = editor.layoutParams as ConstraintLayout.LayoutParams
    val start = if (slot.topToBottom == title.id) title.bottom else root.paddingTop
    val editorEnd = start + slot.topMargin + editor.height + slot.bottomMargin
    val stackedHeight = root.height + (editorEnd - mode.top).coerceAtLeast(PlatformLayout.zero)
    if (height >= stackedHeight) return

    val actionWidth = mode.width + cancel.width + ok.width + 2 * gap
    val column = maxOf(actionWidth, title.width)
    val row = maxOf(mode.height, cancel.height, ok.height)
    val stack = title.height + gap + row
    val body = maxOf(stack, editor.height)
    val padding = Rect(root.paddingLeft, root.paddingTop, root.paddingRight, root.paddingBottom)
    val needed = column + editor.width + 5 * gap + padding.left + padding.right
    val requiredHeight = body + padding.top + padding.bottom
    if (width < needed + 2 * gap || requiredHeight > height) return
    val original = listOf(title, mode, cancel, ok, editor).associateWith { it.layoutParams }
    // ConstraintLayout can omit the last child's end margin when wrapping.
    // Put the insets on the container and spend only spare height on padding
    // as the keyboard or split-screen divider moves.
    fun fitInsets(available: Int) {
      val edge = ((available - requiredHeight) / 2).coerceIn(PlatformLayout.zero, gap)
      val inset = 2 * gap
      if (root.paddingTop == padding.top + edge && root.paddingLeft == padding.left + inset) return
      root.setPadding(padding.left + inset, padding.top + edge, padding.right + inset, padding.bottom + edge)
    }
    compact = Compact(stackedHeight, needed + 2 * gap, ::fitInsets) {
      root.setPadding(padding.left, padding.top, padding.right, padding.bottom)
      for ((view, params) in original) view.layoutParams = params
    }
    fitInsets(height)

    fun place(view: View, start: Int, top: Int, width: Int = view.width) {
      view.layoutParams = ConstraintLayout.LayoutParams(width, view.height).apply {
        startToStart = ConstraintLayout.LayoutParams.PARENT_ID
        topToTop = ConstraintLayout.LayoutParams.PARENT_ID
        marginStart = start
        topMargin = top
      }
    }
    val top = (body - stack) / 2
    val actions = top + title.height + gap
    place(title, PlatformLayout.zero, top, column)
    place(mode, PlatformLayout.zero, actions + (row - mode.height) / 2)
    place(cancel, column - ok.width - gap - cancel.width, actions + (row - cancel.height) / 2)
    place(ok, column - ok.width, actions + (row - ok.height) / 2)
    place(editor, column + gap, (body - editor.height) / 2)
    val last = editor.layoutParams as ConstraintLayout.LayoutParams
    last.endToEnd = ConstraintLayout.LayoutParams.PARENT_ID
    last.bottomToBottom = ConstraintLayout.LayoutParams.PARENT_ID
    last.bottomMargin = last.topMargin
  }
}
