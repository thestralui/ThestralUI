import type { ComponentRef, ReactNode, ReactPortal } from 'react'
type Host = ComponentRef<'span'>
export function initialDestination(owner: object | undefined): Host | null
export function observeDestination(
  marker: ComponentRef<'template'>,
  nested: boolean,
  publish: (host: Host) => void
): () => void
export function bindPortalHost(
  host: Host,
  owner: string | null,
  hidden: boolean | undefined,
  customInset: boolean
): (() => void) | undefined
export function registerModal(
  destination: Host,
  modal: {
    id: string
    parent: string | null
    zIndex: number
  }
): () => void
export function renderPortalItem(
  render: (children: ReactNode, host: Host) => ReactPortal,
  children: ReactNode,
  host: Host | undefined,
  root: boolean
): ReactPortal | null
