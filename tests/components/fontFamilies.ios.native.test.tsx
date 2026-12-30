import { vi } from 'vitest'
import { testNativeFontFamilies } from './nativeFontFamilyCases'

vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios')
  require('react-native').Platform.OS = 'ios'
})

testNativeFontFamilies('System')
