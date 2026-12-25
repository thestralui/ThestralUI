import { createNativeMenu } from '@thestralui/create-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from '@thestralui/native'
import { createRef, type ReactNode } from 'react'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import type { ExpoMenuViewProps } from '../../core/native/src/expoUIMenuAdapter'
import { createComposeMenu } from '../../core/native/src/expoComposeMenu.native'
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
    RNHostView: box,
    Text,
    useMaterialColors: () => ({ error: 'error' }),
  } as unknown as Parameters<typeof createComposeMenu>[0],
  () => ({
    systemLabel: '#123456',
    systemSecondaryLabel: 'secondary',
    systemSecondarySurface: 'surface',
  })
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
