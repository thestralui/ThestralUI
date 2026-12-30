import {
  Adapt,
  AdaptParent,
  AdaptPortalContents,
} from '@thestralui/ui/components/overlays/adapt/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, MessageProvider, useMessages } from 'thestralui/styling'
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
