import type { Links } from '@thestralui/contracts/device/links'

export function openLink(links: Links, url: string, failed?: () => void) {
  const request = links.openURL(url)
  return failed ? request.catch(failed) : request
}
