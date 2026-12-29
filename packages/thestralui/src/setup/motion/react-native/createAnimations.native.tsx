import {
  easingToBezier,
  forAnimationState,
  getTransitionForKey,
  resolveTransition,
  type AnimationsConfig,
  type ResolvedEntry,
  type ResolvedTransition,
} from '@thestralui/animation-helpers'
import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { ResetPresence, usePresence } from '@thestralui/use-presence'
import type {
  AnimationDriverWithAnimatedNumbers,
  UseAnimatedNumberStyle,
  UseAnimatedNumberReaction,
  UniversalAnimatedNumber,
} from '@thestralui/web'
import { useThemeWithState } from '@thestralui/web/internal-runtime'
import { Animated } from 'react-native'
import {
  AnimatedText,
  AnimatedView,
  createAnimatedDriver,
  useTextMetrics,
  useAnimatedNumber,
  useAnimatedNumberReaction as useNativeReaction,
  useAnimatedNumberStyle as useNativeStyle,
  useAnimatedNumbersStyle,
} from './animated-driver.native'
import type { CreateAnimationsOptions } from './types'

export type {
  easingToBezier,
  getTransitionForKey,
  resolveTransition,
  ResolvedEntry,
  ResolvedTransition,
}
export { AnimatedView, AnimatedText, useAnimatedNumber, useAnimatedNumbersStyle }
type RNAnimatedNum = UniversalAnimatedNumber<Animated.Value>
export const useAnimatedNumberReaction: UseAnimatedNumberReaction<RNAnimatedNum> =
  useNativeReaction
export const useAnimatedNumberStyle: UseAnimatedNumberStyle<RNAnimatedNum> =
  useNativeStyle

export function createAnimations<A extends AnimationsConfig>(
  animations: A,
  options?: CreateAnimationsOptions
): AnimationDriverWithAnimatedNumbers<A> {
  const driver = createAnimatedDriver(
    animations,
    {
      useIsomorphicLayoutEffect,
      resolve: (transition, state) =>
        forAnimationState(resolveTransition(transition, { animations }), state),
      getTransitionForKey,
      easingToBezier,
    },
    options?.useNativeDriver
  )
  return {
    ...driver,
    needsCustomComponent: true,
    createAnimatedComponent: (host) => Animated.createAnimatedComponent(host),
    View: AnimatedView,
    Text: AnimatedText,
    useAnimatedNumber,
    useAnimatedNumberReaction,
    useAnimatedNumberStyle,
    useAnimatedNumbersStyle,
    usePresence,
    ResetPresence,
    useTextMetrics,
    useAnimations({
      props,
      style,
      componentState,
      presence,
      stateRef,
      styleState,
      useStyleEmitter,
      inheritedText,
      onTransition,
    }) {
      const [, themeState] = useThemeWithState({})
      return driver.useAnimations({
        get host() {
          return stateRef.current.host
        },
        style,
        transition: styleState?.effectiveTransition ?? props.transition,
        isEntering: !!componentState.unmounted,
        isExiting: presence?.[0] === false,
        isHydrating: false,
        isDark: themeState?.scheme === 'dark' || themeState?.name?.startsWith('dark'),
        state: componentState,
        metrics: styleState?.nativeTextMetrics,
        inheritedText,
        onExitComplete: presence?.[1] ?? undefined,
        onTransition,
        useStyleEmitter,
        debug: props.debug === 'verbose',
        commitStyle() {
          if (stateRef.current.nextState) {
            stateRef.current.baseSetStateShallow?.(stateRef.current.nextState)
          }
        },
      })
    },
  }
}
