package ui.thestral.presentation

import android.content.Context
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Shader
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord

@OptimizedRecord
class GradientConfiguration : Record {
  @Field var colors: List<Int> = emptyList()
  @Field var positions: List<Float>? = null
  @Field var start: List<Float>? = null
  @Field var end: List<Float>? = null
}

// Compose's linear brush uses the requested endpoints in physical pixels.
// A CSS angle loses both the length of that segment and its origin.
class MaterialGradientView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG)
  private var config = GradientConfiguration()

  init { setWillNotDraw(false) }

  fun configure(next: GradientConfiguration) {
    config = next
    updateShader()
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    updateShader()
  }

  private fun updateShader() {
    val colors = config.colors
    paint.shader = if (width > 0 && height > 0 && colors.size >= 2) {
      LinearGradient(
        (config.start?.getOrNull(0) ?: .5f) * width, (config.start?.getOrNull(1) ?: 0f) * height,
        (config.end?.getOrNull(0) ?: .5f) * width, (config.end?.getOrNull(1) ?: 1f) * height,
        colors.toIntArray(), config.positions?.takeIf { it.size == colors.size }?.toFloatArray(),
        Shader.TileMode.CLAMP
      )
    } else null
    invalidate()
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    if (paint.shader != null) canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), paint)
  }
}
