import { defaultConfig } from 'thestralui/presets/v6'
import {
  createThestralUI,
  ThestralUIProvider,
  Theme,
  View,
  useTheme,
} from 'thestralui/styling'
import { createThemeUpdateState } from 'thestralui/styling'
import { Portal, PortalHost, PortalItem, PortalProvider } from 'thestralui/unstyled'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { getPortal } from 'thestralui/native'
import { useStackedZIndex } from 'thestralui/unstyled'
import { type ReactNode, useEffect } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const config = createThestralUI(defaultConfig)
const initial = { ...getPortal().state }
let tree: ReactTestRenderer | undefined
async function mount(children: ReactNode) {
  const scene = (
    <ThestralUIProvider config={config} defaultTheme="light">
      <PortalProvider rootHostName="app-window">{children}</PortalProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(scene)
    else tree = create(scene)
  })
}
function host(id: string) {
  return tree!.root.find((n) => typeof n.type === 'string' && n.props.testID === id)
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  getPortal().set(initial)
})
test('a custom app window owns the default portal destination', async () => {
  await mount(
    <Portal>
      <View testID="inner" />
    </Portal>
  )
  expect(host('inner')).toBeDefined()
})
test('a mounted provider keeps its renderer when a native portal module loads later', async () => {
  await mount(<View />)
  getPortal().set({ type: 'teleport', enabled: true })
  await mount(
    <Portal>
      <View testID="late" />
    </Portal>
  )
  expect(host('late')).toBeDefined()
})
test('hosts forward props through the theme wrappers without replacing content', async () => {
  await mount(
    <>
      <PortalHost name="side" forwardProps={{ testID: 'forwarded' }} />
      <PortalItem hostName="side">
        <View testID="original" />
      </PortalItem>
    </>
  )
  expect(host('forwarded')).toBeDefined()
})
test('the native fallback carries local theme updates across a portal', async () => {
  function Read() {
    return (
      <View
        testID="theme-color"
        accessibilityLabel={String(useTheme().background?.val)}
      />
    )
  }
  const layer = createThemeUpdateState({
    values: { background: '#0b2545' },
  }) as React.ComponentProps<typeof Theme>['_themeUpdate']
  await mount(
    <Theme _themeUpdate={layer}>
      <Portal>
        <Read />
      </Portal>
    </Theme>
  )
  expect(host('theme-color').props.accessibilityLabel).toBe('#0b2545')
})
test('a floating child stacks above the resolved parent portal level', async () => {
  function Read() {
    return (
      <View
        testID="stack-level"
        accessibilityLabel={String(useStackedZIndex({ stackZIndex: true }))}
      />
    )
  }
  await mount(
    <Portal zIndex={11000}>
      <Read />
    </Portal>
  )
  expect(Number(host('stack-level').props.accessibilityLabel)).toBeGreaterThan(11000)
})
test('an independent dialog above a sheet uses a higher portal level', async () => {
  await mount(
    <Portal zIndex={11000}>
      <Dialog open>
        <Dialog.Portal>
          <Dialog.Content testID="inner">
            <View />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </Portal>
  )
  let parent = host('inner').parent,
    highest = 0
  while (parent) {
    if (typeof parent.type === 'string')
      highest = Math.max(
        highest,
        Object.assign({}, ...[parent.props.style].flat(Infinity)).zIndex || 0
      )
    parent = parent.parent
  }
  expect(highest).toBeGreaterThan(11000)
})
test('teleport hosts retain imperative items, lifecycle callbacks and render props', async () => {
  const mountItem = vi.fn((commit: () => void) => commit())
  const removeItem = vi.fn((commit: () => void) => commit())
  vi.stubGlobal('__thestralui_teleport', {
    PortalHost: () => null,
    Portal: ({ children }: { children: ReactNode }) => children,
  })
  getPortal().set({ enabled: true, type: 'teleport' })
  const { usePortal } = await import('thestralui/unstyled')
  function Imperative() {
    const { addPortal, removePortal } = usePortal('side')
    useEffect(() => {
      addPortal('imperative', <View testID="added" />)
      return () => removePortal('imperative')
    }, [addPortal, removePortal])
    return null
  }
  const scene = (open: boolean) => (
    <>
      <PortalHost
        name="side"
        render={(children) => <View testID="side">{children}</View>}
      />
      <Imperative />
      {open && (
        <PortalItem
          hostName="side"
          handleOnMount={mountItem}
          handleOnUnmount={removeItem}
        >
          <View testID="item" />
        </PortalItem>
      )}
    </>
  )
  try {
    await mount(scene(true))
    expect(mountItem).toHaveBeenCalledOnce()
    expect(
      host('side').findAll(
        (n) => typeof n.type === 'string' && ['item', 'added'].includes(n.props.testID)
      )
    ).toHaveLength(2)
    await mount(scene(false))
    expect(removeItem).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
  }
})
test('teleport fills each window destination while named slots stay in flow', async () => {
  vi.stubGlobal('__thestralui_teleport', {
    PortalHost: 'TeleportHost',
    Portal: 'TeleportItem',
  })
  getPortal().set({ enabled: true, type: 'teleport' })
  try {
    await mount(
      <>
        <PortalHost name="inline" />
        <PortalProvider>
          <Portal>
            <View testID="panel" />
          </Portal>
        </PortalProvider>
      </>
    )
    const destinations = tree!.root.findAllByType('TeleportHost' as never)
    const root = tree!.root.findByType('TeleportItem' as never).props.hostName
    expect(root).not.toBe('app-window')
    for (const name of ['app-window', root]) {
      expect(destinations.find((n) => n.props.name === name)?.props.style).toEqual({
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
      })
    }
    const inline = tree!.root.find(
      (n) => String(n.type) === 'TeleportHost' && n.props.name === 'inline'
    )
    expect(inline.props.style).toBeUndefined()
  } finally {
    vi.unstubAllGlobals()
  }
})

test('an iOS modal portal isolates the entire teleport destination from app siblings', async () => {
  vi.stubGlobal('__thestralui_teleport', {
    PortalHost: 'TeleportHost',
    Portal: ({ children }: { children: ReactNode }) => children,
  })
  getPortal().set({ enabled: true, type: 'teleport' })
  const scene = (open: boolean) => (
    <>
      <View testID="app" />
      <Portal accessibilityViewIsModal={open} open={open}>
        <View testID="panel" />
      </Portal>
    </>
  )
  function isolated() {
    let node = tree!.root.find((n) => String(n.type) === 'TeleportHost').parent
    while (node) {
      if (typeof node.type === 'string' && node.props.accessibilityViewIsModal)
        return true
      node = node.parent
    }
    return false
  }
  try {
    await mount(scene(true))
    expect(isolated()).toBe(true)
    await mount(scene(false))
    expect(isolated()).toBe(false)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('the native portal wrapper applies caller styles', async () => {
  await mount(
    <Portal style={{ opacity: 0.47 }}>
      <View testID="inside" />
    </Portal>
  )
  let parent = host('inside').parent
  while (parent && typeof parent.type !== 'string') parent = parent.parent
  expect(Object.assign({}, ...[parent!.props.style].flat(Infinity))).toMatchObject({
    opacity: 0.47,
  })
})

test('pass-through stays at the original location even with teleport installed', async () => {
  vi.stubGlobal('__thestralui_teleport', {
    PortalHost: 'TeleportHost',
    Portal: 'TeleportItem',
  })
  getPortal().set({ enabled: true, type: 'teleport' })
  try {
    await mount(
      <Portal passThrough>
        <View testID="inline" />
      </Portal>
    )
    expect(tree!.root.findAllByType('TeleportItem' as never)).toHaveLength(0)
    expect(host('inline')).toBeDefined()
  } finally {
    vi.unstubAllGlobals()
  }
})

test('independent native providers do not compete for the global root destination', async () => {
  vi.stubGlobal('__thestralui_teleport', {
    PortalHost: 'TeleportHost',
    Portal: 'TeleportItem',
  })
  getPortal().set({ enabled: true, type: 'teleport' })
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          {['one', 'two'].map((id) => (
            <PortalProvider key={id}>
              <Portal>
                <View testID={id} />
              </Portal>
            </PortalProvider>
          ))}
        </ThestralUIProvider>
      )
    })
    const hosts = tree!.root
      .findAllByType('TeleportHost' as never)
      .map((n) => n.props.name)
    const items = tree!.root
      .findAllByType('TeleportItem' as never)
      .map((n) => n.props.hostName)
    expect(new Set(hosts).size).toBe(2)
    expect(items).toEqual(hosts)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('fallback item names and overlapping host lifetimes keep independent owners', async () => {
  const scene = (second: boolean) => (
    <>
      <PortalHost
        name="sidebar"
        render={(children) => <View testID="first">{children}</View>}
      />
      {second && (
        <PortalHost
          name="sidebar"
          render={(children) => <View testID="second">{children}</View>}
        />
      )}
      <PortalItem name="same" hostName="sidebar">
        <View testID="a" />
      </PortalItem>
      <PortalItem name="same" hostName="sidebar">
        <View testID="b" />
      </PortalItem>
    </>
  )
  for (const second of [false, true, false]) {
    await mount(scene(second))
    for (const id of ['a', 'b']) {
      const items = tree!.root.findAll(
        (n) => typeof n.type === 'string' && n.props.testID === id
      )
      expect(items).toHaveLength(1)
      expect(host(second ? 'second' : 'first').findAllByProps({ testID: id })).toContain(
        items[0]
      )
    }
  }
})

test('native teleport releases the nesting state of a button around a panel', async () => {
  const { ButtonNestingContext } =
    await import('@thestralui/ui/components/layout/stack/index')
  const { useContext } = await import('react')
  function Reading() {
    return (
      <View
        testID="nested"
        accessibilityLabel={String(useContext(ButtonNestingContext))}
      />
    )
  }
  vi.stubGlobal('__thestralui_teleport', {
    PortalHost: 'TeleportHost',
    Portal: 'TeleportItem',
  })
  getPortal().set({ enabled: true, type: 'teleport' })
  try {
    await mount(
      <ButtonNestingContext.Provider value={true}>
        <Portal>
          <Reading />
        </Portal>
      </ButtonNestingContext.Provider>
    )
    expect(host('nested').props.accessibilityLabel).toBe('false')
  } finally {
    vi.unstubAllGlobals()
  }
})
test('a fallback portal restores local RTL direction for descendants', async () => {
  const { DirectionProvider, useDirection } = await import('thestralui/hooks')
  function Reading() {
    return <View testID="reading" accessibilityLabel={useDirection()} />
  }
  await mount(
    <DirectionProvider dir="rtl">
      <Portal>
        <Reading />
      </Portal>
    </DirectionProvider>
  )
  expect(host('reading').props.accessibilityLabel).toBe('rtl')
})
