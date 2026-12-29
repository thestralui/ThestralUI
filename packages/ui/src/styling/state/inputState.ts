import { isServer, isWeb } from '../../runtime/environment'
import { runtimeState } from '../../runtime/runtime'
import type {
  ThestralUIComponentState,
  ThestralUIComponentStateRef,
} from '../types/types'
import { subscribeInput } from '../../runtime/ports/inputEvents'
type SetState = React.Dispatch<React.SetStateAction<ThestralUIComponentState>>

function createInput() {
  return {
    release: undefined as undefined | (() => void),
    touch: false,
    keyboard: false,
    presses: new Map<SetState, ThestralUIComponentStateRef>(),
  }
}

export function inputState() {
  return ((runtimeState().input ??= {}).web ??= createInput()) as ReturnType<
    typeof createInput
  >
}

export function attachInput() {
  if (!isWeb || isServer) return
  const state = inputState()
  if (state.release) return
  state.release = subscribeInput(
    (event) => {
      const touch = event.type !== 'mouseup'
      state.presses.forEach((owner, setState) => {
        const press = owner.webPress
        press?.cancel?.(event)
        if (press?.active) return
        state.presses.delete(setState)
        setState((previous) =>
          previous.press || previous.pressIn || (touch && previous.hover)
            ? {
                ...previous,
                press: false,
                pressIn: false,
                hover: touch ? false : previous.hover,
              }
            : previous
        )
      })
    },
    (type) => {
      if (type === 'touchstart') state.touch = true
      else {
        state.keyboard = type === 'keydown'
        if (type === 'mousemove') state.touch = false
      }
    }
  )
}
