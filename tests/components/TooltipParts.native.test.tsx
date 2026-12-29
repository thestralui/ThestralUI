import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Tooltip } from '@thestralui/ui/components/overlays/tooltip/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import type { ReactNode } from 'react'
vi.hoisted(() => vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios'))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
async function mount(children: ReactNode) {
  await act(async () => {
    tree = create(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)
  })
}
function target() {
  return tree.root.find((n) => typeof n.type === 'string' && n.props.testID === 'control')
    .props
}
afterEach(async () => {
  await act(async () => tree?.unmount())
})
test('arrow and close slots do not replace the tooltip text', async () => {
  const Close = Reflect.get(Tooltip, 'Close')
  await mount(
    <Tooltip>
      <Tooltip.Trigger>
        <View testID="control" />
      </Tooltip.Trigger>
      <Tooltip.Content>Print report</Tooltip.Content>
      <Tooltip.Arrow />
      <Close />
    </Tooltip>
  )
  expect(target().accessibilityHint).toBe('Print report')
})
test('an icon gets its explicit name and the longer explanatory hint', async () => {
  await mount(
    <Tooltip>
      <Tooltip.Trigger aria-label="Pin">
        <View role="button" testID="control" />
      </Tooltip.Trigger>
      <Tooltip.Content>Keep this trip at the top</Tooltip.Content>
    </Tooltip>
  )
  expect(target()['aria-label'] ?? target().accessibilityLabel).toBe('Pin')
  expect(target().accessibilityHint).toBe('Keep this trip at the top')
})
test('a wrapped content slot still supplies its hint', async () => {
  await mount(
    <Tooltip>
      <Tooltip.Trigger>
        <View testID="control" />
      </Tooltip.Trigger>
      <View>
        <Tooltip.Content>Print report</Tooltip.Content>
      </View>
    </Tooltip>
  )
  expect(target().accessibilityHint).toBe('Print report')
})
test('a passive wrapper delegates the hint to the actual control', async () => {
  await mount(
    <Tooltip>
      <Tooltip.Trigger>
        <>
          <View>
            <View role="button" testID="control" />
          </View>
        </>
      </Tooltip.Trigger>
      <Tooltip.Content>Print report</Tooltip.Content>
    </Tooltip>
  )
  expect(target().accessibilityHint).toBe('Print report')
})

import { TooltipSimple } from '@thestralui/ui/components/overlays/tooltip/index'

test('the number zero supplies a tooltip just like any other count', async () => {
  await mount(
    <TooltipSimple label={0}>
      <View testID="control" />
    </TooltipSimple>
  )
  expect(target().accessibilityHint).toBe('0')
})
