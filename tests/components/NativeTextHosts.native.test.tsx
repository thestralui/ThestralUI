import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, Text, View } from 'thestralui/styling'
import { Image } from '@thestralui/ui/components/media/image/index'
import { Collapsible } from '@thestralui/ui/components/data-display/collapsible/index'
import { Toast } from '@thestralui/ui/components/overlays/toast/index'
import { Tooltip } from '@thestralui/ui/components/overlays/tooltip/index'
import { wrapChildrenInText } from '@thestralui/ui/components/typography/text/index'
import { ListItem } from 'thestralui'
import { Image as Host } from 'react-native'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

function scene(node: React.ReactNode) {
  return render(
    <ThestralUIProvider config={config} defaultTheme="light">
      {node}
    </ThestralUIProvider>
  )
}

test('zero and fragment runs get text hosts even alongside another element', () => {
  const page = scene(
    <View>
      {wrapChildrenInText(Text, { children: 0 })}
      {wrapChildrenInText(Text, {
        children: (
          <>
            Page {2}
            <View />
          </>
        ),
      })}
    </View>
  )
  expect(page.getByText('0')).toBeTruthy()
  expect(page.getByText('Page 2')).toBeTruthy()
})

test('disclosure labels and panel literals are inside native Text', () => {
  const page = scene(
    <Collapsible defaultOpen>
      <Collapsible.Trigger>Open</Collapsible.Trigger>
      <Collapsible.Content>Details</Collapsible.Content>
    </Collapsible>
  )
  expect(page.getByText('Open')).toBeTruthy()
  expect(page.getByText('Details')).toBeTruthy()
})

test('ListItem titles and subtitles accept numbers and fragments', () => {
  const page = scene(<ListItem title={0} subTitle={<>Part {2}</>} />)
  expect(page.getByText('0')).toBeTruthy()
  expect(page.getByText('Part 2')).toBeTruthy()
})

test('image overlays stay mounted outside the native image leaf', () => {
  const page = scene(
    <Image src="illustration" width={50} height={30}>
      <Text>Caption</Text>
    </Image>
  )
  expect(page.UNSAFE_getByType(Host).props.children).toBeUndefined()
  expect(page.getByText('Caption')).toBeTruthy()
})

test('toast icon and close literals have native text hosts', () => {
  const page = scene(
    <Toast>
      <Toast.Item index={0} toast={{ id: 'news', title: 'News', icon: '!' }}>
        <Toast.Icon />
        <Toast.Close>×</Toast.Close>
      </Toast.Item>
    </Toast>
  )
  expect(page.getByText('!')).toBeTruthy()
  expect(page.getByText('×')).toBeTruthy()
})

test('text-only tooltip triggers receive the content hint on a native text host', () => {
  const page = scene(
    <Tooltip native={false}>
      <Tooltip.Trigger>Save</Tooltip.Trigger>
      <Tooltip.Content>Keep draft</Tooltip.Content>
    </Tooltip>
  )
  expect(page.getByText('Save').props.accessibilityHint).toBe('Keep draft')
})

test('fragmented image captions and zero stay in Text alongside an element', () => {
  const page = scene(
    <Image src="illustration" width={50} height={30}>
      <>{0} captions</>
      <Text>More</Text>
    </Image>
  )
  expect(page.getByText('0 captions')).toBeTruthy()
  expect(page.getByText('More')).toBeTruthy()
})
