import './configure'
import { Menu as Compound } from '@thestralui/ui/components/overlays/menu/index'
import { createNativeMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { createRef, type ReactNode } from 'react'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import type { ExpoMenuViewProps } from '../../packages/thestralui/src/setup/native/expoUIMenuAdapter'
import { createComposeMenu } from '../../packages/thestralui/src/setup/native/expoComposeMenu.native'
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
})
const box = ({ children }: { children?: ReactNode }) => <>{children}</>
const divider = () => null
const Text = ({ children }: { children?: ReactNode }) => <>{children}</>
const Item = Object.assign(({ children }: { children?: ReactNode }) => <>{children}</>, {
  Text: box,
  LeadingIcon: box,
  TrailingIcon: box,
})
const Menu = createComposeMenu(
  {
    DropdownMenu: Object.assign(
      ({ children }: { children?: ReactNode }) => <>{children}</>,
      { Trigger: box, Items: box }
    ),
    DropdownMenuItem: Item,
    HorizontalDivider: divider,
    Host: box,
    Column: box,
    RNHostView: box,
    Text,
    useMaterialColors: () => ({ error: 'error' }),
  } as unknown as Parameters<typeof createComposeMenu>[0],
  () => ({
    systemLabel: '#123456',
    systemSecondaryLabel: 'secondary',
    systemSecondarySurface: 'surface',
  }),
  {
    toggleable: (value: boolean, onPress: () => void, options: object) => ({
      value,
      onPress,
      ...options,
    }),
    selectableGroup: () => ({ group: true }),
  } as unknown as Parameters<typeof createComposeMenu>[2]
)
test('section boundaries produce a single interior divider', async () => {
  await act(async () => {
    tree = create(
      <Menu
        actions={['A', 'B'].map((id) => ({
          id,
          title: '',
          displayInline: true,
          subactions: [{ id, title: id }],
        }))}
      />
    )
  })
  expect(tree.root.findAllByType(divider)).toHaveLength(1)
})
test('unmount closes a visible Compose menu once with the latest listener', async () => {
  const ref = createRef<{ show(): void }>(),
    close = vi.fn(),
    stale = vi.fn()
  const menu = (onCloseMenu: () => void) => (
    <Menu actions={[]} ref={ref} onCloseMenu={onCloseMenu} />
  )
  await act(async () => {
    tree = create(menu(stale))
  })
  await act(async () => ref.current!.show())
  await act(async () => tree.update(menu(close)))
  expect(stale).not.toHaveBeenCalled()
  expect(close).not.toHaveBeenCalled()
  await act(async () => tree.unmount())
  expect(close).toHaveBeenCalledOnce()
})
test('disabled destructive items use the disabled Material foreground', async () => {
  await act(async () => {
    tree = create(
      <Menu
        actions={[
          {
            id: 'del',
            title: 'Delete',
            attributes: { destructive: true, disabled: true },
          },
        ]}
      />
    )
  })
  const row = tree.root.findByType(Item)
  expect(row.props.enabled).toBe(false)
  expect(row.props.elementColors.disabledTextColor).toBe('#12345661')
})
test('Android extracts the drawable instead of the iOS symbol', async () => {
  const host = vi.fn((_props: ExpoMenuViewProps) => null)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: host }))
  const { Menu: Native } = createNativeMenu('Menu')
  await act(async () => {
    tree = create(
      <Native>
        <Native.Trigger>
          <View />
        </Native.Trigger>
        <Native.Content>
          <Native.Item key="save" textValue="Save">
            <Native.ItemIcon ios={{ name: 'star' }} androidIconName="btn_star" />
          </Native.Item>
        </Native.Content>
      </Native>
    )
  })
  expect(host.mock.lastCall![0].actions[0].image).toBe('btn_star')
})
test('checkable and exclusive Material choices expose their roles as well as the checkmark', async () => {
  const { Menu: Native } = createNativeMenu('Menu')
  const host = vi.fn((props: ExpoMenuViewProps) => <Menu {...props} />)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: host }))
  await act(async () => {
    tree = create(
      <Native>
        <Native.Trigger>
          <View />
        </Native.Trigger>
        <Native.Content>
          <Compound.CheckboxItem key="one" checked>
            Pin
          </Compound.CheckboxItem>
          <Compound.RadioGroup value="a">
            <Compound.RadioItem key="a" value="a">
              A
            </Compound.RadioItem>
            <Compound.RadioItem key="b" value="b">
              B
            </Compound.RadioItem>
          </Compound.RadioGroup>
        </Native.Content>
      </Native>
    )
  })
  expect(
    tree.root.findAllByType(Item).map((row) => row.props.modifiers?.[0])
  ).toMatchObject([
    { value: true, role: 'checkbox' },
    { value: true, role: 'radioButton' },
    { value: false, role: 'radioButton' },
  ])
})
test('labels stay with the following actions through nested Material menus', async () => {
  const { Menu: Native } = createNativeMenu('Menu')
  const host = vi.fn((props: ExpoMenuViewProps) => <Menu {...props} />)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: host }))
  await act(async () => {
    tree = create(
      <Native>
        <Native.Trigger>
          <View />
        </Native.Trigger>
        <Native.Content>
          <Native.Label>Actions</Native.Label>
          <Native.Group>
            <Native.Label>File</Native.Label>
            <Native.Item key="new" textValue="New">
              New
            </Native.Item>
          </Native.Group>
          <Native.Sub>
            <Native.SubTrigger key="more" textValue="More">
              More
            </Native.SubTrigger>
            <Native.SubContent>
              <Native.Item key="a" textValue="A">
                A
              </Native.Item>
              <Native.Label>Recent</Native.Label>
              <Native.Item key="b" textValue="B">
                B
              </Native.Item>
            </Native.SubContent>
          </Native.Sub>
        </Native.Content>
      </Native>
    )
  })
  expect(tree.root.findAllByType(Text).map((t) => t.props.children)).toEqual([
    'Actions',
    'File',
    'New',
    'More',
    'A',
    'Recent',
    'B',
  ])
})
