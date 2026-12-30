'use client'

import { useSyncExternalStore } from 'react'
import { matchMedia } from '../../runtime/ports/matchMedia'

let preference: ReturnType<typeof matchMedia> | undefined
const query = () => (preference ??= matchMedia('(prefers-contrast: more)'))

function subscribe(listener: () => void) {
  const media = query()
  media.addListener(listener)
  return () => media.removeListener(listener)
}

export let useHighContrast = () =>
  useSyncExternalStore(
    subscribe,
    () => query().matches,
    () => false
  )

export function bindUseHighContrastHost(hosts: {
  useHighContrast: typeof useHighContrast
}) {
  ;({ useHighContrast } = hosts)
}
