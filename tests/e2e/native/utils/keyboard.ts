import { afterAll, beforeAll } from '@jest/globals'
import { device } from 'detox'
import { keyboardShown } from '../native-cross-platform/interaction'
import { runAdb } from './detox'

// A hardware keyboard on the host must not suppress the Android IME.
export function useSoftwareKeyboard() {
  const imeSetting = 'show_ime_with_hard_keyboard'
  let originalImeSetting: string | undefined

  beforeAll(() => {
    if (device.getPlatform() === 'android') {
      originalImeSetting = runAdb('shell', 'settings', 'get', 'secure', imeSetting).trim()
      runAdb('shell', 'settings', 'put', 'secure', imeSetting, '1')
    }
  })

  afterAll(() => {
    if (originalImeSetting === 'null') {
      runAdb('shell', 'settings', 'delete', 'secure', imeSetting)
    } else if (originalImeSetting !== undefined) {
      runAdb('shell', 'settings', 'put', 'secure', imeSetting, originalImeSetting)
    }
  })
}

export function androidKeyboardVisible() {
  return keyboardShown(runAdb('shell', 'dumpsys', 'input_method'))
}

export function checkAndroidKeyboard(visible: boolean) {
  if (device.getPlatform() === 'android' && androidKeyboardVisible() !== visible) {
    throw new Error(visible ? 'The keyboard did not open' : 'The keyboard did not close')
  }
}
