import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
import { createThestralUI, ThestralUIProvider, Text } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('drawn context menu refers to the current native trigger identifier', () => {
  const scene = (id: string) => (
    <ThestralUIProvider config={config}>
      <ContextMenu native={false} open>
        <ContextMenu.Trigger id={id} testID="anchor">
          <Text>More</Text>
        </ContextMenu.Trigger>
        <ContextMenu.Content testID="actions">
          <ContextMenu.Item key="edit" textValue="Edit">
            <Text>Edit</Text>
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu>
    </ThestralUIProvider>
  )
  const page = render(scene('actual'))
  const assertConnected = (id: string) => {
    const anchor = page.getByTestId('anchor', { includeHiddenElements: true }).props
    const actions = page.getByTestId('actions', { includeHiddenElements: true }).props
    expect(anchor.nativeID ?? anchor.id).toBe(id)
    expect(actions.accessibilityLabelledBy ?? actions['aria-labelledby']).toBe(id)
  }
  assertConnected('actual')
  page.rerender(scene('updated'))
  assertConnected('updated')
})
