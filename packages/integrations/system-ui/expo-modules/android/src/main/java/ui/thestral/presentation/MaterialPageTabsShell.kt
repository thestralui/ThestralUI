package ui.thestral.presentation

import android.content.Context
import android.view.ContextThemeWrapper
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import com.google.android.material.R as Material
import com.google.android.material.tabs.TabLayout
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/** Material owns the selection indicator and both icon states. The parent owns the adjustable range. */
class MaterialPageTabs(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true
  var page = 0
  var count = 0
  var dark = false
  var rtl = false
  private var appearance: Boolean? = null
  private lateinit var tabs: TabLayout

  fun update() {
    if (appearance != dark) {
      removeAllViews()
      val themed = (appContext.currentActivity ?: context).materialTheme(dark)
      gravity = Gravity.CENTER_VERTICAL
      tabs = LayoutInflater.from(themed).inflate(R.layout.thestral_page_tabs, this, false) as TabLayout
      addView(tabs)
      appearance = dark
    }
    tabs.layoutDirection = if (rtl) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
    if (tabs.tabCount != count) {
      tabs.removeAllTabs()
      repeat(count) { index ->
        tabs.addTab(tabs.newTab().setIcon(R.drawable.thestral_page_dot), index == page)
      }
    } else if (tabs.selectedTabPosition != page) {
      tabs.getTabAt(page)?.select()
    }
  }
}
