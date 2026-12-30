import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Spacer } from '@thestralui/ui/components/layout/spacer/index'
import { getTokens, getVariableValue } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a parsed space variable remains a length rather than a stringified token key', () => {
  const variable = getTokens().space['4']
  const page = mount(<Spacer testID="empty" {...{ size: variable }} />)
  expect(page.getByTestId('empty').props.style.width).toBe(getVariableValue(variable))
})
test.each([
  ['30%', '30%'],
  ['21px', 21],
  ['2rem', 32],
] as const)('raw gap size %s retains its dimension', (size, expected) => {
  const props: Record<string, unknown> = { size }
  const page = mount(<Spacer testID="empty" {...props} />)
  expect(page.getByTestId('empty').props.style.width).toBe(expected)
})

test('negative theme spaces never produce negative spacer dimensions', () => {
  expect(getVariableValue(getTokens().space['-4'])).toBeLessThan(0)
  const view = mount(<Spacer testID="gap" {...{ size: '-4' }} />)
  expect(view.getByTestId('gap').props.style).toMatchObject({ width: 0, height: 0 })
})

test('a shrinking spacer respects a maximum below its preferred size', () => {
  const page = mount(<Spacer testID="gap" size={120} maxWidth={24} flexShrink={1} />)
  const style = page.getByTestId('gap').props.style
  expect(style).toMatchObject({ width: 120, maxWidth: 24, flexShrink: 1 })
  expect(style.minWidth ?? 0).toBeLessThanOrEqual(24)
})

test.each(['space.4', '$space.4'])(
  'a qualified gap size %s resolves against the space scale',
  (size) => {
    const props: Record<string, unknown> = { size }
    const view = mount(<Spacer testID="gap" {...props} />)
    const expected = getVariableValue(getTokens().space['4'])
    expect(view.getByTestId('gap').props.style).toMatchObject({
      width: expected,
      height: expected,
    })
  }
)

test('the implicit spacer uses the configured default without token 4', () => {
  const base = getDefaultThestralUIConfig('native')
  const own = createThestralUI({
    ...base,
    tokens: { ...base.tokens, space: { true: 17, small: 6 } },
  })
  const view = render(
    <ThestralUIProvider config={own}>
      <Spacer testID="gap" />
    </ThestralUIProvider>
  )
  expect(view.getByTestId('gap').props.style).toMatchObject({ width: 17, height: 17 })
})

test('an implicit gap uses a positive relative token on a custom scale', () => {
  const base = getDefaultThestralUIConfig('native')
  const own = createThestralUI({
    ...base,
    tokens: { ...base.tokens, space: { overlap: '-0.5rem', zero: 0, gutter: '0.75rem' } },
  })
  const explicit: Record<string, unknown> = { size: 'space.gutter' }
  const negative: Record<string, unknown> = { size: 'space.overlap' }
  const view = render(
    <ThestralUIProvider config={own}>
      <Spacer testID="implicit" />
      <Spacer testID="explicit" {...explicit} />
      <Spacer testID="negative" {...negative} />
    </ThestralUIProvider>
  )
  expect(view.getByTestId('explicit').props.style).toMatchObject({
    width: 12,
    height: 12,
  })
  expect.soft(view.getByTestId('implicit').props.style).toMatchObject({
    width: 12,
    height: 12,
  })
  expect
    .soft(view.getByTestId('negative').props.style)
    .toMatchObject({ width: 0, height: 0 })
})
