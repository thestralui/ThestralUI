import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  isAndroid,
  styled,
  Text,
  ThestralUIProvider,
} from 'thestralui/styling'
import { VisuallyHidden } from '@thestralui/ui/components/typography/visually-hidden/index'
import { StyleSheet } from 'react-native'
import { expect, test } from 'vitest'
import { passiveAndroidCaption } from './passiveAndroidCaption'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const StyledText = styled(Text, {})

test.each([
  ['core', Text],
  ['styled', StyledText],
] as const)('%s ellipsis reaches the native text host', (_, Caption) => {
  const tree = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Caption testID="caption" ellipsis>
        Long caption
      </Caption>
      <Caption testID="multi" numberOfLines={3} ellipsis>
        Multi
      </Caption>
    </ThestralUIProvider>
  )
  expect(tree.getByTestId('caption').props.numberOfLines).toBe(1)
  expect(tree.getByTestId('caption').props.ellipsizeMode).toBe('tail')
  expect(tree.getByTestId('multi').props.numberOfLines).toBe(3)
})

test('preserving layout hides the glyphs without hiding the accessible text', () => {
  for (const onPress of [undefined, () => {}]) {
    const tree = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <VisuallyHidden onPress={onPress} testID="hidden" preserveDimensions>
          Payment pending
        </VisuallyHidden>
      </ThestralUIProvider>
    )
    const host = tree.getByTestId('hidden')
    expect(StyleSheet.flatten(host.props.style)).toMatchObject({
      position: 'relative',
      color: 'transparent',
    })
    if (isAndroid && !onPress) {
      expect(host.props).toMatchObject(passiveAndroidCaption)
      continue
    }
    expect(host.props.accessible).toBe(true)
  }
})

test('preserved native captions hide the whole painted subtree including shadows and nested ink', () => {
  for (const onPress of [undefined, () => {}]) {
    const tree = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <VisuallyHidden
          onPress={onPress}
          testID="hidden"
          preserveDimensions
          color="red"
          style={{ textShadowColor: 'red', textShadowRadius: 4 }}
        >
          Payment <Text color="blue">pending</Text>
        </VisuallyHidden>
      </ThestralUIProvider>
    )
    const host = tree.getByTestId('hidden')
    expect(StyleSheet.flatten(host.props.style).opacity).not.toBe(0)
    if (isAndroid) {
      // A colored Android span draws over an inherited transparent foreground.
      // Mask the composed paragraph without hiding its accessibility node.
      expect(StyleSheet.flatten(host.props.style).filter).toBe('opacity(0)')
    }
    const inner = tree.getByText('Payment pending')
    const span = inner.findAll(
      (node) =>
        typeof node.type === 'string' &&
        StyleSheet.flatten(node.props.style)?.opacity === 0
    )
    expect(span).toHaveLength(1)
    expect(StyleSheet.flatten(span[0].props.style)).toMatchObject({
      textShadowColor: 'transparent',
      textShadowRadius: 0,
    })
    if (isAndroid && !onPress) {
      expect(host.props).toMatchObject(passiveAndroidCaption)
      continue
    }
    expect(host.props.accessible).toBe(true)
  }
})

test('visible restores the paint of a preserved native caption', () => {
  const tree = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <VisuallyHidden testID="caption" preserveDimensions visible color="blue">
        <Text color="blue">Shown</Text>
      </VisuallyHidden>
    </ThestralUIProvider>
  )
  const style = StyleSheet.flatten(tree.getByTestId('caption').props.style)
  expect(style.filter).not.toBe('opacity(0)')
  expect(style.color).toBe('blue')
  expect(style.opacity).toBe(1)
})
