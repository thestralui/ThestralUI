import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { AnimatePresence } from '@thestralui/animate-presence'
import { usePresence, ResetPresence } from '@thestralui/use-presence'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { expect, test } from 'vitest'

test('an exiting native subtree cannot receive input or screen reader focus', async () => {
  const defaults = getDefaultThestralUIConfig('native')
  const config = createThestralUI({
    ...defaults,
    animations: {
      ...defaults.animations,
      isStub: false,
      useAnimations: () => null,
      usePresence,
      ResetPresence,
    },
  })
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <AnimatePresence>
        {open && (
          <View
            transition="200ms"
            testID="region"
            opacity="1 exit:0"
            {...{ focusable: true, accessible: true }}
          >
            <View />
          </View>
        )}
      </AnimatePresence>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(true))
    })
    const region = () =>
      tree.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'region'
      ).props
    await act(async () => tree.update(scene(false)))
    expect(region()).toMatchObject({
      pointerEvents: 'none',
      focusable: false,
      accessible: false,
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    })
    await act(async () => tree.update(scene(true)))
    expect(region().accessible).toBe(true)
  } finally {
    await act(async () => tree?.unmount())
  }
})
