import type {
  GestureResponderEvent,
  GestureResponderHandlers,
  PanResponderGestureState,
} from '../types/native'
import type { MouseEventHandler } from 'react'

type Callback<T> = (event: GestureResponderEvent, state: PanResponderGestureState) => T
export type PanResponderConfig = {
  onMoveShouldSetPanResponder?: Callback<boolean>
  onMoveShouldSetPanResponderCapture?: Callback<boolean>
  onStartShouldSetPanResponder?: Callback<boolean>
  onStartShouldSetPanResponderCapture?: Callback<boolean>
  onPanResponderReject?: Callback<void>
  onPanResponderGrant?: Callback<void>
  onPanResponderStart?: Callback<void>
  onPanResponderEnd?: Callback<void>
  onPanResponderRelease?: Callback<void>
  onPanResponderMove?: Callback<void>
  onPanResponderTerminate?: Callback<void>
  onPanResponderTerminationRequest?: Callback<boolean>
  onShouldBlockNativeResponder?: Callback<boolean>
}

export let PanResponder: {
  create(config: PanResponderConfig): {
    panHandlers: GestureResponderHandlers & { onClickCapture: MouseEventHandler }
  }
}

export function bindStylingPortsPan(host: { PanResponder: typeof PanResponder }) {
  ;({ PanResponder } = host)
}
