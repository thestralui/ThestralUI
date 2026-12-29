import type { ComponentRef, RefObject } from 'react'

type Host = ComponentRef<'span'>
type LastFocus = RefObject<Host | null>

export let registerScope: (
  entry: {
    container: Host
    trapped: boolean
    ancestors: readonly LastFocus[]
  },
  last: LastFocus,
  noFocus: boolean,
  recover: boolean
) => () => void

export let rememberFocus: (container: Host, opener: Host | null) => () => void

export let hasVisibleFocus: (container: Host, current: Host | null) => current is Host

export let enterScope: (container: Host, previous: Host | null, last: LastFocus) => void

export let observeTab: (container: Host, trapped: boolean, loop: boolean) => () => void

export let scopeDocument: (
  container: Host | null,
  current: () => object | undefined
) => object | undefined

export let activeElement: (owner: object) => Host | null

export let isActiveScope: (container: Host, trapping?: boolean) => boolean

export function bindRuntimeOverlayFocus(host: {
  registerScope: typeof registerScope
  rememberFocus: typeof rememberFocus
  hasVisibleFocus: typeof hasVisibleFocus
  enterScope: typeof enterScope
  observeTab: typeof observeTab
  scopeDocument: typeof scopeDocument
  activeElement: typeof activeElement
  isActiveScope: typeof isActiveScope
}) {
  ;({
    registerScope,
    rememberFocus,
    hasVisibleFocus,
    enterScope,
    observeTab,
    scopeDocument,
    activeElement,
    isActiveScope,
  } = host)
}
