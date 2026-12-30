import type { KeyboardEventHandler } from 'react'

export let useEscapeKeydown: (listener: KeyboardEventHandler, owner?: object) => void

export function bindRuntimeOverlayEscape(host: {
  useEscapeKeydown: typeof useEscapeKeydown
}) {
  ;({ useEscapeKeydown } = host)
}
