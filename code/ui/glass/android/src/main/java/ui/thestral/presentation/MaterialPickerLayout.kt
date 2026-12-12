package ui.thestral.presentation

import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.constraintlayout.widget.ConstraintLayout
import androidx.core.view.doOnLayout
import androidx.core.widget.TextViewCompat
import com.google.android.material.R
import kotlin.math.ceil
import kotlin.math.roundToInt

/** Material's picker templates position their heading and actions within fixed font-size slots. */
internal fun fitMaterialPickerLayout(root: View, config: InputConfiguration) {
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
      (config.typography?.linePixels(confirm.context) ?: 0) <= actionSlot) return@doOnLayout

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
