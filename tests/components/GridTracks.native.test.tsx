import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { ResponsiveGrid, YStack } from '@thestralui/ui/components/layout/stack/index'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})
const style = (n: ReactTestInstance) =>
  Object.assign({}, ...[n.props.style].flat(Infinity))
async function grid(
  props: Partial<React.ComponentProps<typeof ResponsiveGrid>>,
  content: React.ReactNode = <YStack testID="item" />
) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <ResponsiveGrid testID="grid" minColumnWidth={100} {...props}>
          {content}
        </ResponsiveGrid>
      </ThestralUIProvider>
    )
  })
  const hosts = () => tree!.root.findAll((n) => typeof n.type === 'string')
  const frame = hosts().find((n) => n.props.testID === 'grid')
  if (frame?.props.onLayout)
    await act(async () =>
      frame.props.onLayout({ nativeEvent: { layout: { width: 372, height: 250 } } })
    )
  return { frame, hosts, cells: () => hosts().filter((n) => !n.props.testID) }
}
test('passThrough inserts no sized cell', async () => {
  const { cells } = await grid({ passThrough: true })
  expect(cells().some((n) => style(n).width !== undefined)).toBe(false)
})
test('fragments contribute independent tracks', async () => {
  const { cells } = await grid(
    {},
    <>
      <YStack testID="a" />
      <YStack testID="b" />
    </>
  )
  expect(cells().map((c) => style(c).width)).toEqual([340 / 3, 340 / 3])
})
test('explicit direction and wrapping reach the native grid', async () => {
  const { frame } = await grid({ flexDirection: 'row-reverse', flexWrap: 'nowrap' })
  expect(style(frame!)).toMatchObject({
    flexDirection: 'row-reverse',
    flexWrap: 'nowrap',
  })
})
test('padding and borders are outside the column space', async () => {
  const { cells } = await grid({ paddingHorizontal: 10, borderWidth: 4, gap: 10 })
  expect(style(cells()[0]).width).toBe(108)
})
test('inline style gap drives sizing', async () => {
  const { cells } = await grid({ style: { gap: 12 } })
  expect(style(cells()[0]).width).toBe(116)
})
test('independent axis gaps take precedence over the fallback spacing', async () => {
  const { frame, cells } = await grid({ columnGap: 12, rowGap: 7 })
  expect(style(frame!)).toMatchObject({ columnGap: 12, rowGap: 7 })
  expect(style(cells()[0]).width).toBe(116)
})
test('hidden and absolute children never reserve cells', async () => {
  const { cells } = await grid({}, [
    <YStack key="hidden" testID="a" display="none" />,
    <YStack key="pin" testID="b" position="absolute" />,
    <YStack key="card" testID="card" />,
  ])
  expect(cells()).toHaveLength(1)
})
test('positioning and touch targets do not acquire an intervening host', async () => {
  const { cells, hosts } = await grid({}, [
    <YStack key="pin" testID="pin" position="absolute" />,
    <YStack key="press" testID="press" hitSlop={10} onPress={vi.fn()} />,
    <YStack key="through" testID="through" pointerEvents="box-none" />,
  ])
  expect(cells()).toHaveLength(0)
  expect(style(hosts().find((n) => n.props.testID === 'press')!).width).toBe(340 / 3)
})
test('conditional gaps and padding size the same tracks as the resolved grid frame', async () => {
  const { frame, cells } = await grid({
    columnGap: { default: 20, native: 12 },
    paddingHorizontal: { default: 20, native: 9 },
  })
  expect(style(frame!).columnGap).toBe(12)
  expect(style(cells()[0]).width).toBe(110)
})

test('an exact decimal grid boundary keeps the third column', async () => {
  const { frame, cells } = await grid({ minColumnWidth: 100.4, gap: 0 })
  await act(async () =>
    frame!.props.onLayout({ nativeEvent: { layout: { width: 301.2 } } })
  )
  expect(style(cells()[0]).width).toBe(301.2 / 3)
})

test('known widths determine tracks before layout and on the first resized render', async () => {
  const scene = (width: number) => (
    <ThestralUIProvider config={config}>
      <ResponsiveGrid testID="grid" width={width} minColumnWidth={120} gap={10}>
        <YStack testID="child" />
      </ResponsiveGrid>
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = create(scene(400))
  })
  const track = () =>
    tree!.root.find((node) => typeof node.type === 'string' && !node.props.testID)
  expect(style(track()).width).toBe(380 / 3)
  await act(async () => {
    tree!.update(scene(300))
  })
  expect(style(track()).width).toBe(145)
})

test('the visible grid child fills the row height without overriding an explicit height', async () => {
  const { hosts } = await grid({}, [
    <YStack key="card" testID="card" />,
    <YStack key="fixed" height={43} testID="fixed" />,
  ])
  const styleOf = (name: string) => style(hosts().find((n) => n.props.testID === name)!)
  expect(styleOf('card').flexGrow).toBe(1)
  expect(styleOf('fixed').height).toBe(43)
  expect(styleOf('fixed').flexGrow).not.toBe(1)
})

async function checkFabricGrid(scale: number) {
  let width = 400
  const host = {
    get offsetWidth() {
      return Math.round(width)
    },
    getBoundingClientRect: () => ({ width: width * scale }),
  }
  const scene = (name: string) => (
    <ThestralUIProvider config={config}>
      <ResponsiveGrid testID="grid" minColumnWidth={120} gap={10}>
        <YStack testID={name} />
      </ResponsiveGrid>
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = create(scene('child'), {
      createNodeMock: ({ props }) =>
        (props as { testID?: string }).testID === 'grid' ? host : null,
    })
  })
  const track = () =>
    tree!.root.find((node) => typeof node.type === 'string' && !node.props.testID)
  expect(style(track()).width).toBe(380 / 3)
  width = 300
  await act(async () => {
    tree!.update(scene('changed'))
  })
  expect(style(track()).width).toBe(145)
}

test('an auto-width grid reads Fabric layout before paint and responds to its next commit', () => {
  return checkFabricGrid(1)
})

test('a scaled ancestor does not halve the grid width on initial layout or resize', () => {
  return checkFabricGrid(0.5)
})

test('an authored fractional width takes precedence over both host approximations', async () => {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <ResponsiveGrid testID="grid" width={301.2} minColumnWidth={100.4} gap={0}>
          <YStack testID="child" />
        </ResponsiveGrid>
      </ThestralUIProvider>,
      {
        createNodeMock: () => ({
          offsetWidth: 301,
          getBoundingClientRect: () => ({ width: 301.1 }),
        }),
      }
    )
  })
  const cell = tree!.root.find(
    (node) => typeof node.type === 'string' && !node.props.testID
  )
  expect(style(cell).width).toBe(301.2 / 3)
})

test('an unscaled fractional Fabric width fits before onLayout and yields to the exact event', async () => {
  let rect = 301.2
  const scene = (name: string) => (
    <ThestralUIProvider config={config}>
      <ResponsiveGrid testID="grid" minColumnWidth={100.4} gap={0}>
        <YStack testID={name} />
      </ResponsiveGrid>
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = create(scene('first'), {
      createNodeMock: () => ({
        offsetWidth: 301,
        getBoundingClientRect: () => ({ width: rect }),
      }),
    })
  })
  const cell = () =>
    tree!.root.find((node) => typeof node.type === 'string' && !node.props.testID)
  expect(style(cell()).width).toBe(301.2 / 3)
  rect = 301.1
  act(() => tree!.update(scene('narrower parent')))
  expect(style(cell()).width).toBe(301.1 / 2)
  const frame = tree!.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'grid'
  )
  act(() => frame.props.onLayout({ nativeEvent: { layout: { width: 301.2 } } }))
  act(() => tree!.update(scene('confirmed')))
  expect(style(cell()).width).toBe(301.2 / 3)
})

test.each([true, false])(
  'a scaled grid keeps fractional layout measurements with offsetWidth available=%s',
  async (synchronous) => {
    let width = 301.2
    const host = {
      get offsetWidth() {
        return synchronous ? Math.round(width) : undefined
      },
      getBoundingClientRect: () => ({ width: width * 0.5 }),
    }
    const scene = (name: string) => (
      <ThestralUIProvider config={config}>
        <ResponsiveGrid testID="grid" minColumnWidth={100.4} gap={0}>
          <YStack testID={name} />
        </ResponsiveGrid>
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(scene('first'), {
        createNodeMock: ({ props }) =>
          (props as { testID?: string }).testID === 'grid' ? host : null,
      })
    })
    const cell = () =>
      tree!.root.find((node) => typeof node.type === 'string' && !node.props.testID)
    const layout = () => {
      const frame = tree!.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'grid'
      )
      frame.props.onLayout({ nativeEvent: { layout: { width } } })
    }
    act(layout)
    expect(style(cell()).width).toBe(301.2 / 3)
    act(() => tree!.update(scene('same layout')))
    expect(style(cell()).width).toBe(301.2 / 3)
    width = 401.6
    act(() => tree!.update(scene('wider parent')))
    if (synchronous) expect(style(cell()).width).toBe(402 / 4)
    act(layout)
    expect(style(cell()).width).toBe(401.6 / 4)
  }
)
