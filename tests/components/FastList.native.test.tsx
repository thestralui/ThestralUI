import * as renderList from '../../packages/integrations/rendering/legend-list/src/list.native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  installThestralUIConfig,
  ThestralUIProvider,
} from 'thestralui/styling'
import { DirectionProvider } from 'thestralui/hooks'
import { Activity, createElement } from 'react'
import { AccessibilityInfo } from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { FastList } from '@thestralui/private-ui/fast-list'
import {
  FastList as PackageList,
  type FastListProps,
} from '@thestralui/private-ui/fast-list'

const reader = vi.hoisted(() => ({
  enabled: false,
  listener: undefined as ((enabled: boolean) => void) | undefined,
  remove: vi.fn(),
}))

vi.mock('@legendapp/list/react-native', () => ({
  useIsLastItem: () => false,
  LegendList: (props: {
    ItemSeparatorComponent?: React.ComponentType<{ leadingItem: string }>
    data: string[]
    renderItem: (info: { item: string; index: number }) => React.ReactNode
  }) =>
    createElement(
      'LegendList',
      props,
      props.renderItem({ item: props.data[0], index: 0 }),
      props.ItemSeparatorComponent
        ? createElement(props.ItemSeparatorComponent, { leadingItem: 'first' })
        : null
    ),
}))
vi.mock('react-native', async (load) => {
  const rn = await load<typeof import('react-native')>()
  return {
    ...rn,
    I18nManager: { ...rn.I18nManager, isRTL: true },
    AccessibilityInfo: {
      ...rn.AccessibilityInfo,
      isScreenReaderEnabled: () => Promise.resolve(reader.enabled),
      addEventListener: (event: string, listener: (enabled: boolean) => void) => {
        if (event === 'screenReaderChanged') reader.listener = listener
        return { remove: reader.remove }
      },
    },
  }
})

const base = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...base,
  tokens: {
    ...base.tokens,
    size: { ...base.tokens.size, 4: { ...base.tokens.size[4], val: 61 } },
  },
  themes: {
    ...base.themes,
    light: { ...base.themes.light, borderColor: '#1a2b3c' },
    dark: { ...base.themes.dark, borderColor: '#aabbcc' },
  },
})
const data = ['first', 'second', 'third']
const rows = { data, renderItem: ({ item }: { item: string }) => item }
let tree: TestRenderer.ReactTestRenderer | undefined

async function render(
  element: React.ReactElement,
  theme = 'light',
  activeConfig: React.ComponentProps<typeof ThestralUIProvider>['config'] = config
) {
  const contents = (
    <ThestralUIProvider config={activeConfig} defaultTheme={theme}>
      {element}
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(contents)
    else tree = TestRenderer.create(contents)
  })
  return tree!.root.find((node) => String(node.type) === 'LegendList').props
}

beforeEach(() => {
  reader.enabled = false
  reader.listener = undefined
  reader.remove.mockClear()
})

afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})

function separatorStyle() {
  const node = tree!.root.find(
    (node) =>
      String(node.type) === 'View' &&
      node.props.accessible === false &&
      [node.props.style].flat(Infinity).some((style) => style?.backgroundColor)
  )
  return Object.assign({}, ...[node.props.style].flat(Infinity))
}

test('resolves sizing, separators and indicators through the active theme', async () => {
  const list = await render(<FastList renderList={renderList} {...rows} />)
  expect(list.recycleItems).toBe(true)
  expect(list.estimatedItemSize).toBe(61)
  expect(list.ItemSeparatorComponent).toEqual(expect.any(Function))
  expect(list.indicatorStyle).toBe('black')
  expect(separatorStyle()).toMatchObject({
    height: 1,
    backgroundColor: '#1a2b3c',
  })
  const dark = await render(<FastList renderList={renderList} {...rows} />, 'dark')
  expect(dark.indicatorStyle).toBe('white')
  expect(separatorStyle()).toMatchObject({
    height: 1,
    backgroundColor: '#aabbcc',
  })
})

test('uses the configured vertical separator and leaves horizontal chip rails clear', async () => {
  const wide = createThestralUI({
    ...base,
    tokens: { ...base.tokens, borderWidth: { 1: 3 } },
  })
  try {
    await render(<FastList renderList={renderList} {...rows} />, 'light', wide)
    expect(separatorStyle().height).toBe(3)
    const rail = await render(
      <FastList renderList={renderList} {...rows} horizontal />,
      'light',
      wide
    )
    expect(rail.ItemSeparatorComponent).toBeUndefined()
    expect(
      tree!.root.findAll(
        (node) =>
          String(node.type) === 'View' &&
          [node.props.style].flat(Infinity).some((style) => style?.backgroundColor)
      )
    ).toHaveLength(0)
    const existingRail = {
      renderList,
      ...rows,
      horizontal: true,
      ItemSeparatorComponent: null,
    } satisfies FastListProps<string>
    const packaged = await render(<PackageList {...existingRail} />, 'light', wide)
    expect(packaged.horizontal).toBe(true)
    expect(packaged.data).toEqual(data)
    expect(packaged.ItemSeparatorComponent).toBeUndefined()
  } finally {
    installThestralUIConfig(config)
  }
})

test('lets measured ticket pages own their resting offsets after a data or viewport change', async () => {
  const indices = [0, 1, 2]
  const list = await render(
    <FastList
      renderList={renderList}
      {...rows}
      horizontal
      snapToIndices={indices}
      getFixedItemSize={() => 358}
    />
  )
  expect(list.snapToIndices).toEqual(indices)
  expect(list.maintainVisibleContentPosition).toBe(false)
})

test('measures natural horizontal items without constraining them to the provisional lane width', async () => {
  const list = await render(
    <FastList
      renderList={renderList}
      data={['Performances', 'Reserved width']}
      renderItem={rows.renderItem}
      horizontal
      dir="ltr"
      style={{ height: 44 }}
      estimatedItemSize={44}
      getFixedItemSize={(_, index) => (index === 1 ? 120 : undefined)}
    />
  )
  const content = tree!.root.find(
    (node) =>
      String(node.type) === 'View' &&
      node.props.onLayout &&
      node.props.style?.flexDirection === 'row'
  )
  const slot = () =>
    tree!.root.find(
      (node) =>
        String(node.type) === 'View' &&
        [node.props.style].flat(Infinity).some((style) => style?.overflow === 'scroll')
    )
  for (const width of [103, 174, 62]) {
    await act(async () =>
      content.props.onLayout({ nativeEvent: { layout: { width, height: 44 } } })
    )
    expect([slot().props.style].flat(Infinity)).toContainEqual(
      expect.objectContaining({ minWidth: width })
    )
  }
  expect(list.renderItem({ item: 'Reserved width', index: 1 })).toBe('Reserved width')
})

test('forwards caller sizing, separator, inset, indicator and refresh choices', async () => {
  const refresh = vi.fn()
  const separator = () => null
  const fixedSize = () => 48
  const list = await render(
    <FastList
      renderList={renderList}
      {...rows}
      estimatedItemSize={46}
      getFixedItemSize={fixedSize}
      ItemSeparatorComponent={separator}
      contentInsetAdjustmentBehavior="automatic"
      indicatorStyle="white"
      onRefresh={refresh}
      refreshing
    />
  )
  expect(list).toMatchObject({
    estimatedItemSize: 46,
    getFixedItemSize: fixedSize,
    ItemSeparatorComponent: separator,
    contentInsetAdjustmentBehavior: 'automatic',
    indicatorStyle: 'white',
    refreshing: true,
  })
  list.onRefresh()
  expect(refresh).toHaveBeenCalledOnce()
})

test('uses the native RTL direction while preserving data order and accepts a local direction', async () => {
  const system = await render(<FastList renderList={renderList} {...rows} horizontal />)
  expect(system.rtl).toBe(true)
  expect(system.data).toBe(data)
  expect(system.inverted).toBeFalsy()
  const local = await render(
    <FastList renderList={renderList} {...rows} horizontal dir="ltr" />
  )
  expect(local.rtl).toBe(false)
  expect(local.data).toBe(data)
  const inherited = await render(
    <DirectionProvider dir="ltr">
      <FastList renderList={renderList} {...rows} horizontal />
    </DirectionProvider>
  )
  expect(inherited.rtl).toBe(false)
  const override = await render(
    <DirectionProvider dir="ltr">
      <FastList renderList={renderList} {...rows} horizontal dir="rtl" />
    </DirectionProvider>
  )
  expect(override.rtl).toBe(true)
})

test('keeps every horizontal item mounted while the screen reader is active', async () => {
  reader.enabled = true
  let list = await render(<FastList renderList={renderList} {...rows} horizontal />)
  expect(list.alwaysRender.top).toBe(data.length)
  expect(list.recycleItems).toBe(false)
  expect(list.data).toBe(data)

  await act(async () => reader.listener!(false))
  list = tree!.root.find((node) => String(node.type) === 'LegendList').props
  expect(list.alwaysRender?.top).toBeUndefined()
  expect(list.recycleItems).toBe(true)

  await act(async () => reader.listener!(true))
  const more = [...data, 'fourth']
  list = await render(
    <FastList renderList={renderList} {...rows} data={more} horizontal />
  )
  expect(list.alwaysRender.top).toBe(more.length)
  expect(list.recycleItems).toBe(false)
  expect(list.data).toBe(more)
  await act(async () => tree!.unmount())
  tree = undefined
  expect(reader.remove).toHaveBeenCalled()
})

test('discarded reader events and pending queries cannot change a remounted rail', async () => {
  let resolve!: (value: boolean) => void
  const query = vi
    .spyOn(AccessibilityInfo, 'isScreenReaderEnabled')
    .mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done
        })
    )
  try {
    await render(<FastList renderList={renderList} {...rows} horizontal />)
    const previous = reader.listener!
    await act(async () => previous(true))
    expect(
      tree!.root.find((node) => String(node.type) === 'LegendList').props.recycleItems
    ).toBe(false)
    await act(async () => tree!.unmount())
    tree = undefined
    expect(
      (await render(<FastList renderList={renderList} {...rows} horizontal />))
        .recycleItems
    ).toBe(true)
    await act(async () => {
      previous(true)
      resolve(true)
    })
    expect(
      tree!.root.find((node) => String(node.type) === 'LegendList').props.recycleItems
    ).toBe(true)
  } finally {
    query.mockRestore()
  }
})

test('a retained rail keeps its reading host while rechecking the native preference', async () => {
  const list = (mode: 'hidden' | 'visible') => (
    <Activity mode={mode}>
      <FastList renderList={renderList} {...rows} horizontal />
    </Activity>
  )
  reader.enabled = true
  await render(list('visible'))
  const host = tree!.root.find((node) => String(node.type) === 'LegendList')
  expect(host.props.recycleItems).toBe(false)
  await act(async () =>
    tree!.update(
      <ThestralUIProvider config={config} defaultTheme="light">
        {list('hidden')}
      </ThestralUIProvider>
    )
  )
  let resolve!: (value: boolean) => void
  const query = vi
    .spyOn(AccessibilityInfo, 'isScreenReaderEnabled')
    .mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done
        })
    )
  try {
    await render(list('visible'))
    const visible = tree!.root.find((node) => String(node.type) === 'LegendList')
    expect(visible).toBe(host)
    expect(visible.props.recycleItems).toBe(false)
    await act(async () => resolve(false))
    expect(
      tree!.root.find((node) => String(node.type) === 'LegendList').props.recycleItems
    ).toBe(true)
  } finally {
    query.mockRestore()
  }
})

test('the shared reader listener set returns to its baseline on 50 disconnects', async () => {
  const additions = vi.spyOn(Set.prototype, 'add')
  let subscribers!: Set<unknown>
  const attach = AccessibilityInfo.addEventListener
  const native = vi
    .spyOn(AccessibilityInfo, 'addEventListener')
    .mockImplementation((event, listener) => {
      // Capture the store that added its first React listener before opening this connection.
      if (event === 'screenReaderChanged')
        subscribers ??= additions.mock.contexts.at(-1) as Set<unknown>
      return attach(event, listener)
    })
  const rails = (
    <>
      <FastList renderList={renderList} {...rows} horizontal />
      <FastList renderList={renderList} {...rows} horizontal />
    </>
  )
  const scene = (mode: 'visible' | 'hidden') => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Activity mode={mode}>{rails}</Activity>
    </ThestralUIProvider>
  )
  try {
    const visit = async (pass: number) => {
      await act(async () => {
        if (tree) tree.update(scene('visible'))
        else tree = TestRenderer.create(scene('visible'))
      })
      if (pass === 0) additions.mockRestore()
      expect(subscribers.size).toBe(2)
      await act(async () => tree!.update(scene('hidden')))
      expect(subscribers.size).toBe(0)
    }
    for (let pass = 0; pass < 50; pass++) await visit(pass)
    await act(async () => tree!.unmount())
    tree = undefined
    expect(subscribers.size).toBe(0)
  } finally {
    additions.mockRestore()
    native.mockRestore()
  }
})

test('measures unusable fixed extents and adopts a measured size on resize', async () => {
  const extents = [0, -10, Number.NaN, Infinity, undefined, 17.5]
  const data = extents.map((_, index) => 'row ' + index)
  const getItemType = (_: string, index: number) => String(index % 2)
  const getSize = vi.fn((_: string, index: number, type: string | undefined) => {
    expect(type).toBe(String(index % 2))
    return extents[index]
  })
  const original = await render(
    <FastList
      renderList={renderList}
      {...rows}
      data={data}
      getItemType={getItemType}
      getFixedItemSize={getSize}
    />
  )
  expect(
    data.map((item, i) => original.getFixedItemSize(item, i, getItemType(item, i)))
  ).toEqual([undefined, undefined, undefined, undefined, undefined, 17.5])
  const unchanged = await render(
    <FastList
      renderList={renderList}
      {...rows}
      data={data}
      getItemType={getItemType}
      getFixedItemSize={getSize}
    />
  )
  expect(unchanged.getFixedItemSize).toBe(original.getFixedItemSize)
  const measured = () => 92
  const resized = await render(
    <FastList renderList={renderList} {...rows} data={data} getFixedItemSize={measured} />
  )
  expect(resized.getFixedItemSize).toBe(measured)
  expect(resized.getFixedItemSize(data[0], 0, '')).toBe(92)
})

test('checks virtualized fixed extents on demand, including beyond the initial sample', async () => {
  const data = Array.from({ length: 500 }, (_, i) => String(i))
  const getSize = vi.fn((_: string, index: number) => (index === 403 ? Number.NaN : 52))
  const list = await render(
    <FastList renderList={renderList} {...rows} data={data} getFixedItemSize={getSize} />
  )
  expect(getSize.mock.calls.length).toBeLessThan(data.length)
  expect(list.getFixedItemSize(data[403], 403, '')).toBeUndefined()
  expect(list.getFixedItemSize(data[404], 404, '')).toBe(52)
})

test('rechecks a stable sizing callback after its external measurement changes', async () => {
  let extent = 48
  const fixedSize = () => extent
  function list() {
    return (
      <FastList
        renderList={renderList}
        {...rows}
        extraData={extent}
        getFixedItemSize={fixedSize}
      />
    )
  }
  expect((await render(list())).getFixedItemSize).toBe(fixedSize)
  extent = 0
  const pending = await render(list())
  expect(pending.getFixedItemSize(data[0], 0, '')).toBeUndefined()
  extent = 72
  const ready = await render(list())
  expect(ready.getFixedItemSize).toBe(fixedSize)
  expect(ready.getFixedItemSize(data[0], 0, '')).toBe(72)
})

test('the iOS list supplies a system viewport while rails and custom backgrounds stay independent', async () => {
  const column = await render(<FastList renderList={renderList} {...rows} />)
  expect(column.style.backgroundColor).toEqual(
    require('react-native').PlatformColor?.('systemBackgroundColor')
  )
  const rail = await render(<FastList renderList={renderList} horizontal {...rows} />)
  expect(rail.style.backgroundColor).toBeUndefined()
  const overlay = await render(
    <FastList
      renderList={renderList}
      {...rows}
      style={{ backgroundColor: 'transparent' }}
    />
  )
  expect(overlay.style.backgroundColor).toBe('transparent')
})
