import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, Text, ThestralUIProvider } from '@thestralui/core'
import { act, create } from 'react-test-renderer'
import type { FormSheetProps } from 'react-native-screens/experimental'
import { expect, test, vi } from 'vitest'

test('the drag-aware Material frame preserves the sheet ref and the original layout boundary', async () => {
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  expo.exports = { requireNativeViewManager: (_module: string, name: string) => name }
  require.cache[path] = expo
  vi.stubGlobal('expo', {
    modules: {
      ThestralMaterial: {
        sheetLayout: {
          maxWidth: 640,
          addsNavigationInset: true,
        },
      },
    },
  })
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const Host = ({ children }: FormSheetProps) => <>{children}</>
  const native = { measureInWindow: vi.fn() }
  const ref = vi.fn()
  let tree!: ReturnType<typeof create>
  try {
    const { MaterialSheet } = await import('../sheet/src/materialSheet.native')
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <MaterialSheet
            Host={Host}
            open
            ref={ref}
            position={0}
            snapPoints={[{ type: 'percent', value: 100 }]}
            onOpenChange={vi.fn()}
            onPositionChange={vi.fn()}
            onDismiss={vi.fn()}
            aria-label="Filters"
          >
            <Text>Options</Text>
          </MaterialSheet>
        </ThestralUIProvider>,
        {
          createNodeMock: ({ type }) =>
            type === 'MaterialSheetFrame' ? { getNativeRef: () => native } : null,
        }
      )
    })
    const frame = tree.root.findByType('MaterialSheetFrame' as any)
    expect(tree.root.findByType(Host).props.isOpen).toBe(true)
    expect(
      frame.findByType('MaterialSheetBackdropAnchor' as any).props.startExpanded
    ).toBe(true)
    expect(frame.props.accessibilityLabel).toBeUndefined()
    expect(
      tree.root.findByType('MaterialSheetBackdropAnchor' as any).props.paneTitle
    ).toBe('Filters')
    expect(frame.props.accessibilityViewIsModal).toBe(true)
    expect(frame.props.importantForAccessibility).toBeUndefined()
    expect(frame.findByType('MaterialSheetBackdropAnchor' as any).props).toMatchObject({
      disableDrag: false,
      cancelable: true,
      hideable: true,
      dismissOnTouchOutside: true,
    })
    await act(async () => tree.root.findByType(Host).props.onDidAppear())
    expect(frame.props.importantForAccessibility).toBeUndefined()
    let parent = frame.findByType('MaterialSheetBackdropAnchor' as any).parent
    while (parent && typeof parent.type !== 'string') parent = parent.parent
    expect(parent).toBe(frame)
    expect(ref).toHaveBeenLastCalledWith(native)
  } finally {
    await act(async () => tree?.unmount())
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
  expect(ref).toHaveBeenLastCalledWith(null)
})
