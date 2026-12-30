import { Adapt, AdaptParent } from '@thestralui/ui/components/overlays/adapt/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI } from 'thestralui/styling'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect } from 'vitest'
createThestralUI(getDefaultThestralUIConfig('native'))
test('only the first matching Adapt container owns the contents', async () => {
  const scene = (first: boolean, second: boolean) => (
    <AdaptParent scope="format">
      <Adapt when={first}>
        <>first</>
      </Adapt>
      <Adapt when={second}>
        <>second</>
      </Adapt>
    </AdaptParent>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(false, true))
    })
    expect(tree.toJSON()).toBe('second')
    await act(async () => tree.update(scene(true, true)))
    expect(tree.toJSON()).toBe('first')
    await act(async () => tree.update(scene(true, false)))
    expect(tree.toJSON()).toBe('first')
    await act(async () => tree.update(scene(false, false)))
    expect(tree.toJSON()).toBe(null)
  } finally {
    await act(async () => tree?.unmount())
  }
})
