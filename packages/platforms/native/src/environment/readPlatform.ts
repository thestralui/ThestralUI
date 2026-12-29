import { Platform } from 'react-native'

export function readPlatform(): {
  platform: 'ios' | 'android'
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
