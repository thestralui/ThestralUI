import { Profiler, createElement } from 'react'
import Renderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import './glassNativeFixture'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Glass } from 'thestralui/glass'
import { ScrollView } from '@thestralui/ui/components/layout/scroll-view/index'

const renders = vi.fn()
vi.mock('../../packages/thestralui/dist/esm/setup/glass/nativeModules.native.js', () => ({
  loadGlassModules: () => ({
    GlassView: (props: Record<string, unknown>) => {
      renders(props.testID)
      return createElement('GlassView', props)
    },
  }),
}))

test('scrolling and size changes that preserve the fitted material need no React work', async () => {
  const config = createThestralUI({
    ...defaultConfig,
    themes: {
      ...defaultConfig.themes,
      light: {
        ...defaultConfig.themes.light,
        glassHeader: 'rgba(250,249,252,0.82)',
        well: '#efeef2',
        tile: '#fff',
        cream: '#fff',
      },
    },
  })
  const commits = vi.fn()
  const onScroll = vi.fn()
  const inset = { position: 'absolute', t: '0', b: '0', l: '0', r: '0' } as const
  const header = (
    <Glass
      {...inset}
      testID="header"
      surface="well"
      tint="glassHeader"
      pointerEvents="none"
    />
  )
  const tile = (id: string) => (
    <Glass
      {...inset}
      testID={id}
      glassStyle="clear"
      borderRadius="xl"
      surface="tile"
      tint="tile/60"
      pointerEvents="none"
    />
  )
  const firstTile = tile('tile')
  const pill = (
    <Glass
      {...inset}
      testID="pill"
      borderRadius="full"
      surface="cream"
      tint="cream"
      pointerEvents="auto"
      interactive
    />
  )
  const scene = (more = false) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Profiler id="feed" onRender={commits}>
        {header}
        <ScrollView testID="feed" scrollEventThrottle={16} onScroll={onScroll}>
          {firstTile}
          {pill}
          {more && tile('next')}
        </ScrollView>
      </Profiler>
    </ThestralUIProvider>
  )
  const sizes: Record<string, [number, number]> = {
    header: [390, 64],
    tile: [128, 80],
    pill: [150, 40],
    next: [120, 80],
  }
  let tree!: Renderer.ReactTestRenderer
  const hosts = () => tree.root.findAll((node) => String(node.type) === 'GlassView')
  const delivered = vi.fn()
  const layout = (ids: string[]) => {
    for (const host of hosts()) {
      const id = host.props.testID
      if (!ids.includes(id) || !host.props.onLayout) continue
      const [width, height] = sizes[id]
      delivered(id)
      host.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height } } })
    }
  }
  const checkWork = (expectedCommits: number, drawn: string[], layouts: string[]) => {
    expect(commits).toHaveBeenCalledTimes(expectedCommits)
    expect(renders.mock.calls.flat().sort()).toEqual(drawn)
    expect(delivered.mock.calls.flat().sort()).toEqual(layouts)
    commits.mockClear()
    renders.mockClear()
    delivered.mockClear()
  }
  const radii = () =>
    hosts().map(
      (host) =>
        Object.assign({}, ...[host.props.style].flat(Infinity)).borderTopLeftRadius
    )
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
  const nextFrame = () =>
    act(async () => {
      vi.advanceTimersToNextFrame()
    })
  try {
    await act(async () => {
      tree = Renderer.create(scene(), {
        createNodeMock: (element) => {
          if (element.type !== 'GlassView') return null
          const [offsetWidth, offsetHeight] =
            sizes[(element.props as { testID: string }).testID]
          return { getNativeRef: () => ({ offsetWidth, offsetHeight }) }
        },
      })
    })
    await act(async () => layout(['header', 'tile', 'pill']))
    checkWork(2, ['header', 'pill', 'pill', 'tile', 'tile'], ['pill', 'tile'])
    expect(radii()).toEqual([0, 12, 20])
    const scroll = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'feed'
    )
    for (let y = 1; y <= 60; y++) {
      await act(async () =>
        scroll.props.onScroll({ nativeEvent: { contentOffset: { x: 0, y } } })
      )
    }
    expect(onScroll).toHaveBeenCalledTimes(60)
    checkWork(0, [], [])
    await act(async () => tree.update(scene(true)))
    await act(async () => layout(['next']))
    checkWork(2, ['next', 'next'], ['next'])
    sizes.header = [400, 64]
    sizes.tile = [140, 80]
    sizes.pill = [200, 40]
    await act(async () => layout(['header', 'tile', 'pill']))
    checkWork(0, [], ['pill', 'tile'])
    expect(radii()).toEqual([0, 12, 20, 12])
    sizes.pill = [200, 48]
    sizes.tile = [16, 80]
    await act(async () => layout(['tile', 'pill']))
    sizes.pill = [200, 56]
    await act(async () => layout(['pill']))
    checkWork(0, [], ['pill', 'pill', 'tile'])
    await nextFrame()
    checkWork(1, ['pill', 'tile'], [])
    expect(radii()).toEqual([0, 8, expect.closeTo(28), 12])
    sizes.pill = [200, 60]
    await act(async () => layout(['pill']))
    await nextFrame()
    checkWork(1, ['pill'], ['pill'])
    expect(radii()[2]).toBeCloseTo(30)
    sizes.pill = [200, 70]
    await act(async () => layout(['pill']))
    sizes.pill = [200, 60]
    await act(async () => layout(['pill']))
    await nextFrame()
    checkWork(0, [], ['pill', 'pill'])
    sizes.pill = [200, 72]
    await act(async () => layout(['pill']))
    expect(vi.getTimerCount()).toBe(1)
    await act(async () => tree.unmount())
    expect(vi.getTimerCount()).toBe(0)
  } finally {
    await act(async () => tree?.unmount())
    vi.useRealTimers()
  }
})
