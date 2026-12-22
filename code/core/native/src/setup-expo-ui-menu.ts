/**
 * Setup Expo UI for ThestralUI native Menu and ContextMenu components.
 *
 * Import this module once at the top of the app entry point after installing
 * `@expo/ui`.
 */

import { createExpoUIMenuAdapter } from './expoUIMenuAdapter'
import { createExpoUIMenuView } from './expoUIMenuView'
import { registerNativeMenuAdapter, nativeMenuSetupFailed } from './nativeMenuState'
import { getNativeCapabilities } from '@thestralui/constants'

function setup(): void {
  let MenuView
  try {
    MenuView =
      getNativeCapabilities().platform === 'ios'
        ? createExpoUIMenuView({
            swiftUI: require('@expo/ui/swift-ui'),
            modifiers: require('@expo/ui/swift-ui/modifiers'),
          })
        : require('@expo/ui/community/menu').MenuView
  } catch {
    nativeMenuSetupFailed()
    return
  }

  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
}

setup()
