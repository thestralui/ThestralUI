import {
  Adapt,
  AdaptParent,
  AdaptPortalContents,
  useAdaptTargetScope,
} from '@thestralui/ui/components/overlays/adapt/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI } from 'thestralui/styling'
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

test('a plain render callback releases closed content without a transition driver', async () => {
  const { useAdaptContext } =
    await import('@thestralui/ui/components/overlays/adapt/index')
  function Status() {
    return <>{useAdaptContext().targetFullyHidden ? 'hidden' : 'live'}</>
  }
  const scene = (open: boolean) => (
    <AdaptParent scope="plain" open={open}>
      <Adapt when>{() => <Status />}</Adapt>
    </AdaptParent>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(true))
    })
    expect(tree.toJSON()).toBe('live')
    await act(async () => tree.update(scene(false)))
    expect(tree.toJSON()).toBe('hidden')
  } finally {
    await act(async () => tree?.unmount())
  }
})
