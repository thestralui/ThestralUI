import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { ContextMenu } from '@thestralui/context-menu'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

test.each([{ open: true }, { defaultOpen: true }])(
  'a programmatic context menu measures the current trigger bounds %j',
  async (props) => {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const measure = vi.fn()
    let tree!: ReactTestRenderer
    let y = 230
    const trigger = {
      measureInWindow(done: (...size: number[]) => void) {
        done(40, y, 125, 48)
      },
    }
    try {
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={config}>
            <ContextMenu native={false} {...props}>
              <ContextMenu.Trigger testID="trigger">
                <View />
              </ContextMenu.Trigger>
            </ContextMenu>
          </ThestralUIProvider>,
          {
            createNodeMock: ({ props }) =>
              (props as { testID?: string }).testID === 'trigger' ? trigger : null,
          }
        )
      })
      const anchor = tree.root.findAll((n) => !!n.props.virtualRef)[0].props.virtualRef
        .current
      for (y of [230, 89]) {
        anchor.measureInWindow(measure)
        expect(measure).toHaveBeenLastCalledWith(40, y, 125, 48)
      }
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)

test('a context menu does not put an empty anchor next to the trigger', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <View testID="row">
            <ContextMenu native={false}>
              <ContextMenu.Trigger testID="only-trigger">
                <View />
              </ContextMenu.Trigger>
            </ContextMenu>
          </View>
        </ThestralUIProvider>
      )
    })
    const row = tree.root.find(
      (n) => typeof n.type === 'string' && n.props.testID === 'row'
    )
    const children = row.findAll(
      (node) => node !== row && typeof node.type === 'string',
      { deep: false }
    )
    expect(children.map((n) => n.props.testID)).toEqual(['only-trigger'])
  } finally {
    await act(async () => tree?.unmount())
  }
})
