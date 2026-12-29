import type { Links } from '../../../../contracts/src/device/links'

export function openLink(links: Links, url: string, failed?: () => void): Promise<void>
