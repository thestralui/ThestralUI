import { act, cleanup, render, renderHook } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  ClientOnly,
  ClientOnlyContext,
  Configuration,
  ThestralUIProvider,
  createThestralUI,
  useDidFinishSSR,
  useConfiguration,
  setNonce,
  useMedia,
  configureMedia,
  setMediaState,
  updateMediaListeners,
} from '@thestralui/core'
import { mutateThemes } from '@thestralui/theme'
import { useMemo } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(() => {
  cleanup()
  setNonce('')
})

test('configuration and mutation styles carry the configured nonce', () => {
  setNonce('approved')
  const html = renderToString(
    <ThestralUIProvider config={config}>page</ThestralUIProvider>
  )
  expect(html).toMatch(/<style [^>]*nonce="approved"/)
  expect(html).not.toMatch(/class="[^"]*t_unmounted/)
  mutateThemes({ batch: 'preview', themes: [{ name: 'blue', theme: { color: 'blue' } }] })
  expect(document.querySelector<HTMLStyleElement>('#t_theme_style_preview')?.nonce).toBe(
    'approved'
  )
})

test('client-only content waits for hydration and context switches keep hook order', () => {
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
  const tree = (enabled: boolean) => (
    <ClientOnlyContext.Provider value={enabled}>
      <Child />
    </ClientOnlyContext.Provider>
  )
  view.rerender(tree(true))
  view.rerender(tree(false))
  expect(view.container.textContent).toBe('true')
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
  expect(all.result.current.md).toBe(true)
  one.rerender('md')
  expect(one.result.current).toBe(true)
  act(() => configureMedia({ ...config, media: { md: { minWidth: 10000 } } } as any))
  expect(one.result.current).toBe(false)
  expect(all.result.current.md).toBe(false)
  act(() => configureMedia(config as any))
})

test('disabled views still observe container sizing', async () => {
  const { GroupContext, View } = await import('@thestralui/core')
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
