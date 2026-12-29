import { showIndicator } from './indicator'
import { nativeControlFailure } from '@thestralui/constants'
import { getBurnt } from '@thestralui/native'
import type { CreateNativeToastsFn } from './types'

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
