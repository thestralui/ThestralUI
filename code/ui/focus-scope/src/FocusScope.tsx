import { createRefComponent, useComposedRefs } from '@thestralui/compose-refs'
import { useIsomorphicLayoutEffect } from '@thestralui/constants'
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

/* -------------------------------------------------------------------------------------------------
 * FocusScope
 * -----------------------------------------------------------------------------------------------*/

type FocusScopeElement = HTMLDivElement
type Ancestors = readonly React.RefObject<HTMLElement | null>[]
const ScopeAncestors = React.createContext<Ancestors>([])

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

    const ancestors = React.useContext(ScopeAncestors)
    const self = React.useRef<FocusScopeElement>(null)
    const lineage = React.useMemo(() => [...ancestors, self], [ancestors])
    const childProps = useFocusScope(mergedProps, useComposedRefs(forwardedRef, self))
    const { ref, style, ...scopeProps } =
      childProps as React.HTMLAttributes<HTMLDivElement> & {
        ref: React.Ref<HTMLDivElement>
      }
    const children = mergedProps.children
    const child =
      mergedProps.asChild &&
      React.isValidElement<
        React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>
      >(children) &&
      children.type !== React.Fragment
        ? children
        : null
    const childRef = useComposedRefs(ref, child?.props.ref)
    return (
      <ScopeAncestors.Provider value={lineage}>
        {child ? (
          React.cloneElement(child, { ...scopeProps, ...child.props, ref: childRef })
        ) : (
          <div {...scopeProps} ref={ref} style={getFocusScopeStyle(style)}>
            {children}
          </div>
        )}
      </ScopeAncestors.Provider>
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

/** Recover after the browser has finished a focus transition, including removal
 * of the active control. Pointer selection inside the panel must not be interrupted. */
function setupFocusTrap(
  container: HTMLElement,
  lastFocused: React.MutableRefObject<HTMLElement | null>,
  recoverOnEnable: boolean
) {
  const doc = container.ownerDocument
  const view = doc.defaultView!
  let frame: number | undefined
  let selecting = false

  function recover() {
    if (frame !== undefined || selecting) return
    frame = view.requestAnimationFrame(() => {
      frame = undefined
      if (selecting || !isActiveScope(container, true)) return
      const current = activeElement(doc)
      if (ownsFocus(container, current) && !isHidden(current)) return

      const previous = lastFocused.current
      if (ownsFocus(container, previous) && !isHidden(previous)) {
        focus(previous)
        if (ownsFocus(container, activeElement(doc))) return
      }
      focusFirst(container)
    })
  }

  function handleFocusIn() {
    const target = activeElement(doc)
    if (ownsFocus(container, target)) lastFocused.current = target
    else recover()
  }

  function handleFocusOut(event: FocusEvent) {
    if (!ownsFocus(container, event.relatedTarget as HTMLElement | null)) recover()
  }

  function startSelection(event: PointerEvent) {
    selecting = event.composedPath().includes(container)
  }

  function endSelection() {
    selecting = false
  }

  const observer = new MutationObserver((records) => {
    const previous = lastFocused.current
    if (!previous) return
    // Ignore style churn in unrelated parts of an animating panel.
    if (
      !ownsFocus(container, previous) ||
      (records.some((record) => record.target.contains(previous)) && isHidden(previous))
    )
      recover()
  })
  observer.observe(container, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['disabled', 'hidden', 'inert', 'style', 'class'],
  })
  doc.addEventListener('pointerdown', startSelection, true)
  doc.addEventListener('pointerup', endSelection, true)
  doc.addEventListener('pointercancel', endSelection, true)
  doc.addEventListener('focusin', handleFocusIn)
  doc.addEventListener('focusout', handleFocusOut)
  if (recoverOnEnable) recover()

  return () => {
    if (frame !== undefined) view.cancelAnimationFrame(frame)
    observer.disconnect()
    doc.removeEventListener('pointerdown', startSelection, true)
    doc.removeEventListener('pointerup', endSelection, true)
    doc.removeEventListener('pointercancel', endSelection, true)
    doc.removeEventListener('focusin', handleFocusIn)
    doc.removeEventListener('focusout', handleFocusOut)
  }
}

export function useFocusScope(
  props: FocusScopeProps,
  forwardedRef?: React.Ref<FocusScopeElement>
) {
  const {
    loop = false,
    enabled = true,
    trapped = false,
    noFocus = false,
    onMountAutoFocus: onMountAutoFocusProp,
    onUnmountAutoFocus: onUnmountAutoFocusProp,
    forceUnmount,
    focusOnIdle = true,
    ...scopeProps
  } = props
  delete scopeProps.children
  delete scopeProps.asChild
  const active = enabled && !forceUnmount
  const ancestors = React.useContext(ScopeAncestors)
  const [container, setContainer] = React.useState<HTMLElement | null>(null)
  const onMountAutoFocus = useEvent(onMountAutoFocusProp)
  const onUnmountAutoFocus = useEvent(onUnmountAutoFocusProp)
  const lastFocused = React.useRef<HTMLElement | null>(null)
  const composedRefs = useComposedRefs(forwardedRef, setContainer)
  const opener = React.useRef<HTMLElement | null>(null)
  const session = React.useRef<{ started: boolean; canceled: boolean } | null>(null)

  // React applies a descendant's autoFocus before attaching the containing
  // ref. Preserve the active element before those layout effects run.
  React.useInsertionEffect(() => {
    if (active && typeof document !== 'undefined') {
      opener.current = activeElement(container?.ownerDocument ?? document)
    }
  }, [active])

  // A single open session can switch between trapping, zero focus and ordinary
  // focus. Return after refs and modal isolation have settled in the close commit.
  React.useEffect(() => {
    if (!active || !container) return
    const doc = container.ownerDocument
    const previous =
      opener.current?.ownerDocument === doc ? opener.current : activeElement(doc)
    const current = { started: false, canceled: false }
    session.current = current

    return () => {
      session.current = null
      lastFocused.current = null
      if (!current.started) return
      const details = createChangeEventDetails<'focus-out', Event>('focus-out')
      onUnmountAutoFocus(details)
      const focused = activeElement(doc)
      if (
        !details.isCanceled &&
        previous?.isConnected &&
        (!focused || focused === doc.body || contains(container, focused))
      ) {
        focus(previous)
      }
    }
  }, [active, container, onUnmountAutoFocus])

  useIsomorphicLayoutEffect(() => {
    if (!active || !container) return
    if (noFocus) {
      const doc = container.ownerDocument
      const blur = () => {
        const current = activeElement(doc)
        if (current && current !== doc.body) current.blur?.()
      }
      blur()
      doc.addEventListener('focusin', blur, true)
      return () => doc.removeEventListener('focusin', blur, true)
    }

    const entry = { container, trapped, ancestors }
    // Child layout effects run before their parent on a simultaneous mount.
    const index = focusScopes.findIndex((scope) => !ownsFocus(container, scope.container))
    focusScopes.splice(index < 0 ? focusScopes.length : index, 0, entry)
    const release = trapped
      ? setupFocusTrap(container, lastFocused, !!session.current?.started)
      : undefined
    return () => {
      release?.()
      focusScopes.splice(focusScopes.indexOf(entry), 1)
    }
  }, [container, active, trapped, noFocus, ancestors])

  const wait = !!focusOnIdle
  const min =
    typeof focusOnIdle === 'object'
      ? focusOnIdle.min
      : typeof focusOnIdle === 'number'
        ? focusOnIdle
        : 16
  const max =
    typeof focusOnIdle === 'object'
      ? focusOnIdle.max
      : typeof focusOnIdle === 'number'
        ? undefined
        : 200

  useAsyncEffect(
    async (signal) => {
      const current = session.current
      if (!active || !container || !current || noFocus) return
      const doc = container.ownerDocument
      const previous = activeElement(doc)
      const firstActivation = !current.started
      current.started = true
      if (contains(container, previous) && !isHidden(previous)) {
        lastFocused.current = previous
        return
      }
      if (firstActivation) {
        const details = createChangeEventDetails<'trigger-focus', Event>('trigger-focus')
        onMountAutoFocus(details)
        current.canceled = details.isCanceled
      }
      if (current.canceled) return
      if (wait) await idle(signal, { min, max })
      if (signal.aborted || !isActiveScope(container)) return

      // Respect an explicit choice made during the delay, even outside a
      // nonmodal scope. A live trap handles recovery independently.
      const focused = activeElement(doc)
      if (focused !== previous && focused !== doc.body) return
      focusFirst(container)
      lastFocused.current = activeElement(doc)
    },
    [active, container, noFocus, onMountAutoFocus, wait, min, max]
  )

  React.useEffect(() => {
    if (!container || !active || noFocus || (!loop && !trapped)) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== 'Tab' ||
        event.ctrlKey ||
        event.metaKey ||
        event.defaultPrevented ||
        !isActiveScope(container)
      )
        return
      const focused = activeElement(container.ownerDocument)
      const candidates = getTabbableCandidates(container)
      const first = candidates[0]
      const last = candidates[candidates.length - 1]
      if (!first || !last) {
        if (trapped) event.preventDefault()
      } else if (focused === (event.shiftKey ? first : last)) {
        event.preventDefault()
        // Native keyboard traversal reveals its destination. Match it when wrapping.
        if (loop) focus(event.shiftKey ? last : first, true, false)
      }
    }
    container.addEventListener('keydown', handleKeyDown, true)
    return () => container.removeEventListener('keydown', handleKeyDown, true)
  }, [container, trapped, loop, active, noFocus])

  const onKeyDown: (event: React.KeyboardEvent) => void =
    (scopeProps as React.HTMLAttributes<Element>).onKeyDown ?? emptyKeyDown

  return { ...(scopeProps as object), ref: composedRefs, onKeyDown }
}

function activeElement(doc: Document) {
  let node = doc.activeElement
  while (node?.shadowRoot?.activeElement) node = node.shadowRoot.activeElement
  return node as HTMLElement | null
}

function parent(node: HTMLElement): HTMLElement | null {
  return (
    node.assignedSlot ??
    node.parentElement ??
    ((node.getRootNode() as ShadowRoot).host as HTMLElement | undefined) ??
    null
  )
}

function contains(container: HTMLElement, node: HTMLElement | null): node is HTMLElement {
  if (!node?.getRootNode) return false
  for (let current: HTMLElement | null = node; current; current = parent(current)) {
    if (current === container) return true
  }
  return false
}

function isHidden(node: HTMLElement) {
  const view = node.ownerDocument.defaultView
  if (
    !view ||
    node.matches(':disabled') ||
    view.getComputedStyle(node).visibility === 'hidden'
  )
    return true
  for (let current: HTMLElement | null = node; current; current = parent(current)) {
    if (
      current.inert ||
      current.hidden ||
      view.getComputedStyle(current).display === 'none'
    )
      return true
  }
  return false
}

function getTabbableCandidates(container: HTMLElement) {
  const nodes: HTMLElement[] = []
  const radios = new Map<Node, Map<string, HTMLInputElement>>()
  function visit(children: ArrayLike<Element>) {
    for (let i = 0; i < children.length; i++) {
      const node = children[i] as HTMLElement
      if (node.inert || node.hidden) continue
      if (
        node.tabIndex >= 0 &&
        !node.matches('input[type="hidden"]') &&
        !isHidden(node)
      ) {
        if (node.matches('input[type="radio"][name]')) {
          const radio = node as HTMLInputElement
          const owner = radio.form ?? radio.getRootNode()
          let groups = radios.get(owner)
          if (!groups) {
            groups = new Map()
            radios.set(owner, groups)
          }
          if (radio.checked || !groups.has(radio.name)) groups.set(radio.name, radio)
        }
        nodes.push(node)
      }
      const assigned =
        node.tagName === 'SLOT' ? (node as HTMLSlotElement).assignedElements() : null
      visit(assigned?.length ? assigned : (node.shadowRoot ?? node).children)
    }
  }
  visit((container.shadowRoot ?? container).children)
  if (!radios.size) return nodes
  return nodes.filter((node) => {
    const input = node as HTMLInputElement
    if (input.type !== 'radio' || !input.name || input.checked) return true
    return radios.get(input.form ?? input.getRootNode())?.get(input.name) === input
  })
}

function focusFirst(container: HTMLElement) {
  const doc = container.ownerDocument
  const previous = activeElement(doc)
  for (const candidate of getTabbableCandidates(container)) {
    focus(candidate, true)
    const focused = activeElement(doc)
    if (focused === candidate || focused !== previous) return
  }

  // display:contents has no focusable box. Prefer the dialog frame, then
  // a visible content box, and leave any authored tab order intact.
  const frame =
    container.querySelector<HTMLElement>('[role="dialog"], [role="alertdialog"]') ??
    Array.from(container.querySelectorAll<HTMLElement>('*')).find(
      (node) =>
        !isHidden(node) && doc.defaultView?.getComputedStyle(node).display !== 'contents'
    ) ??
    container
  if (!frame.hasAttribute('tabindex')) {
    frame.tabIndex = -1
    frame.addEventListener(
      'blur',
      () => {
        if (frame.tabIndex === -1) frame.removeAttribute('tabindex')
      },
      { once: true }
    )
  }
  focus(frame)
}

function focus(element: HTMLElement, select = false, preventScroll = true) {
  const previous = activeElement(element.ownerDocument)
  element.focus?.({ preventScroll })
  if (
    select &&
    element !== previous &&
    element.tagName === 'INPUT' &&
    element === activeElement(element.ownerDocument)
  ) {
    ;(element as HTMLInputElement).select()
  }
}

const focusScopes: {
  container: HTMLElement
  trapped: boolean
  ancestors: Ancestors
}[] = []

// A React portal keeps its parent scope even though it leaves the DOM
// subtree. Only active descendants in the same document share the trap.
function ownsFocus(
  container: HTMLElement,
  node: HTMLElement | null
): node is HTMLElement {
  if (contains(container, node)) return true
  return focusScopes.some(
    (scope) =>
      scope.container.ownerDocument === container.ownerDocument &&
      scope.container.isConnected &&
      scope.ancestors.some((owner) => owner.current === container) &&
      contains(scope.container, node)
  )
}

function isActiveScope(container: HTMLElement, trapping = false) {
  return (
    focusScopes.find(
      (scope) =>
        (!trapping || scope.trapped) &&
        scope.container.ownerDocument === container.ownerDocument &&
        scope.container.isConnected &&
        !isHidden(scope.container)
    )?.container === container
  )
}

export { FocusScope }
export type { FocusScopeProps }
