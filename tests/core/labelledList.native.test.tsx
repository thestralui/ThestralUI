import { createContext } from 'react'
import { test, expect } from 'vitest'
import { createOptimizedView } from '../../packages/platforms/native/src/rendering/optimized-view'
test('Android resolves each whitespace-separated aria-labelledby ID and keeps legacy comma lists', () => {
  const props: Record<string, unknown> = {
    'aria-labelledby': '  heading  amount, help  ',
  }
  createOptimizedView(null, props, { TextAncestor: createContext(false) }, false)
  expect(props.accessibilityLabelledBy).toEqual(['heading', 'amount', 'help'])
})
