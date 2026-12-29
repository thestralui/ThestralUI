import { createStyledContext } from '../../../styling/createStyledContext'

type SwitchStyleProps = {
  active?: boolean
  disabled?: boolean
  frameWidth?: number
  size?: string | number | boolean
}

// The thumb reads the resolved direction, but only dir is a public direction prop.
export const SwitchStyledContext = createStyledContext<
  SwitchStyleProps & { rtl?: boolean },
  keyof SwitchStyleProps
>(
  {
    active: false,
    disabled: false,
    frameWidth: undefined,
    rtl: false,
    size: undefined,
  },
  { keys: ['active', 'disabled', 'frameWidth', 'size'] }
)
