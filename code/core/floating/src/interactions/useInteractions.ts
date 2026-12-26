'use client'

import { useInsertionEffect, useMemo } from 'react'
import type { HTMLProps } from 'react'
import type { ElementProps } from './types'

type PropGetter = (userProps?: Record<string, any>) => Record<string, any>

// merges prop getters from multiple interaction hooks.
// event handlers are chained (all run), first non-undefined return value wins.
// non-function props: user props override hook props.
//
// the getters are memoized on the hook outputs so a consumer can hold the
// result in context: every interaction hook memoizes its props, so a render
// that changes none of them keeps the same getters
function createPropGetterCache(key: keyof ElementProps) {
  type Entry = {
    outputs: Array<ElementProps[keyof ElementProps] | undefined>
    getter: PropGetter
  }
  let committed: Entry | undefined
  return {
    read(list: Array<ElementProps | void>): Entry {
      const outputs = list.map((props) => props?.[key])
      const last = committed
      if (
        last &&
        outputs.length === last.outputs.length &&
        outputs.every((value, index) => Object.is(value, last.outputs[index]))
      ) {
        return last
      }
      return { outputs, getter: (props) => mergeProps(outputs, props, key === 'item') }
    },
    commit(entry: Entry) {
      committed = entry
    },
  }
}

function usePropGetter(list: Array<ElementProps | void>, key: keyof ElementProps) {
  // A suspended render must not replace the getter used by the committed tree.
  const cache = useMemo(() => createPropGetterCache(key), [key])
  const entry = cache.read(list)
  useInsertionEffect(() => {
    cache.commit(entry)
  }, [cache, entry])
  return entry.getter
}

export function useInteractions(propsList: Array<ElementProps | void>) {
  const getReferenceProps = usePropGetter(propsList, 'reference')
  const getFloatingProps = usePropGetter(propsList, 'floating')
  const getItemProps = usePropGetter(propsList, 'item')

  return useMemo(
    () => ({
      getReferenceProps: getReferenceProps as (
        userProps?: HTMLProps<Element>
      ) => Record<string, any>,
      getFloatingProps: getFloatingProps as (
        userProps?: HTMLProps<HTMLElement>
      ) => Record<string, any>,
      getItemProps: getItemProps as (
        userProps?: HTMLProps<HTMLElement>
      ) => Record<string, any>,
    }),
    [getReferenceProps, getFloatingProps, getItemProps]
  )
}

function mergeProps(
  list: Array<Record<string, any> | ((...args: any[]) => any) | void>,
  userProps?: Record<string, any>,
  objectsOnly = false
): Record<string, any> {
  const handlers: Record<string, Array<(...args: any[]) => any>> = Object.create(null)
  // hook static props first, then user props override
  const result: Record<string, any> = {}

  for (const props of list) {
    if (!props || (objectsOnly && typeof props !== 'object')) continue
    for (const [key, value] of Object.entries(props)) {
      if (typeof value === 'function') {
        ;(handlers[key] ??= []).push(value)
      } else {
        result[key] = value
      }
    }
  }

  // merge event handlers from hooks
  for (const [key, fns] of Object.entries(handlers)) {
    result[key] = (...args: any[]) => {
      for (const fn of fns) {
        const out = fn(...args)
        if (out !== undefined) return out
      }
    }
  }

  // user props override everything — but chain event handlers
  for (const [key, value] of Object.entries(userProps ?? {})) {
    if (key === 'style') {
      result.style = { ...result.style, ...value }
    } else if (typeof value === 'function' && result[key]) {
      const hookFn = result[key]
      result[key] = (...args: any[]) => {
        value(...args)
        hookFn(...args)
      }
    } else {
      result[key] = value
    }
  }

  return result
}
