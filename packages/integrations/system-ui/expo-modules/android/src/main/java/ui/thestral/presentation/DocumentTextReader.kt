package ui.thestral.presentation

import android.graphics.Rect
import android.os.Build
import android.os.Bundle
import android.view.ViewConfiguration
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.text.SpannableString
import android.text.Spanned
import android.text.style.LocaleSpan
import java.text.BreakIterator
import java.util.Locale
import android.view.accessibility.AccessibilityManager
import android.webkit.WebView
import android.widget.TextView
import androidx.core.view.ViewConfigurationCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.customview.widget.ExploreByTouchHelper

/** One native focus target per rendered text block, in document order. */
internal class DocumentTextReader(
  private val browser: WebView,
  fields: List<DocumentText>
) : ExploreByTouchHelper(browser) {
  // Android paints its focus stroke inside each virtual rectangle. Reserve a
  // little more than that stroke so letters and diacritics stay clear on every side.
  // Older releases expose only the system's hover tolerance.
  private var fields = targets(fields)
  private val cursors = mutableMapOf<Int, Int>()

  override fun onPopulateNodeForHost(node: AccessibilityNodeInfoCompat) {
    super.onPopulateNodeForHost(node)
    val count = fields.mapNotNull { it.listSize }.maxOrNull() ?: return
    node.setCollectionInfo(AccessibilityNodeInfoCompat.CollectionInfoCompat.obtain(count, 1, false))
  }

  fun updateLayout(next: List<DocumentText>): Boolean {
    if (next.size != fields.size || next.indices.any { fields[it].text != next[it].text }) return false
    fields = targets(next)
    invalidateRoot()
    return true
  }

  private fun targets(fields: List<DocumentText>): List<DocumentText> {
    val hover = ViewConfigurationCompat.getScaledHoverSlop(ViewConfiguration.get(browser.context))
    val stroke = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      browser.context.getSystemService(AccessibilityManager::class.java)?.accessibilityFocusStrokeWidth
    } else null
    val clearance = (stroke ?: hover) + hover / 2
    val stacked = (1 until fields.size).all { fields[it - 1].bounds.bottom <= fields[it].bounds.top }
    return fields.mapIndexed { index, field ->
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
    node.text = SpannableString(field?.text.orEmpty()).apply {
      field?.locales?.let { setSpan(LocaleSpan(it), 0, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE) }
    }
    field?.listRow?.let { row ->
      node.setCollectionItemInfo(AccessibilityNodeInfoCompat.CollectionItemInfoCompat.obtain(row, 1, 0, 1, field.heading))
    }
    node.movementGranularities = AccessibilityNodeInfo.MOVEMENT_GRANULARITY_CHARACTER or
      AccessibilityNodeInfo.MOVEMENT_GRANULARITY_WORD or AccessibilityNodeInfo.MOVEMENT_GRANULARITY_LINE
    node.addAction(AccessibilityNodeInfo.ACTION_NEXT_AT_MOVEMENT_GRANULARITY)
    node.addAction(AccessibilityNodeInfo.ACTION_PREVIOUS_AT_MOVEMENT_GRANULARITY)
    cursors[id]?.let { node.setTextSelection(it, it) }
    node.isFocusable = false
    node.isImportantForAccessibility = field != null
    node.isHeading = field?.heading == true
    node.setBoundsInParent(field?.bounds ?: Rect())
  }

  @Suppress("DEPRECATION")
  override fun onPerformActionForVirtualView(id: Int, action: Int, args: Bundle?): Boolean {
    val field = fields.getOrNull(id) ?: return false
    val next = when (action) {
      AccessibilityNodeInfo.ACTION_NEXT_AT_MOVEMENT_GRANULARITY -> true
      AccessibilityNodeInfo.ACTION_PREVIOUS_AT_MOVEMENT_GRANULARITY -> false
      else -> return false
    }
    val granularity = args?.getInt(AccessibilityNodeInfo.ACTION_ARGUMENT_MOVEMENT_GRANULARITY_INT) ?: return false
    val locale = field.locales?.get(0) ?: Locale.getDefault()
    val text = field.text
    val index = cursors[id] ?: if (next) 0 else text.length
    if (next && index == text.length || !next && index == 0) return false
    val boundary = when (granularity) {
      AccessibilityNodeInfo.MOVEMENT_GRANULARITY_CHARACTER -> BreakIterator.getCharacterInstance(locale)
      AccessibilityNodeInfo.MOVEMENT_GRANULARITY_WORD -> BreakIterator.getWordInstance(locale)
      AccessibilityNodeInfo.MOVEMENT_GRANULARITY_LINE -> null
      else -> return false
    }
    boundary?.setText(text)
    val end = if (next) boundary?.following(index) ?: text.indexOf('\n', index).let { if (it < 0) text.length else it + 1 }
      else boundary?.preceding(index) ?: (text.lastIndexOf('\n', index - 2) + 1)
    if (end == BreakIterator.DONE) return false
    cursors[id] = end
    val event = AccessibilityEvent.obtain(AccessibilityEvent.TYPE_VIEW_TEXT_TRAVERSED_AT_MOVEMENT_GRANULARITY)
    event.setSource(browser, id)
    event.packageName = browser.context.packageName
    event.className = TextView::class.java.name
    event.text.add(text)
    event.movementGranularity = granularity
    event.action = action
    event.fromIndex = minOf(index, end)
    event.toIndex = maxOf(index, end)
    browser.parent?.requestSendAccessibilityEvent(browser, event)
    invalidateVirtualView(id)
    return true
  }
}
