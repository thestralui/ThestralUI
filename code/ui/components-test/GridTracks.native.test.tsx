import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { ResponsiveGrid, YStack } from '@thestralui/stacks'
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

test('an auto-width grid reads Fabric layout before paint and responds to its next commit', async () => {
  let width = 400
  const read = vi.fn(() => ({ width }))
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
        (props as { testID?: string }).testID === 'grid'
          ? { getBoundingClientRect: read }
          : null,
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
})
