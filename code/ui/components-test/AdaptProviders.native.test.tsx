import { Adapt, AdaptParent, AdaptPortalContents } from '@thestralui/adapt'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, MessageProvider, useMessages } from '@thestralui/core'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect } from 'vitest'
createThestralUI(getDefaultThestralUIConfig('native'))
test('a nested message provider reaches the destination even without native teleport', async () => {
  function Label() {
    return <>{useMessages()['sheet.close']}</>
  }
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <AdaptParent scope="messages">
          <Adapt when>
            <Adapt.Contents />
          </Adapt>
          <MessageProvider messages={{ 'sheet.close': 'Cerrar' }}>
            <AdaptPortalContents>
              <Label />
            </AdaptPortalContents>
          </MessageProvider>
        </AdaptParent>
      )
    })
    expect(tree.toJSON()).toBe('Cerrar')
  } finally {
    await act(async () => tree?.unmount())
  }
})
