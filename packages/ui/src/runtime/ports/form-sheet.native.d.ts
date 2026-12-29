import type { JSXElementConstructor, PropsWithChildren } from 'react'
import type { ControlEvent } from '../../../../contracts/src/system-ui/controls'

export type FormSheetHost = JSXElementConstructor<
  PropsWithChildren<{
    isOpen: boolean
    skipNextAnimation?: boolean
    detents: 'fitToContents' | number[]
    initialDetentIndex: number
    prefersGrabberVisible?: boolean
    onDidAppear(): void
    onNativeDismiss(): void
    onDidDisappear(): void
    onDetentChanged(event: ControlEvent<{ index: number }>): void
  }>
>
export function loadFormSheet(): { Host?: FormSheetHost } | { failure: string }
