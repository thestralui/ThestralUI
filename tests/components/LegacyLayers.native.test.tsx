import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
vi.hoisted(() => vi.stubEnv('THESTRALUI_STACK_Z_INDEX_GLOBAL', '1'))
import { useStackedZIndex } from '@thestralui/ui/behaviors/layering/z-index/useStackedZIndex'
test('legacy automatic, global and offset layers each reserve their rendered priority', async () => {
  function Layer({ index }: { index: number }) {
    const level = useStackedZIndex({
      stackZIndex: ([true, true, 'global', 2, true] as const)[index],
    })
    return String(level)
  }
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <>
          {[0, 1, 2, 3, 4].map((index) => (
            <Layer key={index} index={index} />
          ))}
        </>
      )
    })
    expect(tree.toJSON()).toEqual(['1', '2', '3', '6', '7'])
  } finally {
    await act(async () => tree?.unmount())
  }
})
