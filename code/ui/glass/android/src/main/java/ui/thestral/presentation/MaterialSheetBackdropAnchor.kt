package ui.thestral.presentation

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Color
import android.graphics.Rect
import android.graphics.drawable.ColorDrawable
import android.os.Build
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.WindowInsetsController
import android.view.WindowManager
import android.view.accessibility.AccessibilityNodeInfo
import android.view.inspector.WindowInspector
import androidx.coordinatorlayout.widget.CoordinatorLayout
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.lifecycle.findViewTreeLifecycleOwner
import com.google.android.material.bottomsheet.BottomSheetDialog
import androidx.core.view.WindowInsetsCompat
import com.google.android.material.R
import com.google.android.material.bottomsheet.BottomSheetBehavior
import com.google.android.material.shape.MaterialShapeDrawable
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import expo.modules.kotlin.viewevent.EventDispatcher
import ui.thestral.presentation.R.id.thestral_sheet_backdrop
import ui.thestral.presentation.R.id.thestral_sheet_pane
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.roundToInt

// Before Screens sends the dialog measurement, Yoga sees an absolutely
// positioned host with no width. Read the same Material 3 style used by the
// standalone dialog so that the first commit already fits the window.
internal fun initialSheetLayout(context: Context): Map<String, Any> {
  fun Context.resource(attribute: Int, default: Int): Int {
    val value = android.util.TypedValue()
    return if (theme.resolveAttribute(attribute, value, true) && value.resourceId != 0) value.resourceId else default
  }
  val host = context.materialTheme()
  val overlay = host.resource(R.attr.bottomSheetDialogTheme, R.style.ThemeOverlay_Material3_BottomSheetDialog)
  val dialog = android.view.ContextThemeWrapper(host, overlay)
  val style = dialog.obtainStyledAttributes(
    dialog.resource(R.attr.bottomSheetStyle, R.style.Widget_Material3_BottomSheet_Modal),
    intArrayOf(android.R.attr.maxWidth, R.attr.paddingBottomSystemWindowInsets)
  )
  return try {
    mapOf(
      "maxWidth" to style.getDimension(0, 0f) / context.resources.displayMetrics.density,
      "addsNavigationInset" to style.getBoolean(1, false),
      "reportsZeroPeekInset" to true,
      "supportsInitialExpansion" to true
    )
  } finally {
    style.recycle()
  }
}

// Screens computes the detent once the decor has a height. By then Material
// can already be laid out at its default peek, starting a second settling
// animation under the dialog's own slide. The highest stop always opens
// expanded. Leave existing windows and drags alone.
internal fun prepareExpandedSheet(content: View) {
  var sheet = content
  while (sheet.id != R.id.design_bottom_sheet) {
    sheet = sheet.parent as? View ?: return
  }
  if (sheet.isLaidOut || sheet.height != PlatformLayout.zero) return
  val params = sheet.layoutParams as? CoordinatorLayout.LayoutParams ?: return
  val behavior = params.behavior as? BottomSheetBehavior<*> ?: return
  if (behavior.state == BottomSheetBehavior.STATE_COLLAPSED) {
    behavior.state = BottomSheetBehavior.STATE_EXPANDED
  }
}

// Screens forces every sheet edge-to-edge for its full-window dimming view.
// With an opaque navigation bar Material instead fits the panel to the
// available window. Restore that policy before the first content measurement.
@Suppress("DEPRECATION")
internal fun fitMaterialSheetWindow(dialog: BottomSheetDialog) {
  val window = dialog.window ?: return
  if (dialog.edgeToEdgeEnabled && Color.alpha(window.navigationBarColor) < 255) return
  val container = dialog.findViewById<View>(R.id.container) ?: return
  val coordinator = dialog.findViewById<View>(R.id.coordinator) ?: return
  container.fitsSystemWindows = true
  coordinator.fitsSystemWindows = true
  WindowCompat.setDecorFitsSystemWindows(window, true)
}

// The dialog decor includes the navigation bar even when its content ends
// above it. Credit only the part actually fitted by the window.
private fun View.fittedBar(bottom: Int): Int = (rootView.height - height).coerceIn(0, bottom)

/** Wait once for Fabric to lay out the content at the dialog's actual width
 * and detent. The sheet can enter while translated, then drag or resize freely. */
internal class MaterialSheetOpening {
  private var firstDrawAt: Long? = null
  private var released = false

  fun canDraw(content: View?, systemInset: Int, now: Long, fitToContents: Boolean = true): Boolean {
    if (released) return true
    val start = firstDrawAt ?: now.also { firstDrawAt = it }
    released = content == null || now - start >= ENTRY_DURATION_MS || fitted(content, systemInset, fitToContents)
    return released
  }

  private fun fitted(content: View, systemInset: Int, fitToContents: Boolean): Boolean {
    var sheet = content
    var contentTop = PlatformLayout.zero
    while (sheet.id != R.id.design_bottom_sheet) {
      contentTop += sheet.top
      sheet = sheet.parent as? View ?: return true
    }
    val host = sheet.parent as? View ?: return true
    val panelInset = systemInset - host.fittedBar(systemInset)
    val tolerance = PlatformLayout.minimumFittingDimension
    if (content.height <= 0 || content.width <= 0 || sheet.height <= 0 ||
      abs(sheet.width - sheet.paddingLeft - sheet.paddingRight - content.width) > tolerance) return false
    if (!fitToContents) {
      // Fractional stops place the native grip above the React frame. Ignore
      // the slide translation and wait for the measured peek inset to reach Yoga.
      val available = host.height - sheet.top - contentTop - panelInset
      return abs(content.height - available) <= tolerance
    }
    // Fitted content includes its own handle reservation.
    val expected = minOf(host.height, content.height + panelInset)
    return abs(sheet.height - expected) <= tolerance && sheet.bottom >= host.height - tolerance
  }

  private companion object {
    // Never block the dialog beyond the native entry animation on a different host.
    const val ENTRY_DURATION_MS = 250L
  }
}

// Material may include the navigation bar in a collapsed peek. A theme that
// does not, or a peek constrained by the maximum detent, receives less credit.
internal fun measuredPeekInset(windowHeight: Int, sheetTop: Int, peek: Int, inset: Int): Int =
  if (peek <= 0 || inset <= 0) 0 else (windowHeight - sheetTop - peek).coerceIn(0, inset)

/** The initial measurement can precede the React event subscription. Retry
 * once while layout is still pending and keep the appearance acknowledgement
 * as a fallback for a delayed mount. */
internal class MaterialPeekInsetEvents(private val confirmZero: Boolean = false) {
  private var last: Int? = if (confirmZero) null else PlatformLayout.zero
  private var appeared = false
  private var retried = false
  private var lastDialogHeight = PlatformLayout.zero.toDouble()

  // Screens computes the peek from the dialog decor. The activity can keep
  // reporting the old split bounds even after that decor has grown again.
  // A keyboard resize belongs to the separate editor viewport.
  fun measurement(
    inset: Int,
    didAppear: Boolean,
    waitingForLayout: Boolean,
    decorHeight: Int,
    density: Double,
    keyboardVisible: Boolean
  ): Map<String, Double>? {
    val height = if (decorHeight > 0 && !keyboardVisible) decorHeight / density else PlatformLayout.zero.toDouble()
    val sendHeight = height > 0 && (height != lastDialogHeight || (didAppear && !appeared))
    lastDialogHeight = height
    if (!shouldEmit(inset, didAppear, waitingForLayout) && !sendHeight) return null
    return if (height > 0) mapOf("inset" to inset / density, "dialogHeight" to height)
    else mapOf("inset" to inset / density)
  }

  fun leaveCollapsed() {
    lastDialogHeight = PlatformLayout.zero.toDouble()
  }

  fun shouldEmit(inset: Int, didAppear: Boolean, waitingForLayout: Boolean = false): Boolean {
    // A measured zero must also replace a positive navigation estimate.
    val replay = didAppear && !appeared && (confirmZero || inset != PlatformLayout.zero)
    if (didAppear) appeared = true
    if (!replay && last == inset) {
      if (appeared || retried || !waitingForLayout || inset == PlatformLayout.zero) return false
      retried = true
    }
    last = inset
    return true
  }
}

// A Screens dialog covers the entire window, even above a short detent.
// FLAG_NOT_TOUCH_MODAL cannot pass a gesture inside that full-screen decor.
// Forward the whole pointer stream to the preceding window in the same app.
private class SheetBackgroundTouches(val activity: View) : View.OnTouchListener {
  private var receiver: View? = null
  private var last: MotionEvent? = null
  private val source = IntArray(2)
  private val target = IntArray(2)

  private fun precedingWindow(scrim: View): View {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return activity
    val token = (activity.layoutParams as? WindowManager.LayoutParams)?.token ?: return activity
    val windows = WindowInspector.getGlobalWindowViews()
    val index = windows.indexOf(scrim.rootView)
    if (index <= 0) return activity
    return windows.subList(0, index).lastOrNull {
      it.isShown && it.isAttachedToWindow && (it.layoutParams as? WindowManager.LayoutParams)?.token == token
    } ?: activity
  }

  override fun onTouch(view: View, event: MotionEvent): Boolean {
    if (event.actionMasked == MotionEvent.ACTION_DOWN) {
      cancel()
      receiver = precedingWindow(view)
    }
    val window = receiver ?: return true
    view.getLocationOnScreen(source)
    window.getLocationOnScreen(target)
    val copy = MotionEvent.obtain(event)
    try {
      copy.offsetLocation((source[0] - target[0]).toFloat(), (source[1] - target[1]).toFloat())
      last?.recycle()
      val ended = event.actionMasked == MotionEvent.ACTION_UP || event.actionMasked == MotionEvent.ACTION_CANCEL
      last = if (ended) null else MotionEvent.obtainNoHistory(copy)
      if (ended) receiver = null
      window.dispatchTouchEvent(copy)
    } finally {
      copy.recycle()
    }
    return true
  }

  fun cancel() {
    val window = receiver
    receiver = null
    val event = last ?: return
    last = null
    try {
      event.action = MotionEvent.ACTION_CANCEL
      window?.dispatchTouchEvent(event)
    } finally {
      event.recycle()
    }
  }
}

/** Preserve the single native scrim across all exposed edges. The reader needs
 * a single unobstructed focus rectangle, including on a centered tablet sheet. */
internal class MaterialSheetBackdropBounds(
  private val parent: ViewGroup,
  private val sheet: View,
  private val scrim: View,
  private val outside: View,
) {
  private enum class EntrySlide { WAITING, MOVING, LANDED }
  private var checkedStartOffset = false
  private var slide = EntrySlide.WAITING
  private var windowHeight = parent.height
  private var requestedHeight: Int? = null
  private var checkExpanded = false

  // Screens measures fractional detents against the decor. Material's layout
  // counts only the area inside the window insets. Preserve the selected
  // detent's top while removing the already-fitted bar from its maximum size.
  fun fitPanel(systemInset: Int, fitToContents: Boolean): Boolean {
    val params = sheet.layoutParams as? CoordinatorLayout.LayoutParams ?: return false
    val behavior = params.behavior as? BottomSheetBehavior<*> ?: return false
    if (params.height != ViewGroup.LayoutParams.MATCH_PARENT && params.height != requestedHeight) return false
    val fitted = parent.fittedBar(systemInset)
    val target = if (fitToContents || fitted == 0 || behavior.maxHeight <= 0) ViewGroup.LayoutParams.MATCH_PARENT
      else (behavior.maxHeight - fitted).coerceAtLeast(PlatformLayout.minimumFittingDimension)
    if (params.height == target) {
      // A settle that started before measurement can finish at the old top.
      // Ask Material to lay out its final detent once, after motion has ended.
      if (checkExpanded && behavior.state == BottomSheetBehavior.STATE_EXPANDED) {
        checkExpanded = false
        if (sheet.top != behavior.expandedOffset) sheet.requestLayout()
      }
      return false
    }
    requestedHeight = target.takeUnless { it == ViewGroup.LayoutParams.MATCH_PARENT }
    checkExpanded = requestedHeight != null
    params.height = target
    sheet.layoutParams = params
    return true
  }

  fun collapsedInset(systemInset: Int): Int? {
    val params = sheet.layoutParams as? CoordinatorLayout.LayoutParams ?: return null
    val behavior = params.behavior as? BottomSheetBehavior<*> ?: return null
    if (behavior.state != BottomSheetBehavior.STATE_COLLAPSED) return null
    return measuredPeekInset(parent.height + parent.fittedBar(systemInset), sheet.top, behavior.peekHeight, systemInset)
  }


  // With animator duration set to zero, Screens can write the entry start
  // offset after the slide has already finished. A fitted menu can shrink
  // from the whole window to its measured height after that offset was
  // captured. Do not interfere with subsequent drags or dismissal.
  fun checkEntry(didAppear: Boolean, animatorsEnabled: Boolean, fitToContents: Boolean = false): Boolean {
    // React clears didAppear when it starts dismissal. A later positive
    // translation on the same attachment belongs to exit.
    if (didAppear) slide = EntrySlide.LANDED
    if (parent.height == 0 || sheet.height == 0) return didAppear
    if (!checkedStartOffset) {
      // A fitted panel can remeasure after the entrance animator captured
      // its start offset (e.g. when native text reports its intrinsic size).
      // At didAppear with motion disabled the animator must be at zero.
      // Interactive detents move the panel's top, not this translation.
      val completedFit = fitToContents && didAppear && sheet.translationY > 0f
      val hiddenAtStart = sheet.y >= parent.height &&
        (sheet.translationY == sheet.height.toFloat() || sheet.translationY == parent.height.toFloat())
      val stale = !animatorsEnabled && sheet.top in 0 until parent.height && (completedFit || hiddenAtStart)
      if (stale) sheet.translationY = 0f
      checkedStartOffset = stale || didAppear || animatorsEnabled
    }
    if (didAppear || !animatorsEnabled) return didAppear
    // Screens translates the panel down before sliding to exactly zero.
    // The initial layout also has zero translation, so only trust the
    // final position after observing the slide on this attachment.
    if (slide == EntrySlide.WAITING && sheet.translationY > 0f) slide = EntrySlide.MOVING
    val settled = slide != EntrySlide.WAITING && sheet.translationY == 0f &&
      sheet.width > 0 && sheet.top in 0 until parent.height
    if (settled) slide = EntrySlide.LANDED
    return settled
  }

  // A replacement React host can attach before the outgoing one detaches.
  // Take the original settings from the dialog, never from the old binding.
  init {
    (parent.getTag(thestral_sheet_backdrop) as? MaterialSheetBackdropBounds)?.restore()
  }

  private val outsideClickable = outside.isClickable
  private val scrimImportance = scrim.importantForAccessibility
  private val dialog = sheet.rootView.findViewTreeLifecycleOwner() as? BottomSheetDialog
  private var dismissal: List<Boolean>? = null
  private var touches: SheetBackgroundTouches? = null

  // Screens clears FLAG_DIM_BEHIND and animates an ordinary black view
  // between 0 and .30. Keep its gestures and interpolation, but let the
  // window compositor apply Material's own themed dim amount.
  private val dimFlag = WindowManager.LayoutParams.FLAG_DIM_BEHIND
  private val dimWindow = dialog?.window?.takeIf { it.attributes.flags and dimFlag == 0 && singleFill() }
  private val dimAmount = dimWindow?.attributes?.dimAmount
  private val originalScrim = (scrim.background as? ColorDrawable)?.color
  private fun updateDimming() {
    if (touches != null) {
      val window = dialog?.window
      if (window != null && window.attributes.flags and dimFlag != 0) window.clearFlags(dimFlag)
      if ((scrim.background as? ColorDrawable)?.color != Color.TRANSPARENT) scrim.setBackgroundColor(Color.TRANSPARENT)
      return
    }
    val window = dimWindow ?: return
    val fraction = (scrim.alpha / SCREENS_MAX_DIM).coerceIn(0f, 1f)
    val amount = requireNotNull(dimAmount) * fraction
    if (window.attributes.dimAmount != amount) window.setDimAmount(amount)
    if (window.attributes.flags and dimFlag == 0) window.addFlags(dimFlag)
    if ((scrim.background as? ColorDrawable)?.color != Color.TRANSPARENT) scrim.setBackgroundColor(Color.TRANSPARENT)
  }

  fun configure(
    cancelable: Boolean, outsideTap: Boolean, disableDrag: Boolean, hideable: Boolean,
    background: View? = null
  ) {
    if (parent.getTag(thestral_sheet_backdrop) !== this) return
    val next = listOf(cancelable, outsideTap, disableDrag, hideable)
    val behavior = (sheet.layoutParams as? CoordinatorLayout.LayoutParams)?.behavior as? BottomSheetBehavior<*>
    if (next != dismissal || touches?.activity !== background) {
      dismissal = next
      if (touches?.activity !== background) {
        touches?.cancel()
        touches = background?.let(::SheetBackgroundTouches)
        if (background == null && dimWindow == null) originalScrim?.let(scrim::setBackgroundColor)
      }
      dialog?.setCancelable(cancelable)
      // Screens draws its own dimming layer above Material's touch_outside.
      // Let it handle native taps unless the owner has disabled that action.
      scrim.setOnTouchListener(touches ?: if (outsideTap) null else View.OnTouchListener { _, _ -> true })
    }
    if (behavior != null) {
      if (behavior.isDraggable == disableDrag) behavior.isDraggable = !disableDrag
      if (behavior.isHideable != hideable) behavior.isHideable = hideable
    }
  }

  private var directAlpha = false

  // Screens animates the opacity of one solid fill. On a centered sheet
  // this covers the entire display. Android can blend that fill directly
  // without first drawing it into a window-sized intermediate layer.
  private fun singleFill() = scrim is ViewGroup && scrim.childCount == 0 &&
    scrim.willNotDraw() && scrim.background?.javaClass == ColorDrawable::class.java &&
    scrim.foreground == null && scrim.layerType == View.LAYER_TYPE_NONE

  private fun restoreRendering() {
    if (directAlpha && Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      scrim.forceHasOverlappingRendering(true)
      directAlpha = false
    }
  }

  init {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && scrim.getHasOverlappingRendering() && singleFill()) {
      scrim.forceHasOverlappingRendering(false)
      directAlpha = true
    }
    // The Material panel owns ACTION_DISMISS. The painted scrim must not
    // create a second Cancel stop ahead of the panel's title.
    scrim.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
    parent.setTag(thestral_sheet_backdrop, this)
  }

  fun update() {
    if (parent.getTag(thestral_sheet_backdrop) !== this) return
    if (directAlpha && !singleFill()) restoreRendering()
    updateDimming()
    // Screens reads decor.height while dispatching insets, before layout has
    // adopted a rotated or resized window. Reapply once at the new height so
    // its fixed content container and maximum detent use the same viewport.
    if (parent.height > 0 && windowHeight != parent.height) {
      windowHeight = parent.height
      ViewCompat.requestApplyInsets(parent)
    }
    // The standalone screens dialog disables Material's outside cancellation and
    // installs its own scrim with the actual dismiss listener directly above it.
    outside.isClickable = false
    val fullWidth = sheet.left <= scrim.left && sheet.right >= scrim.right && scrim.width > 0
    val top = sheet.y.roundToInt().coerceIn(scrim.top, parent.height)
    // Keep the dimming fill behind the cutouts of the moving Material shape.
    // Physical touches keep following the moving panel edge.
    val shape = sheet.background as? MaterialShapeDrawable
    val lowerEdge = when {
      !fullWidth -> parent.height
      shape == null -> top
      else -> {
        val radius = maxOf(shape.topLeftCornerResolvedSize, shape.topRightCornerResolvedSize)
        ceil(sheet.y + radius * shape.interpolation).toInt().coerceIn(top, parent.height)
      }
    }
    if (scrim.bottom != lowerEdge) scrim.bottom = lowerEdge
    if (outside.bottom != top) outside.bottom = top
  }

  fun restore() {
    if (parent.getTag(thestral_sheet_backdrop) !== this) return
    parent.setTag(thestral_sheet_backdrop, null)
    restoreRendering()
    if (requestedHeight != null && sheet.layoutParams?.height == requestedHeight) {
      sheet.layoutParams = sheet.layoutParams.apply { height = ViewGroup.LayoutParams.MATCH_PARENT }
    }
    dimWindow?.let {
      it.clearFlags(dimFlag)
      it.setDimAmount(requireNotNull(dimAmount))
      originalScrim?.let(scrim::setBackgroundColor)
    }
    if (touches != null && dimWindow == null) originalScrim?.let(scrim::setBackgroundColor)
    touches?.cancel()
    touches = null
    scrim.setOnTouchListener(null)
    scrim.importantForAccessibility = scrimImportance
    outside.isClickable = outsideClickable
    outside.bottom = parent.height
    scrim.bottom = parent.height
  }

  companion object {
    private const val SCREENS_MAX_DIM = 0.3f

    fun find(root: View): MaterialSheetBackdropBounds? {
      val sheet = root.findViewById<View>(R.id.design_bottom_sheet) ?: return null
      val parent = sheet.parent as? ViewGroup ?: return null
      val outside = parent.findViewById<View>(R.id.touch_outside) ?: return null
      val index = parent.indexOfChild(sheet)
      if (index < 2 || parent.getChildAt(index - 2) !== outside) return null
      val scrim = parent.getChildAt(index - 1)
      if (!scrim.isClickable || scrim.layoutParams.height != ViewGroup.LayoutParams.MATCH_PARENT) return null
      return MaterialSheetBackdropBounds(parent, sheet, scrim, outside)
    }
  }
}

/** Non-sheet dialogs follow the window beneath their scrim. */
@Suppress("DEPRECATION")
internal fun matchStatusBarForeground(activityDecor: View, dialogDecor: View) {
  if (activityDecor === dialogDecor) return
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
    val source = activityDecor.windowInsetsController
    val target = dialogDecor.windowInsetsController
    if (source != null && target != null) {
      val mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
      val appearance = source.systemBarsAppearance and mask
      if ((target.systemBarsAppearance and mask) != appearance) {
        target.setSystemBarsAppearance(appearance, mask)
      }
      return
    }
  }
  val flag = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
  val current = dialogDecor.systemUiVisibility
  val light = activityDecor.systemUiVisibility and flag != 0
  val updated = if (light) current or flag else current and flag.inv()
  if (current != updated) dialogDecor.systemUiVisibility = updated
}

// Dismiss and Expand belong to the Material panel, above the drag handle
// and React content. Name that pane once, leaving each child discoverable.
internal class MaterialSheetPane(content: View) {
  private val host: View
  private val original: CharSequence?
  private var applied: CharSequence?

  init {
    var panel: View? = content
    while (panel != null && panel.id != R.id.design_bottom_sheet) {
      panel = panel.parent as? View
    }
    host = panel ?: content
    // React can mount the next anchor before retiring the previous one.
    // Carry the panel's original title through the handoff, including null.
    val previous = host.getTag(thestral_sheet_pane) as? MaterialSheetPane
    if (previous == null) {
      original = ViewCompat.getAccessibilityPaneTitle(host)
      applied = original
    } else {
      original = previous.original
      applied = previous.applied
    }
    host.setTag(thestral_sheet_pane, this)
  }

  fun update(title: String?) {
    if (host.getTag(thestral_sheet_pane) !== this) return
    val next = title ?: original
    // Do not clear or replace a title installed later by another owner.
    if (next == applied || ViewCompat.getAccessibilityPaneTitle(host) != applied) return
    applied = next
    ViewCompat.setAccessibilityPaneTitle(host, next)
  }

  fun detach() {
    update(null)
    if (host.getTag(thestral_sheet_pane) === this) host.setTag(thestral_sheet_pane, null)
  }
}

class MaterialSheetBackdropAnchor(context: Context, appContext: AppContext) : ExpoView(context, appContext),
  ViewTreeObserver.OnPreDrawListener {
  private var bounds: MaterialSheetBackdropBounds? = null
  private val onSnap by EventDispatcher<Map<String, Int>>()
  private var detents: MaterialSheetDetents? = null
  internal var snapFractions = emptyList<Double>()
  internal var selectedDetent = 0
  internal var snapRevision = 0
    set(value) {
      field = value
      if (isAttachedToWindow) rootView.postInvalidateOnAnimation()
    }
  private var pane: MaterialSheetPane? = null
  internal var paneTitle: String? = null
    set(value) {
      field = value
      pane?.update(value)
    }
  internal var cancelable = true
  internal var allowBackgroundInteraction = false
    set(value) {
      field = value
      if (isAttachedToWindow) rootView.postInvalidateOnAnimation()
    }
  internal var dismissOnTouchOutside = true
  internal var disableDrag = false
  internal var hideable = true
  internal var fitToContents = false
  internal var startExpanded = false
  internal var avoidKeyboard = false
  internal var didAppear = false
    set(value) {
      field = value
      if (!value || !isAttachedToWindow) return
      val singleExpanded = startExpanded && !fitToContents && peekEvents == null
      val needsViewport = avoidKeyboard &&
        ViewCompat.getRootWindowInsets(this)?.isVisible(WindowInsetsCompat.Type.ime()) != false
      val frame = parent as? MaterialSheetFrame
      if (frame == null || frame.needsAppearanceFrame(singleExpanded, needsViewport)) {
        rootView.postInvalidateOnAnimation()
      }
    }
  private var animatorsEnabled = true
  private var opening: MaterialSheetOpening? = null
  private val sheetLifecycle = MaterialSheetLifecycle()
  private var menuReturn: MaterialMenuReturn? = null
  private val scrollFocus = SheetScrollFocus()
  private val onPeekInset by EventDispatcher<Map<String, Double>>()
  private var peekEvents: MaterialPeekInsetEvents? = null
  private val onKeyboardViewport by EventDispatcher<Map<String, Double>>()
  private val keyboard = MaterialSheetKeyboard { available ->
    onKeyboardViewport(mapOf("height" to available / resources.displayMetrics.density.toDouble()))
  }

  init {
    importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    (rootView.findViewTreeLifecycleOwner() as? BottomSheetDialog)?.let(::fitMaterialSheetWindow)
    if (startExpanded && !fitToContents && !didAppear) prepareExpandedSheet(this)
    opening = MaterialSheetOpening()
    animatorsEnabled = Build.VERSION.SDK_INT < Build.VERSION_CODES.O || ValueAnimator.areAnimatorsEnabled()
    val activity = appContext.currentActivity
    sheetLifecycle.attach(activity, this)
    (parent as? MaterialSheetFrame)?.beginEntry { SheetState.finishRestoration(activity) }
    menuReturn = appContext.currentActivity?.window?.decorView?.let { MaterialMenuReturn.claim(it) }
    scrollFocus.attach(parent as? ViewGroup)
    pane = (parent as? View)?.let { MaterialSheetPane(it) }
    pane?.update(paneTitle)
    viewTreeObserver.addOnPreDrawListener(this)
  }

  override fun onPreDraw(): Boolean {
    val insets = ViewCompat.getRootWindowInsets(this)
    val current = bounds ?: MaterialSheetBackdropBounds.find(rootView)?.also { bounds = it }
    if (current != null && insets != null &&
      current.fitPanel(insets.getInsets(WindowInsetsCompat.Type.navigationBars()).bottom, fitToContents)) return false
    if (snapFractions.size > 3) {
      if (detents == null) {
        val panel = rootView.findViewById<View>(R.id.design_bottom_sheet)
        if (panel != null) detents = MaterialSheetDetents(panel) { onSnap(mapOf("index" to it)) }
      }
      detents?.update(snapFractions, selectedDetent, snapRevision)
    } else if (detents != null) {
      detents?.detach()
      detents = null
    }
    val entrySettled = current?.checkEntry(didAppear, animatorsEnabled, fitToContents) ?: didAppear
    current?.configure(cancelable, dismissOnTouchOutside, disableDrag, hideable,
      if (allowBackgroundInteraction) appContext.currentActivity?.window?.decorView else null)
    current?.update()
    val first = opening
    val waitingForLayout = if (first != null && insets != null) {
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
      !first.canDraw(parent as? View, bars.bottom, SystemClock.uptimeMillis(), fitToContents)
    } else false
    // BottomSheetDialog owns the system bars as the panel crosses them.
    // The dimmed Activity can have a different foreground from the dialog.
    if (current != null) {
      if (!fitToContents && insets != null) {
        val bar = insets.getInsets(WindowInsetsCompat.Type.navigationBars()).bottom
        if (didAppear) {
          val ime = if (avoidKeyboard) insets.getInsets(WindowInsetsCompat.Type.ime()).bottom else PlatformLayout.zero
          (parent as? ViewGroup)?.let { keyboard.update(it, if (ime > bar) ime else PlatformLayout.zero) }
        }
        val measured = current.collapsedInset(bar)
        if (measured == null) {
          peekEvents?.leaveCollapsed()
        } else {
          val events = peekEvents ?: MaterialPeekInsetEvents(confirmZero = bar > 0).also { peekEvents = it }
          events.measurement(
            measured, didAppear, waitingForLayout, rootView.height, resources.displayMetrics.density.toDouble(),
            insets.isVisible(WindowInsetsCompat.Type.ime())
          )?.let { onPeekInset(it) }
        }
      }
    }
    if (waitingForLayout) rootView.postInvalidateOnAnimation() else opening = null
    if (entrySettled) (parent as? MaterialSheetFrame)?.commitEntry()
    return true
  }

  override fun onDetachedFromWindow() {
    viewTreeObserver.removeOnPreDrawListener(this)
    (parent as? MaterialSheetFrame)?.cancelEntry()
    sheetLifecycle.detach()
    menuReturn?.restore()
    menuReturn = null
    pane?.detach()
    pane = null
    scrollFocus.detach()
    keyboard.reset()
    peekEvents = null
    opening = null
    detents?.detach()
    detents = null
    bounds?.restore()
    bounds = null
    super.onDetachedFromWindow()
  }
}
