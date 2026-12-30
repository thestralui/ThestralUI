import { vi } from 'vitest'
import { testNativeFontFamilies } from './nativeFontFamilyCases'

vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', 'android')
  require('react-native').Platform.OS = 'android'
})

testNativeFontFamilies('sans-serif')
