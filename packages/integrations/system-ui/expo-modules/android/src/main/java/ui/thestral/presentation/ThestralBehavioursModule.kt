package ui.thestral.presentation

import android.content.ClipData
import android.content.Context
import android.os.Bundle
import android.view.DragEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.Gravity
import android.view.ViewGroup
import android.content.res.ColorStateList
import com.google.android.material.R as M
import com.google.android.material.button.MaterialButton
import com.google.android.material.color.MaterialColors
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.FrameLayout
import android.widget.TextView
import androidx.coordinatorlayout.widget.CoordinatorLayout
import androidx.core.view.ViewCompat
import com.facebook.react.uimanager.RootView
import com.google.android.material.behavior.SwipeDismissBehavior
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import java.util.Locale
import kotlin.math.hypot
import kotlin.math.roundToInt

private data class LocalCard(val value: String, val source: CardInteractionView)

class ThestralBehavioursModule : Module() {
  private val pointerSource = lazy {
    val manager = requireNotNull(appContext.reactContext).getSystemService(android.hardware.input.InputManager::class.java)
    PointerCapabilities(requireNotNull(manager)) { sendEvent("onInputCapabilities", it) }
  }
  private val pointers by pointerSource
  private val keyboardTargets = mutableMapOf<Int, KeyboardTarget>()

  override fun definition() = ModuleDefinition {
    Name("ThestralBehaviours")
    Events("onKeyboardTarget", "onInputCapabilities")
    Function("inputCapabilities") { pointers.snapshot }
    Function("regionNames") { regions: List<String>, language: String? ->
      val locale = language?.let { Locale.forLanguageTag(it) }
        ?: appContext.reactContext?.resources?.configuration?.locales?.get(0) ?: Locale.getDefault()
      regions.map { region ->
        Locale.Builder().setRegion(region).build().getDisplayCountry(locale).ifBlank { region }
      }
    }
    OnStartObserving("onInputCapabilities") { pointers.start() }
    OnStopObserving("onInputCapabilities") { pointers.stop() }
    AsyncFunction("registerKeyboardTarget") { view: View, id: Int, axis: String, observe: Boolean ->
      keyboardTargets.remove(id)?.release()
      keyboardTargets[id] = KeyboardTarget(view, appContext.currentActivity?.window, id, axis, observe) {
        sendEvent("onKeyboardTarget", it)
      }
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("releaseKeyboardTarget") { id: Int -> keyboardTargets.remove(id)?.release() }.runOnQueue(Queues.MAIN)
    AsyncFunction("focusKeyboardTarget") { id: Int -> keyboardTargets[id]?.focus() }.runOnQueue(Queues.MAIN)
    OnDestroy {
      if (pointerSource.isInitialized()) pointers.stop()
      android.os.Handler(android.os.Looper.getMainLooper()).post {
        keyboardTargets.values.forEach { it.release() }
        keyboardTargets.clear()
      }
    }
    AsyncFunction("activeKeyboardWindow") {
      appContext.currentActivity?.window?.decorView?.keyboardWindowId()
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("keyboardWindow") { view: View -> view.keyboardWindowMetrics() }.runOnQueue(Queues.MAIN)
    View(CommandScopeView::class) {
      Events("onInvoke")
      Prop("commands") { view: CommandScopeView, commands: List<KeyboardCommand> -> view.commands = commands }
      GroupView<CommandScopeView> {}
    }
    View(CardInteractionView::class) {
      Events("onTransfer", "onDragState")
      Prop("value") { view: CardInteractionView, value: String? -> view.value = value }
      Prop("acceptsDrop") { view: CardInteractionView, value: Boolean -> view.acceptsDrop = value }
      GroupView<CardInteractionView> {}
    }
    View(SwipeActionView::class) {
      Events("onActivate", "onRowSwipe")
      Prop("title") { view: SwipeActionView, value: String? -> view.actionTitle = value }
      Prop("systemImage") { view: SwipeActionView, value: String? -> view.actionIcon = value }
      Prop("destructive") { view: SwipeActionView, value: Boolean -> view.destructive = value }
      OnViewDidUpdateProps { view: SwipeActionView -> view.updateReveal() }
      Prop("rowLabel") { view: SwipeActionView, value: String? -> view.rowLabel = value }
      GroupView<SwipeActionView> {
        AddChildView { parent: SwipeActionView, child: View, index: Int -> parent.row.addView(child, index) }
        GetChildCount { it.row.childCount }
        GetChildViewAt { parent, index -> parent.row.getChildAt(index) }
        RemoveChildViewAt { parent, index -> parent.row.removeViewAt(index) }
        RemoveChildView { parent: SwipeActionView, child: View -> parent.row.removeView(child) }
      }
    }
  }
}

/** A drag must start from a stationary hold on one card. Never upgrade
 * scrolling, multiple fingers or an interrupted sequence into a transfer. */
internal class CardDragGesture(private val slop: Int) {
  private var item: String? = null
  private var originX = 0f
  private var originY = 0f
  val pending get() = item != null

  fun cancel() { item = null }

  fun handle(event: MotionEvent, value: String?): Boolean {
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        item = value
        originX = event.x
        originY = event.y
      }
      MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL, MotionEvent.ACTION_POINTER_DOWN -> cancel()
      MotionEvent.ACTION_MOVE -> {
        if (item == null || value != item || event.pointerCount != 1) {
          cancel()
        } else {
          // Android can batch a scroll and a later sample across the hold
          // deadline. Decide at the first crossing, as with separate events.
          val last = event.historySize
          for (sample in 0..last) {
            val x = if (sample == last) event.x else event.getHistoricalX(sample)
            val y = if (sample == last) event.y else event.getHistoricalY(sample)
            if (hypot(x - originX, y - originY) <= slop) continue
            cancel()
            val time = if (sample == last) event.eventTime else event.getHistoricalEventTime(sample)
            return event.getToolType(0) == MotionEvent.TOOL_TYPE_MOUSE ||
              time - event.downTime >= ViewConfiguration.getLongPressTimeout()
          }
        }
      }
    }
    return false
  }
}

class CardInteractionView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var value: String? = null
    set(next) {
      if (field == next) return
      // A recycled cell can return to its original item between moves.
      // Retire the contact and its scroll reservation at the first rebind.
      if (gesture.pending) {
        gesture.cancel()
        releaseHold()
      }
      field = next
    }
  var acceptsDrop = false
  private val onDragState by EventDispatcher<Map<String, Boolean>>()
  private val onTransfer by EventDispatcher<Map<String, String>>()
  private val gesture = CardDragGesture(ViewConfiguration.get(context).scaledTouchSlop)
  private var dragging = false
  private var activeCard: LocalCard? = null
  private val lift = Runnable {
    if (gesture.pending && isAttachedToWindow) {
      gesture.cancel()
      releaseHold()
      beginDrag(false)
    }
  }

  private fun beginDrag(accessible: Boolean): Boolean {
    val item = value ?: return false
    if (dragging || !isEnabled || !isShown) return false
    val flags = if (accessible && android.os.Build.VERSION.SDK_INT >= 32) DRAG_FLAG_ACCESSIBILITY_ACTION else 0
    dragging = startDragAndDrop(ClipData.newPlainText("", ""), DragShadowBuilder(this), LocalCard(item, this), flags)
    if (!dragging) return false
    if (!accessible) performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS)
    onDragState(mapOf("dragging" to true))
    return true
  }

  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    if (android.os.Build.VERSION.SDK_INT < 32 || !isEnabled) return
    val card = activeCard
    if (card == null && value != null) info.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_DRAG_START)
    if (card != null && acceptsDrop) info.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_DRAG_DROP)
    if (card?.source === this) info.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_DRAG_CANCEL)
  }

  override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
    if (android.os.Build.VERSION.SDK_INT >= 32 && isEnabled && isShown) {
      when (action) {
        AccessibilityNodeInfo.AccessibilityAction.ACTION_DRAG_START.id -> return beginDrag(true)
        AccessibilityNodeInfo.AccessibilityAction.ACTION_DRAG_CANCEL.id -> if (dragging) {
          cancelDragAndDrop()
          return true
        }
        AccessibilityNodeInfo.AccessibilityAction.ACTION_DRAG_DROP.id -> {
          val item = activeCard ?: return false
          if (!acceptsDrop) return false
          activeCard = null
          onTransfer(mapOf("value" to item.value))
          item.source.cancelDragAndDrop()
          return true
        }
      }
    }
    return super.performAccessibilityAction(action, arguments)
  }

  private val reserveHeldCard = Runnable { parent?.requestDisallowInterceptTouchEvent(true) }

  private fun releaseHold() {
    removeCallbacks(reserveHeldCard)
    removeCallbacks(lift)
    parent?.requestDisallowInterceptTouchEvent(false)
  }

  init {
    setOnDragListener { _, event ->
      val card = event.localState as? LocalCard
      when (event.action) {
        DragEvent.ACTION_DRAG_STARTED -> {
          val participate = card != null && (card.source === this || acceptsDrop)
          if (participate) {
            activeCard = card
            sendAccessibilityEvent(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
          }
          participate
        }
        DragEvent.ACTION_DROP -> if (acceptsDrop && card != null) {
          onTransfer(mapOf("value" to card.value))
          true
        } else false
        DragEvent.ACTION_DRAG_ENDED -> {
          activeCard = null
          sendAccessibilityEvent(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
          if (dragging && card?.source === this) {
            dragging = false
            onDragState(mapOf("dragging" to false))
          }
          true
        }
        else -> acceptsDrop
      }
    }
  }

  override fun onTouchEvent(event: MotionEvent): Boolean = super.onTouchEvent(event) || value != null

  override fun onRequestSendAccessibilityEvent(child: View, event: AccessibilityEvent): Boolean {
    val accepted = super.onRequestSendAccessibilityEvent(child, event)
    if (accepted && event.eventType == AccessibilityEvent.TYPE_VIEW_CLICKED) revealActivatedCard(child)
    return accepted
  }

  override fun onDetachedFromWindow() {
    gesture.cancel()
    releaseHold()
    activeCard = null
    if (dragging) {
      dragging = false
      onDragState(mapOf("dragging" to false))
    }
    super.onDetachedFromWindow()
  }

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    val item = value
    val pending = gesture.pending
    val start = gesture.handle(event, item)
    if (event.actionMasked == MotionEvent.ACTION_DOWN) {
      removeCallbacks(reserveHeldCard)
      removeCallbacks(lift)
      if (gesture.pending) {
        if (event.getToolType(0) != MotionEvent.TOOL_TYPE_MOUSE)
          postDelayed(lift, ViewConfiguration.getLongPressTimeout().toLong())
        // Keep a held card's first movement from being intercepted by its scroller.
        postDelayed(reserveHeldCard, (ViewConfiguration.getLongPressTimeout() - ViewConfiguration.getTapTimeout()).coerceAtLeast(0).toLong())
      }
    } else if (pending && !gesture.pending) {
      releaseHold()
    }
    if (start && item != null && beginDrag(false)) return true
    return super.dispatchTouchEvent(event)
  }
}

class SwipeActionView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onActivate by EventDispatcher<Map<String, String>>()
  private val onRowSwipe by EventDispatcher<Map<String, String>>()
  var actionIcon: String? = null
  var destructive = false
  var actionTitle: String? = null
  private val reveal = MaterialButton(context.materialTheme()).apply {
    isClickable = false
    isFocusable = false
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
    insetTop = PlatformLayout.zero
    insetBottom = PlatformLayout.zero
    cornerRadius = PlatformLayout.zero
    gravity = Gravity.END or Gravity.CENTER_VERTICAL
    iconGravity = MaterialButton.ICON_GRAVITY_TEXT_END
  }

  fun updateReveal() {
    reveal.text = actionTitle
    val icon = materialIcon(actionIcon, context)
    if (icon == 0) reveal.icon = null else reveal.setIconResource(icon)
    val background = if (destructive) androidx.appcompat.R.attr.colorError else androidx.appcompat.R.attr.colorPrimary
    val ink = if (destructive) M.attr.colorOnError else M.attr.colorOnPrimary
    reveal.backgroundTintList = ColorStateList.valueOf(MaterialColors.getColor(reveal, background))
    reveal.setTextColor(MaterialColors.getColor(reveal, ink))
    reveal.iconTint = reveal.textColors
  }
  var rowLabel: String? = null
  val row: FrameLayout = object : FrameLayout(context) {
    override fun onViewAdded(child: View) {
      super.onViewAdded(child)
      // TextView resolves Gravity.START against a paragraph's first strong
      // character. A list item's start follows its view, even for a station
      // name in a different script. Preserve explicit alignment and gravity.
      if (child is TextView && child.textAlignment == View.TEXT_ALIGNMENT_GRAVITY &&
        (child.gravity and Gravity.RELATIVE_HORIZONTAL_GRAVITY_MASK) == Gravity.START) {
        child.textAlignment = View.TEXT_ALIGNMENT_VIEW_START
      }
    }

    // A row containing only text still needs to retain the down event until
    // SwipeDismissBehavior intercepts the gesture.
    override fun onTouchEvent(event: MotionEvent) = super.onTouchEvent(event) || isEnabled

    override fun offsetLeftAndRight(offset: Int) {
      super.offsetLeftAndRight(offset)
      revealAction()
    }

    // The Material delegate adds a generic Dismiss to the container after
    // node initialization. Keep the named child as the sole action when
    // present. Otherwise preserve the Material command and name its target.
    @Suppress("DEPRECATION")
    private fun hasAction(title: String, group: ViewGroup = this): Boolean {
      // React can supply the label, button role and click action only in
      // its delegate. Inspect descendants directly, never this frame or
      // a node's parent. The row may be recycled between requests.
      for (index in 0 until group.childCount) {
        val child = group.getChildAt(index)
        if (!child.isShown || child.importantForAccessibility == IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS) continue
        if (child.isImportantForAccessibility || child.isClickable || ViewCompat.hasAccessibilityDelegate(child)) {
          val node = child.createAccessibilityNodeInfo()
          try {
            val named = node.contentDescription?.toString() == title || node.text?.toString() == title
            if (named && node.isImportantForAccessibility &&
              (node.isClickable || node.actionList.any { it.id == AccessibilityNodeInfo.ACTION_CLICK })) return true
          } finally {
            node.recycle()
          }
        }
        if (child is ViewGroup && hasAction(title, child)) return true
      }
      return false
    }

    override fun createAccessibilityNodeInfo(): AccessibilityNodeInfo {
      val info = super.createAccessibilityNodeInfo()
      val title = actionTitle?.takeIf { it.isNotBlank() } ?: return info
      val action = AccessibilityNodeInfo.AccessibilityAction.ACTION_DISMISS
      if (info.removeAction(action)) {
        if (hasAction(title)) {
          info.isImportantForAccessibility = false
        } else {
          info.contentDescription = rowLabel?.takeIf { it.isNotBlank() } ?: title
          info.addAction(AccessibilityNodeInfo.AccessibilityAction(action.id, title))
        }
      }
      return info
    }

    override fun performAccessibilityAction(action: Int, arguments: Bundle?): Boolean {
      if (action == AccessibilityNodeInfo.ACTION_DISMISS &&
        (!isShown || !isEnabled || actionTitle?.let { hasAction(it) } == true)) return false
      return super.performAccessibilityAction(action, arguments)
    }
  }
  private val coordinator = CoordinatorLayout(context)
  private val dismiss = SwipeDismissBehavior<View>()
  internal fun restoreRow() {
    row.offsetLeftAndRight(-row.left)
    row.alpha = 1f
    revealAction()
  }

  private val leadingInset = PlatformLayout.listItemInset * resources.displayMetrics.density

  private fun revealAction() {
    // The dismiss behavior moves the entire frame, which otherwise clips a
    // leading label before the action can be read. Move the content through
    // its leading inset as the frame travels one width. Scroll coordinates
    // keep Android hit testing and accessibility bounds in sync in both directions.
    val travel = if (width == 0) 0 else (row.left * leadingInset / width).roundToInt()
    row.scrollTo(row.left - travel, 0)
    reveal.visibility = if (row.left == 0) INVISIBLE else VISIBLE
    reveal.clipBounds = if (row.left < 0) android.graphics.Rect(row.right, 0, width, height)
      else android.graphics.Rect(0, 0, row.left, height)
  }

  private val touches = MaterialSingleTouch(control = this)
  private var dragRoot: RootView? = null

  private fun startNativeDrag(event: MotionEvent) {
    // Material cancels its Android child, but Pressability is owned by
    // the React root. Tell that dispatcher to cancel the same press.
    // A standalone native host can end at a non-View window parent.
    var ancestor = parent
    while (ancestor is View) {
      if (ancestor is RootView) {
        dragRoot = ancestor
        ancestor.onChildStartedNativeGesture(this, event)
        return
      }
      ancestor = ancestor.parent
    }
  }

  override fun dispatchTouchEvent(event: MotionEvent): Boolean =
    touches.dispatchControl(this, event) { contact ->
      // Material treats CANCEL as a release with zero velocity. Once the
      // row is past halfway, even that release would commit Remove. Return
      // the full-width child to its origin before Material measures travel.
      if (contact.actionMasked == MotionEvent.ACTION_CANCEL &&
        dismiss.dragState == SwipeDismissBehavior.STATE_DRAGGING) {
        row.offsetLeftAndRight(-row.left)
        row.alpha = 1f
      }
      val handled = super.dispatchTouchEvent(contact)
      when (contact.actionMasked) {
        MotionEvent.ACTION_MOVE -> if (dragRoot == null &&
          dismiss.dragState == SwipeDismissBehavior.STATE_DRAGGING) startNativeDrag(contact)
        MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
          dragRoot?.onChildEndedNativeGesture(this, contact)
          dragRoot = null
        }
      }
      handled
    }

  init {
    dismiss.setSwipeDirection(SwipeDismissBehavior.SWIPE_DIRECTION_END_TO_START)
    dismiss.setStartAlphaSwipeDistance(0.8f)
    dismiss.setEndAlphaSwipeDistance(1f)
    dismiss.setListener(object : SwipeDismissBehavior.OnDismissListener {
      override fun onDragStateChanged(state: Int) {
        if (state == SwipeDismissBehavior.STATE_DRAGGING) onRowSwipe(emptyMap())
      }
      override fun onDismiss(view: View) {
        onActivate(emptyMap())
        // Dismiss describes the gesture, not the application decision. A
        // rejected edit or an undo can retain the exact same React child.
        view.postOnAnimation {
          if (view.isAttachedToWindow && dismiss.dragState == SwipeDismissBehavior.STATE_IDLE) {
            restoreRow()
            view.requestLayout()
          }
        }
      }
    })
    // Only expose the part of the action uncovered by the translated row.
    // SwipeDismissBehavior also fades the foreground, which must never leak the action through it.
    reveal.visibility = INVISIBLE
    coordinator.addView(reveal, CoordinatorLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    row.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> revealAction() }
    coordinator.addView(row, CoordinatorLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT).also { it.behavior = dismiss })
    addView(coordinator)
  }

  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, lower: Int) {
    val w = right - left
    val h = lower - top
    coordinator.measure(MeasureSpec.makeMeasureSpec(w, MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(h, MeasureSpec.EXACTLY))
    coordinator.layout(0, 0, w, h)
    if (dismiss.dragState == SwipeDismissBehavior.STATE_IDLE) restoreRow()
  }
}
