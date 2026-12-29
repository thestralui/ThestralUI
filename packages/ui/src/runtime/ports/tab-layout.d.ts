import type { Rect } from '../../../../contracts/src/overlay/positioning'

export function restoreTabFocus(host: unknown): (id: string) => void
export function observeTabLayout(
  host: unknown,
  subscribed: boolean,
  emit: (layout: Readonly<Rect>) => void
): (() => void) | undefined
