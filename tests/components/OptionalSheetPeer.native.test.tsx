import { Module } from 'node:module'
import { expect, test, vi } from 'vitest'

vi.mock('react-native-safe-area-context', () => {
  throw new Error('Missing safe-area peer')
})

test(
  'the native UI barrel loads without the optional safe-area peer',
  { timeout: 30000 },
  async () => {
    const original = Module.prototype.require
    const lookup = vi.spyOn(Module.prototype, 'require').mockImplementation(function (
      this: NodeJS.Module,
      name: string
    ) {
      if (name === 'react-native-safe-area-context')
        throw new Error('Missing safe-area peer')
      return original.call(this, name)
    })
    try {
      expect((await import('thestralui/unstyled')).View).toBeDefined()
    } finally {
      lookup.mockRestore()
    }
  }
)
