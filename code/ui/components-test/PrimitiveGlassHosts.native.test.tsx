import './primitiveHostContracts'
import { getNativeCapabilities } from '@thestralui/constants'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  const registry = (globalThis as any).expo.modules
  vi.stubGlobal('expo', {
    modules: { ...registry, ThestralGlass: { liquidGlassActive: true } },
  })
})

test('the native primitive contracts ran in the Liquid Glass startup configuration', () => {
  expect(getNativeCapabilities()).toMatchObject({
    platform: 'ios',
    version: 26,
    liquidGlassActive: true,
  })
})
