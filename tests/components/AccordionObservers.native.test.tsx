import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  ThestralUIProvider,
  type OnTransition,
} from 'thestralui/styling'
import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'

test('HeightAnimator shares the outer layout and transition with caller observers', async () => {
  const defaults = getDefaultThestralUIConfig('native')
  let notify: OnTransition | undefined
  const config = createThestralUI({
    ...defaults,
    animations: {
      ...defaults.animations,
      isStub: false,
      useAnimations({ onTransition }: { onTransition?: OnTransition }) {
        if (onTransition) notify = onTransition
        return null
      },
    },
  })
  const onLayout = vi.fn()
  const onTransition = vi.fn()
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <Accordion type="single" value={open ? 'a' : ''}>
        <Accordion.Item value="a">
          <Accordion.HeightAnimator
            testID="area"
            transition="200ms"
            onLayout={onLayout}
            onTransition={onTransition}
          >
            <Accordion.Content>Area</Accordion.Content>
          </Accordion.HeightAnimator>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(false))
    })
    await act(async () => tree.update(scene(true)))
    const area = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'area'
    )
    const layout = { nativeEvent: { layout: { width: 80, height: 52 } } }
    const start = { phase: 'start', cause: 'update' } as const
    await act(async () => {
      area.props.onLayout(layout)
      notify!(start)
    })
    expect(onLayout).toHaveBeenCalledWith(layout)
    expect(onTransition).toHaveBeenCalledWith(start)
  } finally {
    await act(async () => tree?.unmount())
  }
})
