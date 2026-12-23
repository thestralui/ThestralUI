/**
 * Setup burnt for ThestralUI native toasts.
 *
 * Simply import this module at the top of your app entry point:
 *
 * @example
 * ```tsx
 * import '@thestralui/native/setup-burnt'
 * ```
 *
 * This automatically detects and configures burnt for use with
 * native Toast functionality.
 */

import { getBurnt } from './burntState'

function setup(): void {
  const g = globalThis as any
  if (g.__thestralui_native_burnt_setup) return
  g.__thestralui_native_burnt_setup = true

  let peer: typeof import('burnt') | null | undefined
  function load() {
    if (peer !== undefined) return peer
    try {
      peer = require('burnt')
    } catch {
      peer = null
    }
    return peer
  }

  getBurnt().set({
    get enabled() {
      return !!load()
    },
    get toast() {
      return load()?.toast ?? null
    },
    get dismissAllAlerts() {
      return load()?.dismissAllAlerts ?? null
    },
  })
}

setup()
