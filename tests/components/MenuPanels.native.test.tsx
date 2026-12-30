import { createRef, useImperativeHandle, useState } from 'react'
import { createBaseMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios')
})
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, Text, View } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { usePopperContextSlow } from 'thestralui/unstyled'
import { PortalProvider } from 'thestralui/unstyled'
import { type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
async function mount(node: ReactNode) {
  const scene = (
    <ThestralUIProvider config={config} defaultTheme="dark">
      <PortalProvider shouldAddRootHost>{node}</PortalProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(scene)
    else
      tree = create(scene, {
        createNodeMock: ({ props }) => ({
          testID: (props as { testID?: string }).testID,
          measure() {},
          measureInWindow() {},
          focus() {},
        }),
      })
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})
function hosts(id: string) {
  return tree!.root.findAll((n) => typeof n.type === 'string' && n.props.testID === id)
}
function host(id: string) {
  return hosts(id)[0]
}
function style(id: string) {
  return Object.assign({}, ...[host(id).props.style].flat(Infinity))
}
async function press(id: string) {
  const node = tree!.root.findAll((n) => n.props.testID === id && n.props.onPress).at(-1)!
  await act(async () => node.props.onPress({ preventDefault() {} }))
}

test('remounting a sibling trigger leaves the open menu anchored to its opener', async () => {
  const anchor = createRef<ReturnType<typeof usePopperContextSlow>['refs']>()
  function ReadAnchor() {
    const { refs } = usePopperContextSlow('MenuContext')
    useImperativeHandle(anchor, () => refs, [refs])
    return null
  }
  const panel = (key: number) => (
    <Menu native={false}>
      <Menu.Trigger testID="opener" />
      <Menu.Trigger key={key} testID="other" />
      <ReadAnchor />
      <Menu.Content />
    </Menu>
  )
  await mount(panel(1))
  await press('opener')
  expect(anchor.current?.reference.current).toMatchObject({ testID: 'opener' })
  await mount(panel(2))
  expect(anchor.current?.reference.current).toMatchObject({ testID: 'opener' })
})

test('a rejected controlled close retains the active opener', async () => {
  const change = vi.fn()
  const panel = (open: boolean) => (
    <Menu native={false} open={open} onOpenChange={change}>
      <Menu.Trigger testID="toggle" />
      <Menu.Content testID="panel" />
    </Menu>
  )
  await mount(panel(false))
  await press('toggle')
  await mount(panel(true))
  await press('toggle')
  expect(change.mock.calls.at(-1)).toEqual([false])
  expect(host('toggle').props['aria-expanded']).toBe(true)
})
test('retained content relinquishes touches and accessibility on controlled close', async () => {
  const panel = (open: boolean) => (
    <Menu native={false} open={open}>
      <Menu.Content testID="panel" forceMount>
        <Menu.Item key="one">One</Menu.Item>
      </Menu.Content>
    </Menu>
  )
  await mount(panel(true))
  await mount(panel(false))
  expect(host('panel').props.pointerEvents ?? style('panel').pointerEvents).toBe('none')
  expect(host('panel').props['aria-hidden']).toBe(true)
})
test('a parent transition never requests a close from a closed submenu', async () => {
  const onOpenChange = vi.fn()
  const panel = (open: boolean) => (
    <Menu native={false} open={open}>
      <Menu.Content forceMount>
        <Menu.Sub open={false} onOpenChange={onOpenChange}>
          <Menu.SubTrigger key="more">More</Menu.SubTrigger>
        </Menu.Sub>
      </Menu.Content>
    </Menu>
  )
  await mount(panel(true))
  await mount(panel(false))
  await mount(panel(true))
  expect(onOpenChange).not.toHaveBeenCalled()
})

function rows(node: ReactNode) {
  return mount(
    <Menu native={false} open>
      <Menu.Content>{node}</Menu.Content>
    </Menu>
  )
}

test('inline content and subcontent mount on demand or when explicitly retained', async () => {
  const panel = (forceMount: boolean) => (
    <Menu native={false} open={false}>
      <Menu.Content testID="panel" forceMount={forceMount}>
        <Menu.Sub open={false}>
          <Menu.SubContent testID="sub" forceMount={forceMount} />
        </Menu.Sub>
      </Menu.Content>
    </Menu>
  )
  await mount(panel(false))
  expect(hosts('panel')).toHaveLength(0)
  await mount(panel(true))
  expect(hosts('panel')).toHaveLength(1)
  expect(hosts('sub')).toHaveLength(1)
  await rows(
    <Menu.Sub open={false}>
      <Menu.SubContent testID="sub" />
    </Menu.Sub>
  )
  expect(hosts('sub')).toHaveLength(0)
})

test('a submenu dispatches selection before opening and honors cancellation', async () => {
  const open = vi.fn(),
    selected = vi.fn((e?: Event) => {
      if (!e) throw new Error('missing event')
      e.preventDefault()
    })
  await rows(
    <Menu.Sub onOpenChange={open}>
      <Menu.SubTrigger key="open" testID="open" onSelect={selected}>
        Open
      </Menu.SubTrigger>
    </Menu.Sub>
  )
  await press('open')
  expect(selected).toHaveBeenCalledOnce()
  expect(open).not.toHaveBeenCalled()
})
test('native Menu reports each impending open and close before committing it', async () => {
  const { createExpoUIMenuAdapter, registerNativeMenuAdapter } =
    await import('thestralui/native')
  const { createNativeMenu } =
    await import('@thestralui/ui/components/overlays/menu/create-menu')
  const host = vi.fn((_props: { onOpenMenu(): void; onCloseMenu(): void }) => null)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: host }))
  const { Menu: Native } = createNativeMenu('Menu')
  const log: string[] = []
  await mount(
    <Native
      onOpenWillChange={(value) => log.push('will' + value)}
      onOpenChange={(value) => log.push('did' + value)}
    >
      <Native.Trigger>
        <View />
      </Native.Trigger>
      <Native.Content>
        <Native.Item key="pin">Pin</Native.Item>
      </Native.Content>
    </Native>
  )
  const props = host.mock.lastCall![0]
  props.onOpenMenu()
  props.onCloseMenu()
  expect(log).toEqual(['willtrue', 'didtrue', 'willfalse', 'didfalse'])
})

test('primitive label segments never reach a native view as bare strings', async () => {
  await rows(
    <Menu.Item key="save" testID="save">
      Save {2} files
    </Menu.Item>
  )
  expect(host('save').children.filter((child) => typeof child === 'string')).toEqual([])
  expect(JSON.stringify(tree!.toJSON())).toContain('Save ')
})

test('dark-surface titles and section labels inherit the foreground', async () => {
  await rows(
    <>
      <Text testID="foreground" color="color">
        Reference
      </Text>
      <Menu.Label testID="group">File</Menu.Label>
      <Menu.Item key="item">
        <Menu.ItemTitle testID="title">Share</Menu.ItemTitle>
      </Menu.Item>
    </>
  )
  expect(style('foreground').color).toBeTruthy()
  for (const id of ['title', 'group'])
    expect(style(id).color).toEqual(style('foreground').color)
})

test('action labels can shrink alongside an indicator', async () => {
  await rows(
    <Menu.Item key="one">
      <Menu.ItemTitle testID="title">A long action title</Menu.ItemTitle>
      <View />
    </Menu.Item>
  )
  expect(style('title').flexShrink).toBe(1)
})

test('submenus preserve caller style arrays', async () => {
  await rows(
    <Menu.Sub open>
      <Menu.SubContent testID="sub" style={[{ padding: 11 }, { padding: 13 }]} />
    </Menu.Sub>
  )
  expect(style('sub')).toMatchObject({
    paddingTop: 13,
    paddingRight: 13,
    paddingBottom: 13,
    paddingLeft: 13,
  })
})

test('a native menubar lets long captions shrink to fit the row', async () => {
  await mount(
    <Menu.TriggerGroup testID="bar">
      <Text testID="caption">A long caption that exceeds the available width</Text>
      <Text testID="fixed" flexShrink={0}>
        File
      </Text>
    </Menu.TriggerGroup>
  )
  expect(style('bar').minWidth).toBe(0)
  expect(style('caption')).toMatchObject({ flexShrink: 1, maxWidth: '100%' })
  expect(style('fixed').flexShrink).toBe(0)
})

test('an explicit RTL menubar lays out its children from the right', async () => {
  await mount(
    <Menu.TriggerGroup testID="bar" dir="rtl">
      <View />
    </Menu.TriggerGroup>
  )
  expect(style('bar').direction).toBe('rtl')
})

test('style-excluding trigger slots preserve the authored child style', async () => {
  await mount(
    <Menu native={false}>
      <Menu.Trigger asChild="except-style" style={{ width: 127 }}>
        <View testID="child" style={{ height: 30 }} />
      </Menu.Trigger>
    </Menu>
  )
  expect(style('child').height).toBe(30)
  expect(style('child').width).not.toBe(127)
})

test('a programmatically opened panel exposes its expanded trigger', async () => {
  await mount(
    <Menu native={false} open>
      <Menu.Trigger testID="toggle" />
      <Menu.Content />
    </Menu>
  )
  expect(host('toggle').props['aria-expanded']).toBe(true)
})
test('hidden commands and disclosure triggers have no native host', async () => {
  await rows(
    <>
      <Menu.Item hidden key="del" testID="del">
        Delete
      </Menu.Item>
      <Menu.Sub>
        <Menu.SubTrigger key="more" testID="more" hidden>
          More
        </Menu.SubTrigger>
      </Menu.Sub>
    </>
  )
  expect(hosts('del')).toHaveLength(0)
  expect(hosts('more')).toHaveLength(0)
})
test('checked menu choices expose native control roles', async () => {
  await rows(
    <>
      <Menu.CheckboxItem checked key="box" testID="box">
        Pin
      </Menu.CheckboxItem>
      <Menu.RadioGroup value="a">
        <Menu.RadioItem value="a" key="radio" testID="radio">
          A
        </Menu.RadioItem>
      </Menu.RadioGroup>
    </>
  )
  expect(host('box').props.role).toBe('checkbox')
  expect(host('box').props['aria-checked']).toBe(true)
  expect(host('radio').props.role).toBe('radio')
})
test('a native context opener keeps nested controls available individually', async () => {
  const { ContextMenu } =
    await import('@thestralui/ui/components/overlays/menu/context-menu')
  await mount(
    <ContextMenu native={false}>
      <ContextMenu.Trigger testID="trigger">
        <View accessible role="button" />
        <View accessible role="button" />
      </ContextMenu.Trigger>
    </ContextMenu>
  )
  expect(host('trigger').props.accessible).toBe(false)
})
test('a screen reader can invoke the native context-menu action', async () => {
  const { ContextMenu } =
    await import('@thestralui/ui/components/overlays/menu/context-menu')
  const open = vi.fn()
  await mount(
    <ContextMenu native={false} onOpenChange={open}>
      <ContextMenu.Trigger testID="trigger">
        <View />
      </ContextMenu.Trigger>
    </ContextMenu>
  )
  expect(host('trigger').props.accessibilityActions).toContainEqual(
    expect.objectContaining({ name: 'longpress' })
  )
  await act(async () =>
    host('trigger').props.onAccessibilityAction({
      nativeEvent: { actionName: 'longpress' },
    })
  )
  expect(open.mock.calls[0][0]).toBe(true)
})

test('textValue names an icon-only action', async () => {
  await rows(
    <Menu.Item key="pin" testID="pin" textValue="Pin">
      <View />
    </Menu.Item>
  )
  expect(host('pin').props['aria-label']).toBe('Pin')
})
test('an inline label names its group and respects an explicit override', async () => {
  await rows(
    <>
      <Menu.Group testID="edit">
        <Menu.Label>Edit</Menu.Label>
      </Menu.Group>
      <Menu.Group testID="file" aria-label="File actions">
        <Menu.Label>File</Menu.Label>
      </Menu.Group>
    </>
  )
  expect(host('edit').props['aria-label']).toBe('Edit')
  expect(host('file').props['aria-label']).toBe('File actions')
})
test('escape dismisses a drawn panel with screen-reader focus', async () => {
  const change = vi.fn()
  await mount(
    <Menu native={false} open onOpenChange={change}>
      <Menu.Content testID="panel" />
    </Menu>
  )
  await act(async () => host('panel').props.onAccessibilityEscape())
  expect(change).toHaveBeenCalledExactlyOnceWith(false)
})
test('each menu item has minimum native tap dimensions', async () => {
  await rows(
    <Menu.Item key="one" testID="one">
      One
    </Menu.Item>
  )
  for (const key of ['minWidth', 'minHeight'])
    expect(style('one')[key]).toBeGreaterThanOrEqual(44)
})

test('changing modality preserves a mounted editor', async () => {
  const init = vi.fn()
  function Editor() {
    useState(init)
    return <View />
  }
  const panel = (modal: boolean) => (
    <Menu native={false} modal={modal} open>
      <Menu.Content>
        <Editor />
      </Menu.Content>
    </Menu>
  )
  await mount(panel(true))
  await mount(panel(false))
  expect(init).toHaveBeenCalledOnce()
})
test('the modal backdrop offers a cancellable outside press and nonmodal menus do not block siblings', async () => {
  const change = vi.fn(),
    outside = vi.fn((e: { cancel(): void }) => e.cancel())
  const { Menu: Base } = createBaseMenu()
  const panel = (modal: boolean) => (
    <Base modal={modal} open onOpenChange={change}>
      <Base.Portal>
        <Base.Content onPointerDownOutside={outside}>
          <View />
        </Base.Content>
      </Base.Portal>
    </Base>
  )
  await mount(panel(true))
  const backdrop = () =>
    tree!.root
      .findAll((n) => n.props['aria-label'] === 'Dismiss menu' && n.props.onPress)
      .at(-1)
  await act(async () => backdrop()!.props.onPress({}))
  expect(outside).toHaveBeenCalledOnce()
  expect(change).not.toHaveBeenCalled()
  await mount(panel(false))
  expect(backdrop()).toBeUndefined()
})
test('an outer menu item used as a child trigger opens its inner menu without closing its parent', async () => {
  const child = vi.fn(),
    parent = vi.fn()
  await mount(
    <Menu native={false} open onOpenChange={parent}>
      <Menu.Content>
        <Menu native={false} onOpenChange={child}>
          <Menu.Trigger asChild>
            <Menu.Item key="more" testID="nested">
              More
            </Menu.Item>
          </Menu.Trigger>
          <Menu.Content>
            <Menu.Item key="edit">Edit</Menu.Item>
          </Menu.Content>
        </Menu>
      </Menu.Content>
    </Menu>
  )
  await press('nested')
  expect(child.mock.calls).toEqual([[true]])
  expect(parent).not.toHaveBeenCalled()
})

test('an ordinary menu item still closes its owning panel when it describes a popup', async () => {
  const change = vi.fn()
  await mount(
    <Menu native={false} open onOpenChange={change}>
      <Menu.Content>
        <Menu.Item key="more" testID="more" aria-haspopup="menu">
          More
        </Menu.Item>
      </Menu.Content>
    </Menu>
  )
  await press('more')
  expect(change.mock.calls).toEqual([[false]])
})

test('drawn menus deliver the impending change before the open change', async () => {
  const calls: string[] = []
  await mount(
    <Menu
      native={false}
      onOpenWillChange={(open) => calls.push('will' + open)}
      onOpenChange={(open) => calls.push('did' + open)}
    >
      <Menu.Trigger testID="toggle" />
    </Menu>
  )
  await press('toggle')
  await press('toggle')
  expect(calls).toEqual(['willtrue', 'didtrue', 'willfalse', 'didfalse'])
})

test('a drawn menu can opt out of the registered application adapter', async () => {
  const { createExpoUIMenuAdapter, registerNativeMenuAdapter } =
    await import('thestralui/native')
  const MenuView = vi.fn(() => null)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
  await mount(
    <>
      <Menu>
        <Menu.Trigger>
          <View />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="copy">Copy</Menu.Item>
        </Menu.Content>
      </Menu>
      <Menu native={false}>
        <Menu.Trigger testID="drawn" />
      </Menu>
    </>
  )
  expect(tree!.root.findAllByType(MenuView)).toHaveLength(1)
  expect(hosts('drawn')).toHaveLength(1)
})
