type SnapPointsMode = 'percent' | 'constant' | 'fit' | 'mixed'

export function getKeyboardAdjustedSheetY({
  sheetY,
  screenSize,
  isKeyboardVisible,
  keyboardHeight,
  shouldTranslate,
  safeAreaTop,
}: {
  sheetY: number
  screenSize: number
  isKeyboardVisible: boolean
  keyboardHeight: number
  shouldTranslate: boolean
  safeAreaTop: number
}) {
  if (
    !shouldTranslate ||
    !isKeyboardVisible ||
    keyboardHeight <= 0 ||
    screenSize <= 0 ||
    sheetY >= screenSize
  ) {
    return sheetY
  }

  return Math.max(safeAreaTop, sheetY - keyboardHeight)
}

// Invalid input is reported by the component after a development render commits.
export function getSheetSnapPosition(
  mode: SnapPointsMode,
  point: string | number,
  screenSize: number,
  frameSize: number,
  roundToPixel: boolean
) {
  const mixed = mode === 'mixed'
  if ((mixed || mode === 'constant') && typeof point === 'number') {
    return screenSize - Math.min(screenSize, Math.max(0, point))
  }
  if (mode === 'fit' || (mixed && point === 'fit')) {
    return point === 0 ? screenSize : screenSize - Math.min(screenSize, frameSize)
  }

  if (mixed) {
    if (typeof point !== 'string' || !point.endsWith('%')) return null
    point = point.slice(0, -1)
  }
  const percent = Math.min(100, Math.max(0, Number(point))) / 100
  const offset = screenSize - percent * screenSize
  return Number.isNaN(percent) ? null : roundToPixel ? Math.round(offset) : offset
}

export function getSheetReleasePosition({
  positions,
  projectedEnd,
  currentPosition,
  frameSize,
  dismissOnSnapToBottom,
  snapPointsMode,
  isKeyboardVisible,
  isWeb,
}: {
  positions: number[]
  projectedEnd: number
  currentPosition: number
  frameSize: number
  dismissOnSnapToBottom: boolean
  snapPointsMode: SnapPointsMode
  isKeyboardVisible: boolean
  isWeb: boolean
}) {
  let closestPoint = 0
  let dist = Number.POSITIVE_INFINITY

  for (let i = 0; i < positions.length; i++) {
    const position = positions[i]
    const curDist = Math.abs(projectedEnd - position)
    if (curDist < dist) {
      dist = curDist
      closestPoint = i
    }
  }

  // the keyboard-open dismiss threshold is a WEB keyboard-handoff fix
  // (75de9c9694). on native the keyboard is opaque and the sheet snaps purely by
  // projected position (the pre-rework behavior), so gate it to web only —
  // otherwise a native fit+dismiss sheet snaps to the wrong point with the
  // keyboard up.
  const dismissPoint = positions.length - 1
  const isKeyboardFitDismiss =
    isWeb &&
    dismissOnSnapToBottom &&
    isKeyboardVisible &&
    snapPointsMode === 'fit' &&
    positions.length === 2 &&
    closestPoint === dismissPoint

  if (!isKeyboardFitDismiss) {
    return closestPoint
  }

  const openPosition = positions[0]
  const dismissPosition = positions[dismissPoint]
  const dismissDistance = dismissPosition - openPosition
  if (dismissDistance <= 0 || frameSize <= 0) {
    return closestPoint
  }

  const draggedDistance = Math.max(0, currentPosition - openPosition)
  const thresholdBase = Math.min(frameSize, dismissDistance)
  const dismissThreshold = Math.max(120, thresholdBase * 0.35)

  return draggedDistance >= dismissThreshold ? closestPoint : 0
}

export function getKeyboardOccludedHeight({
  frameSize,
  isKeyboardVisible,
  keyboardHeight,
  screenSize,
  sheetY,
}: {
  frameSize: number
  isKeyboardVisible: boolean
  keyboardHeight: number
  screenSize: number
  sheetY: number | undefined
}) {
  if (
    !isKeyboardVisible ||
    keyboardHeight <= 0 ||
    screenSize <= 0 ||
    frameSize <= 0 ||
    sheetY === undefined ||
    sheetY >= screenSize
  ) {
    return 0
  }

  const keyboardTop = screenSize - keyboardHeight
  const sheetBottom = sheetY + frameSize
  const occludedHeight = Math.ceil(sheetBottom - keyboardTop)

  return Math.min(frameSize, Math.max(0, occludedHeight))
}
