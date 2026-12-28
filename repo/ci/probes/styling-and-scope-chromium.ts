import { chromium } from '@playwright/test'

export function launchChromium() {
  // Seatbelt denies Chromium's Mach rendezvous port for renderer subprocesses.
  const args =
    process.platform === 'darwin' && process.env.PLAYWRIGHT_SINGLE_PROCESS === '1'
      ? ['--single-process', '--in-process-gpu']
      : []
  return chromium.launch({ headless: true, args })
}
