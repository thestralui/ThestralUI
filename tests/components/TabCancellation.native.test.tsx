import './configure'
import { renderHook } from '@testing-library/react-native'
import { useTab } from '@thestralui/ui/components/navigation/tabs/tabs.headless'
import { expect, test, vi } from 'vitest'

test.each([
  { nativeEvent: {}, defaultPrevented: true },
  { nativeEvent: {}, isDefaultPrevented: () => true },
  { nativeEvent: {}, isCanceled: true },
])('a canceled headless tab press leaves the next press available (%o)', (event) => {
  const onChange = vi.fn()
  const { result } = renderHook(() =>
    useTab({ baseId: 'g', value: 'two', selectedValue: 'one', onChange })
  )
  result.current.tabProps.onPress(event)
  expect(onChange).not.toHaveBeenCalled()
  result.current.tabProps.onPress({ nativeEvent: {} })
  expect(onChange).toHaveBeenCalledExactlyOnceWith('two')
})
