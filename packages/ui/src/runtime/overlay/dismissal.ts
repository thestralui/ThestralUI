import type { Layers } from '@thestralui/contracts/overlay/layers'

export let nextDismissalOrder: Layers['nextDismissalOrder']

export let registerDismissal: Layers['registerDismissal']

export let ownsDismissal: Layers['ownsDismissal']

export function bindRuntimeOverlayDismissal(host: {
  nextDismissalOrder: typeof nextDismissalOrder
  registerDismissal: typeof registerDismissal
  ownsDismissal: typeof ownsDismissal
}) {
  ;({ nextDismissalOrder, registerDismissal, ownsDismissal } = host)
}

export let subscribeBack: (listener: () => boolean) => (() => void) | undefined

export function bindBackHandler(subscribe: typeof subscribeBack) {
  subscribeBack = subscribe
}
