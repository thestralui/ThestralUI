import { createBadgeDecorator } from '../../../runtime/ports/badge'

// Metro follows lazy require calls. Keep the loader behind the opt-in setup entry.
export let decorateBadge: ReturnType<typeof createBadgeDecorator> | undefined

export function registerSwiftUI(load: Parameters<typeof createBadgeDecorator>[0]) {
  decorateBadge = createBadgeDecorator(load)
}
