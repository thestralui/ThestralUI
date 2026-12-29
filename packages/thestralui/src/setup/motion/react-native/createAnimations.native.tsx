import { installTransitionResolver } from '../installTransitionResolver'
import {
  easingToBezier,
  forAnimationState,
  getTransitionForKey,
  resolveTransition,
  type AnimationsConfig,
  type ResolvedEntry,
  type ResolvedTransition,
} from '@thestralui/ui/styling/motion/index'
import { useIsomorphicLayoutEffect } from '../../constants/index'
import { ResetPresence, usePresence } from '@thestralui/ui/behaviors/presence/index'
import type {
  AnimationDriverWithAnimatedNumbers,
  UseAnimatedNumberReaction,
  UniversalAnimatedNumber,
} from '../../styling/index'
import { useThemeWithState } from '../../styling/internal-runtime'
import React, { useLayoutEffect } from 'react'
import { Animated, nativeHost } from '@thestralui/native/rendering/primitives.native'
import { renderer } from '@thestralui/native/environment/renderer'
import { createAnimatedDriver } from '@thestralui/native/motion/animated-driver'
import type {
  UseAnimatedNumberStyle,
  AnimationMetrics,
  AnimationText,
} from '@thestralui/contracts/motion/animation-driver'
import type { CreateAnimationsOptions } from './types'

export type {
  easingToBezier,
  getTransitionForKey,
  resolveTransition,
  ResolvedEntry,
  ResolvedTransition,
}
export const AnimatedView: typeof Animated.View = Animated.View
export const AnimatedText: typeof Animated.Text = Animated.Text
// a TextInput never inherits font size from an ancestor Text on native, so the
// binding hook has to hand it a host that accepts animated nodes of its own.
// built on first use: the compiler evaluates thestralui.config.ts against a
// react-native stub whose Animated cannot make one, and never binds any text.
let animatedTextInput:
  | ReturnType<typeof Animated.createAnimatedComponent<typeof nativeHost.TextInput>>
  | undefined

export function useAnimatedNumber(
  initial: number
): UniversalAnimatedNumber<Animated.Value> {
  const state = React.useRef<{
    val: Animated.Value
    composite: Animated.CompositeAnimation | null
    connected: boolean
  }>(null)
  const number = (state.current ??= {
    composite: null,
    val: new Animated.Value(initial),
    connected: true,
  })
  useLayoutEffect(() => {
    const number = state.current!
    number.connected = true
    return () => {
      number.connected = false
      number.composite?.stop()
      number.composite = null
    }
  }, [])

  return {
    getInstance: () => number.val,
    getValue() {
      const value = number.val
      if ('_value' in value && typeof value._value === 'number') return value._value
      throw new Error('Animated.Value requires a numeric current value')
    },
    stop() {
      number.composite?.stop()
      number.composite = null
    },
    setValue(next, { type, ...config } = { type: 'spring' }, onFinish) {
      if (!number.connected) return
      number.composite?.stop()
      if (type === 'direct') {
        number.composite = null
        number.val.setValue(next)
        onFinish?.()
      } else {
        const composite = Animated[type === 'spring' ? 'spring' : 'timing'](number.val, {
          ...config,
          toValue: next,
          useNativeDriver: renderer(globalThis).nativeAnimated,
        })
        number.composite = composite
        composite.start(({ finished }: { finished: boolean }) => {
          if (number.composite !== composite) return
          number.composite = null
          if (finished) onFinish?.()
        })
      }
    },
  }
}

type RNAnimatedNum = UniversalAnimatedNumber<Animated.Value>

export const useAnimatedNumberReaction: UseAnimatedNumberReaction<RNAnimatedNum> = (
  { value },
  onValue
) => {
  const callback = React.useRef(onValue)
  React.useInsertionEffect(() => {
    callback.current = onValue
  }, [onValue])

  React.useEffect(() => {
    const id = value
      .getInstance()
      .addListener(({ value }: { value: number }) => callback.current(value))
    return () => {
      value.getInstance().removeListener(id)
    }
  }, [value])
}

export const useAnimatedNumberStyle: UseAnimatedNumberStyle<
  RNAnimatedNum,
  number | Animated.Value
> = (value, getStyle) => {
  const instance = value.getInstance()
  const animatedStyle = getStyle(instance)
  const usesAnimatedNode = hasAnimatedNode(animatedStyle)

  // Direct mappings stay on the native graph. Arithmetic styles observe the
  // numeric snapshot, including changes missed while the consumer was hidden.
  const subscribe = React.useCallback(
    (notify: () => void) => {
      if (usesAnimatedNode) return () => {}
      const id = instance.addListener(notify)
      return () => instance.removeListener(id)
    },
    [instance, usesAnimatedNode]
  )
  const snapshot = () => (usesAnimatedNode ? 0 : value.getValue())
  const current = React.useSyncExternalStore(subscribe, snapshot, snapshot)

  return usesAnimatedNode ? animatedStyle : getStyle(current)
}

function hasAnimatedNode(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  if (typeof (value as any).__getValue === 'function') return true
  if (Array.isArray(value)) return value.some(hasAnimatedNode)
  return Object.values(value).some(hasAnimatedNode)
}

export const useAnimatedNumbersStyle = (
  vals: RNAnimatedNum[],
  getStyle: (...currentValues: any[]) => any
): any => {
  return getStyle(...vals.map((v) => v.getInstance()))
}

// binds a descendant that has no font size of its own to the ancestor's
// animated one. no clock here: the font size node is the ancestor's, and a
// ratio leading is a multiplication of it, so both land on the same frame.
export function useTextMetrics({
  inheritedText,
  lineHeight,
}: {
  inheritedText?: AnimationText | null
  lineHeight?: AnimationMetrics['lineHeight']
}): { textChannel: AnimationText | null } & (
  | { style: null }
  | {
      style: Record<string, unknown>
      Text: typeof AnimatedText
      TextInput: NonNullable<typeof animatedTextInput>
    }
) {
  const node =
    inheritedText?.driver === 'react-native'
      ? (inheritedText.fontSize as Animated.Value)
      : null
  // an absolute or `normal` leading still needs the font size bound, it
  // just keeps the leading the caller already resolved.
  const ratio = typeof lineHeight === 'number' ? lineHeight : null
  const style = React.useMemo(
    () =>
      node
        ? ratio === null
          ? { fontSize: node }
          : { fontSize: node, lineHeight: Animated.multiply(node, ratio) }
        : null,
    [node, ratio]
  )
  const textChannel = inheritedText ?? null
  if (!style) return { style: null, textChannel }
  animatedTextInput ||= Animated.createAnimatedComponent(nativeHost.TextInput)
  return { style, textChannel, Text: AnimatedText, TextInput: animatedTextInput }
}

export function createAnimations<A extends AnimationsConfig>(
  animations: A,
  options?: CreateAnimationsOptions
): AnimationDriverWithAnimatedNumbers<A> {
  installTransitionResolver()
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
