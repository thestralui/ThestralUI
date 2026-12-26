/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { Touch, TouchEvent } from './types'
import { isEndish, isMoveish, isStartish } from './types'

// Keep browser identifiers intact in public events. Map only the history to
// bounded array slots, since Safari touch identifiers can be very large.
const slots = new WeakMap<ResponderTouchHistoryStore, Map<number, number>>()

export class ResponderTouchHistoryStore {
  _touchHistory = {
    touchBank: [], //Array<TouchRecord>
    numberActiveTouches: 0,
    // If there is only one active touch, we remember its location. This prevents
    // us having to loop through all of the touches all the time in the most
    // common case.
    indexOfSingleActiveTouch: -1,
    mostRecentTimeStamp: 0,
  }

  recordTouchTrack(topLevelType: string, nativeEvent: TouchEvent): void {
    const touchHistory: TouchHistory = this._touchHistory
    let indices = slots.get(this)
    if (!indices) slots.set(this, (indices = new Map()))
    const slot = (touch: Touch) => {
      const id = touch.identifier
      let index = indices.get(id)
      if (index === undefined) {
        index = id >= 0 && id < MAX_TOUCH_BANK ? id : 0
        const occupied = new Set(indices.values())
        while (occupied.has(index)) index++
        indices.set(id, index)
      }
      return { ...touch, identifier: index }
    }
    if (isMoveish(topLevelType)) {
      nativeEvent.changedTouches.forEach((touch) =>
        updateTouch(slot(touch), touchHistory, true)
      )
    } else if (isStartish(topLevelType)) {
      nativeEvent.changedTouches.forEach((touch) =>
        recordTouchStart(slot(touch), touchHistory)
      )
      touchHistory.numberActiveTouches = nativeEvent.touches.length
      if (touchHistory.numberActiveTouches === 1) {
        touchHistory.indexOfSingleActiveTouch = slot(nativeEvent.touches[0]).identifier
      }
    } else if (isEndish(topLevelType)) {
      nativeEvent.changedTouches.forEach((touch) => {
        updateTouch(slot(touch), touchHistory, false)
        indices.delete(touch.identifier)
      })
      touchHistory.numberActiveTouches = nativeEvent.touches.length
      if (touchHistory.numberActiveTouches === 1) {
        const { touchBank } = touchHistory
        for (let i = 0; i < touchBank.length; i++) {
          const touchTrackToCheck = touchBank[i]
          if (touchTrackToCheck?.touchActive) {
            touchHistory.indexOfSingleActiveTouch = i
            break
          }
        }
        if (process.env.NODE_ENV === 'development') {
          const activeRecord = touchBank[touchHistory.indexOfSingleActiveTouch]
          if (!activeRecord?.touchActive) {
            console.error('Cannot find single active touch.')
          }
        }
      }
    }
  }

  get touchHistory(): TouchHistory {
    return this._touchHistory
  }
}

type TouchRecord = {
  currentPageX: number
  currentPageY: number
  currentTimeStamp: number
  previousPageX: number
  previousPageY: number
  previousTimeStamp: number
  startPageX: number
  startPageY: number
  startTimeStamp: number
  touchActive: boolean
}

export type TouchHistory = {
  indexOfSingleActiveTouch: number
  mostRecentTimeStamp: number
  numberActiveTouches: number
  touchBank: Array<TouchRecord>
}

/**
 * Tracks the position and time of each active touch by `touch.identifier`. We
 * should typically only see IDs in the range of 1-20 because IDs get recycled
 * when touches end and start again.
 */

const MAX_TOUCH_BANK = 20

function timestampForTouch(touch: Touch & { timeStamp?: number }): number {
  // The legacy internal implementation provides "timeStamp", which has been
  // renamed to "timestamp".
  return touch['timeStamp'] || touch.timestamp
}

function getTouchIdentifier({ identifier }: Touch): number {
  if (process.env.NODE_ENV !== 'production' && identifier == null) {
    console.error('Touch object is missing identifier.')
  }
  if (process.env.NODE_ENV === 'development') {
    if (identifier > MAX_TOUCH_BANK) {
      console.error(
        'Touch identifier %s is greater than maximum supported %s which causes ' +
          'performance issues backfilling array locations for all of the indices.',
        identifier,
        MAX_TOUCH_BANK
      )
    }
  }
  return identifier
}

function recordTouchStart(
  touch: Touch,
  touchHistory: { touchBank: Partial<TouchRecord>[]; mostRecentTimeStamp: number }
): void {
  const identifier = getTouchIdentifier(touch)
  const timestamp = timestampForTouch(touch)
  const record = (touchHistory.touchBank[identifier] ??= {})
  record.touchActive = true
  record.startPageX = touch.pageX
  record.startPageY = touch.pageY
  record.startTimeStamp = timestamp
  record.currentPageX = touch.pageX
  record.currentPageY = touch.pageY
  record.currentTimeStamp = timestamp
  record.previousPageX = touch.pageX
  record.previousPageY = touch.pageY
  record.previousTimeStamp = timestamp
  touchHistory.mostRecentTimeStamp = timestamp
}

function updateTouch(touch: Touch, touchHistory: TouchHistory, active: boolean) {
  const record = touchHistory.touchBank[getTouchIdentifier(touch)]
  if (record) {
    record.touchActive = active
    record.previousPageX = record.currentPageX
    record.previousPageY = record.currentPageY
    record.previousTimeStamp = record.currentTimeStamp
    record.currentPageX = touch.pageX
    record.currentPageY = touch.pageY
    record.currentTimeStamp = timestampForTouch(touch)
    touchHistory.mostRecentTimeStamp = record.currentTimeStamp
  } else if (process.env.NODE_ENV !== 'production') {
    const action = active ? 'move' : 'end'
    console.warn(
      `Cannot record touch ${action} without a touch start.\n`,
      `Touch ${active ? 'Move' : 'End'}: ${printTouch(touch)}\n`,
      `Touch Bank: ${printTouchBank(touchHistory)}`
    )
  }
}

function printTouch(touch: Touch): string {
  return JSON.stringify({
    identifier: touch.identifier,
    pageX: touch.pageX,
    pageY: touch.pageY,
    timestamp: timestampForTouch(touch),
  })
}

function printTouchBank(touchHistory: TouchHistory): string {
  const { touchBank } = touchHistory
  let printed = JSON.stringify(touchBank.slice(0, MAX_TOUCH_BANK))
  if (touchBank.length > MAX_TOUCH_BANK) {
    printed += ` (original size: ${touchBank.length})`
  }
  return printed
}
