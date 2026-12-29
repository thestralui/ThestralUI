'use client'

import * as React from 'react'
import { useEvent } from '@thestralui/ui/runtime/event/index'
import type { Delay, FloatingInteractionContext } from './types'

type DelayGroupContextValue = {
  currentId: string | null | undefined
  setCurrentId: (id: string | null | undefined) => void
  isGrouped?: boolean
  releaseId?: (id: string) => void
  delay: Delay
  timeoutMs: number
  initialDelay: Delay
}

const DelayGroupContext = React.createContext<DelayGroupContextValue>({
  currentId: null,
  isGrouped: false,
  setCurrentId: () => {},
  delay: 0,
  timeoutMs: 0,
  initialDelay: 0,
})

export function useDelayGroupContext() {
  return React.useContext(DelayGroupContext)
}

// provider for coordinated tooltip delay.
// when one tooltip is already open (currentId is set), subsequent tooltips
// in the group open instantly instead of with the configured delay.
export function FloatingDelayGroup({
  children,
  delay,
  timeoutMs = 0,
}: {
  children: React.ReactNode
  delay: Delay
  timeoutMs?: number
}) {
  const [currentId, setCurrentIdRaw] = React.useState<string | null | undefined>(null)
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  const setCurrentId = React.useCallback(
    (id: string | null | undefined) => {
      clearTimeout(timeoutRef.current)
      if (id == null && timeoutMs > 0) {
        // delay clearing so moving between tooltips stays instant
        timeoutRef.current = setTimeout(() => {
          setCurrentIdRaw(null)
        }, timeoutMs)
      } else {
        setCurrentIdRaw(id)
      }
    },
    [timeoutMs]
  )

  React.useEffect(() => {
    return () => clearTimeout(timeoutRef.current)
  }, [])

  // A departing member must not clear a successor selected in the same commit.
  const releaseId = React.useCallback((id: string) => {
    setCurrentIdRaw((current) => (current === id ? null : current))
  }, [])

  const value = React.useMemo(
    () => ({
      currentId,
      isGrouped: true,
      releaseId,
      setCurrentId,
      delay,
      timeoutMs,
      initialDelay: delay,
    }),
    [currentId, releaseId, setCurrentId, delay, timeoutMs]
  )

  return React.createElement(DelayGroupContext.Provider, { value }, children)
}

// registers a tooltip with the delay group.
// returns coordinated delay: instant open when another tooltip in the group is showing.
export function useDelayGroup(
  context: FloatingInteractionContext,
  options: { id?: string } = {}
): { delay: Delay; currentId: string | null | undefined } {
  const { id } = options
  const groupContext = React.useContext(DelayGroupContext)

  const { open } = context
  const onOpenChange = useEvent(context.onOpenChange)
  const previousId = React.useRef(id)
  const wasOpen = React.useRef(false)
  const { currentId, releaseId, setCurrentId } = groupContext
  React.useEffect(() => {
    if (id == null || !releaseId) return
    return () => releaseId(id)
  }, [id, releaseId])

  React.useEffect(() => {
    const previous = previousId.current
    const opening = process.env.THESTRALUI_TARGET === 'web' && open && !wasOpen.current
    wasOpen.current = open
    previousId.current = id
    if (id == null) return
    if (!open) {
      if (currentId === id) setCurrentId(null)
    } else if (currentId != null && currentId !== id) {
      // A newly committed tooltip can still see the previous owner in this
      // effect. Let its claim land before dismissing the outgoing member.
      if (opening || currentId === previous) setCurrentId(id)
      else onOpenChange(false)
    }
  }, [currentId, id, open, setCurrentId, onOpenChange])

  // if another tooltip is currently open (currentId is set and not us),
  // use instant delay for opening
  if (groupContext.currentId != null) {
    return {
      delay: { open: 1, close: getClose(groupContext.initialDelay) },
      currentId: groupContext.currentId,
    }
  }

  return {
    delay: groupContext.initialDelay,
    currentId: groupContext.currentId,
  }
}

function getClose(delay: Delay): number {
  if (typeof delay === 'number') return delay
  return delay?.close ?? 0
}
