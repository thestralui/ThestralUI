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
import android.view.accessibility.AccessibilityNodeInfo
import androidx.coordinatorlayout.widget.CoordinatorLayout
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.google.android.material.R
import com.google.android.material.bottomsheet.BottomSheetBehavior
import com.google.android.material.color.MaterialColors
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
  val style = context.obtainStyledAttributes(
    R.style.Widget_Material3_BottomSheet_Modal,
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
// animation under the dialog's own slide. A single full-height stop has a
// known position before measurement. Leave existing windows and drags alone.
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
    val tolerance = PlatformLayout.minimumFittingDimension
    if (content.height <= 0 || content.width <= 0 || sheet.height <= 0 ||
      abs(sheet.width - sheet.paddingLeft - sheet.paddingRight - content.width) > tolerance) return false
    if (!fitToContents) {
      // Fractional stops place the native grip above the React frame. Ignore
      // the slide translation and wait for the measured peek inset to reach Yoga.
      val available = host.height - sheet.top - contentTop - systemInset
      return abs(content.height - available) <= tolerance
    }
    // Fitted content includes its own handle reservation.
    val expected = minOf(host.height, content.height + systemInset)
    return abs(sheet.height - expected) <= tolerance && sheet.bottom >= host.height - tolerance
  }

  private companion object {
    // Never block the dialog beyond the native entry animation on a different host.
    const val ENTRY_DURATION_MS = 250L
  }
}

/** The screens dimming view invokes its listener for every pointer up, even
 * after a drag or a second finger. Leave taps and accessibility clicks native. */
internal class BackdropTap(context: Context) : View.OnTouchListener {
  private val slop = ViewConfiguration.get(context).scaledTouchSlop
  private var downX = PlatformLayout.zero.toFloat()
  private var downY = PlatformLayout.zero.toFloat()
  private var pending = false

  private fun moved(x: Float, y: Float): Boolean {
    val dx = x - downX
    val dy = y - downY
    return dx * dx + dy * dy > slop * slop
  }

  override fun onTouch(view: View, event: MotionEvent): Boolean {
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        downX = event.x
        downY = event.y
        pending = true
      }
      MotionEvent.ACTION_CANCEL, MotionEvent.ACTION_POINTER_DOWN, MotionEvent.ACTION_POINTER_UP -> pending = false
      MotionEvent.ACTION_MOVE, MotionEvent.ACTION_UP -> {
        // A busy frame can batch a drag and its return into a single move.
        if (pending && (event.pointerCount != 1 || moved(event.x, event.y) ||
            (0 until event.historySize).any { moved(event.getHistoricalX(it), event.getHistoricalY(it)) })) {
          pending = false
        }
        if (event.actionMasked == MotionEvent.ACTION_UP) {
          val cancel = !pending
          pending = false
          if (cancel) {
            val cancelled = MotionEvent.obtain(event)
            try {
              cancelled.action = MotionEvent.ACTION_CANCEL
              view.onTouchEvent(cancelled)
            } finally {
              cancelled.recycle()
            }
            return true
          }
        }
      }
    }
    return false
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

  fun collapsedInset(systemInset: Int): Int? {
    val params = sheet.layoutParams as? CoordinatorLayout.LayoutParams ?: return null
    val behavior = params.behavior as? BottomSheetBehavior<*> ?: return null
    if (behavior.state != BottomSheetBehavior.STATE_COLLAPSED) return null
    return measuredPeekInset(parent.height, sheet.top, behavior.peekHeight, systemInset)
  }


  // With animator duration set to zero, Screens can write the entry start
  // offset after the slide has already finished. A fitted menu can shrink
  // from the whole window to its measured height after that offset was
  // captured. Do not interfere with subsequent drags or dismissal.
  fun checkEntry(didAppear: Boolean, animatorsEnabled: Boolean): Boolean {
    // React clears didAppear when it starts dismissal. A later positive
    // translation on the same attachment belongs to exit.
    if (didAppear) slide = EntrySlide.LANDED
    if (parent.height == 0 || sheet.height == 0) return didAppear
    if (!checkedStartOffset) {
      val stale = !animatorsEnabled && sheet.top in 0 until parent.height &&
        sheet.y >= parent.height &&
        (sheet.translationY == sheet.height.toFloat() || sheet.translationY == parent.height.toFloat())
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
  private val splitContacts = parent.isMotionEventSplittingEnabled
  private val original = if (Build.VERSION.SDK_INT >= 29) scrim.accessibilityDelegate else null
  private val delegate = object : View.AccessibilityDelegate() {
    override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
      super.onInitializeAccessibilityNodeInfo(host, info)
      if (info.contentDescription.isNullOrBlank()) {
        info.contentDescription = host.resources.getString(android.R.string.cancel)
      }
      val frame = Rect()
      info.getBoundsInScreen(frame)
      if (frame.isEmpty) return
      val position = IntArray(2)
      sheet.getLocationOnScreen(position)
      val start = position[0].coerceIn(frame.left, frame.right)
      val end = (position[0] + sheet.width).coerceIn(frame.left, frame.right)
      // A service may read Cancel during the slide and the adjacent pane
      // after it lands. Publish only the area that stays outside throughout
      // entry. Touch dispatch and subsequent drags follow the live panel.
      val offset = if (slide == EntrySlide.MOVING) sheet.translationY.coerceAtLeast(0f).roundToInt() else 0
      val edge = (position[1] - offset).coerceIn(frame.top, frame.bottom)
      val left = start - frame.left
      val right = frame.right - end
      if (maxOf(left, right) * frame.height() > (edge - frame.top) * frame.width()) {
        if (left > right || (left == right && host.layoutDirection == View.LAYOUT_DIRECTION_LTR)) {
          frame.right = start
        } else {
          frame.left = end
        }
      } else {
        frame.bottom = edge
      }
      info.setBoundsInScreen(frame)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        // The platform also supplies separate, unmagnified window bounds.
        // Use the same panel origin to preserve split-window offsets.
        val x = position[0]
        val y = position[1]
        sheet.getLocationInWindow(position)
        frame.offset(position[0] - x, position[1] - y)
        info.setBoundsInWindow(frame)
      }
      // A fully expanded panel may still be rounding off its corners.
      // Those slivers alone cannot host a usable dismissal action.
      if (frame.isEmpty) info.isVisibleToUser = false
    }
  }
  private val customize = !ViewCompat.hasAccessibilityDelegate(scrim)
  // Screens inserts the dimming view before the sheet for painting. That
  // also makes the outside Cancel action the first reader destination when
  // TalkBack resolves a new window. Prefer the named Material pane. Let the
  // service choose focus without moving it again after entry.
  private val followsPane = customize && sheet.id == R.id.design_bottom_sheet &&
    !ViewCompat.getAccessibilityPaneTitle(sheet).isNullOrBlank() &&
    scrim.accessibilityTraversalAfter == View.NO_ID &&
    scrim.accessibilityTraversalBefore == View.NO_ID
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
    if (customize) scrim.accessibilityDelegate = delegate
    if (followsPane) scrim.accessibilityTraversalAfter = sheet.id
    // Otherwise a contact on each side of the edge becomes two independent
    // taps. Keep the stream with its original surface. Descendants of the
    // panel still handle their own multi-touch gestures.
    if (splitContacts) parent.isMotionEventSplittingEnabled = false
    scrim.setOnTouchListener(BackdropTap(scrim.context))
    parent.setTag(thestral_sheet_backdrop, this)
  }

  fun update() {
    if (parent.getTag(thestral_sheet_backdrop) !== this) return
    if (directAlpha && !singleFill()) restoreRendering()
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

  // Material snapshots the panel colour when insets arrive and only checks
  // its top. After a resize the clock and system icons can be over exposed
  // side margins, or over the newly full-width sheet with its current fill.
  fun updateStatusBarForeground(topInset: Int, activityDecor: View, dialogDecor: View) {
    if (topInset <= 0) return
    val exposedSides = sheet.x >= topInset && parent.width - sheet.x - sheet.width >= topInset
    if (sheet.y >= topInset || exposedSides) {
      matchStatusBarForeground(activityDecor, dialogDecor)
      return
    }
    val background = sheet.background
    val fill = (background as? MaterialShapeDrawable)?.fillColor ?: sheet.backgroundTintList
    val color = fill?.getColorForState(sheet.drawableState, fill.defaultColor)
      ?: (background as? ColorDrawable)?.color ?: return
    if (Color.alpha(color) == 255) {
      matchStatusBarForeground(activityDecor, dialogDecor, MaterialColors.isColorLight(color))
    }
  }

  fun restore() {
    if (parent.getTag(thestral_sheet_backdrop) !== this) return
    parent.setTag(thestral_sheet_backdrop, null)
    restoreRendering()
    scrim.setOnTouchListener(null)
    if (splitContacts) parent.isMotionEventSplittingEnabled = true
    if (followsPane && scrim.accessibilityTraversalAfter == sheet.id) {
      scrim.accessibilityTraversalAfter = View.NO_ID
    }
    if (customize) scrim.accessibilityDelegate = original
    outside.isClickable = outsideClickable
    outside.bottom = parent.height
    scrim.bottom = parent.height
  }

  companion object {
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

/** The dialog follows the window beneath its scrim unless an opaque panel covers the icons. */
@Suppress("DEPRECATION")
internal fun matchStatusBarForeground(activityDecor: View, dialogDecor: View, lightPanel: Boolean? = null) {
  if (activityDecor === dialogDecor) return
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
    val source = activityDecor.windowInsetsController
    val target = dialogDecor.windowInsetsController
    if (source != null && target != null) {
      val mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
      val appearance = when (lightPanel) {
        true -> mask
        false -> 0
        null -> source.systemBarsAppearance and mask
      }
      if ((target.systemBarsAppearance and mask) != appearance) {
        target.setSystemBarsAppearance(appearance, mask)
      }
      return
    }
  }
  val flag = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
  val current = dialogDecor.systemUiVisibility
  val light = lightPanel ?: (activityDecor.systemUiVisibility and flag != 0)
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
  private var pane: MaterialSheetPane? = null
  internal var paneTitle: String? = null
    set(value) {
      field = value
      pane?.update(value)
    }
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
    val entrySettled = current?.checkEntry(didAppear, animatorsEnabled) ?: didAppear
    current?.update()
    val first = opening
    val waitingForLayout = if (first != null && insets != null) {
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
      !first.canDraw(parent as? View, bars.bottom, SystemClock.uptimeMillis(), fitToContents)
    } else false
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
      val topInset = insets?.getInsets(WindowInsetsCompat.Type.statusBars())?.top
      val activityDecor = appContext.currentActivity?.window?.decorView
      if (topInset != null && activityDecor != null) {
        current.updateStatusBarForeground(topInset, activityDecor, rootView)
      }
    }
    if (waitingForLayout) {
      rootView.postInvalidateOnAnimation()
      return false
    }
    opening = null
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
    bounds?.restore()
    bounds = null
    super.onDetachedFromWindow()
  }
}
