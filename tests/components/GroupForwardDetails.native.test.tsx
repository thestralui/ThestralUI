import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'
import { XGroup } from '@thestralui/ui/components/layout/group/index'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('Group.Item keeps callback details', async () => {
  const first = vi.fn(),
    second = vi.fn()
  const Item = (_props: { onValueChange?: (next: string, detail: object) => void }) =>
    null
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <XGroup testID="root">
            <XGroup.Item {...{ onValueChange: first }}>
              <Item onValueChange={second} />
            </XGroup.Item>
          </XGroup>
        </ThestralUIProvider>
      )
    })
    const detail = { reason: 'press' }
    tree.root.findByType(Item).props.onValueChange('a', detail)
    expect(first).toHaveBeenCalledWith('a', detail)
    expect(second).toHaveBeenCalledWith('a', detail)
  } finally {
    await act(async () => tree?.unmount())
  }
})
