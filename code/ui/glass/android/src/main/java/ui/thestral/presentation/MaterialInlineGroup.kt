package ui.thestral.presentation

import android.content.Context
import android.graphics.Paint
import android.graphics.Rect
import android.text.Layout
import android.text.SpannableString
import android.text.Spanned
import android.text.style.LineHeightSpan
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.RadioGroup
import android.widget.TextView
import com.google.android.material.radiobutton.MaterialRadioButton
import kotlin.math.ceil
import kotlin.math.roundToInt

/** Keep one native selection and one reading order across responsive rows. */
internal class MaterialInlineGroup(context: Context) : RadioGroup(context) {
  private var paired = false
  private var rowHeight = PlatformLayout.zero

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    paired = false
    val width = MeasureSpec.getSize(widthMeasureSpec)
    val cell = (width - paddingLeft - paddingRight) / 2
    val density = resources.displayMetrics.density
    val clearance = (PlatformLayout.pickerGap * density).roundToInt()
    if (MeasureSpec.getMode(widthMeasureSpec) != MeasureSpec.EXACTLY || childCount < 2 ||
      cell < (PlatformLayout.minimumHitTarget * density).roundToInt()) {
      return super.onMeasure(widthMeasureSpec, heightMeasureSpec)
    }
    val across = MeasureSpec.makeMeasureSpec(cell, MeasureSpec.EXACTLY)
    val free = MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)
    rowHeight = PlatformLayout.zero
    for (index in 0 until childCount) {
      val item = getChildAt(index) as TextView
      val label = item.transformationMethod?.getTransformation(item.text, item) ?: item.text
      // Reserve space for the native indicator and for ink past the final
      // advance. Keep the full width when a translation needs another line.
      val space = cell - item.compoundPaddingLeft - item.compoundPaddingRight - clearance
      if (ceil(Layout.getDesiredWidth(label, item.paint)) > space) {
        return super.onMeasure(widthMeasureSpec, heightMeasureSpec)
      }
      item.measure(across, free)
      if (item.lineCount != 1) return super.onMeasure(widthMeasureSpec, heightMeasureSpec)
      rowHeight = maxOf(rowHeight, item.measuredHeight)
    }
    paired = true
    val rows = (childCount + 1) / 2
    setMeasuredDimension(width, resolveSize(rows * rowHeight + paddingTop + paddingBottom, heightMeasureSpec))
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    if (!paired) return super.onLayout(changed, l, t, r, b)
    val cell = (width - paddingLeft - paddingRight) / 2
    for (index in 0 until childCount) {
      val start = if (layoutDirection == View.LAYOUT_DIRECTION_RTL)
        width - paddingRight - (index % 2 + 1) * cell else paddingLeft + index % 2 * cell
      val y = paddingTop + index / 2 * rowHeight
      getChildAt(index).layout(start, y, start + cell, y + rowHeight)
    }
  }

  @Suppress("DEPRECATION")
  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    if (paired) info.collectionInfo = AccessibilityNodeInfo.CollectionInfo.obtain(
      (childCount + 1) / 2, 2, false, AccessibilityNodeInfo.CollectionInfo.SELECTION_MODE_SINGLE
    )
  }

  @Suppress("DEPRECATION")
  fun describeChoice(item: MaterialRadioButton, info: AccessibilityNodeInfo) {
    if (!paired) return
    val index = indexOfChild(item)
    if (index >= 0) info.collectionItemInfo = AccessibilityNodeInfo.CollectionItemInfo.obtain(
      index / 2, 1, index % 2, 1, false, item.isChecked
    )
  }
}

internal fun contrastStroke(size: Float) = ceil(size / 20f).toInt()

// RadioButton writes a single-column index after its accessibility delegate
// returns. Apply the measured row and column after that framework write.
internal class MaterialInlineOption(context: Context, label: String) : MaterialRadioButton(context) {
  init { text = label }

  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    (parent as? MaterialInlineGroup)?.describeChoice(this, info)
  }
}
