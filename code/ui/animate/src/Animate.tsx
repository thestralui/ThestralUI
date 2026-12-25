import type { AnimatePresenceProps } from '@thestralui/animate-presence'
import { AnimatePresence } from '@thestralui/animate-presence'
import {
  Fragment,
  cloneElement,
  isValidElement,
  startTransition,
  useEffect,
  useState,
} from 'react'

// A retained child may not subscribe to animations at all. Keep its key and
// owner stable, and block input on the host for the whole inactive cycle.
function retainedChildren(children: React.ReactNode, active: boolean): React.ReactNode {
  if (active) return children
  if (Array.isArray(children))
    return children.map((child) => retainedChildren(child, false))
  const child = children
  if (!isValidElement<Record<string, unknown>>(child)) return child
  if (child.type === Fragment)
    return cloneElement(
      child,
      undefined,
      retainedChildren(child.props.children as React.ReactNode, active)
    )
  return cloneElement(
    child,
    process.env.THESTRALUI_TARGET === 'native'
      ? {
          pointerEvents: 'none',
          focusable: false,
          accessible: false,
          accessibilityElementsHidden: true,
          importantForAccessibility: 'no-hide-descendants',
        }
      : { inert: true }
  )
}

type BaseProps = {
  children: React.ReactNode
  passThrough?: boolean
}

type PresenceProps = AnimatePresenceProps & {
  type: 'presence'
  present: boolean
  keepChildrenMounted?: boolean
  lazyMount?: boolean
}

export type AnimateProps = BaseProps & PresenceProps

/**
 * Because mounting and unmounting children can be expensive, this gives us the
 * option to avoid that.
 *
 * type: 'presence' will act just like AnimatePresence, except you use `present`
 * instead of conditional children.
 * Note that this does avoid reconciling the children even when present={false}
 * so no extra cost to perf over AnimatePresence.
 *
 * type: 'presence' with keepChildrenMounted renders even closed children (after a lazy mount), so you pay
 * the cost up-front to mount them, but then you avoid the mount cost at the start
 * of the animation.
 *
 * There's no "right way" it just depends on the use case, this component just makes
 * it easier to choose the strategy yourself.
 *
 *
 */

export function Animate({
  children,
  lazyMount,
  type,
  present,
  passThrough,
  ...props
}: AnimateProps): React.ReactNode {
  const { keepChildrenMounted, ...presenceProps } = props
  const [mounted, setMounted] = useState(!lazyMount || !!passThrough)
  // A visible subtree must stay mounted when lazy mounting is enabled later.
  // Pass-through already rendered it, so switching back needs no deferred work.
  if (!mounted && (!lazyMount || passThrough)) setMounted(true)
  useEffect(() => {
    if (!mounted && present) startTransition(() => setMounted(true))
  }, [mounted, present])

  if (type !== 'presence') return <>{children}</>
  return (
    <AnimatePresence
      {...presenceProps}
      passThrough={passThrough}
      present={!keepChildrenMounted || present}
      presenceAffectsLayout={props.presenceAffectsLayout ?? !keepChildrenMounted}
    >
      {keepChildrenMounted && (passThrough || mounted)
        ? retainedChildren(children, present || !!passThrough)
        : passThrough || (mounted && present)
          ? children
          : null}
    </AnimatePresence>
  )
}
