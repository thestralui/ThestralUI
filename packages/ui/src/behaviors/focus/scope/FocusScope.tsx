import { createRefComponent, useComposedRefs } from '../../../runtime/refs'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { createChangeEventDetails } from '../../../styling/eventDetails'
import { useAsyncEffect } from '../../../hooks/use-async'
import { idle } from '../../../runtime/overlay/idle'
import { DocumentMarker } from '../../../runtime/overlay/document'
import { useEvent } from '../../../runtime/event'
import * as React from 'react'
import {
  activeElement,
  enterScope,
  hasVisibleFocus,
  isActiveScope,
  observeTab,
  registerScope,
  rememberFocus,
  scopeDocument,
} from '../../../runtime/overlay/focus'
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

type FocusScopeElement = React.ComponentRef<'div'>
type FocusTarget = NonNullable<ReturnType<typeof activeElement>>
type Ancestors = readonly React.RefObject<FocusTarget | null>[]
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
      childProps as React.HTMLAttributes<FocusScopeElement> & {
        ref: React.Ref<FocusScopeElement>
      }
    const children = mergedProps.children
    const child =
      mergedProps.asChild &&
      React.isValidElement<
        React.HTMLAttributes<FocusScopeElement> & React.RefAttributes<FocusScopeElement>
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
  const [container, setContainer] = React.useState<FocusTarget | null>(null)
  const onMountAutoFocus = useEvent(onMountAutoFocusProp)
  const onUnmountAutoFocus = useEvent(onUnmountAutoFocusProp)
  const lastFocused = React.useRef<FocusTarget | null>(null)
  const composedRefs = useComposedRefs(forwardedRef, setContainer)
  const opener = React.useRef<FocusTarget | null>(null)
  const session = React.useRef<{ started: boolean; canceled: boolean } | null>(null)

  // React applies a descendant's autoFocus before attaching the containing
  // ref. Preserve the active element before those layout effects run.
  React.useInsertionEffect(() => {
    if (!active) return
    const owner = scopeDocument(container, DocumentMarker.owner)
    if (owner) opener.current = activeElement(owner)
  }, [active])

  // A single open session can switch between trapping, zero focus and ordinary
  // focus. Return after refs and modal isolation have settled in the close commit.
  React.useEffect(() => {
    if (!active || !container) return
    const restore = rememberFocus(container, opener.current)
    const current = { started: false, canceled: false }
    session.current = current

    return () => {
      session.current = null
      lastFocused.current = null
      if (!current.started) return
      const details = createChangeEventDetails<'focus-out', Event>('focus-out')
      onUnmountAutoFocus(details)
      if (!details.isCanceled) restore()
    }
  }, [active, container, onUnmountAutoFocus])

  useIsomorphicLayoutEffect(() => {
    if (!active || !container) return
    return registerScope(
      { container, trapped, ancestors },
      lastFocused,
      noFocus,
      !!session.current?.started
    )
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
      const owner = scopeDocument(container, DocumentMarker.owner)
      if (!owner) return
      const previous = activeElement(owner)
      const firstActivation = !current.started
      current.started = true
      if (hasVisibleFocus(container, previous)) {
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

      enterScope(container, previous, lastFocused)
    },
    [active, container, noFocus, onMountAutoFocus, wait, min, max]
  )

  React.useEffect(() => {
    if (!container || !active || noFocus || (!loop && !trapped)) return
    return observeTab(container, trapped, loop)
  }, [container, trapped, loop, active, noFocus])

  const onKeyDown: (event: React.KeyboardEvent) => void =
    (scopeProps as { onKeyDown?: React.KeyboardEventHandler }).onKeyDown ?? emptyKeyDown

  return { ...(scopeProps as object), ref: composedRefs, onKeyDown }
}

export { FocusScope }
export type { FocusScopeProps }
