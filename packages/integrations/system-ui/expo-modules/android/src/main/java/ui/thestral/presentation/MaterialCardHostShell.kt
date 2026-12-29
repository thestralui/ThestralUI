package ui.thestral.presentation

import android.content.Context
import android.view.ViewGroup
import com.facebook.react.views.view.ReactViewGroup
import com.google.android.material.R as M
import com.google.android.material.card.MaterialCardView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.views.ExpoView

@OptimizedRecord
class CardConfiguration : Record {
  @Field var dark = false
  @Field var variant = "filled"
  @Field var testID: String? = null
}

class MaterialCardHost(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true
  // MaterialCardView is a FrameLayout. Keep Yoga's child positions and
  // responder targets inside one stable React container across style changes.
  internal val content = ReactViewGroup(context)
  private var appearance: Pair<Boolean, String>? = null

  init {
    clipChildren = false
    clipToPadding = false
  }

  fun configure(config: CardConfiguration) {
    val next = config.dark to config.variant
    if (next != appearance) {
      val style = when (config.variant) {
        "elevated" -> M.attr.materialCardViewElevatedStyle
        "outlined" -> M.attr.materialCardViewOutlinedStyle
        else -> M.attr.materialCardViewFilledStyle
      }
      val theme = (appContext.currentActivity ?: context).materialTheme(config.dark)
      val card = MaterialCardView(theme, null, style)
      (content.parent as? ViewGroup)?.removeView(content)
      removeAllViews()
      card.addView(content, LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
      addView(card, LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
      appearance = next
    }
    getChildAt(0).inputIdentifier(config.testID)
  }
}
