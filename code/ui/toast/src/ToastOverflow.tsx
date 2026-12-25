import { useLayoutEffect, useRef, type ReactNode } from 'react'

export type ToastOverflowProps = {
  children: ReactNode
  height: number
  available: number
  bottom: boolean
}

export function ToastOverflow({
  children,
  height,
  available,
  bottom,
}: ToastOverflowProps) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (bottom && ref.current) ref.current.scrollTop = ref.current.scrollHeight
  }, [bottom, height])
  return (
    <div ref={ref} style={{ overflowY: 'auto', maxHeight: available }}>
      <div style={{ position: 'relative', height }}>{children}</div>
    </div>
  )
}
