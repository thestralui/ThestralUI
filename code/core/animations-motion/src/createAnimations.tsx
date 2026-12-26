'use client'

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
} from '@thestralui/animation-helpers'
import { disableAnimationProps } from './disableAnimationProps'
import { ResetPresence, usePresence } from '@thestralui/use-presence'
import {
  type AnimatedNumberStrategy,
  type AnimationDriverWithAnimatedNumbers,
  getConfig,
  getSplitStyles,
  hooks,
  type OnTransition,
  Text,
  TransitionProp,
  type UniversalAnimatedNumber,
  useComposedRefs,
  useIsomorphicLayoutEffect,
  View,
  createRefComponent,
} from '@thestralui/web'
import {
  fixStyles,
  normalizeValueWithProperty,
  styleToCSS,
  transformsToString,
  useThemeWithState,
} from '@thestralui/web/internal-runtime'
import {
  animate as animateMotionValue,
  type AnimationOptions,
  type AnimationPlaybackControlsWithThen,
  GroupAnimationWithThen,
  keyframes,
  motionValue,
  type MotionValue,
  MotionGlobalConfig,
  NativeAnimation,
  positionalKeys,
  useAnimate,
  useMotionValue,
  useMotionValueEvent,
  type ValueTransition,
  visualElementStore,
} from 'motion/react'
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

type WritableStyleKey = {
  [K in keyof CSSStyleDeclaration]: CSSStyleDeclaration[K] extends string ? K : never
}[keyof CSSStyleDeclaration]

const isServer = typeof window === 'undefined'

// SSR-safe wrapper: framer-motion's useAnimate imports its own React copy in
// Vite SSR bundles which causes "Invalid hook call" errors. during SSR we
// don't need animations so we return a no-op scope/animate pair.
function useServerAnimate() {
  return [useRef(null), (() => {}) as any] as unknown as ReturnType<typeof useAnimate>
}
const useAnimateSSRSafe = isServer ? useServerAnimate : useAnimate

type MotionAnimatedNumber = MotionValue<number>

type MotionAnimatedNumberStyle = {
  getStyle: (...args: any[]) => Record<string, unknown>
  motionValue?: MotionValue<number>
  motionValues?: MotionValue<number>[]
}

const asStyleRecord = (style: unknown): Record<string, unknown> =>
  style && typeof style === 'object' && !Array.isArray(style)
    ? (style as Record<string, unknown>)
    : {}

// raw CSSOM assignment (unlike React's style prop) silently ignores unitless
// numbers, and the core hands the inline-output driver RN-format numeric
// values — suffix px the way React would before writing
function assignInlineStyles(node: HTMLElement, styles: Record<string, unknown>) {
  for (const key in styles) {
    node.style[key as WritableStyleKey] = normalizeValueWithProperty(styles[key], key)
  }
}

function animatesTransform(animation: Animation) {
  return (animation.effect as KeyframeEffect | null)
    ?.getKeyframes?.()
    .some((frame) => 'transform' in frame)
}

function cancelTransformAnimations(node: HTMLElement) {
  for (const animation of node.getAnimations()) {
    try {
      if (animatesTransform(animation)) animation.cancel()
    } catch {
      // The effect can be disposed while the position is being retargeted.
    }
  }
}

// Preserve the painted transform until the replacement's keyframes are ready.
// Motion estimates a canceled spring from wall time, which can run ahead of
// the browser's paint timeline while the main thread is busy.
function holdTransform(node: HTMLElement) {
  const previous = visualElementStore.get(node)?.getValue('transform')?.animation
  if (!previous || !node.getAnimations?.().some(animatesTransform)) {
    return
  }
  // WebKit can advance the computed transform during the reversal itself.
  const time = previous.time
  previous.pause()
  previous.time = time
  const from = getComputedStyle(node).transform
  previous.cancel()
  node.style.transform = from
  return from
}

/**
 * Animation options with optional default and per-property configs.
 * This extends AnimationOptions to support the default key.
 */
type TransitionAnimationOptions = AnimationOptions & {
  default?: ValueTransition
  [propertyName: string]: ValueTransition | undefined
}

const pixelLength = /^-?(?:\d*\.)?\d+px$/

// Motion normally writes dimensions on a JS frame. A numeric tween can use
// the document timeline while its MotionValue still owns retargets and stops.
function startLayoutTween(
  node: HTMLElement,
  key: string,
  target: unknown,
  timing: ValueTransition,
  startTime: number
) {
  if (
    !(node instanceof HTMLElement) ||
    typeof node.animate !== 'function' ||
    typeof target !== 'string' ||
    !pixelLength.test(target) ||
    !timing.duration ||
    timing.skipAnimations ||
    MotionGlobalConfig.instantAnimations ||
    MotionGlobalConfig.skipAnimations ||
    MotionGlobalConfig.useManualTiming ||
    MotionGlobalConfig.mix
  )
    return

  const from = getComputedStyle(node)[key as keyof CSSStyleDeclaration]
  if (typeof from !== 'string' || !pixelLength.test(from) || from === target) return

  // The public DOM animator creates the VisualElement on first use.
  if (!visualElementStore.has(node)) animateMotionValue(node, {})
  const visual = visualElementStore.get(node)!
  if (
    visual.getProps().onUpdate ||
    visual.shouldSkipAnimations ||
    (visual.shouldReduceMotion && positionalKeys.has(key))
  )
    return

  const value = visual.getValue(key, from)
  const frames = [from, target]
  const duration = timing.duration * 1000
  const delay = (timing.delay ?? 0) * 1000
  const ease = timing.ease ?? 'easeOut'
  let control: NativeAnimation<string>
  try {
    control = new NativeAnimation({
      element: node,
      name: key,
      keyframes: frames,
      duration,
      delay,
      ease,
    })
    // The document clock advances on paint. Wall time can be ahead on a
    // busy frame, which would schedule this tween in its own future.
    const frameTime = node.ownerDocument.timeline?.currentTime
    control.startTime = typeof frameTime === 'number' ? frameTime : startTime
  } catch (error) {
    if (error instanceof TypeError) return
    throw error
  }
  control.updateMotionValue = (final) => {
    if (final !== undefined) {
      value.set(final)
      return
    }
    // Hand the current position and velocity to the next animation on interruption.
    const elapsed = control.time * 1000 - delay
    const sample = keyframes({ keyframes: frames, duration, ease })
    const previous = sample.next(elapsed - 10).value
    const current = sample.next(elapsed).value
    assignInlineStyles(node, { [key]: current })
    value.setWithVelocity(previous, current, 10)
  }
  void value.start((complete) => {
    void control.finished.then(complete)
    return control
  })
  return control
}

const MotionValueStrategy = new WeakMap<MotionValue, AnimatedNumberStrategy>()

// pending setValue onFinish callbacks, keyed by motion value. setValue stores
// the callback here; the change handler in the animated component's useEffect
// consumes it by chaining to the DOM-level animate() controls so onFinish
// fires when the *visible* animation actually completes.
const PendingMotionOnFinish = new WeakMap<MotionValue, () => void>()

// the last zero-duration (setValue 'direct') style written to a node, until the
// frame where motion applies it
const pendingDirectStyles = new WeakMap<HTMLElement, Record<string, unknown>>()

function settlePendingMotionOnFinish(
  mv: MotionValue,
  controls: AnimationPlaybackControlsWithThen
) {
  const onFinish = PendingMotionOnFinish.get(mv)
  if (!onFinish) return
  PendingMotionOnFinish.delete(mv)
  // chain to the DOM animation's completion. settle on both resolve and
  // reject — a rejection means the animation was cancelled by a later
  // setValue, and the caller still needs a completion signal. use the
  // real Promise interface (.then().catch()) because framer-motion types
  // the .then() callbacks as VoidFunction with no error arg.
  controls.then(() => onFinish()).catch(() => onFinish())
}

type AnimationProps = {
  doAnimate?: Record<string, unknown>
  dontAnimate?: Record<string, unknown>
  animationOptions?: AnimationOptions
}

// popper position (data-popper-animate-position) transform animation state.
// position retargets constantly while the pointer crosses triggers — WAAPI
// can only cancel + restart from rest each time, which freezes the element
// for a frame and zeroes velocity (the tooltip visibly stutters and falls
// behind). driving translate x/y through motion values instead gives spring
// retargeting with velocity continuity: each new target continues from the
// live position AND live velocity.
type PopperPositionAnim = {
  x: MotionValue<number>
  y: MotionValue<number>
  stop: (() => void) | null
}
const PopperPositionAnims = new WeakMap<HTMLElement, PopperPositionAnim>()

// parse a css transform into translate x/y. returns null when the transform
// has non-translate components (rotate/scale/skew) — those fall back to the
// WAAPI path since we can't losslessly re-compose them per-frame.
function parseTranslate(transform: string | undefined): { x: number; y: number } | null {
  if (!transform || transform === 'none') return { x: 0, y: 0 }
  try {
    const m = new DOMMatrixReadOnly(transform)
    if (!m.is2D || m.a !== 1 || m.b !== 0 || m.c !== 0 || m.d !== 1) return null
    return { x: m.e, y: m.f }
  } catch {
    return null
  }
}

// internal refs consolidated into a single object
type MotionRefs = {
  isFirstRender: boolean
  lastDoAnimate: Record<string, unknown> | null
  lastDontAnimate: Record<string, unknown> | null
  controls: AnimationPlaybackControlsWithThen | null
  lastAnimateAt: number
  disposed: boolean
  wasExiting: boolean
  isExiting: boolean
  sendExitComplete: (() => void) | null | undefined
  animationState: 'enter' | 'exit' | 'default'
  frozenExitTarget: Record<string, unknown> | null
  exitCompleteScheduled: boolean
  enterCompleteScheduled: boolean
  disableAnimation: boolean
  wasEntering: boolean
  wasDisabled: boolean
  onTransition: OnTransition | null | undefined
  enterStarted: boolean
  exitStarted: boolean
  updateInFlight: boolean
  updateControls: AnimationPlaybackControlsWithThen | null
  wasNoClass: boolean
}

export function createAnimations<A extends AnimationsConfig>(
  animations: A
): AnimationDriverWithAnimatedNumbers<A> {
  let isHydratingGlobal: boolean | undefined
  const hydratingComponents = new Set<Function>()

  return {
    View: MotionView,
    Text: MotionText,
    inputStyle: 'css',
    outputStyle: 'inline',
    avoidReRenders: true,
    animations,
    usePresence,
    ResetPresence,

    onMount() {
      isHydratingGlobal = false
      hydratingComponents.forEach((cb) => cb())
    },

    useAnimations: (animationProps) => {
      if (isHydratingGlobal === undefined && !getConfig().settings.disableSSR) {
        isHydratingGlobal = true
      }

      const {
        props,
        style,
        componentState,
        stateRef,
        useStyleEmitter,
        presence,
        onTransition,
        styleProps,
        styleState,
      } = animationProps

      // createComponent merges a colocated `transition` out of the active
      // pseudo style (`hoverStyle={{ transition: '400ms' }}`), so this is the
      // one that applies right now. same source the other three drivers read.
      const effectiveTransition = styleState?.effectiveTransition ?? props.transition

      const isComponentHydrating = componentState.unmounted === true
      const isMounting = componentState.unmounted === 'should-enter'
      const isEntering = !!componentState.unmounted
      const isExiting = presence?.[0] === false
      const sendExitComplete = presence?.[1]

      // single consolidated ref with lazy init
      const refs = useRef<MotionRefs>(null!)
      if (!refs.current) {
        refs.current = {
          isFirstRender: true,
          lastDoAnimate: null,
          lastDontAnimate: null,
          controls: null,
          lastAnimateAt: 0,
          disposed: false,
          wasExiting: false,
          isExiting: false,
          sendExitComplete: undefined,
          animationState: 'default',
          frozenExitTarget: null,
          exitCompleteScheduled: false,
          enterCompleteScheduled: false,
          disableAnimation: true,
          wasEntering: false,
          wasDisabled: false,
          onTransition: undefined,
          enterStarted: false,
          exitStarted: false,
          updateInFlight: false,
          updateControls: null,
          wasNoClass: !!styleProps.noClass,
        }
      }

      const emit = (
        phase: 'start' | 'end',
        cause: 'enter' | 'exit' | 'update',
        finished?: boolean
      ) => {
        refs.current.onTransition?.(
          phase === 'end' ? { phase, cause, finished } : { phase, cause }
        )
      }

      // track entering state transitions
      const justFinishedEntering = refs.current.wasEntering && !isEntering
      useEffect(() => {
        refs.current.wasEntering = isEntering
      })

      // determine animation state for enter/exit transitions
      const animationState: 'enter' | 'exit' | 'default' = isExiting
        ? 'exit'
        : isMounting || justFinishedEntering
          ? 'enter'
          : 'default'

      // disable animation during hydration and mounting (prevents "flying across the page").
      // '0ms' (what reduced motion resolves to) writes styles before paint instead of
      // starting a zero-length motion animation that lands a frame late
      const disableAnimation =
        isComponentHydrating ||
        isMounting ||
        !effectiveTransition ||
        effectiveTransition === '0ms'

      const [scope] = useAnimateSSRSafe()

      // sync ref values for reliable access from callbacks
      refs.current.isExiting = isExiting
      refs.current.sendExitComplete = sendExitComplete
      refs.current.animationState = animationState
      refs.current.disableAnimation = disableAnimation
      refs.current.onTransition = onTransition

      // detect transition into exiting state
      const justStartedExiting = isExiting && !refs.current.wasExiting
      const justStoppedExiting = !isExiting && refs.current.wasExiting

      // freeze exit animation target so direction changes don't reverse mid-exit
      if (justStartedExiting || justStoppedExiting) {
        refs.current.frozenExitTarget = null
        refs.current.exitCompleteScheduled = false
        refs.current.enterCompleteScheduled = false
      }

      // track previous exiting state
      useEffect(() => {
        refs.current.wasExiting = isExiting
      })

      // exit interrupted by a re-enter: emit a finished:false end for it
      useIsomorphicLayoutEffect(() => {
        if (justStoppedExiting && refs.current.exitStarted) {
          refs.current.exitStarted = false
          emit('end', 'exit', false)
        }
      }, [justStoppedExiting])

      const {
        dontAnimate = {},
        doAnimate,
        animationOptions,
      } = getMotionAnimatedProps(
        props as any,
        style,
        disableAnimation,
        animationState,
        effectiveTransition
      )

      const [firstRenderStyle] = useState(style)

      // avoid first render returning wrong styles - always render all, after that we can just mutate
      if (refs.current.isFirstRender) {
        refs.current.lastDontAnimate = firstRenderStyle
      }
      const [isHydrating, setIsHydrating] = useState(isHydratingGlobal)

      useLayoutEffect(() => {
        if (isHydratingGlobal) {
          hydratingComponents.add(() => {
            setIsHydrating(false)
          })
        }
        return () => {
          refs.current.disposed = true
        }
      }, [])

      const flushAnimation = ({
        doAnimate: doAnimateRaw = {},
        animationOptions: passedOptions = {},
        dontAnimate,
      }: AnimationProps) => {
        // track whether THIS flush starts a new animation (vs using stale controls)
        let startedControls: AnimationPlaybackControlsWithThen | null = null

        // read current state from refs (closure variables can be stale)
        const isCurrentlyExiting = refs.current.isExiting
        const currentSendExitComplete = refs.current.sendExitComplete
        const currentAnimationState = refs.current.animationState

        // freeze exit target: once the first exit animation starts, subsequent
        // renders (e.g. direction change) should not reverse the exit animation.
        let doAnimate = doAnimateRaw
        if (isCurrentlyExiting && refs.current.frozenExitTarget) {
          doAnimate = refs.current.frozenExitTarget
        }

        // only recompute animation options for exit animations to avoid stale state.
        const animationOptions =
          isCurrentlyExiting && currentSendExitComplete
            ? getAnimationOptions(
                forAnimationState(
                  resolveTransition(effectiveTransition ?? null, {
                    animations: animations as Record<string, unknown>,
                  }),
                  'exit'
                )
              )
            : passedOptions

        try {
          const node = stateRef.current.host

          // on first render, reset stale animation refs - they can persist if component
          // instance is reused (e.g. AnimatePresence keepChildrenMounted)
          if (refs.current.isFirstRender) {
            refs.current.lastDontAnimate = null
            refs.current.lastDoAnimate = null
          }

          if (process.env.NODE_ENV === 'development') {
            if (props['debug'] && props['debug'] !== 'profile') {
              console.groupCollapsed(
                `[motion] animate (${JSON.stringify(getDiff(refs.current.lastDoAnimate, doAnimate), null, 2)})`
              )
              console.info({
                props,
                componentState,
                doAnimate,
                dontAnimate,
                animationOptions,
                animationProps,
                lastDoAnimate: { ...refs.current.lastDoAnimate },
                lastDontAnimate: { ...refs.current.lastDontAnimate },
                isExiting,
                style,
                node,
              })
              console.groupCollapsed(`trace >`)
              console.trace()
              console.groupEnd()
              console.groupEnd()
            }
          }

          if (!(node instanceof HTMLElement)) {
            return
          }

          // handle case where dontAnimate changes. removal also has to run
          // when dontAnimate disappears entirely (undefined), or a style whose
          // last member left (e.g. a hover-conditioned cursor on unhover)
          // stays stuck on the node forever
          const prevDont = refs.current.lastDontAnimate
          if (dontAnimate) {
            if (prevDont) {
              removeRemovedStyles(prevDont, dontAnimate, node, doAnimate)
              const changed = getDiff(prevDont, dontAnimate)
              if (changed) {
                assignInlineStyles(node, changed)
              }
            } else {
              assignInlineStyles(node, dontAnimate)
            }
          } else if (prevDont) {
            removeRemovedStyles(prevDont, {}, node, doAnimate)
          }

          if (doAnimate) {
            // when a property moves from dontAnimate to doAnimate, preserve
            // the current inline style value so WAAPI starts from the right place
            if (prevDont) {
              for (const key in prevDont) {
                if (key in doAnimate) {
                  node.style[key as WritableStyleKey] = normalizeValueWithProperty(
                    prevDont[key],
                    key
                  )
                  if (refs.current.lastDoAnimate) {
                    refs.current.lastDoAnimate[key] = prevDont[key]
                  }
                }
              }
            }

            const lastAnimated = refs.current.lastDoAnimate
            if (lastAnimated) {
              removeRemovedStyles(lastAnimated, doAnimate, node, dontAnimate)
            }

            const diff = getDiff(refs.current.lastDoAnimate, doAnimate)

            if (diff) {
              // capture frozen exit target on first exit diff
              if (isCurrentlyExiting && !refs.current.frozenExitTarget) {
                refs.current.frozenExitTarget = { ...doAnimate }
              }

              const isPopperPosition = node.hasAttribute('data-popper-animate-position')

              // popper position path: drive translate x/y through motion
              // values (see PopperPositionAnims). retargeting a running spring
              // continues from live position + velocity instead of WAAPI's
              // cancel-freeze-restart-from-rest, which made a shared tooltip
              // stutter and fall behind when the pointer crossed triggers
              // quickly. exit is excluded: the WAAPI exit path owns its frozen
              // target and completion signaling.
              let popperHandledTransform = false
              let timedPosition: ValueTransition | undefined
              if (
                isPopperPosition &&
                !isCurrentlyExiting &&
                typeof diff.transform === 'string'
              ) {
                const target = parseTranslate(diff.transform as string)
                const opts = animationOptions as TransitionAnimationOptions
                const positionTransition =
                  opts.x ??
                  opts.transform ??
                  opts.default ??
                  (animationOptions as ValueTransition)
                if (target && positionTransition.type === 'tween') {
                  // A finite translate can keep painting on the document timeline.
                  timedPosition = positionTransition
                } else if (target) {
                  let entry = PopperPositionAnims.get(node)
                  if (!entry) {
                    // seed from the current visual position so the first
                    // animated move starts where the element actually is
                    let seed = target
                    try {
                      seed = parseTranslate(getComputedStyle(node).transform) ?? target
                    } catch {
                      // getComputedStyle can fail on detached nodes
                    }
                    const x = motionValue(seed.x)
                    const y = motionValue(seed.y)
                    const write = () => {
                      node.style.transform = `translate3d(${x.get()}px, ${y.get()}px, 0)`
                    }
                    x.on('change', write)
                    y.on('change', write)
                    entry = { x, y, stop: null }
                    PopperPositionAnims.set(node, entry)
                  }

                  // if the spring isn't currently running (fresh entry, or a
                  // WAAPI exit owned the transform since), the motion values
                  // are stale — re-seed from the live visual position
                  if (!entry.stop) {
                    try {
                      const live = parseTranslate(getComputedStyle(node).transform)
                      if (live) {
                        entry.x.jump(live.x)
                        entry.y.jump(live.y)
                      }
                    } catch {
                      // getComputedStyle can fail on detached nodes
                    }
                  }

                  // a WAAPI animation still animating transform (e.g. from an
                  // interrupted exit) would override our inline writes —
                  // cancel transform-touching animations only, leaving e.g. an
                  // in-flight enter opacity animation to complete
                  cancelTransformAnimations(node)

                  const cx = animateMotionValue(entry.x, target.x, positionTransition)
                  const cy = animateMotionValue(entry.y, target.y, positionTransition)
                  entry.stop = () => {
                    cx.stop()
                    cy.stop()
                  }
                  popperHandledTransform = true
                }
              }

              // Release the live spring when a native tween or exit takes over.
              let springTransform: string | undefined
              if (isCurrentlyExiting || timedPosition) {
                const entry = PopperPositionAnims.get(node)
                if (entry?.stop) {
                  entry.stop()
                  entry.stop = null
                  springTransform = node.style.transform
                }
              }

              // capture mid-flight values so we can provide explicit [from, to]
              // keyframes to WAAPI, ensuring smooth interpolation from the
              // current visual state.
              //
              // An exit takes over the whole group. An ordinary transform
              // reversal holds only that property so opacity can finish.
              let midFlightValues: Record<string, string> | null = null
              if (refs.current.controls) {
                try {
                  const computed = getComputedStyle(node)
                  midFlightValues = {}
                  for (const key in diff) {
                    const val = (computed as any)[key]
                    if (val !== undefined && val !== '') {
                      midFlightValues[key] = val
                    }
                  }
                } catch {
                  // getComputedStyle can fail on detached nodes
                }

                if (isCurrentlyExiting) {
                  refs.current.controls.stop()
                }

                // write mid-flight values to inline so the 1-frame gap
                // (while motion resolves keyframes) shows the correct
                // position instead of stale inline styles
                if (midFlightValues) {
                  for (const key in midFlightValues) {
                    // the motion-value spring owns transform and is already at
                    // the live value — a stale computed matrix would fight it
                    if (key === 'transform' && popperHandledTransform) continue
                    ;(node.style as any)[key] = midFlightValues[key]
                  }
                }

                // for popper position elements, cancel WAAPI animations
                // directly so motion.dev's internal stop() sees "idle" state
                // and skips commitStyles. without this, commitStyles writes
                // a mid-flight transform that's visible for 1 frame before
                // the new animation starts, causing a flash toward (0,0).
                // skipped when the motion-value path took the transform — it
                // already canceled transform-touching animations and the rest
                // (e.g. enter opacity) should continue.
                if (timedPosition) {
                  cancelTransformAnimations(node)
                } else if (isPopperPosition && !popperHandledTransform) {
                  const anims = node.getAnimations()
                  for (const anim of anims) {
                    anim.cancel()
                  }
                }
              }

              const fixedDiff = fixTransparentColors(
                diff,
                refs.current.lastDoAnimate,
                doAnimate
              )

              // the motion-value spring owns transform — keep it out of the
              // WAAPI animation so the two don't double-drive the property
              let waapiDiff = Object.fromEntries(
                Object.entries(fixedDiff).map(([key, value]) => [
                  key,
                  Array.isArray(value)
                    ? value.map((item) => normalizeValueWithProperty(item, key))
                    : normalizeValueWithProperty(value, key),
                ])
              )
              if (popperHandledTransform && 'transform' in waapiDiff) {
                waapiDiff = { ...waapiDiff }
                delete waapiDiff.transform
              }

              if (waapiDiff.transform) {
                const from =
                  isPopperPosition || isCurrentlyExiting
                    ? (midFlightValues?.transform ?? springTransform)
                    : holdTransform(node)
                if (from) waapiDiff.transform = [from, waapiDiff.transform]
              }

              if (Object.keys(waapiDiff).length > 0) {
                // A timed layout change begins at its committed target. Resolving
                // numeric dimensions on a busy frame must not restart its clock.
                const options = { ...animationOptions } as TransitionAnimationOptions
                if (timedPosition) options.transform = timedPosition
                const startTime = performance.now()
                const layouts: NativeAnimation<string>[] = []
                for (const key in waapiDiff) {
                  if (!/^(?:min|max)?(?:height|width|inlineSize|blockSize)$/i.test(key))
                    continue
                  const timeline =
                    options[key] ??
                    options.default ??
                    (animationOptions as ValueTransition)
                  if (timeline.type === 'tween') {
                    options[key] = { ...timeline, startTime }
                    const layout = startLayoutTween(
                      node,
                      key,
                      waapiDiff[key],
                      timeline,
                      startTime
                    )
                    if (layout) {
                      layouts.push(layout)
                      delete waapiDiff[key]
                    }
                  }
                }
                const ordinary = animateMotionValue(node, waapiDiff, options)
                startedControls = layouts.length
                  ? new GroupAnimationWithThen([...layouts, ordinary])
                  : ordinary
                refs.current.controls = startedControls
              }
              refs.current.lastAnimateAt = Date.now()
            }
          }

          refs.current.lastDontAnimate = dontAnimate ? { ...dontAnimate } : {}
          refs.current.lastDoAnimate = doAnimate ? { ...doAnimate } : {}
        } finally {
          // exit completion: notify AnimatePresence when exit animation finishes
          if (isCurrentlyExiting && currentSendExitComplete) {
            // an enter animation that was still in flight is now interrupted
            if (refs.current.enterStarted) {
              refs.current.enterStarted = false
              emit('end', 'enter', false)
            }
            if (startedControls) {
              // new animation started — attach completion handler
              if (!refs.current.exitStarted) {
                refs.current.exitStarted = true
                emit('start', 'exit')
              }
              refs.current.exitCompleteScheduled = true
              const complete = (finished: boolean) => {
                // guard: only complete if still exiting (prevents stale promise
                // from calling sendExitComplete after a re-entry cancels the exit)
                if (!refs.current.isExiting) return
                if (refs.current.exitStarted) {
                  refs.current.exitStarted = false
                  // exit 'end' fires immediately before presence safeToRemove
                  emit('end', 'exit', finished)
                }
                currentSendExitComplete()
              }
              startedControls.finished
                .then(() => complete(true))
                .catch(() => complete(false))
            } else if (!refs.current.exitCompleteScheduled) {
              // no animation started AND none previously scheduled (e.g. diff=null
              // on re-render mid-exit because frozenExitTarget matches lastDoAnimate)
              // — complete immediately only if we've never started an exit animation
              emit('start', 'exit')
              emit('end', 'exit', true)
              currentSendExitComplete()
            }
            // else: exit animation already scheduled via a previous flush,
            // its .finished promise will call sendExitComplete when done
          } else if (currentAnimationState === 'enter') {
            if (startedControls) {
              if (!refs.current.enterStarted) {
                refs.current.enterStarted = true
                emit('start', 'enter')
              }
              refs.current.enterCompleteScheduled = true
              const complete = (finished: boolean) => {
                if (refs.current.disposed || refs.current.animationState !== 'enter')
                  return
                if (refs.current.enterStarted) {
                  refs.current.enterStarted = false
                  emit('end', 'enter', finished)
                }
              }
              startedControls.finished
                .then(() => complete(true))
                .catch(() => complete(false))
            } else if (
              !refs.current.enterCompleteScheduled &&
              !refs.current.disableAnimation
            ) {
              // no animation needed for this enter (no style diff) — complete
              // immediately. skipped while animation is disabled (mount flushes
              // apply enter styles without animating; completing there would
              // report enter done before the real transition even starts)
              emit('start', 'enter')
              emit('end', 'enter', true)
            }
          } else if (startedControls) {
            // update: a style change while mounted. a new update that supersedes
            // an in-flight one closes it out as finished:false (motion silently
            // replaces the conflicting property animation without settling the
            // old controls, so we can't rely on its promise for the interrupted
            // one). the latest controls reports true on natural completion.
            const controls = startedControls
            if (refs.current.updateInFlight) {
              emit('end', 'update', false)
            }
            refs.current.updateInFlight = true
            refs.current.updateControls = controls
            emit('start', 'update')
            const settle = (finished: boolean) => {
              if (refs.current.updateControls !== controls) return
              refs.current.updateInFlight = false
              refs.current.updateControls = null
              emit('end', 'update', finished)
            }
            controls.finished.then(() => settle(true)).catch(() => settle(false))
          }
        }
      }

      useStyleEmitter?.((nextStyle, emittedTransition) => {
        const animationProps = getMotionAnimatedProps(
          props as any,
          nextStyle,
          disableAnimation,
          refs.current.animationState,
          emittedTransition ?? effectiveTransition
        )

        flushAnimation(animationProps)
      })

      useIsomorphicLayoutEffect(() => {
        if (refs.current.isFirstRender) {
          refs.current.isFirstRender = false
          refs.current.wasDisabled = disableAnimation

          // during hydration, skip inline style writes entirely — SSR CSS
          // already has the correct values. writing them again as inline
          // styles triggers browser style recalc that causes visible font
          // flashes (fontWeight, fontSize, letterSpacing, lineHeight).
          // we only need to track refs for future animation diffing.
          if (isHydrating) {
            if (doAnimate && Object.keys(doAnimate).length > 0) {
              refs.current.lastDoAnimate = { ...doAnimate }
            } else {
              refs.current.lastDoAnimate = dontAnimate ? { ...dontAnimate } : {}
            }

            refs.current.lastDontAnimate = dontAnimate ? { ...dontAnimate } : {}
            refs.current.lastAnimateAt = Date.now()
            return
          }

          // after hydration, use simpler logic
          refs.current.lastDontAnimate = dontAnimate ? { ...dontAnimate } : {}
          refs.current.lastDoAnimate = doAnimate ? { ...doAnimate } : {}
          return
        }

        // when animations first turn on after the mount/hydration handoff, the
        // element is already at its resting position (SSR atomic class, or the
        // dontAnimate inline styles). animating now would spring from the lost
        // "from" value — which for a transform reads as 0 and flashes the
        // element across the screen (e.g. progress bar flashing full, #4011).
        // jump straight to the resolved styles instead, so it renders at the
        // right place with no enter animation. only real changes after this
        // animate. components with an explicit enter animation still animate.
        const justEnabled = refs.current.wasDisabled && !disableAnimation
        refs.current.wasDisabled = disableAnimation

        // SSR hydration handoff: styleProps.noClass flips false -> true on the
        // render where the core strips the SSR atomic classes and moves every
        // style inline (outputStyle: 'inline'). the style delta is huge but the
        // visual state is unchanged — animating it would spring every property
        // from the stripped (zeroed) computed values, visibly collapsing and
        // re-growing SSR-painted elements right after load. jump instead: the
        // inline writes below run pre-paint, so the strip is never visible.
        const justStrippedClasses = !refs.current.wasNoClass && !!styleProps.noClass
        refs.current.wasNoClass = !!styleProps.noClass

        if ((justEnabled || justStrippedClasses) && animationState !== 'enter') {
          const node = stateRef.current.host
          if (node instanceof HTMLElement) {
            if (dontAnimate) assignInlineStyles(node, dontAnimate)
            if (doAnimate) assignInlineStyles(node, doAnimate)
            // keep the popper position motion values in sync with the direct
            // inline write so a later retarget doesn't start from a stale spot
            const entry = PopperPositionAnims.get(node)
            if (entry) {
              const target = parseTranslate(
                (doAnimate?.transform ?? dontAnimate?.transform) as string | undefined
              )
              if (target) {
                entry.stop?.()
                entry.stop = null
                entry.x.jump(target.x)
                entry.y.jump(target.y)
              }
            }
          }
          refs.current.lastDontAnimate = dontAnimate ? { ...dontAnimate } : {}
          refs.current.lastDoAnimate = doAnimate ? { ...doAnimate } : {}
          return
        }

        flushAnimation({
          doAnimate,
          dontAnimate,
          animationOptions,
        })
      }, [style, isExiting, disableAnimation, styleProps.noClass])

      if (process.env.NODE_ENV === 'development') {
        if (props['debug'] && props['debug'] !== 'profile') {
          console.groupCollapsed(`[motion] render`)
          console.info({
            style,
            doAnimate,
            dontAnimate,
            scope,
            animationOptions,
            isExiting,
            isFirstRender: refs.current.isFirstRender,
            animationProps,
          })
          console.groupEnd()
        }
      }

      return {
        style: firstRenderStyle,
        ref: scope,
        render: 'div',
      }
    },

    useAnimatedNumber(initial): UniversalAnimatedNumber<MotionAnimatedNumber> {
      const motionValue = useMotionValue(initial)

      return React.useMemo(
        () => ({
          getInstance() {
            return motionValue
          },
          getValue() {
            return motionValue.get()
          },
          setValue(next, config = { type: 'spring' }, onFinish) {
            if (config.type === 'direct') {
              MotionValueStrategy.set(motionValue, { type: 'direct' })
              motionValue.set(next)
              onFinish?.()
              return
            }

            MotionValueStrategy.set(motionValue, config)

            // we intentionally DO NOT animate the motion value itself here
            // (via framer-motion's imperative animate(motionValue, next)).
            // doing so drives the JS value over time, which fires a 'change'
            // event per frame, and each change event kicks off a new DOM
            // animate(node, ...) that cancels the previous one — the DOM
            // never reaches the target (double-animation stall).
            //
            // instead we jump the motion value to `next` synchronously. the
            // animated component's change handler receives a single change
            // event, computes the final webStyle, and drives the visible
            // animation via DOM animate(node, webStyle, springConfig). that
            // DOM animation is the real timing source.
            //
            // to make `onFinish` resolve when the VISIBLE animation finishes
            // (not synchronously on the change event), we stash it in
            // PendingMotionOnFinish here and the change handler chains it to
            // the DOM animate() controls.
            if (onFinish) {
              // if a previous setValue is still pending on this motion value,
              // fire it now — the new setValue will cancel the prior DOM
              // animation, and the caller is still owed a completion signal.
              const prior = PendingMotionOnFinish.get(motionValue)
              if (prior) {
                PendingMotionOnFinish.delete(motionValue)
                prior()
              }
              PendingMotionOnFinish.set(motionValue, onFinish)
            }

            motionValue.set(next)
          },
          stop() {
            motionValue.stop()
          },
        }),
        [motionValue]
      )
    },

    useAnimatedNumberReaction({ value }, onValue) {
      const instance = value.getInstance() as MotionValue<number>
      useMotionValueEvent(instance, 'change', onValue)
    },

    useAnimatedNumberStyle(val, getStyleProp) {
      const motionValue = val.getInstance() as MotionValue<number>
      const getStyleRef = useRef<typeof getStyleProp>(getStyleProp)

      // we need to change useAnimatedNumberStyle to have dep args to be concurrent safe
      getStyleRef.current = getStyleProp

      return useMemo(() => {
        return {
          getStyle: (cur) => {
            return getStyleRef.current(cur)
          },
          motionValue,
        } satisfies MotionAnimatedNumberStyle
      }, [motionValue])
    },

    useAnimatedNumbersStyle(vals, getStyleProp) {
      const current = vals.map((v) => v.getInstance() as MotionValue<number>)
      const [previous, setPrevious] = useState(current)
      const motionValues =
        current.length === previous.length && current.every((v, i) => v === previous[i])
          ? previous
          : current
      if (motionValues !== previous) setPrevious(motionValues)
      const getStyleRef = useRef<typeof getStyleProp>(getStyleProp)
      getStyleRef.current = getStyleProp

      return useMemo(() => {
        return {
          getStyle: (...currentValues: number[]) => getStyleRef.current(...currentValues),
          motionValues,
        } satisfies MotionAnimatedNumberStyle
      }, [motionValues])
    },
  }

  function getMotionAnimatedProps(
    props: { transition?: TransitionProp | null },
    style: Record<string, unknown>,
    disable: boolean,
    animationState: 'enter' | 'exit' | 'default' = 'default',
    transitionOverride?: TransitionProp | null
  ): AnimationProps {
    if (disable) {
      return {
        dontAnimate: style,
      }
    }

    const resolved = forAnimationState(
      resolveTransition(transitionOverride ?? props.transition ?? null, {
        animations: animations as Record<string, unknown>,
      }),
      animationState
    )
    const animationOptions = getAnimationOptions(resolved)

    let dontAnimate: Record<string, unknown> | undefined
    let doAnimate: Record<string, unknown> | undefined

    for (const key in style) {
      const value = style[key]
      // a key the transition does not name is set, never animated, which is
      // what a `transitionProperty` list narrows down to
      if (disableAnimationProps.has(key) || !getTransitionForKey(resolved, key)) {
        dontAnimate ||= {}
        dontAnimate[key] = value
      } else {
        doAnimate ||= {}
        doAnimate[key] = value
      }
    }

    return {
      dontAnimate,
      doAnimate,
      animationOptions,
    }
  }

  function getAnimationOptions(resolved: ResolvedTransition): TransitionAnimationOptions {
    if (!hasTransition(resolved)) return {}

    const result: TransitionAnimationOptions = {}

    // motion reads the default config from the TOP LEVEL as well as `default`
    if (resolved.all) {
      const base = entryToMotion(resolved.all)
      Object.assign(result, base)
      result.default = { ...base }
    }

    for (const entry of resolved.entries) {
      if (entry.property === 'all') continue
      const config = entryToMotion(entry)
      for (const key of styleKeysForProperty(entry.property)) {
        result[key] = { ...config }
      }
    }

    return result
  }
}

/**
 * one resolved entry as a motion `ValueTransition`.
 *
 * durations are in SECONDS here. motion is the only driver that wants that, so
 * the conversion lives at this single boundary. it used to be a post-pass that
 * checked `type === 'tween'` and skipped springs and anything typed `'timing'`,
 * which meant a `{ type: 'spring', duration: 200 }` ran for 200 seconds.
 */
function entryToMotion(entry: ResolvedEntry): ValueTransition {
  const delay = entry.delayMs ? { delay: entry.delayMs / 1000 } : null

  if (entry.timing.kind === 'spring') {
    return {
      type: 'spring',
      stiffness: entry.timing.stiffness,
      damping: entry.timing.damping,
      mass: entry.timing.mass,
      ...delay,
    } as ValueTransition
  }

  const bezier = easingToBezier(entry.timing.easing)
  return {
    type: 'tween',
    duration: entry.timing.durationMs / 1000,
    ...(bezier ? { ease: [bezier[0], bezier[1], bezier[2], bezier[3]] } : null),
    ...delay,
  } as ValueTransition
}

function removeRemovedStyles(
  prev: object,
  next: object,
  node: HTMLElement,
  dontClearIfIn?: object
) {
  for (const key in prev) {
    if (!(key in next)) {
      if (dontClearIfIn && key in dontClearIfIn) {
        continue
      }
      node.style[key as WritableStyleKey] = ''
    }
  }
}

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
    const [scope, animate] = useAnimateSSRSafe()
    const hostRef = useRef<HTMLElement>(null)
    const seededNode = useRef<HTMLElement>(null)
    const seededInCurrentFrame = useRef(false)
    const queuedAnimationFrames = useRef(new WeakMap<MotionValue, number>())
    const composedRefs = useComposedRefs(forwardedRef, ref, hostRef, scope)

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
      const currentValues = animatedStyle.motionValues
        ? animatedStyle.motionValues.map((value) => value.get())
        : animatedStyle.motionValue
          ? [animatedStyle.motionValue.get()]
          : []
      const initialSource = animatedStyle.getStyle(...currentValues)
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

    // subscribe before passive effects so a layout effect cannot set a value
    // between this node mounting and its MotionValue subscription.
    useIsomorphicLayoutEffect(() => {
      if (!animatedStyle) return

      const node = hostRef.current
      if (node instanceof HTMLElement && seededNode.current !== node) {
        const currentStyle = animatedStyle.motionValues
          ? animatedStyle.getStyle(
              ...animatedStyle.motionValues.map((value) => value.get())
            )
          : animatedStyle.motionValue
            ? animatedStyle.getStyle(animatedStyle.motionValue.get())
            : null
        const webStyle = currentStyle && resolvedAnimatedStyle?.resolve(currentStyle)
        if (webStyle) {
          assignInlineStyles(node, webStyle)
          seededNode.current = node
          seededInCurrentFrame.current = true
          requestAnimationFrame(() => {
            if (seededNode.current === node) seededInCurrentFrame.current = false
          })
        }
      }

      const toTransition = (
        animationConfig: AnimatedNumberStrategy | undefined
      ): AnimationOptions =>
        animationConfig?.type === 'timing'
          ? { type: 'tween', duration: (animationConfig.duration || 0) / 1000 }
          : animationConfig?.type === 'direct'
            ? { type: 'tween', duration: 0 }
            : { type: 'spring', ...(animationConfig as any) }

      const animateNodeTo = (
        nextStyle: Record<string, unknown>,
        strategy: AnimatedNumberStrategy | undefined,
        motionValue: MotionValue
      ) => {
        if (!(node instanceof HTMLElement) || hostRef.current !== node) return
        const webStyle = resolvedAnimatedStyle?.resolve(nextStyle)
        if (!webStyle) return
        // motion applies a zero-duration write on the next frame, so an
        // animation started before then would read the stale origin. hand it
        // the pending direct value as its start keyframe instead.
        const directStyle = pendingDirectStyles.get(node)
        const isDirect = strategy?.type === 'direct'
        let target: Record<string, unknown> = webStyle
        if (directStyle && !isDirect) {
          target = { ...webStyle }
          for (const key in directStyle) {
            if (key in webStyle) target[key] = [directStyle[key], webStyle[key]]
          }
        } else if (!isDirect && webStyle.transform !== undefined) {
          const from = holdTransform(node)
          if (from) target = { ...webStyle, transform: [from, webStyle.transform] }
        }
        if (isDirect) {
          assignInlineStyles(node, webStyle)
          pendingDirectStyles.set(node, webStyle)
          requestAnimationFrame(() => {
            if (pendingDirectStyles.get(node) === webStyle) {
              pendingDirectStyles.delete(node)
            }
          })
        }
        settlePendingMotionOnFinish(
          motionValue,
          animate(node, target as any, toTransition(strategy))
        )
      }

      const animateChangedValue = (
        nextStyle: Record<string, unknown>,
        strategy: AnimatedNumberStrategy | undefined,
        motionValue: MotionValue
      ) => {
        if (seededInCurrentFrame.current && seededNode.current === node) {
          const queuedFrame = queuedAnimationFrames.current.get(motionValue)
          if (queuedFrame !== undefined) cancelAnimationFrame(queuedFrame)
          const frame = requestAnimationFrame(() => {
            if (queuedAnimationFrames.current.get(motionValue) !== frame) return
            queuedAnimationFrames.current.delete(motionValue)
            if (hostRef.current === node) {
              animateNodeTo(nextStyle, strategy, motionValue)
            } else {
              const onFinish = PendingMotionOnFinish.get(motionValue)
              PendingMotionOnFinish.delete(motionValue)
              onFinish?.()
            }
          })
          queuedAnimationFrames.current.set(motionValue, frame)
          return
        }
        animateNodeTo(nextStyle, strategy, motionValue)
      }

      // multi-value path: subscribe to all motion values
      if (animatedStyle.motionValues) {
        const mvs = animatedStyle.motionValues
        const styleForAll = () =>
          animatedStyle.getStyle(...mvs.map((value) => value.get()))
        const unsubs = mvs.map((mv) =>
          mv.on('change', () =>
            animateChangedValue(styleForAll(), MotionValueStrategy.get(mv), mv)
          )
        )
        return () => unsubs.forEach((fn) => fn())
      }

      // single-value path
      const motionValue = animatedStyle.motionValue
      if (!motionValue) return

      return motionValue.on('change', (value) =>
        animateChangedValue(
          animatedStyle.getStyle(value),
          MotionValueStrategy.get(motionValue),
          motionValue
        )
      )
    }, [animatedStyle, resolvedAnimatedStyle])

    return <Element {...transformedProps} ref={composedRefs} />
  })

  ;(Component as typeof Component & { acceptRenderProp?: boolean }).acceptRenderProp =
    true

  return Component
}

function getDiff<T extends Record<string, unknown>>(
  previous: T | null,
  next: T
): Record<string, unknown> | null {
  if (!previous) {
    return next
  }

  let diff: Record<string, unknown> | null = null
  for (const key in next) {
    if (next[key] !== previous[key]) {
      diff ||= {}
      diff[key] = next[key]
    }
  }
  return diff
}

// motion.dev can't animate to "transparent" - convert it to rgba
// try to extract RGB from previous or next value for smooth color transitions
function fixTransparentColors(
  diff: Record<string, unknown>,
  previous: Record<string, unknown> | null,
  next?: Record<string, unknown> | null
): Record<string, unknown> {
  let result = diff
  for (const key in diff) {
    if (diff[key] === 'transparent') {
      let fixed = 'rgba(0, 0, 0, 0)'
      const candidates = [previous?.[key], next?.[key]]
      for (const candidate of candidates) {
        if (typeof candidate === 'string' && candidate !== 'transparent') {
          const rgbaMatch = candidate.match(/^rgba?\(([^,]+),\s*([^,]+),\s*([^,)]+)/)
          if (rgbaMatch) {
            fixed = `rgba(${rgbaMatch[1]}, ${rgbaMatch[2]}, ${rgbaMatch[3]}, 0)`
            break
          }
        }
      }
      if (result === diff) {
        result = { ...diff }
      }
      result[key] = fixed
    }
  }
  return result
}
