import * as scroll from '@thestralui/ui/behaviors/layering/RemoveScroll'
import { expect, test } from 'vitest'

test('native RemoveScroll exposes the declared public surface and preserves children', () => {
  expect(Object.keys(scroll).filter((key) => key !== 'default')).toEqual(['RemoveScroll'])
  expect(scroll.RemoveScroll({ enabled: true, children: 'panel' })).toBe('panel')
})
