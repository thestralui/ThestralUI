process.env.THESTRALUI_TARGET = 'web'

import type { ComponentType } from 'react'
import type { VariableValIn } from '../web/src/types'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  createThestralUI,
  getThemeProviderChainSizes,
  ThestralUIProvider,
  Theme,
} from '@thestralui/core'
import {
  ThemeUpdate as ThemeUpdateHost,
  type ThemeUpdateProps,
} from '@thestralui/web/theme-update'
import { render } from '@testing-library/react'
import { StrictMode } from 'react'
import { createPortal } from 'react-dom'
import { describe, expect, test } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig())

// Register the inline keys for this configuration locally. Other fixtures mount
// different themes in the same TypeScript project.
const ThemeUpdate: ComponentType<
  ThemeUpdateProps & Partial<Record<keyof typeof conf.themes.light, VariableValIn>>
> = ThemeUpdateHost

// the portal-bridge chain (inlineThemeLayers + themeProviderParents) is keyed by
// a per-mount useId, so nothing ever reuses a retired entry: anything left in
// either map after unmount is retained for the life of the process.
const mountAndUnmount = (times: number, ui: () => any, strict = false) => {
  for (let i = 0; i < times; i++) {
    const rendered = render(strict ? <StrictMode>{ui()}</StrictMode> : ui())
    rendered.unmount()
  }
}

const ROUNDS = 25

describe('theme provider chain registry', () => {
  test('a plain <Theme> retains nothing after unmount', () => {
    const before = getThemeProviderChainSizes()
    mountAndUnmount(ROUNDS, () => (
      <ThestralUIProvider config={conf} defaultTheme="light">
        <Theme name="dark">
          <Theme name="blue">hi</Theme>
        </Theme>
      </ThestralUIProvider>
    ))
    expect(getThemeProviderChainSizes()).toEqual(before)
  })

  test('a <ThemeUpdate> retains nothing after unmount', () => {
    const before = getThemeProviderChainSizes()
    mountAndUnmount(ROUNDS, () => (
      <ThestralUIProvider config={conf} defaultTheme="light">
        <Theme name="dark">
          <ThemeUpdate background="#0b2545">hi</ThemeUpdate>
        </Theme>
      </ThestralUIProvider>
    ))
    expect(getThemeProviderChainSizes()).toEqual(before)
  })

  test('a portaled <Theme> subtree retains nothing after unmount', () => {
    const before = getThemeProviderChainSizes()
    mountAndUnmount(ROUNDS, () => (
      <ThestralUIProvider config={conf} defaultTheme="light">
        <Theme name="dark">
          <ThemeUpdate background="#0b2545">
            {createPortal(
              <Theme name="light">
                <ThemeUpdate background="#ffffff">portaled</ThemeUpdate>
              </Theme>,
              document.body
            )}
          </ThemeUpdate>
        </Theme>
      </ThestralUIProvider>
    ))
    expect(getThemeProviderChainSizes()).toEqual(before)
  })

  test('strict mode double-invocation retains nothing after unmount', () => {
    const before = getThemeProviderChainSizes()
    mountAndUnmount(
      ROUNDS,
      () => (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <Theme name="dark">
            <ThemeUpdate background="#0b2545">
              <Theme name="blue">hi</Theme>
            </ThemeUpdate>
          </Theme>
        </ThestralUIProvider>
      ),
      true
    )
    expect(getThemeProviderChainSizes()).toEqual(before)
  })
})
