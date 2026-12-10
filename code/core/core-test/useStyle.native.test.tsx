import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  Theme,
  ThestralUIProvider,
  createThestralUI,
  forceUpdateThemes,
  style,
  useStyle,
} from '@thestralui/core'
import { defaultConfig } from '@thestralui/config/v6'
import { act, render } from '@testing-library/react-native'
import { Activity, StrictMode } from 'react'
import { View } from 'react-native'
import { expect, test, vi } from 'vitest'

const background = style({ backgroundColor: 'background' })

test.each(['first-render', 'updates'] as const)(
  'optional style pieces follow the mounted theme in %s mode',
  (optimizeFor) => {
    const base = getDefaultThestralUIConfig('native')
    const config = createThestralUI({
      ...base,
      settings: { ...base.settings, optimizeFor },
    })
    const renders = vi.fn()
    function Content({ painted }: { painted: boolean }) {
      renders(painted)
      return <View testID="content" style={useStyle(painted ? background : undefined)} />
    }
    const present = <Content painted />
    const absent = <Content painted={false} />
    const root = (dark: boolean, painted: boolean) => (
      <ThestralUIProvider config={config} defaultTheme={dark ? 'dark' : 'light'}>
        {painted ? present : absent}
      </ThestralUIProvider>
    )
    const tree = render(root(false, true))
    const color = () =>
      tree.getByTestId('content', { includeHiddenElements: true }).props.style
        ?.backgroundColor
    try {
      expect(color()).toBe(config.themes.light.background.val)
      tree.rerender(root(true, true))
      expect(color()).toBe(config.themes.dark.background.val)
      tree.rerender(root(true, false))
      renders.mockClear()
      tree.rerender(root(false, false))
      expect(renders).not.toHaveBeenCalled()
      tree.rerender(root(false, true))
      expect(color()).toBe(config.themes.light.background.val)
    } finally {
      tree.unmount()
    }
  }
)

test.each([false, true])(
  'refreshes a same-name palette for a mounted consumer (hidden=%s)',
  (hidden) => {
    const config = createThestralUI(defaultConfig)
    function Content() {
      return <View testID="content" style={useStyle(background)} />
    }
    const subsection = (
      <Theme name="level2">
        <Content />
      </Theme>
    )
    const root = (hide: boolean) => (
      <StrictMode>
        <ThestralUIProvider config={config} defaultTheme="dark">
          <Theme name="dark">
            <Activity mode={hide ? 'hidden' : 'visible'}>{subsection}</Activity>
          </Theme>
        </ThestralUIProvider>
      </StrictMode>
    )
    const tree = render(root(false))
    const color = () =>
      tree.getByTestId('content', { includeHiddenElements: true }).props.style
        .backgroundColor
    const original = config.themes.dark_level2
    try {
      expect(color()).toBe(original.background.val)
      if (hidden) tree.rerender(root(true))
      config.themes.dark_level2 = {
        ...original,
        background: config.themes.light.background,
      }
      act(() => forceUpdateThemes())
      if (hidden) tree.rerender(root(false))
      expect(color()).toBe(config.themes.light.background.val)
    } finally {
      config.themes.dark_level2 = original
      tree.unmount()
    }
  }
)

test.each([true, false])(
  'a retained root refreshes a replaced palette on reveal, initially hidden=%s',
  (initiallyHidden) => {
    const config = createThestralUI(defaultConfig)
    const original = config.themes.dark
    function Content() {
      return <View testID="content" style={useStyle(background)} />
    }
    const detail = (
      <ThestralUIProvider config={config} defaultTheme="dark">
        <Content />
      </ThestralUIProvider>
    )
    const screen = (hidden: boolean) => (
      <Activity mode={hidden ? 'hidden' : 'visible'}>{detail}</Activity>
    )
    const route = render(screen(initiallyHidden))
    try {
      if (!initiallyHidden) route.rerender(screen(true))
      config.themes.dark = { ...original, background: config.themes.light.background }
      act(() => forceUpdateThemes())
      route.rerender(screen(false))
      expect(
        route.getByTestId('content', { includeHiddenElements: true }).props.style
          .backgroundColor
      ).toBe(config.themes.light.background.val)
    } finally {
      config.themes.dark = original
      route.unmount()
    }
  }
)
