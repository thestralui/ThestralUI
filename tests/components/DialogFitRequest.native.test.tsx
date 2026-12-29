import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { ScrollView } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test } from 'vitest'
import { isNativeHost } from './nativeRendererHost'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('a fitted dialog requests presentation immediately but distinguishes pending layout from an empty body', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <Dialog native open>
            <Dialog.Content>
              <View />
            </Dialog.Content>
          </Dialog>
        </ThestralUIProvider>
      )
    })
    const host = () =>
      tree.root.find((node) => isNativeHost(node, 'PresentationContentView'))
    expect(host().props.open).toBe(true)
    expect(host().props.fitHeight).toBeUndefined()
    const viewport = host().find(
      (node) =>
        typeof node.type === 'string' &&
        typeof node.props.onContentSizeChange === 'function'
    )
    for (const height of [0, 148]) {
      await act(async () => viewport.props.onContentSizeChange(320, height))
      expect(host().props).toMatchObject({ open: true, fitHeight: height })
    }
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('an empty fitted dialog commits an explicit zero instead of waiting for missing content', async () => {
  const { SystemPresentation } =
    await import('@thestralui/ui/components/overlays/presentation/system-presentation.native')
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <SystemPresentation
            kind="dialog"
            open
            onOpenChange={() => {}}
            onDismiss={() => {}}
          >
            {null}
          </SystemPresentation>
        </ThestralUIProvider>
      )
    })
    const host = tree.root.find((node) => isNativeHost(node, 'PresentationContentView'))
    expect(host.props).toMatchObject({ open: true, fitHeight: 0 })
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('each presentation owner accepts one physical removal per window lifetime', async () => {
  const { SystemPresentation } =
    await import('@thestralui/ui/components/overlays/presentation/system-presentation.native')
  const removals: string[] = []
  const scene = (lowerOpen: boolean, upperOpen: boolean) => (
    <ThestralUIProvider config={config}>
      {['lower', 'upper'].map((name) => (
        <SystemPresentation
          key={name}
          kind="dialog"
          open={name === 'upper' ? upperOpen : lowerOpen}
          fitHeight={140}
          onOpenChange={() => {}}
          onDismiss={() => removals.push(name)}
        >
          <View testID={name} />
        </SystemPresentation>
      ))}
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(true, true))
    })
    const [lower, upper] = tree.root.findAll((node) =>
      isNativeHost(node, 'PresentationContentView')
    )
    const removed = { nativeEvent: { interactive: false } }
    await act(async () => tree.update(scene(false, true)))
    expect(lower.props.open).toBe(false)
    expect(upper.props.open).toBe(true)
    expect(removals).toEqual([])
    await act(async () => tree.update(scene(false, false)))
    await act(async () => upper.props.onRemoved(removed))
    await act(async () => lower.props.onRemoved(removed))
    await act(async () => lower.props.onRemoved(removed))
    expect(removals).toEqual(['upper', 'lower'])
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('a nested dialog list cannot disable scrolling to the parent action', async () => {
  let tree!: ReactTestRenderer
  const scene = (childOpen: boolean) => (
    <ThestralUIProvider config={config}>
      <Dialog native open>
        <Dialog.Content height="50%">
          <Dialog native open={childOpen}>
            <Dialog.Portal>
              <Dialog.Content>
                <ScrollView testID="fares">
                  <View height={1000} />
                </ScrollView>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog>
          <View height={1200} />
          <Dialog.Close testID="confirm" />
        </Dialog.Content>
      </Dialog>
    </ThestralUIProvider>
  )
  try {
    await act(async () => {
      tree = create(scene(false))
    })
    const parent = tree.root.findByType(ScrollView)
    expect(parent.findByProps({ testID: 'confirm' })).toBeDefined()
    await act(async () => tree.update(scene(true)))
    const scrolls = tree.root.findAllByType(ScrollView)
    expect(scrolls).toHaveLength(2)
    expect(scrolls[0]).toBe(parent)
    expect(scrolls[1].props.testID).toBe('fares')
  } finally {
    await act(async () => tree?.unmount())
  }
})
