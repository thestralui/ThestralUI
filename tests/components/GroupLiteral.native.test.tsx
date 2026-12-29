import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect } from 'vitest'
import { XGroup } from '@thestralui/ui/components/layout/group/index'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('raw Group.Item captions use native text hosts', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <XGroup>
            <XGroup.Item>Save</XGroup.Item>
          </XGroup>
        </ThestralUIProvider>
      )
    })
    expect(
      tree.root.findAll(
        (n) =>
          typeof n.type === 'string' &&
          String(n.type).toLowerCase().includes('text') &&
          n.props.children === 'Save'
      ).length
    ).toBeGreaterThan(0)
  } finally {
    await act(async () => tree?.unmount())
  }
})
