package ui.thestral.presentation

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PointF
import android.view.MotionEvent
import android.view.View
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher

@OptimizedRecord
class InkPoint : Record {
  @Field var x = 0.0
  @Field var y = 0.0
}

@OptimizedRecord
class InkConfig : Record {
  @Field var revision = 0
  @Field var enabled = false
  @Field var previewOnly = false
  @Field var strokes: List<List<InkPoint>> = emptyList()
}

class ThestralInkModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ThestralInk")
    View(ThestralInkView::class) {
      Events("onComplete", "onCancel")
      Prop("configuration") { view: ThestralInkView, config: InkConfig -> view.surface.configure(config) }
    }
  }
}

class ThestralInkView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  private val onComplete by EventDispatcher<Map<String, Any>>()
  private val onCancel by EventDispatcher<Map<String, Any>>()
  internal val surface = InkSurface(context, { revision, points ->
    onComplete(mapOf("revision" to revision, "points" to points.map { mapOf("x" to it.x, "y" to it.y) }))
  }, { revision, reason -> onCancel(mapOf("revision" to revision, "reason" to reason)) })

  init {
    isMotionEventSplittingEnabled = false
    replace(surface)
  }
}

internal class InkSurface(
  context: Context,
  private val complete: (Int, List<PointF>) -> Unit,
  private val cancel: (Int, String) -> Unit
) : View(context) {
  private var config: InkConfig? = null
  private var pointer = MotionEvent.INVALID_POINTER_ID
  private var awaiting = false
  private val points = ArrayList<PointF>()
  private val live = Path()
  private val saved = Path()
  private val dots = ArrayList<PointF>()
  private val pen = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = Color.rgb(22, 24, 28)
    style = Paint.Style.STROKE
    strokeCap = Paint.Cap.ROUND
    strokeJoin = Paint.Join.ROUND
  }

  fun configure(next: InkConfig) {
    if (config?.revision == next.revision) return
    reset()
    config = next
    isEnabled = next.enabled
    restore()
  }

  private fun restore() {
    saved.rewind()
    dots.clear()
    val accepted = config
    if (accepted != null && !accepted.previewOnly) {
      for (stroke in accepted.strokes) {
        stroke.forEachIndexed { index, point ->
          val x = point.x.toFloat() * width
          val y = point.y.toFloat() * height
          if (stroke.size == 1) dots.add(PointF(x, y))
          else if (index == 0) saved.moveTo(x, y)
          else saved.lineTo(x, y)
        }
      }
    }
    invalidate()
  }

  private fun release() {
    if (pointer != MotionEvent.INVALID_POINTER_ID) parent?.requestDisallowInterceptTouchEvent(false)
    pointer = MotionEvent.INVALID_POINTER_ID
  }

  private fun reset() {
    release()
    awaiting = false
    points.clear()
    live.rewind()
    invalidate()
  }

  private fun discard(reason: String) {
    if (pointer == MotionEvent.INVALID_POINTER_ID) return
    reset()
    awaiting = true
    cancel(requireNotNull(config).revision, reason)
  }

  override fun onDetachedFromWindow() {
    reset()
    super.onDetachedFromWindow()
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    discard("cancel")
    pen.strokeWidth = w * .006f
    restore()
  }

  override fun onTouchEvent(event: MotionEvent): Boolean {
    val owner = config ?: return false
    if (!owner.enabled || awaiting || width == 0 || height == 0) return false
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        reset()
        pointer = event.getPointerId(0)
        parent?.requestDisallowInterceptTouchEvent(true)
      }
      MotionEvent.ACTION_CANCEL -> { discard("cancel"); return true }
      MotionEvent.ACTION_POINTER_DOWN -> return true
      MotionEvent.ACTION_POINTER_UP -> if (event.getPointerId(event.actionIndex) != pointer) return true
    }
    if (pointer == MotionEvent.INVALID_POINTER_ID) return false
    val index = event.findPointerIndex(pointer)
    if (index < 0) { discard("capture"); return true }
    for (sample in 0..event.historySize) {
      val last = sample == event.historySize
      val x = if (last) event.getX(index) else event.getHistoricalX(index, sample)
      val y = if (last) event.getY(index) else event.getHistoricalY(index, sample)
      if (!x.isFinite() || !y.isFinite()) { discard("capture"); return true }
      val point = PointF((x / width).coerceIn(0f, 1f), (y / height).coerceIn(0f, 1f))
      if (points.lastOrNull() == point) continue
      if (points.size >= 16384) { discard("limit"); return true }
      if (points.isEmpty()) live.moveTo(point.x * width, point.y * height)
      else live.lineTo(point.x * width, point.y * height)
      points.add(point)
    }
    invalidate()
    if (event.actionMasked == MotionEvent.ACTION_UP || event.actionMasked == MotionEvent.ACTION_POINTER_UP) {
      // Keep the stroke visible until React returns the accepted drawing or a refusal.
      release()
      awaiting = true
      complete(owner.revision, points.toList())
    }
    return true
  }

  override fun onDraw(canvas: Canvas) {
    canvas.drawPath(saved, pen)
    for (dot in dots) canvas.drawPoint(dot.x, dot.y, pen)
    if (points.size == 1) canvas.drawPoint(points[0].x * width, points[0].y * height, pen)
    else canvas.drawPath(live, pen)
  }
}
