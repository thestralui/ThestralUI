export type Point = [number, number]
type Polygon = Point[]
export type Side = 'top' | 'bottom' | 'left' | 'right'
type Rect = { x: number; y: number; width: number; height: number }

export function isPointInPolygon(point: Point, polygon: Polygon) {
  const [x, y] = point
  let isInside = false
  const length = polygon.length
  for (let i = 0, j = length - 1; i < length; j = i++) {
    const [xi, yi] = polygon[i] || [0, 0]
    const [xj, yj] = polygon[j] || [0, 0]
    const intersect = yi >= y !== yj >= y && x <= ((xj - xi) * (y - yi)) / (yj - yi) + xi
    if (intersect) {
      isInside = !isInside
    }
  }
  return isInside
}

export function isInside(point: Point, rect: Rect) {
  return (
    point[0] >= rect.x &&
    point[0] <= rect.x + rect.width &&
    point[1] >= rect.y &&
    point[1] <= rect.y + rect.height
  )
}

type Bounds = Rect & { left: number; top: number; right: number; bottom: number }

export function placementPolygons(
  [x, y]: Point,
  side: Side,
  refRect: Bounds,
  rect: Bounds,
  buffer: number
): { poly: Polygon; rectPoly: Polygon } | null {
  // x, y are from the closure — the position when cursor LEFT the reference.
  // cursorLeaveFromRight/Bottom determine which side of the floating el
  // the leave point is on, to shape the polygon correctly.
  const cursorLeaveFromRight = x > rect.right - rect.width / 2
  const cursorLeaveFromBottom = y > rect.bottom - rect.height / 2
  const isFloatingWider = rect.width > refRect.width
  const isFloatingTaller = rect.height > refRect.height
  const left = (isFloatingWider ? refRect : rect).left
  const right = (isFloatingWider ? refRect : rect).right
  const top = (isFloatingTaller ? refRect : rect).top
  const bottom = (isFloatingTaller ? refRect : rect).bottom

  // if the pointer is leaving from the opposite side, the "buffer" logic
  // creates a point where the floating element remains open, but should be
  // ignored. a constant of 1 handles floating point rounding errors.
  if (
    (side === 'top' && y >= refRect.bottom - 1) ||
    (side === 'bottom' && y <= refRect.top + 1) ||
    (side === 'left' && x >= refRect.right - 1) ||
    (side === 'right' && x <= refRect.left + 1)
  ) {
    return null
  }

  // ignore when the cursor is within the rectangular trough between the
  // two elements. since the polygon is created from the cursor point,
  // which can start beyond the ref element's edge, traversing back and
  // forth from the ref to the floating element can cause it to close. this
  // ensures it always remains open in that case.
  let rectPoly: Point[] = []

  switch (side) {
    case 'top':
      rectPoly = [
        [left, refRect.top + 1],
        [left, rect.bottom - 1],
        [right, rect.bottom - 1],
        [right, refRect.top + 1],
      ]
      break
    case 'bottom':
      rectPoly = [
        [left, rect.top + 1],
        [left, refRect.bottom - 1],
        [right, refRect.bottom - 1],
        [right, rect.top + 1],
      ]
      break
    case 'left':
      rectPoly = [
        [rect.right - 1, bottom],
        [rect.right - 1, top],
        [refRect.left + 1, top],
        [refRect.left + 1, bottom],
      ]
      break
    case 'right':
      rectPoly = [
        [refRect.right - 1, bottom],
        [refRect.right - 1, top],
        [rect.left + 1, top],
        [rect.left + 1, bottom],
      ]
      break
  }

  // getPolygon uses the closure's (x, y) — the LEAVE position — as the
  // polygon anchor point, NOT the current cursor position. this creates
  // a stable triangular/trapezoidal safe zone from the leave point toward
  // the floating element's edges.
  function getPolygon([x, y]: Point): Array<Point> {
    switch (side) {
      case 'top': {
        const cursorPointOne: Point = [
          isFloatingWider
            ? x + buffer / 2
            : cursorLeaveFromRight
              ? x + buffer * 4
              : x - buffer * 4,
          y + buffer + 1,
        ]
        const cursorPointTwo: Point = [
          isFloatingWider
            ? x - buffer / 2
            : cursorLeaveFromRight
              ? x + buffer * 4
              : x - buffer * 4,
          y + buffer + 1,
        ]
        const commonPoints: [Point, Point] = [
          [
            rect.left,
            cursorLeaveFromRight
              ? rect.bottom - buffer
              : isFloatingWider
                ? rect.bottom - buffer
                : rect.top,
          ],
          [
            rect.right,
            cursorLeaveFromRight
              ? isFloatingWider
                ? rect.bottom - buffer
                : rect.top
              : rect.bottom - buffer,
          ],
        ]

        return [cursorPointOne, cursorPointTwo, ...commonPoints]
      }
      case 'bottom': {
        const cursorPointOne: Point = [
          isFloatingWider
            ? x + buffer / 2
            : cursorLeaveFromRight
              ? x + buffer * 4
              : x - buffer * 4,
          y - buffer,
        ]
        const cursorPointTwo: Point = [
          isFloatingWider
            ? x - buffer / 2
            : cursorLeaveFromRight
              ? x + buffer * 4
              : x - buffer * 4,
          y - buffer,
        ]
        const commonPoints: [Point, Point] = [
          [
            rect.left,
            cursorLeaveFromRight
              ? rect.top + buffer
              : isFloatingWider
                ? rect.top + buffer
                : rect.bottom,
          ],
          [
            rect.right,
            cursorLeaveFromRight
              ? isFloatingWider
                ? rect.top + buffer
                : rect.bottom
              : rect.top + buffer,
          ],
        ]

        return [cursorPointOne, cursorPointTwo, ...commonPoints]
      }
      case 'left': {
        const cursorPointOne: Point = [
          x + buffer + 1,
          isFloatingTaller
            ? y + buffer / 2
            : cursorLeaveFromBottom
              ? y + buffer * 4
              : y - buffer * 4,
        ]
        const cursorPointTwo: Point = [
          x + buffer + 1,
          isFloatingTaller
            ? y - buffer / 2
            : cursorLeaveFromBottom
              ? y + buffer * 4
              : y - buffer * 4,
        ]
        const commonPoints: [Point, Point] = [
          [
            cursorLeaveFromBottom
              ? rect.right - buffer
              : isFloatingTaller
                ? rect.right - buffer
                : rect.left,
            rect.top,
          ],
          [
            cursorLeaveFromBottom
              ? isFloatingTaller
                ? rect.right - buffer
                : rect.left
              : rect.right - buffer,
            rect.bottom,
          ],
        ]

        return [...commonPoints, cursorPointOne, cursorPointTwo]
      }
      case 'right': {
        const cursorPointOne: Point = [
          x - buffer,
          isFloatingTaller
            ? y + buffer / 2
            : cursorLeaveFromBottom
              ? y + buffer * 4
              : y - buffer * 4,
        ]
        const cursorPointTwo: Point = [
          x - buffer,
          isFloatingTaller
            ? y - buffer / 2
            : cursorLeaveFromBottom
              ? y + buffer * 4
              : y - buffer * 4,
        ]
        const commonPoints: [Point, Point] = [
          [
            cursorLeaveFromBottom
              ? rect.left + buffer
              : isFloatingTaller
                ? rect.left + buffer
                : rect.right,
            rect.top,
          ],
          [
            cursorLeaveFromBottom
              ? isFloatingTaller
                ? rect.left + buffer
                : rect.right
              : rect.left + buffer,
            rect.bottom,
          ],
        ]

        return [cursorPointOne, cursorPointTwo, ...commonPoints]
      }
    }
  }

  const poly = getPolygon([x, y])

  return { poly, rectPoly }
}
