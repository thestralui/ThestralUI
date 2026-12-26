// Guards the granular re-render contract:
//
//   - Components that read theme tokens (via bare style values or
//     useTheme().val) MUST re-render when the theme they depend on changes.
//   - Components that DO NOT read theme tokens MUST NOT re-render on a theme
//     change. (the regression that motivated this test: a moonshot that
//     dropped the per-component useSyncExternalStore in favour of putting
//     ThemeState directly into ThemeStateContext caused every consumer to
//     re-render on any theme update, killing toggle perf.)
//
// Same shape for media: components that do not author a media clause
// must not re-render when the media state changes.
process.env.THESTRALUI_TARGET = 'web'

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  ThestralUIProvider,
  Theme,
  createThestralUI,
  getMedia,
  setConfig,
  setMediaState,
  updateMediaListeners,
  useMedia,
  useTheme,
} from '@thestralui/core'
import { act, render } from '@testing-library/react'
import { useLayoutEffect, memo, useState } from 'react'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig())

class Counter {
  current = 0
  recordRender() {
    this.current++
  }
}

// memo wraps so a parent JSX re-render alone doesn't bump count.
// Only context/subscription-driven re-renders should count.
const ThemeReader = memo(function ThemeReader({ counter }: { counter: Counter }) {
  counter.recordRender()
  const theme = useTheme()
  // read .val so getThemeProxied tracks 'background' in keys.current
  const bg = theme?.background?.val
  return <span style={{ background: String(bg) }} />
})

const StaticReader = memo(function StaticReader({ counter }: { counter: Counter }) {
  counter.recordRender()
  // no theme access — keys.current stays empty
  return <span style={{ background: 'red' }} />
})

const MediaReader = memo(function MediaReader({ counter }: { counter: Counter }) {
  counter.recordRender()
  const media = useMedia()
  // touch the sm key to populate keys
  const isSm = media.sm
  return <span data-sm={String(isSm)} />
})

describe('theme/media over-render guard', () => {
  test('theme change re-renders theme readers; static readers stay put', () => {
    const themeReader = new Counter()
    const staticReader = new Counter()
    let setName: (n: 'light' | 'dark') => void = () => {}

    function ThemedSubtree() {
      const [name, setN] = useState<'light' | 'dark'>('light')
      useLayoutEffect(() => {
        setName = setN
      }, [])
      return (
        <Theme name={name}>
          <ThemeReader counter={themeReader} />
          <StaticReader counter={staticReader} />
        </Theme>
      )
    }

    render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <ThemedSubtree />
      </ThestralUIProvider>
    )

    const themeBaseline = themeReader.current
    const staticBaseline = staticReader.current

    act(() => {
      setName('dark')
    })

    expect(themeReader.current).toBeGreaterThan(themeBaseline)
    // CRITICAL: static reader must NOT re-render on a theme change it doesn't depend on
    expect(staticReader.current).toBe(staticBaseline)
  })

  test('media change re-renders media readers; static readers stay put', () => {
    const mediaReader = new Counter()
    const staticReader = new Counter()

    render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <MediaReader counter={mediaReader} />
        <StaticReader counter={staticReader} />
      </ThestralUIProvider>
    )

    const mediaBaseline = mediaReader.current
    const staticBaseline = staticReader.current

    act(() => {
      // mediaState tracks boolean active flags per key (not the query config)
      setMediaState({ sm: true, md: false, lg: false, xl: false, xxl: false } as any)
      updateMediaListeners()
    })

    expect(mediaReader.current).toBeGreaterThan(mediaBaseline)
    // CRITICAL: static reader must NOT re-render on a media change it doesn't depend on
    expect(staticReader.current).toBe(staticBaseline)
  })
})

// always calls useTheme (rules of hooks), but only READS a token when asked.
// keys.current stays empty until readTheme flips true, so the subscription must
// be established lazily (the effect re-evaluates shouldSubscribeToTheme every render).
const ConditionalReader = memo(function ConditionalReader({
  counter,
  readTheme,
}: {
  counter: Counter
  readTheme: boolean
}) {
  counter.recordRender()
  const theme = useTheme()
  const bg = readTheme ? theme?.background?.val : 'red'
  return <span style={{ background: String(bg) }} />
})

// re-renders whenever `tick` changes (parent-driven), exercising the
// effect cleanup→setup churn that the renderVersion final-unmount guard sits on.
const TickThemeReader = memo(function TickThemeReader({
  counter,
  tick,
}: {
  counter: Counter
  tick: number
}) {
  counter.recordRender()
  const theme = useTheme()
  const bg = theme?.background?.val
  return <span data-tick={tick} style={{ background: String(bg) }} />
})

describe('theme subscription lifecycle', () => {
  // guards the lazy-subscribe path: a component that does not read theme tokens
  // must NOT subscribe, but once it begins reading them it MUST start updating.
  test('a component that begins reading theme mid-life starts subscribing', () => {
    const counter = new Counter()
    let setName: (n: 'light' | 'dark') => void = () => {}

    function App({ readTheme }: { readTheme: boolean }) {
      const [name, setN] = useState<'light' | 'dark'>('light')
      useLayoutEffect(() => {
        setName = setN
      }, [])
      return (
        <Theme name={name}>
          <ConditionalReader counter={counter} readTheme={readTheme} />
        </Theme>
      )
    }

    const { rerender } = render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <App readTheme={false} />
      </ThestralUIProvider>
    )

    // not reading theme yet → a theme change must NOT re-render it
    const beforeRead = counter.current
    act(() => setName('dark'))
    expect(counter.current).toBe(beforeRead)

    // flip to reading theme: prop change re-renders once, populates keys,
    // effect subscribes
    act(() => {
      rerender(
        <ThestralUIProvider config={conf} defaultTheme="light">
          <App readTheme={true} />
        </ThestralUIProvider>
      )
    })

    const afterRead = counter.current
    // now a theme change MUST re-render it
    act(() => setName('light'))
    expect(counter.current).toBeGreaterThan(afterRead)
  })

  // guards the renderVersion final-unmount guard: parent-driven re-renders run
  // effect cleanup before each new effect; that cleanup must NOT tear down the
  // still-mounted subscription, so theme updates keep arriving after the churn.
  test('a theme reader survives parent re-render churn and still updates on theme change', () => {
    const counter = new Counter()
    let setName: (n: 'light' | 'dark') => void = () => {}
    let bump: () => void = () => {}

    function App() {
      const [name, setN] = useState<'light' | 'dark'>('light')
      const [tick, setTick] = useState(0)
      useLayoutEffect(() => {
        setName = setN
        bump = () => setTick((t) => t + 1)
      }, [])
      return (
        <Theme name={name}>
          <TickThemeReader counter={counter} tick={tick} />
        </Theme>
      )
    }

    render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <App />
      </ThestralUIProvider>
    )

    // churn: 3 parent-driven re-renders, each running the no-deps effect's
    // cleanup→setup. the subscription must persist across all of them.
    act(() => {
      bump()
      bump()
      bump()
    })

    const afterChurn = counter.current
    act(() => setName('dark'))
    // subscription survived the churn → theme change re-renders it
    expect(counter.current).toBeGreaterThan(afterChurn)
  })

  // guards final-unmount cleanup: unmounting one reader must run its cleanup
  // without disturbing a sibling's still-live subscription.
  test('unmounting a theme reader does not break a sibling subscription', () => {
    const a = new Counter()
    const b = new Counter()
    let setName: (n: 'light' | 'dark') => void = () => {}
    let setShowA: (v: boolean) => void = () => {}

    function App() {
      const [name, setN] = useState<'light' | 'dark'>('light')
      const [showA, setSA] = useState(true)
      useLayoutEffect(() => {
        setName = setN
        setShowA = setSA
      }, [])
      return (
        <Theme name={name}>
          {showA ? <ThemeReader counter={a} /> : null}
          <ThemeReader counter={b} />
        </Theme>
      )
    }

    render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <App />
      </ThestralUIProvider>
    )

    // unmount A → its effect's final cleanup runs (renderVersion matches)
    act(() => setShowA(false))

    const bBeforeChange = b.current
    act(() => setName('dark'))
    // sibling B's subscription is untouched → it still updates
    expect(b.current).toBeGreaterThan(bBeforeChange)
  })
})

describe('first-render optimization mode', () => {
  let previousMediaState: ReturnType<typeof getMedia>

  beforeAll(() => {
    previousMediaState = getMedia()
  })

  afterAll(() => {
    setMediaState(previousMediaState)
    setConfig(conf)
  })

  test('keeps theme/media values reactive without granular key tracking', () => {
    const defaultConfig = getDefaultThestralUIConfig()
    const firstRenderConfig = createThestralUI({
      ...defaultConfig,
      settings: {
        ...defaultConfig.settings,
        optimizeFor: 'first-render',
      },
    })
    const dormantThemeReader = new Counter()
    const dormantMediaReader = new Counter()
    let setName: (name: 'light' | 'dark') => void = () => {}

    const DormantThemeReader = memo(function DormantThemeReader() {
      dormantThemeReader.recordRender()
      useTheme()
      return null
    })

    const DormantMediaReader = memo(function DormantMediaReader() {
      dormantMediaReader.recordRender()
      useMedia()
      return null
    })

    function Reader() {
      const theme = useTheme()
      const media = useMedia()
      if (!theme.background) throw new Error('Expected a background token')
      const background = theme.background.val
      const backgroundAlias = theme['background']

      return (
        <span
          data-testid="first-render-reader"
          data-background={String(background)}
          data-background-alias={String(backgroundAlias.val)}
          data-background-get={String(theme.background.get('web'))}
          data-sm={String(media.sm)}
          style={{ background: String(background) }}
        />
      )
    }

    function App() {
      const [name, setThemeName] = useState<'light' | 'dark'>('light')
      useLayoutEffect(() => {
        setName = setThemeName
      }, [])

      return (
        <Theme name={name}>
          <Reader />
          <DormantThemeReader />
          <DormantMediaReader />
        </Theme>
      )
    }

    setMediaState({ sm: false, md: false, lg: false, xl: false, xxl: false } as any)

    const { getByTestId } = render(
      <ThestralUIProvider config={firstRenderConfig} defaultTheme="light">
        <App />
      </ThestralUIProvider>
    )
    const reader = getByTestId('first-render-reader')
    const initialBackground = reader.style.background

    expect(reader.dataset.background).toBe('#fff')
    expect(reader.dataset.backgroundAlias).toBe('#fff')
    expect(reader.dataset.backgroundGet).toContain('var(--')
    expect(reader.dataset.sm).toBe('false')

    const dormantThemeBaseline = dormantThemeReader.current
    act(() => {
      setName('dark')
    })

    expect(reader.dataset.background).toBe('#000')
    expect(reader.style.background).not.toBe(initialBackground)
    expect(dormantThemeReader.current).toBeGreaterThan(dormantThemeBaseline)

    const dormantMediaBaseline = dormantMediaReader.current
    act(() => {
      setMediaState({ sm: true, md: false, lg: false, xl: false, xxl: false } as any)
      updateMediaListeners()
    })

    expect(reader.dataset.sm).toBe('true')
    expect(dormantMediaReader.current).toBeGreaterThan(dormantMediaBaseline)
  })
})
