import { createStyledContext } from '../../../styling/createStyledContext'

type CheckboxStyle = {
  active?: boolean
  disabled?: boolean
}

// The skin supplies the symbol for drawn fallbacks. Only state is a style key.
export const CheckboxStyledContext = createStyledContext<
  CheckboxStyle & { Indicator?: React.ComponentType<{ name: 'check' | 'minus' }> },
  keyof CheckboxStyle
>({ active: false, disabled: false }, { keys: ['active', 'disabled'] })
