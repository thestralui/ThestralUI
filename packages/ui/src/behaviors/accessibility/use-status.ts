import { createElement, useEffect, useState, type ReactNode } from 'react'
import { html } from '../../styling/html/html'

/** Mount the returned live region once. Use a delay of 200 ms for query counts. */
export function useStatus(text = '', delayMs = 0): ReactNode {
  const [spoken, setSpoken] = useState('')
  useEffect(() => {
    if (!delayMs) return
    const timer = setTimeout(() => setSpoken(text), delayMs)
    return () => clearTimeout(timer)
  }, [text, delayMs])
  return createElement(
    html.span,
    {
      role: 'status',
      'aria-atomic': true,
      style: {
        position: 'absolute',
        width: 1,
        height: 1,
        overflow: 'hidden',
        clipPath: 'inset(50%)',
      },
    },
    delayMs && text ? spoken : text
  )
}
