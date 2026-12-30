'use client'

import { createElement, type ComponentType } from 'react'
import { currentRuntime } from '../../../../runtime/runtime'
import type { NativeValue } from '@thestralui/core/controls/platform'
import { shouldRenderNativePlatform } from '../../../../runtime/ports/control-mode'
import * as System from './system.native'
import { GlassBackdrop as SystemBackdrop } from '../glass-backdrop.native'
import type * as Drawn from '../../../actions/button/same-style-button.native'

export { isSystemGlassPlatform } from '../../../../hooks/native-appearance'
export { useActionPresentation } from '../system-actions'
export type {
  GlassExtraProps,
  GlassGroupExtraProps,
  GlassGroupProps,
  GlassProps,
  GlassButtonProps,
} from '../glass.types'

type Override = { native?: NativeValue<'mobile' | 'ios' | 'android'> }
type Adaptive<C extends ComponentType<any>> = C &
  React.FC<React.ComponentProps<C> & Override>
type Family = Omit<typeof Drawn, 'useActionPresentation'> & {
  'Glass.Group': typeof Drawn.Glass.Group
}

// Never import the drawn implementation here. Metro includes even a conditional
// require in the application bundle. Registration lives in the opt-in entry.
function adaptive<C extends ComponentType<any>>(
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

export const Glass: typeof System.Glass = /* @__PURE__ */ Object.assign(
  adaptive('Glass', System.Glass),
  { Group: adaptive('Glass.Group', System.Glass.Group) }
)
export const GlassButton: typeof System.GlassButton = /* @__PURE__ */ adaptive(
  'GlassButton',
  System.GlassButton
)
export const GlassBackdrop: Adaptive<typeof SystemBackdrop> =
  /* @__PURE__ */ adaptive('GlassBackdrop', SystemBackdrop)
export const PageIndicator: Adaptive<typeof System.PageIndicator> =
  /* @__PURE__ */ adaptive('PageIndicator', System.PageIndicator)
export const Map: Adaptive<typeof System.Map> = /* @__PURE__ */ adaptive(
  'Map',
  System.Map
)
export const PullDownButton: Adaptive<typeof System.PullDownButton> =
  /* @__PURE__ */ adaptive('PullDownButton', System.PullDownButton)
export const PopUpButton: Adaptive<typeof System.PopUpButton> = /* @__PURE__ */ adaptive(
  'PopUpButton',
  System.PopUpButton
)
export const ContextMenu: Adaptive<typeof System.ContextMenu> = /* @__PURE__ */ adaptive(
  'ContextMenu',
  System.ContextMenu
)
export const EditMenu: Adaptive<typeof System.EditMenu> = /* @__PURE__ */ adaptive(
  'EditMenu',
  System.EditMenu
)
export const ActionPresentationProvider: Adaptive<
  typeof System.ActionPresentationProvider
> = /* @__PURE__ */ adaptive(
  'ActionPresentationProvider',
  System.ActionPresentationProvider
)
