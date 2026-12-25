package ui.thestral.presentation

import android.content.Context
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityEvent
import android.widget.TextView
import androidx.core.view.AccessibilityDelegateCompat
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat.AccessibilityActionCompat.ACTION_COLLAPSE
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat.AccessibilityActionCompat.ACTION_EXPAND
import com.facebook.react.R as ReactR
import com.google.android.material.R as M
import com.facebook.react.uimanager.ReactAccessibilityDelegate
import com.facebook.react.uimanager.ReactAccessibilityDelegate.AccessibilityRole
import com.google.android.material.button.MaterialButton
import com.google.android.material.chip.Chip
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher

@OptimizedRecord
class MaterialActionConfig : Record {
  @Field var title: String? = null
  @Field var buttonVariant: String? = null
  @Field var controlSize: String? = null
  @Field var systemImageSize: Double? = null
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

  private fun openMenu(anchor: View, single: Boolean) {
    menu.show(anchor, single) { onMenuDismiss(emptyMap()) }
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
      next.expanded?.let { expanded ->
        info.stateDescription = host.context.getString(if (expanded) ReactR.string.state_expanded_description
          else ReactR.string.state_collapsed_description)
        if (host.isEnabled) info.addAction(if (expanded) ACTION_COLLAPSE else ACTION_EXPAND)
      }
    }

    override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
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
    val icon = materialIcon(next.systemImage)
    val iconOnly = next.title.isNullOrEmpty() && icon != 0
    val previousIconOnly = old != null && old.title.isNullOrEmpty() && materialIcon(old.systemImage) != 0
    if (old == null || next.dark != old.dark || next.testID != old.testID ||
      next.buttonVariant != old.buttonVariant || next.controlSize != old.controlSize ||
      next.systemImageSize != old.systemImageSize ||
      next.filterChip != old.filterChip || iconOnly != previousIconOnly) {
      menu.dismiss()
      val theme = themed(next.dark)
      replace(when {
        next.filterChip -> LayoutInflater.from(theme).inflate(R.layout.thestral_filter_chip, this, false)
        next.buttonVariant != null -> materialActionButton(theme, next, iconOnly)
        iconOnly -> MaterialActionButton(theme, M.attr.materialIconButtonFilledStyle)
        else -> MaterialActionButton(theme)
      })
    }
    val control = getChildAt(0) as TextView
    actionRole = next.role?.let { role ->
      AccessibilityRole.entries.firstOrNull { it.name.equals(role, ignoreCase = true) }
        ?: ReactAccessibilityDelegate.Role.fromValue(role)?.let { AccessibilityRole.fromRole(it) }
    }
    val roleClassName = actionRole?.let { AccessibilityRole.getValue(it) }
    when (control) {
      is Chip -> control.setAccessibilityClassName(roleClassName)
      is MaterialActionButton -> control.roleClassName = roleClassName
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
      val leading = if (disclosure) materialIcon(next.leadingSystemImage) else icon
      if (leading != 0) control.setChipIconResource(leading)
      control.isChipIconVisible = leading != 0
      // Chip resets its accessibility delegate in both close-icon setters,
      // even when visibility is unchanged.
      val showDisclosure = disclosure && icon != 0
      if (showDisclosure && (!control.isCloseIconVisible || old?.systemImage != next.systemImage)) {
        control.setCloseIconResource(icon)
      }
      if (control.isCloseIconVisible != showDisclosure) control.isCloseIconVisible = showDisclosure
      control.isChecked = next.selected
    } else if (control is MaterialButton) {
      if (icon == 0 || (next.single && !iconOnly)) control.icon = null else control.setIconResource(icon)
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
    if (old != null && (old.role != next.role || old.hint != next.hint || old.expanded != next.expanded)) {
      control.sendAccessibilityEvent(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
    }
    reportSize(control)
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
      val natural = naturalWidth to control.measuredHeight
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
    menu.close()
    super.onDetachedFromWindow()
  }
}
