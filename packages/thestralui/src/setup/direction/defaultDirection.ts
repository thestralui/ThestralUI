'use client'

import { useSyncExternalStore } from 'react'
import {
  documentDirection,
  observeDocumentDirection,
} from '@thestralui/web/environment/direction'

const serverDirection = () => 'ltr' as const
const ignore = () => () => {}

export function useDefaultDirection(enabled: boolean): 'rtl' | 'ltr' {
  // Hydrate the server default before adopting the document's direction.
  return useSyncExternalStore(
    enabled ? observeDocumentDirection : ignore,
    enabled ? documentDirection : serverDirection,
    serverDirection
  )
}
