import type { ComponentRef } from 'react'

type PointerHost = Pick<
  ComponentRef<'div'>,
  'ownerDocument' | 'releasePointerCapture' | 'setPointerCapture'
>
export function capturePointer(target: PointerHost, id: number): void
export function releaseCapture(target: PointerHost | null, id: number): void
export function hasSelection(target: PointerHost): boolean
export function blockSelection(target: PointerHost): () => void
export function isInteractiveTarget(host: unknown): boolean
