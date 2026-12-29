import React from 'react'
import { createChangeEventDetails } from '../../../styling/eventDetails'
import { type ThestralUIElement } from '../../../styling/types/types'
import { useControllableState } from '../../../hooks/use-controllable-state'
import type { SheetProps } from './sheet.types'
import type { SheetOpenState } from './use-sheet-open-state'

export function useSheetState(props: SheetProps, state: SheetOpenState) {
  const handleRef = React.useRef<ThestralUIElement>(null)
  const contentRef = React.useRef<ThestralUIElement>(null)
  const [frameSize, setFrameSize] = React.useState<number>(0)
  const [maxContentSize, setMaxContentSize] = React.useState<number>(0)
  const snapPointsMode = props.snapPointsMode ?? 'percent'
  const snapPointsProp: (string | number)[] =
    props.snapPoints ??
    (snapPointsMode === 'percent'
      ? [80]
      : snapPointsMode === 'constant'
        ? [256]
        : ['fit'])
  const hasFit = snapPointsProp[0] === 'fit'

  // An inline array with the same detents should not restart an active animation.
  const [previousPoints, setPreviousPoints] = React.useState(snapPointsProp)
  const unchanged =
    previousPoints.length === snapPointsProp.length &&
    previousPoints.every((point, index) => Object.is(point, snapPointsProp[index]))
  const stablePoints = unchanged ? previousPoints : snapPointsProp
  if (!unchanged) setPreviousPoints(snapPointsProp)
  const snapPoints = React.useMemo(
    () => (props.dismissOnSnapToBottom ? [...stablePoints, 0] : stablePoints),
    [stablePoints, props.dismissOnSnapToBottom]
  )

  // lets set -1 to be always the "open = false" position
  const [position_, setPositionImmediate] = useControllableState({
    prop: props.position,
    defaultProp: props.defaultPosition || (state.open ? 0 : -1),
    onChange: props.onPositionChange,
    strategy: state.strategy,
  })

  // The synthetic bottom stop represents dismissal. An opening must show a
  // real detent even before the controlled owner can accept a reset.
  const openingAtDismiss = !!(
    state.open &&
    props.dismissOnSnapToBottom &&
    position_ === snapPoints.length - 1
  )
  const position = state.open === false ? -1 : openingAtDismiss ? 0 : position_

  const { open, setOpen } = state

  const setPosition = React.useCallback(
    (next: number) => {
      // close on dismissOnSnapToBottom (and set position so it animates)
      if (props.dismissOnSnapToBottom && next === snapPoints.length - 1) {
        setOpen(false, createChangeEventDetails('sheet-snap'))
      } else {
        setPositionImmediate(next)
      }
    },
    [props.dismissOnSnapToBottom, snapPoints.length, setPositionImmediate, setOpen]
  )

  if (process.env.NODE_ENV === 'development') {
    if (
      snapPointsMode === 'mixed' &&
      snapPoints.some((p) => {
        if (typeof p === 'string') {
          if (p === 'fit') {
            return false
          }
          if (p.endsWith('%')) {
            const n = Number(p.slice(0, -1))
            return n < 0 || n > 100
          }
          return true
        }
        return typeof p !== 'number' || p < 0
      })
    ) {
      console.warn(
        '⚠️ Invalid snapPoint given, snapPoints must be positive numeric values, string percentages between 0-100%, or "fit" when snapPointsMode is mixed'
      )
    }
    if (snapPointsMode === 'mixed' && snapPoints.indexOf('fit') > 0) {
      console.warn(
        '⚠️ Invalid snapPoint given, "fit" must be the first/largest snap point when snapPointsMode is mixed'
      )
    }
    if (
      snapPointsMode === 'fit' &&
      (snapPoints.length !== (props.dismissOnSnapToBottom ? 2 : 1) ||
        snapPoints[0] !== 'fit')
    ) {
      console.warn(
        '⚠️ Invalid snapPoint given, there are no snap points when snapPointsMode is fit'
      )
    }
    if (
      snapPointsMode === 'constant' &&
      snapPoints.some((p) => typeof p !== 'number' || p < 0)
    ) {
      console.warn(
        '⚠️ Invalid snapPoint given, snapPoints must be positive numeric values when snapPointsMode is constant'
      )
    }
    if (
      snapPointsMode === 'percent' &&
      snapPoints.some((p) => typeof p !== 'number' || p < 0 || p > 100)
    ) {
      console.warn(
        '⚠️ Invalid snapPoint given, snapPoints must be numeric values between 0 and 100 when snapPointsMode is percent'
      )
    }
  }

  // reset position to fully open on re-open after dismissOnSnapToBottom
  React.useEffect(() => {
    if (openingAtDismiss) setPositionImmediate(0)
  }, [openingAtDismiss, setPositionImmediate])

  // open must set position
  const shouldSetPositionOpen = open && position < 0
  React.useEffect(() => {
    if (shouldSetPositionOpen) {
      setPosition(0)
    }
  }, [setPosition, shouldSetPositionOpen])

  return {
    modal: !!props.modal,
    open: state.open,
    setOpen: state.setOpen,
    hidden: !!state.isHidden,
    contentRef,
    handleRef,
    frameSize,
    setFrameSize,
    maxContentSize,
    dismissOnOverlayPress: props.dismissOnOverlayPress ?? true,
    dismissOnSnapToBottom: props.dismissOnSnapToBottom ?? false,
    scope: props.scope ?? '',
    hasFit,
    position,
    snapPoints,
    snapPointsMode,
    setMaxContentSize,
    setPosition,
    setPositionImmediate,
  }
}
