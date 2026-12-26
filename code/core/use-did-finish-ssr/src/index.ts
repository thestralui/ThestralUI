'use client'

import * as React from 'react'
import { ClientOnlyContext } from './ClientOnly'

export { ClientOnly, ClientOnlyContext } from './ClientOnly'

export const useIsClientOnly = (): boolean => {
  return React.useContext(ClientOnlyContext)
}

export const useDidFinishSSR: () => boolean =
  process.env.THESTRALUI_TARGET === 'native' ? () => true : useWebHydration

function useWebHydration(): boolean {
  const clientOnly = React.useContext(ClientOnlyContext)
  const hydrated = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
  return clientOnly || hydrated
}

const subscribe = () => () => {}

type FunctionOrValue<Value> = Value extends () => infer X ? X : Value

export function useClientValue<Value>(value?: Value): FunctionOrValue<Value> | undefined {
  const done = useDidFinishSSR()
  if (!done || value === undefined) return undefined
  if (typeof value === 'function') return value()
  return value as FunctionOrValue<Value>
}
