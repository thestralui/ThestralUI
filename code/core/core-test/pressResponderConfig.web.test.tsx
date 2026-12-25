import { renderHook } from '@testing-library/react'
import { expect, test } from 'vitest'
import { usePressEvents } from '../react-native-use-pressable/src'

test('omitting the optional press configuration is safe on the first contact', () => {
  const { result } = renderHook(() => usePressEvents(null))
  expect(result.current.onStartShouldSetResponder({})).toBe(true)
})
