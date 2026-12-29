import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { PortalProvider, PortalItem } from '@thestralui/portal'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const pending = vi.hoisted(() => [] as Array<() => void>)
vi.mock('@thestralui/start-transition', () => ({
  startTransition: (next: () => void) => pending.push(next),
}))

test('a fallback portal mounts and disappears with its owner even when transitions are blocked', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const scene = (show: boolean) => (
    <ThestralUIProvider config={config}>
      <PortalProvider>
        {show && (
          <PortalItem>
            <View testID="content" />
          </PortalItem>
        )}
      </PortalProvider>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(true))
    })
    const content = () =>
      tree.root.findAll((n) => typeof n.type === 'string' && n.props.testID === 'content')
    expect(content()).toHaveLength(1)
    await act(async () => tree.update(scene(false)))
    expect(content()).toHaveLength(0)
  } finally {
    await act(async () => tree?.unmount())
  }
})
