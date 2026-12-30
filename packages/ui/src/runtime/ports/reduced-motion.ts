import type { ComponentRef } from 'react'

export let prefersReducedMotion: (node: ComponentRef<'span'>) => boolean

export function bindReducedMotion(host: {
  prefersReducedMotion: typeof prefersReducedMotion
}) {
  ;({ prefersReducedMotion } = host)
}
