import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(cleanup)

test('an outer focus handler observes child focus without drawing the outer focus style', async () => {
  const onFocus = vi.fn()
  const tree = render(
    <ThestralUIProvider config={config}>
      <View
        testID="outer"
        onFocus={onFocus}
        disableClassName
        backgroundColor="teal focus:orange"
      >
        <input aria-label="Child" />
      </View>
    </ThestralUIProvider>
  )
  await waitFor(() =>
    expect(tree.getByTestId('outer').style.backgroundColor).toBe('teal')
  )
  fireEvent.focus(tree.getByLabelText('Child'))
  expect(onFocus).toHaveBeenCalledOnce()
  expect(tree.getByTestId('outer').style.backgroundColor).toBe('teal')
  fireEvent.focus(tree.getByTestId('outer'))
  expect(tree.getByTestId('outer').style.backgroundColor).toBe('orange')
})
