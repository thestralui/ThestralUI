'use client'

import {
  entryToCSS,
  forAnimationState,
  getMaxDurationMs,
  hasTransition,
  resolveTransition,
  toCSSTransition,
  type AnimationsConfig,
} from '@thestralui/animation-helpers'
import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { ResetPresence, usePresence } from '@thestralui/use-presence'
import type { AnimationDriver } from '@thestralui/web'
import { transformsToString } from '@thestralui/web/internal-runtime'
import React from 'react'

// rAF-driven animated number is browser-only. read (don't call) at module scope
// so ssr never touches requestAnimationFrame.
const hasRAF = typeof requestAnimationFrame !== 'undefined'

// CSS transitions register after style recalc. A rejected animation may have a replacement.
function waitForAnimations(
  node: HTMLElement,
  onFinish: (finished: boolean) => void,
  exitDurationMs?: number
) {
  let wait: { node: HTMLElement; onFinish: typeof onFinish } | undefined = {
    node,
    onFinish,
  }
  let frame: number | undefined
  let deadline: Promise<void> | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  const finish = (value: boolean) => {
    clearTimeout(timer)
    const callback = wait?.onFinish
    wait = undefined
    callback?.(value)
  }
  const shouldWait = (animation: Animation) => {
    if (exitDurationMs === undefined || 'transitionProperty' in animation) return true
    // A host can run an independent keyframe loop alongside its exit.
    // Honor finite effects only when they fit the authored transition.
    const end = animation.effect?.getComputedTiming().endTime
    return (
      animation.playState === 'running' &&
      typeof end === 'number' &&
      Number.isFinite(end) &&
      end / Math.abs(animation.playbackRate) <= exitDurationMs
    )
  }
  const completion = (animation: Animation) => {
    if (exitDurationMs === undefined || 'transitionProperty' in animation)
      return animation.finished
    // A previously running WAAPI animation can pause or slow down at any time.
    deadline ??= new Promise<void>((resolve) => {
      timer = setTimeout(resolve, exitDurationMs)
    })
    return Promise.race([animation.finished, deadline])
  }
  const check = () => {
    frame = undefined
    const animations = wait?.node.getAnimations().filter(shouldWait)
    if (!animations?.length) return finish(true)
    Promise.all(animations.map(completion)).then(
      () => finish(true),
      () => {
        if (!wait) return
        if (
          wait.node
            .getAnimations()
            .some(
              (animation) =>
                shouldWait(animation) &&
                (animation.playState === 'running' || animation.pending)
            )
        )
          check()
        else finish(false)
      }
    )
  }
  if (typeof node.getAnimations !== 'function') queueMicrotask(() => finish(true))
  else if (hasRAF) frame = requestAnimationFrame(check)
  else queueMicrotask(check)
  return () => {
    clearTimeout(timer)
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
    wait = undefined
  }
}

// Interpolate a typed number for WebKit opacity exits. A composited opacity
// transition can expose its first painted value after the fade ends and before
// the main thread processes completion. The custom property keeps the computed
// opacity and the transition that presence waits for on the same timeline.
const exitOpacityProperty = '--thestralui-exit-opacity'
const registeredOpacityDocuments = new WeakSet<Document>()

function registerExitOpacityProperty(node: HTMLElement): boolean {
  const document = node.ownerDocument
  const view = document.defaultView
  if (!view?.navigator.vendor.startsWith('Apple') || !view.CSS?.registerProperty) {
    return false
  }
  if (!registeredOpacityDocuments.has(document)) {
    try {
      view.CSS.registerProperty({
        name: exitOpacityProperty,
        syntax: '<number>',
        inherits: false,
        initialValue: '1',
      })
    } catch (error) {
      // Another copy of the driver can already have registered it in this document.
      if ((error as DOMException).name !== 'InvalidModificationError') throw error
    }
    registeredOpacityDocuments.add(document)
  }
  return true
}

const CSS_TRANSFORM_PROPERTIES: Record<string, string[]> = {
  transform: ['translate', 'scale', 'rotate', 'transform'],
  x: ['translate'],
  y: ['translate'],
  scale: ['scale'],
  scaleX: ['scale'],
  scaleY: ['scale'],
  rotate: ['rotate'],
  rotateX: ['transform'],
  rotateY: ['transform'],
  rotateZ: ['transform'],
  skewX: ['transform'],
  skewY: ['transform'],
}

const getCSSProperties = (key: string) => {
  return CSS_TRANSFORM_PROPERTIES[key] || [key]
}

const hyphenatedPropertyCache: Record<string, string> = {}
const emptyProperties: string[] = []

function hyphenateProperty(property: string): string {
  if (property.startsWith('--')) return property
  return (hyphenatedPropertyCache[property] ||= property.replace(
    /[A-Z]/g,
    (letter) => `-${letter.toLowerCase()}`
  ))
}

function getLifecycleCSSProperties(keys: Set<string> | undefined): string[] {
  if (!keys?.size) return emptyProperties
  const properties = new Set<string>()
  for (const key of keys) {
    // timing clauses configure the transition, not its destination properties.
    if (key === 'transition' || key === 'transitionProperty') continue
    for (const property of getCSSProperties(key)) {
      properties.add(hyphenateProperty(property))
    }
  }
  return [...properties].sort()
}

function readComputedProperties(
  node: HTMLElement,
  properties: readonly string[]
): Record<string, string> {
  if (typeof getComputedStyle !== 'function') return {}
  const computed = getComputedStyle(node)
  const values: Record<string, string> = {}
  for (const property of properties) {
    const value = computed.getPropertyValue(property)
    if (value) values[property] = value
  }
  return values
}

function applyCSSProperties(node: HTMLElement, values: Record<string, string>): void {
  for (const property in values) {
    node.style.setProperty(property, values[property])
  }
}

function startExitTransitions(node: HTMLElement, target: Record<string, string>) {
  applyCSSProperties(node, target)
  // getAnimations flushes the style change. A pending compositor transition
  // would otherwise spend its first paint at time zero even on a busy frame.
  const animations = node.getAnimations?.()
  const timeline = node.ownerDocument.timeline
  const frame = timeline?.currentTime
  if (!animations || typeof frame !== 'number' || !Number.isFinite(frame)) return
  for (const animation of animations) {
    if (
      'transitionProperty' in animation &&
      typeof animation.transitionProperty === 'string' &&
      Object.hasOwn(target, animation.transitionProperty) &&
      animation.timeline === timeline &&
      animation.pending &&
      animation.startTime === null &&
      animation.playState === 'running' &&
      animation.playbackRate > 0 &&
      !(animation.effect as KeyframeEffect | null)?.pseudoElement
    ) {
      animation.startTime = frame
    }
  }
}

function clearCSSProperties(node: HTMLElement, properties: readonly string[]): void {
  for (const property of properties) {
    node.style.removeProperty(property)
  }
}

export function createAnimations<A extends AnimationsConfig>(
  animations: A
): AnimationDriver<A> {
  return {
    animations,
    usePresence,
    ResetPresence,
    inputStyle: 'css',
    outputStyle: 'css',

    useAnimations: ({
      props,
      presence,
      style,
      componentState,
      stateRef,
      styleState,
      onTransition,
    }: any) => {
      const isHydrating = componentState.unmounted === true
      const isEntering = !!componentState.unmounted
      const isExiting = presence?.[0] === false
      const sendExitComplete = presence?.[1]
      const onTransitionRef = React.useRef(onTransition)
      onTransitionRef.current = onTransition
      const emit = (
        phase: 'start' | 'end',
        cause: 'enter' | 'exit' | 'update',
        finished?: boolean
      ) => {
        onTransitionRef.current?.(
          phase === 'end' ? { phase, cause, finished } : { phase, cause }
        )
      }

      // Track if we just finished entering (transition from entering to not entering)
      // This is needed because the CSS transition happens on the render AFTER t_unmounted is removed
      const wasEnteringRef = React.useRef(isEntering)
      const justFinishedEntering = wasEnteringRef.current && !isEntering

      // exit cycle guards to prevent stale/duplicate completion
      const exitCycleIdRef = React.useRef(0)
      const exitCompletedRef = React.useRef(false)
      const wasExitingRef = React.useRef(false)
      const sendExitCompleteRef = React.useRef(sendExitComplete)
      const lastMountedStyleRef = React.useRef<Record<string, string>>({})
      sendExitCompleteRef.current = sendExitComplete

      const exitCSSProperties = getLifecycleCSSProperties(
        styleState?.programLifecycleStyleKeys?.exit
      )
      const exitCSSPropertiesSignature = exitCSSProperties.join('\0')

      // onTransition lifecycle bookkeeping (independent from presence completion)
      const prevUpdateSigRef = React.useRef<string | null>(null)
      const exitStartedRef = React.useRef(false)

      // A transition may span ordinary renders, but never a disconnected Activity.
      const waits = React.useRef<{
        capture?: () => void
        enter?: () => void
        update?: () => void
      }>({}).current
      useIsomorphicLayoutEffect(
        () => () => {
          waits.capture?.()
          waits.enter?.()
          waits.update?.()
          waits.enter = undefined
          waits.update = undefined
        },
        []
      )

      // detect transition into/out of exiting state
      const justStartedExiting = isExiting && !wasExitingRef.current
      const justStoppedExiting = !isExiting && wasExitingRef.current

      // start new exit cycle only on transition INTO exiting
      if (justStartedExiting) {
        exitCycleIdRef.current++
        exitCompletedRef.current = false
      }
      if (justStoppedExiting) {
        exitCycleIdRef.current++
      }

      React.useEffect(() => {
        wasEnteringRef.current = isEntering
        wasExitingRef.current = isExiting
      })

      const startEnter =
        !isExiting &&
        componentState.unmounted === 'should-enter' &&
        styleState?.hasEnterStyle
      useIsomorphicLayoutEffect(() => {
        if (!startEnter) return
        const { host, baseSetStateShallow } = stateRef.current
        const view = host?.ownerDocument?.defaultView
        if (!view || host.nodeType !== 1) return

        // Resolve the enter class before releasing it in this commit. Waiting
        // for animation frames can leave a toast hittable at its initial offset
        // before it starts moving, or delay the start of an overlay fade.
        void view.getComputedStyle(host).display
        baseSetStateShallow?.({ unmounted: false })
      }, [startEnter])

      // Snapshot the actual mounted CSS values for every property with an exit
      // clause. Most program values live in generated classes rather than the
      // inline `style` object, so computed style is the only complete source.
      // The snapshot becomes the reset point for normal and interrupted exits.
      useIsomorphicLayoutEffect(() => {
        if (isExiting) {
          waits.capture?.()
          return
        }
        const host = stateRef.current.host
        if (!host || !exitCSSProperties.length) {
          lastMountedStyleRef.current = {}
          return
        }
        const node = host as HTMLElement
        const capture = () => {
          if (stateRef.current.host !== node || wasExitingRef.current) return
          lastMountedStyleRef.current = readComputedProperties(node, exitCSSProperties)
        }

        // The first mounted layout effect can run while an enter clause is still
        // active. Capture again after that concrete transition settles so a later
        // exit restarts from the mounted value, not the enter value.
        // A child with initial={false} can still inherit an ancestor's enter
        // selector. Its own entering flag won't change when that class clears.
        if (
          justFinishedEntering ||
          (!isEntering && node.parentElement?.closest('.t_unmounted'))
        ) {
          waits.capture?.()
          waits.capture = waitForAnimations(node, capture)
        } else {
          capture()
        }
      }, [isExiting, isEntering, justFinishedEntering, exitCSSPropertiesSignature])

      // use effectiveTransition computed by createComponent (single source of truth)
      const effectiveTransition = styleState?.effectiveTransition ?? props.transition

      // one parser, one preset lookup, one spring solver, shared with the other
      // three drivers. this driver decides nothing about what a transition means.
      const animationState = isExiting
        ? 'exit'
        : isEntering || justFinishedEntering
          ? 'enter'
          : 'default'
      const resolved = forAnimationState(
        resolveTransition(effectiveTransition, {
          animations: animations as Record<string, unknown>,
        }),
        animationState
      )

      // the entries stand as authored; the browser resolves them under css
      // last-wins, and narrowing to a property list is `transitionProperty`
      const hasKeys = hasTransition(resolved)

      let transition: string | undefined
      const getTransition = () => {
        return (transition ??= toCSSTransition(resolved) ?? '')
      }

      // Set up the CSS transition once per exit. A media change may add or
      // remove properties mid-flight without starting a new presence cycle.
      useIsomorphicLayoutEffect(() => {
        const host = stateRef.current.host
        if (!sendExitComplete || !isExiting || !host || !hasKeys) return
        const node = host as HTMLElement

        // capture current cycle id for this effect
        const cycleId = exitCycleIdRef.current

        // React can apply the exit class in the same render batch as the
        // transition. Restart from the last mounted computed values so normal
        // and interrupted exits both produce a concrete browser transition.
        let cancelled = false
        let usesExitOpacityProperty = false

        const mountedStyle = lastMountedStyleRef.current
        const canRestart =
          exitCSSProperties.length > 0 && Object.keys(mountedStyle).length > 0
        if (canRestart) {
          node.style.transition = 'none'
          // With transitions disabled, the exit classes expose their final
          // targets immediately. Capture those, then restore the mounted values.
          const exitTarget = readComputedProperties(node, exitCSSProperties)
          applyCSSProperties(node, mountedStyle)
          let exitTransition = getTransition()
          const opacityTransition =
            mountedStyle.opacity &&
            exitTarget.opacity &&
            mountedStyle.opacity !== exitTarget.opacity &&
            registerExitOpacityProperty(node) &&
            resolved.entries.findLast(
              ({ property }) => property === 'all' || property === 'opacity'
            )
          if (opacityTransition) {
            usesExitOpacityProperty = true
            node.style.setProperty(exitOpacityProperty, mountedStyle.opacity)
            node.style.opacity = `var(${exitOpacityProperty})`
            exitTarget[exitOpacityProperty] = exitTarget.opacity
            delete exitTarget.opacity
            exitTransition += `, opacity 0s, ${entryToCSS({
              ...opacityTransition,
              property: exitOpacityProperty,
            })}`
          }
          void node.offsetHeight
          // Keep the mounted snapshot through the commit. Start the exit
          // before paint so even a one-millisecond transition can finish
          // on the next frame. Re-entry can cancel it in the same turn.
          queueMicrotask(() => {
            if (cancelled || cycleId !== exitCycleIdRef.current) return
            node.style.transition = exitTransition
            startExitTransitions(node, exitTarget)
          })
        }

        return () => {
          cancelled = true
          clearCSSProperties(node, exitCSSProperties)
          if (usesExitOpacityProperty) node.style.removeProperty(exitOpacityProperty)
          // restore transition: the exit handling sets node.style.transition='none'
          // directly on the DOM (bypassing React). if exit is interrupted (e.g. same-key
          // re-entry in AnimatePresence), React won't re-apply its managed transition
          // value because it hasn't changed in the virtual DOM. clearing the inline
          // override lets React's value take effect again.
          node.style.transition = ''
        }
      }, [isExiting])

      // Refresh only the completion wait when the set of transitions changes.
      // In particular, leave the running opacity and its timeline untouched.
      useIsomorphicLayoutEffect(() => {
        const host = stateRef.current.host
        if (!sendExitComplete || !isExiting || !host) return
        const node = host as HTMLElement

        // capture current cycle id for this effect
        const cycleId = exitCycleIdRef.current

        // emit exit start once per cycle
        if (!exitStartedRef.current) {
          exitStartedRef.current = true
          emit('start', 'exit')
        }

        // helper to complete exit with guards. the exit 'end' event fires
        // immediately before presence safeToRemove so users can observe exit
        // completion without reaching into presence internals.
        const completeExit = (finished = true) => {
          if (cycleId !== exitCycleIdRef.current) return
          if (exitCompletedRef.current) return
          exitCompletedRef.current = true
          if (exitStartedRef.current) {
            exitStartedRef.current = false
            emit('end', 'exit', finished)
          }
          sendExitCompleteRef.current?.()
        }

        // if no properties animate (`transition="none"`), complete immediately
        if (!hasKeys) {
          completeExit()
          return
        }

        // Browser transitions own their completion. Only concurrent effects
        // are limited to the configured exit duration.
        return waitForAnimations(node, completeExit, getMaxDurationMs(resolved))
      }, [isExiting, exitCSSPropertiesSignature])

      // signature of the animatable style, so the update effect can detect
      // in-place style changes. the css driver applies most style values as
      // atomic classNames (not inline style), so the signature must include the
      // className map. only computed when a listener is attached.
      const styleSignature = onTransition
        ? (() => {
            const rest = { ...style }
            delete rest.transition
            return `${JSON.stringify(styleState?.classNames ?? null)}|${JSON.stringify(rest)}`
          })()
        : ''

      // enter lifecycle: emit start when the enter transition kicks off, end
      // once every animation on the node finishes (getAnimations-based, resolves
      // immediately for zero-animation elements). Replacing or canceling the
      // wait releases its completion callback.
      useIsomorphicLayoutEffect(() => {
        const host = stateRef.current.host
        if (!onTransitionRef.current || isExiting || !justFinishedEntering || !host) {
          return
        }
        const node = host as HTMLElement
        emit('start', 'enter')
        waits.enter?.()
        waits.enter = waitForAnimations(node, (finished) => {
          waits.enter = undefined
          emit('end', 'enter', finished)
        })
      }, [justFinishedEntering, isExiting])

      // update lifecycle: a style change while mounted (not entering or exiting).
      // a new update that supersedes an in-flight one emits end(finished:false).
      useIsomorphicLayoutEffect(() => {
        const host = stateRef.current.host
        if (
          !onTransitionRef.current ||
          isEntering ||
          justFinishedEntering ||
          isExiting ||
          !host
        ) {
          // keep the signature current so leaving enter/exit isn't seen as an update
          prevUpdateSigRef.current = styleSignature
          return
        }
        const previous = prevUpdateSigRef.current
        prevUpdateSigRef.current = styleSignature
        if (previous === null || previous === styleSignature) return

        const node = host as HTMLElement
        if (waits.update) emit('end', 'update', false)
        emit('start', 'update')
        waits.update?.()
        waits.update = waitForAnimations(node, (finished) => {
          waits.update = undefined
          emit('end', 'update', finished)
        })
      }, [styleSignature, isEntering, justFinishedEntering, isExiting])

      // interruption: emit a finished:false end for an enter canceled by an exit,
      // or an exit canceled by a re-enter (before its own completion fired).
      useIsomorphicLayoutEffect(() => {
        if (justStartedExiting && waits.enter) {
          waits.enter()
          waits.enter = undefined
          emit('end', 'enter', false)
        }
        if (justStoppedExiting && exitStartedRef.current && !exitCompletedRef.current) {
          exitStartedRef.current = false
          emit('end', 'exit', false)
        }
      }, [justStartedExiting, justStoppedExiting])

      // thestralui doesnt even use animation output during hydration
      if (isHydrating) {
        return null
      }

      // Check if we have any animation to apply
      if (!hasKeys) {
        return null
      }

      if (Array.isArray(style.transform)) {
        style.transform = transformsToString(style.transform)
      }

      style.transition = getTransition()

      if (process.env.NODE_ENV === 'development' && props['debug'] === 'verbose') {
        console.info('CSS animation', {
          props,
          animations,
          resolved,
          style,
          isEntering,
          isExiting,
        })
      }

      return { style, className: isEntering ? 't_unmounted' : '' }
    },
  }
}
