import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Toast } from '@thestralui/ui/components/overlays/toast/index'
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

test('a capped native toast viewport keeps its corner and shrinks inside its safe edges', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReactTestRenderer
  const scene = (side: 'left' | 'center' | 'right', maxWidth?: number | '85%') => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Toast position={`bottom-${side}`}>
        <Toast.Viewport
          testID="notice"
          portalToRoot={false}
          offset={{ left: 12, right: 20 }}
          maxWidth={maxWidth}
        />
      </Toast>
    </ThestralUIProvider>
  )
  const host = () =>
    tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'notice'
    )
  const style = () => Object.assign({}, ...[host().props.style].flat(Infinity))
  const bounds = { left: 0, right: 0, marginLeft: 12, marginRight: 20 }
  try {
    await act(async () => {
      tree = create(scene('right', '85%'))
    })
    expect(style()).toMatchObject({ width: '100%', maxWidth: '85%', right: 0 })
    expect(style().left).toBeUndefined()
    let parent = host().parent
    while (parent && typeof parent.type !== 'string') parent = parent.parent
    const outer = Object.assign({}, ...[parent?.props.style].flat(Infinity))
    expect(outer).toMatchObject(bounds)
    expect(parent?.props.pointerEvents ?? outer.pointerEvents).toBe('box-none')

    await act(async () => tree.update(scene('left', 320)))
    expect(style()).toMatchObject({ width: '100%', maxWidth: 320, left: 0 })
    expect(style().right).toBeUndefined()
    await act(async () => tree.update(scene('center', 320)))
    expect(style()).toMatchObject({ width: '100%', maxWidth: 320, alignSelf: 'center' })
    expect(style().left).toBeUndefined()
    expect(style().right).toBeUndefined()

    await act(async () => tree.update(scene('right')))
    expect(style()).toMatchObject(bounds)
    expect(style().width).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})
