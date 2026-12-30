'use client'

import { installTransitionResolver } from '../installTransitionResolver'
import {
  easingToBezier,
  forAnimationState,
  getTransitionForKey,
  hasTransition,
  resolveTransition,
  styleKeysForProperty,
  type AnimationsConfig,
  type ResolvedEntry,
  type ResolvedTransition,
} from '@thestralui/ui/styling/motion/index'
import { disableAnimationProps } from './disableAnimationProps'
import { ResetPresence, usePresence } from '@thestralui/ui/behaviors/presence/index'
import {
  type AnimationDriverWithAnimatedNumbers,
  getConfig,
  getSplitStyles,
  hooks,
  Text,
  useComposedRefs,
  useIsomorphicLayoutEffect,
  View,
  createRefComponent,
} from '../../styling/index'
import {
  fixStyles,
  normalizeValueWithProperty,
  styleToCSS,
  transformsToString,
  useThemeWithState,
} from '../../styling/internal-runtime'
import React, { useMemo, useRef, useState, useLayoutEffect } from 'react'
import type { createMotionDriver, MotionAnimatedNumberStyle } from '@thestralui/motion'
import { frames } from '@thestralui/web/environment/frames'

export type {
  easingToBezier,
  getTransitionForKey,
  resolveTransition,
  styleKeysForProperty,
  ResolvedEntry,
  ResolvedTransition,
}

type MotionHost = Pick<
  typeof import('@thestralui/motion'),
  'createMotionDriver' | 'readMotionStyle' | 'useMotionValues'
>

let motion: MotionHost | undefined

export function setupMotion(host: MotionHost) {
  motion = host
}

function getMotion() {
  if (!motion) {
    throw new Error(
      'Call setupMotion({ createMotionDriver, readMotionStyle, useMotionValues }) with the exports of @thestralui/motion before rendering Motion animations.'
    )
  }
  return motion
}

export function createAnimations<A extends AnimationsConfig>(
  animations: A
): AnimationDriverWithAnimatedNumbers<A> {
  installTransitionResolver()
  let mounted = false
  const hydrating = new Set<() => void>()
  // Presets are also read in compiler and server graphs, before client setup.
  let driver: ReturnType<typeof createMotionDriver<A>> | undefined
  const getDriver = () =>
    (driver ??= getMotion().createMotionDriver(animations, {
      useIsomorphicLayoutEffect,
      normalizeValueWithProperty,
      disableAnimationProps,
      resolve: (transition, state) =>
        forAnimationState(resolveTransition(transition, { animations }), state),
      getTransitionForKey,
      hasTransition,
      easingToBezier,
      styleKeysForProperty,
      useHydrating() {
        const [active, setActive] = useState(
          () => !mounted && !getConfig().settings.disableSSR
        )
        useLayoutEffect(() => {
          if (!active) return
          if (mounted) {
            setActive(false)
            return
          }
          const finish = () => setActive(false)
          hydrating.add(finish)
          return () => {
            hydrating.delete(finish)
          }
        }, [active])
        return active
      },
    }))
  return {
    animations,
    inputStyle: 'css',
    outputStyle: 'inline',
    avoidReRenders: true,
    useAnimatedNumber(initial) {
      return getDriver().useAnimatedNumber(initial)
    },
    useAnimatedNumberStyle(value, getStyle) {
      return getDriver().useAnimatedNumberStyle(value, getStyle)
    },
    useAnimatedNumbersStyle(values, getStyle) {
      return getDriver().useAnimatedNumbersStyle(values, getStyle)
    },
    useAnimatedNumberReaction(input, onValue) {
      return getDriver().useAnimatedNumberReaction(input, onValue)
    },
    View: MotionView,
    Text: MotionText,
    usePresence,
    ResetPresence,
    onMount() {
      mounted = true
      hydrating.forEach((finish) => finish())
      hydrating.clear()
    },
    useAnimations({
      props,
      style,
      componentState,
      presence,
      stateRef,
      styleState,
      styleProps,
      useStyleEmitter,
      onTransition,
    }) {
      const result = getDriver().useAnimations({
        get host() {
          return stateRef.current.host as HTMLElement | null
        },
        style,
        transition: styleState?.effectiveTransition ?? props.transition,
        isEntering: !!componentState.unmounted,
        isExiting: presence?.[0] === false,
        isHydrating: componentState.unmounted === true,
        state: componentState,
        noClass: styleProps.noClass,
        onExitComplete: presence?.[1] ?? undefined,
        onTransition,
        useStyleEmitter,
        debug: !!props.debug && props.debug !== 'profile',
      })
      return result && { ...result, render: 'div' }
    },
  }
}

const asStyleRecord = (style: unknown): Record<string, unknown> =>
  style && typeof style === 'object' && !Array.isArray(style)
    ? (style as Record<string, unknown>)
    : {}

// props equality for the getSplitStyles memo: functions and children can't
// affect style output (they pass through), so they don't participate
function motionPropsEqual(a: Record<string, any>, b: Record<string, any>) {
  for (const key in a) {
    if (!(key in b)) return false
  }
  for (const key in b) {
    if (key === 'children') continue
    const av = a[key]
    const bv = b[key]
    if (typeof bv === 'function' && typeof av === 'function') continue
    if (!Object.is(av, bv)) return false
  }
  return true
}

// one-level style object comparison: style arrays are recreated per render
// with usually-identical contents
function motionStylesEqual(a: any[], b: any[]) {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    const sa = a[i]
    const sb = b[i]
    if (sa === sb) continue
    if (!sa || !sb) return false
    let aCount = 0
    for (const key in sa) {
      aCount++
      if (!Object.is(sa[key], sb[key])) return false
    }
    let bCount = 0
    for (const key in sb) {
      if (!(key in sa)) return false
      bCount++
    }
    if (aCount !== bCount) return false
  }
  return true
}

const MotionView = createMotionView('div')
const MotionText = createMotionView('span')

const transformAliases: Record<string, string> = {
  x: 'translateX',
  y: 'translateY',
  scale: 'scale',
  scaleX: 'scaleX',
  scaleY: 'scaleY',
  rotate: 'rotate',
  rotateX: 'rotateX',
  rotateY: 'rotateY',
  rotateZ: 'rotateZ',
  skewX: 'skewX',
  skewY: 'skewY',
}

function compileAnimatedStyle(
  initialSource: Record<string, unknown>,
  initialResolved: Record<string, unknown>
) {
  const shorthands: Partial<Record<string, string>> | undefined = getConfig().shorthands
  const entries = Object.keys(initialSource).map((source) => ({
    source,
    target: shorthands?.[source] ?? source,
    tokenValue:
      typeof initialSource[source] === 'string' &&
      initialResolved[shorthands?.[source] ?? source] !== initialSource[source]
        ? initialResolved[shorthands?.[source] ?? source]
        : undefined,
  }))

  return (sourceStyle: Record<string, unknown>) => {
    const resolved: Record<string, unknown> = {}
    const transforms: Record<string, unknown>[] = []

    for (const entry of entries) {
      const value = sourceStyle[entry.source]
      if (value === undefined) continue
      if (entry.source === 'transform' && Array.isArray(value)) {
        resolved.transform = transformsToString(value)
      } else if (entry.source in transformAliases) {
        transforms.push({ [transformAliases[entry.source]]: value })
      } else {
        resolved[entry.target] =
          entry.tokenValue ?? normalizeValueWithProperty(value, entry.target)
      }
    }

    if (transforms.length) resolved.transform = transformsToString(transforms)
    return resolved
  }
}

function createMotionView(defaultTag: string) {
  const isText = defaultTag === 'span'

  const Component = createRefComponent((propsIn: any, ref) => {
    const { forwardedRef, render = defaultTag, style, ...propsRest } = propsIn
    delete propsRest.animation
    const hostRef = useRef<HTMLElement>(null)

    const stateRef = useRef<any>(null)
    if (!stateRef.current) {
      stateRef.current = {
        get host() {
          return hostRef.current
        },
      }
    }

    const [, state] = useThemeWithState({})

    const styles = Array.isArray(style) ? style : [style]

    const [animatedStyle, nonAnimatedStyles] = (() => {
      let animatedStyle: MotionAnimatedNumberStyle | undefined
      const nonAnimatedStyles: typeof styles = []
      for (const style of styles) {
        if (style.getStyle) {
          animatedStyle = style as MotionAnimatedNumberStyle
        } else {
          nonAnimatedStyles.push(style)
        }
      }
      return [animatedStyle, nonAnimatedStyles] as const
    })()

    const getProps = React.useCallback(
      (props: any) => {
        if (
          process.env.NODE_ENV === 'development' &&
          propsIn.debug === 'profile' &&
          typeof performance !== 'undefined'
        ) {
          performance.mark('thestralui-motion-style-split')
        }
        const out = getSplitStyles(
          props,
          isText ? Text.staticConfig : View.staticConfig,
          state?.theme,
          state?.name,
          {
            unmounted: false,
          },
          {
            isAnimated: false,
            noClass: true,
            resolveValues: 'auto',
          }
        )

        if (!out) {
          return {}
        }

        if (out.viewProps.style) {
          fixStyles(out.viewProps.style)
          styleToCSS(out.viewProps.style)
        }

        return out.viewProps
      },
      [propsIn.debug, state?.theme, state?.name]
    )

    const resolvedAnimatedStyle = useMemo(() => {
      if (!animatedStyle) return null
      const initialSource = getMotion().readMotionStyle(animatedStyle)
      const initialResolved = asStyleRecord(getProps({ style: initialSource }).style)
      return {
        initial: initialResolved,
        resolve: compileAnimatedStyle(initialSource, initialResolved),
      }
    }, [animatedStyle, getProps])

    // memoize the full getSplitStyles pass: it costs ~90us per render and its
    // style-affecting inputs are usually unchanged. functions and children
    // pass through getSplitStyles untouched, so they refresh on cache hits
    // without invalidating.
    const memoRef = useRef<null | {
      propsRest: any
      styles: any[]
      theme: any
      themeName: string | undefined
      result: any
    }>(null)

    let props: any
    const cached = memoRef.current
    if (
      cached &&
      cached.theme === state?.theme &&
      cached.themeName === state?.name &&
      motionStylesEqual(cached.styles, nonAnimatedStyles) &&
      motionPropsEqual(cached.propsRest, propsRest)
    ) {
      props = { ...cached.result }
      for (const key in propsRest) {
        const val = propsRest[key]
        if (key === 'children' || typeof val === 'function') {
          props[key] = val
        }
      }
    } else {
      props = getProps({ ...propsRest, style: nonAnimatedStyles })
      memoRef.current = {
        propsRest,
        styles: nonAnimatedStyles,
        theme: state?.theme,
        themeName: state?.name,
        result: props,
      }
    }

    if (resolvedAnimatedStyle) {
      // reassign so the animated initial never leaks into the memo cache
      props = {
        ...props,
        style: {
          ...asStyleRecord(props.style),
          ...resolvedAnimatedStyle.initial,
        },
      }
    }

    const Element = render || 'div'
    const transformedProps = hooks.usePropsTransform?.(render, props, stateRef, false)

    const scope = getMotion().useMotionValues(
      hostRef,
      animatedStyle,
      resolvedAnimatedStyle?.resolve,
      {
        useIsomorphicLayoutEffect,
        normalizeValueWithProperty,
        frames,
      }
    )
    const composedRefs = useComposedRefs(forwardedRef, ref, hostRef, scope)

    return <Element {...transformedProps} ref={composedRefs} />
  })

  ;(Component as typeof Component & { acceptRenderProp?: boolean }).acceptRenderProp =
    true

  return Component
}
