import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createStyledHOC,
  createThestralUI,
  styled,
  setupHooks,
  ThestralUIProvider,
  View,
} from 'thestralui/styling'
import { View as NativeView, Pressable, StyleSheet } from 'react-native'
import { expect, test, vi } from 'vitest'
import { createMockAnimationDriver } from './mockAnimationDriver'

import { getBaseViews } from '../../packages/platforms/native/src/rendering/base-views'
setupHooks({ getBaseViews })

const AnimatedView = (props: React.ComponentProps<typeof NativeView>) => (
  <NativeView {...props} />
)
const config = createThestralUI({
  ...getDefaultThestralUIConfig('native'),
  animations: {
    ...createMockAnimationDriver(),
    needsCustomComponent: true,
    View: AnimatedView,
    useAnimations: () => ({ style: { opacity: 0.25 } }),
  },
})
function mount(node: React.ReactNode) {
  return render(<ThestralUIProvider config={config}>{node}</ThestralUIProvider>)
}
const Frame = styled(View, {
  role: 'button',
  variants: { compact: { true: { width: 32 } } },
  defaultVariants: { compact: true },
} as const)
const Wrapped = styled(
  createStyledHOC(Frame, (props, ref) => <Frame {...props} ref={ref} />),
  {}
)
test('a wrapped slot forwards the action to its child', () => {
  const press = vi.fn()
  const tree = mount(
    <Wrapped asChild onPress={press}>
      <Pressable testID="inner" />
    </Wrapped>
  )
  tree.UNSAFE_getByType(Pressable).props.onPress()
  expect(press).toHaveBeenCalledOnce()
})
test('explicit default role and variant reach a slotted host while implicit defaults stay behind', () => {
  const tree = mount(
    <>
      <Frame asChild role="button" compact>
        <NativeView testID="explicit" />
      </Frame>
      <Frame asChild>
        <NativeView testID="implicit" />
      </Frame>
    </>
  )
  const explicit = tree.getByTestId('explicit').props
  expect(explicit.role ?? explicit.accessibilityRole).toBe('button')
  expect(StyleSheet.flatten(explicit.style).width).toBe(32)
  const implicit = tree.getByTestId('implicit').props
  expect(implicit.role ?? implicit.accessibilityRole).toBeUndefined()
  expect(StyleSheet.flatten(implicit.style)?.width).toBeUndefined()
})
test('plain native slotted views use the animation driver host', () => {
  const tree = mount(
    <View asChild transition="200ms">
      <NativeView testID="child" />
    </View>
  )
  expect(tree.UNSAFE_getByType(AnimatedView).props.testID).toBe('child')
})
test('except-style excludes animated output as well as static declarations', () => {
  const tree = mount(
    <View asChild="except-style" transition="200ms">
      <NativeView testID="child" style={{ height: 12 }} />
    </View>
  )
  const style = StyleSheet.flatten(tree.getByTestId('child').props.style)
  expect(style.height).toBe(12)
  expect(style.opacity).toBeUndefined()
})
