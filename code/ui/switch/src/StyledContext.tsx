import { createStyledContext } from '@thestralui/core'

export const SwitchStyledContext = createStyledContext<{
  active?: boolean
  disabled?: boolean
  frameWidth?: number
  rtl?: boolean
  size?: string | number | boolean
}>({
  active: false,
  disabled: false,
  frameWidth: undefined,
  rtl: false,
  size: undefined,
})
