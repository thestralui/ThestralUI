import { getNativeCapabilities } from 'thestralui/styling'
import { isNativeHost } from './nativeRendererHost'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import {
  ActionPresentationProvider,
  useActionPresentation,
  type PresentationActions,
} from 'thestralui/glass/same-style'
import { PortalProvider } from 'thestralui/unstyled'
import { PresentationButton } from '@thestralui/ui/components/actions/button/presentation-button'
import { createRef, useImperativeHandle } from 'react'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const openChooser = vi.hoisted(() => vi.fn())
vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  return {
    ...native,
    Platform: { ...native.Platform, OS: 'android' },
    findNodeHandle: (host: { tag: number }) => host.tag,
    useWindowDimensions: () => ({ width: 393, height: 852, scale: 3, fontScale: 1 }),
    BackHandler: { addEventListener: () => ({ remove() {} }) },
  }
})

getNativeCapabilities().modules.ThestralMaterial.shareText = openChooser

test('same-style · keeps the share preview and its actions inside an Android dialog window until dismissal', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const api = createRef<PresentationActions>()
  function Venue() {
    const actions = useActionPresentation()
    useImperativeHandle(api, () => actions)
    return <View testID="venue-behind-preview" />
  }
  let tree!: ReturnType<typeof create>
  const request = {
    direct: false,
    title: 'Dinner',
    items: [{ type: 'text' as const, value: 'Amber Window' }],
  }
  const start = () => api.current!.share(request)
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  const requireView = vi.fn((_module: string, view: string) => view)
  expo.exports = { requireNativeViewManager: requireView }
  require.cache[path] = expo
  const selectShareText = vi.fn(async () => true)
  const prepareShareText = vi.fn(async () => {})
  vi.stubGlobal('expo', {
    modules: {
      ThestralMaterial: {
        presentationWindowAvailable: true,
        selectShareText,
        prepareShareText,
      },
    },
  })
  Object.assign(getNativeCapabilities().modules.ThestralMaterial, {
    selectShareText,
    prepareShareText,
  })
  const windows = () =>
    tree.root.findAll((node) => isNativeHost(node, 'MaterialPresentationWindow'))
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PortalProvider>
            <ActionPresentationProvider>
              <Venue />
            </ActionPresentationProvider>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    let result!: ReturnType<PresentationActions['share']>
    await act(async () => {
      result = start()
    })
    expect(windows()).toHaveLength(1)
    const preview = windows()[0]
    expect(requireView).toHaveBeenCalledWith(
      'ThestralMaterial',
      'MaterialPresentationWindow'
    )
    expect(preview.props.style).toMatchObject({ width: 393, height: 852 })
    await act(async () =>
      preview.props.onViewport({ nativeEvent: { width: 400, height: 600 } })
    )
    expect(windows()[0].props.style).toMatchObject({ width: 400, height: 600 })
    expect(preview.findAllByProps({ testID: 'venue-behind-preview' })).toHaveLength(0)
    expect(preview.findAllByProps({ testID: 'share-items' }).length).toBeGreaterThan(0)
    const item = preview.findAll(
      (node) =>
        typeof node.type === 'string' &&
        node.props.selectable &&
        node.props.children === 'Amber Window'
    )[0]
    expect(item.props.accessibilityActions).toContainEqual({ name: 'longpress' })
    item.props.onLayout({
      currentTarget: { tag: 101 },
      nativeEvent: { layout: { width: 300, height: 48 } },
    })
    expect(prepareShareText).toHaveBeenCalledExactlyOnceWith(101, 'Amber Window')
    expect(selectShareText).not.toHaveBeenCalled()
    for (const actionName of ['click', 'longpress']) {
      item.props.onAccessibilityAction({
        currentTarget: { tag: 101 },
        nativeEvent: { actionName },
      })
    }
    expect(selectShareText).toHaveBeenCalledExactlyOnceWith(101, 'Amber Window')
    expect(openChooser).not.toHaveBeenCalled()
    await act(async () => preview.props.onRequestClose())
    await expect(result).resolves.toEqual({ completed: false, activityType: null })
    expect(windows()).toHaveLength(0)
    expect(
      tree.root.findAllByProps({ testID: 'venue-behind-preview' }).length
    ).toBeGreaterThan(0)

    const chooser = Promise.withResolvers<{
      completed: boolean
      activityType: string | null
    }>()
    openChooser.mockReturnValueOnce(chooser.promise)
    await act(async () => {
      result = start()
    })
    const share = windows()[0]
      .findAllByProps({ testID: 'share-items' })
      .find((node) => typeof node.props.onPress === 'function')!
    let selection!: Promise<void>
    await act(async () => {
      selection = share.props.onPress()
    })
    expect(openChooser).toHaveBeenCalledOnce()
    await act(async () => windows()[0].props.onRequestClose())
    expect(windows()).toHaveLength(1)
    await act(async () => {
      chooser.resolve({ completed: true, activityType: null })
      await selection
    })
    await expect(result).resolves.toEqual({ completed: true, activityType: null })
    expect(windows()).toHaveLength(0)
  } finally {
    if (tree) await act(async () => tree.unmount())
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})

test('same-style · Android shares the full payload while showing a matching first item as one selectable heading', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const api = createRef<PresentationActions>()
  function Venue() {
    const actions = useActionPresentation()
    useImperativeHandle(api, () => actions)
    return null
  }
  let tree!: ReturnType<typeof create>
  const title = 'Amber Window'
  const url = 'outing://detail/1'
  openChooser.mockReset().mockResolvedValue({ completed: true, activityType: null })
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PortalProvider shouldAddRootHost>
            <ActionPresentationProvider>
              <Venue />
            </ActionPresentationProvider>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    await act(async () => {
      void api.current!.share({
        direct: false,
        title,
        items: [
          { type: 'text', value: title },
          { type: 'url', value: url },
        ],
      })
    })
    for (const value of [title, url]) {
      const labels = tree.root.findAll(
        (n) => isNativeHost(n, 'Text') && n.props.children === value
      )
      expect(labels).toHaveLength(1)
      expect(labels[0].props.selectable).toBe(true)
      const style = Object.assign({}, ...[labels[0].props.style].flat(Infinity))
      expect(style.minHeight).toBe(48)
    }
    const send = tree.root
      .findAllByProps({ testID: 'share-items' })
      .find((node) => typeof node.props.onPress === 'function')!
    await act(async () => send.props.onPress())
    expect(openChooser).toHaveBeenCalledExactlyOnceWith(title, title + '\n' + url, [])
  } finally {
    if (tree) await act(async () => tree.unmount())
  }
})

test.each(['light', 'dark'] as const)(
  'same-style · paints a theme-foreground ring on Android input focus in %s appearance',
  async (appearance) => {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={config} defaultTheme={appearance}>
            <PresentationButton testID="preview-action" onPress={() => {}} />
          </ThestralUIProvider>
        )
      })
      const button = () =>
        tree.root.find(
          (node) => isNativeHost(node, 'View') && node.props.testID === 'preview-action'
        )
      const paint = () => Object.assign({}, ...[button().props.style].flat(Infinity))
      const rest = paint()
      expect(rest).toMatchObject({ minWidth: 48, minHeight: 48 })
      expect(rest.outlineWidth ?? 0).toBe(0)
      await act(async () => button().props.onFocus({ nativeEvent: {} }))
      expect(paint()).toMatchObject({
        outlineWidth: 2,
        outlineStyle: 'solid',
        outlineColor: config.themes[appearance].color.val,
        outlineOffset: -2,
        minHeight: rest.minHeight,
      })
      expect(paint().borderWidth).toBe(rest.borderWidth)
      await act(async () => button().props.onBlur({ nativeEvent: {} }))
      expect(paint()).toEqual(rest)
    } finally {
      if (tree) await act(async () => tree.unmount())
    }
  }
)

test('same-style · a repeated share and a queued Cancel cannot race the active Android chooser', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const api = createRef<PresentationActions>()
  function Venue() {
    const actions = useActionPresentation()
    useImperativeHandle(api, () => actions)
    return null
  }
  let tree!: ReturnType<typeof create>
  const action = (id: string) =>
    tree.root
      .findAllByProps({ testID: id })
      .find((node) => typeof node.props.onPress === 'function')!.props.onPress
  const chooser = Promise.withResolvers<{
    completed: boolean
    activityType: string | null
  }>()
  openChooser.mockReset().mockReturnValue(chooser.promise)
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PortalProvider shouldAddRootHost>
            <ActionPresentationProvider>
              <Venue />
            </ActionPresentationProvider>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    let result!: ReturnType<PresentationActions['share']>
    await act(async () => {
      result = api.current!.share({
        direct: false,
        title: 'Dinner',
        items: [{ type: 'text', value: 'Amber Window' }],
      })
    })
    const send = action('share-items')
    const cancel = tree.root.find(
      (node) => isNativeHost(node, 'Text') && node.props.children === 'Cancel'
    )
    let parent = cancel.parent
    while (parent && typeof parent.props.onPress !== 'function') parent = parent.parent
    const close = parent!.props.onPress
    await act(async () => {
      void send()
      void send()
      close()
    })
    expect(openChooser).toHaveBeenCalledOnce()
    expect(action('share-items')).toBeDefined()
    await act(async () => {
      chooser.resolve({ completed: true, activityType: null })
      await result
    })
    await expect(result).resolves.toEqual({ completed: true, activityType: null })
    let next!: ReturnType<PresentationActions['actionSheet']>
    await act(async () => {
      next = api.current!.actionSheet({
        title: 'Next',
        actions: [{ id: 'next-place', title: 'Open' }],
      })
    })
    await act(async () => {
      close()
      void send()
    })
    expect(openChooser).toHaveBeenCalledOnce()
    await act(async () => action('next-place')())
    await expect(next).resolves.toEqual({ action: 'next-place', values: {} })
  } finally {
    chooser.resolve({ completed: true, activityType: null })
    if (tree) await act(async () => tree.unmount())
  }
})

test('same-style · an old dialog action cannot finish its replacement or leak its edited fields', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const api = createRef<PresentationActions>()
  function Venue() {
    const actions = useActionPresentation()
    useImperativeHandle(api, () => actions)
    return null
  }
  let tree!: ReturnType<typeof create>
  const action = (id: string) =>
    tree.root
      .findAllByProps({ testID: id })
      .find((node) => typeof node.props.onPress === 'function')!.props.onPress
  const open = (id: string, value: string) =>
    api.current!.alert({
      title: 'Bill',
      fields: [{ id: 'amount', value }],
      actions: [{ id, title: 'Apply' }],
    })
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PortalProvider shouldAddRootHost>
            <ActionPresentationProvider>
              <Venue />
            </ActionPresentationProvider>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    let first!: ReturnType<typeof open>
    let second!: ReturnType<typeof open>
    await act(async () => {
      first = open('first', '12')
    })
    const stale = action('first')
    await act(async () => {
      stale()
      second = open('second', '39')
    })
    await expect(first).resolves.toEqual({ action: 'first', values: { amount: '12' } })
    expect(
      tree.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'amount'
      ).props.value
    ).toBe('39')
    await act(async () => {
      stale()
    })
    await act(async () => action('second')())
    await expect(second).resolves.toEqual({ action: 'second', values: { amount: '39' } })
  } finally {
    if (tree) await act(async () => tree.unmount())
  }
})

async function openPresentationHost() {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const api = createRef<PresentationActions>()
  function Venue() {
    const actions = useActionPresentation()
    useImperativeHandle(api, () => actions)
    return null
  }
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <PortalProvider shouldAddRootHost>
          <ActionPresentationProvider>
            <Venue />
          </ActionPresentationProvider>
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
  return {
    api: api.current!,
    action: (id: string) =>
      tree.root
        .findAllByProps({ testID: id })
        .find((node) => typeof node.props.onPress === 'function')!.props.onPress,
    field: (id: string) =>
      tree.root.find((node) => typeof node.type === 'string' && node.props.testID === id)
        .props,
    unmount: () => act(async () => tree.unmount()),
  }
}

test('same-style · a displayed Android sheet returns the action shown even if the caller reuses the object', async () => {
  const host = await openPresentationHost()
  const choice = { id: 'keep', title: 'Keep' }
  try {
    let result!: ReturnType<PresentationActions['actionSheet']>
    await act(async () => {
      result = host.api.actionSheet({ title: 'Saved places', actions: [choice] })
    })
    const keep = host.action('keep')
    choice.id = 'remove'
    await act(async () => keep())
    await expect(result).resolves.toEqual({ action: 'keep', values: {} })
  } finally {
    await host.unmount()
  }
})

test('same-style · the Android chooser sends only the content shown in the preview', async () => {
  const host = await openPresentationHost()
  const item = { type: 'text' as const, value: 'Public venue' }
  const request = {
    direct: false,
    title: 'Venue',
    items: [item],
    excludedActivityTypes: ['private'],
  }
  openChooser.mockReset().mockResolvedValue({ completed: true, activityType: null })
  try {
    await act(async () => {
      void host.api.share(request)
    })
    const send = host.action('share-items')
    item.value = 'Another account'
    request.items.push({ type: 'text', value: 'Unreviewed note' })
    request.title = 'Replaced'
    request.excludedActivityTypes.length = 0
    await act(async () => send())
    expect(openChooser).toHaveBeenCalledExactlyOnceWith('Venue', 'Public venue', [
      'private',
    ])
  } finally {
    await host.unmount()
  }
})

test('same-style · two Android editor events and Apply in one turn retain the latest value of each field', async () => {
  const host = await openPresentationHost()
  try {
    let result!: ReturnType<PresentationActions['alert']>
    await act(async () => {
      result = host.api.alert({
        title: 'Booking',
        fields: [
          { id: 'guests', value: '2' },
          { id: 'time', value: '10' },
        ],
        actions: [{ id: 'apply', title: 'Apply' }],
      })
    })
    await act(async () => {
      host.field('guests').onChangeText('3')
      host.field('time').onChangeText('11')
      host.action('apply')()
    })
    await expect(result).resolves.toEqual({
      action: 'apply',
      values: { guests: '3', time: '11' },
    })
  } finally {
    await host.unmount()
  }
})

test('same-style · a queued Android share action cannot open the chooser after its provider unmounts', async () => {
  const host = await openPresentationHost()
  openChooser.mockReset().mockResolvedValue({ completed: true, activityType: null })
  let result!: ReturnType<PresentationActions['share']>
  await act(async () => {
    result = host.api.share({ direct: false, items: [{ type: 'text', value: 'Venue' }] })
  })
  const send = host.action('share-items')
  await host.unmount()
  await expect(result).resolves.toEqual({ completed: false, activityType: null })
  await act(async () => send())
  expect(openChooser).not.toHaveBeenCalled()
})

test('same-style · a retained Android presentation API dismisses requests after navigation', async () => {
  const host = await openPresentationHost()
  openChooser.mockReset().mockResolvedValue({ completed: true, activityType: null })
  await host.unmount()
  const items = [{ type: 'text' as const, value: 'Previous account' }]
  const actions = [{ id: 'delete', title: 'Delete' }]
  const dismissed = { completed: false, activityType: null }
  const cancelled = { action: null, values: {} }
  const direct = host.api.share({ direct: true, items })
  expect(openChooser).not.toHaveBeenCalled()
  await expect(direct).resolves.toEqual(dismissed)
  await expect(host.api.share({ items })).resolves.toEqual(dismissed)
  await expect(host.api.alert({ title: 'Venue', actions })).resolves.toEqual(cancelled)
  await expect(host.api.actionSheet({ title: 'Venue', actions })).resolves.toEqual(
    cancelled
  )
})
