import './nativeMenuContracts'
import './nativePresentationContracts'
import { getNativeCapabilities } from 'thestralui/styling'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  const registry = (globalThis as any).expo.modules
  vi.stubGlobal('expo', {
    modules: { ...registry, ThestralGlass: { liquidGlassActive: true } },
  })
})

test('the action hosts are mounted against iOS with Liquid Glass enabled', () => {
  expect(getNativeCapabilities()).toMatchObject({
    platform: 'ios',
    version: 26,
    liquidGlassActive: true,
  })
})
