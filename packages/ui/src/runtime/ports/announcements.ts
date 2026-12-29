import type { Announcements } from '@thestralui/contracts/device/announcements'

export let announce: (
  reader: Partial<Announcements> | undefined,
  message: string,
  queue?: boolean
) => void

export function bindAnnouncements(host: { announce: typeof announce }) {
  ;({ announce } = host)
}
