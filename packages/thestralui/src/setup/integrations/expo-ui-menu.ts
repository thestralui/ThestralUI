'use client'

import { loadExpoMenu } from '@thestralui/expo-ui/load-menu'
import { createExpoUIMenuAdapter } from '../native/expoUIMenuAdapter'
import { createExpoUIMenuView } from '../native/expoUIMenuView'
import { androidMenuView, platformMenuView } from '../native/platformMenuView'
import { setupNativeMenu } from '../native/nativeMenuState'
import { getNativeCapabilities } from '../constants/index'

export function setupExpoUIMenu() {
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
}
