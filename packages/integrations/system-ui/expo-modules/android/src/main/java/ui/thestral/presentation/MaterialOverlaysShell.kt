package ui.thestral.presentation

import android.content.Context
import android.view.MotionEvent
import android.view.View
import androidx.appcompat.widget.TooltipCompat
import androidx.core.view.allViews
import androidx.core.view.children
import androidx.core.view.doOnPreDraw
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import com.facebook.react.R
import com.facebook.react.bridge.ReactContext
import com.facebook.react.uimanager.JSTouchDispatcher
import com.facebook.react.uimanager.RootView
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.views.view.ReactViewGroup
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

class MaterialTooltipView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var text: String? = null
    set(value) {
      field = value
      TooltipCompat.setTooltipText(this, value)
    }

  // ReactViewGroup accepts touches without calling View.onTouchEvent.
  // Let the host observe each event once. Keep the press active until
  // Android actually consumes a long click.
  private var handledByHost = false
  private var down: MotionEvent? = null
  private var gestureRoot: RootView? = null

  override fun performLongClick(): Boolean {
    val handled = super.performLongClick()
    val contact = down ?: return handled
    if (!handled || text.isNullOrEmpty() || gestureRoot != null) return handled

    // The platform consumed a hold. Android dispatches to the child, while
    // React's press responder listens at the root. Cancel both before UP.
    contact.action = MotionEvent.ACTION_CANCEL
    var ancestor = parent
    while (ancestor is View) {
      if (ancestor is RootView) {
        gestureRoot = ancestor
        ancestor.onChildStartedNativeGesture(this, contact)
        break
      }
      ancestor = ancestor.parent
    }
    if (!handledByHost) super.dispatchTouchEvent(contact)
    return true
  }

  private fun finishGesture(event: MotionEvent) {
    gestureRoot?.onChildEndedNativeGesture(this, event)
    gestureRoot = null
    down?.recycle()
    down = null
  }

  override fun onDetachedFromWindow() {
    down?.let { finishGesture(it) }
    super.onDetachedFromWindow()
  }

  override fun onTouchEvent(event: MotionEvent): Boolean {
    handledByHost = true
    return super.onTouchEvent(event)
  }

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    if (event.actionMasked == MotionEvent.ACTION_DOWN) {
      down?.let { finishGesture(it) }
      if (!text.isNullOrEmpty()) down = MotionEvent.obtain(event)
    }
    handledByHost = false
    val handled = super.dispatchTouchEvent(event)
    val result = if (handledByHost || text.isNullOrEmpty()) handled else super.onTouchEvent(event) || handled
    if (event.actionMasked == MotionEvent.ACTION_UP || event.actionMasked == MotionEvent.ACTION_CANCEL) {
      finishGesture(event)
    }
    return result
  }
}

/** The dialog is a separate Android window. Its content must dispatch into
 * the same Fabric surface as the owner even while the activity is obscured. */
internal class DialogContent(private val react: ReactContext) : ReactViewGroup(react), RootView {
  private val touches = JSTouchDispatcher(this)
  private val dispatcher get() = UIManagerHelper.getEventDispatcherForReactTag(react, id)
  private val changed = OnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> requestLayout() }

  override fun onViewAdded(child: View) {
    super.onViewAdded(child)
    child.addOnLayoutChangeListener(changed)
    requestLayout()
  }

  override fun onViewRemoved(child: View) {
    child.removeOnLayoutChangeListener(changed)
    super.onViewRemoved(child)
    requestLayout()
  }

  override fun requestLayout() {
    // ReactViewGroup ignores requestLayout because Yoga owns its descendants.
    // The parent AlertDialog still needs the measured content size.
    parent?.requestLayout()
    forceLayout()
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val width = children.maxOfOrNull { it.right } ?: 0
    val height = children.maxOfOrNull { it.bottom } ?: 0
    setMeasuredDimension(resolveSize(width, widthMeasureSpec), resolveSize(height, heightMeasureSpec))
  }

  override fun onInterceptTouchEvent(event: MotionEvent): Boolean {
    dispatcher?.let { touches.handleTouchEvent(event, it, react) }
    return super.onInterceptTouchEvent(event)
  }

  override fun onTouchEvent(event: MotionEvent): Boolean {
    dispatcher?.let { touches.handleTouchEvent(event, it, react) }
    return true
  }

  @OptIn(com.facebook.react.common.annotations.UnstableReactNativeAPI::class)
  override fun onChildStartedNativeGesture(childView: View?, ev: MotionEvent) {
    dispatcher?.let { touches.onChildStartedNativeGesture(ev, it, react) }
  }

  override fun onChildEndedNativeGesture(childView: View, ev: MotionEvent) {
    dispatcher?.let { touches.onChildEndedNativeGesture(ev, it) }
  }

  override fun handleException(t: Throwable) {
    react.handleException(RuntimeException(t))
  }
}

class MaterialDialogView(context: Context, appContext: AppContext) :
  ExpoView(context, appContext), DefaultLifecycleObserver {
  internal val content = DialogContent(context as ReactContext)
  private val onRequestClose by EventDispatcher<Map<String, String>>()
  private val onDismiss by EventDispatcher<Map<String, String>>()
  private val onViewport by EventDispatcher<Map<String, Double>>()
  private val onAppear by EventDispatcher<Map<String, String>>()
  private val onTransition by EventDispatcher<Map<String, Any>>()
  private val presentation = MaterialDialogWindow(content,
    onRequestClose = { onRequestClose(emptyMap()) },
    onDismiss = { onDismiss(emptyMap()) },
    onViewport = { width, height ->
      val density = resources.displayMetrics.density.toDouble()
      onViewport(mapOf("width" to width / density, "height" to height / density))
    }
  ).also { window ->
    window.onAppear = { onAppear(emptyMap()) }
    window.onTransition = { event -> onTransition(event) }
  }
  private var binding: LifecycleOwner? = null
  var dark = resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK ==
    android.content.res.Configuration.UI_MODE_NIGHT_YES
  var open = true
  var allowBackgroundInteraction = false
  var acceptsInput = true
  var popoverBackground: Int? = null
  var popoverBorderColor: Int? = null
  var placement: String? = null
  var anchorID: String? = null
  var anchorTag: Int? = null
  var anchorRect: Map<String, Double>? = null
  private var waitingForLayout = false
  var cancelable = true
  var dismissOnTouchOutside = true
  fun acknowledge() = presentation.acknowledge()

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    content.id = id
    binding = appContext.currentActivity as? LifecycleOwner
    binding?.lifecycle?.addObserver(this)
    update()
  }

  fun update() {
    // Track the requested state even before a nested host joins its parent's window.
    val activity = if (isAttachedToWindow) appContext.currentActivity else null
    val anchored = anchorTag != null || anchorID != null || anchorRect != null
    if (open && activity != null && anchored && !isLaidOut) {
      // Fabric may attach this host before its trigger has a screen position.
      if (!waitingForLayout) {
        waitingForLayout = true
        doOnPreDraw {
          waitingForLayout = false
          update()
        }
      }
      return
    }
    val source = if (open && activity != null && anchored) {
      val root = rootView
      when {
        anchorRect != null -> root
        anchorTag != null -> root.findViewById<View>(requireNotNull(anchorTag))
        else -> root.allViews.firstOrNull {
          it.getTag(R.id.view_tag_native_id) == anchorID || it.getTag(R.id.react_test_id) == anchorID
        }
      }
    } else null
    presentation.update(
      activity, open, dark, cancelable, dismissOnTouchOutside, source, anchorRect, placement,
      acceptsInput, allowBackgroundInteraction, popoverBackground, popoverBorderColor
    )
  }

  override fun onDestroy(owner: LifecycleOwner) = presentation.detach()

  override fun onDetachedFromWindow() {
    waitingForLayout = false
    binding?.lifecycle?.removeObserver(this)
    binding = null
    presentation.detach()
    super.onDetachedFromWindow()
  }
}

@OptimizedRecord
class MaterialToast : Record {
  @Field var id = ""
  @Field var title = ""
  @Field var description: String? = null
  @Field var duration: Int? = null
  @Field var action: String? = null
  @Field var cancel: String? = null
  @Field var loading = false
}
