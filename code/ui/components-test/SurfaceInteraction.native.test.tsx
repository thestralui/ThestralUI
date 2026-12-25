import { render } from '@testing-library/react-native'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Surface } from 'thestralui'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(defaultConfig)

test.each(['hover', 'press'] as const)(
  'a %s only paints a background on filled surfaces',
  (state) => {
    const page = render(
      <ThestralUIProvider config={config}>
        <Surface interactive testID="plain" forceStyle={state} />
        <Surface interactive filled testID="filled" forceStyle={state} />
        <Surface filled testID="resting" />
      </ThestralUIProvider>
    )
    const color = (id: string) =>
      Object.assign({}, ...[page.getByTestId(id).props.style].flat(Infinity))
        .backgroundColor
    expect(color('plain')).toBeUndefined()
    expect(color('filled')).toBeTruthy()
    expect(color('filled')).not.toEqual(color('resting'))
  }
)

test('interactive surfaces respect an object-only style configuration', () => {
  vi.stubEnv('NODE_ENV', 'development')
  const warn = vi.spyOn(console, 'warn')
  try {
    const conf = createThestralUI({
      ...defaultConfig,
      settings: { ...defaultConfig.settings, styleValueSyntax: 'object' },
    })
    const page = render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <Surface filled outlined interactive testID="surface" forceStyle="press" />
      </ThestralUIProvider>
    )
    const pressed = Object.assign(
      {},
      ...[page.getByTestId('surface').props.style].flat(Infinity)
    )
    expect(pressed.backgroundColor?.dynamic?.light ?? pressed.backgroundColor).toBe(
      conf.themes.light['background-press'].val
    )
    expect(pressed.transform).toContainEqual({ scale: 0.97 })
    expect(warn.mock.calls.flat().join(' ')).not.toContain('string syntax is disabled')
  } finally {
    warn.mockRestore()
    vi.unstubAllEnvs()
  }
})
