'use client'

/**
 * Setup Expo UI for ThestralUI native Menu and ContextMenu components.
 *
 * Import this module once at the top of the app entry point after installing
 * `@expo/ui`.
 */

import { loadExpoMenu } from './loadExpoMenu'
import { createExpoUIMenuAdapter } from './expoUIMenuAdapter'
import { createExpoUIMenuView } from './expoUIMenuView'
import { androidMenuView, platformMenuView } from './platformMenuView'
import { setupNativeMenu } from './nativeMenuState'
import { getNativeCapabilities } from '@thestralui/constants'

setupNativeMenu('@expo/ui', () => {
  const MenuView = loadExpoMenu(
    () => getNativeCapabilities().platform === 'ios',
    createExpoUIMenuView,
    androidMenuView
  )

  return MenuView
    ? createExpoUIMenuAdapter({ MenuView: platformMenuView(MenuView) })
    : null
})
