import { act, render } from '@testing-library/react'
import { setImmediate } from 'node:timers/promises'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { expect, test, vi } from 'vitest'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'

test('the last accessible layout subscriber releases its resize observer and rem probe', async () => {
  setFlagsFromString('--expose-gc')
  const collect = runInNewContext('gc') as () => void
  const observed: WeakRef<object>[] = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor() {
        observed.push(new WeakRef(this))
      }
      observe(target: Element) {
        if (target !== document.documentElement) observed.push(new WeakRef(target))
      }
      disconnect() {}
    }
  )
  const config = createThestralUI(getDefaultThestralUIConfig('web'))
  try {
    for (let i = 0; i < 3; i++) {
      const page = render(
        <ThestralUIProvider config={config} defaultTheme="light">
          {null}
        </ThestralUIProvider>
      )
      await act(async () => {})
      page.unmount()
    }
    expect(observed).toHaveLength(6)
    await setImmediate()
    collect()
    expect(observed.filter((reference) => reference.deref())).toHaveLength(0)
  } finally {
    vi.unstubAllGlobals()
  }
})
