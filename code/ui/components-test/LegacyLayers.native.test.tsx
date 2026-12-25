import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
vi.hoisted(() => vi.stubEnv('THESTRALUI_STACK_Z_INDEX_GLOBAL', '1'))
import { useStackedZIndex } from '../z-index-stack/src/useStackedZIndex'
test('legacy automatic, global and offset layers each reserve their rendered priority', async () => {
  const levels: number[] = []
  function Layer({ index }: { index: number }) {
    levels[index] = useStackedZIndex({
      stackZIndex: ([true, true, 'global', 2, true] as const)[index],
    })
    return null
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
    expect(levels).toEqual([1, 2, 3, 6, 7])
  } finally {
    await act(async () => tree?.unmount())
  }
})
