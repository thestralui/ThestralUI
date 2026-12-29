import type { ComponentRef } from 'react'

type PointerHost = Pick<
  ComponentRef<'div'>,
  'getBoundingClientRect' | 'setPointerCapture' | 'hasPointerCapture'
>

export let pointerBounds: (
  target: PointerHost
) => ReturnType<ComponentRef<'span'>['getBoundingClientRect']>

export let captureDrag: (target: PointerHost, id: number, start: boolean) => boolean

export function bindDrag(host: {
  pointerBounds: typeof pointerBounds
  captureDrag: typeof captureDrag
}) {
  ;({ pointerBounds, captureDrag } = host)
}
