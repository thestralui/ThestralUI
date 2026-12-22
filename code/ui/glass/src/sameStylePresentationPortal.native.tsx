import { getNativeCapabilities } from '@thestralui/constants'
import { Dialog, DialogPortalFrame } from '@thestralui/dialog'
import { useState, type ComponentType, type PropsWithChildren } from 'react'
import { useWindowDimensions } from 'react-native'
import { optionalNativeView } from './optionalNativeView'
import type { PresentationPortalProps } from './sameStylePresentationPortal'

type Size = { width: number; height: number }
type WindowProps = PropsWithChildren<{
  style: Size & { position: 'absolute' }
  onViewport: (event: { nativeEvent: Size }) => void
  onRequestClose: () => void
}>

let MaterialWindow: ComponentType<WindowProps> | undefined

export function PresentationPortal({
  children,
  compact,
  onRequestClose,
}: PresentationPortalProps) {
  const window = useWindowDimensions()
  const [viewport, setViewport] = useState<Size>()
  const alignment = compact ? 'flex-end' : 'center'
  const canOpenWindow =
    getNativeCapabilities().platform === 'android' &&
    getNativeCapabilities().modules.ThestralMaterial
  if (canOpenWindow) {
    MaterialWindow ??= optionalNativeView<WindowProps>(
      true,
      'ThestralMaterial',
      'MaterialPresentationWindow'
    )
  }
  if (!canOpenWindow || !MaterialWindow) {
    return <Dialog.Portal justifyContent={alignment}>{children}</Dialog.Portal>
  }
  return (
    <MaterialWindow
      style={{
        position: 'absolute',
        width: viewport?.width ?? window.width,
        height: viewport?.height ?? window.height,
      }}
      onViewport={({ nativeEvent }) =>
        setViewport({ width: nativeEvent.width, height: nativeEvent.height })
      }
      onRequestClose={onRequestClose}
    >
      <DialogPortalFrame pointerEvents="auto" justifyContent={alignment}>
        {children}
      </DialogPortalFrame>
    </MaterialWindow>
  )
}
