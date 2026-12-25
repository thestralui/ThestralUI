'use client'

import { composeRefs } from '@thestralui/compose-refs'
import { useEvent } from '@thestralui/web'
import React from 'react'

import { registerFocusable } from './registerFocusable'

type FocusableProps = {
  id?: string
  onChangeText?: (val: string) => void
  value?: string
  defaultValue?: string
}

export function useFocusable({
  isInput,
  props,
  ref,
}: {
  isInput?: boolean
  props: FocusableProps
  ref?: React.Ref<any>
}) {
  const { id, onChangeText, value, defaultValue } = props
  const binding = React.useRef({ id, text: defaultValue ?? '' })
  React.useLayoutEffect(() => {
    if (binding.current.id !== id) binding.current = { id, text: defaultValue ?? '' }
  }, [id, defaultValue])
  const controlled = React.useRef(value)
  React.useLayoutEffect(() => {
    controlled.current = value
  }, [value])
  const unregisterFocusable = React.useRef<() => void | undefined>(undefined)

  const focusAndSelect = React.useCallback((input: any) => {
    if (typeof input.focusAndSelect === 'function') return input.focusAndSelect()
    input.focus()
    input.setSelection?.(0, (controlled.current ?? binding.current.text).length)
  }, [])

  const inputRef = React.useCallback(
    (input: any) => {
      unregisterFocusable.current?.()
      unregisterFocusable.current = undefined
      if (!id || !input) return

      unregisterFocusable.current = registerFocusable(id, {
        focus: () => input.focus(),
        ...(isInput && {
          focusAndSelect: () => focusAndSelect(input),
        }),
      })
    },
    [id, isInput, focusAndSelect]
  )

  const handleChangeText = useEvent((value: string) => {
    if (controlled.current === undefined) binding.current.text = value
    onChangeText?.(value)
  })

  React.useEffect(() => {
    return () => {
      unregisterFocusable.current?.()
    }
  }, [])

  return {
    ref: React.useMemo(() => composeRefs(ref, inputRef), [ref, inputRef]),
    onChangeText: handleChangeText,
  }
}
