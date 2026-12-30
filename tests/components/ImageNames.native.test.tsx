import { render } from '@testing-library/react-native'
import { Avatar } from '@thestralui/ui/components/media/avatar/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Image } from '@thestralui/ui/components/media/image/index'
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

test('labelled Avatar images expose the image trait and a VoiceOver stop', () => {
  for (const label of [{ 'aria-label': 'Lou' }, { accessibilityLabel: 'Lou' }]) {
    const props = mount(
      <Avatar>
        <Avatar.Image src="photo" {...label} />
      </Avatar>
    )
    expect(props).toMatchObject({
      accessible: true,
      accessibilityRole: 'image',
      accessibilityLabel: 'Lou',
    })
  }
})

test('empty alt avoids the native accessible override on decorative images', () => {
  for (const image of [
    <Image key="image" src="photo" alt="" />,
    <Avatar key="avatar">
      <Avatar.Image src="photo" alt="" />
    </Avatar>,
  ]) {
    const props = mount(image)
    expect(props.alt).toBeUndefined()
    expect(props.accessible).toBe(false)
  }
})
