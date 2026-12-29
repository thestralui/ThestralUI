'use client'

import { getNativeCapabilities } from '@thestralui/constants'
import type { ReactNode } from 'react'
import { controlHost } from './controlHost'
import { createNativeLayer, type NativeLayerProps } from './createNativeLayer'

export type { NativeLayerProps }
export const NativeLayer: (props: NativeLayerProps) => ReactNode = createNativeLayer(
  controlHost,
  getNativeCapabilities
)
