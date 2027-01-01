package ui.thestral.presentation

import android.content.Context
import android.view.MotionEvent
import android.widget.RatingBar
import androidx.core.view.ViewCompat
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher

@OptimizedRecord
class RatingConfig : Record {
  @Field var revision = 0
  @Field var label = ""
  @Field var text = ""
  @Field var max = 5
  @Field var step = 1.0
  @Field var score = 0.0
  @Field var readOnly = false
  @Field var enabled = true
  @Field var direction = "ltr"
  @Field var scheme: String? = null
}

class ThestralRatingModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ThestralRating")
    View(MaterialRatingView::class) {
      Events("onRatingChange")
      Prop("configuration") { view: MaterialRatingView, config: RatingConfig -> view.configure(config) }
    }
  }
}

class MaterialRatingView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  private val onRatingChange by EventDispatcher<Map<String, Any>>()
  private var scheme: String? = null

  fun configure(config: RatingConfig) {
    if (childCount == 0 || scheme != config.scheme) {
      scheme = config.scheme
      val theme = config.scheme?.let { themed(it == "dark") } ?: context.materialTheme()
      replace(ControlledRatingBar(theme) { revision, score ->
        onRatingChange(mapOf("revision" to revision, "score" to score))
      })
    }
    (getChildAt(0) as ControlledRatingBar).configure(config)
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    val bar = getChildAt(0) ?: return
    // The platform tiles its drawable at intrinsic width. Fit the entire
    // strip into a narrow host, keeping touch coordinates in the same space.
    bar.measure(MeasureSpec.UNSPECIFIED, MeasureSpec.UNSPECIFIED)
    val scale = minOf(width.toFloat() / bar.measuredWidth.coerceAtLeast(1),
      height.toFloat() / bar.measuredHeight.coerceAtLeast(1))
    bar.pivotX = 0f
    bar.pivotY = 0f
    bar.scaleX = scale
    bar.scaleY = scale
    bar.translationX = (width - bar.measuredWidth * scale) / 2
    bar.translationY = (height - bar.measuredHeight * scale) / 2
    bar.layout(0, 0, bar.measuredWidth, bar.measuredHeight)
  }
}

internal class ControlledRatingBar(context: Context, propose: (Int, Double) -> Unit) : RatingBar(context) {
  private var config = RatingConfig()
  private val touch = MaterialSingleTouch(this)
  private var touchRevision: Int? = null

  init {
    setOnRatingBarChangeListener { _, next, fromUser ->
      if (fromUser) {
        // A rejected edit may cause no React render at all.
        rating = config.score.toFloat()
        if (isEnabled && !isIndicator && next != rating &&
          (touchRevision == null || touchRevision == config.revision)) {
          propose(config.revision, next.toDouble())
        }
      }
    }
  }

  fun configure(next: RatingConfig) {
    config = next
    layoutDirection = if (next.direction == "rtl") LAYOUT_DIRECTION_RTL else LAYOUT_DIRECTION_LTR
    isEnabled = next.enabled
    setIsIndicator(next.readOnly)
    numStars = next.max
    stepSize = next.step.toFloat()
    keyProgressIncrement = 1
    rating = next.score.toFloat()
    contentDescription = next.label
    ViewCompat.setStateDescription(this, next.text)
  }

  override fun onTouchEvent(event: MotionEvent) = touch.dispatchControl(this, event) { contact ->
    val action = contact.actionMasked
    if (action == MotionEvent.ACTION_DOWN) touchRevision = config.revision
    if (action == MotionEvent.ACTION_CANCEL) touchRevision = -1
    val handled = super.onTouchEvent(contact)
    if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) {
      touchRevision = null
      rating = config.score.toFloat()
    }
    handled
  }
}
