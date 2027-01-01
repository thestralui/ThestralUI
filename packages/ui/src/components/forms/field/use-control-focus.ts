import type { RefObject } from 'react'

export function useControlFocus<T>(
  target: RefObject<T | null>,
  _id?: string,
  _disabled?: boolean
) {
  return target
}
