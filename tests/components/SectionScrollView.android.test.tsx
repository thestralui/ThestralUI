import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { YStack } from '@thestralui/ui/components/layout/stack/index'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

test('Material section panes retain independent scroll refs inside their own native viewports', async () => {
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  const load = vi.fn((_module: string, name: string) => name)
  expo.exports = { requireNativeViewManager: load }
  require.cache[path] = expo
  vi.stubGlobal('expo', {
    modules: { ThestralMaterial: { sectionViewportAvailable: true } },
  })
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const rail = { scrollTo: vi.fn() }
  const options = { scrollTo: vi.fn() }
  let tree!: ReturnType<typeof create>
  try {
    const { SheetSectionRail } =
      await import('@thestralui/ui/components/overlays/sheet/index')
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <SheetSectionRail
            sections={[{ id: 'sort' }, { id: 'area' }]}
            railWidth={115}
            navigationLabel="Categories"
            contentLabel="Choices"
            renderItem={({ id }, _, select) => (
              <YStack testID={'tab-' + id} onPress={select} />
            )}
            renderSection={({ id }) => <YStack testID={id} />}
          />
        </ThestralUIProvider>,
        {
          createNodeMock: ({ type, props }) =>
            type === 'ScrollView'
              ? (props as Record<string, unknown>)['aria-label'] === 'Categories'
                ? rail
                : options
              : null,
        }
      )
    })
    expect(load).toHaveBeenCalledWith('ThestralMaterial', 'MaterialSectionViewport')
    const viewports = tree.root.findAllByType('MaterialSectionViewport' as any)
    expect(viewports).toHaveLength(2)
    expect(
      viewports.map((node) => node.findByType('ScrollView' as any).props['aria-label'])
    ).toEqual(['Categories', 'Choices'])
    function measure(index: number, testID: string, y: number, height: number) {
      let node = viewports[index].findByProps({ testID }).parent
      while (node && !node.props.onLayout) node = node.parent
      node!.props.onLayout({ nativeEvent: { layout: { y, height } } })
    }
    await act(async () => {
      viewports[0].findByType('ScrollView' as any).props.onLayout({
        nativeEvent: { layout: { width: 115, height: 80 } },
      })
      measure(0, 'tab-area', 60, 60)
      measure(1, 'area', 320, 480)
      tree.root.findByProps({ testID: 'tab-area' }).props.onPress()
    })
    expect(rail.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 40, animated: false })
    expect(options.scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 320, animated: false })
  } finally {
    if (tree) await act(async () => tree.unmount())
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})
