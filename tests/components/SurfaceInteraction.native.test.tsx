import { render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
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

test.each(['hover', 'press'] as const)(
  'conditional fill and interaction agree during %s',
  (state) => {
    const off = { default: true, native: false }
    const on = { native: true, default: false }
    const page = render(
      <ThestralUIProvider config={config}>
        <Surface testID="clear" interactive filled={off} forceStyle={state} />
        <Surface
          testID="clauses"
          interactive
          filled="true native:false"
          forceStyle={state}
        />
        <Surface testID="idle" interactive={off} filled forceStyle={state} />
        <Surface
          testID="state-fill"
          interactive
          filled={{ [state]: true }}
          forceStyle={state}
        />
        <Surface
          testID="state-action"
          interactive={{ [state]: true }}
          filled
          forceStyle={state}
        />
        <Surface
          testID="unmatched"
          interactive
          filled={{ web: true }}
          forceStyle={state}
        />
        <Surface testID="active" interactive={on} filled={on} forceStyle={state} />
        <Surface testID="plain" filled />
        <Surface testID="feedback" interactive filled forceStyle={state} />
      </ThestralUIProvider>
    )
    const color = (id: string) =>
      Object.assign({}, ...[page.getByTestId(id).props.style].flat(Infinity))
        .backgroundColor
    expect(color('clear')).toBeUndefined()
    expect(color('clauses')).toBeUndefined()
    expect(color('unmatched')).toBeUndefined()
    expect(color('idle')).toEqual(color('plain'))
    expect(color('state-fill')).toEqual(color('feedback'))
    expect(color('state-action')).toEqual(color('feedback'))
    expect(color('active')).toEqual(color('feedback'))
    expect(color('active')).not.toEqual(color('plain'))
  }
)

test('a transparent resting theme can still opt in to filled hover feedback', () => {
  const theme = createThestralUI({
    ...defaultConfig,
    themes: {
      ...defaultConfig.themes,
      light: {
        ...defaultConfig.themes.light,
        background: 'transparent',
        'background-hover': '#123456',
      },
    },
  })
  const page = render(
    <ThestralUIProvider config={theme} defaultTheme="light">
      <Surface filled={{ native: true }} interactive testID="active" forceStyle="hover" />
      <Surface filled interactive testID="scalar" forceStyle="hover" />
      <Surface filled testID="rest" />
    </ThestralUIProvider>
  )
  const color = (id: string) => {
    const value = Object.assign(
      {},
      ...[page.getByTestId(id).props.style].flat(Infinity)
    ).backgroundColor
    return value?.dynamic?.light ?? value
  }
  expect(color('rest')).toBe('transparent')
  expect(color('scalar')).toBe('#123456')
  expect(color('active')).toBe(color('scalar'))
})
