'use client'

import { withStaticProperties } from '../../../../styling/withStaticProperties'
import { adaptive, type Adaptive } from './adaptive.native'
import * as System from './system.native'
import { GlassBackdrop as SystemBackdrop } from '../glass-backdrop.native'

export { isSystemGlassPlatform } from './system.native'
export {
  ActionPresentationProvider,
  ContextMenu,
  EditMenu,
  GlassButton,
  PopUpButton,
  PullDownButton,
  useActionPresentation,
} from './actions.native'
export type {
  GlassExtraProps,
  GlassGroupExtraProps,
  GlassGroupProps,
  GlassProps,
  GlassButtonProps,
} from '../glass.types'

export const Glass: typeof System.Glass = /* @__PURE__ */ withStaticProperties(
  adaptive('Glass', System.Glass),
  { Group: adaptive('Glass.Group', System.Glass.Group) }
)
export const GlassBackdrop: Adaptive<typeof SystemBackdrop> =
  /* @__PURE__ */ adaptive('GlassBackdrop', SystemBackdrop)
export const PageIndicator: Adaptive<typeof System.PageIndicator> =
  /* @__PURE__ */ adaptive('PageIndicator', System.PageIndicator)
export const Map: Adaptive<typeof System.Map> = /* @__PURE__ */ adaptive(
  'Map',
  System.Map
)
