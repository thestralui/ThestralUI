import type { ComponentRef, RefObject } from 'react'

type Frame = ComponentRef<'span'>
export type PopupSize = {
  frame: Frame
  maxHeight: string
  maxWidth: string
  appliedWidth?: string
  appliedHeight?: string
}

export let isPopupAnchor: (
  node: unknown
) => node is NonNullable<ReturnType<Frame['querySelector']>>

export let isPopupFrame: (node: unknown) => node is Frame

export let popupChild: (floating: Frame) => Frame | undefined

export let scheduleLayout: (callback: () => void) => () => void

export let observePosition: <
  T extends Pick<Frame, 'addEventListener' | 'removeEventListener'>,
>(
  floating: Frame,
  update: () => void,
  registerReference: () => (() => void) | undefined,
  getAncestors: () => T[],
  isDomElement: (target: T) => boolean
) => () => void

export let restorePopupSize: (previous: PopupSize) => void

export let applyPopupSize: (
  resizeState: RefObject<PopupSize | null>,
  frame: Frame,
  availableHeight: number,
  availableWidth: number
) => void

export let publishPopupSize: (
  frame: Frame,
  reference: { width: number; height: number },
  availableWidth: number,
  availableHeight: number
) => void

export function bindRuntimeOverlayPopupLayout(host: {
  isPopupAnchor: typeof isPopupAnchor
  isPopupFrame: typeof isPopupFrame
  popupChild: typeof popupChild
  scheduleLayout: typeof scheduleLayout
  observePosition: typeof observePosition
  restorePopupSize: typeof restorePopupSize
  applyPopupSize: typeof applyPopupSize
  publishPopupSize: typeof publishPopupSize
}) {
  ;({
    isPopupAnchor,
    isPopupFrame,
    popupChild,
    scheduleLayout,
    observePosition,
    restorePopupSize,
    applyPopupSize,
    publishPopupSize,
  } = host)
}
