import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { ContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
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
test.each([false, true])(
  'a touch anchor follows its native trigger after rotation (nested touch: %s)',
  async (nested) => {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    let left = 50
    const target = {
      measure: (
        report: (
          x: number,
          y: number,
          w: number,
          h: number,
          pageX: number,
          pageY: number
        ) => void
      ) => report(0, 0, 90, 42, left, 80),
      measureInWindow: (report: (x: number, y: number, w: number, h: number) => void) =>
        report(left, 80, 90, 42),
    }
    const measure = vi.fn()
    let tree!: ReactTestRenderer
    try {
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={config}>
            <ContextMenu native={false}>
              <ContextMenu.Trigger testID="rotate">
                <View />
              </ContextMenu.Trigger>
            </ContextMenu>
          </ThestralUIProvider>,
          {
            createNodeMock: ({ props }) =>
              (props as { testID?: string }).testID === 'rotate' ? target : null,
          }
        )
      })
      const trigger = tree.root
        .findAll((n) => n.props.testID === 'rotate' && n.props.onLongPress)
        .at(-1)!
      await act(async () =>
        trigger.props.onLongPress({
          target: nested ? {} : target,
          currentTarget: target,
          nativeEvent: {
            pageX: 61,
            pageY: 94,
            locationX: nested ? 3 : 11,
            locationY: nested ? 4 : 14,
          },
          preventDefault() {},
        })
      )
      const anchor = tree.root.findAll((n) => !!n.props.virtualRef)[0].props.virtualRef
        .current
      anchor.measureInWindow(measure)
      expect(measure).toHaveBeenLastCalledWith(61, 94, 0, 0)
      left = 110
      anchor.measureInWindow(measure)
      expect(measure).toHaveBeenLastCalledWith(121, 94, 0, 0)
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)

test('a drawn context menu reports the impending long-press opening first', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const changes: string[] = []
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <ContextMenu
            native={false}
            onOpenWillChange={(open) => changes.push('will' + open)}
            onOpenChange={(open) => changes.push('did' + open)}
          >
            <ContextMenu.Trigger testID="open">
              <View />
            </ContextMenu.Trigger>
          </ContextMenu>
        </ThestralUIProvider>
      )
    })
    const trigger = tree.root
      .findAll((n) => n.props.testID === 'open' && n.props.onLongPress)
      .at(-1)!
    await act(async () =>
      trigger.props.onLongPress({
        nativeEvent: { pageX: 20, pageY: 10 },
        preventDefault() {},
      })
    )
    expect(changes).toEqual(['willtrue', 'didtrue'])
  } finally {
    await act(async () => tree?.unmount())
  }
})
