import type { SyntheticEvent } from 'react'

export let subscribeInput: (
  release: (event: SyntheticEvent['nativeEvent'] & { type: string }) => void,
  interaction: (type: string) => void
) => (() => void) | undefined

export function bindInputEvents(host: { subscribeInput: typeof subscribeInput }) {
  ;({ subscribeInput } = host)
}
