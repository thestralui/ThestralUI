import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { ScrollView } from '@thestralui/ui/components/layout/scroll-view/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
vi.hoisted(() => {
  const runtime = globalThis as typeof globalThis & { expo: { modules: object } }
  vi.stubGlobal('expo', {
    modules: {
      ...runtime.expo.modules,
      ThestralMaterial: { requestReaderFocus: vi.fn() },
    },
  })
})
vi.mock('react-native', async (load) => {
  const rn = await load<typeof import('react-native')>()
  return { ...rn, Platform: { ...rn.Platform, OS: 'android' } }
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('the public scroll view forwards TalkBack focus through the native reveal region', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <ScrollView testID="feed">
            <View role="button" testID="child" />
          </ScrollView>
        </ThestralUIProvider>
      )
    })
    const region = tree.root.findByType('MaterialFocusRegion' as never)
    expect(
      region.find((n) => typeof n.type === 'string' && n.props.testID === 'feed').props
        .scrollEnabled
    ).toBe(true)
  } finally {
    await act(async () => tree?.unmount())
  }
})
