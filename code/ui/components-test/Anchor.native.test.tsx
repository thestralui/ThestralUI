import { render } from '@testing-library/react-native'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Anchor } from 'thestralui'
import { expect, test } from 'vitest'

test('a native link uses the light link tint and accepts explicit text styling', () => {
  const app = render(
    <ThestralUIProvider config={createThestralUI(defaultConfig)}>
      <Anchor testID="default" href="/trips">
        All trips
      </Anchor>
      <Anchor testID="custom" href="/saved" color="#123456" size={20}>
        Saved
      </Anchor>
    </ThestralUIProvider>
  )
  const style = (id: string) =>
    Object.assign({}, ...[app.getByTestId(id).props.style].flat(Infinity))
  expect(style('default')).toMatchObject({
    minHeight: 44,
    fontSize: 17,
    color: require('react-native').PlatformColor?.('systemBlueColor') ?? '#0088ff',
    textDecorationLine: 'none',
  })
  expect(style('custom')).toMatchObject({ color: '#123456', fontSize: 20 })
})
