import { useNativeHost } from '../ports/control-labels'
import type { Focus } from '@thestralui/contracts/overlay/focus'

export let registerFocusable: Focus['registerFocusable']

export let focusFocusable: Focus['focusFocusable']

export function bindRuntimeOverlayRegistry(host: {
  registerFocusable: typeof registerFocusable
  focusFocusable: typeof focusFocusable
}) {
  ;({ registerFocusable, focusFocusable } = host)
}

function useNativeRegisterFocusable() {
  return useNativeHost().focus.registerFocusable
}

export const useRegisterFocusable =
  process.env.THESTRALUI_TARGET === 'native'
    ? useNativeRegisterFocusable
    : () => registerFocusable

function useNativeFocusFocusable() {
  return useNativeHost().focus.focusFocusable
}

export const useFocusFocusable =
  process.env.THESTRALUI_TARGET === 'native'
    ? useNativeFocusFocusable
    : () => focusFocusable
