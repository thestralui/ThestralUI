import { checkedRuntime } from '@thestralui/ui/runtime/runtime'
import * as Drawn from '@thestralui/ui/components/actions/button/same-style-button.native'

export * from '@thestralui/ui/components/actions/button/same-style-button.native'

/** Install the optional mobile renderers for the adaptive glass entry. */
export function setupSameStyleGlass() {
  const systemUi = (checkedRuntime().systemUi ??= {})
  systemUi.sameStyleGlass = { ...Drawn, 'Glass.Group': Drawn.Glass.Group }
}
