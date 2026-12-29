import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const hasViewManagerConfig = vi.hoisted(() => vi.fn(() => false))
vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  return {
    ...native,
    Platform: { ...native.Platform, OS: 'android' },
    UIManager: { ...native.UIManager, hasViewManagerConfig },
  }
})

test('only a Material renderer that names its pane owns the title announcement', async () => {
  const { getNativeSheet, hasNativeSheetPaneTitle, setupNativeSheet } =
    await import('@thestralui/ui/components/overlays/sheet/native-sheet.native')
  const path = require.resolve('react-native-screens/experimental')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const screens = new Module(path)
  screens.exports = { FormSheet: 'RNSFormSheetHost' }
  require.cache[path] = screens
  let tree: ReturnType<typeof create> | undefined
  try {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    expect(hasNativeSheetPaneTitle()).toBe(false)
    expect(hasViewManagerConfig).toHaveBeenCalledWith('RNSFormSheetHost')
    hasViewManagerConfig.mockReturnValue(true)
    expect(hasNativeSheetPaneTitle()).toBe(true)
    expect(hasNativeSheetPaneTitle({ snapPoints: [100, 60] })).toBe(true)
    expect(hasNativeSheetPaneTitle({ position: 0 })).toBe(true)
    expect(hasNativeSheetPaneTitle({ disableDrag: true })).toBe(true)

    const Sheet = getNativeSheet('android', { position: 0, disableDrag: true })!
    const scene = (position: number, disableDrag: boolean, title: string) => (
      <ThestralUIProvider config={config}>
        <Sheet
          open
          snapPoints={[100, 60]}
          position={position}
          disableDrag={disableDrag}
          aria-label={title}
        />
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(scene(0, false, 'Payment'), {
        createNodeMock: ({ type }) => (type === 'MaterialSheetFrame' ? {} : null),
      })
    })
    const form = tree!.root.findByType('RNSFormSheetHost' as never)
    const anchor = form.findByType('MaterialSheetBackdropAnchor' as never)
    expect(form.props).toMatchObject({
      isOpen: true,
      detents: [0.6, 1],
      initialDetentIndex: 1,
    })
    expect(anchor.props).toMatchObject({ paneTitle: 'Payment', disableDrag: false })
    await act(async () => tree!.update(scene(1, true, 'Receipt')))
    expect(form.props.initialDetentIndex).toBe(0)
    expect(form.findByType('MaterialSheetBackdropAnchor' as never)).toBe(anchor)
    expect(anchor.props).toMatchObject({ paneTitle: 'Receipt', disableDrag: true })
    expect(
      form.findByType('MaterialSheetFrame' as never).props.accessibilityLabel
    ).toBeUndefined()
    setupNativeSheet('android', ({ children }) => <>{children}</>)
    expect(hasNativeSheetPaneTitle()).toBe(false)
  } finally {
    await act(async () => tree?.unmount())
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})
