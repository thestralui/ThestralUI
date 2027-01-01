import { useCallback, useLayoutEffect, useRef } from 'react'
import { registerSystemEditor } from '../../../runtime/ports/text-input'
import type { TextInputInstance } from '../../../styling/types/native'

type NativeEditor = {
  focus(binding: string): void
  blur(binding: string): void
  setSelection(binding: string, start: number, end: number): void
  getNativeRef: TextInputInstance['getNativeRef']
}

export function useEditorDismissal(binding: string) {
  const field = useRef<NativeEditor>(null)
  const editor = useRef<ReturnType<typeof registerSystemEditor>>(undefined)
  const blur = useCallback(() => {
    editor.current?.onBlur()
    field.current?.blur(binding)
  }, [binding])

  useLayoutEffect(() => {
    const host = field.current?.getNativeRef?.()
    if (!host) return
    const registration = registerSystemEditor(host, blur)
    editor.current = registration
    return () => {
      registration.unregister()
      editor.current = undefined
    }
  }, [blur])

  return {
    field,
    blur,
    onFocus: () => editor.current?.onFocus(),
    onBlur: () => editor.current?.onBlur(),
  }
}
