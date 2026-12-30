import './configure'
import { Activity, act, createRef } from 'react'
import { SafeAreaInsetsContext } from '../../../packages/ui/src/components/navigation/navigation-stack/navigation-safe-area'
import TestRenderer from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import {
  CollapsingMediaScrollView,
  DisclosureRows,
  SectionScrollView,
} from '../../../packages/ui/src/components/layout/section-scroll-view/section-scroll-view.parts'

function rowLabel(props: unknown) {
  return props && typeof props === 'object' && 'children' in props
    ? props.children
    : undefined
}

const reader = vi.hoisted(() => ({
  change: undefined as ((on: boolean) => void) | undefined,
  stop: vi.fn(),
}))
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'android' },
  AccessibilityInfo: {
    isScreenReaderEnabled: async () => true,
    addEventListener: (event: string, change: (on: boolean) => void) => {
      if (event === 'screenReaderChanged') reader.change = change
      return { remove: reader.stop }
    },
  },
}))
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-stack/navigation-primitives',
  async () => ({
    useVoiceOver: (
      await import('../../../packages/ui/src/components/navigation/navigation-stack/navigation-primitives.native')
    ).useVoiceOver,
    Platform: { OS: 'android' },
    ScrollView: 'main',
    View: 'div',
  })
)
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-stack/navigation-safe-area',
  async () => ({
    SafeAreaInsetsContext: (await import('react')).createContext(null),
    SafeAreaProvider: 'section',
    SafeAreaView: 'aside',
  })
)
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-stack/scroll-focus-region',
  async () => ({
    mediaLayoutHeight: (
      await import('../../../packages/ui/src/components/navigation/navigation-stack/scroll-focus-region.native')
    ).mediaLayoutHeight,
    ScrollFocusRegion: 'article',
    getSectionReaderGroup: () => 'section',
  })
)

test('wrapped actions can share a row edge without losing their horizontal gap or hit regions', async () => {
  const scene = (rowSpacing?: number) => (
    <DisclosureRows wrap spacing={8} rowSpacing={rowSpacing}>
      <button type="button">address</button>
      <button type="button">hours</button>
    </DisclosureRows>
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(scene(0))
  })
  try {
    const [address, hours] = tree.root.findAllByType('button').map((node) => node.parent!)
    expect(address).not.toBe(hours)
    expect(address.parent!.props.style).toMatchObject({ gap: 8, rowGap: 0 })
    for (const target of [address, hours]) {
      expect(target.props).toMatchObject({
        collapsable: false,
        style: { overflow: 'hidden', maxWidth: '100%' },
      })
    }
    await act(async () => tree.update(scene()))
    expect(address.parent!.props.style.gap).toBe(8)
    expect(address.parent!.props.style.rowGap).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('explicit hero reveal uses the live host and respects the current motion setting', async () => {
  const ref = createRef<{ scrollToTop(): void }>()
  const host = { scrollTo: vi.fn() }
  const scene = (animated: boolean) => (
    <SectionScrollView
      ref={ref}
      hero="cover"
      sections={[]}
      renderTabs={() => null}
      animated={animated}
    />
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(scene(true), {
      createNodeMock: ({ type }) => (type === 'main' ? host : null),
    })
  })
  try {
    expect(host.scrollTo).not.toHaveBeenCalled()
    ref.current!.scrollToTop()
    await act(async () => tree.update(scene(false)))
    ref.current!.scrollToTop()
    expect(host.scrollTo.mock.calls).toEqual([
      [{ y: 0, animated: true }],
      [{ y: 0, animated: false }],
    ])
  } finally {
    await act(async () => tree.unmount())
  }
  expect(ref.current).toBeNull()
})

test('Android reader reveal covers the section list and tab strip above the fixed footer', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <SectionScrollView
        hero="photo"
        sections={[{ id: 'deals', body: <button type="button">Offer</button> }]}
        renderTabs={() => <nav>Sections</nav>}
        footer={<footer>Pay</footer>}
      />
    )
  })
  try {
    const region = tree.root.findByType('article')
    expect(region.props.style).toMatchObject({
      flex: 1,
      minHeight: 0,
      overflow: 'hidden',
    })
    expect(region.findByType('main').findByType('button').children).toEqual(['Offer'])
    expect(region.findByType('nav').children).toEqual(['Sections'])
    expect(tree.root.findByType('footer').parent).toBe(region.parent)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android marks the floating section header as a separate reader toolbar', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <SectionScrollView
        hero="photo"
        sections={[]}
        renderHeader={() => <button type="button">Back</button>}
        renderTabs={() => <nav>Sections</nav>}
      />
    )
  })
  try {
    const region = tree.root.findByType('article')
    const header = region.findByProps({ accessibilityRole: 'toolbar' })
    expect(header.parent).toBe(region)
    expect(header.props.pointerEvents).toBe('box-none')
    expect(header.findByType('button').children).toEqual(['Back'])
    expect(header.findAllByType('main')).toHaveLength(0)
    expect(header.findAllByType('nav')).toHaveLength(0)
    expect(region.findByType('nav').parent!.props.accessibilityRole).toBe('tablist')
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android venue tabs keep a manual jump on return and track stationary layout changes', async () => {
  const host = { scrollTo: vi.fn() }
  const scene = (mode: 'visible' | 'hidden') => (
    <Activity mode={mode}>
      <SectionScrollView
        hero="cover"
        sections={[
          { id: 'menu', body: 'menu' },
          { id: 'ask', body: 'question' },
          { id: 'reviews', body: 'ratings' },
        ]}
        animated={false}
        renderHeader={() => 'header'}
        renderTabs={(selected, reveal) => (
          <button type="button" onClick={() => reveal(1)}>
            {selected}
          </button>
        )}
        footer={<footer>Book</footer>}
      />
    </Activity>
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(scene('visible'), {
      createNodeMock: ({ type }) => (type === 'main' ? host : null),
    })
  })
  const scroll = () => tree.root.findByType('main')
  const tabs = () => tree.root.findByType('button')
  const layout = (y: number, height: number) => ({
    nativeEvent: { layout: { y, height } },
  })
  const measure = (children: string, y: number, height: number) =>
    tree.root.findByProps({ children }).props.onLayout(layout(y, height))
  try {
    expect(scroll().props.contentInset).toBeUndefined()
    expect(scroll().findAllByType('footer')).toHaveLength(0)
    await act(async () => {
      measure('cover', 0, 300)
      measure('header', 0, 56)
      tabs().parent!.props.onLayout(layout(0, 52))
      measure('menu', 352, 348)
      measure('question', 700, 270)
      measure('ratings', 970, 430)
    })
    tabs().props.onClick()
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 592, animated: false })
    await act(async () => {
      scroll().props.onScroll({
        nativeEvent: {
          contentOffset: { y: 592 },
          contentSize: { height: 1400 },
          layoutMeasurement: { height: 400 },
        },
      })
    })
    expect(tabs().props.children).toBe(1)
    await act(async () => tree.update(scene('hidden')))
    await act(async () => tree.update(scene('visible')))
    expect(tabs().props.children).toBe(1)
    await act(async () => scroll().props.onLayout(layout(0, 808)))
    expect(tabs().props.children).toBe(2)
    await act(async () => scroll().props.onContentSizeChange(800, 1540))
    expect(tabs().props.children).toBe(1)
    expect(host.scrollTo).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android measures venue tabs without exposing them over the status bar during entry', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <SectionScrollView
        hero="photo"
        mediaHeight={220}
        sections={[{ id: 'offers', body: 'deals' }]}
        renderHeader={() => 'navigation'}
        renderTabs={() => 'sections'}
      />
    )
  })
  const tabs = () => tree.root.findByProps({ children: 'sections' }).props
  const measure = (children: string, height: number) =>
    tree.root
      .findByProps({ children })
      .props.onLayout({ nativeEvent: { layout: { height } } })
  try {
    expect(tabs().pointerEvents).toBe('none')
    expect(tabs().importantForAccessibility).toBe('no-hide-descendants')
    expect(tabs().style).toContainEqual(expect.objectContaining({ opacity: 0 }))
    await act(async () => {
      measure('sections', 48)
      measure('navigation', 72)
    })
    expect(tabs().pointerEvents).toBe('none')
    expect(tree.root.findByType('main').props.style.marginTop).toBe(0)
    await act(async () => measure('photo', 380))
    expect(tabs().style).toContainEqual({ top: 380 })
    expect(tabs().importantForAccessibility).not.toBe('no-hide-descendants')
    expect(tabs().pointerEvents).not.toBe('none')
    await act(async () => measure('photo', 0))
    expect(tabs().pointerEvents).not.toBe('none')
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a compact bar waits for the measured hero title to scroll out, including after reflow', async () => {
  const scene = (offset?: number) => (
    <SectionScrollView
      hero="photo and venue name"
      mediaHeight={240}
      titleRevealOffset={offset}
      sections={[{ id: 'menu', body: 'menu' }]}
      renderHeader={(compact, titleVisible) => (
        <header>{!compact ? 'photo' : titleVisible ? 'name' : 'actions'}</header>
      )}
      renderTabs={() => 'tabs'}
    />
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(scene(46))
  })
  const header = () => tree.root.findByType('header')
  const scroll = () => tree.root.findByType('main')
  const move = async (y: number) =>
    act(async () =>
      scroll().props.onScroll({
        nativeEvent: {
          contentOffset: { y },
          contentSize: { height: 1400 },
          layoutMeasurement: { height: 500 },
        },
      })
    )
  try {
    await act(async () =>
      header().parent!.props.onLayout({ nativeEvent: { layout: { height: 60 } } })
    )
    await move(179)
    expect(header().children).toEqual(['photo'])
    await move(180)
    expect(header().children).toEqual(['actions'])
    expect(scroll().props.style.marginTop).toBe(60)
    await move(225)
    expect(header().children).toEqual(['actions'])
    await move(226)
    expect(header().children).toEqual(['name'])
    await act(async () => tree.update(scene(100)))
    expect(header().children).toEqual(['actions'])
    await move(280)
    expect(header().children).toEqual(['name'])
    await move(210)
    expect(header().children).toEqual(['actions'])
    await act(async () => tree.update(scene()))
    expect(header().children).toEqual(['name'])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android reader scroll keeps the entire trailer action above the moving card', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <CollapsingMediaScrollView
        media="preview"
        controls={<button type="button">Play</button>}
        renderHeader={() => 'language'}
        mediaHeight={416}
      >
        <p>Synopsis</p>
      </CollapsingMediaScrollView>
    )
  })
  try {
    const scroll = tree.root.findByType('main')
    const action = scroll.findByType('button')
    const row = action.parent!
    await act(async () => row.props.onLayout({ nativeEvent: { layout: { height: 56 } } }))
    await act(async () =>
      scroll.props.onScroll({ nativeEvent: { contentOffset: { y: 41 } } })
    )
    expect(row.props.style.transform).toEqual([{ translateY: 0 }])
    expect(row.props.importantForAccessibility).toEqual('auto')
    await act(async () => reader.change!(false))
    expect(row.props.style.transform).toEqual([{ translateY: 41 }])
    await act(async () => reader.change!(true))
    expect(row.props.style.transform).toEqual([{ translateY: 0 }])
    expect(scroll.findByType('button')).toBe(action)
  } finally {
    await act(async () => tree.unmount())
  }
  expect(reader.stop).toHaveBeenCalled()
})

test('expanded media rows clear the fixed panel without reversing a manual scroll', async () => {
  const ref = createRef<{ revealThrough(end: number): void }>()
  const host = { scrollTo: vi.fn() }
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <CollapsingMediaScrollView
        ref={ref}
        media="preview"
        mediaHeight={160}
        controls="play"
        renderHeader={() => 'header'}
        footer="tickets"
      >
        story
      </CollapsingMediaScrollView>,
      { createNodeMock: ({ type }) => (type === 'main' ? host : null) }
    )
  })
  try {
    const scroll = tree.root.findByType('main')
    const layout = (height: number) => ({ nativeEvent: { layout: { height } } })
    ref.current!.revealThrough(520)
    expect(host.scrollTo).not.toHaveBeenCalled()
    await act(async () => {
      scroll.parent!.props.onLayout(layout(640))
      tree.root.findByProps({ children: 'header' }).props.onLayout(layout(112))
      tree.root.findByProps({ children: 'play' }).props.onLayout(layout(80))
    })
    ref.current!.revealThrough(448)
    ref.current!.revealThrough(Infinity)
    expect(host.scrollTo).not.toHaveBeenCalled()
    ref.current!.revealThrough(520)
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 72, animated: false })
    await act(async () => {
      scroll.props.onScroll({ nativeEvent: { contentOffset: { y: 90 } } })
    })
    ref.current!.revealThrough(520)
    expect(host.scrollTo).toHaveBeenCalledOnce()
    await act(async () => scroll.parent!.props.onLayout(layout(590)))
    ref.current!.revealThrough(520)
    expect(host.scrollTo).toHaveBeenLastCalledWith({ y: 122, animated: false })
  } finally {
    await act(async () => tree.unmount())
  }
  expect(ref.current).toBeNull()
})

test('collapsing a media disclosure only reverses its own confirmed scroll', async () => {
  const ref = createRef<{ revealThrough(end: number): void | (() => void) }>()
  const host = { scrollTo: vi.fn() }
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <CollapsingMediaScrollView
        ref={ref}
        media="preview"
        mediaHeight={180}
        renderHeader={() => 'header'}
        footer="tickets"
      >
        story
      </CollapsingMediaScrollView>,
      { createNodeMock: ({ type }) => (type === 'main' ? host : null) }
    )
  })
  const scroll = () => tree.root.findByType('main')
  const move = (y: number) =>
    act(async () => scroll().props.onScroll({ nativeEvent: { contentOffset: { y } } }))
  const resize = (height: number) =>
    act(async () =>
      scroll().parent!.props.onLayout({ nativeEvent: { layout: { height } } })
    )
  try {
    await resize(618)
    await move(6)
    const expand = () => ref.current!.revealThrough(468)
    const restore = expand()
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 30, animated: false })
    await move(29.9)
    restore?.()
    restore?.()
    expect(host.scrollTo).toHaveBeenCalledTimes(2)
    expect(host.scrollTo).toHaveBeenLastCalledWith({ y: 6, animated: false })
    await move(6)
    const beforeAck = expand()
    beforeAck?.()
    expect(host.scrollTo).toHaveBeenCalledTimes(3)
    const replaced = expand()
    const current = expand()
    await move(30)
    replaced?.()
    await move(50)
    await move(30)
    current?.()
    expect(host.scrollTo).toHaveBeenCalledTimes(5)
    await move(6)
    await act(async () => reader.change!(false))
    const dragged = expand()
    await move(30)
    scroll().props.onScrollBeginDrag()
    scroll().props.onScrollEndDrag()
    dragged?.()
    expect(host.scrollTo).toHaveBeenCalledTimes(6)
    await move(6)
    const resized = expand()
    await move(30)
    await resize(590)
    resized?.()
    expect(host.scrollTo).toHaveBeenCalledTimes(7)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('media disclosure follows a taller title during handoff unless the reader scrolls away', async () => {
  const ref = createRef<{ revealThrough(end: number): void | (() => void) }>()
  const host = { scrollTo: vi.fn() }
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <CollapsingMediaScrollView
        ref={ref}
        media="preview"
        mediaHeight={144}
        controls="play"
        renderHeader={(compact) => (compact ? 'title' : 'language')}
        footer="tickets"
      >
        story
      </CollapsingMediaScrollView>,
      { createNodeMock: ({ type }) => (type === 'main' ? host : null) }
    )
  })
  const scroll = () => tree.root.findByType('main')
  const move = (y: number) =>
    act(async () => scroll().props.onScroll({ nativeEvent: { contentOffset: { y } } }))
  const layout = (height: number) => ({ nativeEvent: { layout: { height } } })
  const measure = (children: string, height: number) =>
    tree.root.findByProps({ children }).props.onLayout(layout(height))
  try {
    await act(async () => {
      scroll().parent!.props.onLayout(layout(685))
      measure('language', 82)
      measure('play', 58)
    })
    ref.current!.revealThrough(880)
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 339, animated: false })
    await move(339.1)
    await act(async () => measure('title', 151))
    expect(host.scrollTo).toHaveBeenLastCalledWith({ y: 404, animated: false })
    await move(404)
    await act(async () => measure('title', 161))
    expect(host.scrollTo).toHaveBeenCalledTimes(2)
    await move(0)
    await act(async () => measure('language', 82))
    ref.current!.revealThrough(880)
    await move(339)
    await move(310)
    await act(async () => measure('title', 151))
    expect(host.scrollTo).toHaveBeenCalledTimes(3)
    expect(host.scrollTo).toHaveBeenLastCalledWith({ y: 339, animated: false })

    // The first reveal replaces the language control with a taller title.
    // Closing the story still belongs to the original scroll, even though
    // Android acknowledged a second offset after measuring that title.
    const expand = async () => {
      await move(6)
      await act(async () => measure('language', 82))
      const restore = ref.current!.revealThrough(880)
      await move(339)
      await act(async () => measure('title', 151))
      expect(host.scrollTo).toHaveBeenLastCalledWith({ y: 404, animated: false })
      await move(404)
      host.scrollTo.mockClear()
      return restore
    }
    const restore = await expand()
    restore?.()
    restore?.()
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 6, animated: false })

    const dragged = await expand()
    scroll().props.onScrollBeginDrag()
    scroll().props.onScrollEndDrag()
    dragged?.()
    expect(host.scrollTo).not.toHaveBeenCalled()

    const moved = await expand()
    await move(407)
    await move(404)
    moved?.()
    expect(host.scrollTo).not.toHaveBeenCalled()

    const changed = await expand()
    await act(async () => measure('title', 161))
    changed?.()
    expect(host.scrollTo).not.toHaveBeenCalled()

    const resized = await expand()
    await act(async () => scroll().parent!.props.onLayout(layout(620)))
    resized?.()
    expect(host.scrollTo).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('the same physical media controls can move below the compact title without cancelling a return', async () => {
  const ref = createRef<{ revealThrough(end: number): void | (() => void) }>()
  const host = { scrollTo: vi.fn() }
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <CollapsingMediaScrollView
        ref={ref}
        media="preview"
        mediaHeight={144}
        controls="play"
        collapseOffset={12}
        renderHeader={(compact) => (compact ? 'title' : 'language')}
        footer="tickets"
      >
        story
      </CollapsingMediaScrollView>,
      { createNodeMock: ({ type }) => (type === 'main' ? host : null) }
    )
  })
  const scroll = tree.root.findByType('main')
  const layout = (height: number) => ({ nativeEvent: { layout: { height } } })
  const measure = (child: string, height: number) =>
    tree.root.findByProps({ children: child }).props.onLayout(layout(height))
  const move = (y: number) =>
    act(async () => scroll.props.onScroll({ nativeEvent: { contentOffset: { y } } }))
  const { PixelRatio } = await import('react-native')
  const density = 2.625
  const dp = (pixels: number) => Math.fround(pixels / density)
  const round = vi
    .spyOn(PixelRatio, 'roundToNearestPixel')
    .mockImplementation((value) => Math.round(value * density) / density)
  try {
    // Fabric reports the difference of two screen coordinates. Moving
    // this 153 px row at 420 dpi changes its height in dp by 0.0000076.
    const original = dp(378) - dp(225)
    const remeasured = dp(549) - dp(396)
    expect(remeasured).not.toBe(original)
    const expand = async () => {
      await move(0)
      await act(async () => {
        scroll.parent!.props.onLayout(layout(dp(1840)))
        measure('language', dp(216))
        measure('play', original)
      })
      const restore = ref.current!.revealThrough(719.14288)
      expect(host.scrollTo.mock.lastCall![0].y).toBeCloseTo(162.19, 2)
      await move(dp(426))
      await act(async () => measure('title', dp(396)))
      expect(host.scrollTo.mock.lastCall![0].y).toBeCloseTo(227.333, 2)
      await move(dp(597))
      host.scrollTo.mockClear()
      return restore
    }
    const restore = await expand()
    await act(async () => measure('play', remeasured))
    restore?.()
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 0, animated: false })

    const resized = await expand()
    await act(async () => measure('play', remeasured + 1 / density))
    resized?.()
    expect(host.scrollTo).not.toHaveBeenCalled()
  } finally {
    round.mockRestore()
    await act(async () => tree.unmount())
  }
})

test('Android reader reveal survives a taller media title without redirecting a gesture or resize', async () => {
  const host = { scrollTo: vi.fn() }
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <CollapsingMediaScrollView
        media="preview"
        mediaHeight={144}
        controls="play"
        collapseOffset={12}
        renderHeader={(compact) => (compact ? 'title' : 'language')}
        footer="tickets"
      >
        genres
      </CollapsingMediaScrollView>,
      { createNodeMock: ({ type }) => (type === 'main' ? host : null) }
    )
  })
  const scroll = () => tree.root.findByType('main')
  const move = (y: number) =>
    act(async () => scroll().props.onScroll({ nativeEvent: { contentOffset: { y } } }))
  const layout = (height: number) => ({ nativeEvent: { layout: { height } } })
  const measure = (children: string, height: number) =>
    tree.root.findByProps({ children }).props.onLayout(layout(height))
  const reset = async () => {
    await move(0)
    await act(async () => {
      scroll().parent!.props.onLayout(layout(685))
      measure('language', 82)
      measure('play', 58)
    })
  }
  try {
    await reset()
    // SHOW_ON_SCREEN scrolls the native host directly. The card begins at
    // 144 before the title appears, then at 151 + 58 after layout.
    await move(120)
    await act(async () => measure('title', 151))
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 185, animated: false })
    await move(185)
    await act(async () => measure('title', 161))
    await reset()
    await move(120)
    await move(118)
    await act(async () => measure('title', 151))
    await reset()
    await move(120)
    await act(async () => scroll().parent!.props.onLayout(layout(610)))
    await act(async () => measure('title', 151))
    await reset()
    scroll().props.onScrollBeginDrag()
    await move(120)
    scroll().props.onScrollEndDrag()
    await act(async () => measure('title', 151))
    await reset()
    await act(async () => reader.change!(false))
    await move(120)
    await act(async () => measure('title', 151))
    expect(host.scrollTo).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android media hands the heading from the card to the bar at the same scroll position', async () => {
  const scene = (offset: number) => (
    <CollapsingMediaScrollView
      media="preview"
      mediaHeight={256}
      collapseOffset={offset}
      handle="grip"
      renderHeader={(compact) => <header>{compact ? 'Film' : 'Language'}</header>}
    >
      {(compact) => <h1 aria-hidden={compact}>Film</h1>}
    </CollapsingMediaScrollView>
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(scene(12))
  })
  const bar = () => tree.root.findByType('header')
  const scroll = () => tree.root.findByType('main')
  const move = (y: number) =>
    act(async () => scroll().props.onScroll({ nativeEvent: { contentOffset: { y } } }))
  const check = (compact: boolean) => {
    expect(bar().children).toEqual([compact ? 'Film' : 'Language'])
    expect(scroll().findByType('h1').props['aria-hidden']).toBe(compact)
  }
  try {
    await act(async () =>
      bar().parent!.props.onLayout({ nativeEvent: { layout: { height: 82 } } })
    )
    await move(185)
    check(false)
    await move(186)
    check(true)
    await act(async () => tree.update(scene(20)))
    check(false)
    await move(194)
    check(true)
    await move(173)
    check(false)
    await act(async () => tree.update(scene(-4)))
    check(false)
    await move(174)
    check(true)
    await move(0)
    check(false)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android reader can fill the media viewport with a long paragraph without pinning the grip over it', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <CollapsingMediaScrollView
        media="preview"
        mediaHeight={256}
        handle="grip"
        renderHeader={() => 'header'}
      >
        <button type="button">Full synopsis</button>
      </CollapsingMediaScrollView>
    )
  })
  try {
    const scroll = tree.root.findByType('main')
    const synopsis = scroll.findByType('button')
    expect(scroll.props.stickyHeaderIndices).toBeUndefined()
    expect(scroll.findByProps({ children: 'grip' })).toBeDefined()
    await act(async () => reader.change!(false))
    expect(scroll.props.stickyHeaderIndices).toEqual([1])
    await act(async () => reader.change!(true))
    expect(scroll.props.stickyHeaderIndices).toBeUndefined()
    expect(scroll.findByType('button')).toBe(synopsis)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android section stops use the pinned viewport and leave oversized content freely scrollable', async () => {
  const scene = (snapToSections = false) => (
    <SectionScrollView
      hero="cover"
      sections={[
        { id: 'menu', body: 'menu' },
        { id: 'ask', body: 'question' },
        { id: 'reviews', body: 'ratings' },
      ]}
      snapToSections={snapToSections}
      mediaHeight={300}
      renderTabs={() => 'tabs'}
      renderHeader={() => 'header'}
    />
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(scene())
  })
  const scroll = () => tree.root.findByType('main')
  const layout = (y: number, height: number) => ({
    nativeEvent: { layout: { y, height } },
  })
  const measure = (children: string, y: number, height: number) =>
    tree.root.findByProps({ children }).props.onLayout(layout(y, height))
  try {
    await act(async () => {
      measure('cover', 0, 300)
      measure('header', 0, 56)
      measure('tabs', 0, 52)
      measure('menu', 352, 348)
      measure('question', 700, 270)
      scroll().props.onLayout(layout(0, 608))
      scroll().props.onContentSizeChange(400, 1400)
    })
    expect(scroll().props.snapToOffsets).toBeUndefined()
    await act(async () => tree.update(scene(true)))
    expect(scroll().props.snapToOffsets).toBeUndefined()
    await act(async () => measure('ratings', 970, 430))
    const last = () => tree.root.findByProps({ children: 'ratings' })
    expect(last().props.style).toEqual({ minHeight: 500 })
    expect(scroll().props.snapToOffsets).toEqual([0, 244, 592, 792])
    await act(async () => {
      scroll().props.onScroll({
        nativeEvent: {
          contentOffset: { y: 592 },
          contentSize: { height: 1292 },
          layoutMeasurement: { height: 500 },
        },
      })
    })
    expect(scroll().props.snapToOffsets).toEqual([0, 244, 592, 792])
    await act(async () => scroll().props.onLayout(layout(0, 380)))
    expect(scroll().props.snapToOffsets).toBeUndefined()
    await act(async () => scroll().props.onLayout(layout(0, 500)))
    expect(scroll().props.snapToOffsets).toEqual([0, 244, 592, 792])
    await act(async () => scroll().props.onContentSizeChange(400, 1362))
    expect(scroll().props.snapToOffsets).toEqual([0, 244, 592, 862])
    await act(async () => tree.update(scene()))
    expect(scroll().props.snapToOffsets).toBeUndefined()
    expect(last().props.style).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android can page through a tall section without skipping its interior or the trailing actions', async () => {
  const scene = (animated = true) => (
    <SectionScrollView
      hero="cover"
      sections={[
        { id: 'summary', body: 'summary' },
        { id: 'menu', body: 'menu' },
        { id: 'reviews', body: 'reviews' },
      ]}
      snapToSections="pages"
      animated={animated}
      renderTabs={() => 'tabs'}
    />
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(scene())
  })
  const scroll = () => tree.root.findByType('main')
  const layout = (y: number, height: number) => ({
    nativeEvent: { layout: { y, height } },
  })
  const measure = (children: string, y: number, height: number) =>
    tree.root.findByProps({ children }).props.onLayout(layout(y, height))
  try {
    await act(async () => {
      measure('cover', 0, 200)
      measure('tabs', 0, 50)
      measure('summary', 250, 300)
      measure('menu', 550, 1200)
      scroll().props.onLayout(layout(0, 550))
      scroll().props.onContentSizeChange(400, 3050)
    })
    expect(scroll().props.snapToOffsets).toBeUndefined()
    await act(async () => measure('reviews', 1750, 1300))
    expect(scroll().props.snapToOffsets).toEqual([
      0, 200, 500, 900, 1300, 1700, 2100, 2500,
    ])
    expect(scroll().props.disableIntervalMomentum).toBe(true)
    await act(async () => {
      scroll().props.onScroll({
        nativeEvent: {
          contentOffset: { y: 500 },
          contentSize: { height: 3000 },
          layoutMeasurement: { height: 500 },
        },
      })
    })
    expect(scroll().props.snapToOffsets).toEqual([
      0, 200, 500, 900, 1300, 1700, 2100, 2500,
    ])
    await act(async () => scroll().props.onLayout(layout(0, 300)))
    const resized = scroll().props.snapToOffsets as number[]
    expect(resized).toContain(1700)
    expect(resized.at(-1)).toBe(2700)
    for (let i = 1; i < resized.length; i++) {
      expect(resized[i] - resized[i - 1]).toBeGreaterThan(0)
      expect(resized[i] - resized[i - 1]).toBeLessThanOrEqual(300)
    }
    await act(async () => tree.update(scene(false)))
    expect(scroll().props.snapToOffsets).toBeUndefined()
    expect(scroll().props.disableIntervalMomentum).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('an Android drag that crosses a short cover cannot skip the first reading pane', async () => {
  const host = { scrollTo: vi.fn() }
  const scene = (animated: boolean) => (
    <SectionScrollView
      hero="cover"
      sections={[
        { id: 'steps', body: 'steps' },
        { id: 'bill', body: 'bill' },
        { id: 'reviews', body: 'reviews' },
      ]}
      snapToSections="pages"
      animated={animated}
      renderTabs={(_, reveal) => (
        <button type="button" onClick={() => reveal(1)}>
          sections
        </button>
      )}
    />
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(scene(true), {
      createNodeMock: ({ type }) => (type === 'main' ? host : null),
    })
  })
  const scroll = () => tree.root.findByType('main').props
  const position = (y: number) => ({ nativeEvent: { contentOffset: { x: 0, y } } })
  const layout = (y: number, height: number) => ({
    nativeEvent: { layout: { y, height } },
  })
  const measure = (children: string, y: number, height: number) =>
    tree.root.findByProps({ children }).props.onLayout(layout(y, height))
  const tabs = () => tree.root.findByType('button')
  const resize = (cover: number, tab: number, pane: number, first: number) =>
    act(async () => {
      measure('cover', 0, cover)
      tabs().parent!.props.onLayout(layout(0, tab))
      measure('steps', cover + tab, first)
      measure('bill', cover + tab + first, pane * 2)
      measure('reviews', cover + tab + first + pane * 2, pane)
      scroll().onLayout(layout(0, pane + tab))
      scroll().onContentSizeChange(1080, cover + tab + first + pane * 3)
    })
  try {
    // A finger released at 550 would otherwise fling to 1020, cutting
    // the third instruction and pulling the following price row into view.
    await resize(417, 184, 632, 1809)
    const stops: number[] = scroll().snapToOffsets
    expect(stops.slice(0, 3)).toEqual([0, 417, 632])
    expect(stops).toContain(2226)
    expect(
      stops.every((y, i) => !i || (y > stops[i - 1] && y - stops[i - 1] <= 632))
    ).toBe(true)
    for (const release of [415, 550]) {
      scroll().onScrollBeginDrag(position(0))
      scroll().onScrollEndDrag(position(release))
      expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 632, animated: true })
      host.scrollTo.mockClear()
    }
    // Crossing the intermediate stop itself still protects that page.
    scroll().onScrollBeginDrag(position(150))
    scroll().onScrollEndDrag(position(700))
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 632, animated: true })
    host.scrollTo.mockClear()
    // A changed cover can leave the same intermediate reading stop.
    // Never apply a gesture measured against the previous cover.
    scroll().onScrollBeginDrag(position(150))
    await resize(320, 184, 632, 1809)
    expect(scroll().snapToOffsets.slice(0, 3)).toEqual([0, 320, 632])
    scroll().onScrollEndDrag(position(700))
    expect(host.scrollTo).not.toHaveBeenCalled()
    // The first section fits. From an earlier reveal, a normal pull can
    // cross its entire height. Never rewind a drag that reached Bill.
    await resize(480, 80, 600, 150)
    expect(scroll().snapToOffsets.slice(0, 3)).toEqual([0, 480, 630])
    scroll().onScrollBeginDrag(position(360))
    scroll().onScrollEndDrag(position(870))
    expect(host.scrollTo).not.toHaveBeenCalled()
    await resize(417, 184, 632, 1809)
    scroll().onScrollBeginDrag(position(0))
    scroll().onScrollEndDrag(position(175))
    scroll().onScrollBeginDrag(position(0))
    scroll().onScrollEndDrag(position(685))
    expect(host.scrollTo).not.toHaveBeenCalled()

    // A fitting section already has the right stop. The same gesture can
    // pass its anchor by a few pixels, causing Android to skip it entirely.
    await resize(477, 128, 733, 732)
    expect(scroll().snapToOffsets.slice(0, 3)).toEqual([0, 477, 1209])
    scroll().onScrollBeginDrag(position(0))
    scroll().onScrollEndDrag(position(530))
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 477, animated: true })
    host.scrollTo.mockClear()
    scroll().onScrollBeginDrag(position(477))
    scroll().onScrollEndDrag(position(530))
    scroll().onScrollBeginDrag(position(0))
    scroll().onTouchStartCapture()
    scroll().onScrollEndDrag(position(530))
    expect(host.scrollTo).not.toHaveBeenCalled()
    tabs().props.onClick()
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 1209, animated: true })
    await act(async () => tree.update(scene(false)))
    expect(scroll().onScrollEndDrag).toBeUndefined()
    expect(scroll().snapToOffsets).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each([
  // Cover, tabs, reading pane, first section, initial reveal, finger travel.
  [956, 128, 1446, 899, 378, 1080],
  [956, 128, 1435, 899, 400, 1070],
  [630, 98, 873, 644, 397, 660],
  [464, 98, 825, 713, 328, 630],
])(
  'Android measures a cover drag from the reader reveal (%i cover, %i tabs, %i pane)',
  async (cover, tab, pane, steps, origin, travel) => {
    const host = { scrollTo: vi.fn() }
    let tree!: TestRenderer.ReactTestRenderer
    await act(async () => {
      tree = TestRenderer.create(
        <SectionScrollView
          hero="cover"
          sections={[
            { id: 'steps', body: 'steps' },
            { id: 'bill', body: 'bill' },
          ]}
          snapToSections="pages"
          renderTabs={() => 'tabs'}
        />,
        { createNodeMock: ({ type }) => (type === 'main' ? host : null) }
      )
    })
    const scroll = () => tree.root.findByType('main').props
    const layout = (y: number, height: number) => ({
      nativeEvent: { layout: { y, height } },
    })
    const measure = (children: string, y: number, height: number) =>
      tree.root.findByProps({ children }).props.onLayout(layout(y, height))
    const event = (y: number, height: number) => ({
      nativeEvent: {
        contentOffset: { x: 0, y },
        layoutMeasurement: { height },
        contentSize: { height: cover + steps + height },
      },
    })
    try {
      await act(async () => {
        measure('cover', 0, cover)
        measure('tabs', 0, tab)
        measure('steps', cover + tab, steps)
        measure('bill', cover + tab + steps, pane)
        tree.root.findByType('article').props.onLayout(layout(0, pane + tab))
        scroll().onScroll(event(origin, pane + tab))
      })
      expect(scroll().snapToOffsets).toEqual([0, cover, cover + steps])
      // Focusing a partially visible rail moved the cover. Focus alone,
      // reversing, a short pull and a deliberate long fling remain native.
      for (const distance of [-origin, pane / 2, pane + 1]) {
        scroll().onScrollBeginDrag(event(origin, pane + tab))
        scroll().onScrollEndDrag(event(origin + distance, pane + tab))
      }
      // A sliver of the cover or a pinned section must not trap a repeat swipe.
      for (const start of [cover - 1, cover, cover + 1]) {
        scroll().onScrollBeginDrag(event(start, pane + tab))
        scroll().onScrollEndDrag(event(start + travel + tab, pane))
      }
      expect(host.scrollTo).not.toHaveBeenCalled()
      scroll().onScrollBeginDrag(event(origin, pane + tab))
      await act(async () => scroll().onScroll(event(origin + travel + tab, pane)))
      scroll().onScrollEndDrag(event(origin + travel + tab, pane))
      expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: cover, animated: true })
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('a late native snap to the cover cannot replace the requested first Android reading page', async () => {
  const host = { scrollTo: vi.fn() }
  const ref = createRef<{ scrollToTop(): void }>()
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <SectionScrollView
        ref={ref}
        hero="cover"
        sections={[
          { id: 'steps', body: 'steps' },
          { id: 'bill', body: 'bill' },
        ]}
        snapToSections="pages"
        renderTabs={(_, reveal) => (
          <button type="button" onClick={() => reveal(1)}>
            sections
          </button>
        )}
      />,
      { createNodeMock: ({ type }) => (type === 'main' ? host : null) }
    )
  })
  const scroll = () => tree.root.findByType('main').props
  const tabs = () => tree.root.findByType('button')
  const layout = (y: number, height: number) => ({
    nativeEvent: { layout: { y, height } },
  })
  const measure = (children: string, y: number, height: number) =>
    tree.root.findByProps({ children }).props.onLayout(layout(y, height))
  const event = (y: number, height = 632) => ({
    nativeEvent: {
      contentOffset: { x: 0, y },
      layoutMeasurement: { height },
      contentSize: { height: 2226 + height },
    },
  })
  const drag = (travel = 550) => {
    scroll().onScrollBeginDrag(event(0, 816))
    scroll().onScrollEndDrag(event(travel + 184))
  }
  const settle = (y = 417) => scroll().onMomentumScrollEnd(event(y))
  try {
    await act(async () => {
      measure('cover', 0, 417)
      tabs().parent!.props.onLayout(layout(0, 184))
      measure('steps', 601, 1809)
      measure('bill', 2410, 632)
      tree.root.findByType('article').props.onLayout(layout(0, 816))
      scroll().onScroll(event(0, 816))
    })
    drag()
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 632, animated: true })
    host.scrollTo.mockClear()
    settle()
    settle()
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 632, animated: false })
    for (const y of [0, 317, 632, 1163]) {
      drag()
      host.scrollTo.mockClear()
      settle(y)
      expect(host.scrollTo).not.toHaveBeenCalled()
    }
    drag()
    scroll().onTouchStartCapture()
    host.scrollTo.mockClear()
    settle()
    drag(170)
    settle()
    drag(700)
    settle()
    expect(host.scrollTo).not.toHaveBeenCalled()
    // A reader or keyboard command may precede the native release event.
    scroll().onScrollBeginDrag(event(0, 816))
    tabs().props.onClick()
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 2226, animated: true })
    host.scrollTo.mockClear()
    scroll().onScrollEndDrag(event(734))
    settle()
    expect(host.scrollTo).not.toHaveBeenCalled()

    scroll().onScrollBeginDrag(event(0, 816))
    ref.current!.scrollToTop()
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 0, animated: true })
    host.scrollTo.mockClear()
    scroll().onScrollEndDrag(event(734))
    settle()
    expect(host.scrollTo).not.toHaveBeenCalled()
    drag()
    tabs().props.onClick()
    host.scrollTo.mockClear()
    settle()
    expect(host.scrollTo).not.toHaveBeenCalled()
    drag()
    host.scrollTo.mockClear()
    await act(async () => tree.root.findByType('article').props.onLayout(layout(0, 700)))
    settle()
    expect(host.scrollTo).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('pinning the Android tabs during a drag does not count their height as finger travel', async () => {
  const host = { scrollTo: vi.fn() }
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <SectionScrollView
        hero="cover"
        sections={[
          { id: 'steps', body: 'steps' },
          { id: 'bill', body: 'bill' },
        ]}
        snapToSections="pages"
        renderTabs={() => 'tabs'}
      />,
      { createNodeMock: ({ type }) => (type === 'main' ? host : null) }
    )
  })
  const scroll = () => tree.root.findByType('main').props
  const layout = (y: number, height: number) => ({
    nativeEvent: { layout: { y, height } },
  })
  const measure = (children: string, y: number, height: number) =>
    tree.root.findByProps({ children }).props.onLayout(layout(y, height))
  const event = (y: number, height: number, content: number) => ({
    nativeEvent: {
      contentOffset: { x: 0, y },
      layoutMeasurement: { height },
      contentSize: { height: content },
    },
  })
  try {
    for (const [cover, tab, pane, steps, travel, anchor] of [
      [417, 184, 632, 1809, 550, 632],
      [956, 128, 1446, 899, 1080, 956],
    ]) {
      const end = cover + steps + pane
      await act(async () => {
        measure('cover', 0, cover)
        measure('tabs', 0, tab)
        measure('steps', cover + tab, steps)
        measure('bill', cover + tab + steps, pane)
        scroll().onScroll(event(0, pane + tab, end + tab))
      })
      scroll().onScrollBeginDrag(event(0, pane + tab, end + tab))
      await act(async () => scroll().onScroll(event(travel + tab, pane, end)))
      scroll().onScrollEndDrag(event(travel + tab, pane, end))
      expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: anchor, animated: true })
      host.scrollTo.mockClear()

      // A deliberate pull longer than the available reading space still
      // uses the native fling, even when the tabs pinned during the drag.
      scroll().onScrollBeginDrag(event(0, pane + tab, end + tab))
      scroll().onScrollEndDrag(event(pane + tab + 20, pane, end))
      expect(host.scrollTo).not.toHaveBeenCalled()
    }
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android releases the cover while the pinning layout is still pending', async () => {
  const host = { scrollTo: vi.fn() }
  const render = vi.fn(() => 'cover')
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <SectionScrollView
        hero={render}
        sections={[
          { id: 'deals', body: 'deals' },
          { id: 'bill', body: 'bill' },
          { id: 'menu', body: 'menu' },
          { id: 'reviews', body: 'reviews' },
        ]}
        snapToSections="pages"
        renderTabs={() => 'tabs'}
      />,
      { createNodeMock: ({ type }) => (type === 'main' ? host : null) }
    )
  })
  const scroll = () => tree.root.findByType('main').props
  const layout = (y: number, height: number) => ({
    nativeEvent: { layout: { y, height } },
  })
  const measure = (children: string, y: number, height: number) =>
    tree.root.findByProps({ children }).props.onLayout(layout(y, height))
  const frame = (height: number) =>
    tree.root.findByType('article').props.onLayout(layout(0, height))
  const event = (y: number, height: number) => ({
    nativeEvent: {
      contentOffset: { x: 0, y },
      layoutMeasurement: { height },
      contentSize: { height: 4109 + height },
    },
  })
  const crossCover = async () => {
    await act(async () => scroll().onScroll(event(0, 1574)))
    scroll().onScrollBeginDrag(event(0, 1574))
    // Android can send ACTION_UP after the tabs pin but before the scroll
    // view reports its new height. The outer frame hasn't moved.
    await act(async () => scroll().onScroll(event(980, 1574)))
    expect(scroll().style.marginTop).toBe(128)
  }
  try {
    await act(async () => {
      frame(1574)
      measure('cover', 0, 956)
      measure('tabs', 0, 128)
      measure('deals', 1084, 899)
      measure('bill', 1983, 1140)
      measure('menu', 3123, 1114)
      measure('reviews', 4237, 1446)
    })
    for (const height of [1574, 1446]) {
      await crossCover()
      expect(render).toHaveBeenLastCalledWith({ height: 1446, tabHeight: 128 })
      expect(scroll().snapToOffsets).toEqual([0, 956, 1855, 2995, 4109])
      expect(scroll().disableIntervalMomentum).toBeUndefined()
      scroll().onScrollEndDrag(event(1080 + (1574 - height), height))
      expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 956, animated: true })
      host.scrollTo.mockClear()
    }
    await crossCover()
    await act(async () => frame(1450))
    expect(render).toHaveBeenLastCalledWith({ height: 1322, tabHeight: 128 })
    scroll().onScrollEndDrag(event(1208, 1322))
    expect(host.scrollTo).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android uses normal section momentum when resizing removes every intermediate page', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <SectionScrollView
        hero="cover"
        sections={[
          { id: 'deals', body: 'deals' },
          { id: 'bill', body: 'bill' },
          { id: 'menu', body: 'menu' },
          { id: 'reviews', body: 'reviews' },
        ]}
        snapToSections="pages"
        renderTabs={() => 'tabs'}
      />
    )
  })
  const scroll = () => tree.root.findByType('main')
  const layout = (y: number, height: number) => ({
    nativeEvent: { layout: { y, height } },
  })
  const measure = (children: string, y: number, height: number) =>
    tree.root.findByProps({ children }).props.onLayout(layout(y, height))
  try {
    await act(async () => {
      measure('cover', 0, 364)
      measure('tabs', 0, 49)
      measure('deals', 413, 342)
      measure('bill', 755, 450)
      measure('menu', 1205, 432)
      measure('reviews', 1637, 550)
      scroll().props.onLayout(layout(0, 599))
      scroll().props.onContentSizeChange(412, 2187)
    })
    expect(scroll().props.snapToOffsets).toEqual([0, 364, 706, 1156, 1588])
    expect(scroll().props.disableIntervalMomentum).toBeUndefined()
    const resizePinnedPane = (height: number) =>
      act(async () => {
        scroll().props.onScroll({
          nativeEvent: {
            contentOffset: { y: 706 },
            contentSize: { height: 1588 + height },
            layoutMeasurement: { height },
          },
        })
      })
    await resizePinnedPane(436)
    expect(scroll().props.snapToOffsets).toEqual([0, 364, 706, 931, 1156, 1588])
    expect(scroll().props.disableIntervalMomentum).toBe(true)
    await resizePinnedPane(450)
    expect(scroll().props.snapToOffsets).toEqual([0, 364, 706, 1156, 1588])
    expect(scroll().props.disableIntervalMomentum).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android fits a wrapped playback row below the media header without cutting off its actions', async () => {
  const scene = (controls = true) => (
    <CollapsingMediaScrollView
      media={<img alt="Trailer" />}
      mediaHeight={144}
      controls={controls ? <button type="button">Play</button> : undefined}
      renderHeader={() => <header>Language</header>}
    >
      <p>Synopsis</p>
    </CollapsingMediaScrollView>
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(scene())
  })
  try {
    const bar = tree.root.findByType('header').parent!
    const picture = tree.root.findByType('img').parent!
    const playback = tree.root.findByType('button').parent!
    const cover = playback.parent!
    const layout = (node: TestRenderer.ReactTestInstance, height: number) =>
      node.props.onLayout({ nativeEvent: { layout: { height } } })
    await act(async () => {
      layout(bar, 82)
      layout(playback, 95)
    })
    expect(cover.props.style.height).toBe(95)
    expect(picture.props.style[1].height).toBe(177)
    await act(async () => layout(playback, 53))
    expect(cover.props.style.height).toBe(62)
    expect(picture.props.style[1].height).toBe(144)
    // In a shorter window the row can scroll, without an inner clipping edge.
    await act(async () => {
      layout(playback, 95)
      layout(picture.parent!, 160)
    })
    expect(cover.props.style.height).toBe(95)
    expect(picture.props.style[1].height).toBe(160)
    await act(async () => tree.update(scene(false)))
    expect(picture.props.style[1].height).toBe(144)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('responsive hero measures the space outside pinned chrome without reacting to a scroll handoff', async () => {
  const render = vi.fn(() => 'cover')
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <SectionScrollView
        hero={render}
        sections={[{ id: 'first', body: 'content' }]}
        renderTabs={() => 'tabs'}
        renderHeader={() => 'header'}
        footer="checkout"
      />
    )
  })
  const layout = (height: number) => ({ nativeEvent: { layout: { height } } })
  const measure = (children: string, height: number) =>
    tree.root.findByProps({ children }).props.onLayout(layout(height))
  const frame = () => tree.root.findByType('article').props
  try {
    expect(render).toHaveBeenLastCalledWith(undefined)
    await act(async () => {
      frame().onLayout(layout(370))
      measure('header', 56)
      measure('cover', 160)
    })
    expect(render).toHaveBeenLastCalledWith(undefined)
    await act(async () => measure('tabs', 70))
    expect(render).toHaveBeenLastCalledWith({ height: 244, tabHeight: 70 })
    await act(async () => {
      tree.root.findByType('main').props.onScroll({
        nativeEvent: {
          contentOffset: { y: 180 },
          contentSize: { height: 800 },
          layoutMeasurement: { height: 314 },
        },
      })
    })
    expect(render).toHaveBeenLastCalledWith({ height: 244, tabHeight: 70 })
    await act(async () => frame().onLayout(layout(520)))
    expect(render).toHaveBeenLastCalledWith({ height: 394, tabHeight: 70 })
    await act(async () => measure('tabs', 94))
    expect(render).toHaveBeenLastCalledWith({ height: 370, tabHeight: 94 })
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android paged sections reveal the cover as one row and leave fixed controls outside', async () => {
  const scene = (pages: boolean, animated: boolean) => (
    <SectionScrollView
      hero={<img alt="Photo and pager" />}
      sections={[
        { id: 'menu', body: <button type="button">Menu</button> },
        { id: 'ask', body: <p>Question</p> },
      ]}
      snapToSections={pages ? 'pages' : true}
      renderTabs={() => <nav>Sections</nav>}
      footer={<footer>Checkout</footer>}
      animated={animated}
    />
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(scene(true, true))
  })
  try {
    const groups = () => tree.root.findByType('main').findAllByType('section')
    expect(groups()).toHaveLength(2)
    const [pane, cover] = groups()
    expect(pane.props.keepRowsVisible).toBe(true)
    expect(cover.props.keepRowsVisible).toBeUndefined()
    expect(cover.findByType('img').props.alt).toBe('Photo and pager')
    expect(cover.findAllByType('button')).toHaveLength(0)
    expect(pane.findByType('button').props.children).toBe('Menu')
    expect(pane.findByType('p').props.children).toBe('Question')
    expect(pane.findAllByType('nav')).toHaveLength(0)
    expect(pane.findAllByType('footer')).toHaveLength(0)
    await act(async () => tree.update(scene(true, false)))
    expect(groups()[0]).toBe(pane)
    expect(groups()[1]).toBe(cover)
    await act(async () => tree.update(scene(false, false)))
    expect(groups()).toHaveLength(0)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('free section drags keep marked scores clear of pinned tabs without paging', async () => {
  const { NavigationScrollGroup } =
    await import('../../../packages/ui/src/components/navigation/navigation-stack/navigation-scroll-groups')
  const host = {
    scrollTo: vi.fn(),
    getBoundingClientRect: () => ({ top: 436, height: 1457 }),
  }
  const row = { getBoundingClientRect: () => ({ top: 407, height: 114 }) }
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <SectionScrollView
        hero="photo"
        alignGroups
        sections={[
          {
            id: 'reviews',
            body: (
              <NavigationScrollGroup minimumVisibleHeight="full" clearance={5}>
                ratings
              </NavigationScrollGroup>
            ),
          },
        ]}
        renderTabs={() => 'tabs'}
      />,
      {
        createNodeMock: ({ type, props }) =>
          type === 'main' ? host : rowLabel(props) === 'ratings' ? row : null,
      }
    )
  })
  try {
    const pane = tree.root.findByType('main').props
    const position = (y: number) => ({ nativeEvent: { contentOffset: { x: 0, y } } })
    expect(pane.snapToOffsets).toBeUndefined()
    expect(pane.disableIntervalMomentum).toBeUndefined()
    pane.onMomentumScrollEnd(position(700))
    expect(host.scrollTo).not.toHaveBeenCalled()
    pane.onScrollBeginDrag(position(980))
    await act(async () =>
      pane.onScroll({
        nativeEvent: {
          contentOffset: { x: 0, y: 700 },
          contentSize: { height: 3400 },
          layoutMeasurement: { height: 1457 },
        },
      })
    )
    expect(host.scrollTo).not.toHaveBeenCalled()
    expect(tree.root.findByType('main').props.snapToOffsets).toBeUndefined()
    pane.onMomentumScrollEnd(position(700))
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 666, animated: false })
    host.scrollTo.mockClear()
    pane.onScrollBeginDrag(position(420))
    pane.onMomentumScrollEnd(position(700))
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 785, animated: false })
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android paged sections finish a gesture with the visible price row clear of checkout', async () => {
  const { NavigationScrollGroup } =
    await import('../../../packages/ui/src/components/navigation/navigation-stack/navigation-scroll-groups')
  const host = {
    scrollTo: vi.fn(),
    getBoundingClientRect: () => ({ left: 0, top: 811, width: 1080, height: 632 }),
  }
  let top = 1412,
    left = 74
  const row = { getBoundingClientRect: () => ({ left, top, width: 912, height: 176 }) }
  const scene = (animated: boolean, paged = true) => (
    <SectionScrollView
      hero="cover"
      sections={[
        {
          id: 'offers',
          body: (
            <NavigationScrollGroup minimumVisibleHeight="full">
              price
            </NavigationScrollGroup>
          ),
        },
      ]}
      renderTabs={() => null}
      snapToSections={paged ? 'pages' : true}
      animated={animated}
    />
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(scene(true), {
      createNodeMock: ({ type, props }) =>
        type === 'main' ? host : rowLabel(props) === 'price' ? row : null,
    })
  })
  try {
    const pane = () => tree.root.findByType('main').props
    const position = (y: number) => ({ nativeEvent: { contentOffset: { x: 0, y } } })
    const settle = () => pane().onMomentumScrollEnd(position(700))
    const render = (animated: boolean) => act(async () => tree.update(scene(animated)))
    for (const animated of [true, false]) {
      await render(animated)
      settle()
      expect(host.scrollTo).not.toHaveBeenCalled()
      pane().onScrollBeginDrag(position(100))
      settle()
      settle()
      expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 845, animated: false })
      host.scrollTo.mockClear()
      pane().onScrollBeginDrag(position(100))
      pane().onTouchStartCapture()
      settle()
      expect(host.scrollTo).not.toHaveBeenCalled()
    }
    left = 1200
    pane().onScrollBeginDrag(position(100))
    settle()
    expect(host.scrollTo).not.toHaveBeenCalled()
    left = 74
    top = 690
    pane().onScrollBeginDrag(position(1200))
    settle()
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 579, animated: false })
    await act(async () => tree.update(scene(true, false)))
    expect(pane().onMomentumScrollEnd).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('status icons retain contrast over expanded media until the opaque header takes over', async () => {
  const scene = (top: number, protection?: 'light-content' | 'dark-content') => (
    <SafeAreaInsetsContext.Provider value={{ top, left: 0, right: 0, bottom: 0 }}>
      <CollapsingMediaScrollView
        media="trailer"
        mediaHeight={240}
        statusBarProtection={protection}
        renderHeader={(compact) => (compact ? 'title' : 'language')}
      >
        <p>Story</p>
      </CollapsingMediaScrollView>
    </SafeAreaInsetsContext.Provider>
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(scene(24))
  })
  const protection = () =>
    tree.root
      .findAllByType('div')
      .filter((node) => node.props.style?.experimental_backgroundImage)
  const scroll = (y: number) =>
    act(async () =>
      tree.root
        .findByType('main')
        .props.onScroll({ nativeEvent: { contentOffset: { y } } })
    )
  try {
    expect(protection()).toHaveLength(0)
    await act(async () => tree.update(scene(24, 'light-content')))
    expect(protection()).toHaveLength(1)
    expect(protection()[0].props).toMatchObject({
      accessible: false,
      pointerEvents: 'none',
      style: { position: 'absolute', top: 0, left: 0, right: 0, height: 48 },
    })
    expect(protection()[0].props.style.experimental_backgroundImage).toContain(
      'rgba(0,0,0,0.58) 50%'
    )
    await scroll(240)
    expect(protection()).toHaveLength(0)
    await scroll(0)
    expect(protection()).toHaveLength(1)
    await act(async () => tree.update(scene(38, 'dark-content')))
    expect(protection()[0].props.style.height).toBe(76)
    expect(protection()[0].props.style.experimental_backgroundImage).toContain(
      'rgba(255,255,255,0.58) 50%'
    )
    await act(async () => tree.update(scene(0, 'light-content')))
    expect(protection()).toHaveLength(0)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('subpixel Android pinning updates keep a requested page through the native snap', async () => {
  const host = { scrollTo: vi.fn() }
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <SectionScrollView
        hero="cover"
        sections={[
          { id: 'steps', body: 'steps' },
          { id: 'bill', body: 'bill' },
        ]}
        snapToSections="pages"
        renderTabs={() => 'tabs'}
      />,
      { createNodeMock: ({ type }) => (type === 'main' ? host : null) }
    )
  })
  const scroll = () => tree.root.findByType('main').props
  const layout = (y: number, height: number) => ({
    nativeEvent: { layout: { y, height } },
  })
  const measure = (children: string, y: number, height: number) =>
    tree.root.findByProps({ children }).props.onLayout(layout(y, height))
  const viewport = 310.8571472167969
  const pane = 240.76190185546875
  const event = (y: number, height = pane) => ({
    nativeEvent: {
      contentOffset: { x: 0, y },
      layoutMeasurement: { height },
      contentSize: { height: 1200 + height },
    },
  })
  try {
    await act(async () => {
      tree.root.findByType('article').props.onLayout(layout(0, viewport))
      measure('cover', 0, 159.23809814453125)
      measure('tabs', 0, viewport - 240.76193237304688)
      measure('steps', 229.3333282470703, 712)
      measure('bill', 941.3333282470703, 632)
      scroll().onScroll(event(0, viewport))
    })
    scroll().onScrollBeginDrag(event(0, viewport))
    await act(async () => {
      measure('tabs', 0, viewport - pane)
      scroll().onScroll(event(274.6666564941406))
    })
    scroll().onScrollEndDrag(event(274.6666564941406))
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: pane, animated: true })
    host.scrollTo.mockClear()
    scroll().onMomentumScrollEnd(event(159.23809814453125))
    scroll().onMomentumScrollEnd(event(159.23809814453125))
    expect(host.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: pane, animated: false })
  } finally {
    await act(async () => tree.unmount())
  }
})
