import './configure'
import { act, createElement } from 'react'
import TestRenderer from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import {
  CollapsingMediaScrollView,
  DisclosureRows,
  MediaMosaic,
  SectionScrollView,
} from '../../../packages/ui/src/components/layout/section-scroll-view/section-scroll-view.parts'

const reader = vi.hoisted(() => ({ enabled: false }))
vi.mock('../../../packages/ui/src/runtime/ports/control-mode', async (load) => {
  const actual =
    await load<typeof import('../../../packages/ui/src/runtime/ports/control-mode')>()
  return {
    ...actual,
    getNativeCapabilities: () => ({ ...actual.getNativeCapabilities(), platform: 'ios' }),
  }
})
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-stack/navigation-primitives',
  () => ({
    Platform: { OS: 'ios' },
    ScrollView: 'main',
    View: 'div',
    useVoiceOver: () => reader.enabled,
  })
)
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-stack/navigation-safe-area',
  () => ({
    SafeAreaProvider: 'section',
    SafeAreaView: 'aside',
  })
)

test('sticky controls and a growing footer each reserve space outside the scrolling body', async () => {
  const scrollTo = vi.fn()
  let selected = -1
  let reveal: (index: number) => void = () => {}
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <SectionScrollView
        hero="hero"
        mediaHeight={240}
        sections={[
          { id: 'a', body: 'one' },
          { id: 'b', body: 'two' },
        ]}
        renderHeader={(compact) => (compact ? 'compact' : 'expanded')}
        renderTabs={(index, jump) => {
          selected = index
          reveal = jump
          return 'tabs'
        }}
        footer={createElement('footer')}
        animated={false}
      />,
      { createNodeMock: () => ({ scrollTo }) }
    )
  })
  const main = tree.root.findByType('main')
  const parentOf = (text: string) => tree.root.findByProps({ children: text })
  const measure = (text: string, y: number, height: number) =>
    parentOf(text).props.onLayout({ nativeEvent: { layout: { y, height } } })
  await act(async () => {
    measure('hero', 0, 300)
    measure('tabs', 0, 44)
    measure('expanded', 0, 52)
    measure('one', 344, 420)
    measure('two', 764, 600)
  })
  expect(main.props.style.marginTop).toBe(0)
  expect(main.findAllByType('footer')).toHaveLength(0)
  const move = (y: number) =>
    main.props.onScroll({
      nativeEvent: {
        contentOffset: { y },
        contentSize: { height: 1364 },
        layoutMeasurement: { height: 400 },
      },
    })
  await act(async () => move(200))
  expect(main.props.style.marginTop).toBe(52)
  await act(async () => move(300))
  expect(main.props.style.marginTop).toBe(96)
  expect(selected).toBe(0)
  reveal(1)
  expect(scrollTo).toHaveBeenCalledWith({ y: 668, animated: false })
  await act(async () => move(668))
  expect(selected).toBe(1)
  await act(async () => move(0))
  expect(main.props.style.marginTop).toBe(0)
  expect(selected).toBe(0)
  await act(async () => tree.unmount())
})

test('a mosaic uses the full frame for a single photo and one column for secondary photos', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(<MediaMosaic primary="main" />)
  })
  expect(tree.root.findAllByType('div')).toHaveLength(2)
  await act(async () =>
    tree.update(<MediaMosaic primary="main" secondary="left" tertiary="right" />)
  )
  for (const label of ['main', 'left', 'right']) {
    expect(tree.root.findByProps({ children: label }).props.style.position).toBe(
      'relative'
    )
  }
  expect(tree.root.findByProps({ children: 'left' }).parent).toBe(
    tree.root.findByProps({ children: 'right' }).parent
  )
  await act(async () => tree.unmount())
})

test.each(['section', 'media'])(
  'the iOS %s scroller extends beneath a resizing footer and keeps its last row reachable',
  async (kind) => {
    const footer = <footer>Book</footer>
    let tree!: TestRenderer.ReactTestRenderer
    await act(async () => {
      tree = TestRenderer.create(
        kind === 'section' ? (
          <SectionScrollView
            hero="cover"
            sections={[{ id: 'last', body: 'last action' }]}
            renderTabs={() => 'sections'}
            footer={footer}
          />
        ) : (
          <CollapsingMediaScrollView
            media="trailer"
            controls="trailer controls"
            mediaHeight={800}
            renderHeader={() => 'title'}
            footer={footer}
          >
            last action
          </CollapsingMediaScrollView>
        )
      )
    })
    try {
      const main = tree.root.findByType('main')
      const overlay = tree.root.findByType('footer').parent!
      expect(overlay.props.style).toEqual([
        { position: 'absolute', left: 0, right: 0 },
        { bottom: 0 },
      ])
      expect(overlay.props.pointerEvents).toBe('box-none')
      for (const height of [92, 184]) {
        await act(async () => {
          main.parent!.props.onLayout?.({ nativeEvent: { layout: { height: 700 } } })
          overlay.props.onLayout({ nativeEvent: { layout: { height } } })
        })
        expect(main.props.contentInset).toEqual({ bottom: height })
        expect(main.props.scrollIndicatorInsets).toEqual({ bottom: height })
        if (kind === 'media') {
          expect(
            tree.root.findByProps({ children: 'trailer' }).props.style.at(-1).height
          ).toBe(700)
          expect(
            main.findByProps({ children: 'trailer controls' }).parent!.props.style.height
          ).toBe(700 - height)
        }
      }
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test.each([96, '30%'] as const)(
  'the %s reading line tracks an upcoming section while a direct jump preserves a short section',
  async (offset) => {
    let selected = -1
    let tree!: TestRenderer.ReactTestRenderer
    await act(async () => {
      tree = TestRenderer.create(
        <SectionScrollView
          hero="hero"
          activationOffset={offset}
          sections={[
            { id: 'ask', body: 'question' },
            { id: 'reviews', body: 'ratings' },
          ]}
          renderTabs={(index) => {
            selected = index
            return 'tabs'
          }}
        />
      )
    })
    const measure = (body: string, y: number, height: number) =>
      tree.root
        .findByProps({ children: body })
        .props.onLayout({ nativeEvent: { layout: { y, height } } })
    const scroll = tree.root.findByType('main')
    const move = (y: number, height: number) =>
      scroll.props.onScroll({
        nativeEvent: {
          contentOffset: { y },
          contentSize: { height: 1200 },
          layoutMeasurement: { height },
        },
      })
    await act(async () => {
      measure('hero', 0, 300)
      measure('tabs', 0, 44)
      measure('question', 344, 88)
      measure('ratings', 432, 600)
      move(300, 500)
    })
    expect(selected).toBe(0)
    await act(async () => move(323, 500))
    expect(selected).toBe(1)
    await act(async () => move(323, 248))
    expect(selected).toBe(offset === '30%' ? 1 : 0)
    await act(async () => move(323, 160))
    expect(selected).toBe(0)
    await act(async () => tree.unmount())
  }
)

test.each(['content', 'viewport'] as const)(
  'the selected venue section follows a stationary %s resize at the end of the list',
  async (resized) => {
    let tree!: TestRenderer.ReactTestRenderer
    await act(async () => {
      tree = TestRenderer.create(
        <SectionScrollView
          hero="cover"
          sections={[
            { id: 'ask', body: 'questions' },
            { id: 'reviews', body: 'ratings' },
          ]}
          renderTabs={(selected) => <output>{selected}</output>}
        />
      )
    })
    const scroll = tree.root.findByType('main')
    const selected = () => tree.root.findByType('output').props.children
    const measure = (body: string, y: number) =>
      tree.root
        .findByProps({ children: body })
        .props.onLayout({ nativeEvent: { layout: { y } } })
    try {
      await act(async () => {
        measure('questions', 500)
        measure('ratings', 970)
        scroll.props.onScroll({
          nativeEvent: {
            contentOffset: { y: 600 },
            contentSize: { height: 1000 },
            layoutMeasurement: { height: 400 },
          },
        })
      })
      expect(selected()).toBe(1)
      const resize = (restore: boolean) => {
        if (resized === 'content') {
          measure('ratings', restore ? 970 : 1370)
          scroll.props.onContentSizeChange?.(390, restore ? 1000 : 1400)
        } else {
          scroll.props.onLayout?.({
            nativeEvent: { layout: { height: restore ? 400 : 200 } },
          })
        }
      }
      await act(async () => resize(false))
      expect(selected()).toBe(0)
      await act(async () => resize(true))
      expect(selected()).toBe(1)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('each compact disclosure has a real clipped native parent for its expanded hit region', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <DisclosureRows spacing={6}>
        <button type="button">address</button>
        <button type="button">hours</button>
      </DisclosureRows>
    )
  })
  const [address, hours] = tree.root.findAllByType('button').map((node) => node.parent)
  expect(address).not.toBe(hours)
  for (const parent of [address, hours])
    expect(parent?.props).toMatchObject({
      collapsable: false,
      style: { overflow: 'hidden', paddingVertical: 3 },
    })
  await act(async () => tree.unmount())
})

test('wrapping disclosures keep separate native hit regions and constrain long labels', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <DisclosureRows wrap spacing={8}>
        <button type="button">address</button>
        <button type="button">hours</button>
      </DisclosureRows>
    )
  })
  try {
    const [address, hours] = tree.root.findAllByType('button').map((node) => node.parent)
    expect(address).not.toBe(hours)
    expect(address?.parent?.props.style).toMatchObject({
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    })
    for (const parent of [address, hours]) {
      expect(parent?.props).toMatchObject({
        collapsable: false,
        style: { overflow: 'hidden', maxWidth: '100%' },
      })
    }
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each([
  { weights: undefined, expected: [2, 2, 0.8] },
  { weights: { supporting: 51, primary: 44, trailing: 5 }, expected: [51, 44, 5] },
])(
  'a centered mosaic keeps its reading order with column weights $expected',
  async ({ weights, expected }) => {
    let tree!: TestRenderer.ReactTestRenderer
    await act(async () => {
      tree = TestRenderer.create(
        <MediaMosaic
          layout="centered"
          primary="feature"
          secondary="room"
          tertiary="food"
          trailing={['plate', 'window']}
          cornerRadius={12}
          gap={7}
          columnWeights={weights}
        />
      )
    })
    const columns = tree.root
      .findByProps({ children: 'feature' })
      .parent!.children.filter(
        (child): child is TestRenderer.ReactTestInstance => typeof child !== 'string'
      )
    expect(columns.map((column) => column.props.style.flex)).toEqual(expected)
    expect(columns[0].findByProps({ children: 'food' }).props.style.borderRadius).toBe(12)
    expect(columns[1].props.children).toBe('feature')
    expect(columns[2].findByProps({ children: 'window' }).props.style.overflow).toBe(
      'hidden'
    )
    await act(async () => tree.unmount())
  }
)

test('the card clips the anchored media controls and removes covered controls from interaction', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <CollapsingMediaScrollView
        media="picture"
        mediaHeight={440}
        controls="play"
        handle={<aside>handle</aside>}
        renderHeader={(compact) => (compact ? 'title' : 'language')}
        footer={<footer>tickets</footer>}
      >
        <article>cast</article>
      </CollapsingMediaScrollView>
    )
  })
  await act(async () =>
    tree.root
      .findByProps({ children: 'language' })
      .props.onLayout({ nativeEvent: { layout: { height: 96 } } })
  )
  const scroll = tree.root.findByType('main')
  expect(scroll.props.style.marginTop).toBe(96)
  expect(scroll.props.stickyHeaderIndices).toEqual([1])
  // Native sticky headers replace their direct child style when attaching the transform.
  expect(scroll.props.children[1].props.children.type).toBe('aside')
  const control = scroll.findByProps({ children: 'play' })
  expect(control.parent?.props.style).toMatchObject({ height: 344, overflow: 'hidden' })
  await act(async () =>
    control.props.onLayout({ nativeEvent: { layout: { height: 52 } } })
  )
  expect(scroll.findAllByProps({ children: 'picture' })).toHaveLength(0)
  expect(scroll.findAllByType('footer')).toHaveLength(0)
  for (const [y, heading, offset, covered] of [
    [18, 'language', 18, false],
    [52, 'language', 52, true],
    [343, 'language', 52, true],
    [344, 'title', 52, true],
    [-8, 'language', -8, false],
    [0, 'language', 0, false],
  ] as const) {
    await act(async () =>
      scroll.props.onScroll({ nativeEvent: { contentOffset: { y } } })
    )
    expect(tree.root.findByProps({ children: heading })).toBeTruthy()
    expect(control.props.style.transform).toEqual([{ translateY: offset }])
    expect(control.props.style.display).toBe(covered ? 'none' : 'flex')
    if (covered) {
      await act(async () =>
        control.props.onLayout({ nativeEvent: { layout: { height: 0 } } })
      )
      expect(control.props.style.display).toBe('none')
    }
    expect(control.props.pointerEvents).toBe(covered ? 'none' : 'box-none')
    expect(control.props['aria-hidden']).toBe(covered)
    expect(control.props.importantForAccessibility).toBe(
      covered ? 'no-hide-descendants' : 'auto'
    )
  }
  await act(async () => tree.unmount())
})

test('VoiceOver can advance from the media controls to details during an automatic scroll', async () => {
  reader.enabled = true
  let tree!: TestRenderer.ReactTestRenderer
  const screen = (
    <CollapsingMediaScrollView
      media="picture"
      mediaHeight={440}
      controls={<button type="button">Mute</button>}
      renderHeader={() => 'language'}
    >
      <article>Film details</article>
    </CollapsingMediaScrollView>
  )
  try {
    await act(async () => {
      tree = TestRenderer.create(screen)
    })
    const scroll = tree.root.findByType('main')
    const control = scroll.findByType('button')
    const row = control.parent!
    await act(async () => row.props.onLayout({ nativeEvent: { layout: { height: 52 } } }))
    await act(async () =>
      scroll.props.onScroll({ nativeEvent: { contentOffset: { y: 80 } } })
    )
    expect(scroll.findByType('button')).toBe(control)
    expect(row.props.style.display).toBe('flex')
    expect(row.props.style.transform).toEqual([{ translateY: 0 }])
    expect(row.props['aria-hidden']).toBe(false)
    expect(scroll.findByType('article').props.children).toBe('Film details')
  } finally {
    reader.enabled = false
    if (tree) await act(async () => tree.unmount())
  }
})

test('a stationary movie header follows the media and toolbar heights after rotation', async () => {
  const screen = (height: number) => (
    <CollapsingMediaScrollView
      media="trailer"
      mediaHeight={height}
      renderHeader={(compact) => <output>{compact ? 'title' : 'language'}</output>}
    >
      <article>cast</article>
    </CollapsingMediaScrollView>
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(screen(440))
  })
  const header = () => tree.root.findByType('output')
  const measureHeader = (height: number) =>
    header().parent!.props.onLayout({ nativeEvent: { layout: { height } } })
  try {
    await act(async () => {
      measureHeader(96)
      tree.root
        .findByType('main')
        .props.onScroll({ nativeEvent: { contentOffset: { y: 280 } } })
    })
    expect(header().props.children).toBe('language')
    await act(async () => tree.update(screen(320)))
    expect(header().props.children).toBe('title')
    await act(async () => tree.update(screen(440)))
    expect(header().props.children).toBe('language')
    await act(async () => measureHeader(168))
    expect(header().props.children).toBe('title')
    await act(async () => measureHeader(96))
    expect(header().props.children).toBe('language')
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a growing footer keeps media controls inside the remaining viewport at rest', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <CollapsingMediaScrollView
        media="trailer"
        mediaHeight={524}
        controls="play"
        renderHeader={(compact) => (compact ? 'title' : 'language')}
        footer={<footer>tickets</footer>}
      >
        <article>cast</article>
      </CollapsingMediaScrollView>
    )
  })
  const scroll = tree.root.findByType('main')
  const picture = tree.root.findByProps({ children: 'trailer' })
  const anchor = scroll.findByProps({ children: 'play' }).parent!
  const layout = (height: number) => ({ nativeEvent: { layout: { height } } })
  try {
    await act(async () => {
      tree.root.findByProps({ children: 'language' }).props.onLayout(layout(116))
      scroll.parent!.props.onLayout?.(layout(700))
    })
    expect(picture.props.style.at(-1).height).toBe(524)
    expect(anchor.props.style.height).toBe(408)
    await act(async () => scroll.parent!.props.onLayout?.(layout(476)))
    expect(picture.props.style.at(-1).height).toBe(476)
    expect(anchor.props.style.height).toBe(360)
    await act(async () =>
      scroll.props.onScroll({ nativeEvent: { contentOffset: { y: 370 } } })
    )
    expect(tree.root.findByProps({ children: 'title' })).toBeTruthy()
    await act(async () => scroll.parent!.props.onLayout?.(layout(700)))
    expect(tree.root.findByProps({ children: 'language' })).toBeTruthy()
    expect(picture.props.style.at(-1).height).toBe(524)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a landscape cutout insets the controls inside their own media viewport', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <CollapsingMediaScrollView
        media="picture"
        mediaHeight={240}
        controls={<button type="button">شاهد الإعلان الكامل</button>}
        renderHeader={() => 'language'}
        footer={<footer>tickets</footer>}
      >
        <article>cast</article>
      </CollapsingMediaScrollView>
    )
  })
  try {
    const viewport = tree.root.findByType('section')
    const safe = viewport.findByType('aside')
    expect(safe.props.edges).toEqual(['left', 'right'])
    expect(safe.findByType('button').props.children).toBe('شاهد الإعلان الكامل')
    expect(safe.findAllByProps({ children: 'picture' })).toHaveLength(0)
    expect(safe.findAllByType('article')).toHaveLength(0)
    expect(safe.findAllByType('footer')).toHaveLength(0)
  } finally {
    await act(async () => tree.unmount())
  }
})
