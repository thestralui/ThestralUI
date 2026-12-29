'use client'

import React, { useId } from 'react'
import { useEvent } from '../../../runtime/event'
import type { ReactNode } from 'react'

import { useSheetReveal } from './use-sheet-reveal'
import type { SheetControllerContextValue } from './use-sheet-controller'
import { SheetControllerContext } from './use-sheet-controller'

export const SheetController = ({
  children,
  onOpenChange: onOpenChangeProp,
  onTransition: onTransitionProp,
  open,
  hidden,
  disableDrag,
  scope = '',
}: Partial<SheetControllerContextValue> & { children?: ReactNode; scope?: string }) => {
  const onOpenChange = useEvent(onOpenChangeProp)
  const onTransition = useEvent(onTransitionProp)
  const id = useId()

  // track hidden transitions to signal adapt handoff
  // when hidden goes from true -> false while open, the sheet should skip animation
  const skipNextAnimation = useSheetReveal(hidden, open)

  const memoValue = React.useMemo(
    () => ({
      id,
      open,
      hidden,
      disableDrag,
      onOpenChange,
      onTransition,
      skipNextAnimation,
    }),
    [id, onOpenChange, onTransition, open, hidden, disableDrag, skipNextAnimation]
  )

  return (
    <SheetControllerContext.Provider scope={scope} {...memoValue}>
      {children}
    </SheetControllerContext.Provider>
  )
}
