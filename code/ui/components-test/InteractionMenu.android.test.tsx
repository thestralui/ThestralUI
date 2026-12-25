import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { Text, ThestralUIProvider, View, createThestralUI } from '@thestralui/core'
import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { SelectableText } from '@thestralui/glass/action'
import { ContextMenu, EditMenu } from '@thestralui/glass/same-style'
import { PortalProvider } from '@thestralui/portal'
import TestRenderer, { act } from 'react-test-renderer'
import { Label } from 'thestralui'
import { expect, test, vi } from 'vitest'

test.each(['context', 'edit'] as const)(
  'same-style · a recycled Android %s menu retires pending holds and open actions',
  async (kind) => {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const Menu = kind === 'context' ? ContextMenu : EditMenu
    const remove = vi.fn()
    const scene = (id: string, revision = 0) => (
      <ThestralUIProvider config={config}>
        <PortalProvider shouldAddRootHost>
          <Menu
            testID={id}
            items={[
              { id: 'remove', title: 'Remove', onPress: () => remove(id, revision) },
            ]}
          >
            <Text>{id}</Text>
          </Menu>
        </PortalProvider>
      </ThestralUIProvider>
    )
    let tree!: TestRenderer.ReactTestRenderer
    vi.useFakeTimers()
    try {
      await act(async () => {
        tree = TestRenderer.create(scene('a'))
      })
      const start = (id: string) => {
        const trigger = tree.root.findAll(
          (n) => typeof n.type === 'string' && n.props.testID === id
        )[0]
        trigger.props.onTouchStart({ nativeEvent: { pageX: 22, pageY: 22 } })
      }
      const action = () =>
        tree.root.findAll((n) => n.props.testID === 'remove' && n.props.onPress)[0]?.props
          .onPress
      await act(async () => start('a'))
      await act(async () => tree.update(scene('b')))
      await act(async () => {
        vi.advanceTimersByTime(550)
      })
      expect(action()).toBeUndefined()

      await act(async () => {
        start('b')
        vi.advanceTimersByTime(550)
      })
      const queued = action()
      await act(async () => tree.update(scene('a')))
      expect(action()).toBeUndefined()
      await act(async () => {
        start('a')
        vi.advanceTimersByTime(550)
      })
      await act(async () => tree.update(scene('a', 1)))
      await act(async () => queued())
      expect(remove).not.toHaveBeenCalled()
      await act(async () => action()())
      expect(remove.mock.calls).toEqual([['a', 1]])
    } finally {
      await act(async () => tree?.unmount())
      vi.useRealTimers()
    }
  }
)

test('same-style · Android accepts exactly one preview or row activation per context menu', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const choose = vi.fn()
  let tree!: TestRenderer.ReactTestRenderer
  vi.useFakeTimers()
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config}>
          <PortalProvider shouldAddRootHost>
            <ContextMenu
              items={[{ id: 'save', title: 'Save', onPress: () => choose('save') }]}
              testID="venue"
              preview={<Text>Preview</Text>}
              commitLabel="Open venue"
              onCommit={() => choose('open')}
            >
              <Text>Venue</Text>
            </ContextMenu>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    const hold = () =>
      act(async () => {
        const trigger = tree.root.findAll(
          (n) => typeof n.type === 'string' && n.props.testID === 'venue'
        )[0]
        trigger.props.onTouchStart({ nativeEvent: { pageX: 22, pageY: 22 } })
        vi.advanceTimersByTime(550)
        trigger.props.onTouchEnd()
      })
    const preview = () =>
      tree.root.findAll(
        (n) => n.props.accessibilityLabel === 'Open venue' && n.props.onPress
      )[0].props.onPress
    const row = () =>
      tree.root.findAll((n) => n.props.testID === 'save' && n.props.onPress)[0].props
        .onPress
    await hold()
    const stale = preview()
    const save = row()
    await act(async () => {
      stale()
      stale()
      save()
    })
    expect(choose.mock.calls).toEqual([['open']])
    await hold()
    const reopen = preview()
    await act(async () => {
      stale()
      row()()
      reopen()
    })
    expect(choose.mock.calls).toEqual([['open'], ['save']])
  } finally {
    await act(async () => tree?.unmount())
    vi.useRealTimers()
  }
})

test('Android text hosts honor disabled selection and preserve Material tracking', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: TestRenderer.ReactTestRenderer
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config}>
          {[Label, Text].map((Line, index) => (
            <Line
              key={index}
              fontSize={17.25}
              style={{ fontFamily: 'sans-serif-medium' }}
              render={<SelectableText userSelect="none">Fallback</SelectableText>}
            >
              Reading list
            </Line>
          ))}
        </ThestralUIProvider>
      )
    })
    const hosts = tree.root.findAllByType('MaterialSelectableTextView' as never)
    expect(hosts).toHaveLength(2)
    for (const { props } of hosts) {
      expect(props).toMatchObject({
        text: 'Reading list',
        size: 17.25,
        fontFamily: 'sans-serif-medium',
        selectable: false,
      })
      expect(props.typography.spacing).toBeUndefined()
      expect(props.typography.lineHeight).toBeUndefined()
    }
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('same-style · an Android hold opens the drawn actions while the text stays selectable', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const save = vi.fn()
  let tree: TestRenderer.ReactTestRenderer | undefined
  vi.useFakeTimers()
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config}>
          <PortalProvider shouldAddRootHost>
            <ContextMenu
              items={[{ id: 'save', title: 'Save', onPress: save }]}
              testID="venue"
            >
              <Text>Venue</Text>
            </ContextMenu>
            <SelectableText testID="address">Lantern Quarter</SelectableText>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    expect(
      tree!.root.findAll(
        (n) =>
          String(n.type) === 'MaterialSelectableTextView' &&
          n.props.testID === 'address' &&
          n.props.selectable &&
          n.props.text === 'Lantern Quarter'
      )
    ).toHaveLength(1)
    const node = tree!.root.findAll(
      (n) => typeof n.type === 'string' && n.props.testID === 'venue'
    )[0]
    await act(async () => {
      node.props.onTouchStart({ nativeEvent: { pageX: 22, pageY: 22 } })
      vi.advanceTimersByTime(550)
    })
    const item = tree!.root.findAll(
      (n) => n.props.testID === 'save' && n.props.onPress
    )[0]
    await act(async () => item.props.onPress())
    expect(save).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree?.unmount())
    vi.useRealTimers()
  }
})

test('same-style · Android discards a queued preview press when the selected record changes', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const open = vi.fn()
  const scene = (name: string) => (
    <ThestralUIProvider config={config}>
      <PortalProvider shouldAddRootHost>
        <ContextMenu
          items={[{ id: 'save', title: 'Save', onPress: vi.fn() }]}
          testID="listing"
          preview={<Text>{name}</Text>}
          commitLabel={name}
          onCommit={() => open(name)}
        >
          <Text>Details</Text>
        </ContextMenu>
      </PortalProvider>
    </ThestralUIProvider>
  )
  let tree!: TestRenderer.ReactTestRenderer
  vi.useFakeTimers()
  try {
    await act(async () => {
      tree = TestRenderer.create(scene('Saffron'))
    })
    const trigger = tree.root.findAll(
      (n) => typeof n.type === 'string' && n.props.testID === 'listing'
    )[0]
    await act(async () => {
      trigger.props.onTouchStart({ nativeEvent: { pageX: 20, pageY: 20 } })
      vi.advanceTimersByTime(550)
      trigger.props.onTouchEnd()
    })
    const press = (label: string) =>
      tree.root.findAll((n) => n.props.accessibilityLabel === label && n.props.onPress)[0]
        .props.onPress
    const queued = press('Saffron')
    await act(async () => tree.update(scene('Amber')))
    await act(async () => queued())
    expect(open).not.toHaveBeenCalled()
    await act(async () => press('Amber')())
    expect(open.mock.calls).toEqual([['Amber']])
  } finally {
    await act(async () => tree?.unmount())
    vi.useRealTimers()
  }
})

test.each(['permission', 'preview'] as const)(
  'same-style · restoring a context %s does not revive a queued Android preview press',
  async (change) => {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const open = vi.fn()
    const preview = <Text>Venue</Text>
    const scene = (original: boolean) => (
      <ThestralUIProvider config={config}>
        <PortalProvider shouldAddRootHost>
          <ContextMenu
            testID="venue"
            items={[{ id: 'save', title: 'Save', onPress: vi.fn() }]}
            preview={original || change === 'permission' ? preview : <Text>Other</Text>}
            onCommit={original || change === 'preview' ? open : undefined}
            commitLabel="Open venue"
          >
            <Text>Details</Text>
          </ContextMenu>
        </PortalProvider>
      </ThestralUIProvider>
    )
    let tree!: TestRenderer.ReactTestRenderer
    try {
      await act(async () => {
        tree = TestRenderer.create(scene(true))
      })
      const trigger = tree.root.findAll(
        (n) => typeof n.type === 'string' && n.props.testID === 'venue'
      )[0]
      await act(async () =>
        trigger.props.onAccessibilityAction({ nativeEvent: { actionName: 'longpress' } })
      )
      const press = () =>
        tree.root.findAll(
          (n) => n.props.accessibilityLabel === 'Open venue' && n.props.onPress
        )[0].props.onPress
      const queued = press()
      await act(async () => tree.update(scene(false)))
      await act(async () => tree.update(scene(true)))
      await act(async () => queued())
      expect(open).not.toHaveBeenCalled()
      await act(async () => press()())
      expect(open).toHaveBeenCalledOnce()
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)

test('same-style · Android exposes custom Edit actions without a selection and never invents Copy', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const paste = vi.fn()
  const cut = vi.fn()
  let tree!: TestRenderer.ReactTestRenderer
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config}>
          <PortalProvider shouldAddRootHost>
            <EditMenu
              testID="edit"
              items={[
                { id: 'paste', title: 'لصق', onPress: paste },
                { id: 'cut', title: 'قص', onPress: cut, disabled: true },
              ]}
            >
              <Text accessibilityLabel="العنوان">العنوان</Text>
            </EditMenu>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    const trigger = tree.root.findAll(
      (n) => typeof n.type === 'string' && n.props.testID === 'edit'
    )[0].props
    expect(trigger.accessibilityActions).toEqual([{ name: 'longpress' }])
    expect(trigger.accessibilityLabel).toBe('العنوان, لصق, قص')
    expect(Object.assign({}, ...[trigger.style].flat(Infinity))).toMatchObject({
      minHeight: 48,
      minWidth: 48,
    })
    await act(async () =>
      trigger.onAccessibilityAction({ nativeEvent: { actionName: 'longpress' } })
    )
    expect(tree.root.findAll((n) => n.props.testID === 'selection-copy')).toHaveLength(0)
    const press = (id: string) =>
      tree.root.findAll((n) => n.props.testID === id && n.props.onPress)[0].props.onPress
    await act(async () => press('cut')())
    expect(cut).not.toHaveBeenCalled()
    expect(paste).not.toHaveBeenCalled()
    await act(async () => press('paste')())
    expect(paste).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree?.unmount())
  }
})

test.each(['hold', 'reader', 'visible', 'empty hold'] as const)(
  'same-style · an empty Android context menu retires the previous %s without replacing its child',
  async (phase) => {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const remove = vi.fn()
    const scene = (available: boolean) => (
      <ThestralUIProvider config={config}>
        <PortalProvider shouldAddRootHost>
          <ContextMenu
            testID="options"
            items={available ? [{ id: 'remove', title: 'Remove', onPress: remove }] : []}
          >
            <Text testID="name">Venue</Text>
          </ContextMenu>
        </PortalProvider>
      </ThestralUIProvider>
    )
    let tree!: TestRenderer.ReactTestRenderer
    vi.useFakeTimers()
    try {
      await act(async () => {
        tree = TestRenderer.create(scene(true))
      })
      const host = (id: string) =>
        tree.root.findAll((n) => typeof n.type === 'string' && n.props.testID === id)[0]
      const name = host('name')
      const prior = host('options').props
      const command = { nativeEvent: { actionName: 'longpress' } }
      const start = () =>
        host('options').props.onTouchStart({ nativeEvent: { pageX: 22, pageY: 22 } })
      if (phase === 'hold') await act(async () => start())
      if (phase === 'visible') {
        await act(async () => prior.onAccessibilityAction(command))
        expect(host('remove')).toBeDefined()
      }
      await act(async () => tree.update(scene(false)))
      expect(host('options').props.accessibilityActions).toBeUndefined()
      expect(
        Object.assign({}, ...[host('options').props.style].flat(Infinity))
      ).toMatchObject({
        minWidth: 48,
        minHeight: 48,
      })
      if (phase === 'empty hold') await act(async () => start())
      await act(async () => tree.update(scene(true)))
      await act(async () => {
        if (phase === 'reader') prior.onAccessibilityAction(command)
        vi.advanceTimersByTime(550)
      })
      expect(host('name')).toBe(name)
      expect(Boolean(host('remove'))).toBe(false)
      expect(remove).not.toHaveBeenCalled()
      await act(async () => host('options').props.onAccessibilityAction(command))
      expect(host('remove')).toBeDefined()
    } finally {
      await act(async () => tree?.unmount())
      vi.useRealTimers()
    }
  }
)

test('same-style · an empty Android Edit wrapper passes the hold to the outer menu without a tap', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const tap = vi.fn()
  let tree!: TestRenderer.ReactTestRenderer
  vi.useFakeTimers()
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config}>
          <PortalProvider shouldAddRootHost>
            <ContextMenu
              testID="outer"
              items={[{ id: 'share', title: 'Share', onPress: vi.fn() }]}
            >
              <EditMenu testID="inner" items={[]}>
                <View testID="field" onPress={tap} />
              </EditMenu>
            </ContextMenu>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    const host = (id: string) =>
      tree.root.findAll((n) => typeof n.type === 'string' && n.props.testID === id)[0]
        ?.props
    const down = pressEvent()
    const up = pressEvent()
    up.nativeEvent.timestamp = down.nativeEvent.timestamp + 730
    up.nativeEvent.touches = []
    await act(async () => {
      host('inner').onTouchStart(down)
      host('outer').onTouchStart(down)
      host('field').onResponderGrant(down)
      host('field').onResponderRelease(up)
      host('inner').onTouchEnd(up)
      host('outer').onTouchEnd(up)
    })
    expect(host('share')).toBeDefined()
    expect(tap).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree?.unmount())
    vi.useRealTimers()
  }
})

test.each(['deferred', 'group'] as const)(
  'same-style · Android names a %s Edit action without starting a loader',
  async (kind) => {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const paste = { id: 'paste', title: 'لصق', onPress: vi.fn() }
    const load = vi.fn(() => [paste])
    let tree!: TestRenderer.ReactTestRenderer
    try {
      await act(async () => {
        tree = TestRenderer.create(
          <ThestralUIProvider config={config}>
            <PortalProvider shouldAddRootHost>
              <EditMenu
                testID="edit"
                accessibilityLabel={kind === 'deferred' ? 'خيارات التحرير' : undefined}
                items={[
                  kind === 'deferred'
                    ? { id: 'custom', type: 'deferred', load }
                    : { id: 'custom', type: 'group', items: [paste] },
                ]}
              >
                <View />
              </EditMenu>
            </PortalProvider>
          </ThestralUIProvider>
        )
      })
      const host = (id: string) =>
        tree.root.findAll((n) => typeof n.type === 'string' && n.props.testID === id)[0]
          ?.props
      const trigger = host('edit')
      expect(trigger.accessibilityLabel).toBe(
        kind === 'deferred' ? 'خيارات التحرير' : 'لصق'
      )
      expect(load).not.toHaveBeenCalled()
      await act(async () =>
        trigger.onAccessibilityAction({ nativeEvent: { actionName: 'longpress' } })
      )
      expect(load).toHaveBeenCalledTimes(kind === 'deferred' ? 1 : 0)
      expect(host('paste')).toBeDefined()
      expect(paste.onPress).not.toHaveBeenCalled()
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)

test('same-style · Android gives equally weighted Edit and Context triggers the same Material minimum', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const items = [{ id: 'save', title: 'Save', onPress: vi.fn() }]
  const card = { flex: 1, paddingHorizontal: 10 }
  let tree!: TestRenderer.ReactTestRenderer
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config}>
          <View flexDirection="row">
            <EditMenu testID="edit" style={card} items={items}>
              <Text>Edit</Text>
            </EditMenu>
            <ContextMenu testID="context" style={card} items={items}>
              <Text>Record</Text>
            </ContextMenu>
            <ContextMenu
              testID="custom"
              style={{ ...card, minHeight: 52, justifyContent: 'flex-end' }}
              items={items}
            >
              <Text>Record</Text>
            </ContextMenu>
          </View>
        </ThestralUIProvider>
      )
    })
    const style = (id: string) => {
      const node = tree.root.findAll(
        (n) => typeof n.type === 'string' && n.props.testID === id
      )[0]
      return Object.assign({}, ...[node.props.style].flat(Infinity))
    }
    for (const id of ['edit', 'context']) {
      expect(style(id)).toMatchObject({ minWidth: 48, minHeight: 48, flex: 1 })
    }
    expect(style('context').justifyContent).toBeUndefined()
    expect(style('edit').justifyContent).toBe('center')
    expect(style('custom')).toMatchObject({ minHeight: 52, justifyContent: 'flex-end' })
  } finally {
    await act(async () => tree?.unmount())
  }
})
