import type { Announcements } from '@thestralui/contracts/device/announcements'

/** Android live regions announce subsequent changes themselves. */
export function announce(
  reader: Partial<Announcements> | undefined,
  message: string,
  queue?: boolean
) {
  if (queue === undefined) reader?.announceForAccessibility?.(message)
  else reader?.announceForAccessibilityWithOptions?.(message, { queue })
}
