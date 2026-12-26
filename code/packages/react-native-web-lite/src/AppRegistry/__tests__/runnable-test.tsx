import { expect, test, vi } from 'vitest'
import { AppRegistry } from '..'

test('registered runnables receive the application parameters and return their result', () => {
  const params = { initialProps: { id: 'example' } }
  const result = {}
  const run = vi.fn(() => result)
  AppRegistry.registerConfig([{ appKey: 'custom', run }])
  expect(AppRegistry.runApplication('custom', params)).toBe(result)
  expect(run).toHaveBeenCalledWith(params)
  expect(run.mock.contexts[0]).toHaveProperty('run')
  expect(() => AppRegistry.getApplication('custom')).toThrow('has not been registered')
})
