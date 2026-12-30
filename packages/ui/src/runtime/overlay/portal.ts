import type { ComponentRef, ReactNode, ReactPortal } from 'react'
type Host = ComponentRef<'span'>

export let initialDestination: (owner: object | undefined) => Host | null

export let observeDestination: (
  marker: ComponentRef<'template'>,
  nested: boolean,
  publish: (host: Host) => void
) => () => void

export let bindPortalHost: (
  host: Host,
  owner: string | null,
  hidden: boolean | undefined,
  customInset: boolean
) => (() => void) | undefined

export let registerModal: (
  destination: Host,
  modal: {
    id: string
    parent: string | null
    zIndex: number
  }
) => () => void

export let renderPortalItem: (
  render: (children: ReactNode, host: Host) => ReactPortal,
  children: ReactNode,
  host: Host | undefined,
  root: boolean
) => ReactPortal | null

export function bindRuntimeOverlayPortal(host: {
  initialDestination: typeof initialDestination
  observeDestination: typeof observeDestination
  bindPortalHost: typeof bindPortalHost
  registerModal: typeof registerModal
  renderPortalItem: typeof renderPortalItem
}) {
  ;({
    initialDestination,
    observeDestination,
    bindPortalHost,
    registerModal,
    renderPortalItem,
  } = host)
}
