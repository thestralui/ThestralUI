import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { PortalProvider } from 'thestralui/unstyled'
import TestRenderer, { act } from 'react-test-renderer'
import {
  Button,
  Checkbox,
  Dialog,
  ListItem,
  RadioGroup,
  Select,
  Sheet,
  Switch,
  Tabs,
  Text,
  Toast,
  toast,
  ToggleGroup,
} from 'thestralui'
import { expect, test } from 'vitest'

const config = createThestralUI(defaultConfig)
const sizes = [undefined, 'xs', 'sm', 'md', 'lg', 'xl'] as const

async function checkPressArea(
  tree: TestRenderer.ReactTestRenderer,
  id: string,
  width = 18,
  height = 16
) {
  const host = tree.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === id
  )
  await act(async () =>
    host.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height } } })
  )
  const slop = host.props.hitSlop
  const edge = (side: string) => (typeof slop === 'number' ? slop : (slop?.[side] ?? 0))
  expect(width + edge('left') + edge('right'), id).toBeGreaterThanOrEqual(44)
  expect(height + edge('top') + edge('bottom'), id).toBeGreaterThanOrEqual(44)
  return host
}

test.each(sizes)(
  'applies the minimum to measured press hosts at size %s',
  async (size) => {
    let tree!: TestRenderer.ReactTestRenderer
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Button size={size} testID="button">
            <Text>Save</Text>
          </Button>
          <Checkbox size={size} testID="check" aria-label="Include" />
          <Switch size={size} testID="switch" aria-label="Notify" />
          <RadioGroup value="a">
            <RadioGroup.Item value="a" size={size} testID="radio" aria-label="Walk" />
          </RadioGroup>
          <Tabs size={size} defaultValue="a">
            <Tabs.List>
              <Tabs.Tab value="a" testID="tab">
                <Text>Details</Text>
              </Tabs.Tab>
            </Tabs.List>
          </Tabs>
          <ToggleGroup type="single">
            <ToggleGroup.Item value="a" size={size} testID="toggle" aria-label="Star" />
          </ToggleGroup>
          <Select size={size}>
            <Select.Trigger testID="select" aria-label="Route" />
          </Select>
          <ListItem size={size} testID="item" title="Map" onPress={() => {}} />
        </ThestralUIProvider>
      )
    })
    try {
      for (const id of [
        'button',
        'check',
        'switch',
        'radio',
        'tab',
        'toggle',
        'select',
        'item',
      ]) {
        await checkPressArea(tree, id, id === 'tab' ? 64 : 18, id === 'tab' ? 40 : 16)
      }
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('extends the native press areas of toast actions, close controls, and sheet handles', async () => {
  const compact = {
    width: 18,
    height: 16,
    minWidth: 0,
    minHeight: 0,
    padding: 0,
  } as const
  let tree!: TestRenderer.ReactTestRenderer
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PortalProvider shouldAddRootHost>
            <Dialog>
              <Dialog.Close {...compact} testID="dialog-close">
                <Text>Done</Text>
              </Dialog.Close>
            </Dialog>
            <Sheet defaultOpen snapPoints={[80, 40]}>
              <Sheet.Handle {...compact} testID="sheet-handle" />
              <Sheet.Container />
            </Sheet>
            <Toast duration={Infinity}>
              <Toast.Viewport>
                <Toast.List
                  renderItem={({ toast: item, index }) => (
                    <Toast.Item toast={item} index={index}>
                      <Toast.Action {...compact} testID="toast-action" onPress={() => {}}>
                        <Text>Undo</Text>
                      </Toast.Action>
                      <Toast.Close {...compact} testID="toast-close" />
                    </Toast.Item>
                  )}
                />
              </Toast.Viewport>
            </Toast>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    await act(async () => {
      toast('Saved')
    })
    for (const [id, name] of Object.entries({
      'dialog-close': 'Done',
      'sheet-handle': 'Adjust sheet position',
      'toast-action': 'Undo',
      'toast-close': 'Close toast',
    })) {
      const host = await checkPressArea(tree, id)
      expect(host.props.accessibilityLabel, id).toBe(name)
    }
  } finally {
    await act(async () => {
      toast.dismiss()
      tree?.unmount()
    })
  }
})
