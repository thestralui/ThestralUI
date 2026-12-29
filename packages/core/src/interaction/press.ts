type PressOwnerSource = 'internal' | 'external' | null
export type PressOwnershipState = {
  owner: object | null
  ownerId: number | null
  ownerSource: PressOwnerSource
  ownerPointerId: number | null
  timestamp: number
}

// distance in dp the finger may travel before a press is treated as a
// scroll/drag and cancelled. tracked in absolute (screen) coordinates by the
// Tap's onTouchesMove (see createPressGesture) so a view translating under a
// stationary finger - a sheet sliding on keyboard open/close, a sheet open
// animation - does not cancel the press; only genuine finger travel does.
// this also makes scroll-cancels-press work for any scroll container (a plain
// RN ScrollView/FlatList or an RNGH one), since the press cancels itself
// rather than relying on a parent RNGH gesture to steal it.
const PRESS_MOVE_CANCEL_DISTANCE = 12
const PRESS_MOVE_CANCEL_DISTANCE_SQ =
  PRESS_MOVE_CANCEL_DISTANCE * PRESS_MOVE_CANCEL_DISTANCE

export function isPressStale(timestamp: number, now: number): boolean {
  return now - timestamp > 2000
}

// A child can supersede its parent's claim on the same touch. A second finger
// cannot steal it, and an explicit external claim always takes precedence.
export function canClaimPress(
  state: Readonly<PressOwnershipState>,
  pointerId: number | null
): boolean {
  if (state.owner === null) return true
  if (state.ownerSource !== 'internal') return false
  return (
    pointerId == null ||
    state.ownerPointerId == null ||
    state.ownerPointerId === pointerId
  )
}

export function withinPressDistance(dx: number, dy: number): boolean {
  return dx * dx + dy * dy <= PRESS_MOVE_CANCEL_DISTANCE_SQ
}
