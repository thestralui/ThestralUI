import { createElement, type ComponentType } from 'react'
import { currentRuntime } from '../../../../runtime/runtime'
import type { NativeValue } from '@thestralui/core/controls/platform'
import { shouldRenderNativePlatform } from '../../../../runtime/ports/control-mode'
import type * as Drawn from '../../../actions/button/same-style-button.native'

type Override = { native?: NativeValue<'mobile' | 'ios' | 'android'> }
export type Adaptive<C extends ComponentType<any>> = C &
  React.FC<React.ComponentProps<C> & Override>
type Family = Omit<typeof Drawn, 'useActionPresentation'> & {
  'Glass.Group': typeof Drawn.Glass.Group
}

// Never import the drawn implementation here. Metro includes even a conditional
// require in the application bundle. Registration lives in the opt-in entry.
export function adaptive<C extends ComponentType<any>>(
  name: keyof Family,
  SystemComponent: C
): Adaptive<C> {
  function Control({ native, ...props }: Override) {
    let Component: ComponentType<any> = SystemComponent
    if (!shouldRenderNativePlatform(native, true)) {
      const family = currentRuntime()?.systemUi?.sameStyleGlass as Family | undefined
      if (!family)
        throw new Error(
          `[ThestralUI] ${name} needs the same-style glass components. Call setupSameStyleGlass() from 'thestralui/glass/same-style' in your app setup.`
        )
      Component = family[name]
    }
    return createElement(Component, props)
  }
  // Keep styled(), trigger recognition and refs working across both designs.
  return Object.assign(Control, SystemComponent, {
    displayName: name,
    adaptiveGlass: true,
  }) as Adaptive<C>
}
