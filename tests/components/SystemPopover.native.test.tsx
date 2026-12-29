import { isNativeHost } from './nativeRendererHost'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, View, createThestralUI } from 'thestralui/styling'
import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { Popover } from '@thestralui/ui/components/overlays/popover/popover.parts'
import type { SystemPresentationProps } from '@thestralui/ui/components/overlays/presentation/system-presentation'

vi.mock('@thestralui/ui/components/overlays/presentation/system-presentation', () => ({
  hasSystemPresentation: () => true,
  SystemPresentation: (props: SystemPresentationProps) =>
    createElement('PresentationContentView', props, props.children),
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('a native popover presents one child at its external anchor and releases it after physical dismissal', async () => {
  const request = vi.fn()
  const element = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <Popover native anchorID="venue-save" open={open} onOpenChange={request}>
        <Popover.Content>
          <View testID="save-options" />
        </Popover.Content>
      </Popover>
    </ThestralUIProvider>
  )
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(element(true))
    })
    const host = () =>
      tree.root.find((node) => isNativeHost(node, 'PresentationContentView'))
    const items = () =>
      tree.root.findAll(
        (node) => typeof node.type === 'string' && node.props.testID === 'save-options'
      )
    expect(host().props).toMatchObject({
      kind: 'popover',
      open: true,
      anchorID: 'venue-save',
      dismissible: true,
    })
    expect(items()).toHaveLength(1)
    await act(async () => {
      host().props.onOpenChange(false)
    })
    expect(request).toHaveBeenCalledWith(false, 'press')
    await act(async () => {
      tree.update(element(false))
    })
    expect(items()).toHaveLength(1)
    await act(async () => {
      host().props.onDismiss()
    })
    expect(items()).toHaveLength(0)
    await act(async () => {
      tree.update(element(true))
    })
    expect(items()).toHaveLength(1)
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('the native presentation receives the popover content name', async () => {
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <Popover native open anchorID="more">
            <Popover.Content aria-label="Trip actions">
              <View />
            </Popover.Content>
          </Popover>
        </ThestralUIProvider>
      )
    })
    const host = tree.root.find((node) => isNativeHost(node, 'PresentationContentView'))
    expect(host.props.label).toBe('Trip actions')
  } finally {
    await act(async () => tree?.unmount())
  }
})
