import { render } from '@testing-library/react-native'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Progress } from 'thestralui'
import { expect, test } from 'vitest'

const config = createThestralUI(defaultConfig)

test.each(['light', 'dark'])(
  'the default drawn fill contrasts with the %s track',
  (theme) => {
    const page = render(
      <ThestralUIProvider config={config} defaultTheme={theme}>
        <Progress testID="track" value={50}>
          <Progress.Indicator testID="fill" />
        </Progress>
      </ThestralUIProvider>
    )
    const color = (id: string) =>
      Object.assign({}, ...[page.getByTestId(id).props.style].flat(Infinity))
        .backgroundColor
    expect(color('fill')).toBeTruthy()
    expect(color('fill')).not.toEqual(color('track'))
  }
)
