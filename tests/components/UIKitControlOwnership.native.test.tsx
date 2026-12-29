import { cleanup, render, act } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { createNativeMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Empty } from '@thestralui/private-ui/empty'
import { SystemSymbol } from 'thestralui/glass/native'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { TooltipSimple } from '@thestralui/ui/components/overlays/tooltip/index'
import { type ReactNode } from 'react'
import { View } from 'react-native'
import { Button, ContextMenu, GlassButton, Menu, Spinner, Switch } from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios')
  Object.assign(require('react-native').Platform, { OS: 'ios', Version: 26 })
  const registry = (globalThis as any).expo.modules
  vi.stubGlobal('expo', {
    modules: {
      ...registry,
      ThestralGlass: { liquidGlassActive: true, buttonMenus: true, alignedSwitch: true },
      ThestralInteraction: { contextMenuEvents: true },
      ThestralComponents: {
        circularProgress: true,
        contentUnavailable: true,
        plainLabels: true,
      },
    },
  })
})

const config = createThestralUI(defaultConfig)
const adapter = vi.fn(({ children }: { children: ReactNode }) => <>{children}</>)
registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: adapter }))

function mount(children: ReactNode) {
  return render(
    <ThestralUIProvider config={config}>
      <View>{children}</View>
    </ThestralUIProvider>
  ).root
}

afterEach(() => {
  cleanup()
  adapter.mockClear()
})

test('ordinary menus attach actions to the visible button, preserving selection and close events', () => {
  const open = vi.fn()
  const select = vi.fn()
  const { Menu: Commands } = createNativeMenu('Menu')
  const root = mount(
    <>
      <Menu native onOpenChange={open}>
        <Menu.Trigger asChild>
          <GlassButton title="Sort" />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="name" onSelect={select}>
            <Menu.ItemTitle>Name</Menu.ItemTitle>
          </Menu.Item>
          <Menu.Item key="date" onSelect={select} disabled>
            <Menu.ItemTitle>Date</Menu.ItemTitle>
          </Menu.Item>
        </Menu.Content>
      </Menu>
      <Commands>
        <Commands.Trigger asChild>
          <GlassButton title="Files" />
        </Commands.Trigger>
        <Commands.Content>
          <Commands.CheckboxItem key="folders" checked>
            <Commands.ItemTitle>Folders</Commands.ItemTitle>
          </Commands.CheckboxItem>
        </Commands.Content>
      </Commands>
    </>
  )
  expect(adapter).not.toHaveBeenCalled()
  const [sort, files] = root.findAllByType('GlassButtonView' as never)
  expect(files.props.menuItems[0]).toMatchObject({ title: 'Folders', state: 'on' })
  expect(sort.props.menuItems).toMatchObject([
    { title: 'Name', identifier: 'name' },
    { title: 'Date', identifier: 'date', disabled: true },
  ])
  const [name, date] = sort.props.menuItems
  sort.props.onMenuDisplay({ nativeEvent: { id: name.id } })
  sort.props.onMenuAction({ nativeEvent: { id: name.id } })
  sort.props.onMenuAction({ nativeEvent: { id: date.id } })
  sort.props.onMenuDismiss()
  expect(select).toHaveBeenCalledOnce()
  expect(open.mock.calls).toEqual([[true], [false]])
})

test('reloading a managed button submenu refreshes its actions without reopening the root', () => {
  const open = vi.fn()
  const first = vi.fn()
  const updated = vi.fn()
  const scene = (select: () => void) => (
    <ThestralUIProvider config={config}>
      <Menu native onOpenChange={open}>
        <Menu.Trigger asChild>
          <GlassButton title="Files" />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Sub key="more" defaultOpen={false}>
            <Menu.SubTrigger key="trigger">More</Menu.SubTrigger>
            <Menu.SubContent>
              <Menu.Item key="save" onSelect={select}>
                Save
              </Menu.Item>
            </Menu.SubContent>
          </Menu.Sub>
        </Menu.Content>
      </Menu>
    </ThestralUIProvider>
  )
  const app = render(scene(first))
  const host = () => app.root.findByType('InteractionMenuView' as never).props
  expect(host().mode).toBe('command')
  act(() => host().onMenuRequest())
  act(() => host().onMenuDisplay())
  act(() => host().onSubmenuChange({ nativeEvent: { path: ['more'] } }))
  expect(host().submenuPath).toEqual(['more'])
  app.rerender(scene(updated))
  act(() => host().onMenuDisplay())
  act(() => host().onMenuAction({ nativeEvent: { id: 'save' } }))
  act(() => host().onMenuDismiss())
  expect(first).not.toHaveBeenCalled()
  expect(updated).toHaveBeenCalledOnce()
  expect(open.mock.calls).toEqual([[true], [false]])
  act(() => host().onMenuRequest())
  act(() => host().onMenuDisplay())
  expect(open.mock.calls).toEqual([[true], [false], [true]])
})

test('long presses use a context interaction, while arbitrary tap targets remain with the registered adapter', () => {
  const select = vi.fn()
  const open = vi.fn()
  const root = mount(
    <>
      <ContextMenu native onOpenChange={open}>
        <ContextMenu.Trigger asChild>
          <View testID="target" />
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Item key="share" onSelect={select}>
            <ContextMenu.ItemTitle>Share</ContextMenu.ItemTitle>
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu>
      <Menu native>
        <Menu.Trigger asChild>
          <View testID="ordinary" />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="details">
            <Menu.ItemTitle>Details</Menu.ItemTitle>
          </Menu.Item>
        </Menu.Content>
      </Menu>
    </>
  )
  expect(adapter).toHaveBeenCalledOnce()
  const host = root.findByType('InteractionMenuView' as never)
  expect(host.props.mode).toBe('context')
  host.props.onMenuDisplay()
  host.props.onMenuAction({ nativeEvent: { id: 'share' } })
  host.props.onMenuDismiss()
  expect(select).toHaveBeenCalledOnce()
  expect(open.mock.calls).toEqual([[true], [false]])
})

test('a visible context menu keeps the row that opened it through dismissal and selection', () => {
  const first = vi.fn()
  const next = vi.fn()
  const firstOpen = vi.fn()
  const nextOpen = vi.fn()
  function row(select: () => void, open: (visible: boolean) => void) {
    return (
      <ThestralUIProvider config={config}>
        <View>
          <ContextMenu native onOpenChange={open}>
            <ContextMenu.Trigger asChild>
              <View />
            </ContextMenu.Trigger>
            <ContextMenu.Content>
              <ContextMenu.Item key="open" onSelect={select}>
                <ContextMenu.ItemTitle>Open</ContextMenu.ItemTitle>
              </ContextMenu.Item>
            </ContextMenu.Content>
          </ContextMenu>
        </View>
      </ThestralUIProvider>
    )
  }
  const app = render(row(first, firstOpen))
  const host = () => app.root.findByType('InteractionMenuView' as never).props
  host().onMenuDisplay()
  app.rerender(row(next, nextOpen))
  host().onMenuDismiss()
  host().onMenuAction({ nativeEvent: { id: 'open' } })
  expect(first).toHaveBeenCalledOnce()
  expect(firstOpen.mock.calls).toEqual([[true], [false]])
  expect(next).not.toHaveBeenCalled()
  expect(nextOpen).not.toHaveBeenCalled()
  host().onMenuDisplay()
  host().onMenuAction({ nativeEvent: { id: 'open' } })
  host().onMenuDismiss()
  expect(next).toHaveBeenCalledOnce()
  expect(nextOpen.mock.calls).toEqual([[true], [false]])
})

test('iOS aligns its own switch and activity indicator while retaining a controlled change handler', () => {
  const checked = vi.fn()
  const root = mount(
    <>
      <Spinner size="large" />
      <Switch native checked aria-label="Notify" onCheckedChange={checked} />
    </>
  )
  const toggle = root.findByType('SystemInputView' as never)
  expect(toggle.props.configuration).toMatchObject({
    kind: 'toggle',
    label: 'Notify',
    value: true,
  })
  act(() => toggle.props.onInputChange({ nativeEvent: { value: false } }))
  expect(checked).toHaveBeenCalledExactlyOnceWith(false)
  expect(toggle.props.configuration.value).toBe(true)
  const progress = root.findByType('SystemProgressView' as never)
  expect(progress.props.configuration).toMatchObject({
    circular: 'large',
    indeterminate: true,
  })
})

test('iOS passes tooltip and explicit hints to the accessible switch and clears stale help', () => {
  const scene = (label: string, hint?: string) => (
    <ThestralUIProvider config={config}>
      <TooltipSimple native label={label}>
        <Switch native aria-label="Trip reminders" accessibilityHint={hint} />
      </TooltipSimple>
    </ThestralUIProvider>
  )
  const screen = render(scene('Alert before departure'))
  const toggle = () =>
    screen.root.findByType('SystemInputView' as never).props.configuration
  expect(toggle()).toMatchObject({
    kind: 'toggle',
    label: 'Trip reminders',
    accessibilityHint: 'Alert before departure',
  })
  screen.rerender(scene('Alert before departure', 'Send a reminder'))
  expect(toggle().accessibilityHint).toBe('Send a reminder')
  screen.rerender(scene(''))
  expect(toggle().accessibilityHint).toBeUndefined()
})

test('the standard empty state keeps actions and yields to custom slot content', () => {
  const press = vi.fn()
  const root = mount(
    <>
      <Empty size="lg">
        <Empty.Icon>
          <SystemSymbol name="envelope" size={48} />
        </Empty.Icon>
        <Empty.Title>No messages</Empty.Title>
        <Empty.Description>Check another account.</Empty.Description>
        <Empty.Actions>
          <Button native variant="plain" size="sm" onPress={press}>
            Change account
          </Button>
          <Button native disabled onPress={press}>
            Retry
          </Button>
        </Empty.Actions>
      </Empty>
      <Empty>
        <Empty.Title color="red" testID="custom">
          Unavailable
        </Empty.Title>
      </Empty>
    </>
  )
  const state = root.findByType('SystemEmptyView' as never)
  expect(state.props.configuration).toMatchObject({
    title: 'No messages',
    description: 'Check another account.',
    symbol: 'envelope',
    symbolSize: 48,
    actions: [{ title: 'Change account' }, { title: 'Retry', disabled: true }],
  })
  for (const index of [0, 1, 2]) state.props.onActivate({ nativeEvent: { index } })
  expect(press).toHaveBeenCalledOnce()
  expect(root.findAllByProps({ testID: 'custom' }).length).toBeGreaterThan(0)
})

test('reordered or repeated empty-state slots retain their authored layout', () => {
  const root = mount(
    <>
      <Empty>
        <Empty.Description>Before</Empty.Description>
        <Empty.Title>After</Empty.Title>
      </Empty>
      <Empty>
        <Empty.Title>Actions</Empty.Title>
        <Empty.Actions />
        <Empty.Actions>
          <Button native variant="plain">
            Retry
          </Button>
        </Empty.Actions>
      </Empty>
    </>
  )
  expect(root.findAllByType('SystemEmptyView' as never)).toHaveLength(0)
  expect(root.findAllByType('GlassButtonView' as never)).toHaveLength(1)
})

test('a plain native dialog title remains a heading and supplies the dialog label', () => {
  const root = mount(
    <Dialog native defaultOpen>
      <Dialog.Content testID="panel">
        <Dialog.Title testID="heading">Account settings</Dialog.Title>
      </Dialog.Content>
    </Dialog>
  )
  const heading = root.findByType('SystemLabelView' as never).props
  expect(heading.configuration).toMatchObject({
    heading: true,
    text: 'Account settings',
    accessible: true,
  })
  expect(heading.nativeID).toBeTruthy()
  const panel = root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'panel'
  ).props
  expect([panel.accessibilityLabelledBy ?? panel['aria-labelledby']].flat()).toEqual([
    heading.nativeID,
  ])
})
