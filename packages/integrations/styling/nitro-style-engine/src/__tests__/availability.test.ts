import { execFileSync } from 'node:child_process'
import Module from 'node:module'
import { expect, test, vi } from 'vitest'

vi.mock('react-native', () => ({ processColor: vi.fn() }))
vi.mock('react-native/Libraries/Components/View/ReactNativeStyleAttributes', () => ({
  default: {},
}))

test.each([true, false])(
  'registry availability follows the linked Nitro binary (%s)',
  async (present) => {
    vi.resetModules()
    const warn = vi.spyOn(console, 'warn')
    const error = vi.spyOn(console, 'error')
    let loads = 0
    const createHybridObject = vi.fn(() => ({}))
    const requireModule = Module.prototype.require
    Module.prototype.require = function (id) {
      if (id === 'react-native-nitro-modules') {
        loads++
        if (!present) throw new Error('Native NitroModules is missing from this binary')
        return { NitroModules: { createHybridObject } }
      }
      return requireModule.call(this, id)
    }
    try {
      const registry = await import('../index.native')
      expect(loads).toBe(0)
      expect(registry.isAvailable()).toBe(present)
      expect(registry.isAvailable()).toBe(present)
      expect(loads).toBe(1)
      if (present) expect(createHybridObject).toHaveBeenCalledWith('ThestralUIRegistry')
      else
        expect(registry.getStats()).toEqual({
          viewCount: 0,
          commitCount: 0,
          missCount: 0,
        })
      expect(warn).not.toHaveBeenCalled()
      expect(error).not.toHaveBeenCalled()
    } finally {
      Module.prototype.require = requireModule
      vi.restoreAllMocks()
    }
  }
)

test('the native compiler can evaluate the registry without loading native modules', () => {
  const output = execFileSync(
    process.execPath,
    [
      '--conditions=thestralui-compiler',
      '--conditions=react-native',
      '--input-type=module',
      '-e',
      "import { isAvailable } from '@thestralui/nitro-style-engine'; process.stdout.write(String(isAvailable()))",
    ],
    { encoding: 'utf8' }
  )
  expect(output).toBe('false')
})
