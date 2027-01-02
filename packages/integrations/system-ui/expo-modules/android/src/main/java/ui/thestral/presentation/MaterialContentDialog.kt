package ui.thestral.presentation

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.app.Activity
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Rect
import android.graphics.drawable.InsetDrawable
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.WindowManager
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.PopupWindow
import android.widget.ScrollView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AlertDialog
import androidx.core.view.doOnPreDraw
import com.google.android.material.R as M
import com.google.android.material.color.MaterialColors
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.shape.MaterialShapeDrawable
import com.google.android.material.transition.platform.MaterialFade
import kotlin.math.roundToInt

/** The Material window bounds the viewport. The React body can change height
 * after presentation, including when an editor opens or the keyboard moves. */
internal fun createMaterialContentDialog(
  context: Context,
  body: View,
  onViewport: (width: Int, height: Int) -> Unit
): AlertDialog {
  val viewport = ScrollView(context).apply {
    addView(body, MATCH_PARENT, WRAP_CONTENT)
    addOnLayoutChangeListener { _, l, t, r, b, oldL, oldT, oldR, oldB ->
      if (r > l && b > t && (r - l != oldR - oldL || b - t != oldB - oldT)) {
        onViewport(r - l, b - t)
      }
    }
  }
  return MaterialAlertDialogBuilder(context).setView(viewport).create()
}

internal fun AlertDialog.configureContentDismissal(cancelable: Boolean, outside: Boolean) {
  setCancelable(cancelable)
  setCanceledOnTouchOutside(cancelable && outside)
}

internal fun popupOrigin(side: String, anchor: Rect, frame: Rect, width: Int, height: Int): Pair<Int, Int> {
  val x = when (side) {
    "left" -> anchor.left - width
    "right" -> anchor.right
    else -> anchor.centerX() - width / 2
  }
  val y = when (side) {
    "top" -> anchor.top - height
    "bottom" -> anchor.bottom
    else -> anchor.centerY() - height / 2
  }
  return x.coerceIn(frame.left, maxOf(frame.left, frame.right - width)) to
    y.coerceIn(frame.top, maxOf(frame.top, frame.bottom - height))
}

private fun MaterialShapeDrawable.updatePopoverColors(context: Context, background: Int?, border: Int?) {
  val fill = background ?: MaterialColors.getColor(context, M.attr.colorSurfaceContainer, "Popover")
  val outline = border ?: MaterialColors.getColor(context, M.attr.colorOutlineVariant, "Popover")
  if (fillColor?.defaultColor != fill) fillColor = ColorStateList.valueOf(fill)
  // The hairline is one physical pixel at every density. Keep it independent of the fill tint.
  if (strokeColor?.defaultColor != outline || strokeWidth != 1f) setStroke(1f, outline)
}

private class ContentPopup(private val themedContext: Context) : PopupWindow(themedContext) {
  private val surface = MaterialShapeDrawable().apply {
    setCornerSize(themedContext.resources.getDimension(M.dimen.m3_sys_shape_corner_value_small))
  }
  var cancelable = true
  var outside = true
  private var stopTracking: (() -> Unit)? = null

  init {
    // The popup measures its React content. Keep the native shape free of
    // extra window padding, including when it opens above the anchor.
    setBackgroundDrawable(surface)
    elevation = themedContext.resources.getDimension(M.dimen.m3_menu_elevation)
    isFocusable = true
    width = WRAP_CONTENT
    height = WRAP_CONTENT
    setTouchInterceptor { view, event ->
      !outside && (event.actionMasked == MotionEvent.ACTION_OUTSIDE ||
        (event.actionMasked == MotionEvent.ACTION_DOWN &&
          (event.x < 0 || event.y < 0 || event.x >= view.width || event.y >= view.height)))
    }
  }

  fun updateSurface(background: Int?, border: Int?) {
    surface.updatePopoverColors(themedContext, background, border)
  }

  override fun dismiss() {
    if (cancelable) super.dismiss()
  }

  fun showAnchored(anchor: View, placement: String?, explicit: Rect?) {
    val side = placement?.takeIf { it in setOf("top", "bottom", "left", "right") }
    if (side == null && explicit == null) showAsDropDown(anchor)
    // Fabric can resize or move the trigger after its first intrinsic measurement.
    // A popup follows scroll changes itself, but a React layout need not scroll.
    val observer = anchor.viewTreeObserver
    val location = IntArray(2)
    val previousBounds = Rect()
    val currentBounds = Rect()
    val frame = Rect()
    val screen = IntArray(2)
    var lastPosition: Pair<Int, Int>? = null
    fun position() {
      if (!anchor.isAttachedToWindow) return
      anchor.getLocationInWindow(location)
      val (x, y) = location
      if (explicit == null) currentBounds.set(x, y, x + anchor.width, y + anchor.height)
      else currentBounds.set(explicit)
      if (side == null && explicit == null) {
        if (currentBounds != previousBounds) {
          previousBounds.set(currentBounds)
          update(anchor, -1, -1)
        }
        return
      }
      // The visible frame is screen-relative. PopupWindow offsets and
      // anchorRect are window-relative, including in freeform windows.
      anchor.getWindowVisibleDisplayFrame(frame)
      anchor.getLocationOnScreen(screen)
      frame.offset(x - screen[0], y - screen[1])
      if (frame.isEmpty) return
      if (!isShowing) {
        contentView.measure(
          View.MeasureSpec.makeMeasureSpec(frame.width(), View.MeasureSpec.AT_MOST),
          View.MeasureSpec.makeMeasureSpec(frame.height(), View.MeasureSpec.AT_MOST)
        )
      }
      val width = contentView.measuredWidth
      val height = contentView.measuredHeight
      val origin = if (side == null) currentBounds.left to currentBounds.bottom
        else popupOrigin(side, currentBounds, frame, width, height)
      if (origin == lastPosition) return
      lastPosition = origin
      if (isShowing) update(origin.first, origin.second, -1, -1)
      else showAtLocation(anchor, Gravity.TOP or Gravity.LEFT, origin.first, origin.second)
    }
    position()
    val listener = ViewTreeObserver.OnPreDrawListener { position(); true }
    val resized = View.OnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> position() }
    observer.addOnPreDrawListener(listener)
    contentView.addOnLayoutChangeListener(resized)
    stopTracking = {
      if (observer.isAlive) observer.removeOnPreDrawListener(listener)
      contentView.removeOnLayoutChangeListener(resized)
    }
  }

  fun close() {
    stopTracking?.invoke()
    stopTracking = null
    super.dismiss()
  }
}

/** A React open request can outlive its window, or finish before one attaches. */
internal class MaterialDialogWindow(
  private val content: View,
  private val onRequestClose: () -> Unit,
  private val onDismiss: () -> Unit,
  private val onViewport: (Int, Int) -> Unit
) {
  var onAppear: () -> Unit = {}
  var onTransition: (Map<String, Any>) -> Unit = {}
  private var motion: Animator? = null
  private var exiting = false

  // A system window animation has no public completion callback for a Dialog.
  // Own the Material transition on its actual decor so a resize, a cancelled
  // animation or a stale callback from an earlier window cannot signal entry.
  private fun transition(host: AlertDialog, enter: Boolean) {
    motion?.cancel()
    exiting = !enter
    val cause = if (enter) "enter" else "exit"
    val decor = requireNotNull(host.window).decorView as ViewGroup
    val fade = MaterialFade()
    val animator = if (enter) fade.onAppear(decor, decor, null, null)
      else fade.onDisappear(decor, decor, null, null)
    fun complete(finished: Boolean) {
      motion = null
      onTransition(mapOf("cause" to cause, "phase" to "end", "finished" to finished))
      if (!finished || dialog !== host) return
      if (enter) onAppear() else {
        detach()
        finish()
      }
    }
    onTransition(mapOf("cause" to cause, "phase" to "start"))
    if (animator == null || !host.isShowing) {
      complete(true)
      return
    }
    motion = animator
    if (fade.duration >= 0) animator.duration = fade.duration
    fade.interpolator?.let { animator.interpolator = it }
    animator.addListener(object : AnimatorListenerAdapter() {
      private var cancelled = false
      override fun onAnimationCancel(animation: Animator) { cancelled = true }
      override fun onAnimationEnd(animation: Animator) {
        if (motion === animation) complete(!cancelled)
      }
    })
    animator.start()
  }

  private var dialog: AlertDialog? = null
  private var originalFlags = 0
  private var originalWidth = WRAP_CONTENT
  private var originalHeight = WRAP_CONTENT
  private var acceptsBack = false
  private var acceptsOutside = false

  // AlertDialog.cancel removes the decor before notifying its listener. Ask
  // the owner first, so a refusal keeps the editor and an accepted dismissal
  // animates the same window as a programmatic close.
  private fun bindDismissalRequests(host: AlertDialog) {
    fun request() {
      if (dialog === host && !exiting && host.isShowing) onRequestClose()
    }
    host.onBackPressedDispatcher.addCallback(host, object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() { if (acceptsBack) request() }
    })
    val decor = requireNotNull(host.window).decorView as ViewGroup
    val panel = decor.findViewById<View>(android.R.id.content)
    val bounds = Rect()
    // Material's background is inset inside the decor. Hit-test the actual
    // panel in decor coordinates, including touches beyond the window edges.
    decor.setOnTouchListener { view, event ->
      if (!acceptsOutside) return@setOnTouchListener false
      panel.getDrawingRect(bounds)
      decor.offsetDescendantRectToMyCoords(panel, bounds)
      if (event.actionMasked != MotionEvent.ACTION_OUTSIDE &&
        bounds.contains(event.x.toInt(), event.y.toInt())) return@setOnTouchListener false
      if (event.actionMasked == MotionEvent.ACTION_UP || event.actionMasked == MotionEvent.ACTION_OUTSIDE) {
        view.performClick()
        request()
      }
      true
    }
  }

  private fun configureDialog(host: AlertDialog, cancelable: Boolean, outside: Boolean, passthrough: Boolean) {
    acceptsBack = cancelable
    acceptsOutside = cancelable && outside && !passthrough
    host.configureContentDismissal(cancelable, outside = false)
    val window = host.window ?: return
    val mask = WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_DIM_BEHIND
    val flags = if (passthrough) WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL else originalFlags
    if ((window.attributes.flags and mask) != (flags and mask)) window.setFlags(flags, mask)
    // A transparent full-screen decor would still consume every outside tap.
    val width = if (passthrough) WRAP_CONTENT else originalWidth
    val height = if (passthrough) WRAP_CONTENT else originalHeight
    if (window.attributes.width != width || window.attributes.height != height) window.setLayout(width, height)
  }

  private var popup: ContentPopup? = null
  private var source: View? = null
  private var rect: Map<String, Double>? = null
  private var side: String? = null
  private var appearance: Boolean? = null
  private var requested = false
  private var awaitingResponse = false

  fun acknowledge() { awaitingResponse = false }

  fun update(
    activity: Activity?, open: Boolean, dark: Boolean, cancelable: Boolean, outside: Boolean,
    anchor: View? = null, anchorRect: Map<String, Double>? = null,
    placement: String? = null, acceptsInput: Boolean = true, allowBackgroundInteraction: Boolean = false,
    popoverBackground: Int? = null, popoverBorderColor: Int? = null
  ) {
    if (!open) {
      val host = dialog
      if (host != null && host.isShowing && activity != null && host.window?.decorView?.isLaidOut == true) {
        if (!exiting) transition(host, enter = false)
      } else {
        detach()
        finish()
      }
      return
    }
    if (exiting) {
      // An immediate reopen interrupts the exit. Retire only the old window.
      detach()
      finish()
    }
    if (awaitingResponse) return
    requested = true
    if (activity == null || activity.isDestroyed || activity.isFinishing) return
    if (appearance != dark || source !== anchor || rect != anchorRect || side != placement) detach()
    side = placement
    appearance = dark
    source = anchor
    rect = anchorRect
    if (anchor != null) {
      val host = popup ?: ContentPopup(activity.materialTheme(dark))
      host.updateSurface(popoverBackground, popoverBorderColor)
      host.cancelable = cancelable
      host.outside = outside
      if (popup === host) return
      popup = host
      host.contentView = ScrollView(activity.materialTheme(dark)).apply {
        addView(content, WRAP_CONTENT, WRAP_CONTENT)
        addOnLayoutChangeListener { _, l, t, r, b, oldL, oldT, oldR, oldB ->
          if (r > l && b > t && (r - l != oldR - oldL || b - t != oldB - oldT)) onViewport(r - l, b - t)
        }
      }
      host.setOnDismissListener {
        if (popup === host) {
          onRequestClose()
          detach()
          awaitingResponse = true
          finish()
        }
      }
      val explicit = anchorRect?.let { bounds ->
        val density = anchor.resources.displayMetrics.density
        fun pixels(key: String) = ((bounds[key] ?: 0.0) * density).roundToInt()
        val x = pixels("x")
        val y = pixels("y")
        Rect(x, y, x + pixels("width"), y + pixels("height"))
      }
      host.showAnchored(anchor, placement, explicit)
      return
    }
    // A popover without a mounted anchor uses the Material dialog window.
    fun applyBackground(host: AlertDialog) {
      if (popoverBackground == null && popoverBorderColor == null) return
      val background = host.window?.decorView?.background as? InsetDrawable
      val surface = background?.drawable as? MaterialShapeDrawable ?: return
      surface.updatePopoverColors(host.context, popoverBackground, popoverBorderColor)
    }
    dialog?.let {
      applyBackground(it)
      configureDialog(it, cancelable, outside, allowBackgroundInteraction)
      return
    }
    val host = createMaterialContentDialog(activity.materialTheme(dark), content, onViewport)
    dialog = host
    host.setOnCancelListener { if (dialog === host) onRequestClose() }
    host.setOnDismissListener {
      if (dialog === host) {
        // A system teardown may have already removed the decor.
        transition(host, enter = false)
        awaitingResponse = true
      }
    }
    host.window?.attributes?.let {
      originalFlags = it.flags
      originalWidth = it.width
      originalHeight = it.height
    }
    configureDialog(host, cancelable, outside, allowBackgroundInteraction)
    host.window?.setWindowAnimations(0)
    showMaterialAlert(host, activity.window.decorView)
    applyBackground(host)
    bindDismissalRequests(host)
    host.window?.decorView?.doOnPreDraw {
      if (dialog === host && !exiting && host.isShowing) transition(host, enter = true)
    }
    // AppCompat infers this flag only once, before Fabric has necessarily
    // mounted the editor. A later focus request must be able to reach the IME.
    if (acceptsInput) host.window?.clearFlags(WindowManager.LayoutParams.FLAG_ALT_FOCUSABLE_IM)
  }

  private fun finish() {
    if (!requested) return
    requested = false
    onDismiss()
  }

  // Detaching a screen does not cancel the owner's request. A later close
  // must still complete, even if the activity has already disappeared.
  fun detach() {
    motion?.cancel()
    exiting = false
    awaitingResponse = false
    val previousPopup = popup
    popup = null
    source = null
    rect = null
    previousPopup?.close()
    val previous = dialog
    dialog = null
    previous?.dismiss()
    (content.parent as? ViewGroup)?.removeView(content)
  }
}
