/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { TouchHistory } from '@thestralui/react-native-use-responder-events'

export const noCentroid = -1

type Coordinate = 'currentPageX' | 'currentPageY' | 'previousPageX' | 'previousPageY'

function centroidDimension(
  touchHistory: TouchHistory,
  touchesChangedAfter: number,
  coordinate: Coordinate
): number {
  const { touchBank, numberActiveTouches, indexOfSingleActiveTouch } = touchHistory
  if (numberActiveTouches === 1) {
    const touch = touchBank[indexOfSingleActiveTouch]
    if (touch != null) {
      return touch.touchActive && touch.currentTimeStamp > touchesChangedAfter
        ? touch[coordinate]
        : noCentroid
    }
  }
  let total = 0
  let count = 0
  for (const touch of touchBank) {
    if (touch?.touchActive && touch.currentTimeStamp >= touchesChangedAfter) {
      total += touch[coordinate]
      count++
    }
  }
  return count ? total / count : noCentroid
}

export function currentCentroidXOfTouchesChangedAfter(
  touchHistory: TouchHistory,
  touchesChangedAfter: number
): number {
  return centroidDimension(touchHistory, touchesChangedAfter, 'currentPageX')
}

export function currentCentroidYOfTouchesChangedAfter(
  touchHistory: TouchHistory,
  touchesChangedAfter: number
): number {
  return centroidDimension(touchHistory, touchesChangedAfter, 'currentPageY')
}

export function previousCentroidXOfTouchesChangedAfter(
  touchHistory: TouchHistory,
  touchesChangedAfter: number
): number {
  return centroidDimension(touchHistory, touchesChangedAfter, 'previousPageX')
}

export function previousCentroidYOfTouchesChangedAfter(
  touchHistory: TouchHistory,
  touchesChangedAfter: number
): number {
  return centroidDimension(touchHistory, touchesChangedAfter, 'previousPageY')
}

export function currentCentroidX(touchHistory: TouchHistory): number {
  return centroidDimension(touchHistory, 0, 'currentPageX')
}

export function currentCentroidY(touchHistory: TouchHistory): number {
  return centroidDimension(touchHistory, 0, 'currentPageY')
}
