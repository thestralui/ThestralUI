import type { ComponentRef, ReactNode, ReactPortal } from 'react'

type Host = ComponentRef<'span'>

export let createPortal: (children: ReactNode, host: Host) => ReactPortal

export function bindRuntimeOverlayRenderer(host: { createPortal: typeof createPortal }) {
  ;({ createPortal } = host)
}
