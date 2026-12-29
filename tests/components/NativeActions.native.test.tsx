import './nativeMenuContracts'
import './nativePresentationContracts'
import { getNativeCapabilities } from 'thestralui/styling'
import { expect, test } from 'vitest'

test('the action hosts are mounted against iOS compatibility mode', () => {
  expect(getNativeCapabilities()).toMatchObject({
    platform: 'ios',
    version: 26,
    liquidGlassActive: false,
  })
})
