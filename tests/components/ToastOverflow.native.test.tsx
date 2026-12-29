import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Toast, toast } from '@thestralui/ui/components/overlays/toast/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { ScrollView } from 'react-native'
import { expect, test } from 'vitest'

test('an expanded stack larger than its measured safe viewport can scroll to every action', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Toast duration={Infinity} reducedMotion expand toastHeight={80}>
            <Toast.Viewport testID="viewport" portalToRoot={false}>
              <Toast.List />
            </Toast.Viewport>
          </Toast>
        </ThestralUIProvider>
      )
    })
    await act(async () => {
      for (const title of ['One', 'Two', 'Three'])
        toast(title, { action: { label: 'Open ' + title } })
    })
    const viewport = tree.root.find(
      (n) => typeof n.type === 'string' && n.props.testID === 'viewport'
    )
    await act(async () => {
      viewport.props.onLayout?.({ nativeEvent: { layout: { width: 300, height: 150 } } })
    })
    const scroller = tree.root.findAllByType(ScrollView)
    expect(scroller.length).toBeGreaterThan(0)
    const content = scroller[0]
    expect(
      content.findAll(
        (n) => typeof n.type === 'string' && n.children.includes('Open One')
      ).length
    ).toBeGreaterThan(0)
    expect(content.props.contentContainerStyle.minHeight).toBeGreaterThanOrEqual(240)
  } finally {
    await act(async () => tree.unmount())
    toast.dismiss()
  }
})
