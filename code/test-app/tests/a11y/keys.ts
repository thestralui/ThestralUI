import type { Page } from '@playwright/test'

/**
 * WebKit on macOS moves Tab focus only between text fields and links unless the
 * "Press Tab to highlight each item" setting is on; Option+Tab reaches every
 * control, as it does for Safari users with the default setting.
 */
export function tabStopKey(page: Page, key: string) {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  return webkit && process.platform === 'darwin' ? key.replace(/\bTab$/, 'Alt+Tab') : key
}
