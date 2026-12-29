'use client'

import { isAndroid } from '../constants/index'
import type { ComponentType } from 'react'
import { createMenuAdapter } from '@thestralui/expo-ui/menu'
import { SubmenuNavigation } from '@thestralui/ui/components/overlays/menu/submenu-navigation'
import type { NativeMenuAdapter } from './nativeMenuState'

export type { ExpoMenuAction, ExpoMenuViewProps } from '@thestralui/expo-ui/menu'
export type ExpoUIMenuAdapterOptions = {
  MenuView: ComponentType<any>
}

export function createExpoUIMenuAdapter({
  MenuView,
}: ExpoUIMenuAdapterOptions): NativeMenuAdapter {
  return createMenuAdapter(MenuView, isAndroid, SubmenuNavigation)
}
