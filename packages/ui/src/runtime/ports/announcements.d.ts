import type { Announcements } from '../../../../contracts/src/device/announcements'

export function announce(
  reader: Partial<Announcements> | undefined,
  message: string,
  queue?: boolean
): void
