import { expect, test } from 'vitest'
import { FlatList } from '../../../react-native-compat/FlatList'

test('FlatList keeps only the last matching renderer on each instance', () => {
  const renderItem = () => null
  const list = () => new FlatList({ data: [], renderItem })
  const first = list()
  const second = list()
  const renderer = (extra: unknown, columns = 1, item = renderItem) =>
    first._memoizedRenderer(undefined, item, null, columns, extra)
  const data = {}
  const original = renderer(data)
  expect(renderer(data)).toBe(original)
  expect(second._memoizedRenderer(undefined, renderItem, null, 1, data)).not.toBe(
    original
  )
  expect(renderer({})).not.toBe(original)
  expect(renderer(data)).not.toBe(original)
  expect(renderer(NaN)).toBe(renderer(NaN))
  expect(renderer(-0)).toBe(renderer(0))
  expect(renderer(data)).not.toBe(renderer(data, 2))
  expect(renderer(data)).not.toBe(renderer(data, 1, () => null))
})
