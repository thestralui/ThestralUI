import { getBurnt } from '@thestralui/native'
import type { CreateNativeToastsFn } from './types'

export const createNativeToast: CreateNativeToastsFn = (
  title,
  { message, duration, burntOptions }
) => {
  const burnt = getBurnt()
  if (!burnt.isEnabled) {
    console.warn(
      `Warning: Must call import '@thestralui/native/setup-burnt' at your app entry point to use native toasts`
    )
    return false
  }

  burnt.state.toast!({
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
