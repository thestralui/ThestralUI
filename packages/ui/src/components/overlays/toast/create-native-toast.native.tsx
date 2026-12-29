import { showIndicator } from '../../../runtime/ports/indicator'
import { nativeControlFailure } from '../../../runtime/ports/control-mode'
import { getBurnt } from '../../../styling/ports/native-controls'
import type { CreateNativeToastsFn } from './toast.types'

export const createNativeToast: CreateNativeToastsFn = (title, options) => {
  const burnt = getBurnt()
  if (!burnt.isEnabled || !burnt.state.toast) {
    nativeControlFailure(
      'Toast',
      "Missing native module Burnt. Import '@thestralui/native/setup-burnt' and rebuild the app."
    )
    return false
  }

  return showIndicator((request) => burnt.state.toast!(request), title, options)
}

export async function requestNotificationPermission(): Promise<null> {
  return null
}
