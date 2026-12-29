'use client'

import { isAndroid } from '@thestralui/constants'
import type { ComponentType } from 'react'
import { createMenuAdapter } from './expoMenu'
import { SubmenuNavigation } from './SubmenuNavigation'
import type { NativeMenuAdapter } from './nativeMenuState'

export type { ExpoMenuAction, ExpoMenuViewProps } from './expoMenu'
export type ExpoUIMenuAdapterOptions = {
  MenuView: ComponentType<any>
}

export function createExpoUIMenuAdapter({
  MenuView,
}: ExpoUIMenuAdapterOptions): NativeMenuAdapter {
  return createMenuAdapter(MenuView, isAndroid, SubmenuNavigation)
}
