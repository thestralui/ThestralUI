import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, Text, View } from 'thestralui/styling'
import { LinearGradient } from '@thestralui/ui/components/media/gradient/index'
import { Toast } from '@thestralui/ui/components/overlays/toast/index'
import { ListItem } from 'thestralui'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

function scene(node: React.ReactNode) {
  return render(
    <ThestralUIProvider config={config} defaultTheme="light">
      {node}
    </ThestralUIProvider>
  )
}

test('a gradient decorates its slotted host and keeps the original content', () => {
  const page = scene(
    <LinearGradient asChild testID="fill">
      <View>
        <Text>Caption</Text>
      </View>
    </LinearGradient>
  )
  const host = page.getByTestId('fill')
  expect(host.children.length).toBeGreaterThan(1)
  expect(page.getByText('Caption')).toBeTruthy()
})

test('ListItem forwards the action, row style and ref to the supplied host', () => {
  const ref = vi.fn()
  const press = vi.fn()
  const page = scene(
    <ListItem asChild testID="action" padding={12} ref={ref} onPress={press}>
      <View>
        <Text>Save</Text>
      </View>
    </ListItem>
  )
  const host = page.getByTestId('action')
  expect(host.props.style.padding ?? host.props.style.paddingTop).toBe(12)
  expect(host.props.onResponderGrant ?? host.props.onPress).toBeTypeOf('function')
  expect(ref).toHaveBeenCalled()
})

test('a decorated ListItem keeps the supplied host and its action', () => {
  const page = scene(
    <ListItem asChild icon={<Text>+</Text>} testID="action" onPress={vi.fn()}>
      <View accessibilityHint="Save changes">
        <Text>Save</Text>
      </View>
    </ListItem>
  )
  const host = page.getByTestId('action')
  expect(host.props.accessibilityHint).toBe('Save changes')
  expect(host.props.onResponderGrant ?? host.props.onPress).toBeTypeOf('function')
  expect(page.getByText('+')).toBeTruthy()
})

test('Toast.Item slots its one host and retains the toast context through decorations', () => {
  const page = scene(
    <Toast expand>
      <Toast.Item
        asChild
        testID="notice"
        index={0}
        toast={{ id: 'news', title: 'News', icon: <Text>New</Text> }}
      >
        <View testID="target">
          <Toast.Icon />
        </View>
      </Toast.Item>
    </Toast>
  )
  expect(page.getByTestId('target').props.onLayout).toBeTypeOf('function')
  expect(page.getByText('New')).toBeTruthy()
})
