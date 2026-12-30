import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, Text, ThestralUIProvider } from 'thestralui/styling'
import { useEffect, useState } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import type { FormSheetProps } from 'react-native-screens/experimental'
import { expect, test, vi } from 'vitest'
import { MaterialSheet } from '@thestralui/ui/components/overlays/sheet/material-sheet.native'

test('a refused Material dismissal reissues isOpen without remounting the editor', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const transitions: boolean[] = []
  const request = vi.fn()
  const dismiss = vi.fn()
  function Host({ isOpen, children }: FormSheetProps) {
    useEffect(() => {
      transitions.push(!!isOpen)
    }, [isOpen])
    return children
  }
  function Editor() {
    const [text, set] = useState('initial')
    return (
      <Text testID="draft" onPress={() => set('edited')}>
        {text}
      </Text>
    )
  }
  let tree!: ReactTestRenderer
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <MaterialSheet
            Host={Host}
            open
            position={0}
            snapPoints={[{ type: 'percent', value: 80 }]}
            onOpenChange={request}
            onPositionChange={vi.fn()}
            onDismiss={dismiss}
          >
            <Editor />
          </MaterialSheet>
        </ThestralUIProvider>,
        { createNodeMock: ({ type }) => (type === 'MaterialSheetFrame' ? {} : null) }
      )
    })
    const edit = () => tree.root.findByProps({ testID: 'draft' })
    const first = edit()
    await act(async () => edit().props.onPress())
    const host = tree.root.findByType(Host)
    transitions.length = 0
    await act(async () => {
      host.props.onNativeDismiss()
      host.props.onDidDisappear()
    })
    expect(request).toHaveBeenCalledExactlyOnceWith(false)
    expect(dismiss).not.toHaveBeenCalled()
    // Fabric can coalesce two JS updates before committing a native frame.
    // Screens must observe the closed config in a separate frame to re-show.
    expect(host.props.isOpen).toBe(false)
    await act(async () => {
      vi.advanceTimersToNextFrame()
    })
    expect(host.props.isOpen).toBe(false)
    await act(async () => {
      vi.advanceTimersToNextFrame()
    })
    expect(host.props.isOpen).toBe(true)
    expect(transitions).toEqual([false, true])
    expect(edit() === first).toBe(true)
    expect(edit().props.children).toBe('edited')
  } finally {
    await act(async () => tree?.unmount())
    vi.useRealTimers()
  }
})
