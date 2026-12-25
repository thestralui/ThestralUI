import { render } from '@testing-library/react-native'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Surface } from 'thestralui'
import { expect, test } from 'vitest'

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
