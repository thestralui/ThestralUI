import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('a long drawn trigger label can shrink beside a trailing accessory', async () => {
  let tree!: ReactTestRenderer
  const label = 'long'.repeat(40)
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <Accordion type="single">
            <Accordion.Item value="a">
              <Accordion.Trigger flexDirection="row">
                {label}
                <View width={26} />
              </Accordion.Trigger>
            </Accordion.Item>
          </Accordion>
        </ThestralUIProvider>
      )
    })
    const text = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.children === label
    )
    expect(Object.assign({}, ...[text.props.style].flat(Infinity)).flexShrink).toBe(1)
  } finally {
    await act(async () => tree?.unmount())
  }
})
