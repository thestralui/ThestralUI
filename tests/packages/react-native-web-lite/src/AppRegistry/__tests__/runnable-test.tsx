import { AppRegistry } from '@thestralui/web/rendering/AppRegistry/index'

declare const expect: typeof import('@jest/globals').expect
declare const test: typeof import('@jest/globals').test

test('registered runnables receive the application parameters and return their result', () => {
  const params = { initialProps: { id: 'example' } }
  const result = {}
  const calls: unknown[] = []
  function run(this: unknown, parameters: object) {
    expect(this).toHaveProperty('run')
    calls.push(parameters)
    return result
  }
  AppRegistry.registerConfig([{ appKey: 'custom', run }])
  expect(AppRegistry.runApplication('custom', params)).toBe(result)
  expect(calls).toEqual([params])
  expect(() => AppRegistry.getApplication('custom')).toThrow('has not been registered')
})
