import { AnimatePresence } from '@thestralui/animate-presence'
import { useEffect, useRef, useState } from 'react'
import { Square, XStack, YStack, type SquareProps } from 'thestralui'
import { Button } from '../components/Button'

type Notice = Parameters<NonNullable<SquareProps['onTransition']>>[0]
declare global {
  interface Window {
    __onTransitionEvents: Record<string, (Notice & { t: number })[]>
    __resetOnTransition: (id?: string) => void
  }
}

function observe(id: string, notice: Notice) {
  if (typeof window === 'undefined') return
  window.__onTransitionEvents ??= {}
  ;(window.__onTransitionEvents[id] ??= []).push({ ...notice, t: performance.now() })
}

export function OnTransitionCase() {
  const [visible, show] = useState(false)
  const [small, shrink] = useState(false)
  const [zoom, setZoom] = useState(1)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    window.__resetOnTransition = (id) => {
      if (id) window.__onTransitionEvents[id] = []
      else window.__onTransitionEvents = {}
    }
    window.__onTransitionEvents ??= {}
    return () => clearTimeout(timer.current)
  }, [])
  return (
    <YStack gap="3" padding="3">
      <XStack alignItems="center" gap="3" minHeight={70}>
        <Button testID="enterexit-toggle" onPress={() => show((v) => !v)}>
          Mount sample
        </Button>
        <AnimatePresence>
          {visible && (
            <Square
              key="presence"
              testID="enterexit-box"
              size={54}
              bg="blue-600"
              opacity="1 enter:0 exit:0"
              scale="enter:0.8 exit:0.8"
              transition="300ms"
              onTransition={(notice) => observe('enterexit', notice)}
            />
          )}
        </AnimatePresence>
      </XStack>
      <XStack alignItems="center" gap="3" minHeight={70}>
        <Button testID="update-toggle" onPress={() => shrink((v) => !v)}>
          Change size and alpha
        </Button>
        <Square
          testID="update-box"
          transition="300ms"
          bg="green-600"
          size={54}
          scale={small ? 0.8 : 1}
          opacity={small ? 0.5 : 1}
          onTransition={(notice) => observe('update', notice)}
        />
      </XStack>
      <XStack alignItems="center" gap="3" minHeight={70}>
        <Button
          testID="interrupt-trigger"
          onPress={() => {
            clearTimeout(timer.current)
            setZoom(0.7)
            timer.current = setTimeout(() => setZoom(1), 80)
          }}
        >
          Interrupt a scale change
        </Button>
        <Square
          testID="interrupt-box"
          size={54}
          bg="red-600"
          scale={zoom}
          transition="500ms"
          onTransition={(notice) => observe('interrupt', notice)}
        />
      </XStack>
    </YStack>
  )
}
