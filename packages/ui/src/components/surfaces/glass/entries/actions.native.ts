'use client'

import { adaptive, type Adaptive } from './adaptive.native'
import * as System from '../system-actions'
export * from '../system-actions'

export const GlassButton: typeof System.GlassButton = /* @__PURE__ */ adaptive(
  'GlassButton',
  System.GlassButton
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
