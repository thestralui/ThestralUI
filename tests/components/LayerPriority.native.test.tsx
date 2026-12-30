import {
  StackZIndexRoot,
  StackZIndexContext,
  useStackedZIndex,
  type StackZIndexProp,
} from 'thestralui/unstyled'
import type { PortalProps } from 'thestralui/unstyled'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, test, expect, vi } from 'vitest'
import type { ReactNode } from 'react'
const { getStackedZIndexProps } = await vi.importActual<{
  getStackedZIndexProps: (props: PortalProps) => Parameters<typeof useStackedZIndex>[0]
}>('../../packages/ui/dist/esm/behaviors/layering/portal/helpers.native.js')
let tree: ReactTestRenderer | undefined
const levels = new Map<string, number>()
function Layer({
  id,
  offset = true,
  fixed,
  open,
}: {
  id: string
  offset?: StackZIndexProp
  fixed?: number
  open?: boolean
}) {
  levels.set(
    id,
    useStackedZIndex(getStackedZIndexProps({ stackZIndex: offset, zIndex: fixed, open }))
  )
  return null
}
async function mount(children: ReactNode) {
  const screen = <StackZIndexRoot>{children}</StackZIndexRoot>
  await act(async () => {
    if (tree) tree.update(screen)
    else tree = create(screen)
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  levels.clear()
})
test('a low fixed row never pulls the next automatic layer below its depth band', async () => {
  await mount(
    <>
      <Layer id="a" fixed={7} />
      <Layer id="b" />
    </>
  )
  expect(levels.get('b')).toBeGreaterThan(5000)
})
test('pins retain numeric offsets and zero-valued ancestors', async () => {
  await mount(
    <>
      <StackZIndexContext zIndex={6000}>
        <Layer id="pinned" offset={8} />
      </StackZIndexContext>
      <StackZIndexContext zIndex={0}>
        <Layer id="zero" />
      </StackZIndexContext>
    </>
  )
  expect(levels.get('pinned')).toBe(6009)
  expect(levels.get('zero')).toBe(1)
})
test('a keyed replacement receives a fresh registration after cleanup', async () => {
  await mount(<Layer key="a" id="a" fixed={9000} />)
  await mount(<Layer key="b" id="b" />)
  expect(levels.get('b')).toBe(5001)
})
test('zero offsets are registered and global layers escape pinned ancestors', async () => {
  await mount(
    <>
      <Layer id="a" offset={0} />
      <Layer id="b" />
      <StackZIndexContext zIndex={9000}>
        <Layer id="c" offset="global" />
      </StackZIndexContext>
    </>
  )
  expect([...levels.values()]).toEqual([5001, 5002, 1])
})
test('a retained portal takes a fresh rank on reopening', async () => {
  const scene = (a: boolean, b: boolean) => (
    <>
      <Layer id="a" open={a} />
      <Layer id="b" open={b} />
    </>
  )
  await mount(scene(true, false))
  await mount(scene(false, true))
  await mount(scene(true, true))
  expect(levels.get('a')!).toBeGreaterThan(levels.get('b')!)
})
