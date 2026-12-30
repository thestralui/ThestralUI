import type { ComposeMenuFactory } from '@thestralui/expo-ui/compose-menu.native'
import { PressBoundary } from './PressBoundary'

export const createComposeMenu: ComposeMenuFactory = (...args) => {
  let host: typeof import('@thestralui/expo-ui/compose-menu.native')
  try {
    host = require('@thestralui/expo-ui/compose-menu.native')
  } catch (cause) {
    throw new Error('The Compose menu requires the native Expo UI host', { cause })
  }
  return host.composeMenu(PressBoundary, ...args)
}
