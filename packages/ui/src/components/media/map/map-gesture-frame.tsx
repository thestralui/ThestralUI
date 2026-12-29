import { captureDrag } from '../../../runtime/ports/drag'
import { View } from '../../../styling/types/native-view'
import { html } from '../../../styling/html/html'
import { useRef, type ReactNode } from 'react'

type Props = {
  label: string
  pan: (dx: number, dy: number) => void
  zoom: (step: number) => void
}

export function MapGestureFrame({ label, pan, zoom }: Props) {
  const position = useRef<{ x: number; y: number } | null>(null)
  return (
    <View
      aria-label={label}
      role="group"
      tabIndex={0}
      position="absolute"
      inset={0}
      cursor="grab"
      touchAction="none"
      onPointerDown={(event) => {
        if (event.button !== 0) return
        position.current = { x: event.clientX, y: event.clientY }
        captureDrag(event.currentTarget, event.pointerId, true)
      }}
      onLostPointerCapture={() => {
        position.current = null
      }}
      onPointerMove={(event) => {
        if (!position.current) return
        pan(position.current.x - event.clientX, position.current.y - event.clientY)
        position.current = { x: event.clientX, y: event.clientY }
      }}
      onDoubleClick={() => zoom(1)}
      onKeyDown={(event) => {
        const delta: Record<string, [number, number]> = {
          ArrowLeft: [-64, 0],
          ArrowRight: [64, 0],
          ArrowUp: [0, -64],
          ArrowDown: [0, 64],
        }
        if (event.key in delta) pan(...delta[event.key]!)
        else if (event.key === '+' || event.key === '=') zoom(1)
        else if (event.key === '-') zoom(-1)
        else return
        event.preventDefault()
      }}
    />
  )
}

export function MapCredit({ children, href }: { children: ReactNode; href: string }) {
  return (
    <html.a
      href={href}
      target="_blank"
      rel="noreferrer"
      style={{ maxWidth: '100%', overflowWrap: 'anywhere' }}
    >
      {children}
    </html.a>
  )
}
