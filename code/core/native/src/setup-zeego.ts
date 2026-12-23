/**
 * Setup zeego for ThestralUI native menus.
 *
 * Simply import this module at the top of your app entry point:
 *
 * @example
 * ```tsx
 * import '@thestralui/native/setup-zeego'
 * ```
 *
 * This automatically detects and configures zeego for use with
 * Menu and ContextMenu native mode.
 */

import { setupNativeMenu } from './nativeMenuState'

setupNativeMenu('zeego', () => {
  try {
    return {
      name: 'zeego',
      Menu: require('zeego/dropdown-menu'),
      ContextMenu: require('zeego/context-menu'),
    }
  } catch {
    return null
  }
})
