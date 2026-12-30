import { Adapt, AdaptParent } from '@thestralui/ui/components/overlays/adapt/index'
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

test('a Material handoff skips entry once after the editor mounts', async () => {
  const { getNativeSheet } =
    await import('@thestralui/ui/components/overlays/sheet/native-sheet.native')
  const path = require.resolve('react-native-screens/experimental')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const screens = new Module(path)
  screens.exports = { FormSheet: 'RNSFormSheetHost' }
  require.cache[path] = screens
  hasViewManagerConfig.mockReturnValue(true)
  let tree!: ReturnType<typeof create>
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
  try {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const Sheet = getNativeSheet('android')!
    const scene = (active: boolean, open = true) => (
      <ThestralUIProvider config={config}>
        <AdaptParent scope="MaterialHandoff" open={open}>
          <Adapt when={active}>
            <Sheet />
          </Adapt>
        </AdaptParent>
      </ThestralUIProvider>
    )
    const host = () => tree.root.findByType('RNSFormSheetHost' as never)
    await act(async () => {
      tree = create(scene(true), {
        createNodeMock: ({ type }) => (type === 'MaterialSheetFrame' ? {} : null),
      })
    })
    expect(host().props).toMatchObject({ isOpen: true, skipNextAnimation: false })
    await act(async () => tree.update(scene(false)))
    expect(host().props.isOpen).toBe(false)
    await act(async () => host().props.onDidDisappear())
    expect(tree.root.findAllByType('RNSFormSheetHost' as never)).toHaveLength(0)
    await act(async () => tree.update(scene(true)))
    expect(host().props).toMatchObject({ isOpen: true, skipNextAnimation: true })
    await act(async () => host().props.onDidAppear())
    expect(host().props.skipNextAnimation).toBe(false)
    const firstHost = host()
    await act(async () => {
      firstHost.props.onNativeDismiss()
      firstHost.props.onDidDisappear()
    })
    expect(host()).toBe(firstHost)
    expect(host().props.isOpen).toBe(false)
    await act(async () => {
      vi.advanceTimersToNextFrame()
    })
    expect(host().props.isOpen).toBe(false)
    await act(async () => {
      vi.advanceTimersToNextFrame()
    })
    expect(host()).toBe(firstHost)
    expect(host().props).toMatchObject({ isOpen: true, skipNextAnimation: false })
    await act(async () => tree.update(scene(true, false)))
    await act(async () => host().props.onDidDisappear())
    await act(async () => tree.update(scene(true)))
    expect(host().props).toMatchObject({ isOpen: true, skipNextAnimation: false })
  } finally {
    await act(async () => tree?.unmount())
    vi.useRealTimers()
    hasViewManagerConfig.mockReturnValue(false)
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})
