import type { Rect } from '@thestralui/contracts/overlay/positioning'

export let nativeTabBounds: (tab: unknown, list: unknown) => Readonly<Rect> | undefined

export function bindTabBounds(host: { nativeTabBounds: typeof nativeTabBounds }) {
  ;({ nativeTabBounds } = host)
}
