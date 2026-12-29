import { getBrowserWindow } from './browserMedia'
export function appleKeyboard() {
  const browser = getBrowserWindow()?.navigator as
    | (Navigator & { userAgentData?: { platform?: string } })
    | undefined
  if (!browser) return false
  return /mac|iphone|ipad|ipod|ios/i.test(
    browser.userAgentData?.platform || browser.platform
  )
}
