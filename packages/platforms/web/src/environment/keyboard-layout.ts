export function appleKeyboard() {
  if (typeof navigator === 'undefined') return false
  const browser = navigator as Navigator & { userAgentData?: { platform?: string } }
  return /mac|iphone|ipad|ipod|ios/i.test(
    browser.userAgentData?.platform || browser.platform
  )
}
