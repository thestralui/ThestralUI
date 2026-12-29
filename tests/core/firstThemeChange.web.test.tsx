process.env.THESTRALUI_TARGET = 'web'

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  ThestralUIProvider,
  View,
  createStyledHOC,
  createThestralUI,
  useThemeName,
} from '@thestralui/core'
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const WrappedView = createStyledHOC(View, (props, ref) => <View {...props} ref={ref} />)
const Article = createStyledHOC(View, ({ children }) => <article>{children}</article>)

const NestedThemes = createStyledHOC(
  View,
  ({ inner, ...props }: { inner?: 'alt1' }, ref) => (
    <View {...props} ref={ref} {...(inner ? { theme: inner } : {})}>
      <ThemedInput />
    </View>
  )
)

function ThemedInput() {
  return <input aria-label="Draft" data-theme={useThemeName()} />
}

test.each([
  ['View', View, {}],
  ['View inheriting a HOC theme', View, { 'data-disable-theme': true }],
  ['styled HOC', WrappedView, {}],
  ['HOC with an unstyled host', Article, {}],
] as const)(
  '%s preserves a focused draft across theme changes',
  (_name, Frame, initial) => {
    const child = <ThemedInput />
    const tree = (props: { theme?: 'dark' | 'dark_red' }) => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Frame {...initial} {...props}>
          {child}
        </Frame>
      </ThestralUIProvider>
    )
    const { getByRole, rerender } = render(tree({}))
    const input = getByRole('textbox') as HTMLInputElement
    expect(input.dataset.theme).toBe('light')
    input.focus()
    input.value = 'in progress'

    for (const theme of ['dark', 'dark_red', undefined] as const) {
      rerender(tree(theme ? { theme } : {}))
      const field = getByRole('textbox')
      expect(field.dataset.theme).toBe(theme ?? 'light')
      expect(field.closest('.t_dark_red') !== null).toBe(theme === 'dark_red')
      expect(field.closest('.t_dark') !== null).toBe(!!theme)
      expect(field).toBe(input)
      expect(document.activeElement).toBe(input)
      expect(input.value).toBe('in progress')
    }
  }
)

test('a HOC and its frame can acquire independent themes without replacing the input', () => {
  const tree = (
    scheme: 'dark' | 'light',
    outer?: 'red',
    inner?: 'alt1',
    shallow?: boolean
  ) => (
    <ThestralUIProvider config={config} defaultTheme={scheme}>
      <NestedThemes
        {...(outer ? { theme: outer } : {})}
        {...(shallow ? { themeShallow: true } : {})}
        inner={inner}
      />
    </ThestralUIProvider>
  )
  const { getByRole, rerender } = render(tree('dark'))
  const input = getByRole('textbox')
  const frame = input.parentElement!
  input.focus()

  for (const [scheme, outer, inner, shallow, name] of [
    ['dark', undefined, 'alt1', false, 'dark'],
    ['dark', 'red', 'alt1', true, 'dark_red_alt1'],
    ['light', 'red', 'alt1', false, 'red'],
    ['dark', 'red', undefined, true, 'dark_red'],
    ['dark', undefined, undefined, false, 'dark'],
  ] as const) {
    rerender(tree(scheme, outer, inner, shallow))
    expect(getByRole('textbox').dataset.theme).toBe(name)
    expect(frame.classList.contains('t_red_alt1')).toBe(name === 'dark_red_alt1')
    expect(frame.hasAttribute('_outertheme')).toBe(false)
    expect(getByRole('textbox')).toBe(input)
    expect(document.activeElement).toBe(input)
  }
})
