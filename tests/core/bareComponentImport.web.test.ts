import { expect, test, vi } from 'vitest'

// This file deliberately has no static UI imports. The test worker starts with
// the browser shims and React, before any application installs a runtime.
test('a bare component import and a user style declaration leave the host untouched', async () => {
  const key = Symbol.for('thestralui.runtime')
  expect(Object.hasOwn(globalThis, key)).toBe(false)
  vi.stubEnv('NODE_ENV', 'development')
  const listen = vi.spyOn(window, 'addEventListener')
  const subscribe = vi.spyOn(document, 'addEventListener')
  const media = vi.spyOn(window, 'matchMedia')
  const map = vi.fn((width: number) => ({ width }))
  const host = () => ({
    target: process.env.THESTRALUI_TARGET,
    warn: console.warn,
    head: document.head.innerHTML,
    globals: Reflect.ownKeys(globalThis),
    descriptors: [
      'React',
      '__DEV__',
      'matchMedia',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      key,
    ].map((name) => Object.getOwnPropertyDescriptor(globalThis, name)),
  })
  try {
    const before = host()
    const { Button } = await import('thestralui/button')
    expect(Button).toBeDefined()
    expect(host()).toEqual(before)
    const { styled } = await import('@thestralui/ui/styling/styled')
    styled.dynamic<number>(map)
    expect(host()).toEqual(before)
    expect(map).not.toHaveBeenCalled()
    expect(listen).not.toHaveBeenCalled()
    expect(subscribe).not.toHaveBeenCalled()
    expect(media).not.toHaveBeenCalled()
  } finally {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  }
})
