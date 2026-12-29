import type { ComponentRef, RefObject } from 'react'

type Frame = ComponentRef<'span'>
export type PopupSize = {
  frame: Frame
  maxHeight: string
  maxWidth: string
  appliedWidth?: string
  appliedHeight?: string
}
export function isPopupAnchor(
  node: unknown
): node is NonNullable<ReturnType<Frame['querySelector']>>
export function isPopupFrame(node: unknown): node is Frame
export function popupChild(floating: Frame): Frame | undefined
export function scheduleLayout(callback: () => void): () => void
export function observePosition<
  T extends Pick<Frame, 'addEventListener' | 'removeEventListener'>,
>(
  floating: Frame,
  update: () => void,
  registerReference: () => (() => void) | undefined,
  getAncestors: () => T[],
  isDomElement: (target: T) => boolean
): () => void
export function restorePopupSize(previous: PopupSize): void
export function applyPopupSize(
  resizeState: RefObject<PopupSize | null>,
  frame: Frame,
  availableHeight: number,
  availableWidth: number
): void
export function publishPopupSize(
  frame: Frame,
  reference: { width: number; height: number },
  availableWidth: number,
  availableHeight: number
): void
