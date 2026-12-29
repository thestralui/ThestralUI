import { expect, test, vi } from 'vitest'
import { Platform } from 'react-native'

test('the compatibility entry loads without a DOM window or browser event API', async () => {
  vi.stubGlobal('window', {})
  try {
    await expect(import('@thestralui/react-native-web')).resolves.toHaveProperty(
      'Dimensions'
    )
  } finally {
    vi.unstubAllGlobals()
  }
})

test('native platform selection uses the operating system provided by the host', async () => {
  const compat = await import('@thestralui/react-native-web')
  expect(compat.Platform).toBe(Platform)
})
