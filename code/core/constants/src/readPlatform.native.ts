import { Platform } from 'react-native'
import type { ControlPlatform } from './controlCapabilities'

export function readPlatform(): {
  platform: ControlPlatform
  version: number | string
  isPad?: boolean
} {
  const os = Platform?.OS
  return {
    platform:
      os === 'android' || process.env.TEST_NATIVE_PLATFORM === 'android'
        ? 'android'
        : 'ios',
    version: Platform?.Version ?? 0,
    isPad: os === 'ios' ? Platform.isPad : undefined,
  }
}
