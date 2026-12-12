import { Dialog } from '@thestralui/dialog'
import type { PropsWithChildren } from 'react'

export type PresentationPortalProps = PropsWithChildren<{
  compact: boolean
  onRequestClose: () => void
}>

export function PresentationPortal({ children, compact }: PresentationPortalProps) {
  return (
    <Dialog.Portal
      zIndex={2_147_483_647}
      justifyContent={compact ? 'flex-end' : 'center'}
    >
      {children}
    </Dialog.Portal>
  )
}
