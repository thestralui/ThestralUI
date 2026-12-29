import { act, cleanup, render, renderHook } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  ClientOnly,
  ClientOnlyContext,
  Configuration,
  ThestralUIProvider,
  View,
  createThestralUI,
  useDidFinishSSR,
  useConfiguration,
  setNonce,
  useMedia,
  configureMedia,
  setMediaState,
  updateMediaListeners,
} from 'thestralui/styling'
import { mutateThemes } from '@thestralui/ui/styling/theme/index'
import { useMemo, useState } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(() => {
  cleanup()
  setNonce('')
})

test('server configuration styles carry the configured nonce', () => {
  setNonce('approved')
  const html = renderToString(
    <ThestralUIProvider config={config}>page</ThestralUIProvider>
  )
  expect(html).toMatch(/<style [^>]*nonce="approved"/)
  expect(html).not.toMatch(/class="[^"]*t_unmounted/)
})

test('remounting a configuration does not copy live atomic rules into another sheet', () => {
  const scene = (
    <ThestralUIProvider config={config}>
      <View data-testid="sized" marginLeft={347} />
    </ThestralUIProvider>
  )
  const first = render(scene)
  expect(getComputedStyle(first.getByTestId('sized')).marginLeft).toBe('347px')
  first.unmount()
  const second = render(scene)
  const element = second.getByTestId('sized')
  const matches = Array.from(document.styleSheets).flatMap((sheet) =>
    Array.from(sheet.cssRules).filter(
      (rule) =>
        rule instanceof CSSStyleRule &&
        rule.style.getPropertyValue('margin-left') === '347px' &&
        element.matches(rule.selectorText)
    )
  )
  expect(matches).toHaveLength(1)
  expect(getComputedStyle(element).marginLeft).toBe('347px')
})

test('a mutation batch carries the configured nonce independently of the provider', () => {
  setNonce('approved')
  mutateThemes({ batch: 'preview', themes: [{ name: 'blue', theme: { color: 'blue' } }] })
  expect(document.querySelector<HTMLStyleElement>('#t_theme_style_preview')?.nonce).toBe(
    'approved'
  )
})

test('client-only content waits for hydration', () => {
  function Child() {
    return <b>{String(useDidFinishSSR())}</b>
  }
  const inner = (
    <>
      <ClientOnly enabled>
        <Child />
      </ClientOnly>
      <Configuration disableSSR>
        <Child />
      </Configuration>
    </>
  )
  expect(renderToString(inner)).toBe('')
  const view = render(inner)
  expect(view.container.textContent).toBe('truetrue')
})

test('changing client-only context preserves hooks after the hydration subscription', () => {
  function Child() {
    const hydrated = useDidFinishSSR()
    const [marker] = useState('mounted')
    return (
      <b>
        {String(hydrated)} {marker}
      </b>
    )
  }
  const tree = (enabled: boolean) => (
    <ClientOnlyContext.Provider value={enabled}>
      <Child />
    </ClientOnlyContext.Provider>
  )
  const view = render(tree(true))
  view.rerender(tree(false))
  expect(view.container.textContent).toBe('true mounted')
  view.rerender(tree(true))
  expect(view.container.textContent).toBe('true mounted')
})

test('the explicit config hands hydration to a named non-default driver', () => {
  const main = { onMount: vi.fn() }
  const motion = { onMount: vi.fn() }
  const { animations, animationDrivers } = config
  try {
    Object.assign(config, {
      animations: main,
      animationDrivers: { default: main, motion },
    })
    render(
      <ThestralUIProvider disableInjectCSS config={config}>
        OK
      </ThestralUIProvider>
    )
    expect(motion.onMount).toHaveBeenCalledOnce()
    expect(main.onMount).toHaveBeenCalledOnce()
  } finally {
    Object.assign(config, { animations, animationDrivers })
  }
})

test('provider resolves omitted config and initializes each selected driver', () => {
  const main = { onMount: vi.fn() }
  const other = { onMount: vi.fn() }
  const next = { onMount: vi.fn() }
  const original = config.animations
  const seen: unknown[] = []
  function Probe() {
    seen.push(useConfiguration().animationDriver)
    return null
  }
  try {
    Object.assign(config, { animations: main })
    // Legacy JavaScript callers may omit the configuration after installing it.
    const LegacyProvider = ThestralUIProvider as React.ComponentType<
      Partial<React.ComponentProps<typeof ThestralUIProvider>>
    >
    const view = render(
      <LegacyProvider>
        <Probe />
      </LegacyProvider>
    )
    expect(seen.at(-1)).toBe(main)
    expect(main.onMount).toHaveBeenCalledOnce()
    const changed = Object.assign(config, {
      animations: next,
      animationDrivers: { default: next, other },
    })
    view.rerender(
      <ThestralUIProvider config={changed as any}>
        <Probe />
      </ThestralUIProvider>
    )
    expect(next.onMount).toHaveBeenCalledOnce()
    expect(other.onMount).toHaveBeenCalledOnce()
  } finally {
    Object.assign(config, { animations: original, animationDrivers: undefined })
  }
})

test('an explicit provider initializes a replacement animation driver once', () => {
  const initial = { onMount: vi.fn() }
  const replacement = { onMount: vi.fn() }
  const { animations, animationDrivers } = config
  const install = (driver: typeof initial) => {
    const settings = Object.assign(config, {
      animations: driver,
      animationDrivers: { default: driver },
    })
    return <ThestralUIProvider config={settings}>Content</ThestralUIProvider>
  }
  try {
    const view = render(install(initial))
    expect(initial.onMount).toHaveBeenCalledOnce()
    view.rerender(install(replacement))
    expect(replacement.onMount).toHaveBeenCalledOnce()
    expect(initial.onMount).toHaveBeenCalledOnce()
  } finally {
    Object.assign(config, { animations, animationDrivers })
  }
})

test('media spread and memo snapshots stay subscribed across reconfiguration', () => {
  const publish = (sm: boolean, md: boolean) =>
    act(() => {
      setMediaState({ sm, md } as any)
      updateMediaListeners()
    })
  publish(false, false)
  const all = renderHook(() => {
    const media = useMedia()
    return useMemo(() => ({ ...media }), [media])
  })
  const one = renderHook((key: 'sm' | 'md') => useMedia()[key], {
    initialProps: 'sm' as 'sm' | 'md',
  })
  publish(false, true)
  expect.soft(all.result.current.md).toBe(true)
  one.rerender('md')
  expect.soft(one.result.current).toBe(true)
  act(() => configureMedia({ ...config, media: { md: { minWidth: 10000 } } } as any))
  expect(one.result.current).toBe(false)
  expect(all.result.current.md).toBe(false)
  act(() => configureMedia(config as any))
})

test('disabled views still observe container sizing', async () => {
  const { GroupContext, View } = await import('thestralui/styling')
  const subscribe = vi.fn(() => () => {})
  const groups = {
    '@row': { state: { pseudo: {}, layout: { width: 400, height: 200 } }, subscribe },
  }
  render(
    <ThestralUIProvider config={config}>
      <GroupContext.Provider value={groups as any}>
        <View disabled disableClassName opacity="@sm/row:0.5" />
      </GroupContext.Provider>
    </ThestralUIProvider>
  )
  expect(subscribe).toHaveBeenCalled()
})
