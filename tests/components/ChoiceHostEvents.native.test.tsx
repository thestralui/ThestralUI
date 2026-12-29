import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect, vi } from 'vitest'
import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { render, renderHook, act } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a system checkbox reports focus and blur and forwards host accessibility details', () => {
  const onFocus = vi.fn(),
    onBlur = vi.fn()
  const page = mount(
    <Checkbox
      native
      required
      accessibilityHint="Pick a plan"
      accessibilityState={{ busy: true }}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  )
  const host = page.UNSAFE_root.findByType('SystemInputView' as never)
  expect(host.props.onFocus).toBe(onFocus)
  expect(host.props.onBlur).toBe(onBlur)
  expect(host.props.accessibilityHint).toBe('Pick a plan')
  expect(host.props.accessibilityState.busy).toBe(true)
  expect(host.props['aria-required']).toBe(true)
})

import {
  useCheckbox,
  type CheckedState,
} from '@thestralui/ui/components/forms/checkbox/checkbox.headless'
import { useState } from 'react'

test('headless checkbox notifies once per accepted press including the mixed transition', () => {
  const change = vi.fn()
  const { result } = renderHook(() => {
    const state = useState<CheckedState>('indeterminate')
    return useCheckbox({ onCheckedChange: change }, state, undefined)
  })
  const press = () => result.current.checkboxProps.onPress?.({} as never)
  act(press)
  act(press)
  expect(change.mock.calls).toEqual([[true], [false]])
})

test('a headless checkbox calls only the latest press handler after a rerender', () => {
  const original = vi.fn()
  const current = vi.fn()
  const { result, rerender } = renderHook(
    (onPress: () => void) =>
      useCheckbox({ onPress }, useState<CheckedState>(false), undefined),
    { initialProps: original }
  )
  rerender(current)
  act(() => result.current.checkboxProps.onPress?.({} as never))
  expect(current).toHaveBeenCalledOnce()
  expect(original).not.toHaveBeenCalled()
})
