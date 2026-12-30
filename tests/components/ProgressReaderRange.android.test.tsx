import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Progress } from '@thestralui/ui/components/feedback/progress/index'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('large Android progress values use a bounded integer scale and preserve the percentage', () => {
  const page = mount(<Progress value={3e10} max={4e10} testID="reading" />)
  const props = page.getByTestId('reading').props
  const max = props.accessibilityValue?.max ?? props['aria-valuemax']
  const now = props.accessibilityValue?.now ?? props['aria-valuenow']
  expect(max).toBeLessThanOrEqual(2147483647)
  expect(now / max).toBe(0.75)
  expect(props.accessibilityValue?.text ?? props['aria-valuetext']).toBe('75%')
})

test('the Material progress bar inherits the direction of an RTL track', () => {
  const page = mount(<Progress native direction="rtl" value={25} />)
  const bar = page.UNSAFE_root.findByType('MaterialProgressView' as never)
  let node: typeof bar | null = bar
  while (node) {
    if (typeof node.type === 'string') {
      const style = Object.assign({}, ...[node.props.style].flat(Infinity))
      if (style.direction) {
        expect(style.direction).toBe('rtl')
        return
      }
    }
    node = node.parent
  }
  throw new Error('The progress track lost its direction')
})
