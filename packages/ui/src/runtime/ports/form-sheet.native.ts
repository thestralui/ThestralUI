import type { JSXElementConstructor, PropsWithChildren } from 'react'
import type { ControlEvent } from '@thestralui/contracts/system-ui/controls'

export type FormSheetHost = JSXElementConstructor<
  PropsWithChildren<{
    isOpen: boolean
    skipNextAnimation?: boolean
    detents: 'fitToContents' | number[]
    initialDetentIndex: number
    prefersGrabberVisible?: boolean
    nativeContainerStyle?: { backgroundColor: string }
    onDidAppear(): void
    onNativeDismiss(): void
    onDidDisappear(): void
    onDetentChanged(event: ControlEvent<{ index: number }>): void
  }>
>

export let loadFormSheet: () => { Host?: FormSheetHost } | { failure: string }

export function bindFormSheetNative(host: { loadFormSheet: typeof loadFormSheet }) {
  ;({ loadFormSheet } = host)
}
