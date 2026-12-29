import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Image } from '@thestralui/ui/components/media/image/index'
import { Image as Host, View } from 'react-native'
import { expect, test } from 'vitest'
import { createMockAnimationDriver } from './mockAnimationDriver'
const config = createThestralUI({
  ...getDefaultThestralUIConfig('native'),
  animations: { ...createMockAnimationDriver(), needsCustomComponent: true, View },
})
test('a driver view cannot replace the photo host when animating its opacity', () => {
  const tree = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Image src="photo" width={100} height={60} transition="200ms" opacity={0.5} />
    </ThestralUIProvider>
  )
  expect(tree.UNSAFE_getByType(Host).props.source).toMatchObject({ uri: 'photo' })
})

test('the driver wraps the original native image once and reuses it across frames', () => {
  const hosts: unknown[] = []
  const wrapped = createThestralUI({
    ...getDefaultThestralUIConfig('native'),
    animations: {
      ...createMockAnimationDriver(),
      needsCustomComponent: true,
      View,
      createAnimatedComponent: (component: React.ComponentType<any>) => {
        hosts.push(component)
        return component
      },
    },
  })
  const screen = (opacity: number) => (
    <ThestralUIProvider config={wrapped} defaultTheme="light">
      <Image src="photo" width={100} height={60} transition="200ms" opacity={opacity} />
    </ThestralUIProvider>
  )
  const tree = render(screen(0.3))
  tree.rerender(screen(0.8))
  expect(hosts).toEqual([Host])
  expect(tree.UNSAFE_getByType(Host).props.source).toMatchObject({ uri: 'photo' })
})
