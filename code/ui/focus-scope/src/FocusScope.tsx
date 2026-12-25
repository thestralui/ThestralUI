import { createRefComponent, useComposedRefs } from '@thestralui/compose-refs'
import { isWeb, useIsomorphicLayoutEffect } from '@thestralui/constants'
import { createChangeEventDetails } from '@thestralui/core'
import { idle, useAsyncEffect } from '@thestralui/use-async'
import { useEvent } from '@thestralui/use-event'
import * as React from 'react'
import { useFocusScopeControllerContext } from './FocusScopeController'
import type { FocusScopeProps, ScopedProps } from './types'

const FOCUS_SCOPE_STYLE: React.CSSProperties = { display: 'contents' }

const emptyKeyDown = () => {}

const controllerKeys = [
  'enabled',
  'loop',
  'trapped',
  'noFocus',
  'onMountAutoFocus',
  'onUnmountAutoFocus',
  'forceUnmount',
  'focusOnIdle',
] as const satisfies readonly (keyof FocusScopeProps)[]

type FocusableTarget = HTMLElement | { focus(): void }

/* -------------------------------------------------------------------------------------------------
 * FocusScope
 * -----------------------------------------------------------------------------------------------*/

type FocusScopeElement = HTMLDivElement

const FocusScope = createRefComponent<FocusScopeElement, FocusScopeProps>(
  function FocusScope(
    { __scopeFocusScope, ...props }: ScopedProps<FocusScopeProps>,
    forwardedRef
  ) {
    // Check for controller context and merge props
    const context = useFocusScopeControllerContext('FocusScope', __scopeFocusScope, {
      warn: false,
      fallback: {},
    })

    const mergedProps = { ...props }
    for (const key of controllerKeys) {
      const value = context[key]
      if (value != null) (mergedProps as Record<string, unknown>)[key] = value
    }

    const childProps = useFocusScope(mergedProps, forwardedRef)
    const { ref, style, ...scopeProps } =
      childProps as React.HTMLAttributes<HTMLDivElement> & {
        ref: React.Ref<HTMLDivElement>
      }
    const children = mergedProps.children

    return (
      <div {...scopeProps} ref={ref} style={getFocusScopeStyle(style)}>
        {children}
      </div>
    )
  }
)

function getFocusScopeStyle(style?: React.CSSProperties) {
  if (!style) return FOCUS_SCOPE_STYLE
  return {
    ...style,
    display: 'contents',
  }
}

/* -------------------------------------------------------------------------------------------------
 * setupFocusTrap - extracted function to set up trap immediately in ref callback
 * -----------------------------------------------------------------------------------------------*/

function setupFocusTrap(
  container: HTMLElement,
  lastFocusedElementRef: React.MutableRefObject<HTMLElement | null>
): () => void {
  // use rAF to schedule refocus after browser's event handling completes
  // this prevents a loop where we try to refocus but the browser keeps overriding
  let rafId: number | null = null

  function scheduleRefocus() {
    if (rafId !== null) return // already scheduled
    rafId = requestAnimationFrame(() => {
      rafId = null
      if (!isActiveFocusScope(container)) return
      // check if focus is still outside container
      if (!container.contains(document.activeElement)) {
        const previous = lastFocusedElementRef.current
        if (previous && container.contains(previous)) {
          focus(previous)
        } else {
          const first = findVisible(getTabbableCandidates(container), container)
          if (first) focus(first)
          else focusScopeFallback(container)
        }
      }
    })
  }

  function handleFocusIn(event: FocusEvent) {
    if (!isActiveFocusScope(container)) return
    const target = event.target as HTMLElement | null

    if (container.contains(target)) {
      // track the last focused element inside the container
      lastFocusedElementRef.current = target
    } else if (target?.contains(container)) {
      // focus landed on an ANCESTOR of the container (e.g. the native <dialog>
      // wrapper a modal Dialog renders around its FocusScope content). during a
      // text-selection drag the browser transiently focuses that ancestor; this
      // is not focus escaping the modal, so refocusing the first tabbable element
      // here only steals focus mid-drag and collapses the selection. ignore it.
    } else {
      // focus went outside container, schedule refocus after browser settles
      scheduleRefocus()
    }
  }

  function handleFocusOut(event: FocusEvent) {
    if (!isActiveFocusScope(container)) return
    const relatedTarget = event.relatedTarget as HTMLElement | null
    // relatedTarget === null means focus was lost to nothing rather than moved
    // to another element — this happens while drag-selecting text or pressing on
    // a non-focusable surface inside the dialog. radix's FocusScope returns early
    // here; without this guard the rAF refocus steals focus to the first tabbable
    // element mid-drag and collapses the in-progress text selection.
    if (relatedTarget === null) return
    // likewise, focus moving up to an ancestor of the container (the native
    // <dialog> wrapper) during a pointer drag is not focus leaving the modal —
    // refocusing would collapse the active text selection.
    if (relatedTarget.contains(container)) return
    if (!container.contains(relatedTarget)) {
      // focus leaving container, schedule refocus after browser settles
      scheduleRefocus()
    }
  }

  // Removing a focused control can return focus to the page without firing focusin.
  const observer = new MutationObserver(() => {
    const previous = lastFocusedElementRef.current
    if (previous && !container.contains(previous) && isActiveFocusScope(container))
      scheduleRefocus()
  })
  observer.observe(container, { childList: true, subtree: true })

  document.addEventListener('focusin', handleFocusIn)
  document.addEventListener('focusout', handleFocusOut)

  return () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    observer.disconnect()
    document.removeEventListener('focusin', handleFocusIn)
    document.removeEventListener('focusout', handleFocusOut)
  }
}

/* -------------------------------------------------------------------------------------------------
 * useFocusScope
 * -----------------------------------------------------------------------------------------------*/

function getScopeProps({
  children: _children,
  asChild: _asChild,
  ...props
}: FocusScopeProps) {
  return props
}

export function useFocusScope(
  props: FocusScopeProps,
  forwardedRef?: React.Ref<FocusScopeElement>
) {
  const {
    loop = false,
    enabled = true,
    trapped: trappedProp = false,
    noFocus = false,
    onMountAutoFocus: onMountAutoFocusProp,
    onUnmountAutoFocus: onUnmountAutoFocusProp,
    forceUnmount,
    focusOnIdle = true,
    ...scopeProps
  } = getScopeProps(props)
  // noFocus is a "zero focus" mode that takes precedence over trapping
  const trapped = noFocus ? false : trappedProp
  const [container, setContainer] = React.useState<HTMLElement | null>(null)
  const onMountAutoFocus = useEvent(onMountAutoFocusProp)
  const onUnmountAutoFocus = useEvent(onUnmountAutoFocusProp)
  const lastFocusedElementRef = React.useRef<HTMLElement | null>(null)

  const trapCleanupRef = React.useRef<(() => void) | null>(null)
  const setContainerRef = React.useCallback(
    (node: HTMLElement | null) => {
      trapCleanupRef.current?.()
      trapCleanupRef.current =
        isWeb && node && enabled && trapped
          ? setupFocusTrap(node, lastFocusedElementRef)
          : null
      setContainer(node)
    },
    [enabled, trapped]
  )
  const composedRefs = useComposedRefs(forwardedRef, setContainerRef)

  useIsomorphicLayoutEffect(() => {
    if (container && enabled && !forceUnmount && !noFocus) {
      focusScopes.unshift(container)
      return () => {
        focusScopes.splice(focusScopes.indexOf(container), 1)
      }
    }
  }, [container, enabled, forceUnmount, noFocus])

  // zero focus mode: while active, nothing on the page can hold focus -
  // not inside the scope, not outside it. any focusin is immediately
  // blurred so document.activeElement settles on body
  useIsomorphicLayoutEffect(() => {
    if (!isWeb) return
    if (!enabled || !noFocus || !container) return

    const blurActiveElement = () => {
      const active = document.activeElement as HTMLElement | null
      if (active && active !== document.body && typeof active.blur === 'function') {
        active.blur()
      }
    }

    // clear any element already holding focus on activation
    blurActiveElement()

    // capture phase so we run before any other focus handling
    document.addEventListener('focusin', blurActiveElement, true)
    return () => {
      document.removeEventListener('focusin', blurActiveElement, true)
    }
  }, [enabled, noFocus, container])

  useAsyncEffect(
    async (signal) => {
      if (!enabled) return
      if (!container || typeof document === 'undefined') return
      if (forceUnmount) return
      // zero focus mode skips all auto-focus behavior
      if (noFocus) return

      const previouslyFocusedElement = document.activeElement as HTMLElement | null
      const hasFocusedCandidate =
        container.contains(previouslyFocusedElement) &&
        previouslyFocusedElement !== null &&
        !isHidden(previouslyFocusedElement, container)

      const restoreFocus = () => {
        if (typeof document === 'undefined') return
        const details = createChangeEventDetails<'focus-out', Event>('focus-out')
        onUnmountAutoFocus?.(details)
        if (details.isCanceled) return

        // Another component may already have taken focus during this commit.
        const currentFocus = document.activeElement as HTMLElement | null
        const focusHasMovedOutside =
          currentFocus &&
          currentFocus !== document.body &&
          currentFocus !== container &&
          !container.contains(currentFocus)

        if (!focusHasMovedOutside) {
          focus(previouslyFocusedElement ?? document.body, true)
        }
      }
      // Return focus during effect cleanup even if mount autofocus is still awaiting idle.
      signal.addEventListener('abort', restoreFocus, { once: true })

      if (hasFocusedCandidate) return
      const details = createChangeEventDetails<'trigger-focus', Event>('trigger-focus')
      onMountAutoFocus?.(details)
      if (details.isCanceled) return

      if (focusOnIdle) {
        await idle(
          signal,
          typeof focusOnIdle === 'object'
            ? focusOnIdle
            : {
                // we can't wait too long or else user can take an action and then we focus
                max: 200,
                min: typeof focusOnIdle === 'number' ? focusOnIdle : 16,
              }
        )
      }
      if (signal.aborted || !isActiveFocusScope(container)) return

      // Keep focus if the user moved it into the scope while waiting.
      const focusedWhileWaiting = document.activeElement as HTMLElement | null
      if (
        focusedWhileWaiting !== previouslyFocusedElement &&
        focusedWhileWaiting !== container &&
        container.contains(focusedWhileWaiting)
      )
        return

      const visibleCandidates = getTabbableCandidates(container).filter(
        (candidate) => candidate.tagName !== 'A' && !isHidden(candidate, container)
      )
      focusFirst(visibleCandidates)
      lastFocusedElementRef.current = visibleCandidates[0] ?? container

      if (
        document.activeElement === previouslyFocusedElement &&
        visibleCandidates.length === 0
      ) {
        focusScopeFallback(container)
      }
    },
    [
      enabled,
      container,
      forceUnmount,
      noFocus,
      onMountAutoFocus,
      onUnmountAutoFocus,
      focusOnIdle,
    ]
  )

  // Capture Tab before child handlers so the focus trap can wrap at its edges.
  React.useEffect(() => {
    if (!container || !trapped || !loop || !enabled) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== 'Tab' ||
        event.ctrlKey ||
        event.metaKey ||
        !isActiveFocusScope(container)
      )
        return
      const focused = document.activeElement
      if (!focused) return
      const [first, last] = getTabbableEdges(container)
      if (!first || !last) {
        event.preventDefault()
      } else if (focused === (event.shiftKey ? first : last)) {
        event.preventDefault()
        focus(event.shiftKey ? last : first, true)
      }
    }
    container.addEventListener('keydown', handleKeyDown, true)
    return () => container.removeEventListener('keydown', handleKeyDown, true)
  }, [container, trapped, loop, enabled])

  const onKeyDown: (event: React.KeyboardEvent) => void =
    (scopeProps as any).onKeyDown ?? emptyKeyDown

  return {
    ...scopeProps,
    ref: composedRefs,
    onKeyDown,
  }
}

/* -------------------------------------------------------------------------------------------------
 * Utils
 * -----------------------------------------------------------------------------------------------*/

function focusScopeFallback(container: HTMLElement) {
  const frame =
    container.querySelector<HTMLElement>('[role="dialog"], [role="alertdialog"]') ??
    container
  if (!frame.hasAttribute('tabindex')) frame.tabIndex = -1
  focus(frame)
}

/**
 * Attempts focusing the first element in a list of candidates.
 * stops when a candidate holds focus or focusing it moves focus elsewhere.
 */
function focusFirst(candidates: HTMLElement[]) {
  const previouslyFocusedElement = document.activeElement
  for (const candidate of candidates) {
    focus(candidate, true)
    if (
      document.activeElement === candidate ||
      document.activeElement !== previouslyFocusedElement
    )
      return
  }
}

/**
 * Returns the first and last tabbable elements inside a container.
 */
function getTabbableEdges(container: HTMLElement) {
  const candidates = getTabbableCandidates(container)
  const first = findVisible(candidates, container)
  const last = findVisible(candidates.reverse(), container)

  return [first, last] as const
}

/**
 * Returns a list of potential tabbable candidates.
 *
 * NOTE: This is only a close approximation. For example it doesn't take into account cases like when
 * elements are not visible. This cannot be worked out easily by just reading a property, but rather
 * necessitate runtime knowledge (computed styles, etc). We deal with these cases separately.
 *
 */
function getTabbableCandidates(container: HTMLElement) {
  const nodes: HTMLElement[] = []
  const elements = container.querySelectorAll<
    HTMLElement & { disabled?: boolean; type?: string }
  >('*')
  for (const node of elements) {
    if (
      node.tabIndex >= 0 &&
      !node.disabled &&
      !node.hidden &&
      !(node.tagName === 'INPUT' && node.type === 'hidden')
    )
      nodes.push(node)
  }
  // we do not take into account the order of nodes with positive `tabIndex` as it
  // hinders accessibility to have tab order different from visual order.
  return nodes
}

/**
 * Returns the first visible element in a list.
 * NOTE: Only checks visibility up to the `container`.
 */
function findVisible(elements: HTMLElement[], container: HTMLElement) {
  for (const element of elements) {
    // we stop checking if it's hidden at the `container` level (excluding)
    if (!isHidden(element, container)) return element
  }
}

function isHidden(node: HTMLElement, container: HTMLElement) {
  if (getComputedStyle(node).visibility === 'hidden') return true
  while (node) {
    // we stop at `upTo` (excluding it)
    if (node === container) return false
    if (getComputedStyle(node).display === 'none') return true
    node = node.parentElement as HTMLElement
  }
  return false
}

function isSelectableInput(
  element: any
): element is FocusableTarget & { select: () => void } {
  return element instanceof HTMLInputElement && 'select' in element
}

function focus(element?: FocusableTarget | null, select = false) {
  // only focus if that element is focusable
  if (element?.focus) {
    const previouslyFocusedElement = document.activeElement
    // NOTE: we prevent scrolling on focus, to minimize jarring transitions for users
    try {
      element.focus({ preventScroll: true })
      // only select if its not the same element, it supports selection and we need to select
      if (element !== previouslyFocusedElement && isSelectableInput(element) && select)
        element.select()
    } catch {
      // In some cases focus might fail, ignore silently
    }
  }
}

/* -------------------------------------------------------------------------------------------------
 * FocusScope stack
 * -----------------------------------------------------------------------------------------------*/

const focusScopes: HTMLElement[] = []

function isActiveFocusScope(container: HTMLElement) {
  // A higher modal can make a later-mounted sibling inert, or expose it again
  // without remounting either scope. Read the current isolation at focus time.
  return (
    typeof document !== 'undefined' &&
    focusScopes.find((scope) => scope.isConnected && !scope.closest('[inert]')) ===
      container
  )
}

export { FocusScope }

export type { FocusScopeProps }
