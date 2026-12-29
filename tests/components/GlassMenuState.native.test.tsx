import { useState, createElement, createRef, useImperativeHandle } from 'react'
import { act } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { loadGlass, loadSameStyle, pressControl } from './glassNativeFixture'
import type { GlassButtonProps } from '@thestralui/glass/action'
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
let scene: Awaited<ReturnType<typeof loadGlass>> | undefined
afterEach(async () => {
  await act(async () => scene?.tree.unmount())
  scene = undefined
})
const action = {
  id: 'save',
  title: 'Save changes to this document',
  onPress: vi.fn(),
  state: 'on',
  systemImage: 'bookmark',
} as const
const item = (id: string) =>
  scene!.tree.root.find((n) => typeof n.type === 'string' && n.props.testID === id)
async function drawn(props: GlassButtonProps = {}) {
  const change = createRef<(next: GlassButtonProps) => void>()
  scene = await loadSameStyle({}, 'light', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { GlassButton } = await import('@thestralui/glass/same-style')
    function Row() {
      const [extra, set] = useState<GlassButtonProps>(props)
      useImperativeHandle(change, () => set, [])
      return <GlassButton title="Choices" testID="trigger" menu={[action]} {...extra} />
    }
    return (
      <PortalProvider shouldAddRootHost>
        <Row />
      </PortalProvider>
    )
  })
  await pressControl(item('trigger'))
  return {
    update: async (next: GlassButtonProps) => {
      await act(async () => change.current!(next))
    },
    ...scene,
  }
}
async function presented() {
  const onPress = vi.fn()
  const change = createRef<(next: boolean) => void>()
  scene = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      function Row() {
        const [disabled, set] = useState(false)
        useImperativeHandle(change, () => set, [])
        return (
          <GlassButton
            testID="native-menu"
            title="Choices"
            menu={[{ id: 'action', title: 'Action', onPress }]}
            disabled={disabled}
          />
        )
      }
      return <Row />
    }
  )
  const events = scene.tree.root.find(
    (n) => typeof n.type === 'string' && n.props.onMenuDisplay
  ).props
  const menu = android ? JSON.parse(events.menuItems) : events.menuItems
  const event = { nativeEvent: { id: menu[0].id } }
  events.onMenuDisplay(event)
  return {
    onPress,
    events,
    event,
    disable: async () => {
      await act(async () => change.current!(true))
    },
  }
}

if (!android)
  test('the generated iPad anchor identifies its actual trigger', async () => {
    scene = await loadSameStyle({}, 'light', 'regular', async () => {
      const { GlassButton } = await import('@thestralui/glass/same-style')
      return <GlassButton title="Open menu" menu={[action]} />
    })
    const trigger = scene.tree.root.find(
      (n) => typeof n.type === 'string' && n.props['aria-haspopup'] === 'menu'
    )
    expect(trigger.props.testID).toBeTruthy()
  })

test('dismissed presentations cannot call even the current menu snapshot', async () => {
  const { onPress, events, event } = await presented()
  events.onMenuDismiss?.()
  events.onMenuAction(event)
  expect(onPress).not.toHaveBeenCalled()
  events.onMenuDisplay(event)
  events.onMenuAction(event)
  expect(onPress).toHaveBeenCalledOnce()
})

test('a deferred-only menu announces pending and failed loading', async () => {
  let fail!: (error: Error) => void
  const { find } = await drawn({
    menu: [
      {
        id: 'wait',
        type: 'deferred',
        load: () =>
          new Promise((_, reject) => {
            fail = reject
          }),
      },
    ],
  })
  expect(find('Text').some((n) => n.children.includes('Loading…'))).toBe(true)
  await act(async () => fail(new Error('failed')))
  expect(find('Text').some((n) => n.children.includes('Unable to load menu.'))).toBe(true)
})

if (!android)
  test('disabling an open iOS action retires the presented callbacks', async () => {
    const { onPress, events, event, disable } = await presented()
    await disable()
    events.onMenuAction(event)
    expect(onPress).not.toHaveBeenCalled()
  })

test('drawn commands render their requested symbol', async () => {
  await drawn()
  expect(item('save').findAll((n) => n.props.name === 'bookmark').length).toBeGreaterThan(
    0
  )
})

test('a reinserted submenu starts closed', async () => {
  const menu = [
    { type: 'submenu', id: 'sub', title: 'Submenu', items: [action] },
  ] as const
  const { update } = await drawn({ menu })
  await pressControl(item('sub'))
  expect(item('sub').props.accessibilityState?.expanded).toBe(true)
  await update({ menu: [action] })
  await update({ menu })
  expect(item('sub').props.accessibilityState?.expanded).toBe(false)
})

test('material paint selects the active conditional token and fractional alpha', async () => {
  scene = await loadGlass({ GlassView: 'GlassView' }, 'light', 'regular', async () => {
    const { useMaterialColor } = await import('../glass/src/nativeAppearance')
    function Paint() {
      return createElement('paint-result', {
        value: useMaterialColor('ink/50 native:ink/37.5' as never),
      })
    }
    return <Paint />
  })
  expect(scene.find('paint-result')[0].props.value).toBe('rgba(20,19,21,0.375)')
})

test('menu anchors remain unique when analytics test IDs repeat', async () => {
  scene = await loadSameStyle({}, 'light', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { GlassButton } = await import('@thestralui/glass/same-style')
    return (
      <PortalProvider shouldAddRootHost>
        <GlassButton title="Open first" testID="shared" menu={[action]} />
        <GlassButton title="Open second" testID="shared" menu={[action]} />
      </PortalProvider>
    )
  })
  const triggers = scene.tree.root.findAll(
    (n) => typeof n.type === 'string' && n.props.testID === 'shared'
  )
  expect(triggers).toHaveLength(2)
  await pressControl(triggers[1])
  const anchor = scene.tree.root.find((n) => n.props.anchorID != null && n.props.items)
    .props.anchorID
  expect(anchor).not.toBe('shared')
  expect(anchor).toBe(android ? triggers[1].props.nativeID : triggers[1].props.testID)
  expect(anchor).not.toBe(triggers[0].props.nativeID)
})

test('the drawn menu inherits a trigger-specific RTL override', async () => {
  const { find, style } = await drawn({ direction: 'rtl' })
  const list = find('ScrollView').find((n) => n.props.role === 'menu')!
  expect(style(list).direction ?? list.props.direction ?? list.props.dir).toBe('rtl')
})

test('inherited RTL is used to fit distinct logical glass corners', async () => {
  scene = await loadSameStyle({}, 'light', 'regular', async (Glass) => {
    const { DirectionProvider } = await import('@thestralui/use-direction')
    return (
      <DirectionProvider dir="rtl">
        <Glass testID="corners" borderTopStartRadius={16} borderEndEndRadius={8} />
      </DirectionProvider>
    )
  })
  const host = item('corners')
  await act(async () =>
    host.props.onLayout({ nativeEvent: { layout: { width: 120, height: 60 } } })
  )
  expect(scene.style(host)).toMatchObject({
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 8,
  })
})

test('single-choice drawn menu entries advertise radio semantics', async () => {
  await drawn({ menuSelection: 'single' })
  const row = item('save').props
  expect(row.accessibilityRole ?? row.role).toBe('radio')
  expect(row.accessibilityState?.checked ?? row['aria-checked']).toBe(true)
})

test('a variant update preserves the drawn trigger host', async () => {
  const update = createRef<(filled: boolean) => void>()
  scene = await loadSameStyle({}, 'light', 'regular', async () => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
    function Row() {
      const [filled, set] = useState(false)
      useImperativeHandle(update, () => set, [])
      return (
        <GlassButton testID="toggle" title="Continue" filled={filled} onPress={vi.fn()} />
      )
    }
    return <Row />
  })
  const before = item('toggle')
  await act(async () => update.current!(true))
  expect(item('toggle') === before).toBe(true)
})

test('the drawn menu caption yields room to its checkmark', async () => {
  const { style } = await drawn()
  const label = item('save').find(
    (n) => typeof n.type === 'string' && n.children.includes(action.title)
  )
  expect(style(label).flexShrink).toBe(1)
})

test('the drawn inline choice title preserves its dotted underline', async () => {
  const { find, style } = await drawn({ titleUnderline: 'dotted' })
  const label = find('Text').find((n) => n.children.includes('Choices'))!
  expect(style(label)).toMatchObject({
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
  })
})

test('a submenu points toward the reading edge when closed and down when expanded', async () => {
  await drawn({
    direction: 'rtl',
    menu: [{ type: 'submenu', id: 'sub', title: 'Submenu', items: [action] }],
  })
  const mark = (name: string) => item('sub').findAll((n) => n.props.name === name)
  expect(mark(android ? 'down' : 'left').length).toBeGreaterThan(0)
  await pressControl(item('sub'))
  expect(mark(android ? 'up' : 'down').length).toBeGreaterThan(0)
})
