import { useState } from 'react'
import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { loadGlass } from './glassNativeFixture'
import { selectOnDrawnMenu } from './actionMenuFallbackFixture'

test(
  'a same-style selection menu dispatches the selected value without a native bridge',
  selectOnDrawnMenu
)

test('UIButton keeps its primary and long-press actions distinct and only loads a deferred menu when opened', async () => {
  const activate = vi.fn()
  const select = vi.fn()
  const load = vi.fn(async () => [{ id: 'save', title: 'Save', onPress: select }])
  const fail = vi.fn(async () => {
    throw new Error('Unavailable')
  })
  const resolveMenuItems = vi.fn()
  vi.stubGlobal('expo', { modules: { ThestralGlass: { resolveMenuItems } } })
  const { tree, find } = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { GlassButton, PullDownButton } = await import('@thestralui/glass/action')
      return (
        <>
          <GlassButton
            menuTrigger="longPress"
            title="Hold"
            onPress={activate}
            menu={[
              { type: 'deferred', id: 'places', load },
              { type: 'deferred', id: 'offline', load: fail },
            ]}
          />
          <PullDownButton
            title="Choices"
            onPress={activate}
            items={[
              { id: 'locked', title: 'Unavailable', onPress: select, disabled: true },
            ]}
          />
        </>
      )
    }
  )
  try {
    const [hold, pull] = find('GlassButtonView')
    expect(hold.props.menuTrigger).toBe('longPress')
    expect(pull.props.onActivate).toBeUndefined()
    hold.props.onActivate()
    expect(activate).toHaveBeenCalledOnce()
    pull.props.onMenuAction({ nativeEvent: { id: pull.props.menuItems[0].id } })
    expect(select).not.toHaveBeenCalled()
    expect(load).not.toHaveBeenCalled()
    expect(hold.props.menuItems[0]).not.toHaveProperty('load')
    await hold.props.onMenuDeferred({
      nativeEvent: { id: hold.props.menuItems[0].id, request: 'one' },
    })
    expect(load).toHaveBeenCalledOnce()
    const [request, children] = resolveMenuItems.mock.calls[0]
    expect(request).toBe('one')
    expect(children[0]).toMatchObject({ identifier: 'save', title: 'Save' })
    hold.props.onMenuAction({ nativeEvent: { id: children[0].id } })
    expect(select).toHaveBeenCalledOnce()
    await hold.props.onMenuDeferred({
      nativeEvent: { id: hold.props.menuItems[1].id, request: 'two' },
    })
    expect(resolveMenuItems).toHaveBeenLastCalledWith('two', [])
    resolveMenuItems.mockRejectedValueOnce(new Error('presentation ended'))
    await expect(
      hold.props.onMenuDeferred({
        nativeEvent: { id: hold.props.menuItems[1].id, request: 'dismissed' },
      })
    ).resolves.toBeUndefined()
    expect(resolveMenuItems).toHaveBeenLastCalledWith('dismissed', [])
  } finally {
    await act(async () => tree.unmount())
    vi.unstubAllGlobals()
  }
})

test.each([
  ['two', 'Weekend', 'single', undefined],
  ['two', 'Weekend', 'single', 'list.bullet'],
  ['', 'Choose a list', undefined, undefined],
])(
  'a UIKit popup with selection %s displays %s, selection mode %s and trigger symbol %s',
  async (value, title, selection, symbol) => {
    const change = vi.fn()
    const { tree, find } = await loadGlass(
      { NativeButton: 'GlassButtonView' },
      'light',
      'regular',
      async () => {
        const { PopUpButton } = await import('@thestralui/glass/action')
        return (
          <PopUpButton
            title="Choose a list"
            systemImage={symbol}
            options={[
              { value: 'one', title: 'Favourites' },
              { value: 'two', title: 'Weekend', systemImage: 'bookmark' },
            ]}
            value={value!}
            onValueChange={change}
          />
        )
      }
    )
    try {
      const [host] = find('GlassButtonView')
      expect(host.props.title).toBe(title)
      expect(host.props.menuSelection).toBe(selection)
      expect(host.props.systemImage).toBe(symbol)
      expect(host.props.menuItems[1].systemImage).toBe('bookmark')
      expect(
        host.props.menuItems.filter((row: { state: string }) => row.state === 'on')
      ).toHaveLength(value ? 1 : 0)
      host.props.onMenuAction({ nativeEvent: { id: host.props.menuItems[0].id } })
      expect(change).toHaveBeenCalledWith('one')
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('deferred actions use the originally presented row across renders and release callbacks on unmount', async () => {
  const first = vi.fn()
  const second = vi.fn()
  const resolveMenuItems = vi.fn()
  let finish!: () => void
  vi.stubGlobal('expo', { modules: { ThestralGlass: { resolveMenuItems } } })
  const { tree, find } = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      function Row() {
        const [page, setPage] = useState(1)
        const onPress = page === 1 ? first : second
        return (
          <>
            <GlassButton
              title="Actions"
              menu={[
                {
                  type: 'deferred',
                  id: 'related',
                  load: async () => {
                    await new Promise<void>((resolve) => {
                      finish = resolve
                    })
                    return [{ id: 'open', title: 'Open', onPress }]
                  },
                },
              ]}
            />
            <GlassButton title="Next row" onPress={() => setPage(page + 1)} />
          </>
        )
      }
      return <Row />
    }
  )
  try {
    const host = () => find('GlassButtonView')[0]
    const original = host().props.menuItems[0].id
    host().props.onMenuDisplay({ nativeEvent: { id: original } })
    const loading = host().props.onMenuDeferred({
      nativeEvent: { id: original, request: 'row' },
    })
    await act(async () => find('GlassButtonView')[1].props.onActivate())
    expect(host().props.menuItems[0].id).not.toBe(original)
    finish()
    await loading
    const action = resolveMenuItems.mock.calls[0][1][0].id
    const select = host().props.onMenuAction
    select({ nativeEvent: { id: action } })
    expect(first).toHaveBeenCalledOnce()
    expect(second).not.toHaveBeenCalled()
    const another = host().props.onMenuDeferred({
      nativeEvent: { id: host().props.menuItems[0].id, request: 'unmount' },
    })
    await act(async () => tree.unmount())
    finish()
    await another
    expect(resolveMenuItems).toHaveBeenLastCalledWith('unmount', [])
    select({ nativeEvent: { id: action } })
    expect(first).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
  }
})
