import { renderHook } from '@testing-library/react'
import { usePrevious } from '@thestralui/use-previous'
import { expect, test } from 'vitest'

test('repeated NaN and signed zero keep the previous distinct value', () => {
  const { result, rerender, unmount } = renderHook(
    (value: number) => usePrevious(value),
    {
      initialProps: 4,
    }
  )
  rerender(Number.NaN)
  expect(result.current).toBe(4)
  rerender(Number.NaN)
  expect(result.current).toBe(4)
  rerender(-0)
  expect(result.current).toBeNaN()
  rerender(0)
  expect(result.current).toBeNaN()
  rerender(7)
  expect(result.current).toBe(-0)
  rerender(7)
  expect(result.current).toBe(-0)
  unmount()
})
