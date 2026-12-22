import { nativeControlFailure } from '@thestralui/constants'
import { getBurnt } from '@thestralui/native'
import type { CreateNativeToastsFn } from './types'

export const createNativeToast: CreateNativeToastsFn = (
  title,
  { message, duration, burntOptions }
) => {
  const burnt = getBurnt()
  if (!burnt.isEnabled || !burnt.state.toast) {
    nativeControlFailure(
      'Toast',
      "Missing native module Burnt. Import '@thestralui/native/setup-burnt' and rebuild the app."
    )
    return false
  }

  burnt.state.toast({
    title,
    message,
    duration: duration ? duration / 1000 : undefined,
    ...burntOptions,
  })
  return true
}

export async function requestNotificationPermission(): Promise<null> {
  return null
}
