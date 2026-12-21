package ui.thestral.presentation

import java.text.DecimalFormat
import java.text.DecimalFormatSymbols
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.roundToInt

/** Material takes Float positions. Keep the public domain and the step grid in Double. */
internal class MaterialInputRange(
  private val low: Double,
  private val high: Double,
  private val step: Double?,
  private val continuousEnd: Float = 1f
) {
  private val span = high - low
  private fun steps(value: Double, unit: Double): Double {
    val distance = value - low
    return if (distance.isFinite()) distance / unit else (value / 2 - low / 2) / (unit / 2)
  }

  // The tolerance is in step units, as in inputRange. An absolute tolerance
  // on the value would let a tiny step cross either endpoint.
  private val count = step?.let { floor(steps(high, it) + 1e-10) }
  val editable = high > low && count != 0.0
  val discrete = count != null && count in 1.0..10000.0
  val trackEnd = if (discrete) count!!.toFloat() else continuousEnd

  // Material advances at least one unit per key and uses a twentieth of
  // the track for reader actions. A unit fraction makes either jump to
  // the end. Keep the native slider in percentages without adding ticks.
  fun sliderTrack(): MaterialInputRange =
    if (discrete || continuousEnd == 100f) this else MaterialInputRange(low, high, step, 100f)

  fun position(value: Double): Float = when {
    !editable || value <= low -> 0f
    value >= high -> trackEnd
    discrete -> steps(value, step!!).roundToInt().toFloat().coerceAtMost(trackEnd)
    span.isFinite() -> ((value - low) / span * trackEnd).toFloat()
    else -> ((value / 2 - low / 2) / (high / 2 - low / 2) * trackEnd).toFloat()
  }

  fun amount(position: Float): Double = when {
    !editable || position <= 0f -> low
    // Decimal arithmetic keeps exact, localized tick labels and avoids overflowing
    // the offset of a wide signed range before adding its negative origin.
    discrete -> (low.toBigDecimal() + step!!.toBigDecimal() * position.roundToInt().toBigDecimal())
      .toDouble().coerceIn(low, high)
    position >= trackEnd -> high
    span.isFinite() -> {
      val scaled = position * span
      low + if (scaled.isFinite()) scaled / trackEnd else position.toDouble() / trackEnd * span
    }
    else -> {
      val fraction = position.toDouble() / trackEnd
      (1.0 - fraction) * low + fraction * high
    }
  }

  fun adjacent(value: Double, direction: Int): Double? {
    val increment = step ?: return null
    if (!editable) return null
    val next = (value.toBigDecimal() + increment.toBigDecimal() * direction.toBigDecimal()).toDouble()
    return next.takeIf { it in low..high && it != value }
  }
}

internal fun materialNumberText(value: Double, locale: Locale = Locale.getDefault()): String {
  val magnitude = abs(value)
  val format = if (magnitude != 0.0 && (magnitude < 1e-6 || magnitude >= 1e21)) {
    DecimalFormat("0.################E0", DecimalFormatSymbols.getInstance(locale))
  } else NumberFormat.getInstance(locale).apply { maximumFractionDigits = 23 }
  return format.format(value)
}
