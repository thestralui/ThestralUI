import { Fragment } from 'react'
import type { NativePortalHostProps } from '@thestralui/native'

// Teleport only supplies hosts for React Native. The browser uses DOM portals.
export const NativePortalProvider = Fragment
export function NativePortalHost(_props: NativePortalHostProps) {
  return null
}

export function usesTeleport(): boolean {
  return false
}

export const teleportEnabled = usesTeleport
