import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { ResponsiveGrid, YStack } from '@thestralui/stacks'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('a native grid recalculates equal column widths when its container resizes', async () => {
  const onLayout = vi.fn()
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <ResponsiveGrid testID="grid" minColumnWidth={160} gap={12} onLayout={onLayout}>
          <YStack testID="first" />
          <YStack testID="second" />
        </ResponsiveGrid>
      </ThestralUIProvider>
    )
  })
  try {
    const host = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'grid'
    )
    for (const [width, expected] of [
      [600, 192],
      [230, 230],
    ]) {
      await act(async () => host.props.onLayout({ nativeEvent: { layout: { width } } }))
      const cells = host.findAll(
        (node) => typeof node.type === 'string' && !node.props.testID
      )
      expect(cells).toHaveLength(2)
      for (const cell of cells) expect(cell.props.style.width).toBe(expected)
    }
    expect(onLayout).toHaveBeenCalledTimes(2)
  } finally {
    await act(async () => tree.unmount())
  }
})
