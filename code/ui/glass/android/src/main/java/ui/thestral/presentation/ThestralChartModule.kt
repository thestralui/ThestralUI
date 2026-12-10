package ui.thestral.presentation

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.os.Bundle
import android.text.TextUtils
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.widget.TextView
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.customview.widget.ExploreByTouchHelper
import com.google.android.material.R
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.views.ExpoView
import kotlin.math.ceil
import kotlin.math.floor

class ChartPoint : Record {
  @Field var label = ""
  @Field var value = 0.0
  @Field var valueLabel = ""
}

class ChartTick : Record {
  @Field var label = ""
  @Field var value = 0.0
}

class ChartConfig : Record {
  @Field var mark = "bar"
  @Field var label = ""
  @Field var summary: String? = null
  @Field var low = 0.0
  @Field var high = 1.0
  @Field var direction = "ltr"
  @Field var scheme = "light"
  @Field var points: List<ChartPoint> = emptyList()
  @Field var ticks: List<ChartTick> = emptyList()
  @Field var typography: MaterialTypography? = null
}

class ThestralChartModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ThestralChart")
    View(MaterialChartView::class) {
      Prop("configuration") { view: MaterialChartView, config: ChartConfig -> view.plot.configure(config) }
      Prop("chartColor") { view: MaterialChartView, color: Int? ->
        view.plot.chartColor = color
        view.plot.invalidate()
      }
    }
  }
}

class MaterialChartView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  val plot = ChartPlot(context)
  init { addView(plot) }
  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    plot.layout(0, 0, width, height)
  }
}

class ChartPlot(context: Context) : View(context) {
  private var config = ChartConfig()
  private val dp = resources.displayMetrics.density
  private val labels = TextView(context)
  private val pen = Paint(Paint.ANTI_ALIAS_FLAG)
  private val path = Path()
  private var categoryDescent = labels.paint.descent()
  var chartColor: Int? = null
  private val rtl get() = config.direction == "rtl"
  private val axisWidth get() = ((config.ticks.maxOfOrNull { labels.paint.measureText(it.label) } ?: 0f) + PlatformLayout.chartAxisGutter * dp).coerceAtMost(width / 3f)
  private val leftEdge get() = if (rtl) PlatformLayout.chartPlotInset * dp else axisWidth
  private val plotWidth get() = (width - axisWidth - PlatformLayout.chartPlotInset * dp).coerceAtLeast(1f)
  private val topEdge get() = labels.paint.textSize / 2 + PlatformLayout.chartAxisTopInset * dp
  private val categoryBaseline get() = height - categoryDescent
  private val end get() = (categoryBaseline + labels.paint.ascent() - PlatformLayout.chartLabelGap * dp).coerceAtLeast(topEdge + 1f)
  private val slot get() = plotWidth / maxOf(1, config.points.size)
  private fun x(index: Int) = leftEdge + ((if (rtl) config.points.lastIndex - index else index) + .5f) * slot
  private fun y(value: Double) = end - ((value - config.low) / (config.high - config.low)).toFloat() * (end - topEdge)
  private fun slotAt(x: Float): Int {
    val n = floor((x - leftEdge) / slot).toInt()
    return if (rtl) config.points.lastIndex - n else n
  }

  private val accessibility = object : ExploreByTouchHelper(this) {
    override fun getVirtualViewAt(x: Float, y: Float): Int {
      val index = slotAt(x)
      return if (index in config.points.indices && y in 0f..height.toFloat()) index else INVALID_ID
    }
    override fun getVisibleVirtualViews(ids: MutableList<Int>) { ids.addAll(config.points.indices) }
    override fun onPopulateNodeForVirtualView(id: Int, node: AccessibilityNodeInfoCompat) {
      val point = config.points.getOrNull(id)
      node.contentDescription = point?.let { "${it.label}, ${it.valueLabel}" } ?: ""
      val center = x(id)
      node.setBoundsInParent(Rect(floor(center - slot / 2).toInt(), 0, ceil(center + slot / 2).toInt(), height))
    }
    override fun onPerformActionForVirtualView(id: Int, action: Int, args: Bundle?) = false
  }

  init {
    isFocusable = true
    ViewCompat.setAccessibilityDelegate(this, accessibility)
  }

  fun configure(next: ChartConfig) {
    config = next
    config.typography?.applyTo(labels)
    // Fallback-script glyphs can extend beyond the primary typeface's descent.
    val paint = labels.paint
    val ink = Rect()
    categoryDescent = paint.descent()
    for (point in config.points) {
      paint.getTextBounds(point.label, 0, point.label.length, ink)
      categoryDescent = maxOf(categoryDescent, ink.bottom + dp)
    }
    contentDescription = listOfNotNull(config.label, config.summary).joinToString(". ")
    accessibility.invalidateRoot()
    invalidate()
  }

  override fun dispatchHoverEvent(event: MotionEvent) = accessibility.dispatchHoverEvent(event) || super.dispatchHoverEvent(event)
  override fun dispatchKeyEvent(event: KeyEvent) = accessibility.dispatchKeyEvent(event) || super.dispatchKeyEvent(event)
  override fun onFocusChanged(gainFocus: Boolean, direction: Int, previous: Rect?) {
    super.onFocusChanged(gainFocus, direction, previous)
    accessibility.onFocusChanged(gainFocus, direction, previous)
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    if (width == 0 || height == 0 || config.low >= config.high) return
    val dark = config.scheme == "dark"
    val primary = chartColor ?: context.getColor(if (dark) R.color.m3_sys_color_dark_primary else R.color.m3_sys_color_light_primary)
    val onSurface = context.getColor(if (dark) R.color.m3_sys_color_dark_on_surface_variant else R.color.m3_sys_color_light_on_surface_variant)
    val text = labels.paint.apply { color = onSurface }
    val graph = plotWidth
    val start = leftEdge
    val step = slot
    text.textAlign = if (rtl) Paint.Align.LEFT else Paint.Align.RIGHT
    val axisX = if (rtl) start + graph + PlatformLayout.chartAxisLabelOffset * dp else start - PlatformLayout.chartAxisLabelOffset * dp
    pen.style = Paint.Style.STROKE
    pen.strokeWidth = dp
    pen.color = onSurface
    pen.alpha = 55
    for (tick in config.ticks) {
      val y = y(tick.value)
      canvas.drawLine(start, y, start + graph, y, pen)
      canvas.drawText(tick.label, axisX, y - (text.ascent() + text.descent()) / 2, text)
    }
    val points = config.points
    if (points.isEmpty()) return
    val baseline = y(0.0.coerceIn(config.low, config.high))
    val bar = minOf(PlatformLayout.chartBarMaximum * dp, step * .64f)
    pen.color = primary
    pen.alpha = 255
    pen.strokeWidth = PlatformLayout.chartLineWidth * dp
    pen.strokeCap = Paint.Cap.ROUND
    pen.strokeJoin = Paint.Join.ROUND
    when {
      config.mark == "bar" -> {
        pen.style = Paint.Style.FILL
        points.forEachIndexed { i, p ->
          val x = x(i)
          val y = y(p.value)
          canvas.drawRoundRect(x - bar / 2, minOf(y, baseline), x + bar / 2, maxOf(y, baseline), PlatformLayout.chartBarRadius * dp, PlatformLayout.chartBarRadius * dp, pen)
        }
      }
      config.mark == "point" || points.size == 1 -> {
        pen.style = Paint.Style.FILL
        points.forEachIndexed { i, p -> canvas.drawCircle(x(i), y(p.value), PlatformLayout.chartPointRadius * dp, pen) }
      }
      else -> {
        path.reset()
        path.moveTo(x(0), y(points.first().value))
        for (i in 1 until points.size) path.lineTo(x(i), y(points[i].value))
        pen.style = Paint.Style.STROKE
        canvas.drawPath(path, pen)
        if (config.mark == "area") {
          path.lineTo(x(points.lastIndex), baseline)
          path.lineTo(x(0), baseline)
          path.close()
          pen.style = Paint.Style.FILL
          pen.alpha = 56
          canvas.drawPath(path, pen)
        }
      }
    }
    text.textAlign = Paint.Align.CENTER
    val labelWidth = points.maxOf { text.measureText(it.label) } + PlatformLayout.chartLabelGap * dp
    val stride = ceil(labelWidth / step).toInt().coerceAtLeast(1)
    val lastTick = points.lastIndex / stride * stride
    val leftmost = if (rtl) lastTick else 0
    val rightmost = if (rtl) 0 else lastTick
    val halfInterval = stride * step / 2
    for (i in points.indices step stride) {
      val position = x(i)
      val left = if (i == leftmost) PlatformLayout.zero.toFloat() else position - halfInterval + PlatformLayout.chartLabelInset * dp
      val right = if (i == rightmost) width.toFloat() else position + halfInterval - PlatformLayout.chartLabelInset * dp
      val available = (right - left).coerceAtLeast(0f)
      val label = TextUtils.ellipsize(points[i].label, text, available, TextUtils.TruncateAt.END)
      val halfWidth = minOf(text.measureText(label.toString()), available) / 2
      val center = maxOf(left + halfWidth, minOf(position, right - halfWidth))
      canvas.drawText(label.toString(), center, categoryBaseline, text)
    }
  }
}
