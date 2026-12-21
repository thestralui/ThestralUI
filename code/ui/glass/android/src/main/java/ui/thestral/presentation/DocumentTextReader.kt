package ui.thestral.presentation

import android.graphics.Rect
import android.os.Build
import android.os.Bundle
import android.view.ViewConfiguration
import android.view.accessibility.AccessibilityManager
import android.webkit.WebView
import android.widget.TextView
import androidx.core.view.ViewConfigurationCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.customview.widget.ExploreByTouchHelper

/** One native focus target per rendered text block, in document order. */
internal class DocumentTextReader(
  browser: WebView,
  fields: List<DocumentText>
) : ExploreByTouchHelper(browser) {
  // Android paints its focus stroke inside each virtual rectangle. Reserve a
  // little more than that stroke so letters and diacritics stay clear on every side.
  // Older releases expose only the system's hover tolerance.
  private val fields = run {
    val hover = ViewConfigurationCompat.getScaledHoverSlop(ViewConfiguration.get(browser.context))
    val stroke = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      browser.context.getSystemService(AccessibilityManager::class.java)?.accessibilityFocusStrokeWidth
    } else null
    val clearance = (stroke ?: hover) + hover / 2
    val stacked = (1 until fields.size).all { fields[it - 1].bounds.bottom <= fields[it].bounds.top }
    fields.mapIndexed { index, field ->
      val block = field.bounds
      val target = Rect(
        maxOf(PlatformLayout.zero, block.left - clearance),
        maxOf(PlatformLayout.zero, block.top - clearance),
        minOf(browser.width, block.right + clearance),
        minOf(browser.height, block.bottom + clearance)
      )
      // Divide each available gap without moving the paint bounds. A shared edge stays put.
      fun shareGap(neighbor: Rect) {
        when {
          neighbor.bottom <= block.top ->
            target.top = maxOf(target.top, block.top - (block.top - neighbor.bottom) / 2)
          neighbor.top >= block.bottom ->
            target.bottom = minOf(target.bottom, block.bottom + (neighbor.top - block.bottom) / 2)
          neighbor.right <= block.left ->
            target.left = maxOf(target.left, block.left - (block.left - neighbor.right) / 2)
          neighbor.left >= block.right ->
            target.right = minOf(target.right, block.right + (neighbor.left - block.right) / 2)
          else -> target.set(block)
        }
      }
      if (stacked) {
        if (index > 0) shareGap(fields[index - 1].bounds)
        if (index < fields.lastIndex) shareGap(fields[index + 1].bounds)
      } else {
        for (other in fields) if (other !== field) shareGap(other.bounds)
      }
      field.copy(bounds = target)
    }
  }

  override fun getVirtualViewAt(x: Float, y: Float): Int {
    val index = fields.indexOfFirst { it.bounds.contains(x.toInt(), y.toInt()) }
    return if (index < 0) INVALID_ID else index
  }

  override fun getVisibleVirtualViews(ids: MutableList<Int>) { ids.addAll(fields.indices) }

  override fun onPopulateNodeForVirtualView(id: Int, node: AccessibilityNodeInfoCompat) {
    val field = fields.getOrNull(id)
    node.className = TextView::class.java.name
    node.text = field?.text.orEmpty()
    node.isImportantForAccessibility = field != null
    node.isHeading = field?.heading == true
    node.setBoundsInParent(field?.bounds ?: Rect())
  }

  override fun onPerformActionForVirtualView(id: Int, action: Int, args: Bundle?) = false
}
