import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { getNativeCapabilities } from 'thestralui/styling'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import {
  ContextMenu,
  EditMenu,
  GlassButton,
  PopUpButton,
  PullDownButton,
  type MenuItem,
} from 'thestralui/glass/action'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { ContextMenu as CompoundContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, onTestFinished, test, vi } from 'vitest'

vi.mock('react-native', async (load) => {
  const rn = await load<typeof import('react-native')>()
  const android = process.env.TEST_NATIVE_PLATFORM === 'android'
  return {
    ...rn,
    Platform: {
      ...rn.Platform,
      OS: android ? 'android' : 'ios',
      Version: android ? 31 : 26,
    },
  }
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const { platform, modules } = getNativeCapabilities()
const android = platform === 'android'
const button = android ? 'MaterialActionView' : 'GlassButtonView'
const interaction = android ? 'MaterialInteractionView' : 'InteractionMenuView'
const action = (id: string) => ({ nativeEvent: { id } })
const request = (id: string, request: string) => ({ nativeEvent: { id, request } })
type WireItem = {
  id: string
  title?: string
  state?: string
  items?: WireItem[]
}
function items(data: string | WireItem[]): WireItem[] {
  if (android) {
    expect(typeof data).toBe('string')
    return JSON.parse(data as string)
  }
  expect(Array.isArray(data)).toBe(true)
  return data as WireItem[]
}

async function mount(node: ReactNode, theme: 'dark' | 'light' = 'light') {
  let tree!: ReactTestRenderer
  const element = (controls: ReactNode) => (
    <ThestralUIProvider config={config} defaultTheme={theme}>
      {controls}
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = create(element(node))
  })
  let closed = false
  async function close() {
    if (closed) return
    closed = true
    await act(async () => tree.unmount())
  }
  onTestFinished(close)
  return {
    tree,
    close,
    update: (controls: ReactNode) => act(async () => tree.update(element(controls))),
    host: (name: string) => tree.root.findByType(name as never),
  }
}

test.each(['light', 'dark'] as const)(
  'native popup in %s sends a single selection and ignores disabled, unknown and replaced choices',
  async (theme) => {
    const change = vi.fn()
    const popup = (value: string) => (
      <PopUpButton
        value={value}
        onValueChange={change}
        options={[
          { value: 'locked', title: 'Locked', disabled: true },
          { value: 'weekend', title: 'Weekend' },
          { value: 'day/trip', title: 'Day trip', systemImage: 'tram' },
        ]}
      />
    )
    const { host, update } = await mount(popup('weekend'), theme)
    const first = host(button)
    expect(first.children).toHaveLength(0)
    if (android) {
      expect(first.props.configuration).toMatchObject({
        title: 'Weekend',
        single: true,
        dark: theme === 'dark',
      })
    } else {
      expect(first.props).toMatchObject({ title: 'Weekend', menuSelection: 'single' })
    }
    const [locked, weekend, trip] = items(first.props.menuItems)
    expect(locked).toMatchObject({ disabled: true, state: 'off' })
    expect(weekend).toMatchObject({ state: 'on' })
    expect(trip).toMatchObject({
      state: 'off',
      systemImage: 'tram',
      identifier: 'day/trip',
    })
    const dispatch = first.props.onMenuAction
    dispatch(action(locked.id))
    dispatch(action('unknown'))
    expect(change).not.toHaveBeenCalled()
    dispatch(action(trip.id))
    expect(change).toHaveBeenCalledExactlyOnceWith('day/trip')
    await update(popup('day/trip'))
    const current = host(button).props
    expect(items(current.menuItems)[2].state).toBe('on')
    dispatch(action(weekend.id))
    expect(change).toHaveBeenCalledOnce()
    current.onMenuAction(action(items(current.menuItems)[1].id))
    expect(change.mock.calls).toEqual([['day/trip'], ['weekend']])
  }
)

test('native long press preserves the primary action and dispatches only the enabled nested command', async () => {
  const activate = vi.fn()
  const remove = vi.fn()
  const select = vi.fn()
  const { host } = await mount(
    <GlassButton
      testID="nearby"
      title="Places"
      onPress={activate}
      menuTrigger="longPress"
      menu={[
        {
          id: 'remove',
          title: 'إزالة',
          disabled: true,
          destructive: true,
          onPress: remove,
        },
        {
          type: 'submenu',
          id: 'routes',
          title: 'Routes',
          items: [{ id: 'open', title: 'Open', onPress: select }],
        },
      ]}
    />
  )
  const menu = host(button).props
  if (android) expect(menu.configuration.longPress).toBe(true)
  else expect(menu.menuTrigger).toBe('longPress')
  menu.onActivate()
  expect(activate).toHaveBeenCalledOnce()
  const [disabled, submenu] = items(menu.menuItems)
  expect(disabled).toMatchObject({ title: 'إزالة', disabled: true, destructive: true })
  expect(submenu).toMatchObject({ type: 'submenu', title: 'Routes' })
  menu.onMenuDisplay(action(submenu.id))
  menu.onMenuAction(action(disabled.id))
  menu.onMenuAction(action(submenu.id))
  expect(remove).not.toHaveBeenCalled()
  expect(select).not.toHaveBeenCalled()
  expect(submenu.items).toMatchObject([{ title: 'Open' }])
  menu.onMenuAction(action(submenu.items![0].id))
  expect(select).toHaveBeenCalledOnce()
  expect(activate).toHaveBeenCalledOnce()
})

test.each(['testID', ...(android ? ['nativeID', 'disabled'] : [])])(
  'native pull-down retires a displayed action when the trigger changes %s',
  async (identity) => {
    const select = vi.fn()
    const row = (changed: boolean) => (
      <PullDownButton
        title="More"
        testID={identity === 'testID' && changed ? 'replacement' : 'original'}
        nativeID={identity === 'nativeID' && changed ? 'next' : 'first'}
        disabled={identity === 'disabled' && changed}
        items={[{ id: 'open', title: 'Open', onPress: () => select(changed) }]}
      />
    )
    const { host, update } = await mount(row(false))
    const first = host(button).props
    const original = items(first.menuItems)[0]
    first.onMenuDisplay(action(original.id))
    await update(row(true))
    if (identity === 'disabled')
      expect(host(button).props.configuration.disabled).toBe(true)
    await update(row(false))
    const current = host(button).props
    first.onMenuAction(action(original.id))
    current.onMenuAction(action(original.id))
    expect(select).not.toHaveBeenCalled()
    current.onMenuAction(action(items(current.menuItems)[0].id))
    expect(select).toHaveBeenCalledExactlyOnceWith(false)
  }
)

function captureDeferredResponses() {
  const bridge = android ? modules.ThestralMaterialControls : modules.ThestralGlass
  const resolveMenuItems = vi.fn()
  const previous = Object.getOwnPropertyDescriptor(bridge, 'resolveMenuItems')
  bridge.resolveMenuItems = resolveMenuItems
  onTestFinished(() => {
    if (previous) Object.defineProperty(bridge, 'resolveMenuItems', previous)
    else delete bridge.resolveMenuItems
  })
  return resolveMenuItems
}

test('native deferred menus load on demand, replace old commands and finish outstanding requests after dismissal', async () => {
  const resolveMenuItems = captureDeferredResponses()
  const select = vi.fn()
  const pending = Promise.withResolvers<readonly MenuItem[]>()
  const child = { id: 'day', title: 'Day trip', onPress: select }
  const load = vi
    .fn()
    .mockResolvedValueOnce([child])
    .mockRejectedValueOnce(new Error('No connection'))
    .mockReturnValueOnce(pending.promise)
  const { host, close } = await mount(
    <PullDownButton title="Trips" items={[{ id: 'more', type: 'deferred', load }]} />
  )
  const current = host(button).props
  const [source] = items(current.menuItems)
  expect(source).toMatchObject({ identifier: 'more', type: 'deferred' })
  expect(source).not.toHaveProperty('load')
  expect(load).not.toHaveBeenCalled()
  current.onMenuDisplay(action(source.id))
  await current.onMenuDeferred(request(source.id, 'first'))
  expect(load).toHaveBeenCalledOnce()
  const decode = (index: number) => items(resolveMenuItems.mock.calls[index][1])
  const [choice] = decode(0)
  expect(choice).toMatchObject({ title: 'Day trip', identifier: 'day' })
  current.onMenuAction(action(choice.id))
  expect(select).toHaveBeenCalledOnce()
  await current.onMenuDeferred(request(source.id, 'offline'))
  expect(decode(1)).toEqual([])
  current.onMenuAction(action(choice.id))
  expect(select).toHaveBeenCalledOnce()
  const late = current.onMenuDeferred(request(source.id, 'leaving'))
  await close()
  pending.resolve([child])
  await late
  expect(resolveMenuItems.mock.calls.map(([id]) => id)).toEqual([
    'first',
    'offline',
    'leaving',
  ])
  expect(decode(2)).toEqual([])
  current.onMenuAction(action(choice.id))
  expect(select).toHaveBeenCalledOnce()
})

test.each(['context', 'edit'] as const)(
  'native %s actions keep the localized hold name and discard loader results from a recycled trigger',
  async (mode) => {
    const resolveMenuItems = captureDeferredResponses()
    const pending = Promise.withResolvers<readonly MenuItem[]>()
    const load = vi.fn(() => pending.promise)
    const select = vi.fn()
    const Menu = mode === 'context' ? ContextMenu : EditMenu
    const row = (id: string) => (
      <Menu
        testID={id}
        accessibilityLabel="خيارات المحطة"
        items={[{ type: 'deferred', id: 'options', load }]}
      >
        <View testID="station" />
      </Menu>
    )
    const { host, update } = await mount(row('first'), 'dark')
    const first = host(interaction).props
    if (android) expect(first.accessibilityLabel).toBe('خيارات المحطة')
    expect(load).not.toHaveBeenCalled()
    const [source] = items(first.menuItems)
    expect(source).toMatchObject({ type: 'deferred', identifier: 'options' })
    const active = first.onMenuDeferred(request(source.id, 'station'))
    expect(load).toHaveBeenCalledOnce()
    await update(row('replacement'))
    pending.resolve([{ id: 'save', title: 'Save', onPress: select }])
    await active
    expect(resolveMenuItems).toHaveBeenCalledExactlyOnceWith(
      'station',
      android ? '[]' : []
    )
    await first.onMenuDeferred(request(source.id, 'late'))
    expect(load).toHaveBeenCalledOnce()
    expect(resolveMenuItems).toHaveBeenLastCalledWith('late', android ? '[]' : [])
    const current = host(interaction).props
    await current.onMenuDeferred(request(items(current.menuItems)[0].id, 'fresh'))
    expect(load).toHaveBeenCalledTimes(2)
    const [save] = items(resolveMenuItems.mock.calls[2][1])
    expect(save.title).toBe('Save')
    current.onMenuAction(action(save.id))
    expect(select).toHaveBeenCalledOnce()
  }
)

test.each(['context', 'edit'] as const)(
  'native %s menu keeps its child and rejects old row commands after reuse or removal',
  async (mode) => {
    const select = vi.fn()
    const row = (id: string) => {
      const props = {
        testID: id,
        items: [{ id: 'save', title: 'Save', onPress: () => select(id) }],
        children: <View testID="original-child" />,
      }
      return mode === 'context' ? (
        <ContextMenu {...props} accessibilityLabel="Station actions" />
      ) : (
        <EditMenu {...props} selectedText="Station name" copyLabel="Copy station" />
      )
    }
    const { host, update, close } = await mount(row('old'))
    const original = host(interaction)
    expect(original.props.mode).toBe(mode)
    expect(original.findByType(View).props.testID).toBe('original-child')
    if (mode === 'edit') expect(original.props.selectedText).toBe('Station name')
    if (android) {
      expect(original.props).toMatchObject({
        accessible: true,
        accessibilityLabel: mode === 'context' ? 'Station actions' : 'Station name',
      })
    }
    const entries = items(original.props.menuItems)
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({ title: 'Save' })
    const previous = original.props
    previous.onMenuDisplay(action(entries[0].id))
    await update(row('new'))
    const current = host(interaction).props
    previous.onMenuAction(action(entries[0].id))
    current.onMenuAction(action(entries[0].id))
    expect(select).not.toHaveBeenCalled()
    const save = action(items(current.menuItems)[0].id)
    current.onMenuAction(save)
    expect(select).toHaveBeenCalledExactlyOnceWith('new')
    await close()
    current.onMenuAction(save)
    expect(select).toHaveBeenCalledOnce()
  }
)

test('native context preview dispatches its localized commit through the platform interaction', async () => {
  const commit = vi.fn()
  const { host, update } = await mount(
    <ContextMenu
      preview={<View testID="detail-preview" />}
      items={[]}
      onCommit={commit}
      commitLabel="Open station"
    >
      <View testID="station" />
    </ContextMenu>
  )
  const menu = host(interaction)
  expect(menu.props).toMatchObject({ mode: 'context', canCommit: true, hasPreview: true })
  if (android) {
    const commands = items(menu.props.menuItems)
    expect(commands).toHaveLength(1)
    expect(commands[0].title).toBe('Open station')
    expect(menu.findAllByProps({ testID: 'detail-preview' })).toHaveLength(0)
    menu.props.onMenuAction(action(commands[0].id))
  } else {
    expect(menu.props.menuItems).toEqual([])
    expect(menu.findAllByProps({ testID: 'detail-preview' }).length).toBeGreaterThan(0)
    menu.props.onCommit()
  }
  expect(commit).toHaveBeenCalledOnce()
  await update(
    <ContextMenu
      items={[{ id: 'open', title: 'Open station', onPress: commit }]}
      onCommit={commit}
    >
      <View />
    </ContextMenu>
  )
  expect(items(host(interaction).props.menuItems)).toHaveLength(1)
})

test('a native context preview cannot open a recycled record, including after restoring its original ID', async () => {
  const open = vi.fn()
  const row = (id: string) => (
    <ContextMenu
      testID={id}
      preview={<View testID="preview" />}
      items={[]}
      onCommit={() => open(id)}
    >
      <View testID="station" />
    </ContextMenu>
  )
  const { host, update, close } = await mount(row('a'))
  const commit = () => {
    const props = host(interaction).props
    if (!android) return props.onCommit
    const command = action(items(props.menuItems)[0].id)
    return () => props.onMenuAction(command)
  }
  const previous = commit()
  await update(row('b'))
  const second = commit()
  await update(row('a'))
  previous()
  second()
  expect(open).not.toHaveBeenCalled()
  const current = commit()
  current()
  expect(open).toHaveBeenCalledExactlyOnceWith('a')
  await close()
  current()
  expect(open).toHaveBeenCalledOnce()
})

test.each(['ContextMenu', 'EditMenu'] as const)(
  '%s refuses to mount its trigger when the native interaction view is unregistered',
  async (name) => {
    const module = android ? 'ThestralMaterialControls' : 'ThestralInteraction'
    const getViewConfig = vi.fn((_module: string, view: string) =>
      view === interaction ? null : {}
    )
    vi.stubGlobal('expo', { modules: { ...modules }, getViewConfig })
    const Child = vi.fn(() => null)
    try {
      vi.resetModules()
      const Root = (await import('thestralui/glass/action'))[name]
      const { ThestralUIProvider: Provider, createThestralUI: makeConfig } =
        await import('thestralui/styling')
      const fresh = makeConfig(getDefaultThestralUIConfig('native'))
      await expect(
        act(async () => {
          create(
            <Provider config={fresh}>
              <Root items={[{ id: 'save', title: 'Save', onPress: vi.fn() }]}>
                <Child />
              </Root>
            </Provider>
          )
        })
      ).rejects.toThrow(
        new RegExp(
          name +
            ' on ' +
            platform +
            '.*Missing native module ' +
            module +
            '\\.' +
            interaction
        )
      )
      expect(getViewConfig).toHaveBeenCalledWith(module, interaction)
      expect(Child).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
      vi.resetModules()
    }
  }
)

test.each([
  ['Menu', Menu],
  ['ContextMenu', CompoundContextMenu],
] as const)(
  'registered %s receives the scoped trigger, open state and selected action without opening a React panel',
  async (name, Root) => {
    const open = vi.fn()
    const select = vi.fn()
    const MenuView = vi.fn(({ children }: { children?: ReactNode }) => <>{children}</>)
    const adapter = createExpoUIMenuAdapter({ MenuView })
    const scene = (
      <Root native scope="project" onOpenChange={open}>
        <Root.Trigger scope="project">
          <View testID="project-button" />
        </Root.Trigger>
        <Root.Portal scope="project">
          <Root.Content scope="project">
            <Root.Item key="archive" onSelect={select}>
              <Root.ItemTitle>Archive project</Root.ItemTitle>
            </Root.Item>
          </Root.Content>
        </Root.Portal>
      </Root>
    )
    const incomplete = { ...adapter, [name]: { ...adapter[name], Content: undefined } }
    registerNativeMenuAdapter(incomplete)
    try {
      await expect(mount(scene)).rejects.toThrow(
        /Missing native module NativeMenuAdapter/
      )
      expect(MenuView).not.toHaveBeenCalled()
      expect(open).not.toHaveBeenCalled()
    } finally {
      registerNativeMenuAdapter(adapter)
    }
    const { tree } = await mount(scene)
    const view = tree.root.findByType(MenuView)
    expect(view.findByType(View).props.testID).toBe('project-button')
    expect(view.props.shouldOpenOnLongPress).toBe(name === 'ContextMenu')
    expect(view.props.actions).toMatchObject([
      { id: 'archive', title: 'Archive project' },
    ])
    view.props.onOpenMenu()
    view.props.onPressAction({ nativeEvent: { event: 'removed' } })
    expect(select).not.toHaveBeenCalled()
    view.props.onPressAction({ nativeEvent: { event: 'archive' } })
    view.props.onCloseMenu()
    expect(select).toHaveBeenCalledOnce()
    expect(open.mock.calls).toEqual([[true], [false]])
    expect(
      tree.root.findAll(
        (child) =>
          typeof child.type === 'string' && child.props.children === 'Archive project'
      )
    ).toHaveLength(0)
  }
)

test('a rejected popup reopens on the committed item and retires the old selection on replacement', async () => {
  const change = vi.fn()
  const popup = (value: string) => (
    <PopUpButton
      value={value}
      options={[
        { value: 'walk', title: 'Walking' },
        { value: 'tram', title: 'Transit' },
      ]}
      onValueChange={change}
    />
  )
  const { host, update } = await mount(popup('walk'))
  const initial = host(button).props
  const [walk, tram] = items(initial.menuItems)
  initial.onMenuDisplay(action(walk.id))
  initial.onMenuAction(action(tram.id))
  expect(change.mock.calls).toEqual([['tram']])
  expect((initial.configuration ?? initial).title).toBe('Walking')
  expect(items(initial.menuItems).map((option) => option.state)).toEqual(['on', 'off'])
  initial.onMenuDisplay(action(walk.id))
  await update(popup('tram'))
  const accepted = host(button).props
  expect((accepted.configuration ?? accepted).title).toBe('Transit')
  expect(items(accepted.menuItems).map((option) => option.state)).toEqual(['off', 'on'])
  initial.onMenuAction(action(walk.id))
  accepted.onMenuAction(action(walk.id))
  expect(change.mock.calls).toEqual([['tram']])
  accepted.onMenuAction(action(items(accepted.menuItems)[0].id))
  expect(change.mock.calls).toEqual([['tram'], ['walk']])
})

test('nested loads keep their slot and cannot populate a reopened menu', async () => {
  const results = captureDeferredResponses()
  const pending = Promise.withResolvers<readonly MenuItem[]>()
  const oldAction = vi.fn()
  const freshAction = vi.fn()
  const nested = vi
    .fn()
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce([{ id: 'new', title: 'New', onPress: freshAction }])
  const { host } = await mount(
    <PullDownButton
      title="Trips"
      items={[
        { id: 'first', type: 'deferred', load: () => [] },
        {
          id: 'stops',
          type: 'submenu',
          title: 'Stops',
          items: [{ id: 'more', type: 'deferred', load: nested }],
        },
        { id: 'end', title: 'Done', onPress: vi.fn() },
      ]}
    />
  )
  const current = host(button).props
  const [first, submenu, last] = items(current.menuItems)
  expect(last.title).toBe('Done')
  const slot = submenu.items![0].id
  current.onMenuDisplay(action(first.id))
  await current.onMenuDeferred(request(first.id, 'root'))
  expect(nested).not.toHaveBeenCalled()
  const late = current.onMenuDeferred(request(slot, 'old'))
  current.onMenuDismiss()
  current.onMenuDisplay(action(first.id))
  await current.onMenuDeferred(request(slot, 'current'))
  pending.resolve([{ id: 'old', title: 'Old', onPress: oldAction }])
  await late
  expect(results.mock.calls.map(([key]) => key)).toEqual(['root', 'current', 'old'])
  const [fresh] = items(results.mock.calls[1][1])
  expect(fresh.id).toBe(slot + '/current/new')
  expect(items(results.mock.calls[2][1])).toEqual([])
  current.onMenuAction(action(slot + '/old/old'))
  current.onMenuAction(action(fresh.id))
  expect(oldAction).not.toHaveBeenCalled()
  expect(freshAction).toHaveBeenCalledOnce()
})
