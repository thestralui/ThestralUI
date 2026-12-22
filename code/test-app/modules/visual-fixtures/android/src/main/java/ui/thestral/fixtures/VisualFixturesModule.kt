package ui.thestral.fixtures

import android.content.Context
import android.view.ContextThemeWrapper
import android.view.Gravity
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.LinearLayout
import com.google.android.material.R as Material
import com.google.android.material.card.MaterialCardView
import com.google.android.material.divider.MaterialDivider
import com.google.android.material.textview.MaterialTextView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.views.ExpoView
import kotlin.math.roundToInt

class VisualFixturesModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("VisualFixtures")
    View(BookRowView::class) {
      Prop("text") { view: BookRowView, text: String -> view.title.text = text }
      Prop("bookColor") { view: BookRowView, color: String ->
        view.cover.setCardBackgroundColor(android.graphics.Color.parseColor(color))
      }
    }
  }
}

// The document behind each control uses the same Android layout primitives as the reference.
class BookRowView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true
  private val themeContext = ContextThemeWrapper(
    appContext.currentActivity ?: context,
    Material.style.Theme_Material3_DayNight_NoActionBar
  )
  private fun dp(value: Int) = (value * resources.displayMetrics.density).roundToInt()

  val cover = MaterialCardView(themeContext).apply {
    radius = dp(5).toFloat()
    cardElevation = 0f
    strokeWidth = 0
  }

  val title = MaterialTextView(themeContext).apply { textSize = 17f }

  init {
    orientation = VERTICAL
    val row = LinearLayout(themeContext).apply {
      gravity = Gravity.CENTER_VERTICAL
      setPadding(0, dp(16), 0, dp(16))
      addView(cover, dp(32), dp(42))
      addView(title, LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { marginStart = dp(18) })
    }
    addView(row, MATCH_PARENT, WRAP_CONTENT)
    addView(MaterialDivider(themeContext), MATCH_PARENT, dp(1))
  }
}
