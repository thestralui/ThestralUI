import type { ComponentRef } from 'react'

type RailHost = NonNullable<ComponentRef<'div'>['parentElement']>
export function createCellObserver(
  first: ComponentRef<'div'>,
  measure: (cell: object, height?: number) => void
): ((cell: ComponentRef<'div'>) => () => void) | undefined
export function observeRail(
  node: RailHost,
  report: (offset: number, range: number) => void
): () => void
export function scrollRail(node: RailHost, pages: number, reduceMotion: boolean): void
export function atScrollStart(node: { scrollTop: number }): boolean
