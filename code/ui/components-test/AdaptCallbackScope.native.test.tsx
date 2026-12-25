import {
  Adapt,
  AdaptParent,
  AdaptPortalContents,
  useAdaptTargetScope,
} from '@thestralui/adapt'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI } from '@thestralui/core'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect } from 'vitest'
createThestralUI(getDefaultThestralUIConfig('native'))
test('sheets in render-callback contents do not register as the adapting target', async () => {
  function Body() {
    return <>{useAdaptTargetScope() ?? 'independent'}</>
  }
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <AdaptParent scope="panel">
          <Adapt when>{(contents) => <>{contents}</>}</Adapt>
          <AdaptPortalContents>
            <Body />
          </AdaptPortalContents>
        </AdaptParent>
      )
    })
    expect(tree.toJSON()).toBe('independent')
  } finally {
    await act(async () => tree?.unmount())
  }
})
