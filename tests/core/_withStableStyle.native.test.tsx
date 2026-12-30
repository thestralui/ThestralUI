process.env.THESTRALUI_TARGET = 'native'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  ThestralUIProvider,
  _withStableStyle,
  createThestralUI,
} from 'thestralui/styling'
import { render } from '@testing-library/react-native'
import { runtime } from '@thestralui/ui/styling/config'
import { cloneElement } from 'react'
import { View } from 'react-native'
import { describe, expect, test, vi } from 'vitest'

const defaultConfig = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...defaultConfig,
  settings: {
    ...defaultConfig.settings,
    mediaQueryDefaultActive: {
      xs: true,
      gtLg: false,
    },
  },
})

describe('_withStableStyle', () => {
  test('a cloned list element retains compiled insets and accepts native overrides', () => {
    const Wrapped = _withStableStyle(View, (_theme, [wide]) => [
      { flexDirection: 'column' },
      { paddingLeft: wide ? 0 : 22, paddingRight: wide ? 0 : 22 },
    ])
    const element = <Wrapped _expressions={[false]} testID="empty" />
    const onLayout = vi.fn()
    const read = (style: unknown) => {
      // VirtualizedList supplies onLayout and a style prop even for a non-inverted list.
      const tree = render(cloneElement(element, { onLayout, style }))
      const host = tree.UNSAFE_getByType(View)
      expect(host.props.onLayout).toBe(onLayout)
      const result = Object.assign({}, ...[host.props.style].flat(Infinity))
      tree.unmount()
      return result
    }
    const base = { flexDirection: 'column', paddingLeft: 22, paddingRight: 22 }
    expect(read(undefined)).toEqual(base)
    expect(read(null)).toEqual(base)
    const transform = [{ scaleY: -1 }]
    expect(read([{ transform }, { paddingLeft: 12 }])).toEqual({
      ...base,
      transform,
      paddingLeft: 12,
    })
  })

  test('renders correctly with ThestralUIProvider', () => {
    const Wrapped = _withStableStyle(
      View,
      (theme) => [
        { width: 100, height: 100, backgroundColor: theme.background?.get?.() ?? 'red' },
      ],
      true
    )

    const tree = render(
      <ThestralUIProvider defaultTheme="light" config={config}>
        <Wrapped />
      </ThestralUIProvider>
    )

    expect(tree.toJSON()).toBeTruthy()
  })

  test('does not crash without ThestralUIProvider (graceful fallback)', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const Wrapped = _withStableStyle(
      View,
      (theme) => [{ width: 50, height: 50, backgroundColor: theme.background?.get() }],
      true
    )

    expect(() => {
      render(<Wrapped />)
    }).not.toThrow()

    warnSpy.mockRestore()
  })

  test('theme values resolve correctly under ThestralUIProvider', () => {
    let resolvedBg: any = null

    const Wrapped = _withStableStyle(
      View,
      (theme) => {
        resolvedBg = theme.background?.get?.()
        return [{ backgroundColor: resolvedBg }]
      },
      true
    )

    render(
      <ThestralUIProvider defaultTheme="light" config={config}>
        <Wrapped />
      </ThestralUIProvider>
    )

    expect(resolvedBg).toBeTruthy()
  })

  test('expressions are passed through correctly', () => {
    let receivedExpressions: any[] = []

    const Wrapped = _withStableStyle(View, (_theme, expressions) => {
      receivedExpressions = expressions
      return [expressions[0] ? { backgroundColor: 'red' } : { backgroundColor: 'blue' }]
    })

    render(
      <ThestralUIProvider defaultTheme="light" config={config}>
        <Wrapped _expressions={[true, false, 42]} />
      </ThestralUIProvider>
    )

    expect(receivedExpressions).toEqual([true, false, 42])
  })

  test('media expressions require both the media query and runtime condition', () => {
    let receivedExpressions: any[] = []

    const Wrapped = _withStableStyle(
      View,
      (_theme, expressions) => {
        receivedExpressions = expressions
        return []
      },
      false,
      true
    )

    render(
      <ThestralUIProvider defaultTheme="light" config={config}>
        <Wrapped
          // the native setup deletes IS_STATIC, so the media listeners run and
          // the 1024x768 test window decides: lg is active, gtLg is not
          _expressions={[
            ['gtLg', true],
            ['lg', true],
            ['lg', false],
          ]}
        />
      </ThestralUIProvider>
    )

    expect(receivedExpressions).toEqual([false, true, false])
  })
})

test('the fallback reads one enumerable theme and leaves later lazy themes untouched', () => {
  const first = { background: { get: () => 'purple' } }
  const readLater = vi.fn(() => config.themes.dark)
  const Wrapped = _withStableStyle(
    View,
    (theme) => [{ backgroundColor: theme.background?.get() }],
    true
  )
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const previous = runtime().config
  try {
    for (const themes of [
      Object.defineProperty({ first }, 'later', { enumerable: true, get: readLater }),
      Object.create({ first }),
    ]) {
      runtime().config = { ...config, themes }
      const tree = render(<Wrapped />)
      const style = tree.UNSAFE_getByType(View).props.style
      expect(Object.assign({}, ...[style].flat(Infinity)).backgroundColor).toBe('purple')
      tree.unmount()
      expect(readLater).not.toHaveBeenCalled()
    }
  } finally {
    runtime().config = previous
    warn.mockRestore()
  }
})
