'use client'

import { useIsomorphicLayoutEffect } from '../../runtime/environment'
import { useEffect, useReducer, useState } from 'react'
import type { DebugProp, UseMediaState } from '../types/types'
import {
  createMediaSubscription,
  readMediaSnapshot,
  syncMediaSnapshot,
  unindexMediaListener,
  updateMediaSubscription,
  type MediaEmitter,
} from './useMedia'

const incReducer = (c: number): number => c + 1

export function useMedia(
  emitter?: MediaEmitter,
  debug?: DebugProp,
  // per-component-instance key for the States map (createComponent passes
  // stateRef.current, matching its setMediaShouldUpdate call)
  uid?: object
): UseMediaState {
  'use no memo'

  const [, forceUpdate] = useReducer(incReducer, 0)
  const [subscription] = useState(() =>
    createMediaSubscription(forceUpdate, emitter, debug, uid)
  )

  const snapshot = readMediaSnapshot(subscription, emitter, debug, uid)

  // correct the defaults-first render to real matchMedia values before paint
  useIsomorphicLayoutEffect(() => {
    syncMediaSnapshot(subscription, forceUpdate, false)
  }, [subscription])

  useEffect(() => {
    updateMediaSubscription(subscription)
  })

  // A suspended render can advance renderVersion without reconnecting
  // this effect. Only the lifetime of the committed subscriber owns cleanup.
  useEffect(() => () => unindexMediaListener(subscription), [subscription])

  return snapshot
}
