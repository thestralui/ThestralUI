'use client'

import { installTransitionResolver } from '../installTransitionResolver'
import {
  easingToBezier,
  forAnimationState,
  getTransitionForKey,
  hasTransition,
  resolveTransition,
  type ResolvedEntry,
  type ResolvedTransition,
  type AnimationsConfig,
} from '@thestralui/ui/styling/motion/index'
import {
  getSplitStyles,
  hooks,
  isWeb,
  Text,
  useComposedRefs,
  useEvent,
  useIsomorphicLayoutEffect,
  View,
  type AnimationDriverWithAnimatedNumbers,
  createRefComponent,
} from '../../../entries/styling'
import { useThemeWithState } from '../../styling/internal-runtime'
import { ResetPresence, usePresence } from '@thestralui/ui/behaviors/presence/index'
import React, { useRef } from 'react'
import {
  createAnimatedComponent,
  createReanimatedDriver,
} from '@thestralui/reanimated/driver'

export type {
  easingToBezier,
  getTransitionForKey,
  resolveTransition,
  ResolvedEntry,
  ResolvedTransition,
}
export type { TransitionConfig } from '@thestralui/reanimated/driver'

function createWebAnimatedComponent(defaultTag: 'div' | 'span') {
  const isText = defaultTag === 'span'

  const Component = createAnimatedComponent(
    createRefComponent((propsIn: any, ref) => {
      const { forwardedRef, render = defaultTag, ...rest } = propsIn
      const hostRef = useRef<HTMLElement>(null)
      const composedRefs = useComposedRefs(forwardedRef, ref, hostRef)

      const stateRef = useRef<{ host: HTMLElement | null }>({
        get host() {
          return hostRef.current
        },
      })

      const [, themeState] = useThemeWithState({})

      const result = getSplitStyles(
        rest,
        isText ? Text.staticConfig : View.staticConfig,
        themeState?.theme ?? {},
        themeState?.name ?? '',
        { unmounted: false } as any,
        { isAnimated: false, noClass: true }
      )

      const viewProps = result?.viewProps ?? {}
      const Element = render
      const transformedProps = hooks.usePropsTransform?.(
        render,
        viewProps,
        stateRef as any,
        false
      )
      const webProps = { ...(transformedProps ?? viewProps) }
      delete webProps.nativeID

      return <Element {...webProps} ref={composedRefs} />
    })
  )
  ;(Component as any).acceptRenderProp = true
  return Component
}

let hosts: { View: React.ComponentType<any>; Text: React.ComponentType<any> } | undefined

function webHosts() {
  return (hosts ??= {
    View: createWebAnimatedComponent('div'),
    Text: createWebAnimatedComponent('span'),
  })
}

/**
 * Create a Reanimated-based animation driver for ThestralUI.
 *
 * It provides smooth spring and timing animations with full support for:
 * - Per-property animation configurations
 * - Exit animations with proper completion callbacks
 * - Dynamic theme value resolution
 * - Transform property animations
 * - avoidReRenders optimization for hover/press/focus states
 *
 * @example
 * ```tsx
 * const animations = createAnimations({
 *   fast: { duration: 200, bounce: 0.2 },
 *   slow: { type: 'timing', duration: 500, easing: 'ease-out' },
 * })
 * ```
 */
export function createAnimations<A extends AnimationsConfig>(
  animations: A
): AnimationDriverWithAnimatedNumbers<A> {
  installTransitionResolver()
  const driver = createReanimatedDriver(animations, {
    useIsomorphicLayoutEffect,
    useEvent,
    webHosts,
    computedStyle:
      isWeb && typeof getComputedStyle !== 'undefined'
        ? (host) => getComputedStyle(host)
        : undefined,
    resolve: (transition, state) =>
      forAnimationState(resolveTransition(transition, { animations }), state),
    getTransitionForKey,
    hasTransition,
    easingToBezier,
  })
  return {
    ...driver,
    usePresence,
    ResetPresence,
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
      themeName,
    }) {
      return driver.useAnimations({
        get host() {
          return stateRef.current.host
        },
        style,
        transition: styleState?.effectiveTransition ?? props.transition,
        isEntering: !!componentState.unmounted,
        isExiting: presence?.[0] === false,
        isHydrating: componentState.unmounted === true,
        isDark: themeName?.startsWith('dark'),
        state: componentState,
        metrics: styleState?.nativeTextMetrics,
        inheritedText,
        onExitComplete: presence?.[1] ?? undefined,
        onTransition,
        useStyleEmitter:
          useStyleEmitter &&
          ((emit) =>
            useStyleEmitter((next, transition, active, metrics) =>
              emit(next, transition ?? props.transition, active, metrics)
            )),
        debug: !!props.debug && props.debug !== 'profile',
      })
    },
  }
}
