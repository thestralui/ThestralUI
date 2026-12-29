import type { ComponentRef, TouchEvent } from 'react'

type ScrollHost = ComponentRef<'span'>

export let sheetScroll: (node: ScrollHost) => {
  enableScroll: () => void
  disableScroll(): void
  readonly offset: number
  readonly maximum: number
  update(offset: number): boolean
  observe(
    start: (event: TouchEvent['nativeEvent']) => void,
    move: (event: TouchEvent['nativeEvent']) => void,
    end: () => void
  ): () => void
}

export function bindSheetScroll(host: { sheetScroll: typeof sheetScroll }) {
  ;({ sheetScroll } = host)
}
