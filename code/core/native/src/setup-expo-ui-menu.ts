'use client'

/**
 * Setup Expo UI for ThestralUI native Menu and ContextMenu components.
 *
 * Import this module once at the top of the app entry point after installing
 * `@expo/ui`.
 */

import { createExpoUIMenuAdapter } from './expoUIMenuAdapter'
import { createExpoUIMenuView } from './expoUIMenuView'
import { androidMenuView, platformMenuView } from './platformMenuView'
import { setupNativeMenu } from './nativeMenuState'
import { getNativeCapabilities } from '@thestralui/constants'

setupNativeMenu('@expo/ui', () => {
  let MenuView
  try {
    MenuView =
      getNativeCapabilities().platform === 'ios'
        ? createExpoUIMenuView({
            swiftUI: require('@expo/ui/swift-ui'),
            modifiers: require('@expo/ui/swift-ui/modifiers'),
          })
        : androidMenuView(() => require('@expo/ui/community/menu').MenuView)
  } catch {
    return null
  }

  return MenuView
    ? createExpoUIMenuAdapter({ MenuView: platformMenuView(MenuView) })
    : null
})
