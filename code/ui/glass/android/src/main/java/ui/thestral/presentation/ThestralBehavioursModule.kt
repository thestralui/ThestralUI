package ui.thestral.presentation

import android.content.ClipData
import android.content.Context
import android.view.DragEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.coordinatorlayout.widget.CoordinatorLayout
import com.google.android.material.behavior.SwipeDismissBehavior
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import kotlin.math.hypot

private data class LocalCard(val value: String, val source: CardInteractionView)

class ThestralBehavioursModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ThestralBehaviours")
    View(CardInteractionView::class) {
      Events("onTransfer", "onDragState")
      Prop("value") { view: CardInteractionView, value: String? -> view.value = value }
      Prop("acceptsDrop") { view: CardInteractionView, value: Boolean -> view.acceptsDrop = value }
      GroupView<CardInteractionView> {}
    }
    View(SwipeActionView::class) {
      Events("onActivate", "onRowSwipe")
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

class CardInteractionView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var value: String? = null
  var acceptsDrop = false
  private val onDragState by EventDispatcher<Map<String, Boolean>>()
  private val onTransfer by EventDispatcher<Map<String, String>>()
  private val slop = ViewConfiguration.get(context).scaledTouchSlop
  private var originX = 0f
  private var originY = 0f
  private var dragging = false
  private val reserveHeldCard = Runnable { parent?.requestDisallowInterceptTouchEvent(true) }

  init {
    setOnDragListener { _, event ->
      val card = event.localState as? LocalCard
      when (event.action) {
        DragEvent.ACTION_DRAG_STARTED -> card != null && (card.source === this || acceptsDrop)
        DragEvent.ACTION_DROP -> if (acceptsDrop && card != null) {
          onTransfer(mapOf("value" to card.value))
          true
        } else false
        DragEvent.ACTION_DRAG_ENDED -> {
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

  override fun onDetachedFromWindow() {
    removeCallbacks(reserveHeldCard)
    super.onDetachedFromWindow()
  }

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    if (event.actionMasked == MotionEvent.ACTION_DOWN) {
      removeCallbacks(reserveHeldCard)
      if (value != null) {
        // Leave ordinary scrolling to the list. Once a stationary finger is held,
        // keep its first movement from being intercepted by the enclosing scroller.
        postDelayed(reserveHeldCard, (ViewConfiguration.getLongPressTimeout() - ViewConfiguration.getTapTimeout()).coerceAtLeast(0).toLong())
      }
      originX = event.x
      originY = event.y
    }
    if (event.actionMasked == MotionEvent.ACTION_UP || event.actionMasked == MotionEvent.ACTION_CANCEL) {
      removeCallbacks(reserveHeldCard)
      parent?.requestDisallowInterceptTouchEvent(false)
    }
    val item = value
    if (event.actionMasked == MotionEvent.ACTION_MOVE && item != null && !dragging) {
      // Preserve normal rail scrolling and the card's stationary touch context menu.
      val lifted = event.getToolType(0) == MotionEvent.TOOL_TYPE_MOUSE ||
        event.eventTime - event.downTime > ViewConfiguration.getLongPressTimeout()
      val displaced = hypot(event.x - originX, event.y - originY) > slop
      if (displaced) removeCallbacks(reserveHeldCard)
      if (lifted && displaced) {
        dragging = startDragAndDrop(ClipData.newPlainText("", ""), View.DragShadowBuilder(this), LocalCard(item, this), 0)
        if (dragging) {
          onDragState(mapOf("dragging" to true))
          return true
        }
      }
    }
    return super.dispatchTouchEvent(event)
  }
}

class SwipeActionView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onActivate by EventDispatcher<Map<String, String>>()
  private val onRowSwipe by EventDispatcher<Map<String, String>>()
  val row = FrameLayout(context)
  private val coordinator = CoordinatorLayout(context)

  init {
    val dismiss = SwipeDismissBehavior<View>()
    dismiss.setSwipeDirection(SwipeDismissBehavior.SWIPE_DIRECTION_END_TO_START)
    dismiss.setListener(object : SwipeDismissBehavior.OnDismissListener {
      override fun onDragStateChanged(state: Int) { onRowSwipe(emptyMap()) }
      override fun onDismiss(view: View) { onActivate(emptyMap()) }
    })
    coordinator.addView(row, CoordinatorLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT).also { it.behavior = dismiss })
    addView(coordinator)
  }

  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, lower: Int) {
    val w = right - left
    val h = lower - top
    coordinator.measure(MeasureSpec.makeMeasureSpec(w, MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(h, MeasureSpec.EXACTLY))
    coordinator.layout(0, 0, w, h)
  }
}
