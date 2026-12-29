import type { RefObject, SyntheticEvent } from 'react'

type PressInstance = {
  webPress?: {
    active?: boolean
    cancel?: (event: SyntheticEvent['nativeEvent']) => void
  }
}

export function getWebEvents(
  events: object,
  instance: PressInstance,
  hostProps: object,
  webStyle?: boolean
): Record<string, ((event: unknown) => void) | undefined>

export function useEvents(
  events: object | null | undefined,
  viewProps: object,
  stateRef: RefObject<unknown>,
  staticConfig: object,
  isHOC?: boolean,
  isInsideNativeMenu?: boolean,
  debugName?: string | null,
  hasRealPressEvents?: boolean
): unknown

export function wrapWithGestureDetector<T>(
  content: T,
  gesture: unknown,
  stateRef: RefObject<unknown>,
  isHOC?: boolean,
  isCompositeComponent?: boolean,
  hasRealPressEvents?: boolean
): T
