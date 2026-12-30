import type { ComponentRef } from 'react'

type PointerHost = Pick<
  ComponentRef<'div'>,
  'ownerDocument' | 'releasePointerCapture' | 'setPointerCapture'
>

export let capturePointer: (target: PointerHost, id: number) => void

export let releaseCapture: (target: PointerHost | null, id: number) => void

export let hasSelection: (target: PointerHost) => boolean

export let blockSelection: (target: PointerHost) => () => void

export let isInteractiveTarget: (host: unknown) => boolean

export function bindCapture(host: {
  capturePointer: typeof capturePointer
  releaseCapture: typeof releaseCapture
  hasSelection: typeof hasSelection
  blockSelection: typeof blockSelection
  isInteractiveTarget: typeof isInteractiveTarget
}) {
  ;({
    capturePointer,
    releaseCapture,
    hasSelection,
    blockSelection,
    isInteractiveTarget,
  } = host)
}
