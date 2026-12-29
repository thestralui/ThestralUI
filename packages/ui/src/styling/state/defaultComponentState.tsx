import type { ThestralUIComponentState } from '../types/types'

export const defaultComponentState: ThestralUIComponentState = {
  hover: false,
  press: false,
  pressIn: false,
  focus: false,
  focusVisible: false,
  focusWithin: false,
  unmounted: true,
  disabled: false,
}

export const defaultComponentStateMounted: ThestralUIComponentState = {
  ...defaultComponentState,
  unmounted: false,
}
