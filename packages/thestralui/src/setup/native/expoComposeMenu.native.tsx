import { composeMenu, type ComposeMenuFactory } from './composeMenu.native'
import { PressBoundary } from './PressBoundary'

export const createComposeMenu: ComposeMenuFactory = (...args) =>
  composeMenu(PressBoundary, ...args)
