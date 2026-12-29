import { ThestralUIProvider as renderer } from './component-host'

// Match the inline advances of the system type used for breadcrumb labels.
// Apple's optical sizes narrow the ellipsis. Gecko's Linux punctuation
// fallback has a wider chevron than the standard one-third-em advance.
const standard = { separator: '0.334em', overflow: '1em' }
const apple = { separator: 'calc(0.364em + 1px)', overflow: '0.771em' }
const linuxGecko = { ...standard, separator: '0.3828em' }

export function systemAdvances(hydrated: boolean) {
  const browser = hydrated ? renderer.view()?.navigator : undefined
  if (!browser) return standard
  if (/Mac|iPhone|iPad|iPod/.test(browser.platform)) return apple
  if (/Linux/.test(browser.platform) && browser.userAgent.includes('Firefox/')) {
    return linuxGecko
  }
  return standard
}
