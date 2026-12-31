import { render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { Checkbox, ThestralUIProvider, createThestralUI } from 'thestralui'
import { shouldRenderNativePlatform } from 'thestralui/styling'
import { expect, test } from 'vitest'

test('mobile design settings never select or suppress HTML controls', () => {
  const base = getDefaultThestralUIConfig('web')
  for (const design of [
    'native',
    'same-style',
    { ios: 'native', android: 'same-style' },
  ] as const) {
    const config = createThestralUI({ ...base, settings: { ...base.settings, design } })
    expect(shouldRenderNativePlatform()).toBeNull()
    expect(shouldRenderNativePlatform(true)).toBe('web')
    expect(shouldRenderNativePlatform('web')).toBe('web')
    expect(shouldRenderNativePlatform(['android', 'web'])).toBe('web')
    expect(shouldRenderNativePlatform(false)).toBeNull()
    expect(shouldRenderNativePlatform('mobile')).toBeNull()
    expect(shouldRenderNativePlatform(['android', 'ios'])).toBeNull()
    const screen = render(
      <ThestralUIProvider config={config}>
        <Checkbox aria-label="Drawn" />
        <Checkbox native="web" aria-label="HTML" />
      </ThestralUIProvider>
    )
    try {
      expect(screen.getByRole('checkbox', { name: 'Drawn' })).toBeInstanceOf(
        HTMLButtonElement
      )
      expect(screen.getByRole('checkbox', { name: 'HTML' })).toBeInstanceOf(
        HTMLInputElement
      )
    } finally {
      screen.unmount()
    }
  }
})
