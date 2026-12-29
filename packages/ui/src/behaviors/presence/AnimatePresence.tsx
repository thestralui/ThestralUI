import { useConstant } from '../../hooks/use-constant'
import { useForceUpdate } from '../../hooks/use-force-update'
import type { FunctionComponent, PropsWithChildren, ReactElement, ReactNode } from 'react'
import {
  Children,
  Fragment,
  isValidElement,
  useContext,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { LayoutGroupContext } from './LayoutGroupContext'
import { PresenceChild } from './PresenceChild'
import type { AnimatePresenceProps } from './types'

type ComponentKey = string | number

const getChildKey = (child: ReactElement<any>): ComponentKey => child.key ?? ''

function onlyElements(children: ReactNode): ReactElement<any>[] {
  const filtered: ReactElement<any>[] = []
  Children.forEach(children, (child, index) => {
    if (isValidElement(child) && child.key != null) filtered.push(child)
    else if (child != null)
      filtered.push(<Fragment key={`unkeyed-${index}`}>{child}</Fragment>)
  })
  return filtered
}

export const AnimatePresence: FunctionComponent<PropsWithChildren<AnimatePresenceProps>> =
  function AnimatePresence({
    children,
    initial = true,
    onExitComplete,
    mode = 'sync',
    presenceAffectsLayout = true,
    custom,
    passThrough = false,
    present = true,
  }) {
    const batch = useMemo(
      () => ({ children: onlyElements(children), passThrough, mode }),
      [children, passThrough, mode]
    )
    const presentChildren = batch.children
    const presentKeys = new Set(presentChildren.map(getChildKey))
    const pendingPresentChildren = useRef(presentChildren)
    const exits = useConstant(
      () =>
        new Map<
          ComponentKey,
          { complete: boolean; custom: AnimatePresenceProps['custom'] }
        >()
    )
    // Initially closed children have never been present, so they have no exit to finish.
    const retained = useConstant(
      () => new Set<ComponentKey>(!present && !passThrough ? presentKeys : undefined)
    )
    const [diffed, setDiffed] = useState({ batch, first: true })
    const [renderedChildren, setRenderedChildren] = useState(presentChildren)
    const localForceRender = useForceUpdate()
    const forceRender = useContext(LayoutGroupContext).forceRender ?? localForceRender

    function finishBatch() {
      if (!exits.size) return
      for (const exit of exits.values()) {
        if (!exit.complete) return
      }
      if (!present) {
        for (const child of pendingPresentChildren.current)
          retained.add(getChildKey(child))
      }
      exits.clear()
      forceRender()
      setRenderedChildren(pendingPresentChildren.current)
      onExitComplete?.()
    }

    // Commit the batch before any driver's layout effect can complete an exit.
    // A suspended render must not freeze a custom value or cancel an exit.
    useInsertionEffect(() => {
      pendingPresentChildren.current = presentChildren
      if (passThrough) {
        exits.clear()
        retained.clear()
        return
      }
      for (const key of retained) {
        if (present || !presentKeys.has(key)) retained.delete(key)
      }
      for (const child of renderedChildren) {
        const key = getChildKey(child)
        if (present && presentKeys.has(key)) exits.delete(key)
        else if (!retained.has(key) && !exits.has(key))
          exits.set(key, { complete: false, custom })
      }
    })

    // Re-entry can cancel the sole remaining unfinished exit.
    useLayoutEffect(finishBatch)

    if (batch !== diffed.batch) {
      let nextChildren = [...presentChildren]
      if (!passThrough && !diffed.batch.passThrough) {
        const previousKeys = new Set(renderedChildren.map(getChildKey))
        let exiting = false
        renderedChildren.forEach((child, index) => {
          if (!presentKeys.has(getChildKey(child)) && !retained.has(getChildKey(child))) {
            nextChildren.splice(index, 0, child)
            exiting = true
          }
        })
        if (mode === 'wait' && exiting) {
          nextChildren = nextChildren.filter((child) =>
            previousKeys.has(getChildKey(child))
          )
        }
      }
      setRenderedChildren(nextChildren)
      setDiffed({ batch, first: false })
      return null
    }

    return (
      <>
        {renderedChildren.map((child) => {
          const key = getChildKey(child)
          const isPresent = passThrough || (present && presentKeys.has(key))
          const exit = exits.get(key)
          return (
            <PresenceChild
              key={key}
              isPresent={isPresent}
              passThrough={passThrough}
              initial={!diffed.first || initial ? undefined : false}
              custom={!isPresent && exit ? exit.custom : custom}
              presenceAffectsLayout={presenceAffectsLayout}
              onExitComplete={
                isPresent
                  ? undefined
                  : () => {
                      const pending = exits.get(key)
                      if (!pending) return
                      pending.complete = true
                      finishBatch()
                    }
              }
            >
              {child}
            </PresenceChild>
          )
        })}
      </>
    )
  }
