import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, View, createThestralUI } from '@thestralui/core'
import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { Popover } from '../thestralui/src/components/Popover'
import type { SystemPresentationProps } from '../sheet/src/system-presentation'

vi.mock('@thestralui/popover', () => import('../popover/src/Popover'))
vi.mock('@thestralui/sheet/system-presentation', () => ({
  hasSystemPresentation: () => true,
  SystemPresentation: (props: SystemPresentationProps) =>
    createElement('SystemContent', { kind: props.kind }, props.children),
}))

test('the styled Popover leaves the platform surface visible behind its content', async () => {
  let tree: ReturnType<typeof create>
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={createThestralUI(getDefaultThestralUIConfig('native'))}>
        <Popover native open anchorID="bookmark">
          <Popover.Content testID="choices">
            <View testID="choice" />
          </Popover.Content>
        </Popover>
      </ThestralUIProvider>
    )
  })
  try {
    const content = tree!.root.findAll(
      (node) => typeof node.type === 'string' && node.props.testID === 'choices'
    )
    expect(content).toHaveLength(1)
    const style = Object.assign({}, ...[content[0].props.style].flat(Infinity))
    expect(style?.backgroundColor).toBeUndefined()
    expect(style?.padding).toBeUndefined()
    expect(
      tree!.root.findAll(
        (node) => typeof node.type === 'string' && node.props.testID === 'choice'
      )
    ).toHaveLength(1)
  } finally {
    await act(async () => tree!.unmount())
  }
})
