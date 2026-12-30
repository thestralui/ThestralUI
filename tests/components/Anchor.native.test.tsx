import { render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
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

test('an anchor without a destination or a handler is ordinary native text', () => {
  const page = render(
    <ThestralUIProvider config={createThestralUI(defaultConfig)}>
      <Anchor testID="empty">Section</Anchor>
      <Anchor testID="press" onPress={() => {}}>
        Open
      </Anchor>
    </ThestralUIProvider>
  )
  const inert = page.getByTestId('empty').props
  expect(inert.role ?? inert.accessibilityRole).not.toBe('link')
  expect(inert.onResponderGrant).toBeUndefined()
  expect(page.getByTestId('press').props.role).toBe('link')
})
