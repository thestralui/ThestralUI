import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Toast } from '@thestralui/ui/components/overlays/toast/index'
import {
  act,
  create,
  type ReactTestRenderer,
  type ReactTestInstance,
} from 'react-test-renderer'
import { expect, test } from 'vitest'
const style = (node: ReactTestInstance) =>
  Object.assign({}, ...[node.props.style].flat(Infinity))

test('manual Toast items use the preceding measured height and retain caller onLayout', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReactTestRenderer
  let reports = 0
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Toast expand reducedMotion gap={8} duration={Infinity} position="top-center">
            <Toast.Item
              toast={{ id: 'first', title: 'First' }}
              index={0}
              onLayout={() => {
                reports++
              }}
            >
              <Toast.Title>First</Toast.Title>
            </Toast.Item>
            <Toast.Item toast={{ id: 'second', title: 'Second' }} index={1}>
              <Toast.Title>Second</Toast.Title>
            </Toast.Item>
          </Toast>
        </ThestralUIProvider>
      )
    })
    const cards = tree.root.findAll(
      (node) => typeof node.type === 'string' && node.props.role === 'status'
    )
    await act(async () => {
      cards[0].props.onLayout({ nativeEvent: { layout: { height: 197 } } })
    })
    expect(reports).toBe(1)
    const wrappers = tree.root.findAll(
      (node) =>
        typeof node.type === 'string' &&
        style(node).position === 'absolute' &&
        style(node).transform != null
    )
    expect(style(wrappers[1]).transform).toContainEqual({ translateY: 205 })
  } finally {
    await act(async () => tree.unmount())
  }
})
