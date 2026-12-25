import { Adapt } from '@thestralui/adapt'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI, View } from '@thestralui/core'
import { Dialog } from '../dialog/src/Dialog'
import { Popover } from '../popover/src/Popover'
import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'
import type { SystemPresentationProps } from '../sheet/src/system-presentation'
vi.mock('@thestralui/sheet/system-presentation', () => ({
  hasSystemPresentation: () => true,
  SystemPresentation: (props: SystemPresentationProps) =>
    createElement('PresentationContentView', props, props.children),
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test.each(['dialog', 'popover'])(
  'an adapted native %s presents its body only in the target',
  async (kind) => {
    const adapt = (
      <Adapt when>
        <View testID="target">
          <Adapt.Contents />
        </View>
      </Adapt>
    )
    const body = <View testID="item" />
    const scene =
      kind === 'dialog' ? (
        <Dialog native open>
          {adapt}
          <Dialog.Content>{body}</Dialog.Content>
        </Dialog>
      ) : (
        <Popover native open>
          {adapt}
          <Popover.Content>{body}</Popover.Content>
        </Popover>
      )
    let tree!: ReactTestRenderer
    try {
      await act(async () => {
        tree = create(<ThestralUIProvider config={config}>{scene}</ThestralUIProvider>)
      })
      expect(
        tree.root.findAll((node) => String(node.type) === 'PresentationContentView')
      ).toHaveLength(0)
      expect(
        tree.root.findByProps({ testID: 'target' }).findAllByProps({ testID: 'item' })
          .length
      ).toBeGreaterThan(0)
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)
