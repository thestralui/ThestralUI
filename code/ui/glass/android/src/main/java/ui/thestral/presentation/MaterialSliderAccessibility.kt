package ui.thestral.presentation

import android.content.res.ColorStateList
import android.graphics.Rect
import android.os.Bundle
import android.view.View
import android.view.ViewTreeObserver
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction.ACTION_SET_PROGRESS
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction.ACTION_SHOW_ON_SCREEN
import android.view.accessibility.AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS
import android.view.accessibility.AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE
import android.view.accessibility.AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS
import android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD
import android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_FORWARD
import android.view.accessibility.AccessibilityNodeInfo.RangeInfo
import android.view.accessibility.AccessibilityNodeProvider
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import com.facebook.react.uimanager.util.ReactFindViewUtil
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import kotlin.math.roundToInt

@OptimizedRecord
class SliderThumbMetadata : Record {
  @Field var hint: String? = null
  @Field var valueText: String? = null
  @Field var labelledBy: String? = null

  internal fun describe(host: View, node: AccessibilityNodeInfo) {
    val info = AccessibilityNodeInfoCompat.wrap(node)
    info.hintText = hint
    labelledBy?.let { id ->
      ReactFindViewUtil.findView(host.rootView, id)?.let { info.setLabeledBy(it) }
    }
  }
}

// Slider and RangeSlider have a package-private base. Resolve both sets of
// overrides against each instance's original (possibly non-square) thumb.
internal data class MaterialSliderStyle(
  val width: Int, val height: Int, val trackHeight: Int,
  val thumb: ColorStateList, val active: ColorStateList, val inactive: ColorStateList
) {
  fun resolve(config: InputConfiguration, density: Float): MaterialSliderStyle {
    fun pixels(dp: Double?) = dp?.takeIf { it.isFinite() && it > 0 }
      ?.let { (it * density).roundToInt().coerceAtLeast(1) }
    val diameter = pixels(config.thumbSize)
    return MaterialSliderStyle(diameter ?: width, diameter ?: height,
      pixels(config.trackHeight) ?: trackHeight,
      config.sliderThumbTint?.let(ColorStateList::valueOf) ?: thumb,
      config.sliderActiveTint?.let(ColorStateList::valueOf) ?: active,
      config.sliderTrackTint?.let(ColorStateList::valueOf) ?: inactive)
  }
}

/**
 * Preserve Material's thumb, hit testing and focus. Its internal positions are
 * tick indices (or fractions), while Android services read and set public values.
 */
internal class MaterialSliderAccessibility(
  private val slider: MaterialRangeSlider,
  val original: AccessibilityNodeProvider,
  private val range: () -> MaterialInputRange
) : AccessibilityNodeProvider() {
  private var focus: ThumbFocus? = null
  // Dialog rotation tracking can sample the accepted focus without
  // constructing a new virtual node for every channel on every frame.
  internal val hasFocusedThumb get() = focus != null

  // Material reports virtual focus while Android still has the previous
  // view focused. A parent handling that event can therefore follow the
  // wrong child. Start watching the accepted thumb after dispatch returns.
  // A floating window can also move on screen with no child layout change.
  private inner class ThumbFocus : ViewTreeObserver.OnPreDrawListener, View.OnAttachStateChangeListener {
    private val manager = slider.context.getSystemService(AccessibilityManager::class.java)
    private val location = IntArray(2)
    private val visible = Rect()
    private val previous = Rect()
    private var position = slider.value
    private var checkHidden = false

    init {
      readFrame(previous)
      slider.addOnAttachStateChangeListener(this)
      slider.viewTreeObserver.addOnPreDrawListener(this)
    }

    private fun readFrame(frame: Rect) {
      if (slider.getLocalVisibleRect(frame)) {
        slider.getLocationOnScreen(location)
        frame.offset(location[0], location[1])
      } else frame.setEmpty()
    }

    override fun onViewAttachedToWindow(view: View) = Unit
    override fun onViewDetachedFromWindow(view: View) = stop()

    fun stop() {
      if (focus !== this) return
      focus = null
      slider.removeOnAttachStateChangeListener(this)
      val tree = slider.viewTreeObserver
      if (tree.isAlive) tree.removeOnPreDrawListener(this)
    }

    @Suppress("DEPRECATION")
    override fun onPreDraw(): Boolean {
      if (focus !== this || slider.windowVisibility != View.VISIBLE) return true
      if (manager?.isEnabled != true) {
        stop()
        return true
      }
      readFrame(visible)
      if (!checkHidden && !visible.isEmpty && visible == previous && position == slider.value) return true
      previous.set(visible)
      position = slider.value
      val thumb = createAccessibilityNodeInfo(0)
      val reading = thumb?.isAccessibilityFocused == true
      thumb?.getBoundsInScreen(visible)
      thumb?.recycle()
      if (!reading) {
        stop()
      } else if (visible.isEmpty) {
        // A resizing editor can still reveal its channel in this pre-draw.
        // Recheck once without pulling a user's scroll back to the slider.
        if (checkHidden) {
          checkHidden = false
          performAction(0, ACTION_CLEAR_ACCESSIBILITY_FOCUS, null)
        } else {
          checkHidden = true
          slider.rootView.postInvalidateOnAnimation()
        }
      } else {
        checkHidden = false
        // ViewRoot caches a virtual node's screen rectangle separately
        // from the live provider. Refresh it without moving reader focus.
        slider.sendAccessibilityEventUnchecked(AccessibilityEvent.obtain(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED).apply {
          contentChangeTypes = AccessibilityEvent.CONTENT_CHANGE_TYPE_SUBTREE
        })
      }
      return true
    }
  }

  // Material's virtual child can extend beyond its real scroll viewport,
  // particularly when the content container allows children to draw outside
  // its bounds. Use the same clipping as the Android host node.
  @Suppress("DEPRECATION")
  private fun hostBounds(): Rect? {
    if (!slider.isAttachedToWindow) return null
    val host = original.createAccessibilityNodeInfo(HOST_VIEW_ID) ?: return null
    return Rect().also {
      host.getBoundsInScreen(it)
      host.recycle()
    }
  }

  private fun reveal(): Boolean {
    if (!slider.isShown || slider.width <= 0 || slider.height <= 0) return false
    // The thumb is a virtual node. Its provider owns the reveal after
    // focus is accepted, including any fitting external label and value.
    val path = generateSequence<View>(slider) { it.parent as? View }
    val target = fittingReaderGroup(path.asIterable()) ?: slider
    val frame = Rect()
    target.getDrawingRect(frame)
    if (target.requestRectangleOnScreen(frame, true)) return true
    val visible = hostBounds() ?: return false
    return visible.width() >= slider.width && visible.height() >= slider.height
  }

  // RangeInfo and SET_PROGRESS can only carry floats. Keep the track coordinates
  // when two adjacent public values would be indistinguishable to the service.
  private fun MaterialInputRange.supportsValues(): Boolean {
    val start = amount(0f).toFloat()
    val end = amount(trackEnd).toFloat()
    if (!start.isFinite() || !end.isFinite() || start >= end) return false
    if (!discrete || trackEnd == 1f) return true
    // Distinct neighbours at the ends do not guarantee distinct interior ticks.
    // Compare the grid spacing with the largest float gap inside this interval.
    val spacing = maxOf(Math.nextUp(start) - start, end - Math.nextDown(end))
    val tick = (amount(trackEnd) - amount(0f)) / trackEnd
    return tick > spacing || (tick == spacing.toDouble() && amount(0f) == start.toDouble())
  }

  @Suppress("DEPRECATION")
  private fun describe(node: AccessibilityNodeInfo?): AccessibilityNodeInfo? {
    if (node?.rangeInfo == null) return node
    val limits = range()
    node.isImportantForAccessibility = true
    node.isEnabled = slider.isEnabled
    slider.thumb?.describe(slider, node)
    slider.readerValueText?.let { reading ->
      // Material appends a bare number to the name. Let the localized value
      // stand alone as the state, preserving the real range and adjust actions.
      node.contentDescription = slider.contentDescription
      AccessibilityNodeInfoCompat.wrap(node).stateDescription = reading
    }
    node.addAction(ACTION_SHOW_ON_SCREEN)
    hostBounds()?.let { visible ->
      val thumb = Rect()
      node.getBoundsInScreen(thumb)
      if (!thumb.intersect(visible)) {
        thumb.setEmpty()
        node.isVisibleToUser = false
      }
      node.setBoundsInScreen(thumb)
    }
    if (!slider.isEnabled) node.removeAction(ACTION_SET_PROGRESS)
    if (!limits.editable) {
      // Material still needs a positive physical span for a fixed field.
      // Do not announce its placeholder range as the owner's value.
      val fixed = limits.amount(0f)
      val value = fixed.toFloat()
      node.rangeInfo = if (value.isFinite() && (value != 0f || fixed == 0.0))
        RangeInfo.obtain(RangeInfo.RANGE_TYPE_FLOAT, value, value, value)
      else null
    } else if (limits.supportsValues()) {
      node.rangeInfo = RangeInfo.obtain(RangeInfo.RANGE_TYPE_FLOAT,
        limits.amount(0f).toFloat(), limits.amount(limits.trackEnd).toFloat(),
        limits.amount(slider.value).toFloat())
    }
    return node
  }

  // A single-value Material Slider has one virtual child. Its provider
  // indexes directly into the value list even for obsolete reader IDs.
  override fun createAccessibilityNodeInfo(id: Int) = when (id) {
    HOST_VIEW_ID -> original.createAccessibilityNodeInfo(id)
    0 -> describe(original.createAccessibilityNodeInfo(id))
    else -> null
  }
  override fun findFocus(focus: Int) = describe(original.findFocus(focus))
  override fun findAccessibilityNodeInfosByText(text: String, id: Int) =
    original.findAccessibilityNodeInfosByText(text, id)?.onEach { describe(it) }

  override fun addExtraDataToAccessibilityNodeInfo(id: Int, node: AccessibilityNodeInfo, key: String, args: Bundle?) {
    original.addExtraDataToAccessibilityNodeInfo(id, node, key, args)
  }

  override fun performAction(id: Int, action: Int, args: Bundle?): Boolean {
    if (id == HOST_VIEW_ID) return original.performAction(id, action, args)
    if (id != 0) return false
    if (action == ACTION_SHOW_ON_SCREEN.id) return reveal()
    if (action == ACTION_ACCESSIBILITY_FOCUS) {
      // A refresh or repeated request must not reverse a manual swipe.
      val accepted = original.performAction(id, action, args)
      if (accepted) {
        focus?.stop()
        if (slider.isAttachedToWindow) focus = ThumbFocus()
        reveal()
      }
      return accepted
    }
    if (action == ACTION_CLEAR_ACCESSIBILITY_FOCUS) {
      val cleared = original.performAction(id, action, args)
      if (cleared) focus?.stop()
      return cleared
    }
    // A queued adjustment can outlive its dialog or its recycled field.
    // Keep focus clearing and explicit reveal available during transitions.
    if (action == ACTION_SET_PROGRESS.id || action == ACTION_SCROLL_FORWARD || action == ACTION_SCROLL_BACKWARD) {
      if (!slider.isEnabled || !slider.isAttachedToWindow || !slider.isShown ||
        slider.windowVisibility != View.VISIBLE || slider.accessibilityNodeProvider !== this) return false
    }
    if (action == ACTION_SET_PROGRESS.id) {
      if (args == null) return false
      val requested = args.getFloat(ACTION_ARGUMENT_PROGRESS_VALUE, Float.NaN)
      if (!requested.isFinite()) return false
      val limits = range()
      val position = when {
        limits.supportsValues() -> limits.position(requested.toDouble())
        limits.discrete -> requested.coerceIn(0f, limits.trackEnd).roundToInt().toFloat()
        else -> requested.coerceIn(0f, limits.trackEnd)
      }
      return original.performAction(id, action, Bundle(args).apply {
        putFloat(ACTION_ARGUMENT_PROGRESS_VALUE, position)
      })
    }
    // Material advertises forward at the minimum in either direction, but
    // reverses the actual increment in RTL. Match the advertised actions.
    val mapped = if (slider.layoutDirection == View.LAYOUT_DIRECTION_RTL) when (action) {
      ACTION_SCROLL_FORWARD -> ACTION_SCROLL_BACKWARD
      ACTION_SCROLL_BACKWARD -> ACTION_SCROLL_FORWARD
      else -> action
    } else action
    return original.performAction(id, mapped, args)
  }
}
