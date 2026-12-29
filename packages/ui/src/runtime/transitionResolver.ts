import { checkedRuntime } from './runtime'
import type { ResolvedTransition } from '../../../core/src/motion/resolveTransition'

export type TransitionResolver = {
  resolve: (value: any, options: { animations?: any }) => ResolvedTransition
  toCSS: (resolved: ResolvedTransition) => string | undefined
}

export function setTransitionResolver(next: TransitionResolver): void {
  checkedRuntime().motion = next
}

export function getTransitionResolver(): TransitionResolver | null {
  return (checkedRuntime().motion as TransitionResolver | undefined) ?? null
}
