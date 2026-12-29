import type { ComponentRef, ReactNode, ReactPortal } from 'react'

type Host = ComponentRef<'span'>
export function createPortal(children: ReactNode, host: Host): ReactPortal
