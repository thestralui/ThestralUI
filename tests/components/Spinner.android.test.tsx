import { render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import {
  createThestralUI,
  getNativeCapabilities,
  ThestralUIProvider,
} from 'thestralui/styling'
import { Spinner } from '@thestralui/ui/components/feedback/spinner/index'
import { PixelRatio, View } from 'react-native'
import { expect, test, vi } from 'vitest'

test('a circular indicator measures its ring and two insets in physical pixels', () => {
  const host = getNativeCapabilities().modules.ThestralComponents
  const previous = host.circularProgress
  host.circularProgress = true
  const density = 2.625
  const round = vi
    .spyOn(PixelRatio, 'roundToNearestPixel')
    .mockImplementation((value) => Math.round(value * density) / density)
  try {
    const app = render(
      <ThestralUIProvider config={createThestralUI(defaultConfig)} defaultTheme="light">
        <View>
          <Spinner size="large" />
          <Spinner size="small" />
        </View>
      </ThestralUIProvider>
    )
    const rings = app.root.findAllByType('MaterialProgressView' as never)
    expect(
      rings.map((ring) => {
        const { width, height } = Object.assign({}, ...[ring.props.style].flat(Infinity))
        return [width * density, height * density]
      })
    ).toEqual([
      [127, 127],
      [63, 63],
    ])
  } finally {
    round.mockRestore()
    host.circularProgress = previous
  }
})

test('Spinner advertises its native host peer without requiring a web shim', () => {
  const manifest = require('@thestralui/native/package.json')
  expect(manifest.peerDependencies['react-native']).toBeTruthy()
  expect(manifest.peerDependenciesMeta['react-native'].optional).toBe(true)
  expect(manifest.peerDependencies['react-native-web']).toBeUndefined()
})
