import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { Accordion } from '@thestralui/accordion'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test } from 'vitest'

const defaults = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...defaults,
  animations: { ...defaults.animations, isStub: true },
})

test.each([undefined, '200ms'])(
  'a native panel without a driver releases its body and remeasures an empty reopen (transition %s)',
  async (transition) => {
    const scene = (open: boolean) => (
      <ThestralUIProvider config={config}>
        <Accordion type="single" value={open ? 'one' : ''}>
          <Accordion.Item value="one">
            <Accordion.HeightAnimator testID="panel" transition={transition} padding={4}>
              <Accordion.Content>
                <View testID="editor" />
              </Accordion.Content>
            </Accordion.HeightAnimator>
          </Accordion.Item>
        </Accordion>
      </ThestralUIProvider>
    )
    let height = 72
    const createNodeMock = () => ({
      get offsetHeight() {
        return height
      },
    })
    let tree!: ReactTestRenderer
    const panel = () =>
      tree.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'panel'
      )
    const style = () => Object.assign({}, ...[panel().props.style].flat(Infinity))
    try {
      await act(async () => {
        tree = create(scene(false), { createNodeMock })
      })
      await act(async () => tree.update(scene(true)))
      expect(style().minHeight).toBe(72)
      await act(async () =>
        panel().props.onLayout({ nativeEvent: { layout: { height, width: 300 } } })
      )
      await act(async () => tree.update(scene(false)))
      expect(tree.root.findAllByProps({ testID: 'editor' })).toHaveLength(0)
      expect(style().display).toBe('none')
      height = 0
      await act(async () => tree.update(scene(true)))
      expect(style().minHeight).toBe(0)
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)
