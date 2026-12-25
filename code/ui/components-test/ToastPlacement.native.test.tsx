import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { Toast } from '@thestralui/toast'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test } from 'vitest'

test('explicit native widths keep the selected viewport edge', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReactTestRenderer
  const scene = (side: 'left' | 'center' | 'right') => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Toast position={`top-${side}`}>
        <Toast.Viewport testID="host" width={150} portalToRoot={false} />
      </Toast>
    </ThestralUIProvider>
  )
  const style = () => {
    const host = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'host'
    )
    return Object.assign({}, ...[host.props.style].flat(Infinity))
  }
  try {
    await act(async () => {
      tree = create(scene('right'))
    })
    expect(style().right).toBe(0)
    expect(style().left).toBeUndefined()
    await act(async () => tree.update(scene('left')))
    expect(style().left).toBe(0)
    expect(style().right).toBeUndefined()
    await act(async () => tree.update(scene('center')))
    expect(style().alignSelf).toBe('center')
    expect(style().left).toBeUndefined()
    expect(style().right).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})
