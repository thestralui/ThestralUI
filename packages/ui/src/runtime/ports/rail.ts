import type { ComponentRef } from 'react'

type RailHost = NonNullable<ComponentRef<'div'>['parentElement']>

export let createCellObserver: (
  first: ComponentRef<'div'>,
  measure: (cell: object, height?: number) => void
) => ((cell: ComponentRef<'div'>) => () => void) | undefined

export let observeRail: (
  node: RailHost,
  report: (offset: number, range: number) => void
) => () => void

export let scrollRail: (node: RailHost, pages: number, reduceMotion: boolean) => void

export let atScrollStart: (node: { scrollTop: number }) => boolean

export function bindRail(host: {
  createCellObserver: typeof createCellObserver
  observeRail: typeof observeRail
  scrollRail: typeof scrollRail
  atScrollStart: typeof atScrollStart
}) {
  ;({ createCellObserver, observeRail, scrollRail, atScrollStart } = host)
}
