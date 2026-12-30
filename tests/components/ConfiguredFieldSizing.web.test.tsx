import { defaultConfig, defaultSizing } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { cleanup, render } from '@testing-library/react'
import { Input, TextArea, ToggleGroup } from 'thestralui'
import { afterEach, expect, test } from 'vitest'
import { tokenValue } from './renderedToken'

const config = createThestralUI({
  ...defaultConfig,
  sizing: {
    default: 'wide',
    sizes: {
      md: { ...defaultSizing.sizes.md, paddingInline: '7' },
      wide: { ...defaultSizing.sizes.lg, paddingInline: '9', radius: 'xl' },
    },
  },
})
afterEach(cleanup)

test('fields honor custom sizes, recipe overrides and the configured default', () => {
  const view = render(
    <ThestralUIProvider config={config}>
      <Input aria-label="Default" />
      <Input aria-label="Configured" size />
      <Input aria-label="Override" size="md" />
      <TextArea aria-label="Custom" size="wide" />
      <Input aria-label="Omitted preset" size="xs" />
    </ThestralUIProvider>
  )
  const padding = (name: string) =>
    tokenValue(
      getComputedStyle(view.getByLabelText(name)).paddingInline,
      config.tokensParsed.space
    )
  expect(getComputedStyle(view.getByLabelText('Omitted preset')).maxBlockSize).toBe('')
  expect(padding('Custom')).toBe(36)
  expect(padding('Default')).toBe(36)
  expect(padding('Configured')).toBe(36)
  expect(padding('Override')).toBe(28)
})

test('toggle items default to the configured size', () => {
  const view = render(
    <ThestralUIProvider config={config}>
      <ToggleGroup type="single">
        <ToggleGroup.Item value="one" aria-label="Default" />
        <ToggleGroup.Item value="two" aria-label="Explicit" size="wide" />
      </ToggleGroup>
    </ThestralUIProvider>
  )
  for (const name of ['Default', 'Explicit']) {
    const radius = getComputedStyle(view.getByLabelText(name)).borderRadius
    expect(tokenValue(radius, config.tokensParsed.radius)).toBe(
      config.tokensParsed.radius.xl.val
    )
  }
})
