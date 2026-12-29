package ui.thestral.presentation

import android.view.View
import com.google.android.material.bottomsheet.BottomSheetBehavior
import kotlin.math.abs

/**
 * Screens supplies a Material window with fixed collapsed and expanded bounds.
 * Its intermediate state can move: after a drag, settle that state at the
 * nearest authored height, including consecutive intermediate positions.
 */
internal class MaterialSheetDetents(
  private val panel: View,
  private val changed: (Int) -> Unit
) : BottomSheetBehavior.BottomSheetCallback() {
  private val behavior = BottomSheetBehavior.from(panel)
  private val parent = panel.parent as View
  private var fractions = emptyList<Double>()
  private var requested = -1
  private var revision = -1
  private var selected = -1
  private var middle = -1
  private var dragging = false
  private var release: Runnable? = null

  init {
    behavior.addBottomSheetCallback(this)
  }

  fun update(stops: List<Double>, index: Int, generation: Int) {
    if (parent.height <= 0 || panel.rootView.height <= 0) return
    if (stops != fractions || requested != index || generation != revision) {
      fractions = stops
      requested = index
      revision = generation
      val target = index.coerceIn(stops.indices)
      val move = selected != target
      selected = target
      if (move || middle !in 1 until stops.lastIndex) {
        middle = if (target in 1 until stops.lastIndex) target else stops.size / 2
      }
      if (move && !dragging) settle(target)
    }
    // Screens may reapply its three ratios on resize or inset changes.
    if (!dragging && installMiddle() && behavior.state == BottomSheetBehavior.STATE_HALF_EXPANDED) {
      panel.requestLayout()
    }
  }

  private fun top(index: Int) = panel.rootView.height * (1.0 - fractions[index])

  private fun installMiddle(): Boolean {
    val ratio = (1.0 - top(middle) / parent.height).toFloat()
    if (ratio <= 0f || ratio >= 1f || behavior.halfExpandedRatio == ratio) return false
    behavior.halfExpandedRatio = ratio
    return true
  }

  private fun settle(index: Int) {
    val target = when (index) {
      0 -> BottomSheetBehavior.STATE_COLLAPSED
      fractions.lastIndex -> BottomSheetBehavior.STATE_EXPANDED
      else -> {
        middle = index
        BottomSheetBehavior.STATE_HALF_EXPANDED
      }
    }
    val reposition = installMiddle() && target == BottomSheetBehavior.STATE_HALF_EXPANDED
    if (behavior.state != target || reposition) behavior.state = target
  }

  override fun onSlide(bottomSheet: View, slideOffset: Float) = Unit

  override fun onStateChanged(bottomSheet: View, newState: Int) {
    if (fractions.isEmpty()) return
    release?.let(panel::removeCallbacks)
    release = null
    val wasDragging = dragging
    dragging = newState == BottomSheetBehavior.STATE_DRAGGING
    val index = when (newState) {
      BottomSheetBehavior.STATE_SETTLING -> {
        if (!wasDragging || panel.top > top(0)) return // Keep native swipe-to-dismiss.
        val nearest = fractions.indices.minBy { abs(panel.top - top(it)) }
        // Material records its three-state destination immediately after this
        // callback. Override it on the UI queue before the next animation frame.
        release = Runnable {
          release = null
          if (behavior.state == BottomSheetBehavior.STATE_SETTLING) settle(nearest)
        }.also { panel.post(it) }
        return
      }
      BottomSheetBehavior.STATE_COLLAPSED -> 0
      BottomSheetBehavior.STATE_EXPANDED -> fractions.lastIndex
      BottomSheetBehavior.STATE_HALF_EXPANDED -> middle
      else -> return
    }
    if (selected != index) {
      selected = index
      changed(index)
    }
  }

  fun detach() {
    release?.let(panel::removeCallbacks)
    release = null
    behavior.removeBottomSheetCallback(this)
  }
}
