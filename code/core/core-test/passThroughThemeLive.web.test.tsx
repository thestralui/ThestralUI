// a passThrough <Theme> (Dialog renders one while adapted to a Sheet) must keep
// following its parent. before this was fixed it froze on its first state, so a
// live light -> dark switch left everything below it reading 'light', and the
// adapted sheet content re-established that stale name inside the portal.
process.env.THESTRALUI_TARGET = 'web'

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  ThestralUIProvider,
  Theme,
  createThestralUI,
  useThemeName,
} from '@thestralui/core'
import { act, render } from '@testing-library/react'
import { useLayoutEffect, useState } from 'react'
import { describe, expect, test } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig())

// mirrors Dialog's PassthroughTheme while adapted
function PassthroughTheme({ children }: { children: any }) {
  const themeName = useThemeName()
  return (
    <Theme passThrough name={themeName} forceClassName>
      {children}
    </Theme>
  )
}

function NameReader() {
  return <span data-testid="name">{useThemeName()}</span>
}

describe('passThrough Theme follows a live scheme switch', () => {
  test('descendants of a passThrough Theme see the new scheme', () => {
    let setScheme: (n: 'light' | 'dark') => void = () => {}

    function App() {
      const [scheme, set] = useState<'light' | 'dark'>('light')
      useLayoutEffect(() => {
        setScheme = set
      }, [])
      return (
        <Theme name={scheme}>
          <PassthroughTheme>
            <NameReader />
          </PassthroughTheme>
        </Theme>
      )
    }

    const { getByTestId } = render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <App />
      </ThestralUIProvider>
    )
    expect(getByTestId('name').textContent).toBe('light')

    act(() => setScheme('dark'))
    expect(getByTestId('name').textContent).toBe('dark')

    act(() => setScheme('light'))
    expect(getByTestId('name').textContent).toBe('light')
  })
})
