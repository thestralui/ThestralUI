import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Collapsible } from '@thestralui/ui/components/data-display/collapsible/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('TalkBack expand and collapse actions change the content as well as the announced state', async () => {
  const onAccessibilityAction = vi.fn()
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <Collapsible>
            <Collapsible.Trigger
              testID="trigger"
              onAccessibilityAction={onAccessibilityAction}
            >
              Toggle
            </Collapsible.Trigger>
            <Collapsible.Content testID="content">Body</Collapsible.Content>
          </Collapsible>
        </ThestralUIProvider>
      )
    })
    const press = async (actionName: string) =>
      act(async () => {
        const trigger = tree.root.find(
          (node) => typeof node.type === 'string' && node.props.testID === 'trigger'
        )
        trigger.props.onAccessibilityAction({ nativeEvent: { actionName } })
      })
    await press('expand')
    expect(
      tree.root.findAll(
        (node) => typeof node.type === 'string' && node.props.testID === 'content'
      ).length
    ).toBeGreaterThan(0)
    await press('expand')
    expect(
      tree.root.findAll(
        (node) => typeof node.type === 'string' && node.props.testID === 'content'
      ).length
    ).toBeGreaterThan(0)
    await press('collapse')
    expect(
      tree.root.findAll(
        (node) => typeof node.type === 'string' && node.props.testID === 'content'
      )
    ).toHaveLength(0)
    expect(onAccessibilityAction).toHaveBeenCalledTimes(3)
  } finally {
    await act(async () => tree?.unmount())
  }
})
