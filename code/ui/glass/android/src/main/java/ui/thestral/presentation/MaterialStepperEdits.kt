package ui.thestral.presentation

/** Send one edit at a time. InputHost advances its revision even if the owner
 * declines a change, so queued taps always start from the owner's latest value. */
internal class MaterialStepperEdits {
  private val directions = ArrayDeque<Int>()
  private var sentAt: Int? = null

  fun add(direction: Int) {
    directions.addLast(direction)
  }

  fun next(revision: Int, value: Double, range: MaterialInputRange): Double? {
    if (sentAt == revision) return null
    sentAt = null
    while (directions.isNotEmpty()) {
      val next = range.adjacent(value, directions.removeFirst()) ?: continue
      sentAt = revision
      return next
    }
    return null
  }

  fun clear() {
    directions.clear()
    sentAt = null
  }
}
