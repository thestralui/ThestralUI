package ui.thestral.presentation

import android.graphics.Matrix
import android.graphics.Rect
import android.graphics.RectF
import android.view.View
import com.facebook.drawee.drawable.ScalingUtils
import com.facebook.react.views.image.ReactImageView

// Fresco rounds both translations to integer pixels for FIT_CENTER. Android
// ImageView keeps the fractional position of a scaled drawable. Use the same
// matrix for the loaded image, retaining React Native's source and controller.
internal object ImageViewFitCenter : ScalingUtils.ScaleType {
  override fun getDescription() = "image_view_fit_center"

  override fun getTransform(out: Matrix, bounds: Rect, width: Int, height: Int,
    focusX: Float, focusY: Float): Matrix {
    val source = RectF(0f, 0f, width.toFloat(), height.toFloat())
    out.setRectToRect(source, RectF(bounds), Matrix.ScaleToFit.CENTER)
    return out
  }
}

internal fun fitMaterialImage(view: View) {
  val image = view as? ReactImageView ?: return
  // A delayed event can arrive after the app has selected another resize mode.
  if (image.hierarchy.actualImageScaleType === ScalingUtils.ScaleType.FIT_CENTER) {
    image.hierarchy.setActualImageScaleType(ImageViewFitCenter)
  }
}
