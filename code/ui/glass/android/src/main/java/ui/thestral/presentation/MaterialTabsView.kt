package ui.thestral.presentation

import android.content.Context
import com.google.android.material.tabs.TabLayout
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import kotlin.math.roundToInt

class MaterialTabsView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  private val onInputChange by EventDispatcher<Map<String, String>>()
  private var config: InputConfiguration? = null
  private var updating = false

  fun configure(next: InputConfiguration) {
    val previous = config
    config = next
    updating = true
    try {
      if (previous?.dark != next.dark) {
        val tabs = TabLayout(themed(next.dark))
        tabs.addOnTabSelectedListener(object : TabLayout.OnTabSelectedListener {
          override fun onTabSelected(tab: TabLayout.Tab) {
            if (updating || tabs.parent !== this@MaterialTabsView) return
            val current = config ?: return
            val item = current.options.getOrNull(tab.position) ?: return
            if (!current.disabled && !item.disabled && tabs.isAttachedToWindow) {
              onInputChange(mapOf("value" to item.value))
            }
          }
          override fun onTabReselected(tab: TabLayout.Tab) = Unit
          override fun onTabUnselected(tab: TabLayout.Tab) = Unit
        })
        replace(tabs)
      }
      val tabs = getChildAt(0) as TabLayout
      tabs.layoutDirection = when (next.direction) {
        "rtl" -> LAYOUT_DIRECTION_RTL
        "ltr" -> LAYOUT_DIRECTION_LTR
        else -> LAYOUT_DIRECTION_INHERIT
      }
      tabs.contentDescription = next.label
      tabs.inputIdentifier(next.testID)
      val selected = next.options.indexOfFirst { it.value == next.value }
      if (tabs.tabCount != next.options.size || (selected < 0 && tabs.selectedTabPosition >= 0)) {
        tabs.removeAllTabs()
        repeat(next.options.size) { tabs.addTab(tabs.newTab(), false) }
      }
      next.options.forEachIndexed { index, item ->
        val tab = requireNotNull(tabs.getTabAt(index))
        if (tab.text != item.label) tab.text = item.label
        tab.view.inputIdentifier(item.testID)
        tab.view.isEnabled = !next.disabled && !item.disabled
        tab.view.isFocusable = tab.view.isEnabled
      }
      if (selected >= 0 && tabs.selectedTabPosition != selected) {
        tabs.selectTab(tabs.getTabAt(selected))
      }
    } finally {
      updating = false
    }
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val tabs = getChildAt(0) as? TabLayout
    if (tabs != null && MeasureSpec.getMode(widthMeasureSpec) != MeasureSpec.UNSPECIFIED) {
      // Keep a primary tab's touch target intact on narrower or split panes.
      val target = (PlatformLayout.minimumHitTarget * resources.displayMetrics.density).roundToInt()
      val mode = if (tabs.tabCount * target > MeasureSpec.getSize(widthMeasureSpec))
        TabLayout.MODE_SCROLLABLE else TabLayout.MODE_FIXED
      if (tabs.tabMode != mode) tabs.tabMode = mode
    }
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
  }
}
