import React from 'react'
import type { DismissableProps } from './DismissableProps'

type Escape = () => void
type InputRef = React.Ref<unknown> | undefined

export function useDismissal(
  props: DismissableProps,
  useEvent: (handler: Escape) => Escape,
  createEscape: () => Parameters<NonNullable<DismissableProps['onEscapeKeyDown']>>[0],
  subscribeBack: (handler: Escape) => void | (() => void)
) {
  const escape = useEvent(() => {
    const details = createEscape()
    props.onEscapeKeyDown?.(details)
    if (!details.isCanceled) props.onDismiss?.(details)
  })
  const active = !props.forceUnmount && !!(props.onDismiss || props.onEscapeKeyDown)
  React.useEffect(() => {
    if (active) return subscribeBack(escape)
  }, [active, escape, subscribeBack])
  return active ? escape : undefined
}

export function useLayerChild(
  useComposedRefs: (...refs: InputRef[]) => InputRef,
  children: React.ReactNode,
  forwardedRef: React.Ref<unknown> | undefined,
  escape?: () => void
) {
  const child =
    React.isValidElement<{
      ref?: React.Ref<unknown>
      onAccessibilityEscape?: () => void
    }>(children) && children.type !== React.Fragment
      ? children
      : null
  const ref = useComposedRefs(child?.props.ref, forwardedRef)
  if (!child || (!forwardedRef && !escape)) return children
  return React.cloneElement(child, {
    ...(forwardedRef && { ref }),
    ...(escape && { onAccessibilityEscape: child.props.onAccessibilityEscape ?? escape }),
  })
}
