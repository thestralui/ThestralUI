import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { render } from '@testing-library/react'
import { ThestralUIProvider, View, createThestralUI } from 'thestralui'
import { afterEach, expect, test } from 'vitest'

const env = process.env.NODE_ENV
afterEach(() => {
  process.env.NODE_ENV = env
})

test('debug="profile" renders in development when no profiling timer is installed', () => {
  process.env.NODE_ENV = 'development'
  expect((globalThis as any).time).toBeUndefined()
  const config = createThestralUI(getDefaultThestralUIConfig())
  const runtime = (globalThis as Record<symbol, { profile?: unknown }>)[
    Symbol.for('thestralui.runtime')
  ]
  expect(runtime.profile).toBeUndefined()
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <View debug="profile" testID="profiled" width={2} />
    </ThestralUIProvider>
  )
  expect(view.getByTestId('profiled')).toBeTruthy()
})
