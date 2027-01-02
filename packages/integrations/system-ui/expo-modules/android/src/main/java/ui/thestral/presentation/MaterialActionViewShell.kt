package ui.thestral.presentation

import android.content.Context
import android.os.Bundle
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.TextView
import androidx.core.view.AccessibilityDelegateCompat
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat.AccessibilityActionCompat.ACTION_COLLAPSE
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat.AccessibilityActionCompat.ACTION_EXPAND
import com.facebook.react.R as ReactR
import com.facebook.react.uimanager.ReactAccessibilityDelegate
import com.facebook.react.uimanager.ReactAccessibilityDelegate.AccessibilityRole
import com.facebook.react.uimanager.util.ReactFindViewUtil
import com.google.android.material.button.MaterialButton
import com.google.android.material.chip.Chip
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher
import kotlin.math.roundToInt

@OptimizedRecord
class MaterialActionValue : Record {
  @Field var text: String? = null
  @Field var min: Double? = null
  @Field var max: Double? = null
  @Field var now: Double? = null

  fun range(): AccessibilityNodeInfoCompat.RangeInfoCompat? {
    val low = min?.toFloat() ?: return null
    val high = max?.toFloat() ?: return null
    val current = now?.toFloat() ?: return null
    if (!low.isFinite() || !high.isFinite() || high <= low || current !in low..high) return null
    return AccessibilityNodeInfoCompat.RangeInfoCompat(
      AccessibilityNodeInfoCompat.RangeInfoCompat.RANGE_TYPE_FLOAT, low, high, current)
  }
}

@OptimizedRecord
class MaterialNamedAction : Record {
  @Field var name = ""
  @Field var label: String? = null
}

@OptimizedRecord
class MaterialActionConfig : Record {
  @Field var title: String? = null
  @Field var buttonVariant: String? = null
  @Field var controlSize: String? = null
  @Field var compactWidth: Double? = null
  @Field var compactHeight: Double? = null
  @Field var controlShape: String? = null
  @Field var typography: MaterialTypography? = null
  @Field var foregroundColor: Int? = null
  @Field var disabledForegroundColor: Int? = null
  @Field var highlightedTint: Int? = null
  @Field var delayPressIn: Double? = null
  @Field var delayPressOut: Double? = null
  @Field var pressRetentionOffset: Map<String, Double>? = null
  @Field var labelledBy: List<String>? = null
  @Field var value: MaterialActionValue? = null
  @Field var actions: List<MaterialNamedAction>? = null
  @Field var checked: String? = null
  @Field var busy = false
  @Field var systemImageSize: Double? = null
  @Field var symbolEffect: MaterialSymbolEffect? = null
  @Field var systemImage: String? = null
  @Field var leadingSystemImage: String? = null
  @Field var focusable: Boolean = true
  @Field var accessible: Boolean = true
  @Field var filterChip = false
  @Field var dark = false
  @Field var selected = false
  @Field var disabled = false
  @Field var label: String? = null
  @Field var role: String? = null
  @Field var hint: String? = null
  @Field var expanded: Boolean? = null
  @Field var testID: String? = null
  @Field var single = false
  @Field var longPress = false
  @Field var imagePlacement: String? = null
}

class MaterialActionView(context: Context, appContext: AppContext) : MaterialControlHost(context, appContext) {
  init { alignMaterialFrame() }

  private val onControlAction by EventDispatcher<Map<String, String>>()
  private val onActivate by EventDispatcher<Map<String, String>>()
  private val onIntrinsicSize by EventDispatcher<Map<String, Double>>()
  private val onMenuAction by EventDispatcher<Map<String, String>>()
  private val onMenuDisplay by EventDispatcher<Map<String, String>>()
  private val onMenuDismiss by EventDispatcher<Map<String, String>>()
  private val onMenuDeferred by EventDispatcher<Map<String, String>>()
  internal val menu = MaterialMenuSession(
    { onMenuDisplay(mapOf("id" to it)) },
    { onMenuAction(mapOf("id" to it)) },
    { id, request -> onMenuDeferred(mapOf("id" to id, "request" to request)) }
  )
  private var config: MaterialActionConfig? = null
  private var actionRole: AccessibilityRole? = null
  private var size: Pair<Int, Int>? = null
  private var appearance: MaterialActionAppearance? = null
  private val named = mutableMapOf<Int, MaterialNamedAction>()
  private var tracking = false
  private var inside = false

  private fun openMenu(anchor: View, single: Boolean) {
    menu.show(this, single, anchor.context) { onMenuDismiss(emptyMap()) }
  }

  // Both widgets write their own checked state after the accessibility
  // delegate returns. Override only that node, never the widget's click state.
  internal fun applyAccessibilityCheck(info: AccessibilityNodeInfo) {
    val state = config?.checked ?: return
    info.isCheckable = true
    AccessibilityNodeInfoCompat.wrap(info).setChecked(when (state) {
      "mixed" -> AccessibilityNodeInfo.CHECKED_STATE_PARTIAL
      "true" -> AccessibilityNodeInfo.CHECKED_STATE_TRUE
      else -> AccessibilityNodeInfo.CHECKED_STATE_FALSE
    })
  }

  // Keep Material's node, provider and click handling. Read the current props
  // for every query so a recycled button cannot retain an old override.
  private inner class ActionDelegate(
    private val original: AccessibilityDelegateCompat
  ) : AccessibilityDelegateCompat() {
    override fun sendAccessibilityEvent(host: View, type: Int) = original.sendAccessibilityEvent(host, type)
    override fun sendAccessibilityEventUnchecked(host: View, event: AccessibilityEvent) =
      original.sendAccessibilityEventUnchecked(host, event)
    override fun dispatchPopulateAccessibilityEvent(host: View, event: AccessibilityEvent) =
      original.dispatchPopulateAccessibilityEvent(host, event)
    override fun onPopulateAccessibilityEvent(host: View, event: AccessibilityEvent) =
      original.onPopulateAccessibilityEvent(host, event)
    override fun onInitializeAccessibilityEvent(host: View, event: AccessibilityEvent) =
      original.onInitializeAccessibilityEvent(host, event)
    override fun onRequestSendAccessibilityEvent(host: ViewGroup, child: View, event: AccessibilityEvent) =
      original.onRequestSendAccessibilityEvent(host, child, event)
    override fun getAccessibilityNodeProvider(host: View) = original.getAccessibilityNodeProvider(host)

    override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfoCompat) {
      original.onInitializeAccessibilityNodeInfo(host, info)
      val next = config ?: return
      next.testID?.let { info.viewIdResourceName = it }
      next.hint?.let { info.hintText = it }
      actionRole?.let { ReactAccessibilityDelegate.setRole(info, it, host.context) }
      val descriptions = mutableListOf<String>()
      for (id in next.labelledBy.orEmpty()) {
        val caption = ReactFindViewUtil.findView(host.rootView, id) ?: continue
        info.addLabeledBy(caption)
        // Older Android releases retain only one relation.
        if (android.os.Build.VERSION.SDK_INT < 36) break
      }
      next.value?.let { value ->
        value.range()?.let { info.rangeInfo = it }
        value.text?.takeIf { it.isNotBlank() }?.let(descriptions::add)
          ?: value.now?.let { descriptions.add(java.text.NumberFormat.getNumberInstance().format(it)) }
      }
      if (next.checked == "mixed") descriptions.add(host.context.getString(ReactR.string.state_mixed_description))
      if (next.busy) descriptions.add(host.context.getString(ReactR.string.state_busy_description))
      next.expanded?.let { expanded ->
        descriptions.add(host.context.getString(if (expanded) ReactR.string.state_expanded_description
          else ReactR.string.state_collapsed_description))
        if (host.isEnabled) info.addAction(if (expanded) ACTION_COLLAPSE else ACTION_EXPAND)
      }
      if (descriptions.isNotEmpty()) info.stateDescription = descriptions.joinToString(", ")
      if (host.isEnabled) named.forEach { (id, action) ->
        info.addAction(AccessibilityNodeInfoCompat.AccessibilityActionCompat(id, action.label ?: action.name))
      }
    }

    override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
      named[action]?.let {
        if (!host.isEnabled || host.parent !== this@MaterialActionView || config?.accessible != true) return false
        onControlAction(mapOf("actionName" to it.name))
        return true
      }
      if (config?.expanded == null || (action != ACTION_EXPAND.id && action != ACTION_COLLAPSE.id)) {
        return original.performAccessibilityAction(host, action, args)
      }
      val next = config ?: return false
      val collapse = action == ACTION_COLLAPSE.id
      if (!host.isEnabled || host.parent !== this@MaterialActionView || next.expanded != collapse) return false
      if (menu.items != null) {
        if (menu.showing != collapse) return false
        if (collapse) {
          menu.dismiss()
          return true
        }
        if (next.longPress) return host.performLongClick()
      }
      return host.performClick()
    }
  }

  fun configure(next: MaterialActionConfig) {
    val old = config
    config = next
    val previousActions = named.entries.associate { it.value.name to it.key }
    named.clear()
    next.actions?.filter { it.name.isNotBlank() }?.distinctBy { it.name }?.forEach {
      val id = previousActions[it.name] ?: (0x3f000000 or View.generateViewId())
      named[id] = it
    }
    val icon = materialIcon(next.systemImage, context)
    val iconOnly = next.title.isNullOrEmpty() && icon != 0
    val previousIconOnly = old != null && old.title.isNullOrEmpty() && materialIcon(old.systemImage, context) != 0
    if (old == null || next.dark != old.dark || next.testID != old.testID ||
      next.buttonVariant != old.buttonVariant || next.controlSize != old.controlSize ||
      next.systemImageSize != old.systemImageSize ||
      next.compactHeight != old.compactHeight || (next.controlShape == "circle") != (old.controlShape == "circle") ||
      next.typography?.family != old.typography?.family || next.typography?.weight != old.typography?.weight ||
      next.typography?.size != old.typography?.size || next.typography?.lineHeight != old.typography?.lineHeight ||
      next.typography?.letterSpacing != old.typography?.letterSpacing ||
      next.typography?.maxFontSizeMultiplier != old.typography?.maxFontSizeMultiplier ||
      next.filterChip != old.filterChip || iconOnly != previousIconOnly) {
      val theme = themed(next.dark)
      if (old != null && next.dark != old.dark && old.testID == next.testID) menu.retheme(theme)
      else menu.dismiss()
      tracking = false
      val child = if (next.filterChip) LayoutInflater.from(theme).inflate(R.layout.thestral_filter_chip, this, false)
        else materialActionButton(theme, next, iconOnly)
      replace(child)
      appearance = (child as? MaterialButton)?.let(::MaterialActionAppearance)
    }
    val control = getChildAt(0) as TextView
    actionRole = next.role?.let { role ->
      AccessibilityRole.entries.firstOrNull { it.name.equals(role, ignoreCase = true) }
        ?: ReactAccessibilityDelegate.Role.fromValue(role)?.let { AccessibilityRole.fromRole(it) }
    }
    val roleClassName = actionRole?.let { AccessibilityRole.getValue(it) }
    when (control) {
      is Chip -> control.setAccessibilityClassName(roleClassName)
      is MaterialActionButton -> {
        control.roleClassName = roleClassName
        control.delayPressIn = next.delayPressIn?.toLong()?.coerceAtLeast(0) ?: 0
        control.delayPressOut = next.delayPressOut?.toLong()?.coerceAtLeast(0) ?: 0
        appearance?.apply(next)
      }
    }
    control.text = if (!iconOnly && next.title.isNullOrEmpty()) next.label else next.title
    control.contentDescription = next.label
    control.isEnabled = !next.disabled
    control.isSelected = next.selected
    control.isFocusable = next.focusable
    control.importantForAccessibility = if (next.accessible) IMPORTANT_FOR_ACCESSIBILITY_YES else IMPORTANT_FOR_ACCESSIBILITY_NO
    if (next.disabled) menu.dismiss()
    if (control is Chip) {
      val disclosure = next.imagePlacement == "trailing"
      val leading = if (disclosure) materialIcon(next.leadingSystemImage, context) else icon
      if (leading != 0) control.setChipIconResource(leading)
      control.isChipIconVisible = leading != 0
      // Chip resets its accessibility delegate in both close-icon setters,
      // even when visibility is unchanged.
      val showDisclosure = disclosure && icon != 0
      if (showDisclosure && (!control.isCloseIconVisible || old?.systemImage != next.systemImage)) {
        // A filter chip uses the filled Material dropdown marker for its menu.
        control.setCloseIconResource(
          if (next.systemImage == "chevron.down") R.drawable.thestral_arrow_drop_down else icon
        )
      }
      if (control.isCloseIconVisible != showDisclosure) control.isCloseIconVisible = showDisclosure
      control.isChecked = next.selected
    } else if (control is MaterialActionButton) {
      control.updateSymbol(if (next.single && !iconOnly) 0 else icon, next.symbolEffect)
      if (!iconOnly) control.iconGravity = when (next.imagePlacement) {
        "trailing" -> MaterialButton.ICON_GRAVITY_TEXT_END
        "top" -> MaterialButton.ICON_GRAVITY_TEXT_TOP
        else -> MaterialButton.ICON_GRAVITY_TEXT_START
      }
    }
    control.setOnClickListener {
      // CompoundButton toggles before delivering the click. Only the next
      // controlled configuration can commit a selection.
      (it as? Chip)?.isChecked = next.selected
      if (!next.longPress && menu.items != null) openMenu(it, next.single) else onActivate(emptyMap())
    }
    if (next.longPress) control.setOnLongClickListener {
      if (menu.items == null) false else { openMenu(it, next.single); true }
    } else control.isLongClickable = false
    val delegate = ViewCompat.getAccessibilityDelegate(control)
    if (delegate !is ActionDelegate) {
      ViewCompat.setAccessibilityDelegate(control, ActionDelegate(delegate ?: AccessibilityDelegateCompat()))
    }
    if (old != null && (old.role != next.role || old.hint != next.hint || old.expanded != next.expanded ||
      old.checked != next.checked || old.busy != next.busy || old.selected != next.selected ||
      old.labelledBy != next.labelledBy || old.value != next.value || old.actions != next.actions)) {
      control.sendAccessibilityEvent(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
    }
    reportSize(control)
  }

  private fun pixels(value: Double?): Int? = value?.takeIf { it.isFinite() && it > 0 }
    ?.let { (it * resources.displayMetrics.density).roundToInt() }

  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
    val button = getChildAt(0) as? MaterialButton
    val policy = config
    if (button == null || policy == null || (policy.compactWidth == null && policy.compactHeight == null &&
      policy.controlShape != "circle")) {
      super.onLayout(changed, left, top, right, bottom)
      return
    }
    val circle = policy.controlShape == "circle"
    val w = minOf(width, pixels(policy.compactWidth) ?: width)
    val h = minOf(height, pixels(policy.compactHeight) ?: height)
    val faceWidth = if (circle) minOf(w, h) else w
    val faceHeight = if (circle) minOf(w, h) else h
    val x = (width - faceWidth) / 2
    val y = (height - faceHeight) / 2
    button.measure(MeasureSpec.makeMeasureSpec(faceWidth, MeasureSpec.EXACTLY),
      MeasureSpec.makeMeasureSpec(faceHeight, MeasureSpec.EXACTLY))
    button.layout(x, y, x + faceWidth, y + faceHeight)
  }

  // Forward the larger row to the real MaterialButton. Only a gesture that
  // started in the row can use retention, and the native control still clicks.
  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    val button = getChildAt(0) as? MaterialButton ?: return super.dispatchTouchEvent(event)
    val offset = config?.pressRetentionOffset
    if (!tracking && offset == null && button.width == width && button.height == height)
      return super.dispatchTouchEvent(event)
    val action = event.actionMasked
    if (action == MotionEvent.ACTION_DOWN) {
      tracking = button.isEnabled && event.x >= 0 && event.y >= 0 && event.x < width && event.y < height
      inside = tracking
    }
    if (!tracking) return false
    fun edge(name: String) = pixels(offset?.get(name)) ?: PlatformLayout.zero
    val retained = event.x >= -edge("left") && event.x < width + edge("right") &&
      event.y >= -edge("top") && event.y < height + edge("bottom")
    val forwarded = MotionEvent.obtain(event)
    try {
      if (action == MotionEvent.ACTION_CANCEL || !button.isEnabled || event.pointerCount > 1) {
        forwarded.action = MotionEvent.ACTION_CANCEL
        tracking = false
      } else if (!retained) {
        forwarded.action = MotionEvent.ACTION_CANCEL
        inside = false
      } else if (!inside && action == MotionEvent.ACTION_MOVE) {
        forwarded.action = MotionEvent.ACTION_DOWN
        inside = true
      }
      if (action == MotionEvent.ACTION_UP) {
        tracking = false
        if (!inside) forwarded.action = MotionEvent.ACTION_CANCEL
      }
      forwarded.setLocation((event.x - button.left).coerceIn(0f, maxOf(0, button.width - 1).toFloat()),
        (event.y - button.top).coerceIn(0f, maxOf(0, button.height - 1).toFloat()))
      button.dispatchTouchEvent(forwarded)
      return true
    } finally { forwarded.recycle() }
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    if (w != oldw) {
      val button = getChildAt(0) as? MaterialButton
      if (button != null && !button.text.isNullOrEmpty()) reportSize(button)
    }
  }

  private fun reportSize(control: TextView) {
    // Keep the intrinsic width for Yoga, but allow a constrained title to wrap.
    post {
      if (!isAttachedToWindow || control.parent !== this) return@post
      val unconstrained = MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)
      control.measure(unconstrained, unconstrained)
      val naturalWidth = control.measuredWidth
      if (control is MaterialButton && !control.text.isNullOrEmpty() && width in 1 until naturalWidth) {
        control.measure(MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY), unconstrained)
      }
      val natural = maxOf(naturalWidth, pixels(config?.compactWidth) ?: PlatformLayout.zero) to
        maxOf(control.measuredHeight, pixels(config?.compactHeight) ?: PlatformLayout.zero)
      if (size != natural) {
        size = natural
        val density = resources.displayMetrics.density.toDouble()
        onIntrinsicSize(mapOf("width" to natural.first / density, "height" to natural.second / density))
      }
      // Measuring wrap content can change TextView's internal layout, including
      // MaterialButton's icon offset. Restore the current constraints even if
      // Yoga supplied a fixed width and the parent bounds never changed.
      control.forceLayout()
      forceLayout()
      measureAndLayout()
    }
  }

  override fun onDetachedFromWindow() {
    tracking = false
    // Notify the owning row before clearing pending loads. A detached
    // Fabric host can reattach with the same menu snapshot.
    menu.dismiss()
    menu.close()
    super.onDetachedFromWindow()
  }
}
