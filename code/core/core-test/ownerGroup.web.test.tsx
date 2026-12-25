import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { createPortal } from 'react-dom'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(cleanup)

test('a portal tracks its own group and clears the match when the pointer leaves', () => {
  const tree = render(
    <ThestralUIProvider config={config}>
      <View group="plane" testID="owner">
        <View group="plane" testID="inner">
          <View testID="nearby" backgroundColor="teal group-hover/plane:orange" />
        </View>
        {createPortal(
          <View testID="portal" backgroundColor="teal group-hover/plane:orange" />,
          document.body
        )}
      </View>
    </ThestralUIProvider>
  )
  const node = tree.getByTestId('portal')
  const owner = tree.getByTestId('owner')
  fireEvent.mouseEnter(owner)
  expect(node.getAttribute('data-t-group-state')).toContain('group-hover/plane')
  const nearby = tree.getByTestId('nearby')
  expect(nearby.hasAttribute('data-t-group-state')).toBe(false)
  fireEvent.mouseEnter(tree.getByTestId('inner'))
  expect(nearby.getAttribute('data-t-group-state')).toContain('group-hover/plane')
  fireEvent.mouseLeave(owner)
  expect(node.hasAttribute('data-t-group-state')).toBe(false)
})
