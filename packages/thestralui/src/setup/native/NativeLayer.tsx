'use client'

import {
  getNativeCapabilities,
  guardDrawnControl,
  nativeControlFailure,
  resolveControl,
  validateNativeControls,
} from '../constants/index'
import { controlRuntime } from '../constants/controlCapabilities'
import type { ReactNode } from 'react'
import { createControlHosts, type ControlHosts } from './controlHost'
import { createNativeLayer, type NativeLayerProps } from './layer'

function hosts(): ControlHosts {
  return (controlRuntime().hosts ??= createControlHosts({
    guardDrawnControl,
    nativeControlFailure,
    resolveControl,
    validateNativeControls,
  })) as ControlHosts
}

export const controlHost: ControlHosts['controlHost'] = (name) =>
  hosts().controlHost(name)
export const selectTriggerHost: ControlHosts['selectTriggerHost'] = () =>
  hosts().selectTriggerHost()
export type { NativeLayerProps }
export const NativeLayer: (props: NativeLayerProps) => ReactNode = createNativeLayer(
  controlHost,
  getNativeCapabilities
)
