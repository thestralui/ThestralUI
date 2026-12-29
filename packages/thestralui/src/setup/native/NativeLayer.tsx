'use client'

import {
  getNativeCapabilities,
  guardDrawnControl,
  nativeControlFailure,
  resolveControl,
  validateNativeControls,
} from '@thestralui/constants'
import type { ReactNode } from 'react'
import { createControlHosts, type ControlHosts } from './controlHost'
import { createNativeLayer, type NativeLayerProps } from './createNativeLayer'

const hosts = createControlHosts({
  guardDrawnControl,
  nativeControlFailure,
  resolveControl,
  validateNativeControls,
})

export const controlHost: ControlHosts['controlHost'] = hosts.controlHost
export const selectTriggerHost: ControlHosts['selectTriggerHost'] =
  hosts.selectTriggerHost
export type { NativeLayerProps }
export const NativeLayer: (props: NativeLayerProps) => ReactNode = createNativeLayer(
  controlHost,
  getNativeCapabilities
)
