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

import { registerNativeMenuAdapter, nativeMenuSetupFailed } from './nativeMenuState'

function setup(): void {
  let Menu
  let ContextMenu
  try {
    Menu = require('zeego/dropdown-menu')
    ContextMenu = require('zeego/context-menu')
  } catch {
    nativeMenuSetupFailed()
    return
  }

  registerNativeMenuAdapter({
    name: 'zeego',
    Menu,
    ContextMenu,
  })
}

// run setup immediately on import
setup()
