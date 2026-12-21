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

// Android includes the fallback font's full line even when the actual marks
// occupy much less. Reuse leading for the outline, keeping the native baseline
// whenever the marks fit symmetrically.
// Wrapped labels keep the system's line spacing, including on window resize.
private class RadioLeading(private val paint: Paint, private val padded: Boolean) : LineHeightSpan {
  override fun chooseHeight(text: CharSequence, start: Int, end: Int, spanStart: Int, lineTop: Int,
    fm: Paint.FontMetricsInt) {
    if (start != 0 || end != text.length || end == 0) return
    val stroke = contrastStroke(paint.textSize)
    val ink = Rect()
    paint.getTextBounds(text.toString(), start, end, ink)
    // Use the same edges as a single native line. At fractional densities
    // fallback ascent or descent can extend past the padded font bounds.
    val first = if (padded) fm.top else fm.ascent
    val last = if (padded) fm.bottom else fm.descent
    // A tall accent can use spare leading below the baseline and vice
    // versa. Leave a clear pixel beyond the outline inside the line, in
    // addition to the outer padding. Never shrink an already tight line.
    val above = ink.top - first - stroke - 1
    val below = last - ink.bottom - stroke - 1
    val inset = 2 * stroke
    if (ink.isEmpty || above < 0 || below < 0 || above + below < inset) return
    val trimTop = stroke.coerceIn(inset - below, above)
    fm.top = first + trimTop
    fm.ascent = maxOf(fm.ascent, fm.top)
    fm.bottom = last - (inset - trimTop)
    fm.descent = minOf(fm.descent, fm.bottom)
  }
}

// RadioButton writes a single-column index after its accessibility delegate
// returns. Apply the measured row and column after that framework write.
internal class MaterialInlineOption(context: Context, label: String) : MaterialRadioButton(context) {
  private val themedTop = paddingTop
  private val themedBottom = paddingBottom

  init {
    text = if (label.isEmpty()) label else SpannableString(label).apply {
      setSpan(RadioLeading(paint, includeFontPadding), 0, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    }
  }

  fun fitLabel() {
    // The system's high-contrast outline extends beyond the font metrics.
    // Allow a twentieth of an em on each edge even for fallback glyphs.
    // Normal text still fits inside the Material minimum touch height.
    val stroke = contrastStroke(textSize)
    val top = maxOf(themedTop, stroke)
    val bottom = maxOf(themedBottom, stroke)
    if (paddingTop != top || paddingBottom != bottom) {
      setPaddingRelative(paddingStart, top, paddingEnd, bottom)
    }
  }

  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    (parent as? MaterialInlineGroup)?.describeChoice(this, info)
  }
}
