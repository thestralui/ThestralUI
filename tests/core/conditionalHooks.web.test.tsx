import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  ThestralUIProvider,
  Theme,
  View,
  createStyledContext,
  createStyledHOC,
  styled,
  createThestralUI,
  getThemeProviderChainSizes,
  hooks,
  useThemeName,
} from '@thestralui/core'
import { render, renderHook } from '@testing-library/react'
import { useRef, useState } from 'react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

function ThemeName() {
  return <output>{useThemeName()}</output>
}

test('disabling and restoring a theme releases and recreates its provider registration', () => {
  const tree = (disable: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Theme disable={disable} name="dark">
        <ThemeName />
      </Theme>
    </ThestralUIProvider>
  )
  const result = render(tree(true))
  const disabled = getThemeProviderChainSizes()
  expect(result.container.textContent).toBe('light')
  result.rerender(tree(false))
  expect(result.container.textContent).toBe('dark')
  expect(getThemeProviderChainSizes().parents).toBe(disabled.parents + 1)
  result.rerender(tree(true))
  expect(result.container.textContent).toBe('light')
  expect(getThemeProviderChainSizes()).toEqual(disabled)
})

test('a styled host can acquire and drop its own theme while inheriting a parent theme', () => {
  const tree = (themed: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <View data-disable-theme {...(themed ? { theme: 'dark' as const } : {})}>
        <ThemeName />
      </View>
    </ThestralUIProvider>
  )
  const result = render(tree(false))
  expect(result.container.textContent).toBe('light')
  result.rerender(tree(true))
  expect(result.container.textContent).toBe('dark')
  result.rerender(tree(false))
  expect(result.container.textContent).toBe('light')
})

test('switching between a custom host and a DOM host preserves the next hook', () => {
  function CustomHost() {
    return null
  }
  const hook = renderHook(
    ({ dom }) => {
      const ref = useRef(
        {} as Parameters<NonNullable<typeof hooks.usePropsTransform>>[2]['current']
      )
      const props = hooks.usePropsTransform!(
        dom ? 'a' : CustomHost,
        {
          href: '/target',
          hrefAttrs: { target: 'blank' },
        },
        ref
      )
      const [state] = useState('mounted')
      return { state, target: props?.target }
    },
    { initialProps: { dom: false } }
  )
  expect(hook.result.current).toEqual({ state: 'mounted', target: undefined })
  hook.rerender({ dom: true })
  expect(hook.result.current).toEqual({ state: 'mounted', target: '_blank' })
  hook.rerender({ dom: false })
  expect(hook.result.current).toEqual({ state: 'mounted', target: undefined })
})

test('a conditionally themed HOC forwards its styled context overrides', () => {
  const context = createStyledContext({ label: 'parent' })
  const Frame = styled(View, { context })
  function Label() {
    return <output>{context.useStyledContext().label}</output>
  }
  const Wrapped = createStyledHOC(Frame, (_props: { label: string }) => <Label />)
  const tree = (themed: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Wrapped label="child" {...(themed ? { theme: 'dark' as const } : {})} />
    </ThestralUIProvider>
  )
  const result = render(tree(false))
  expect(result.container.textContent).toBe('parent')
  result.rerender(tree(true))
  expect(result.container.textContent).toBe('child')
  result.rerender(tree(false))
  expect(result.container.textContent).toBe('parent')
})
