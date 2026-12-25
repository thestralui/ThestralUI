import { render } from '@testing-library/react-native'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Label, Text } from 'thestralui'
import { expect, test, vi } from 'vitest'

const android = vi.hoisted(() => {
  const os = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
  require('react-native').Platform.OS = os
  return os === 'android'
})

test('plain labels use system type and text keeps app-supplied metrics', () => {
  const app = render(
    <ThestralUIProvider config={createThestralUI(defaultConfig)}>
      <Label testID="label">Trip title</Label>
      <Text testID="body">Central Station</Text>
      <Text testID="custom" fontSize={21} color="#123456">
        Name
      </Text>
      <Label testID="linked" htmlFor="city">
        City
      </Label>
    </ThestralUIProvider>
  )
  const style = (id: string) =>
    Object.assign({}, ...[app.getByTestId(id).props.style].flat(Infinity))
  expect(style('label').fontSize).toBe(android ? 14 : 17)
  expect(style('body').color).toBeTruthy()
  expect(style('label').minHeight).toBeUndefined()
  expect(style('linked').minHeight).toBe(android ? 48 : 44)
  expect(style('custom')).toMatchObject({ fontSize: 21, color: '#123456' })
})
