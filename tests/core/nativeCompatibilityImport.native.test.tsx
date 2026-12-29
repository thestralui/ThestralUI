// The shared renderer performs its own setup before the compatibility
// entry is loaded. Only count platform lookups made by this entry.
import 'thestralui/styling'
import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

test('importing a mobile compatibility utility does not initialize any native controls', async () => {
  const reads = new Set<string>()
  const native = await import('react-native')
  const controls = [
    'Pressable',
    'ScrollView',
    'TextInput',
    'Image',
    'Switch',
    'ActivityIndicator',
  ]
  const getSize = vi.fn()
  const image = Object.assign(() => null, { getSize })
  vi.resetModules()
  vi.doMock('react-native', () => {
    const module = { ...native }
    for (const key of controls) {
      Object.defineProperty(module, key, {
        enumerable: true,
        get() {
          reads.add(key)
          return key === 'Image' ? image : native.Pressable
        },
      })
    }
    return module
  })
  let tree: ReactTestRenderer | undefined
  try {
    const compat = await import('thestralui/react-native-web')
    expect(compat.Platform).toBe(native.Platform)
    expect([...reads]).toEqual([])
    const Photo = compat.Image
    // The test compiler sees the browser declaration. Check the mobile
    // static on the export that the native resolver actually returned.
    if (!('getSize' in Photo)) throw new Error('The mobile Image must expose getSize')
    expect(Photo.getSize).toBe(getSize)
    expect([...reads]).toEqual(['Image'])
    await act(async () => {
      tree = create(createElement(Photo))
    })
    expect(tree!.root.findByType(image).type).toBe(image)
    expect([...reads]).toEqual(['Image'])
  } finally {
    await act(async () => tree?.unmount())
    vi.doUnmock('react-native')
  }
})
