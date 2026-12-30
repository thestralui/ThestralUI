import type { Focus } from '@thestralui/contracts/overlay/focus'

export let registerFocusable: Focus['registerFocusable']

export let focusFocusable: Focus['focusFocusable']

export function bindRuntimeOverlayRegistry(host: {
  registerFocusable: typeof registerFocusable
  focusFocusable: typeof focusFocusable
}) {
  ;({ registerFocusable, focusFocusable } = host)
}
