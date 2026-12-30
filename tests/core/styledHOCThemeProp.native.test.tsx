process.env.THESTRALUI_TARGET = 'native'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'
import {
  ThestralUIProvider,
  View,
  createStyledHOC,
  createThestralUI,
  styled,
} from 'thestralui/styling'

// a theme prop on a styled HOC (styled(Button, ...)) themes the wrapper's own
// styles too. on native they resolve to values in the wrapper, so it has to
// resolve them in the new theme; web gets this for free from css variables.

const config = createThestralUI(getDefaultThestralUIConfig('native'))

const Frame = styled(View, {})
const Wrapped = createStyledHOC(Frame, (props, ref) => (
  <Frame ref={ref} {...props}>
    <View testID="child" backgroundColor="background" />
  </Frame>
))
const Skin = styled(Wrapped, { backgroundColor: 'background' })

const findByTestID = (node: any, id: string): any => {
  if (!node || typeof node !== 'object') return undefined
  if (node.props?.testID === id) return node
  for (const child of node.children || []) {
    const found = findByTestID(child, id)
    if (found) return found
  }
}

test('styled HOC resolves its own styles in its theme prop (native)', () => {
  const { toJSON } = render(
    <ThestralUIProvider config={config} defaultTheme="dark">
      <Skin testID="skin" theme="red" />
    </ThestralUIProvider>
  )
  const tree = toJSON()
  expect(findByTestID(tree, 'skin').props.style).toMatchObject({
    backgroundColor: 'darkred',
  })
  expect(findByTestID(tree, 'child').props.style).toMatchObject({
    backgroundColor: 'darkred',
  })
})

test('a frame default resolves inside its HOC theme and follows the parent scheme', () => {
  const TonedFrame = styled(View, { theme: 'alt2', backgroundColor: 'color' })
  const Toned = createStyledHOC(TonedFrame, (props, ref) => (
    <TonedFrame {...props} ref={ref} testID="toned" />
  ))
  const child = <Toned theme="red" />
  const tree = (scheme: 'dark' | 'light') => (
    <ThestralUIProvider config={config} defaultTheme={scheme}>
      {child}
    </ThestralUIProvider>
  )
  const screen = render(tree('dark'))
  const frame = screen.root
  expect(frame.props.testID).toBe('toned')
  expect(frame.props.style.backgroundColor).toBe('#555')
  screen.rerender(tree('light'))
  expect(screen.root === frame).toBe(true)
  expect(frame.props.style.backgroundColor).toBe('red')
})
