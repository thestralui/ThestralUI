import type { SyntheticEvent } from 'react'

export function subscribeInput(
  release: (event: SyntheticEvent['nativeEvent'] & { type: string }) => void,
  interaction: (type: string) => void
): (() => void) | undefined
