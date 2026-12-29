import { runtimeState } from './runtime'
import type { ResolvedTransition } from '../../../core/src/motion/resolveTransition'

export type TransitionResolver = {
  resolve: (value: any, options: { animations?: any }) => ResolvedTransition
  toCSS: (resolved: ResolvedTransition) => string | undefined
}

export function setTransitionResolver(next: TransitionResolver): void {
  runtimeState().motion = next
}

export function getTransitionResolver(): TransitionResolver | null {
  return (runtimeState().motion as TransitionResolver | undefined) ?? null
}
