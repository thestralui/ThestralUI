package ui.thestral.presentation

import android.graphics.Rect
import android.os.Bundle
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Checkable
import android.widget.FrameLayout
import android.widget.GridView
import android.widget.LinearLayout
import android.widget.ListAdapter
import android.widget.TextView
import androidx.constraintlayout.widget.ConstraintLayout
import androidx.core.view.AccessibilityDelegateCompat
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.core.view.allViews
import androidx.core.view.doOnLayout
import androidx.core.widget.TextViewCompat
import androidx.recyclerview.widget.RecyclerView
import com.google.android.material.R
import com.google.android.material.button.MaterialButton
import com.google.android.material.button.MaterialButtonToggleGroup
import com.google.android.material.chip.Chip
import com.google.android.material.timepicker.MaterialTimePicker
import java.util.Locale
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

// Material truncates the hand angle to whole degrees before rounding it
// to an hour. Keep the entire label inside its sector, even where the
// boundary between 1 and 2 moves from 45° to 44°. Project the corner onto
// the normal to that boundary and allow a pixel for layout rounding.
internal fun fitMaterialClockTargets(root: View, availableWidth: Int, availableHeight: Int) {
  val clock = root.findViewById<ViewGroup>(R.id.material_timepicker_view) ?: return
  val face = clock.findViewById<ViewGroup>(R.id.material_clock_face) ?: return
  if (face.parent !== clock || face.isLaidOut) return
  val periods = clock.findViewById<MaterialButtonToggleGroup>(R.id.material_clock_period_toggle)
  val dual = periods?.visibility == View.GONE
  if (!dual && clock.visibility != View.VISIBLE) return
  val resources = clock.resources
  val touch = resources.getDimensionPixelSize(R.dimen.mtrl_min_touch_target_size)
  val padding = resources.getDimensionPixelSize(R.dimen.material_clock_hand_padding)
  val step = Math.PI / 6
  val edge = Math.PI / 4 - Math.toRadians(1.0)
  val half = touch / 2.0 + PlatformLayout.minimumFittingDimension
  val radius = ceil(half * (cos(edge) + sin(edge)) / sin(edge - step)).toInt()
  val gap = (PlatformLayout.pickerGap * resources.displayMetrics.density).roundToInt()
  // The inner and outer hours need three target widths on either side
  // of the centre column. Leave room for the native hand and its padding.
  val diameter = if (dual) 7 * touch + 3 * gap else 2 * (radius + padding) + touch
  val width = availableWidth - 4 * gap
  val height = availableHeight - 4 * gap
  if (width < diameter || height < diameter) return

  // Leave the native compact template alone when a wider or taller face
  // would displace a value, title or action. Landscape uses a side column.
  if (periods?.orientation == LinearLayout.HORIZONTAL) {
    // Material caches the segmented corners on the first measure, before
    // the dialog can inherit RTL. Reapply the native join size once the
    // button order has resolved so the outer ends stay rounded.
    periods.doOnLayout {
      if (periods.layoutDirection == View.LAYOUT_DIRECTION_RTL) {
        periods.setInnerCornerSize(periods.innerCornerSize)
      }
    }
  }
  // Material opens a 24-hour picker in keyboard mode. The dialog skips its
  // hidden clock, so measure that subtree directly before its first draw.
  val hidden = clock.visibility != View.VISIBLE
  val template = if (hidden) clock else root
  template.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.AT_MOST),
    View.MeasureSpec.makeMeasureSpec(height, View.MeasureSpec.AT_MOST))
  if (face.measuredWidth <= 0 || face.measuredWidth >= diameter) return
  val side = (face.layoutParams as? ConstraintLayout.LayoutParams)?.startToEnd != ConstraintLayout.LayoutParams.UNSET
  val extra = diameter - face.measuredWidth
  val wider = if (side) extra else maxOf(PlatformLayout.zero, diameter - clock.measuredWidth)
  val params = clock.layoutParams as? ViewGroup.MarginLayoutParams ?: return
  val inset = if (dual) gap else 2 * gap
  val required = wider + if (hidden) clock.measuredWidth + params.leftMargin + params.rightMargin
    else root.measuredWidth
  val originalHeight = if (hidden) clock.measuredHeight + params.topMargin + params.bottomMargin +
    root.findViewById<View>(R.id.material_timepicker_mode_button).minimumHeight else root.measuredHeight
  val spare = if (side) PlatformLayout.zero else
    (params.leftMargin - inset).coerceAtLeast(0) + (params.rightMargin - inset).coerceAtLeast(0)
  val room = minOf(width - required + spare, height - originalHeight - extra - touch)
  if (room < 0) return
  // On larger displays keep the full ink of enlarged two-digit hours in
  // their own targets. On the compact face the right stroke of 10 can
  // otherwise reach into the top of 22 at double text size.
  val growth = if (dual) minOf(room, 8 * touch - diameter) else PlatformLayout.zero
  if (!side) {
    // Keep the original side margins where possible. On narrower screens
    // retain a full dialog inset and leave a gap above the action row.
    if (required + growth > width) {
      params.leftMargin = minOf(params.leftMargin, inset)
      params.rightMargin = minOf(params.rightMargin, inset)
    }
    params.bottomMargin = minOf(params.bottomMargin, gap)
    clock.layoutParams = params
  }
  retainMaterialDial(face, diameter + growth)
}

// Material 1.13 measures the face against the current display on every pass,
// but calculates its hand radius only on the first draw. Keep the same square
// inside the scrolling dialog. The native dial still positions its own labels
// around the centre, including the second ring of a 24-hour clock.
internal fun retainMaterialDial(face: ViewGroup, diameter: Int) {
  if (diameter <= 0) return
  val clock = face.parent as? ConstraintLayout ?: return
  val hand = face.findViewById<View>(R.id.material_clock_hand) ?: return
  val centre = face.findViewById<View>(R.id.circle_center) ?: return
  val slot = face.layoutParams
  val index = clock.indexOfChild(face)
  clock.removeView(face)
  val square = object : FrameLayout(face.context) {
    override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
      // ClockFaceView ignores even EXACTLY when its display gets shorter.
      face.layout(PlatformLayout.zero, PlatformLayout.zero, width, height)
    }
  }
  square.id = View.generateViewId()
  square.addView(face, FrameLayout.LayoutParams(diameter, diameter))
  slot.width = diameter
  slot.height = diameter
  clock.addView(square, index, slot)
  for (view in listOf(centre, hand)) {
    view.layoutParams = (view.layoutParams as ConstraintLayout.LayoutParams).apply {
      startToStart = ConstraintLayout.LayoutParams.UNSET
      endToEnd = ConstraintLayout.LayoutParams.UNSET
      bottomToBottom = ConstraintLayout.LayoutParams.UNSET
      leftToLeft = ConstraintLayout.LayoutParams.PARENT_ID
      topToTop = ConstraintLayout.LayoutParams.PARENT_ID
      if (view === hand) {
        width = diameter
        height = diameter
      } else {
        leftMargin = diameter / 2
        topMargin = diameter / 2
      }
    }
  }
}

// A retained portrait picker can be taller than the rotated phone even
// when there is room beside the dial for the entire value and action stack.
// Keep the same views, listeners and hand radius. Only swap constraints
// while the window fits a second column and the native dial is active.
internal fun retainedClockColumns(root: View, face: View, originalWidth: Int,
  originalHeight: Int): ((Int, Int) -> Boolean)? {
  val clock = root.findViewById<View>(R.id.material_timepicker_view) ?: return null
  val row = clock.findViewById<View>(R.id.material_clock_display_and_toggle) ?: return null
  val square = face.parent as? FrameLayout ?: return null
  val position = square.layoutParams as? ConstraintLayout.LayoutParams ?: return null
  if (square.parent !== clock || position.topToBottom != row.id) return null
  val diameter = position.height
  val gap = (PlatformLayout.pickerGap * root.resources.displayMetrics.density).roundToInt()
  val extra = diameter + 2 * gap
  val width = originalWidth + extra
  val height = maxOf(extra, originalHeight - diameter) + root.paddingTop + root.paddingBottom
  val parent = ConstraintLayout.LayoutParams.PARENT_ID
  val unset = ConstraintLayout.LayoutParams.UNSET
  val changes = mutableListOf<(Boolean) -> Unit>()
  fun adjust(view: View, apply: ConstraintLayout.LayoutParams.() -> Unit) {
    val stacked = view.layoutParams as ConstraintLayout.LayoutParams
    val columns = ConstraintLayout.LayoutParams(stacked).apply(apply)
    changes.add { side -> view.layoutParams = if (side) columns else stacked }
  }
  val margins = clock.layoutParams as ConstraintLayout.LayoutParams
  adjust(clock) {
    this.width = ConstraintLayout.LayoutParams.MATCH_CONSTRAINT
    this.height = diameter
    topToBottom = unset
    bottomToTop = unset
    topToTop = parent
    bottomToBottom = parent
    topMargin = PlatformLayout.zero
    bottomMargin = PlatformLayout.zero
  }
  adjust(row) {
    this.width = originalWidth - margins.leftMargin - margins.rightMargin
    endToEnd = unset
    bottomToBottom = parent
  }
  adjust(square) {
    startToStart = unset
    topToBottom = unset
    topToTop = parent
    topMargin = PlatformLayout.zero
  }
  for (id in listOf(R.id.header_title, R.id.material_timepicker_cancel_button, R.id.material_timepicker_ok_button)) {
    val control = root.findViewById<View>(id) ?: continue
    if ((control.layoutParams as ConstraintLayout.LayoutParams).endToEnd == parent) {
      adjust(control) { marginEnd += extra }
    }
  }
  var active = false
  return { availableWidth, availableHeight ->
    val side = clock.visibility == View.VISIBLE && availableWidth >= width &&
      availableHeight in height until originalHeight
    if (side != active) {
      active = side
      for (change in changes) change(side)
    }
    if (side) {
      root.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
        View.MeasureSpec.makeMeasureSpec(height, View.MeasureSpec.EXACTLY))
    }
    side
  }
}

// Material draws each ring on a circle. Its 48 dp squares intersect at the
// diagonals of the inner ring and between rings. Keep the painted numerals
// and selector centred on the native hand. Give each hour a distinct square
// for touch and reader actions. Use one pitch across the face because a
// constraint can round a rotated label one pixel wider than its neighbour.
internal fun clockHourTarget(label: View, bounds: Rect): Boolean {
  label.getHitRect(bounds)
  val face = label.parent as? View ?: return false
  val index = label.getTag(R.id.material_value_index) as? Int ?: return false
  val pitch = face.resources.getDimensionPixelSize(R.dimen.mtrl_min_touch_target_size) +
    PlatformLayout.minimumFittingDimension
  if (face.width < 7 * pitch || face.height < 7 * pitch) return false
  val x = bounds.centerX() - face.width / 2
  val y = bounds.centerY() - face.height / 2
  val outer = index < 12
  val major = when {
    index % 3 == 0 -> maxOf(abs(x), abs(y))
    outer -> 3 * pitch
    else -> 2 * pitch
  }
  val minor = when {
    index % 3 == 0 -> PlatformLayout.zero
    outer -> minOf(abs(x), abs(y)).coerceIn(pitch, 2 * pitch)
    else -> pitch
  }
  val dx = if (abs(x) > abs(y)) major else minor
  val dy = if (abs(x) > abs(y)) minor else major
  bounds.offset((if (x < 0) -dx else dx) - x, (if (y < 0) -dy else dy) - y)
  return true
}

// Material 1.13 uses fixed English plurals on the 24-hour face and the
// value chips. The keyboard presenter also prefixes the field name.
// Match the complete native wording so 11, 21, o'clock and translated
// units keep their original descriptions.
internal fun materialClockUnit(label: CharSequence, locale: Locale?): CharSequence {
  if (locale?.language != Locale.ENGLISH.language) return label
  return when (label.toString()) {
    "1 hours", "Hour 1 hours", "1 minutes", "Minute 1 minutes" -> label.subSequence(0, label.length - 1)
    else -> label
  }
}

// ClockHandView only reports rotation, so changing from 03 to 15 at the
// same angle can return success without changing the value. Material's
// index is the hour in a 24-hour dial, independent of the numeral system.
private class ClockRingDelegate(private val source: AccessibilityDelegateCompat,
  private val picker: MaterialTimePicker, private val hour: Checkable) : AccessibilityDelegateCompat() {
  @Suppress("DEPRECATION")
  override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfoCompat) {
    source.onInitializeAccessibilityNodeInfo(host, info)
    info.contentDescription?.let { label ->
      val unit = materialClockUnit(label, host.resources.configuration.locales[0])
      if (unit !== label) info.contentDescription = unit
    }
    val face = host.parent as? View ?: return
    val target = Rect()
    if (!hour.isChecked || !clockHourTarget(host, target)) return
    info.setBoundsInParent(target)
    val visible = Rect()
    if (face.getLocalVisibleRect(visible) && target.intersect(visible)) {
      val origin = IntArray(2)
      face.getLocationOnScreen(origin)
      target.offset(origin[0], origin[1])
    } else {
      target.setEmpty()
      info.isVisibleToUser = false
    }
    info.setBoundsInScreen(target)
  }

  override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
    val expected = if (action == AccessibilityNodeInfo.ACTION_CLICK && hour.isChecked && host.isShown)
      host.getTag(R.id.material_value_index) as? Int else null
    val handled = source.performAccessibilityAction(host, action, args)
    if (handled && expected != null && expected in 0..23 && picker.hour != expected) picker.hour = expected
    return handled
  }
}

internal fun guardMaterialClock(picker: MaterialTimePicker, root: View) {
  val face = root.findViewById<ViewGroup>(R.id.material_clock_face) ?: return
  val hand = face.findViewById<View>(R.id.material_clock_hand) ?: return
  val hour = root.findViewById<View>(R.id.material_hour_tv) as? Checkable ?: return
  val dual = root.findViewById<View>(R.id.material_clock_period_toggle)?.visibility == View.GONE
  if (dual) {
    // The presenter replaces its delegates and recreates the inner ring
    // on every switch from minutes or keyboard input back to hours.
    root.viewTreeObserver.addOnPreDrawListener {
      if (hour.isChecked && face.isShown) {
        for (index in 0 until face.childCount) {
          val label = face.getChildAt(index) as? TextView ?: continue
          val source = ViewCompat.getAccessibilityDelegate(label) ?: continue
          // Material resets every label in one pass, even if its dimensions
          // did not change enough to request another layout.
          if (source is ClockRingDelegate) break
          ViewCompat.setAccessibilityDelegate(label, ClockRingDelegate(source, picker, hour))
        }
      }
      true
    }
  }
  var downHour = picker.hour
  var downMinute = picker.minute
  hand.setOnTouchListener { view, event ->
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        downHour = picker.hour
        downMinute = picker.minute
        false
      }
      MotionEvent.ACTION_CANCEL -> {
        // The native hand treats cancellation as a move. Drop that point
        // and roll back any intermediate movement from this gesture.
        if (picker.hour != downHour) picker.hour = downHour
        if (picker.minute != downMinute) picker.minute = downMinute
        true
      }
      MotionEvent.ACTION_UP -> {
        if (!dual || !hour.isChecked) return@setOnTouchListener false
        // Preserve continuous hand movement during a drag. Commit a release
        // inside a target at its own numeral, even at a corner where Material
        // would otherwise switch rings. In a compact pane retain the nearest
        // centre rule for coincident angles.
        val bounds = Rect()
        var nearest = Float.MAX_VALUE
        val before = picker.hour
        var target = before
        for (index in 0 until face.childCount) {
          val label = face.getChildAt(index) as? TextView ?: continue
          val separate = clockHourTarget(label, bounds)
          if (event.x < bounds.left || event.x >= bounds.right || event.y < bounds.top || event.y >= bounds.bottom) continue
          if (separate) {
            val expected = label.getTag(R.id.material_value_index) as Int
            val release = MotionEvent.obtain(event)
            release.setLocation(label.left + label.width / 2f, label.top + label.height / 2f)
            val handled = try { view.onTouchEvent(release) } finally { release.recycle() }
            if (handled && picker.hour != expected) picker.hour = expected
            return@setOnTouchListener handled
          }
          val dx = event.x - label.left - label.width / 2f
          val dy = event.y - label.top - label.height / 2f
          val distance = dx * dx + dy * dy
          if (distance < nearest) {
            target = label.getTag(R.id.material_value_index) as? Int ?: continue
            nearest = distance
          }
        }
        if (abs(target - before) != 12) return@setOnTouchListener false
        val handled = view.onTouchEvent(event)
        if (handled && picker.hour == before) picker.hour = target
        handled
      }
      else -> false
    }
  }
}

private class ClockValueDelegate(private val source: AccessibilityDelegateCompat) : AccessibilityDelegateCompat() {
  override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean =
    source.performAccessibilityAction(host, action, args)

  override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfoCompat) {
    source.onInitializeAccessibilityNodeInfo(host, info)
    val original = info.contentDescription ?: return
    val label = materialClockUnit(original, host.resources.configuration.locales[0])
    if (label !== original) info.contentDescription = label
    val digit = (host as TextView).text.firstOrNull { it.isDigit() } ?: return
    // Keep Material's localized unit, 12/24-hour convention and click action.
    // Its description uses String.valueOf, unlike the formatted chip and dial.
    val zero = digit - digit.digitToInt()
    if (zero == '0') return
    info.contentDescription = buildString {
      for (c in label) append(if (c in '0'..'9') zero + (c - '0') else c)
    }
  }
}

internal fun localizeMaterialClock(root: View) {
  val hour = root.findViewById<TextView>(R.id.material_hour_tv) ?: return
  val minute = root.findViewById<TextView>(R.id.material_minute_tv) ?: return
  val clock = root.findViewById<View>(R.id.material_timepicker_view) ?: return
  var keyboard: List<Chip>? = null
  fun bind(chip: TextView) {
    val text = chip.text
    val singular = (text.contentEquals("1") || text.contentEquals("01")) &&
      chip.resources.configuration.locales[0]?.language == Locale.ENGLISH.language
    if (!singular && text.none { it.isDigit() && it !in '0'..'9' }) return
    val delegate = ViewCompat.getAccessibilityDelegate(chip) ?: return
    if (delegate !is ClockValueDelegate) ViewCompat.setAccessibilityDelegate(chip, ClockValueDelegate(delegate))
  }
  // A 24-hour picker can open on the keyboard before Material has populated
  // the hidden dial. Each presenter owns separate chips and can replace the
  // delegates when the active field changes. Inspect the displayed values.
  fun update() {
    if (clock.visibility == View.VISIBLE) {
      bind(hour)
      bind(minute)
    } else {
      if (keyboard == null) {
        val editor = root.findViewById<View>(R.id.material_textinput_timepicker) as? ViewGroup ?: return
        keyboard = editor.allViews.filterIsInstance<Chip>().toList()
      }
      keyboard?.forEach { bind(it) }
    }
  }
  update()
  root.viewTreeObserver.addOnPreDrawListener {
    update()
    true
  }
}

// Moving from an action back to a partially visible time chip should reveal
// the whole value, including the period when it fits the current viewport.
internal fun revealClockValue(root: View, height: Int) {
  val clock = root.findViewById<View>(R.id.material_timepicker_view) ?: return
  val chip = listOf(R.id.material_hour_tv, R.id.material_minute_tv,
    R.id.material_clock_period_am_button, R.id.material_clock_period_pm_button)
    .firstNotNullOfOrNull { id -> clock.findViewById<View>(id)?.takeIf { it.isAccessibilityFocused } } ?: return
  val row = clock.findViewById<View>(R.id.material_clock_display_and_toggle)
  val target = if (row != null && row.height in chip.height..height) row else chip
  val rect = Rect()
  target.getDrawingRect(rect)
  target.requestRectangleOnScreen(rect, true)
}

// The dialog keeps its original page dimensions while the window rotates.
// A recycled GridView can otherwise mix the new, compact landscape cells
// with the larger cells it retained from portrait.
internal fun fitMaterialMonthPages(calendar: View, selectedDay: () -> Long? = { null }) {
  val months = calendar.findViewById<RecyclerView>(R.id.mtrl_calendar_months) ?: return
  if (months.layoutManager?.canScrollHorizontally() != true) return
  val resources = calendar.resources
  val dayWidth = resources.getDimensionPixelSize(R.dimen.mtrl_calendar_day_width)
  val dayHeight = resources.getDimensionPixelSize(R.dimen.mtrl_calendar_day_height)
  // Material floors these two insets when budgeting for six weeks. XML
  // rounds them when measuring the navigation row.
  for (inset in listOf(R.dimen.mtrl_calendar_navigation_top_padding, R.dimen.mtrl_calendar_navigation_bottom_padding)) {
    calendar.minimumHeight += resources.getDimensionPixelSize(inset) - resources.getDimensionPixelOffset(inset)
  }
  val cells = object : ViewGroup.OnHierarchyChangeListener {
    override fun onChildViewAdded(parent: View, child: View) {
      // GridView adds each new cell just before measuring it. Keep its
      // adapter parameters and selection state intact.
      child.layoutParams.width = dayWidth
      child.layoutParams.height = dayHeight
    }
    override fun onChildViewRemoved(parent: View, child: View) = Unit
  }
  months.addOnChildAttachStateChangeListener(object : RecyclerView.OnChildAttachStateChangeListener {
    override fun onChildViewAttachedToWindow(view: View) {
      val grid = view.findViewById<GridView>(R.id.month_grid) ?: return
      view.layoutParams.height = ViewGroup.LayoutParams.MATCH_PARENT
      grid.layoutParams.height = ViewGroup.LayoutParams.MATCH_PARENT
      grid.setOnHierarchyChangeListener(cells)
    }
    override fun onChildViewDetachedFromWindow(view: View) = Unit
  })
  exposeCalendarSelection(calendar, selectedDay)
}

// Preserve the selected accessibility state when GridView reuses cells,
// without changing Material's page, cell or header measurements.
internal fun exposeCalendarSelection(calendar: View, selectedDay: () -> Long?) {
  val months = calendar.findViewById<RecyclerView>(R.id.mtrl_calendar_months) ?: return
  class DayAccessibility(original: View.AccessibilityDelegate, val grid: GridView) :
    AccessibilityDelegateCompat(original) {
    override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfoCompat) {
      super.onInitializeAccessibilityNodeInfo(host, info)
      val position = grid.getPositionForView(host)
      val selected = selectedDay()
      info.isSelected = selected != null && position >= 0 && host.isEnabled && grid.getItemAtPosition(position) == selected
    }
  }
  fun bind(grid: GridView) {
    for (i in 0 until grid.childCount) {
      val cell = grid.getChildAt(i)
      if (ViewCompat.getAccessibilityDelegate(cell) is DayAccessibility) continue
      if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.Q) {
        ViewCompat.setAccessibilityDelegate(cell, DayAccessibility(cell.accessibilityDelegate ?: View.AccessibilityDelegate(), grid))
      }
    }
  }
  val restoreSelection = View.OnLayoutChangeListener { view, _, _, _, _, _, _, _, _ -> bind(view as GridView) }
  val observer = object : RecyclerView.OnChildAttachStateChangeListener {
    override fun onChildViewAttachedToWindow(view: View) {
      val grid = view.findViewById<GridView>(R.id.month_grid) ?: return
      grid.addOnLayoutChangeListener(restoreSelection)
      bind(grid)
    }
    override fun onChildViewDetachedFromWindow(view: View) {
      view.findViewById<GridView>(R.id.month_grid)?.removeOnLayoutChangeListener(restoreSelection)
    }
  }
  months.addOnChildAttachStateChangeListener(observer)
  for (index in 0 until months.childCount) observer.onChildViewAttachedToWindow(months.getChildAt(index))
}

internal fun fitMaterialWeekdays(calendar: View) {
  val grid = calendar.findViewById<GridView>(R.id.mtrl_calendar_days_of_week) ?: return
  val source = grid.adapter ?: return
  // Measure the native labels before GridView starts laying out its children.
  // Requests made during that traversal can be dropped as cells are recycled.
  val width = grid.resources.getDimensionPixelSize(R.dimen.mtrl_calendar_day_width)
  val exact = View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY)
  val free = View.MeasureSpec.makeMeasureSpec(PlatformLayout.zero, View.MeasureSpec.UNSPECIFIED)
  var probe: View? = null
  val required = (0 until source.count).maxOfOrNull { index ->
    val label = source.getView(index, probe, grid)
    probe = label
    label.measure(exact, free)
    label.measuredHeight
  } ?: return
  val slot = grid.layoutParams.height
  if (slot <= 0 || required <= slot) return
  // The day grid has a six-week minimum. Preserve it below the enlarged row.
  calendar.minimumHeight += required - slot
  grid.layoutParams = grid.layoutParams.apply { height = required }
  grid.adapter = object : ListAdapter by source {
    override fun getView(position: Int, convertView: View?, parent: ViewGroup): View =
      source.getView(position, convertView, parent).also { label ->
        label.layoutParams.height = required
      }
  }
}

// A click refreshes the new button, but a service can still cache its previous
// sibling as checked. Publish the whole group after Material updates the set.
@Suppress("DEPRECATION")
internal val refreshMaterialSelection = MaterialButtonToggleGroup.OnButtonCheckedListener { group, id, checked ->
  val selection = if (checked) id else View.NO_ID
  if (group.isAttachedToWindow && group.checkedButtonId == selection) group.post {
    val manager = group.context.getSystemService(AccessibilityManager::class.java)
    if (manager?.isEnabled == true && group.isAttachedToWindow && group.isShown && group.checkedButtonId == selection) {
      group.sendAccessibilityEventUnchecked(AccessibilityEvent.obtain(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED).apply {
        contentChangeTypes = AccessibilityEvent.CONTENT_CHANGE_TYPE_SUBTREE
      })
    }
  }
}

private fun restoreClockPeriods(root: View) {
  val clock = root.findViewById<View>(R.id.material_timepicker_view) ?: return
  val group = clock.findViewById<MaterialButtonToggleGroup>(R.id.material_clock_period_toggle) ?: return
  group.addOnButtonCheckedListener(refreshMaterialSelection)
  if (group.orientation == LinearLayout.VERTICAL) return
  // Material 1.13 uses plain Button tags in landscape. Without the Material
  // inflater its toggle group rejects those children. Keep the picker's group,
  // checked ID, 24-hour visibility and listener, supplying only missing buttons.
  if (group.childCount != 0) return
  val selected = group.checkedButtonId
  val touch = (PlatformLayout.minimumHitTarget * group.resources.displayMetrics.density).roundToInt()
  fun addPeriod(id: Int, label: Int) {
    val button = materialSegmentButton(group.context).apply {
      this.id = id
      setText(label)
      minHeight = touch
    }
    group.addView(button, LinearLayout.LayoutParams(PlatformLayout.zero, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
    button.isChecked = selected == id
  }
  addPeriod(R.id.material_clock_period_am_button, R.string.material_timepicker_am)
  addPeriod(R.id.material_clock_period_pm_button, R.string.material_timepicker_pm)
}

// The calendar sets its title baseline a fixed distance from the top. As
// the font grows, that consumes the inset. Move both labels together so
// their existing line spacing and native text appearances stay intact.
internal fun keepCalendarTitleInset(root: View) {
  val scale = root.resources.configuration.fontScale
  if (scale <= 1f) return
  val title = root.findViewById<TextView>(R.id.mtrl_picker_title_text) ?: return
  val header = root.findViewById<LinearLayout>(R.id.mtrl_picker_header) ?: return
  val labels = root.findViewById<FrameLayout>(R.id.mtrl_picker_header_title_and_selection) ?: return
  labels.doOnLayout {
    val baseline = root.resources.getDimensionPixelSize(R.dimen.mtrl_calendar_title_baseline_to_top)
    val normalInset = baseline - ((title.baseline - title.paddingTop) / scale).roundToInt()
    val missing = normalInset - title.top - title.paddingTop
    if (missing > 0) {
      labels.setPaddingRelative(labels.paddingStart, labels.paddingTop + missing, labels.paddingEnd, labels.paddingBottom)
      header.layoutParams = header.layoutParams.apply { height = header.height + missing }
    }
  }
}

/** Material's picker templates position their heading and actions within fixed font-size slots. */
internal fun fitMaterialPickerLayout(root: View, config: InputConfiguration) {
  restoreClockPeriods(root)
  root.findViewById<View>(R.id.mtrl_calendar_frame)?.let { frame ->
    // Match MaterialDatePicker.getPaddedPickerWidth. XML rounds each inset
    // while the dialog floors it, costing the grid two pixels at 420 dpi.
    val rounded = frame.resources.getDimensionPixelSize(R.dimen.mtrl_calendar_content_padding)
    val inset = frame.resources.getDimensionPixelOffset(R.dimen.mtrl_calendar_content_padding)
    if (inset < rounded && frame.paddingStart == rounded && frame.paddingEnd == rounded) {
      frame.setPaddingRelative(inset, frame.paddingTop, inset, frame.paddingBottom)
    }
  }
  root.doOnLayout {
    val calendarHeader = root.findViewById<FrameLayout>(R.id.mtrl_picker_header_title_and_selection)
    val date = calendarHeader != null
    val title = root.findViewById<TextView>(if (date) R.id.mtrl_picker_title_text else R.id.header_title) ?: return@doOnLayout
    val cancel = root.findViewById<TextView>(if (date) R.id.cancel_button else R.id.material_timepicker_cancel_button) ?: return@doOnLayout
    val confirm = root.findViewById<TextView>(if (date) R.id.confirm_button else R.id.material_timepicker_ok_button) ?: return@doOnLayout
    val density = root.resources.displayMetrics.density
    val gap = (PlatformLayout.pickerGap * density).roundToInt()
    val free = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
    val wrap = ViewGroup.LayoutParams.WRAP_CONTENT
    val nativeSlot = if (date) {
      root.resources.getDimensionPixelSize(R.dimen.mtrl_calendar_selection_text_baseline_to_top) -
        root.resources.getDimensionPixelSize(R.dimen.mtrl_calendar_title_baseline_to_top)
    } else root.findViewById<View>(R.id.material_timepicker_view).top - title.top
    val actionSlot = confirm.height - confirm.compoundPaddingTop - confirm.compoundPaddingBottom
    if ((config.titleTypography?.linePixels(title.context) ?: 0) <= nativeSlot &&
      (config.typography?.linePixels(confirm.context) ?: 0) <= actionSlot) {
      calendarHeader?.findViewById<TextView>(R.id.mtrl_picker_header_selection_text)?.let { selection ->
        // Material positions the selection baseline with empty top padding.
        // Move the space occupied by the title outside the selection's bounds.
        val overlap = title.bottom - selection.top
        if (overlap > 0) {
          // Landscape can have less baseline padding than the title height.
          // Spend the padding first, then move the date only by the deficit.
          selection.setPaddingRelative(selection.paddingStart, (selection.paddingTop - overlap).coerceAtLeast(PlatformLayout.zero),
            selection.paddingEnd, selection.paddingBottom)
          selection.layoutParams = (selection.layoutParams as FrameLayout.LayoutParams).apply {
            topMargin += overlap
          }
        }
      }
      return@doOnLayout
    }

    fun applyRole(view: TextView, role: MaterialTypography?) {
      if (role == null || role.size <= 0) return
      TextViewCompat.setAutoSizeTextTypeWithDefaults(view, TextViewCompat.AUTO_SIZE_TEXT_TYPE_NONE)
      view.text = view.text.toString()
      role.applyTo(view)
      view.setSingleLine(false)
      view.maxLines = Int.MAX_VALUE
      view.ellipsize = null
    }
    applyRole(title, config.titleTypography)
    for (button in listOf(cancel, confirm)) {
      applyRole(button, config.typography)
      button.measure(free, free)
    }
    if (calendarHeader != null) {
      val selection = calendarHeader.findViewById<TextView>(R.id.mtrl_picker_header_selection_text)
      val header = root.findViewById<LinearLayout>(R.id.mtrl_picker_header)
      val width = (calendarHeader.width - calendarHeader.paddingLeft - calendarHeader.paddingRight).coerceAtLeast(PlatformLayout.minimumFittingDimension)
      val exact = View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY)
      title.setPaddingRelative(title.paddingStart, PlatformLayout.zero, title.paddingEnd, PlatformLayout.zero)
      selection.setPaddingRelative(selection.paddingStart, PlatformLayout.zero, selection.paddingEnd, PlatformLayout.zero)
      for (label in listOf(title, selection)) label.measure(exact, free)
      val titleHeight = title.measuredHeight
      val selectionHeight = maxOf(selection.measuredHeight, ceil(selection.paint.fontSpacing.toDouble()).toInt())
      fun place(view: TextView, top: Int, height: Int) {
        view.layoutParams = (view.layoutParams as FrameLayout.LayoutParams).apply {
          gravity = Gravity.TOP or Gravity.START
          topMargin = top
          this.height = height
        }
      }
      place(title, gap, titleHeight)
      place(selection, titleHeight + 2 * gap, selectionHeight)
      header.layoutParams = header.layoutParams.apply { height = maxOf(header.height, titleHeight + selectionHeight + 3 * gap) }
      val actions = root.findViewById<LinearLayout>(R.id.date_picker_actions)
      val twoButtons = cancel.measuredWidth + confirm.measuredWidth + 2 * gap
      if (twoButtons > actions.width) actions.orientation = LinearLayout.VERTICAL
      actions.minimumHeight = actions.height
      actions.layoutParams = actions.layoutParams.apply { height = wrap }
    } else {
      val container = title.parent as ConstraintLayout
      val mode = container.findViewById<View>(R.id.material_timepicker_mode_button)
      val unset = ConstraintLayout.LayoutParams.UNSET
      val parent = ConstraintLayout.LayoutParams.PARENT_ID
      fun constrain(view: View, change: ConstraintLayout.LayoutParams.() -> Unit) {
        view.layoutParams = (view.layoutParams as ConstraintLayout.LayoutParams).apply(change)
      }
      constrain(title) { width = ConstraintLayout.LayoutParams.MATCH_CONSTRAINT; endToEnd = parent; marginEnd = marginStart }
      for (id in listOf(R.id.material_timepicker_view, R.id.material_textinput_timepicker)) {
        container.findViewById<View>(id)?.let { input ->
          constrain(input) { topToTop = unset; topToBottom = title.id; topMargin = gap }
        }
      }
      val actionHeight = maxOf(cancel.measuredHeight, confirm.measuredHeight)
      val stacked = mode.measuredWidth + cancel.measuredWidth + confirm.measuredWidth + 5 * gap > container.width
      if (stacked) {
        constrain(mode) { bottomToBottom = unset; bottomToTop = cancel.id }
        constrain(cancel) { topToTop = unset; bottomToBottom = parent; bottomMargin = gap }
        constrain(confirm) { topToTop = unset; bottomToBottom = parent; bottomMargin = gap }
        if (cancel.measuredWidth + confirm.measuredWidth + 3 * gap > container.width) {
          constrain(cancel) { endToStart = unset; endToEnd = parent; bottomToBottom = unset; bottomToTop = confirm.id }
        }
      } else mode.minimumHeight = maxOf(mode.minimumHeight, actionHeight + gap)
    }
  }
}
