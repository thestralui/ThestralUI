'use client'

import {
  getNativeCapabilities,
  guardDrawnControl,
  nativeControlFailure,
  resolveControl,
  validateNativeControls,
} from '../constants/index'
import type { ReactNode } from 'react'
import { createControlHosts, type ControlHosts } from './controlHost'
import {
  createNativeLayer,
  type NativeLayerProps,
} from '@thestralui/native/rendering/layer'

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
