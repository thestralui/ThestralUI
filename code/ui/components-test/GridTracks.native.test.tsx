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
