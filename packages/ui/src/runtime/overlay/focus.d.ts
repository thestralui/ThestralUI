import type { ComponentRef, RefObject } from 'react'

type Host = ComponentRef<'span'>
type LastFocus = RefObject<Host | null>
export function registerScope(
  entry: {
    container: Host
    trapped: boolean
    ancestors: readonly LastFocus[]
  },
  last: LastFocus,
  noFocus: boolean,
  recover: boolean
): () => void
export function rememberFocus(container: Host, opener: Host | null): () => void
export function hasVisibleFocus(container: Host, current: Host | null): current is Host
export function enterScope(container: Host, previous: Host | null, last: LastFocus): void
export function observeTab(container: Host, trapped: boolean, loop: boolean): () => void
export function scopeDocument(
  container: Host | null,
  current: () => object | undefined
): object | undefined
export function activeElement(owner: object): Host | null
export function isActiveScope(container: Host, trapping?: boolean): boolean
