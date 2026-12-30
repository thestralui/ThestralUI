'use client'

import { installTransitionResolver } from '../installTransitionResolver'
import {
  entryToCSS,
  forAnimationState,
  getMaxDurationMs,
  hasTransition,
  resolveTransition,
  toCSSTransition,
  type AnimationsConfig,
  type ResolvedTransition,
} from '@thestralui/ui/styling/motion/index'
import { useIsomorphicLayoutEffect } from '../../constants/index'
import { ResetPresence, usePresence } from '@thestralui/ui/behaviors/presence/index'
import type { AnimationDriver } from '../../styling/index'
import { transformsToString } from '../../styling/internal-runtime'
import { createCSSDriver } from '@thestralui/web/motion/css-driver'

export type {
  entryToCSS,
  getMaxDurationMs,
  hasTransition,
  resolveTransition,
  toCSSTransition,
  ResolvedTransition,
}

export function createAnimations<A extends AnimationsConfig>(
  animations: A
): AnimationDriver<A> {
  installTransitionResolver()
  const driver = createCSSDriver(animations, {
    useIsomorphicLayoutEffect,
    resolve: (transition, state) =>
      forAnimationState(resolveTransition(transition, { animations }), state),
    entryToCSS,
    getMaxDurationMs,
    hasTransition,
    toCSSTransition,
    transformsToString,
  })
  return {
    ...driver,
    usePresence,
    ResetPresence,
    useAnimations({
      stateRef,
      props,
      presence,
      styleState,
      style,
      componentState,
      onTransition,
    }) {
      const isExiting = presence?.[0] === false
      return driver.useAnimations({
        get host() {
          return stateRef.current.host as HTMLElement | null
        },
        style,
        transition: styleState?.effectiveTransition ?? props.transition,
        classNames: styleState?.classNames,
        exitKeys: styleState?.programLifecycleStyleKeys?.exit,
        isEntering: !!componentState.unmounted,
        isHydrating: componentState.unmounted === true,
        isExiting,
        startEnter:
          !isExiting &&
          componentState.unmounted === 'should-enter' &&
          styleState?.hasEnterStyle
            ? () => stateRef.current.baseSetStateShallow?.({ unmounted: false })
            : undefined,
        onExitComplete: presence?.[1] ?? undefined,
        onTransition,
        debug: props.debug === 'verbose',
      })
    },
  }
}
