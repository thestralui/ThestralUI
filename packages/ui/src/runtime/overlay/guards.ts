import type { ComponentRef } from 'react'

export let retainGuards: (
  current: () => object | undefined,
  marker?: ComponentRef<'template'>
) => (() => void) | undefined

export function bindRuntimeOverlayGuards(host: { retainGuards: typeof retainGuards }) {
  ;({ retainGuards } = host)
}
