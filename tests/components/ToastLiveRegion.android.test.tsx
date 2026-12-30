import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Toast, toast } from '@thestralui/ui/components/overlays/toast/index'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('adjacent toast actions reserve their Android targets inside the row', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config}>
          <Toast duration={Infinity} reducedMotion>
            <Toast.Item index={0} toast={{ id: 'notice', title: 'Save' }}>
              <Toast.Action testID="retry" onPress={() => {}}>
                <Toast.Title>Retry</Toast.Title>
              </Toast.Action>
              <Toast.Close testID="close" />
            </Toast.Item>
          </Toast>
        </ThestralUIProvider>
      )
    })
    for (const id of ['retry', 'close']) {
      const { style, hitSlop } = tree.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === id
      ).props
      expect(style.minHeight).toBeGreaterThanOrEqual(48)
      expect(style.minWidth).toBeGreaterThanOrEqual(48)
      expect(hitSlop?.right ?? 0).toBe(0)
      expect(hitSlop?.left ?? 0).toBe(0)
    }
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('Android delivers the severity of in-app toast updates to the host view', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Toast toasterId="android" duration={Infinity}>
          <Toast.Viewport testID="viewport" portalToRoot={false}>
            <Toast.List />
          </Toast.Viewport>
        </Toast>
      </ThestralUIProvider>
    )
  })
  try {
    for (const [type, live] of [
      ['info', 'polite'],
      ['error', 'assertive'],
    ] as const) {
      await act(async () => {
        toast[type](type, { id: 'update', toasterId: 'android' })
      })
      const viewport = tree.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'viewport'
      )
      expect(viewport.props.accessible).toBe(false)
      expect(viewport.props.accessibilityLabel).toBeUndefined()
      expect(viewport.props.onStartShouldSetResponder).toBeUndefined()
      const hosts = tree.root.findAll(
        (node) =>
          typeof node.type === 'string' && node.props.accessibilityLiveRegion === live
      )
      expect(
        hosts.some(
          (host) => host.findAll((node) => node.props.children === type).length > 0
        )
      ).toBe(true)
    }
  } finally {
    await act(async () => tree.unmount())
    toast.dismiss('update')
  }
})
