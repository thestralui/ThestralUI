import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { useEffect, useState } from 'react'
import type { Token } from '@thestralui/core'
import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { loadSameStyle, pressControl } from './glassNativeFixture'

test.each(['testID', 'nativeID'] as const)(
  'same-style · an Android pull-down menu closes when its %s changes',
  async (identity) => {
    const remove = vi.fn()
    let replace!: (id: string, revision?: number) => void
    const { tree, find } = await loadSameStyle({}, 'light', 'regular', async () => {
      const { PortalProvider } = await import('@thestralui/portal')
      const { PullDownButton } = await import('@thestralui/glass/same-style')
      function Menu() {
        const [{ id, revision }, update] = useState({ id: 'a', revision: 0 })
        useEffect(() => {
          replace = (id, revision = 0) => update({ id, revision })
        }, [])
        return (
          <PullDownButton
            testID={identity === 'testID' ? id : 'shared'}
            nativeID={identity === 'nativeID' ? id : 'shared'}
            title="Actions"
            items={[
              { id: 'remove', title: 'Remove', onPress: () => remove(id, revision) },
            ]}
          />
        )
      }
      return (
        <PortalProvider shouldAddRootHost>
          <Menu />
        </PortalProvider>
      )
    })
    try {
      const open = (id: string) =>
        pressControl(
          find('View').find(
            (n) => n.props.testID === (identity === 'testID' ? id : 'shared')
          )!
        )
      const action = () =>
        tree.root.findAll((n) => n.props.testID === 'remove' && n.props.onPress)[0]?.props
          .onPress
      await open('a')
      const queued = action()
      await act(async () => replace('b'))
      expect(action()).toBeUndefined()
      await act(async () => replace('a'))
      expect(action()).toBeUndefined()
      await open('a')
      await act(async () => replace('a', 1))
      await act(async () => queued())
      expect(remove).not.toHaveBeenCalled()
      await act(async () => action()())
      expect(remove.mock.calls).toEqual([['a', 1]])
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test.each(['light', 'dark'] as const)(
  'same-style · Android compact menus clear the reader outline around enlarged Arabic titles in %s',
  async (theme) => {
    const { tree, find, style } = await loadSameStyle({}, theme, 'regular', async () => {
      const { PullDownButton } = await import('@thestralui/glass/same-style')
      const { TypographyProvider } = await import('@thestralui/web/typography')
      const items = [{ id: 'day', title: 'الثلاثاء', onPress: vi.fn() }]
      const common = { compactHeight: 30, items, direction: 'rtl' as const }
      return (
        <TypographyProvider
          platform="android"
          language="ar-EG"
          roles={{ label: { size: 15, leading: 19 / 15 } }}
        >
          <PullDownButton {...common} testID="normal" title="التاريخ" />
          <TypographyProvider scale={2.4}>
            <PullDownButton {...common} testID="date" title="التاريخ" />
            <PullDownButton {...common} testID="chosen" title="٣ ديسمبر" />
            <PullDownButton {...common} testID="sort" title="ترتيب" />
            <PullDownButton {...common} testID="latin" title="Date" />
            <PullDownButton {...common} testID="filled" title="التاريخ" filled />
            <PullDownButton {...common} testID="icon" systemImage="calendar" />
          </TypographyProvider>
        </TypographyProvider>
      )
    })
    try {
      const host = (id: string) => find('View').find((n) => n.props.testID === id)!
      for (const id of ['normal', 'date', 'chosen', 'sort', 'latin', 'filled', 'icon']) {
        const action = host(id)
        const frame = style(action)
        const inset = ['date', 'chosen', 'sort'].includes(id) ? 6 : 0
        expect(frame.minHeight).toBe(48)
        expect(frame.paddingTop ?? frame.paddingVertical ?? 0).toBe(inset)
        expect(frame.paddingBottom ?? frame.paddingVertical ?? 0).toBe(inset)
        if (id === 'icon' || id === 'filled') continue
        const face = action.findAll(
          (n) => String(n.type) === 'View' && style(n).minHeight === 30
        )
        expect(face).toHaveLength(1)
        const text = action.findAll((n) => String(n.type) === 'Text')[0]
        expect(style(text).fontSize).toBe(id === 'normal' ? 15 : 36)
      }
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('same-style · Android rejects a queued selection after a menu loses permission and reopens', async () => {
  const select = vi.fn()
  let disable!: (value: boolean) => void
  const { tree, find } = await loadSameStyle({}, 'light', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { PullDownButton } = await import('@thestralui/glass/same-style')
    function Menu() {
      const [disabled, setDisabled] = useState(false)
      useEffect(() => {
        disable = setDisabled
      }, [])
      return (
        <PullDownButton
          disabled={disabled}
          testID="lists"
          title="Lists"
          items={[{ id: 'pin', title: 'Pin', onPress: select }]}
        />
      )
    }
    return (
      <PortalProvider shouldAddRootHost>
        <Menu />
      </PortalProvider>
    )
  })
  try {
    const open = () => pressControl(find('View').find((n) => n.props.testID === 'lists')!)
    const pin = () =>
      tree.root.findAll((n) => n.props.testID === 'pin' && n.props.onPress)[0].props
        .onPress
    await open()
    const queued = pin()
    await act(async () => disable(true))
    await act(async () => disable(false))
    await open()
    await act(async () => queued())
    expect(select).not.toHaveBeenCalled()
    await act(async () => pin()())
    expect(select).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('same-style · Android applies every rapid submenu toggle before the next render', async () => {
  const { tree, find } = await loadSameStyle({}, 'light', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { PullDownButton } = await import('@thestralui/glass/same-style')
    return (
      <PortalProvider shouldAddRootHost>
        <PullDownButton
          testID="options"
          title="Options"
          items={[
            {
              type: 'submenu',
              id: 'nearby',
              title: 'Nearby',
              items: [{ id: 'place', title: 'Place', onPress: vi.fn() }],
            },
          ]}
        />
      </PortalProvider>
    )
  })
  try {
    const control = (id: string) => find('View').find((n) => n.props.testID === id)
    await pressControl(control('options')!)
    for (const [count, expanded] of [
      [2, false],
      [3, true],
      [2, true],
      [1, false],
    ] as const) {
      const toggle = tree.root.findAll(
        (n) => n.props.testID === 'nearby' && n.props.onPress
      )[0].props.onPress
      await act(async () => {
        for (let i = 0; i < count; i++) toggle()
      })
      expect(control('nearby')!.props.accessibilityState.expanded).toBe(expanded)
      expect(Boolean(control('place'))).toBe(expanded)
    }
  } finally {
    await act(async () => tree.unmount())
  }
})

test('same-style · queued presses can commit only one drawn menu action per opening', async () => {
  const choose = vi.fn()
  const { tree, find } = await loadSameStyle({}, 'light', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { PullDownButton } = await import('@thestralui/glass/same-style')
    return (
      <PortalProvider shouldAddRootHost>
        <PullDownButton
          testID="lists"
          title="Lists"
          items={['Save', 'Share'].map((title) => ({
            id: title,
            title,
            onPress: () => choose(title),
          }))}
        />
      </PortalProvider>
    )
  })
  try {
    const open = () => pressControl(find('View').find((n) => n.props.testID === 'lists')!)
    const action = (id: string) =>
      tree.root.findAll((n) => n.props.testID === id && n.props.onPress)[0].props.onPress
    await open()
    const save = action('Save')
    const share = action('Share')
    await act(async () => {
      save()
      save()
      share()
    })
    expect(choose.mock.calls).toEqual([['Save']])
    await open()
    await act(async () => action('Share')())
    expect(choose.mock.calls).toEqual([['Save'], ['Share']])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('same-style · disabling a menu trigger dismisses it through reactivation', async () => {
  let disable!: (value: boolean) => void
  const { tree, find } = await loadSameStyle({}, 'light', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { PullDownButton } = await import('@thestralui/glass/same-style')
    function Menu() {
      const [disabled, setDisabled] = useState(false)
      useEffect(() => {
        disable = setDisabled
      }, [])
      return (
        <PullDownButton
          disabled={disabled}
          testID="lists"
          title="Lists"
          items={[{ id: 'pin', title: 'Pin', onPress: vi.fn() }]}
        />
      )
    }
    return (
      <PortalProvider shouldAddRootHost>
        <Menu />
      </PortalProvider>
    )
  })
  try {
    const control = (id: string) => find('View').find((n) => n.props.testID === id)
    await pressControl(control('lists')!)
    expect(control('pin')).toBeDefined()
    await act(async () => disable(true))
    expect(control('pin')).toBeUndefined()
    await act(async () => disable(false))
    expect(Boolean(control('pin'))).toBe(false)
    await pressControl(control('lists')!)
    expect(control('pin')).toBeDefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('same-style · deferred actions from a replaced list cannot run during loading or after failure', async () => {
  let replace!: (value: number) => void
  let fail!: (error: Error) => void
  const pending = new Promise<never>((_, reject) => {
    fail = reject
  })
  const original = vi.fn()
  const loaders = [
    async () => [{ id: 'prior', title: 'Prior list', onPress: original }],
    () => pending,
    async () => [{ id: 'current', title: 'Current list', onPress: vi.fn() }],
  ]
  const { tree, find } = await loadSameStyle({}, 'light', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { PullDownButton } = await import('@thestralui/glass/same-style')
    function Menu() {
      const [source, setSource] = useState(0)
      useEffect(() => {
        replace = setSource
      }, [])
      return (
        <PullDownButton
          testID="lists"
          title="Lists"
          items={[{ id: 'options', type: 'deferred', load: loaders[source] }]}
        />
      )
    }
    return (
      <PortalProvider shouldAddRootHost>
        <Menu />
      </PortalProvider>
    )
  })
  try {
    const control = (id: string) => find('View').find((n) => n.props.testID === id)
    await pressControl(control('lists')!)
    expect(control('prior')).toBeDefined()
    const queued = tree.root.findAll(
      (n) => n.props.testID === 'prior' && n.props.onPress
    )[0].props.onPress
    await act(async () => replace(1))
    expect(Boolean(control('prior'))).toBe(false)
    await act(async () => queued())
    expect(original).not.toHaveBeenCalled()
    await act(async () => fail(new Error('Offline')))
    expect(Boolean(control('prior'))).toBe(false)
    await act(async () => queued())
    await act(async () => replace(2))
    await act(async () => queued())
    expect(control('current')).toBeDefined()
    expect(original).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('same-style · the Android submenu icon follows expansion without mirroring vertical arrows', async () => {
  const { tree, find } = await loadSameStyle({}, 'light', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { PullDownButton } = await import('@thestralui/glass/same-style')
    return (
      <PortalProvider shouldAddRootHost>
        <PullDownButton
          testID="options"
          title="Options"
          items={[
            {
              type: 'submenu',
              id: 'nearby',
              title: 'Nearby',
              items: [{ id: 'place', title: 'Place', onPress: vi.fn() }],
            },
          ]}
        />
      </PortalProvider>
    )
  })
  try {
    await pressControl(find('View').find((n) => n.props.testID === 'options')!)
    const row = () => find('View').find((n) => n.props.testID === 'nearby')!
    for (const expanded of [false, true, false]) {
      expect(row().props.accessibilityState.expanded).toBe(expanded)
      const icon = row().findAll((n) => n.props.testID?.startsWith('symbol-'))[0]
      expect(icon.props.testID).toBe(expanded ? 'symbol-up' : 'symbol-down')
      expect(Boolean(find('View').find((n) => n.props.testID === 'place'))).toBe(expanded)
      await pressControl(row())
    }
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each([1, 2.4])(
  'same-style · Android menu rows keep room for a deferred group and a trailing action at %sx',
  async (scale) => {
    const { tree, find, style } = await loadSameStyle(
      {},
      'light',
      'regular',
      async () => {
        const { PortalProvider } = await import('@thestralui/portal')
        const { PullDownButton } = await import('@thestralui/glass/same-style')
        const { TypographyProvider } = await import('@thestralui/web/typography')
        return (
          <TypographyProvider
            platform="android"
            roles={{ body: { size: 14, leading: 20 / 14 } }}
            scale={scale}
          >
            <PortalProvider shouldAddRootHost>
              <PullDownButton
                testID="options"
                title="Options"
                items={[
                  {
                    type: 'submenu',
                    id: 'nearby',
                    title: 'Nearby',
                    items: [
                      {
                        type: 'deferred',
                        id: 'places',
                        load: async () => [
                          { id: 'venue', title: 'Venue', onPress: vi.fn() },
                        ],
                      },
                    ],
                  },
                  { id: 'remove', title: 'إزالة', disabled: true, onPress: vi.fn() },
                ]}
              />
            </PortalProvider>
          </TypographyProvider>
        )
      }
    )
    try {
      const { getTokenValue } = await import('@thestralui/core')
      const horizontal = getTokenValue('3' as Token, 'space')
      const vertical = getTokenValue((scale === 1 ? '3' : '2') as Token, 'space')
      const row = (id: string) => find('View').find((node) => node.props.testID === id)!
      await pressControl(row('options'))
      await pressControl(row('nearby'))
      const disclosure = row('nearby').findAll(
        (node) => node.props.testID === 'symbol-up'
      )[0]
      expect(disclosure.props.size).toBe(scale === 1 ? 14 : 32)
      for (const id of ['nearby', 'venue', 'remove']) {
        const target = row(id)
        const text = target.findAll((node) => String(node.type) === 'Text')[0]
        const ink = style(text)
        expect(style(target).minHeight).toBeGreaterThanOrEqual(48)
        expect(ink.fontSize).toBeCloseTo(14 * scale)
        expect(ink.flexShrink).toBe(1)
        expect(ink.paddingLeft).toBe(horizontal)
        expect(ink.paddingRight).toBe(horizontal)
        expect(ink.paddingTop).toBe(vertical)
        expect(ink.paddingBottom).toBe(ink.paddingTop)
      }
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test.each([
  ['light', 1, 'Get credit after a reservation'],
  ['dark', 2.4, 'استردّ جزءًا من قيمة الحجز بعد إتمام الدفع'],
] as const)(
  'same-style · the Android edit selection uses the %s menu text and insets',
  async (theme, scale, offer) => {
    const { tree, find, style } = await loadSameStyle(
      {},
      theme,
      'regular',
      async (_, View) => {
        const { PortalProvider } = await import('@thestralui/portal')
        const { EditMenu } = await import('@thestralui/glass/same-style')
        const { TypographyProvider } = await import('@thestralui/web/typography')
        return (
          <TypographyProvider
            platform="android"
            scale={scale}
            roles={{ body: { size: 14, leading: 20 / 14 } }}
          >
            <PortalProvider shouldAddRootHost>
              <EditMenu testID="offer" selectedText={offer} items={[]}>
                <View />
              </EditMenu>
            </PortalProvider>
          </TypographyProvider>
        )
      }
    )
    vi.useFakeTimers()
    try {
      const trigger = find('View').find((item) => item.props.testID === 'offer')!
      expect(style(trigger)).toMatchObject({ minHeight: 48, justifyContent: 'center' })
      expect(trigger.props.accessibilityLabel).toBe(offer)
      expect(trigger.props.accessibilityActions).toContainEqual({ name: 'longpress' })
      await act(async () => {
        trigger.props.onTouchStart({ nativeEvent: { pageX: 22, pageY: 22 } })
        vi.advanceTimersByTime(550)
        trigger.props.onTouchEnd()
      })
      const header = find('Text').find((item) => item.props.children === offer)!
      const action = find('Text').find((item) => item.props.children === 'Copy')!
      const ink = style(header)
      const copy = style(action)
      expect(header.props.selectable).toBe(true)
      expect(header.props.numberOfLines).toBeUndefined()
      expect(ink.minHeight).toBeGreaterThanOrEqual(48)
      expect(ink.height).toBeUndefined()
      expect(ink.textAlignVertical).toBe('center')
      expect(copy.color).toBeTruthy()
      expect(ink.color).toBe(copy.color)
      expect(ink.fontSize).toBeCloseTo(14 * scale)
      expect(ink.lineHeight).toBe(copy.lineHeight)
      expect(ink.paddingLeft).toBe(copy.paddingLeft)
      expect(ink.paddingRight).toBe(copy.paddingRight)
      expect(ink.paddingBottom).toBeGreaterThan(0)
    } finally {
      vi.useRealTimers()
      await act(async () => tree.unmount())
    }
  }
)

test('same-style · Android reader commands change the actual submenu and load its children once', async () => {
  const choose = vi.fn()
  const load = vi.fn(async () => [{ id: 'place', title: 'Place', onPress: choose }])
  const { tree, find } = await loadSameStyle({}, 'dark', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { PullDownButton } = await import('@thestralui/glass/same-style')
    return (
      <PortalProvider shouldAddRootHost>
        <PullDownButton
          testID="options"
          title="Options"
          items={[
            {
              type: 'submenu',
              id: 'nearby',
              title: 'بالقرب منك',
              items: [{ type: 'deferred', id: 'places', load }],
            },
            {
              type: 'submenu',
              id: 'saved',
              title: 'Saved',
              items: [{ id: 'home', title: 'Home', onPress: choose }],
            },
          ]}
        />
      </PortalProvider>
    )
  })
  try {
    const host = (id: string) => find('View').find((n) => n.props.testID === id)
    await pressControl(host('options')!)
    const row = () => host('nearby')!.props
    const check = (expanded: boolean) => {
      expect(row().accessibilityState.expanded).toBe(expanded)
      // Registering activate on Android would coalesce two fast reader clicks.
      expect(row().accessibilityActions).toEqual([
        { name: expanded ? 'collapse' : 'expand' },
      ])
      expect(row().onClick).toBeTypeOf('function')
      expect(Boolean(host('place'))).toBe(expanded)
    }
    const event = (actionName: string) => ({ nativeEvent: { actionName } })
    const send = (...commands: string[]) =>
      act(async () => {
        for (const command of commands) {
          if (command === 'activate') row().onClick(pressEvent())
          else row().onAccessibilityAction(event(command))
        }
      })
    check(false)
    await send('activate')
    check(true)
    const collapse = row().onAccessibilityAction
    await send('collapse', 'collapse')
    check(false)
    await send('expand', 'expand')
    check(true)
    await send('activate', 'activate', 'unrelated')
    check(true)
    expect(load).toHaveBeenCalledTimes(2)
    await pressControl(host('saved')!)
    await act(async () => collapse(event('collapse')))
    expect(host('home')).toBeDefined()
    check(false)
    const queued = row().onAccessibilityAction
    await pressControl(host('home')!)
    await pressControl(host('options')!)
    await act(async () => queued(event('expand')))
    check(false)
    await send('activate')
    await pressControl(host('place')!)
    expect(choose).toHaveBeenCalledTimes(2)
    expect(host('nearby')).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('same-style · Android reader expansion and long press open a menu without invoking its primary action', async () => {
  const save = vi.fn()
  const custom = vi.fn()
  let disable!: (value: boolean) => void
  const { tree, find } = await loadSameStyle({}, 'light', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { GlassButton } = await import('@thestralui/glass/same-style')
    function Menu() {
      const [disabled, setDisabled] = useState(false)
      useEffect(() => {
        disable = setDisabled
      }, [])
      return (
        <GlassButton
          testID="save"
          title="Save"
          disabled={disabled}
          menuTrigger="longPress"
          onPress={save}
          menu={[{ id: 'pin', title: 'Pin', onPress: vi.fn() }]}
          accessibilityActions={[{ name: 'copy' }]}
          onAccessibilityAction={custom}
        />
      )
    }
    return (
      <PortalProvider shouldAddRootHost>
        <Menu />
      </PortalProvider>
    )
  })
  try {
    const host = (id: string) => find('View').find((n) => n.props.testID === id)
    const trigger = () => host('save')!.props
    const event = (actionName: string) => ({ nativeEvent: { actionName } })
    const send = (name: string) =>
      act(async () => trigger().onAccessibilityAction(event(name)))
    expect(trigger().accessibilityActions).toContainEqual({ name: 'longpress' })
    expect(trigger().accessibilityActions).toContainEqual({ name: 'expand' })
    await send('copy')
    expect(custom).toHaveBeenCalledExactlyOnceWith(event('copy'))
    await send('expand')
    expect(host('pin')).toBeDefined()
    expect(trigger().accessibilityActions).toContainEqual({ name: 'collapse' })
    await send('collapse')
    expect(host('pin')).toBeUndefined()
    await send('longpress')
    expect(host('pin')).toBeDefined()
    await send('collapse')
    const stale = trigger().onAccessibilityAction
    const prior = host('save')
    await act(async () => disable(true))
    expect(host('save')).not.toBe(prior)
    expect(trigger()['aria-expanded']).toBeUndefined()
    expect(trigger().accessibilityActions).toEqual([{ name: 'copy' }])
    await act(async () => disable(false))
    await act(async () => stale(event('longpress')))
    expect(host('pin')).toBeUndefined()
    expect(custom).toHaveBeenCalledOnce()
    expect(save).not.toHaveBeenCalled()
    await pressControl(host('save')!)
    expect(save).toHaveBeenCalledOnce()
    expect(host('pin')).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('same-style · Android labelled menu commands work without a custom accessibility handler', async () => {
  const { tree, find } = await loadSameStyle({}, 'light', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { GlassButton } = await import('@thestralui/glass/same-style')
    return (
      <PortalProvider shouldAddRootHost>
        <GlassButton
          testID="options"
          title="Options"
          menuTrigger="longPress"
          accessibilityActions={[
            { name: 'expand', label: 'Show options' },
            { name: 'collapse', label: 'Hide options' },
            { name: 'longpress', label: 'More options' },
          ]}
          menu={[{ id: 'pin', title: 'Pin', onPress: vi.fn() }]}
        />
      </PortalProvider>
    )
  })
  try {
    const host = (id: string) => find('View').find((n) => n.props.testID === id)
    const trigger = () => host('options')!.props
    const reader = (actionName: string) =>
      act(async () => trigger().onAccessibilityAction({ nativeEvent: { actionName } }))
    for (const name of ['expand', 'longpress']) {
      expect(trigger().accessibilityActions).toEqual([
        { name: 'expand', label: 'Show options' },
        { name: 'longpress', label: 'More options' },
      ])
      await reader(name)
      expect(host('pin')).toBeDefined()
      expect(trigger().accessibilityActions).toEqual([
        { name: 'collapse', label: 'Hide options' },
      ])
      await reader('collapse')
      expect(host('pin')).toBeUndefined()
    }
  } finally {
    await act(async () => tree.unmount())
  }
})

test('same-style · an Android reader can open the Edit menu without a touch or an implicit copy', async () => {
  const share = vi.fn()
  const { tree, find } = await loadSameStyle({}, 'dark', 'regular', async (_, View) => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { EditMenu } = await import('@thestralui/glass/same-style')
    return (
      <PortalProvider shouldAddRootHost>
        <EditMenu
          testID="offer"
          selectedText="Weekend"
          items={[{ id: 'share', title: 'Share', onPress: share }]}
        >
          <View />
        </EditMenu>
      </PortalProvider>
    )
  })
  try {
    const host = (id: string) => find('View').find((item) => item.props.testID === id)
    const send = (actionName: string) =>
      act(async () =>
        host('offer')!.props.onAccessibilityAction({ nativeEvent: { actionName } })
      )
    await send('activate')
    expect(host('selection-copy')).toBeUndefined()
    await send('longpress')
    expect(host('selection-copy')).toBeDefined()
    expect(share).not.toHaveBeenCalled()
    await pressControl(host('share')!)
    expect(share).toHaveBeenCalledOnce()
    expect(host('selection-copy')).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('same-style · returning to a deferred source cannot revive retired actions while it reloads', async () => {
  const remove = vi.fn()
  const save = vi.fn()
  let swap!: (value: number) => void
  let finish!: () => void
  const second = new Promise<{ id: string; title: string; onPress: () => void }[]>(
    (resolve) => {
      finish = () => resolve([{ id: 'save', title: 'Save', onPress: save }])
    }
  )
  const source = vi
    .fn()
    .mockResolvedValueOnce([{ id: 'remove', title: 'Remove', onPress: remove }])
    .mockReturnValue(second)
  let fail!: (error: Error) => void
  const other = new Promise<never>((_, reject) => {
    fail = reject
  })
  const loaders = [source, () => other]
  const { tree, find } = await loadSameStyle({}, 'dark', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { PullDownButton } = await import('@thestralui/glass/same-style')
    function Menu() {
      const [index, setIndex] = useState(0)
      useEffect(() => {
        swap = setIndex
      }, [])
      return (
        <PullDownButton
          testID="lists"
          title="Lists"
          items={[{ id: 'options', type: 'deferred', load: loaders[index] }]}
        />
      )
    }
    return (
      <PortalProvider shouldAddRootHost>
        <Menu />
      </PortalProvider>
    )
  })
  try {
    const host = (id: string) => find('View').find((item) => item.props.testID === id)
    await pressControl(host('lists')!)
    expect(host('remove')).toBeDefined()
    await act(async () => swap(1))
    expect(host('remove')).toBeUndefined()
    await act(async () => swap(0))
    expect(source).toHaveBeenCalledTimes(2)
    if (host('remove')) await pressControl(host('remove')!)
    expect(remove).not.toHaveBeenCalled()
    expect(host('remove')).toBeUndefined()
    await act(async () => finish())
    expect(host('save')).toBeDefined()
    await act(async () => fail(new Error('Offline')))
    await pressControl(host('save')!)
    expect(save).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['hold', 'reader', 'reader after return', 'visible'] as const)(
  'same-style · a replaced Android selection retires the previous Edit %s',
  async (phase) => {
    const share = vi.fn()
    let replace!: (value: string) => void
    const { tree, find } = await loadSameStyle(
      {},
      'light',
      'regular',
      async (_, View) => {
        const { PortalProvider } = await import('@thestralui/portal')
        const { EditMenu } = await import('@thestralui/glass/same-style')
        function Menu() {
          const [selection, update] = useState('First')
          useEffect(() => {
            replace = update
          }, [])
          return (
            <EditMenu
              testID="offer"
              selectedText={selection}
              items={[{ id: 'share', title: 'Share', onPress: () => share(selection) }]}
            >
              <View testID="field" />
            </EditMenu>
          )
        }
        return (
          <PortalProvider shouldAddRootHost>
            <Menu />
          </PortalProvider>
        )
      }
    )
    vi.useFakeTimers()
    try {
      const host = (id: string) => find('View').find((item) => item.props.testID === id)
      const field = host('field')
      const prior = host('offer')!.props
      const command = { nativeEvent: { actionName: 'longpress' } }
      if (phase === 'hold') {
        await act(async () => {
          prior.onTouchStart({ nativeEvent: { pageX: 22, pageY: 22 } })
          vi.advanceTimersByTime(400)
        })
      } else if (phase === 'visible') {
        await act(async () => prior.onAccessibilityAction(command))
        expect(host('share')).toBeDefined()
      }
      if (phase === 'reader after return') {
        await act(async () => replace('Second'))
        await act(async () => replace('First'))
      } else {
        await act(async () => replace('Second'))
      }
      await act(async () => {
        if (phase.startsWith('reader')) prior.onAccessibilityAction(command)
        vi.advanceTimersByTime(550)
      })
      expect(host('field')).toBe(field)
      expect(Boolean(host('share'))).toBe(false)
      expect(share).not.toHaveBeenCalled()
      await act(async () => host('offer')!.props.onAccessibilityAction(command))
      await pressControl(host('share')!)
      expect(share.mock.calls).toEqual([
        [phase === 'reader after return' ? 'First' : 'Second'],
      ])
    } finally {
      vi.useRealTimers()
      await act(async () => tree.unmount())
    }
  }
)

test('same-style · removing an Android Edit trigger cancels pending holds and retires old commands', async () => {
  let show!: (visible: boolean) => void
  const choose = vi.fn()
  const { tree, find } = await loadSameStyle({}, 'light', 'regular', async (_, View) => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { EditMenu } = await import('@thestralui/glass/same-style')
    function Menu() {
      const [visible, update] = useState(true)
      useEffect(() => {
        show = update
      }, [])
      return visible ? (
        <EditMenu
          testID="offer"
          selectedText="Offer"
          items={[{ id: 'share', title: 'Share', onPress: choose }]}
        >
          <View />
        </EditMenu>
      ) : null
    }
    return (
      <PortalProvider shouldAddRootHost>
        <Menu />
      </PortalProvider>
    )
  })
  vi.useFakeTimers()
  try {
    const host = (id: string) => find('View').find((item) => item.props.testID === id)
    const previous = host('offer')!.props
    const command = { nativeEvent: { actionName: 'longpress' } }
    await act(async () =>
      previous.onTouchStart({ nativeEvent: { pageX: 22, pageY: 22 } })
    )
    await act(async () => show(false))
    await act(async () => show(true))
    await act(async () => {
      previous.onAccessibilityAction(command)
      vi.advanceTimersByTime(600)
    })
    expect(host('share')).toBeUndefined()
    await act(async () => host('offer')!.props.onAccessibilityAction(command))
    const queued = tree.root.findAll(
      (n) => n.props.testID === 'share' && n.props.onPress
    )[0].props.onPress
    await act(async () => show(false))
    await act(async () => show(true))
    await act(async () => host('offer')!.props.onAccessibilityAction(command))
    await act(async () => queued())
    expect(choose).not.toHaveBeenCalled()
    await pressControl(host('share')!)
    expect(choose).toHaveBeenCalledOnce()
  } finally {
    vi.useRealTimers()
    await act(async () => tree.unmount())
  }
})

test('same-style · a restored Android menu row rejects a command queued before it was disabled', async () => {
  const remove = vi.fn()
  const enabled = { id: 'remove', title: 'Remove', onPress: remove }
  const denied = { ...enabled, disabled: true }
  let disable!: (value: boolean) => void
  const { tree, find } = await loadSameStyle({}, 'dark', 'regular', async () => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { PullDownButton } = await import('@thestralui/glass/same-style')
    function Menu() {
      const [disabled, update] = useState(false)
      useEffect(() => {
        disable = update
      }, [])
      return (
        <PullDownButton
          testID="lists"
          title="Lists"
          items={[disabled ? denied : enabled]}
        />
      )
    }
    return (
      <PortalProvider shouldAddRootHost>
        <Menu />
      </PortalProvider>
    )
  })
  try {
    const host = (id: string) => find('View').find((item) => item.props.testID === id)
    await pressControl(host('lists')!)
    const original = host('remove')
    const queued = tree.root.findAll(
      (n) => n.props.testID === 'remove' && n.props.onPress
    )[0].props.onPress
    await act(async () => disable(true))
    await act(async () => queued())
    expect(remove).not.toHaveBeenCalled()
    await act(async () => disable(false))
    await act(async () => queued())
    expect(remove).not.toHaveBeenCalled()
    expect(host('remove')).not.toBe(original)
    await pressControl(host('remove')!)
    expect(remove).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('same-style · Android context Long click preserves the child and commits a single menu choice', async () => {
  const open = vi.fn()
  const save = vi.fn()
  const { tree, find } = await loadSameStyle({}, 'dark', 'regular', async (_, View) => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { ContextMenu } = await import('@thestralui/glass/same-style')
    return (
      <PortalProvider shouldAddRootHost>
        <ContextMenu
          testID="venue-menu"
          commitLabel="فتح"
          onCommit={open}
          items={[
            { id: 'open', title: 'فتح', onPress: open },
            { id: 'save', title: 'حفظ', onPress: save },
          ]}
        >
          <View testID="venue" accessibilityLabel="المطعم" role="button" onPress={open} />
        </ContextMenu>
      </PortalProvider>
    )
  })
  try {
    const host = (id: string) => find('View').find((item) => item.props.testID === id)
    const trigger = host('venue-menu')!.props
    expect(trigger.accessibilityLabel).toBe('المطعم, فتح, حفظ')
    expect(trigger.importantForAccessibility).toBe('yes')
    expect(trigger.accessibilityActions).toEqual([{ name: 'longpress' }])
    expect(host('venue')!.props.accessibilityLabel).toBe('المطعم')
    const command = (actionName: string) =>
      trigger.onAccessibilityAction({ nativeEvent: { actionName } })
    await act(async () => command('activate'))
    expect(host('save')).toBeUndefined()
    await act(async () => {
      command('longpress')
      command('longpress')
    })
    expect(open).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
    const action = (id: string) =>
      tree.root.findAll((n) => n.props.testID === id && n.props.onPress)[0].props.onPress
    const choose = action('save')
    const stale = action('open')
    await act(async () => {
      choose()
      stale()
    })
    expect(save).toHaveBeenCalledOnce()
    expect(open).not.toHaveBeenCalled()
    await act(async () => command('longpress'))
    expect(host('save')).toBeUndefined()
    await pressControl(host('venue')!)
    expect(open).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('same-style · Android context actions keep a deferred menu named and lazy', async () => {
  const load = vi.fn(() => [{ id: 'save', title: 'حفظ', onPress: vi.fn() }])
  const { tree, find } = await loadSameStyle({}, 'dark', 'regular', async (_, View) => {
    const { PortalProvider } = await import('@thestralui/portal')
    const { ContextMenu } = await import('@thestralui/glass/same-style')
    return (
      <PortalProvider shouldAddRootHost>
        <ContextMenu
          accessibilityLabel="خيارات المطعم"
          testID="deferred-menu"
          items={[{ id: 'options', type: 'deferred', load }]}
        >
          <View testID="preview" />
        </ContextMenu>
      </PortalProvider>
    )
  })
  try {
    const trigger = find('View').find((n) => n.props.testID === 'deferred-menu')!.props
    expect(trigger.accessibilityLabel).toBe('خيارات المطعم')
    expect(trigger.accessibilityActions).toEqual([{ name: 'longpress' }])
    expect(load).not.toHaveBeenCalled()
    await act(async () => {
      trigger.onAccessibilityAction({ nativeEvent: { actionName: 'longpress' } })
    })
    expect(load).toHaveBeenCalledOnce()
    expect(find('View').some((n) => n.props.testID === 'save')).toBe(true)
  } finally {
    await act(async () => tree.unmount())
  }
})
