process.env.THESTRALUI_TARGET = 'web'

import { useLayoutEffect } from 'react'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { render } from '@testing-library/react'
import { describe, expect, test } from 'vitest'

import {
  ThestralUIProvider,
  View,
  createThestralUI,
  useThemeName,
} from '@thestralui/core'

/**
 * Regression for GitHub issue #3764.
 *
 * `ThestralUIProvider` falls back to `Object.keys(config.themes)[0]` when no
 * `defaultTheme` is passed, so the runtime themes object has to keep the order the
 * config declared. `getThemesDeduped` used to sort theme names alphabetically for
 * deterministic CSS output, which put `dark` ahead of `light` and silently made
 * dark the default for every app that doesn't pass `defaultTheme`.
 */

describe('default theme order', () => {
  test('runtime themes keep config declaration order', () => {
    const raw = getDefaultThestralUIConfig()
    const rawFirst = Object.keys(raw.themes)[0]
    expect(rawFirst).toBe('light')

    const conf = createThestralUI(raw)
    expect(Object.keys(conf.themes)[0]).toBe(rawFirst)
  })

  test('a provider with no defaultTheme uses the first declared theme', () => {
    const conf = createThestralUI(getDefaultThestralUIConfig())
    let seen: string | undefined

    function Probe() {
      const observedSeen = useThemeName()
      useLayoutEffect(() => {
        seen = observedSeen
      })
      return <View />
    }

    render(
      <ThestralUIProvider config={conf}>
        <Probe />
      </ThestralUIProvider>
    )

    expect(seen).toBe('light')
  })

  test('an explicit defaultTheme still wins', () => {
    const conf = createThestralUI(getDefaultThestralUIConfig())
    let seen: string | undefined

    function Probe() {
      const observedSeen = useThemeName()
      useLayoutEffect(() => {
        seen = observedSeen
      })
      return <View />
    }

    render(
      <ThestralUIProvider config={conf} defaultTheme="dark">
        <Probe />
      </ThestralUIProvider>
    )

    expect(seen).toBe('dark')
  })
})
