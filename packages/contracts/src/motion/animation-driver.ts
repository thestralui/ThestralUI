// Styling delegates transitions to CSS, Animated, Motion or Reanimated.
import type { Ref } from 'react'

export type AnimatedNumberStrategy =
  | {
      type: 'spring'
      stiffness?: number
      damping?: number
      mass?: number
      overshootClamping?: boolean
      restSpeedThreshold?: number
      restDisplacementThreshold?: number
    }
  | { type: 'timing'; duration: number }
  | { type: 'direct' }

export type UniversalAnimatedNumber<A> = {
  getInstance(): A
  getValue(): number
  setValue(next: number, config?: AnimatedNumberStrategy, onFinished?: () => void): void
  stop(): void
}

export type UseAnimatedNumberReaction<
  V extends UniversalAnimatedNumber<unknown> = UniversalAnimatedNumber<unknown>,
  Host = unknown,
> = (
  options: { value: V; hostRef: { current: Host } },
  onValue: (current: number) => void
) => void

export type UseAnimatedNumberStyle<
  V extends UniversalAnimatedNumber<unknown> = UniversalAnimatedNumber<unknown>,
> = <Style>(value: V, getStyle: (current: number) => Style) => Style

export type UseAnimatedNumbersStyle<
  V extends UniversalAnimatedNumber<unknown> = UniversalAnimatedNumber<unknown>,
> = <Style>(values: V[], getStyle: (...current: number[]) => Style) => Style

export interface AnimationSnapshot<Host, Transition> {
  host: Host | null
  style: Readonly<Record<string, unknown>>
  transition?: Transition | null
  isExiting: boolean
  onExitComplete(): void
  useStyleEmitter?(
    listener: (
      style: Record<string, unknown>,
      transition?: Transition | null,
      pseudoActive?: boolean
    ) => void
  ): void
}

export interface AnimationDriver<Config, Host = unknown, Transition = unknown> {
  animations: Config
  inputStyle?: 'css' | 'value'
  outputStyle?: 'css' | 'inline'
  avoidReRenders?: boolean
  useAnimations(snapshot: AnimationSnapshot<Host, Transition>): {
    style?: unknown
    className?: string
    ref?: Ref<Host>
  } | null
}
