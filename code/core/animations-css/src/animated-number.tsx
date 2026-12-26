'use client'

import type {
  AnimatedNumberStrategy,
  UniversalAnimatedNumber,
  UseAnimatedNumberReaction,
  UseAnimatedNumberStyle,
  UseAnimatedNumbersStyle,
} from '@thestralui/web'
import React from 'react'

/**
 * The optional animated-number leaf.
 *
 * Zero-runtime mode rewrites the four public animated-number imports here, so
 * this module must reach the config, the provider and the component runtime
 * through nothing but types. It owns the CSS driver's rAF timing and spring
 * engine, cancellation, completion callbacks, listener notification and the
 * linked-style render. The `/extras` factory composes these functions onto the
 * core transition driver.
 */

// rAF-driven animated number is browser-only. read (don't call) at module scope
// so ssr never touches requestAnimationFrame.
const hasRAF = typeof requestAnimationFrame !== 'undefined'

type CSSAnimatedNumberInstance = {
  current: number
  target: number
  listeners: Set<(value: number) => void>
  styleHost: object | null
  raf: number | null
  finish: (() => void) | null
  renderTarget: () => void
  cancel: () => void
}

type CSSAnimatedNumber = UniversalAnimatedNumber<CSSAnimatedNumberInstance>

function notifyAnimatedNumber(instance: CSSAnimatedNumberInstance, value: number) {
  instance.current = value
  // React 19 batches these updates automatically. Keep this optional entry
  // independent of both renderers and the rest of the animation driver.
  for (const listener of instance.listeners) listener(value)
}

// Child insertion effects run first. Preserve render order when choosing the
// transition host, but register only committed styles. Abandoned renders merely
// leave gaps in the order and never claim an animated number.
let nextStyleOrder = 0
type StyleConsumer = { order: number; render: () => void }
const styleConsumers = new WeakMap<CSSAnimatedNumberInstance, StyleConsumer[]>()

function createStyleConsumer(render: () => void): StyleConsumer {
  return { order: nextStyleOrder++, render }
}

function subscribeStyles(
  instances: CSSAnimatedNumberInstance[],
  consumer: StyleConsumer
) {
  const unique = new Set(instances)
  for (const instance of unique) {
    const styles = styleConsumers.get(instance) ?? []
    styleConsumers.set(instance, styles)
    const host = styles[0]
    if (!host || consumer.order < host.order) {
      if (host) instance.listeners.add(host.render)
      instance.styleHost = consumer
    } else {
      instance.listeners.add(consumer.render)
    }
    styles.push(consumer)
    styles.sort((a, b) => a.order - b.order)
  }

  return () => {
    for (const instance of unique) {
      const styles = styleConsumers.get(instance)
      if (!styles) continue
      styles.splice(styles.indexOf(consumer), 1)
      instance.listeners.delete(consumer.render)
      if (!styles.length) styleConsumers.delete(instance)
      if (instance.styleHost !== consumer) continue
      const successor = styles[0]
      instance.styleHost = successor ?? null
      if (successor) {
        instance.listeners.delete(successor.render)
        // A promoted linked style may still be showing an intermediate value.
        // React forbids scheduling a render inside an insertion effect.
        if (instance.raf !== null) {
          queueMicrotask(() => {
            if (instance.styleHost === successor) successor.render()
          })
        }
      }
    }
  }
}

function useAnimatedNumberStyles(
  values: CSSAnimatedNumber[],
  getStyle: (...current: number[]) => any
) {
  const [, renderLinkedValue] = React.useReducer((value) => value + 1, 0)
  const [consumer] = React.useState(() => createStyleConsumer(renderLinkedValue))
  const next = values.map((value) => value.getInstance())
  const [previous, setPrevious] = React.useState(next)
  const instances =
    previous.length === next.length && next.every((entry, i) => previous[i] === entry)
      ? previous
      : next
  if (instances !== previous) setPrevious(instances)
  React.useInsertionEffect(
    () => subscribeStyles(instances, consumer),
    [instances, consumer]
  )

  return getStyle(
    ...instances.map((instance) =>
      !instance.styleHost || instance.styleHost === consumer
        ? instance.target
        : instance.current
    )
  )
}

function springSampler(
  from: number,
  next: number,
  {
    stiffness = 300,
    damping = 35,
    mass = 1,
    overshootClamping,
    restSpeedThreshold = 0.001,
    restDisplacementThreshold = 0.001,
  }: Extract<AnimatedNumberStrategy, { type: 'spring' }>
) {
  const displacement = from - next
  const decay = damping / (2 * mass)
  const natural = Math.sqrt(stiffness / mass)
  const frequency = Math.sqrt(Math.abs(natural ** 2 - decay ** 2))
  const slow = -decay + frequency
  const fast = -decay - frequency

  return (milliseconds: number) => {
    const elapsed = milliseconds / 1000
    let offset: number
    let velocity: number
    if (decay < natural) {
      const angle = frequency * elapsed
      const envelope = displacement * Math.exp(-decay * elapsed)
      const sine = Math.sin(angle) / frequency
      offset = envelope * (Math.cos(angle) + decay * sine)
      velocity = -envelope * natural ** 2 * sine
    } else if (decay === natural) {
      const envelope = displacement * Math.exp(-decay * elapsed)
      offset = envelope * (1 + decay * elapsed)
      velocity = -envelope * decay ** 2 * elapsed
    } else {
      const amplitude = displacement / (slow - fast)
      const slowTerm = -fast * amplitude * Math.exp(slow * elapsed)
      const fastTerm = slow * amplitude * Math.exp(fast * elapsed)
      offset = slowTerm + fastTerm
      velocity = slow * slowTerm + fast * fastTerm
    }
    const value = next + offset
    if (
      overshootClamping &&
      ((from < next && value > next) || (from > next && value < next))
    ) {
      if (restSpeedThreshold >= 0 && restDisplacementThreshold >= 0) return
      return next
    }
    if (
      Math.abs(velocity) <= restSpeedThreshold &&
      Math.abs(next - value) <= restDisplacementThreshold
    )
      return
    return value
  }
}

export function useAnimatedNumber(initial: number): CSSAnimatedNumber {
  const [, renderTarget] = React.useReducer((value) => value + 1, 0)
  const [number] = React.useState(() => createAnimatedNumber(initial, renderTarget))
  React.useEffect(() => () => number.stop(), [number])
  return number
}

function createAnimatedNumber(
  initial: number,
  renderTarget: () => void
): CSSAnimatedNumber {
  const instance: CSSAnimatedNumberInstance = {
    current: initial,
    target: initial,
    listeners: new Set(),
    styleHost: null,
    raf: null,
    finish: null,
    renderTarget,
    cancel() {
      if (this.raf !== null) cancelAnimationFrame(this.raf)
      this.raf = null
      this.finish = null
    },
  }

  return {
    getInstance() {
      return instance
    },
    getValue() {
      return instance.current
    },
    setValue(next, config = { type: 'spring' }, onFinish) {
      instance.cancel()
      const from = instance.current
      instance.target = next
      if (instance.styleHost) {
        instance.renderTarget()
        // The host can be a memoized descendant of the number's creator.
        styleConsumers.get(instance)?.[0]?.render()
      }

      if (
        !hasRAF ||
        config.type === 'direct' ||
        (config.type === 'timing' && config.duration === 0) ||
        from === next
      ) {
        notifyAnimatedNumber(instance, next)
        onFinish?.()
        return
      }

      // css transitions interpolate the host. js only ticks when a
      // reaction, linked style, or completion callback needs live values.
      if (instance.listeners.size === 0 && !onFinish) {
        instance.current = next
        return
      }

      instance.finish = onFinish ?? null
      const settle = () => {
        instance.raf = null
        notifyAnimatedNumber(instance, next)
        const finish = instance.finish
        instance.finish = null
        finish?.()
      }

      const sample =
        config.type === 'timing'
          ? (elapsed: number) => {
              const progress = Math.min(1, elapsed / config.duration)
              if (progress !== 1) return from + (next - from) * progress
            }
          : springSampler(from, next, config)
      const startedAt = performance.now()
      const tick = () => {
        const value = sample(performance.now() - startedAt)
        if (value === undefined) return settle()
        notifyAnimatedNumber(instance, value)
        instance.raf = requestAnimationFrame(tick)
      }
      instance.raf = requestAnimationFrame(tick)
    },
    stop() {
      instance.cancel()
    },
  }
}

export const useAnimatedNumberReaction: UseAnimatedNumberReaction = (
  { value },
  onValue
) => {
  const onValueRef = React.useRef(onValue)
  React.useInsertionEffect(() => {
    onValueRef.current = onValue
  }, [onValue])
  React.useEffect(() => {
    const instance = value.getInstance() as CSSAnimatedNumberInstance
    const listener = (current: number) => onValueRef.current(current)
    instance.listeners.add(listener)
    return () => {
      instance.listeners.delete(listener)
    }
  }, [value])
}

export const useAnimatedNumberStyle: UseAnimatedNumberStyle = (val, getStyle) =>
  useAnimatedNumberStyles([val as CSSAnimatedNumber], getStyle)

export const useAnimatedNumbersStyle: UseAnimatedNumbersStyle = (vals, getStyle) =>
  useAnimatedNumberStyles(vals as CSSAnimatedNumber[], getStyle)

export type { CSSAnimatedNumber, CSSAnimatedNumberInstance }
