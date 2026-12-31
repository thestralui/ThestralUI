import './nativeMenuContracts'
import './nativePresentationContracts'
import { getNativeCapabilities } from 'thestralui/styling'
import { afterAll, expect, test, vi } from 'vitest'

// The shared contracts temporarily replace Expo and restore it between cases.
const restoreRegistry = vi.hoisted(() => {
  const expo = (globalThis as any).expo
  const registry = expo.modules
  expo.modules = { ...registry, ThestralGlass: { liquidGlassActive: true } }
  return () => {
    expo.modules = registry
  }
})
afterAll(restoreRegistry)

test('the action hosts are mounted against iOS with Liquid Glass enabled', () => {
  expect(getNativeCapabilities()).toMatchObject({
    platform: 'ios',
    version: 26,
    liquidGlassActive: true,
  })
})
