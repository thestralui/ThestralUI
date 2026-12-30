import { cleanup, render } from '@testing-library/react-native'
import { AspectRatio } from '@thestralui/private-ui/aspect-ratio'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Image } from '@thestralui/ui/components/media/image/index'
import { LinearGradient } from '@thestralui/ui/components/media/gradient/index'
import { Image as NativeImage, View } from 'react-native'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(defaultConfig)
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test('fractional pixel density leaves absolute media aligned by its parent', () => {
  vi.spyOn(require('react-native').PixelRatio, 'get').mockReturnValue(2.625)
  const app = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <AspectRatio testID="frame" position="absolute" width={240} ratio={2.4} />
        <Image testID="image" style={{ position: 'absolute' }} width={100} height={100} />
        <LinearGradient
          testID="gradient"
          position="absolute"
          width={100}
          height={100}
          colors={['#000', '#fff']}
        />
        <Image testID="relative" width={100} height={100} />
      </View>
    </ThestralUIProvider>
  )
  const images = app.root.findAllByType(NativeImage)
  const style = (id: string) => {
    const node = images.find((host) => host.props.testID === id) ?? app.getByTestId(id)
    return Object.assign({}, ...[node.props.style].flat(Infinity))
  }
  for (const id of ['frame', 'image', 'gradient']) {
    expect(style(id).position).toBe('absolute')
    expect(style(id).left).toBeUndefined()
    expect(style(id).top).toBeUndefined()
  }
  expect(style('relative').width).toBeCloseTo(263 / 2.625)
})
