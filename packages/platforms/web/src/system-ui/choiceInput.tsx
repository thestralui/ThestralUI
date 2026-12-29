'use client'

import { useLayoutEffect, useRef, useState } from 'react'

export type ChoiceInputProps = {
  type: 'checkbox' | 'radio'
  checked: boolean | 'indeterminate'
  control: HTMLElement | null
  activation: React.MutableRefObject<boolean>
  reset?: () => void
  name?: string
  form?: string
  required?: boolean
  disabled?: boolean
  value?: string
}

// The same event is cancelable by the form, its owner or a parent listener.
// Wait until the browser has restored its defaults before updating React state.
export function listenForReset(
  input: HTMLInputElement | HTMLSelectElement,
  reset: (event: Event) => void
) {
  const form = input.form
  if (!form) return
  let mounted = true
  const onReset = (event: Event) => {
    queueMicrotask(() => {
      if (mounted && !event.defaultPrevented && input.form === form) reset(event)
    })
  }
  form.addEventListener('reset', onReset)
  return () => {
    mounted = false
    form.removeEventListener('reset', onReset)
  }
}

export function ChoiceInput({
  checked,
  control,
  activation: activationRef,
  reset,
  ...props
}: ChoiceInputProps) {
  const ref = useRef<HTMLInputElement>(null)
  const previous = useRef(checked)
  const [initial] = useState(checked)
  const resetting = useRef(false)
  useLayoutEffect(() => {
    const input = ref.current!
    return listenForReset(input, () => {
      if (reset) {
        resetting.current = previous.current !== initial
        reset()
      } else {
        input.checked = checked === true
        input.indeterminate = checked === 'indeterminate'
      }
    })
  })

  // Put the browser's validation anchor over the visible control even when
  // the containing block is a distant ancestor or the form is portaled.
  useLayoutEffect(() => {
    const input = ref.current!
    if (!control?.getBoundingClientRect) return
    const position = () => {
      const rect = control.getBoundingClientRect()
      const box = input.getBoundingClientRect()
      // DOMRects include ancestor zoom. The anchor's CSS offsets and size do not.
      const zoom = input.currentCSSZoom || 1
      input.style.width = rect.width / zoom + 'px'
      input.style.height = rect.height / zoom + 'px'
      input.style.left =
        parseFloat(input.style.left) + (rect.left - box.left) / zoom + 'px'
      input.style.top = parseFloat(input.style.top) + (rect.top - box.top) / zoom + 'px'
    }
    position()
    const win = control.ownerDocument.defaultView
    const observer = win?.ResizeObserver && new win.ResizeObserver(position)
    observer?.observe(control)
    if (control.parentElement) observer?.observe(control.parentElement)
    win?.addEventListener('resize', position)
    return () => {
      observer?.disconnect()
      win?.removeEventListener('resize', position)
    }
  }, [control])

  useLayoutEffect(() => {
    const input = ref.current!
    input.indeterminate = checked === 'indeterminate'
    if (previous.current === checked) return
    previous.current = checked
    // Bypass React's tracker so its delegated change plugin sees user edits.
    const win = input.ownerDocument.defaultView
    if (!win) return
    const setChecked = Object.getOwnPropertyDescriptor(
      win.HTMLInputElement.prototype,
      'checked'
    )!.set!
    setChecked.call(input, checked === true)
    if (resetting.current) {
      resetting.current = false
      return
    }
    if (activationRef.current) {
      activationRef.current = false
      input.dispatchEvent(new win.Event('click', { bubbles: true }))
    }
    input.dispatchEvent(new win.Event('input', { bubbles: true }))
    input.dispatchEvent(new win.Event('change', { bubbles: true }))
  }, [checked, activationRef])

  return (
    <input
      {...props}
      ref={ref}
      aria-hidden
      tabIndex={-1}
      defaultChecked={initial === true}
      onFocus={() => control?.focus?.()}
      style={{
        position: 'absolute',
        pointerEvents: 'none',
        opacity: 0,
        margin: 0,
        top: 0,
        left: 0,
        boxSizing: 'border-box',
      }}
    />
  )
}
