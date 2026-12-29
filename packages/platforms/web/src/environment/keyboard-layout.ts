import { ThestralUIProvider as renderer } from './component-host'
export function appleKeyboard() {
  const browser = renderer.view()?.navigator as
    | (Navigator & { userAgentData?: { platform?: string } })
    | undefined
  if (!browser) return false
  return /mac|iphone|ipad|ipod|ios/i.test(
    browser.userAgentData?.platform || browser.platform
  )
}
