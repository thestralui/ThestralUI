import type { Rect } from '@thestralui/contracts/overlay/positioning'

export let restoreTabFocus: (host: unknown) => (id: string) => void

export let observeTabLayout: (
  host: unknown,
  subscribed: boolean,
  emit: (layout: Readonly<Rect>) => void
) => (() => void) | undefined

export function bindTabLayout(host: {
  restoreTabFocus: typeof restoreTabFocus
  observeTabLayout: typeof observeTabLayout
}) {
  ;({ restoreTabFocus, observeTabLayout } = host)
}
