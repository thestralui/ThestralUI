import type { ReactNode, Ref } from 'react'
import type { ViewInstance } from '../../../styling/types/native'
import type { NativeSheetSnapPoint } from '../sheet/sheet.types'

export type SystemPresentationProps = {
  kind: 'sheet' | 'popover' | 'dialog'
  appearance?: 'dark' | 'light' | null
  showsGrabber?: boolean
  dismissOnOverlayPress?: boolean
  label?: string
  onAppear?: () => void
  open: boolean
  onOpenChange: (open: boolean) => void
  position?: number
  onPositionChange?: (position: number) => void
  snapPoints?: readonly NativeSheetSnapPoint[]
  onDismiss?: () => void
  dismissible?: boolean
  disableDrag?: boolean
  anchorID?: string
  anchorRef?: { current: unknown }
  anchorRect?: { x: number; y: number; width: number; height: number }
  fitHeight?: number
  children: ReactNode
  ref?: Ref<ViewInstance>
}

export function hasSystemPresentation(_control?: 'Sheet' | 'Popover') {
  return false
}

export function SystemPresentation(_props: SystemPresentationProps) {
  return null
}
