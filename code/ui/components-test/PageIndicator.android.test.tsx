import { useLayoutEffect, useState } from 'react'
import { act } from 'react-test-renderer'
import { beforeEach, afterEach, expect, test, vi } from 'vitest'
import { loadGlass, loadSameStyle } from './glassNativeFixture'

// Exercise the explicit same-style entry without the optional reader bridge.
// Tests of the linked view supply the real registration for that binary.
beforeEach(() => {
  vi.stubGlobal('expo', { modules: { ThestralMaterialControls: {} } })
})
afterEach(() => vi.unstubAllGlobals())

test('nested Material controls keep 48 dp when a fractional-density edge loses a pixel', async () => {
  const { minimumNestedControlSize } = await import('@thestralui/glass/native')
  for (const density of [420 / 160, 1.5, 3.5]) {
    const pixels = Math.round(minimumNestedControlSize(density) * density)
    expect(pixels - 1).toBe(48 * density)
  }
  for (const density of [1, 2, 3, 0, -1.5, NaN, Infinity, Number.MIN_VALUE]) {
    expect(minimumNestedControlSize(density)).toBe(48)
  }
})

test('mirrored list cells retain the full target after independent cell and separator rounding', async () => {
  const { minimumNestedControlSize } = await import('@thestralui/glass/native')
  const density = 420 / 160
  const width = minimumNestedControlSize(density, 'list-cell')
  expect(width).toBe(49)
  expect(Math.floor(width * density) - 2).toBe(126)
  expect(minimumNestedControlSize(2, 'list-cell')).toBe(48)
})

test('TalkBack increments and decrements a bounded carousel with one adjustable control', async () => {
  const select = vi.fn()
  const scene = await loadSameStyle({}, 'dark', undefined, async () => {
    const { PageIndicator } = await import('@thestralui/glass/same-style')
    return (
      <PageIndicator
        count={4}
        page={3}
        direction="rtl"
        onPageChange={select}
        accessibilityLabel="Photos"
        valueText="4 / 4"
        testID="pages"
      />
    )
  })
  try {
    const host = scene.find('View').find((n) => n.props.testID === 'pages')!
    expect(host.props.role).toBe('slider')
    expect(host.props.accessibilityRole).toBeUndefined()
    expect(host.props.accessibilityActions).toEqual([
      { name: 'increment' },
      { name: 'decrement' },
    ])
    expect(host.props.accessibilityValue).toMatchObject({
      min: 1,
      max: 4,
      now: 4,
      text: '4 / 4',
    })
    await act(async () =>
      host.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } })
    )
    expect(select).not.toHaveBeenCalled()
    await act(async () =>
      host.props.onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } })
    )
    expect(select).toHaveBeenCalledWith(2)
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('RTL touch scrubbing selects each crossed dot once in the original visible window', async () => {
  const select = vi.fn()
  const scene = await loadSameStyle({}, 'dark', undefined, async () => {
    const { PageIndicator } = await import('@thestralui/glass/same-style')
    return (
      <PageIndicator
        count={10}
        page={4}
        direction="rtl"
        onPageChange={select}
        accessibilityLabel="Photos"
      />
    )
  })
  try {
    const surface = scene
      .find('View')
      .find(
        (n) => n.props.onResponderMove && n.props.onResponderGrant && n.props.onLayout
      )!
    const at = (locationX: number) => ({ nativeEvent: { locationX } })
    await act(async () => {
      surface.props.onLayout({ nativeEvent: { layout: { width: 112 } } })
      surface.props.onResponderGrant(at(56))
      surface.props.onResponderMove(at(35))
      surface.props.onResponderMove(at(32))
      surface.props.onResponderMove(at(12))
      surface.props.onResponderMove(at(4))
    })
    expect(select.mock.calls).toEqual([[5], [6]])
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('a second pointer, termination or rotation ends a scrub until a fresh grant', async () => {
  const select = vi.fn()
  const scene = await loadSameStyle({}, 'dark', undefined, async () => {
    const { PageIndicator } = await import('@thestralui/glass/same-style')
    return (
      <PageIndicator
        count={5}
        page={2}
        onPageChange={select}
        accessibilityLabel="Photos"
      />
    )
  })
  try {
    const surface = scene.find('View').find((node) => node.props.onResponderGrant)!
    const responder = surface.props
    const at = (locationX: number, fingers = 1) => ({
      nativeEvent: { locationX, touches: Array(fingers).fill({}) },
    })
    const resize = (width: number) =>
      responder.onLayout({ nativeEvent: { layout: { width } } })
    await act(async () => {
      resize(80)
      responder.onResponderGrant(at(40))
      responder.onResponderMove(at(70, 2))
      responder.onResponderMove(at(1))
      responder.onResponderGrant(at(40))
      resize(112)
      responder.onResponderMove(at(102))
      responder.onResponderGrant(at(56))
      responder.onResponderTerminate?.(at(56))
      responder.onResponderMove(at(1))
      responder.onResponderGrant(at(NaN))
    })
    expect(select).not.toHaveBeenCalled()
    await act(async () => responder.onResponderGrant(at(90)))
    expect(select.mock.calls).toEqual([[4]])
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('a compact two-page control keeps one Material target around the centered dots', async () => {
  const scene = await loadSameStyle({}, 'light', undefined, async () => {
    const { PageIndicator } = await import('@thestralui/glass/same-style')
    return (
      <PageIndicator
        compact
        count={2}
        page={0}
        onPageChange={() => {}}
        accessibilityLabel="Offers"
        testID="offer-pages"
      />
    )
  })
  try {
    const hosts = scene.find('View').filter((n) => n.props.testID === 'offer-pages')
    expect(hosts).toHaveLength(1)
    expect(scene.style(hosts[0])).toMatchObject({
      height: 48,
      minWidth: 48,
      justifyContent: 'center',
      alignItems: 'center',
    })
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('the Material page control owns the reader action and keeps touch scrubbing on its parent', async () => {
  const { PixelRatio } = await import('react-native')
  const density = 420 / 160
  const ratio = vi.spyOn(PixelRatio, 'get').mockReturnValue(density)
  const select = vi.fn()
  const requireView = vi.fn(() => 'MaterialPageControl')
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  expo.exports = { requireNativeViewManager: requireView }
  require.cache[path] = expo
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { pageControlAvailable: true } } })
  try {
    const scene = await loadSameStyle({}, 'dark', undefined, async () => {
      const { PageIndicator } = await import('@thestralui/glass/same-style')
      return (
        <PageIndicator
          count={1000}
          page={1}
          compact
          direction="rtl"
          onPageChange={select}
          accessibilityLabel="Photos"
          valueText="2 / 1000"
          testID="pages"
        />
      )
    })
    try {
      expect(requireView).toHaveBeenCalledWith('ThestralMaterial', 'MaterialPageControl')
      const [host] = scene.find('MaterialPageControl')
      expect(host!.props).toMatchObject({
        count: 1000,
        page: 1,
        accessible: true,
        testID: 'pages',
        accessibilityRole: 'adjustable',
        accessibilityLabel: 'Photos',
        accessibilityValue: { min: 1, max: 1000, now: 2, text: '2 / 1000' },
      })
      // Each 16 dp cell has 4 dp beside its 8 dp mark. Android's focus
      // stroke can consume that entire space at either end of the track.
      expect(host!.props.style.paddingHorizontal).toBeGreaterThanOrEqual(4)
      // Fabric rounds each nested frame separately. Avoid adding half a
      // physical pixel at each edge of the measured compact track.
      expect(host!.props.style.paddingHorizontal * density).toBe(11)
      expect(Math.round(host!.props.style.minWidth * density) - 1).toBe(126)
      expect(Math.round(host!.props.style.minHeight * density) - 1).toBe(126)
      expect(host!.props.onAccessibilityAction).toBeUndefined()
      expect(scene.find('View').some((n) => n.props.testID === 'pages')).toBe(false)
      expect(
        scene
          .find('View')
          .some(
            (n) =>
              n.props.accessibilityRole === 'adjustable' ||
              n.props.role === 'slider' ||
              n.props.tabIndex === 0
          )
      ).toBe(false)
      expect(
        host!.findAllByProps({ importantForAccessibility: 'no-hide-descendants' }).length
      ).toBeGreaterThan(0)
      for (const page of [-1, 1, 2, 2.2, 1000, NaN]) {
        await act(async () => host!.props.onPageChange({ nativeEvent: { page } }))
      }
      expect(select.mock.calls).toEqual([[2]])
      const surface = scene.find('View').find((n) => n.props.onResponderGrant)!
      await act(async () => {
        surface.props.onLayout({ nativeEvent: { layout: { width: 80 } } })
        surface.props.onResponderGrant({ nativeEvent: { locationX: 78 } })
      })
      expect(select.mock.calls).toEqual([[2], [0]])
      await act(async () => {
        for (const [page, revision] of [
          [2, 1],
          [3, 2],
          [1, 3],
          [3, 2],
          [1, 3],
        ]) {
          host!.props.onPageChange({ nativeEvent: { page, revision } })
        }
      })
      expect(select.mock.calls).toEqual([[2], [0], [2], [3], [1]])
    } finally {
      await act(async () => scene.tree.unmount())
    }
  } finally {
    ratio.mockRestore()
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})

test('compact Material marks keep sufficient contrast against a light surface', async () => {
  const scene = await loadSameStyle({}, 'light', undefined, async () => {
    const { PageIndicator } = await import('@thestralui/glass/same-style')
    return (
      <PageIndicator
        compact
        count={3}
        page={0}
        accessibilityLabel="Slides"
        onPageChange={() => {}}
      />
    )
  })
  try {
    const marks = scene
      .find('View')
      .map(scene.style)
      .filter((style) => style.width === 6)
    expect(marks).toHaveLength(2)
    for (const mark of marks) {
      expect(mark.backgroundColor).toMatch(/,0\.5\)$/)
    }
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test.each(['ltr', 'rtl'] as const)(
  'compact pill track maps the visible marks to a single adjustable %s control',
  async (direction) => {
    const select = vi.fn()
    const scene = await loadSameStyle({}, 'dark', undefined, async () => {
      const { PageIndicator } = await import('@thestralui/glass/same-style')
      return (
        <PageIndicator
          compact
          androidActiveShape="pill"
          count={9}
          page={1}
          direction={direction}
          onPageChange={select}
          accessibilityLabel="Films"
        />
      )
    })
    try {
      const views = scene.find('View')
      const hosts = views.filter((n) => n.props.role === 'slider')
      expect(
        views.filter((n) => n.props.accessibilityRole === 'adjustable')
      ).toHaveLength(0)
      expect(hosts).toHaveLength(1)
      expect(scene.style(hosts[0])).toMatchObject({ minWidth: 80, height: 48 })
      const marks = views.map(scene.style).filter((s) => s.height === 4 || s.height === 6)
      expect(marks.map(({ width, height }) => [width, height])).toEqual([
        [6, 6],
        [16, 6],
        [6, 6],
        [4, 4],
        [4, 4],
      ])
      const surface = views.find((n) => n.props.onResponderGrant)!
      const at = (x: number) => ({
        nativeEvent: { locationX: direction === 'rtl' ? 88 - x : x },
      })
      await act(async () => {
        surface.props.onLayout({ nativeEvent: { layout: { width: 88 } } })
        surface.props.onResponderGrant(at(28))
        surface.props.onResponderMove(at(44))
        expect(select).not.toHaveBeenCalled()
        for (const x of [51, 60, 68, 87, 2]) surface.props.onResponderMove(at(x))
        surface.props.onResponderRelease()
        surface.props.onResponderMove(at(32))
      })
      expect(select.mock.calls).toEqual([[2], [3], [4], [0]])
    } finally {
      await act(async () => scene.tree.unmount())
    }
  }
)

test.each(['pointer', 'responder', 'record', 'direction', 'count', 'shape'] as const)(
  'Android scrubbing stops at a change of %s even when the original track returns',
  async (change) => {
    const select = vi.fn()
    let replace!: (value: boolean) => void
    const { find, tree } = await loadSameStyle({}, 'light', undefined, async () => {
      const { PageIndicator } = await import('@thestralui/glass/same-style')
      function Carousel() {
        const [changed, setChanged] = useState(false)
        useLayoutEffect(() => {
          replace = setChanged
        }, [])
        return (
          <PageIndicator
            compact
            testID={changed && change === 'record' ? 'cinema' : 'photos'}
            androidActiveShape={changed && change === 'shape' ? 'pill' : 'dot'}
            direction={changed && change === 'direction' ? 'rtl' : 'ltr'}
            count={changed && change === 'count' ? 7 : 5}
            page={2}
            accessibilityLabel="Photos"
            onPageChange={select}
          />
        )
      }
      return <Carousel />
    })
    try {
      const surface = () => find('View').find((n) => n.props.onResponderGrant)!.props
      const at = (locationX: number, identifier = 0) => ({
        nativeEvent: { locationX, identifier, touches: [{ identifier }] },
      })
      const layout = () => surface().onLayout({ nativeEvent: { layout: { width: 80 } } })
      await act(async () => {
        layout()
        surface().onResponderGrant(at(40))
      })
      if (change === 'responder') {
        // A second finger can land on a sibling outside the original touch target.
        await act(async () => {
          surface().onResponderStart?.({
            nativeEvent: { touches: [{ identifier: 0 }, { identifier: 1 }] },
          })
        })
      } else if (change !== 'pointer') {
        await act(async () => replace(true))
        await act(async () => replace(false))
      }
      await act(async () => {
        surface().onResponderMove(at(78, change === 'pointer' ? 1 : 0))
        surface().onResponderMove(at(1))
      })
      expect(select).not.toHaveBeenCalled()
      await act(async () => {
        layout()
        surface().onResponderGrant(at(40, 1))
        surface().onResponderMove(at(78, 1))
      })
      expect(select.mock.calls).toEqual([[4]])
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('a queued Material adjustment cannot change a recycled carousel or consume its first revision', async () => {
  const select = vi.fn()
  let replace!: (record: string) => void
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  expo.exports = { requireNativeViewManager: () => 'MaterialPageControl' }
  require.cache[path] = expo
  vi.stubGlobal('expo', {
    modules: {
      ThestralMaterial: { pageControlAvailable: true, pageSelectionRevisions: true },
    },
  })
  try {
    const { find, tree } = await loadSameStyle({}, 'light', undefined, async () => {
      const { PageIndicator } = await import('@thestralui/glass/same-style')
      function Carousel() {
        const [record, update] = useState('a')
        useLayoutEffect(() => {
          replace = update
        }, [])
        return (
          <PageIndicator
            testID={record}
            count={4}
            page={0}
            onPageChange={(page) => select(record, page)}
            accessibilityLabel="Photos"
          />
        )
      }
      return <Carousel />
    })
    try {
      const host = () => find('MaterialPageControl')[0]
      const original = host()
      const queued = original.props.onPageChange
      await act(async () => replace('b'))
      await act(async () => replace('a'))
      await act(async () => queued({ nativeEvent: { page: 3, revision: 4 } }))
      expect(select).not.toHaveBeenCalled()
      expect(host()).not.toBe(original)
      expect(host().props.selectionRevision).toBe(0)
      await act(async () =>
        host().props.onPageChange({ nativeEvent: { page: 1, revision: 1 } })
      )
      expect(select.mock.calls).toEqual([['a', 1]])
      expect(host().props.selectionRevision).toBe(1)
    } finally {
      await act(async () => tree.unmount())
    }
  } finally {
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})

const carouselModes = [
  'native',
  'same-style with reader',
  'same-style without reader',
] as const
type CarouselMode = (typeof carouselModes)[number]

async function adjustableCarousel(mode: CarouselMode) {
  const material = mode !== 'same-style without reader'
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  if (mode === 'native') {
    // The real public entry resolves the reader and the visible tabs separately.
    vi.stubGlobal('expo', {
      modules: {
        ThestralMaterialControls: {},
        ThestralMaterial: { pageSelectionRevisions: true },
      },
    })
  } else if (material) {
    const { Module } = require('node:module')
    const expo = new Module(path)
    expo.exports = { requireNativeViewManager: () => 'MaterialPageControl' }
    require.cache[path] = expo
    vi.stubGlobal('expo', {
      modules: {
        ThestralMaterial: { pageControlAvailable: true, pageSelectionRevisions: true },
      },
    })
  }
  try {
    const select = vi.fn()
    let update!: (count: number) => void
    let mirror!: (value: boolean) => void
    const mount = mode === 'native' ? loadGlass : loadSameStyle
    const { tree, find } = await mount({}, 'light', undefined, async () => {
      const { PageIndicator } =
        mode === 'native'
          ? await import('@thestralui/glass/native')
          : await import('@thestralui/glass/same-style')
      function Carousel() {
        const [count, setCount] = useState(5)
        const [page, setPage] = useState(2)
        const [rtl, setRTL] = useState(false)
        useLayoutEffect(() => {
          update = setCount
          mirror = setRTL
        }, [])
        return (
          <PageIndicator
            testID="photos"
            compact
            count={count}
            page={page}
            direction={rtl ? 'rtl' : 'ltr'}
            accessibilityLabel="Photos"
            onPageChange={(next) => {
              select(count, next)
              setPage(next)
            }}
          />
        )
      }
      return <Carousel />
    })
    const surface = () => find('View').find((node) => node.props.onResponderGrant)!.props
    const target = () =>
      find(material ? 'MaterialPageControl' : 'View').find(
        (node) => node.props.testID === 'photos'
      )!
    const host = () => target().props
    const adjust = () => {
      const current = host()
      return (revision: number) =>
        material
          ? current.onPageChange({ nativeEvent: { page: 3, revision } })
          : current.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } })
    }
    const layout = (x: number) =>
      surface().onLayout({ nativeEvent: { layout: { x, y: 12, width: 80, height: 48 } } })
    const at = (locationX: number) => ({
      nativeEvent: { locationX, identifier: 0, touches: [{ identifier: 0 }] },
    })
    return {
      tree,
      find,
      select,
      update,
      mirror,
      surface,
      target,
      host,
      adjust,
      layout,
      at,
    }
  } finally {
    if (mode === 'same-style with reader') {
      vi.unstubAllGlobals()
      if (previous) require.cache[path] = previous
      else delete require.cache[path]
    }
  }
}

for (const implementation of carouselModes) {
  const material = implementation !== 'same-style without reader'

  test(`${implementation} reader adjustments cannot act on a replaced page range`, async () => {
    const { tree, select, update, host, adjust } =
      await adjustableCarousel(implementation)
    try {
      const queued = adjust()
      await act(async () => update(3))
      await act(async () => queued(4))
      expect(select).not.toHaveBeenCalled()
      await act(async () => update(5))
      await act(async () => queued(4))
      expect(select).not.toHaveBeenCalled()
      if (material) expect(host().selectionRevision).toBe(0)
      await act(async () => adjust()(1))
      expect(select.mock.calls).toEqual([[5, 3]])
      if (material) expect(host().selectionRevision).toBe(1)
    } finally {
      await act(async () => tree.unmount())
    }
  })

  test(`${implementation} retires the native event target only on a range change`, async () => {
    const { tree, select, update, mirror, target, adjust } =
      await adjustableCarousel(implementation)
    try {
      const sender = target()
      await act(async () => mirror(true))
      expect(target()).toBe(sender)
      await act(async () => update(4))
      const replacement = target()
      // Fabric resolves the latest listener on the originating native view.
      // Page 3 is still valid, so a bounds check cannot reject this event.
      if (replacement === sender) await act(async () => adjust()(1))
      expect(select).not.toHaveBeenCalled()
      expect(replacement).not.toBe(sender)
      await act(async () => update(5))
      const restored = target()
      expect(restored).not.toBe(sender)
      expect(restored).not.toBe(replacement)
      await act(async () => adjust()(1))
      expect(select.mock.calls).toEqual([[5, 3]])
      expect(target()).toBe(restored)
    } finally {
      await act(async () => tree.unmount())
    }
  })

  test(`${implementation} reader adjustment ends an in-progress touch scrub`, async () => {
    const { tree, select, surface, adjust, layout, at } =
      await adjustableCarousel(implementation)
    try {
      await act(async () => {
        layout(8)
        surface().onResponderGrant(at(40))
        adjust()(1)
      })
      await act(async () => surface().onResponderMove(at(1)))
      expect(select.mock.calls).toEqual([[5, 3]])
      await act(async () => surface().onResponderGrant(at(78)))
      expect(select.mock.calls).toEqual([
        [5, 3],
        [5, 4],
      ])
    } finally {
      await act(async () => tree.unmount())
    }
  })
}

test.each(['native', 'same-style without reader'] as const)(
  '%s interrupts a scrub when a window resize moves a fixed-width track',
  async (mode) => {
    const { tree, select, surface, layout, at } = await adjustableCarousel(mode)
    try {
      await act(async () => {
        layout(160)
        surface().onResponderGrant(at(40))
        layout(125)
        surface().onResponderMove(at(75))
      })
      expect(select).not.toHaveBeenCalled()
      await act(async () => {
        surface().onResponderGrant(at(40))
        layout(125)
        surface().onResponderMove(at(75))
      })
      expect(select.mock.calls).toEqual([[5, 4]])
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test.each(['ltr', 'rtl'] as const)(
  'a %s scrub stays relative to the track after crossing a neighboring view',
  async (direction) => {
    const select = vi.fn()
    const { tree, find } = await loadSameStyle({}, 'light', undefined, async () => {
      const { PageIndicator } = await import('@thestralui/glass/same-style')
      return (
        <PageIndicator
          compact
          count={5}
          page={2}
          direction={direction}
          onPageChange={select}
          accessibilityLabel="Photos"
        />
      )
    })
    try {
      const surface = find('View').find((node) => node.props.onResponderGrant)!.props
      const point = (pageX: number, locationX: number) => ({
        nativeEvent: { pageX, locationX, identifier: 0, touches: [{ identifier: 0 }] },
      })
      await act(async () => {
        surface.onLayout({ nativeEvent: { layout: { width: 80 } } })
        // Starting at x=140, the track spans 100–180. Android's local coordinate
        // switches to the view under the finger once it leaves that interval.
        surface.onResponderGrant(point(140, 40))
        surface.onResponderMove(point(98, 98))
        surface.onResponderMove(point(110, 10))
        surface.onResponderMove(point(182, 2))
        surface.onResponderMove(point(170, 70))
      })
      expect(select.mock.calls).toEqual(direction === 'ltr' ? [[0], [4]] : [[4], [0]])
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('a controlled scrub keeps its original visible window through accepted updates', async () => {
  const { tree, select, update, host, surface, layout, at, adjust } =
    await adjustableCarousel('same-style with reader')
  try {
    const retired = adjust()
    await act(async () => update(9))
    await act(async () => {
      layout(8)
      surface().onResponderGrant(at(40))
      surface().onResponderMove(at(60))
    })
    expect(host().page).toBe(3)
    await act(async () => {
      layout(8)
      retired(4)
      surface().onResponderMove(at(77))
    })
    expect(host().page).toBe(4)
    expect(select.mock.calls).toEqual([
      [9, 3],
      [9, 4],
    ])
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['native', 'same-style with reader'] as const)(
  '%s preserves a pending logical Material increment when mirroring the same pages',
  async (mode) => {
    const { tree, select, host, mirror, adjust } = await adjustableCarousel(mode)
    try {
      const increment = adjust()
      await act(async () => mirror(true))
      await act(async () => increment(1))
      expect(select.mock.calls).toEqual([[5, 3]])
      expect(host()).toMatchObject({ page: 3, selectionRevision: 1 })
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('native TalkBack and RTL scrubbing share one Material page range as the visible tabs move', async () => {
  const { tree, find, update, mirror, select, surface, at } =
    await adjustableCarousel('native')
  try {
    await act(async () => {
      update(11)
      mirror(true)
    })
    const [reader] = find('MaterialPageControl')
    const [tabs] = find('MaterialPageTabs')
    expect(find('MaterialPageControl')).toHaveLength(1)
    expect(find('MaterialPageTabs')).toHaveLength(1)
    expect(tabs.children).toHaveLength(0)
    expect(tabs.props).toMatchObject({ count: 7, page: 2, rtl: true, dark: false })
    expect(reader.props).toMatchObject({
      accessible: true,
      accessibilityRole: 'adjustable',
      accessibilityLabel: 'Photos',
      accessibilityValue: { min: 1, max: 11, now: 3 },
      page: 2,
      count: 11,
      selectionRevision: 0,
    })
    const hidden = reader.findAll(
      (node) =>
        typeof node.type === 'string' &&
        node.props.importantForAccessibility === 'no-hide-descendants'
    )
    expect(hidden).toHaveLength(1)
    expect(hidden[0].findByType(tabs.type)).toBe(tabs)
    expect(find('View').some((node) => node.props.role === 'slider')).toBe(false)
    const adjust = (page: number, revision: number) =>
      reader.props.onPageChange({ nativeEvent: { page, revision } })
    await act(async () => {
      adjust(6, 1)
      adjust(7, 2)
      adjust(5, 1)
      adjust(6, 3)
    })
    expect(select.mock.calls).toEqual([
      [11, 6],
      [11, 7],
      [11, 6],
    ])
    expect(reader.props).toMatchObject({
      page: 6,
      selectionRevision: 3,
      accessibilityValue: { now: 7, max: 11 },
    })
    expect(tabs.props.page).toBe(3)
    // The first visible page is 3 when the touch begins. Moving the
    // controlled window during a drag must not advance the next touch too.
    await act(async () => {
      surface().onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 224, height: 48 } },
      })
      surface().onResponderGrant(at(16))
    })
    expect(reader.props.page).toBe(9)
    await act(async () => {
      surface().onResponderMove(at(48))
      surface().onResponderRelease()
      surface().onResponderMove(at(208))
    })
    expect(select.mock.calls.slice(3)).toEqual([
      [11, 9],
      [11, 8],
    ])
    expect(reader.props.page).toBe(8)
    const queued = reader.props.onPageChange
    await act(async () => update(1))
    expect(find('MaterialPageControl')).toHaveLength(0)
    expect(find('MaterialPageTabs')).toHaveLength(0)
    await act(async () => queued({ nativeEvent: { page: 0, revision: 4 } }))
    expect(select).toHaveBeenCalledTimes(5)
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['MaterialPageTabs', 'MaterialPageControl'])(
  'a missing Android %s fails without rendering a drawn page indicator',
  async (missing) => {
    vi.stubGlobal('expo', {
      modules: { ThestralMaterialControls: {}, ThestralMaterial: {} },
      getViewConfig: (_module: string, view: string) => (view === missing ? null : {}),
    })
    await expect(
      loadGlass({}, 'light', undefined, async () => {
        const { PageIndicator } = await import('@thestralui/glass/native')
        return (
          <PageIndicator
            page={1}
            count={4}
            accessibilityLabel="Photos"
            onPageChange={vi.fn()}
          />
        )
      })
    ).rejects.toThrow(`Missing native module ThestralMaterial.${missing}`)
  }
)

test('the Material tab strip receives all seven dots and the selected zero-based page', async () => {
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  expo.exports = { requireNativeViewManager: (_module: string, view: string) => view }
  require.cache[path] = expo
  vi.stubGlobal('expo', {
    modules: {
      ThestralMaterialControls: {},
      ThestralMaterial: {},
    },
  })
  const change = vi.fn()
  try {
    const scene = await loadGlass({}, 'dark', undefined, async () => {
      const { PageIndicator } = await import('@thestralui/glass/native')
      return (
        <PageIndicator
          count={7}
          page={2}
          compact
          onPageChange={change}
          accessibilityLabel="Trip pages"
        />
      )
    })
    try {
      const [tabs] = scene.find('MaterialPageTabs')
      expect(tabs.props).toMatchObject({ count: 7, page: 2, dark: true, rtl: false })
      expect(tabs.props.style.width).toBe(224)
      const surface = scene.find('View').find((node) => node.props.onResponderGrant)!
      await act(async () => {
        surface.props.onLayout({ nativeEvent: { layout: { width: 224 } } })
        surface.props.onResponderGrant({ nativeEvent: { locationX: 210 } })
      })
      expect(change).toHaveBeenCalledExactlyOnceWith(6)
    } finally {
      await act(async () => scene.tree.unmount())
    }
  } finally {
    require.cache[path] = previous
    vi.unstubAllGlobals()
  }
})
