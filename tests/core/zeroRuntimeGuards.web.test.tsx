process.env.THESTRALUI_TARGET = 'web'

import { describe, expect, test } from 'vitest'

import config from '@thestralui/test-config'
import { createComponent, createThestralUI } from 'thestralui/styling'

/**
 * The two zero-runtime guards.
 *
 * Compiler reference erasure is what removes these modules from a zero graph and
 * the bundle gate is what proves it; the guards are the loud secondary failure
 * for a reference that survived. Each case runs both halves, so the assertion
 * has an independent variable: with the literal absent the identical call has to
 * succeed, which is the only thing that makes the throwing half mean anything.
 */
function withRuntime<T>(value: string | undefined, run: () => T): T {
  const previous = process.env.THESTRALUI_RUNTIME
  if (value === undefined) delete process.env.THESTRALUI_RUNTIME
  else process.env.THESTRALUI_RUNTIME = value
  try {
    return run()
  } finally {
    if (previous === undefined) delete process.env.THESTRALUI_RUNTIME
    else process.env.THESTRALUI_RUNTIME = previous
  }
}

describe('zero-runtime guards', () => {
  test(`createComponent throws under the zero literal and builds without it`, () => {
    expect(() =>
      withRuntime('zero', () => createComponent({ acceptsClassName: true }))
    ).toThrow(/zero-runtime.*No ThestralUI component renderer ships in this mode/s)

    const component = withRuntime('full', () =>
      createComponent({ acceptsClassName: true })
    )
    expect(typeof component).toBe('object')
  })

  test(`createThestralUI throws under the zero literal and parses without it`, () => {
    expect(() =>
      withRuntime('zero', () => createThestralUI(config.getDefaultThestralUIConfig()))
    ).toThrow(/zero-runtime.*Config parsing and CSS generation happen at build time/s)

    const parsed = withRuntime('full', () =>
      createThestralUI(config.getDefaultThestralUIConfig())
    )
    expect(parsed.themeConfig.cssRuleSets.length).toBeGreaterThan(0)
  })
})
