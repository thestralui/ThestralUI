import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  getMedia,
  setMediaState,
  ThestralUIProvider,
} from 'thestralui/styling'
import { createImage, Image } from '@thestralui/ui/components/media/image/index'
import { Image as Host } from 'react-native'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
function mount(image: React.ReactElement) {
  return render(
    <ThestralUIProvider config={config} defaultTheme="light">
      {image}
    </ThestralUIProvider>
  ).UNSAFE_getByType(Host).props
}

test('resize and position keys colliding with style names reach the renderer', () => {
  const Adapter = createImage({
    Component: Host,
    resizeModePropName: 'display',
    objectPositionPropName: 'position',
  })
  const props = mount(<Adapter src="a" objectFit="contain" objectPosition="50% 10%" />)
  expect(props).toMatchObject({ display: 'contain', position: '50% 10%' })
})

test('a style-only object fit controls native resizing', () => {
  const props = mount(<Image src="a" style={{ objectFit: 'fill' }} />)
  expect(props.resizeMode).toBe('stretch')
})

test('conditional fit is resolved for the current media state', () => {
  const initial = getMedia()
  try {
    setMediaState({ ...initial, sm: true })
    expect(mount(<Image src="a" objectFit="cover sm:contain" />).resizeMode).toBe(
      'contain'
    )
  } finally {
    setMediaState(initial)
  }
})

test('Expo contentFit takes the original CSS fit values', () => {
  const Adapter = createImage({ Component: Host, resizeModePropName: 'contentFit' })
  for (const fit of ['fill', 'scale-down', 'none'] as const)
    expect(mount(<Adapter src="a" objectFit={fit} />).contentFit).toBe(fit)
})
