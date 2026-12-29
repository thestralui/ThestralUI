import { Checkbox } from '@thestralui/checkbox'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI, styled } from '@thestralui/core'
import TestRenderer, { act } from 'react-test-renderer'
import type { ReactTestRendererJSON } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

const CheckboxSkin = styled(Checkbox, {
  displayName: 'NativeCheckboxTestSkin',
  width: 20,
  height: 20,
  borderWidth: 1,
})

const IndicatorSkin = styled(Checkbox.Indicator, {
  displayName: 'NativeCheckboxIndicatorTestSkin',
  width: 10,
  height: 10,
  backgroundColor: 'color',
})

function hasHostTestID(
  node: ReactTestRendererJSON | ReactTestRendererJSON[] | null,
  testID: string
): boolean {
  if (!node) return false
  if (Array.isArray(node)) return node.some((child) => hasHostTestID(child, testID))
  if (node.props.testID === testID) return true
  return (
    node.children?.some((child) => {
      return typeof child === 'object' && hasHostTestID(child, testID)
    }) ?? false
  )
}

test('toggles a directly styled checkbox on native', async () => {
  const onCheckedChange = vi.fn()
  let rendered: TestRenderer.ReactTestRenderer | null = null

  await act(async () => {
    rendered = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <CheckboxSkin
          testID="native-checkbox"
          aria-label="Native checkbox"
          onCheckedChange={onCheckedChange}
        >
          <IndicatorSkin testID="native-checkbox-indicator" />
        </CheckboxSkin>
      </ThestralUIProvider>
    )
  })

  expect(hasHostTestID(rendered!.toJSON(), 'native-checkbox-indicator')).toBe(false)

  const pressable = rendered!.root.find(
    (node) =>
      node.props.testID === 'native-checkbox' && typeof node.props.onPress === 'function'
  )

  await act(async () => {
    pressable.props.onPress({})
  })

  expect(onCheckedChange).toHaveBeenCalledWith(true)
  expect(hasHostTestID(rendered!.toJSON(), 'native-checkbox-indicator')).toBe(true)
})
