import {
  composeMenu,
  type ComposeMenuFactory,
} from '@thestralui/expo-ui/compose-menu.native'
import { PressBoundary } from './PressBoundary'

export const createComposeMenu: ComposeMenuFactory = (...args) =>
  composeMenu(PressBoundary, ...args)
