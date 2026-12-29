import type { ComponentRef } from 'react'

type PointerHost = Pick<
  ComponentRef<'div'>,
  'getBoundingClientRect' | 'setPointerCapture' | 'hasPointerCapture'
>
export function pointerBounds(
  target: PointerHost
): ReturnType<ComponentRef<'span'>['getBoundingClientRect']>
export function captureDrag(target: PointerHost, id: number, start: boolean): boolean
