import type { Links } from '@thestralui/contracts/device/links'

export let openLink: (links: Links, url: string, failed?: () => void) => Promise<void>

export function bindLinks(host: { openLink: typeof openLink }) {
  ;({ openLink } = host)
}
