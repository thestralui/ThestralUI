import { GlassButton, usesUIKitButton } from '../../actions/button/glass-button'
import { createMenuButtons } from './menu-button-parts'
export type {
  PullDownButtonProps,
  PopUpOption,
  PopUpButtonProps,
} from './menu-button-parts'
export const { PullDownButton, PopUpButton } = createMenuButtons(
  GlassButton,
  usesUIKitButton
)
