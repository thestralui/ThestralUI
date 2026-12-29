// Glass renders a web backdrop, a native material or an optional Expo blur surface.
import type { ComponentType, ReactNode, Ref } from 'react'

type Frame = {
  children?: ReactNode
  style?: unknown
}

export interface Effects<Host = unknown> {
  BlurTargetView?: ComponentType<Frame & { ref?: Ref<Host> }>
  BlurView?: ComponentType<
    Frame & {
      intensity: number
      tint?: string
      blurMethod?: string
      blurTarget?: { current: Host | null }
      materialColor?: number
      blurOverlay?: number
    }
  >
  supportsBackdropFilter?(): boolean
}
