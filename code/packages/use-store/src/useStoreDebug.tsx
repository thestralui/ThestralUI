import React from 'react'

import type { StoreInfo } from './interfaces'

// Debug registrations and tracking survive rerenders of the same subscriber.
export const useCurrentComponent = () => {
  const [component] = React.useState(() => ({}))
  return component
}

export function useDebugStoreComponent(StoreCons: any) {
  const cmp = useCurrentComponent()

  // add in outer loop to pickup immediately
  DebugStores.add(StoreCons)
  if (!DebugComponents.has(cmp)) {
    DebugComponents.set(cmp, new Set())
  }
  const stores = DebugComponents.get(cmp)!
  stores.add(StoreCons)

  React.useLayoutEffect(() => {
    return () => {
      DebugStores.delete(StoreCons)
      stores.delete(StoreCons)
    }
  }, [StoreCons, stores])
}

export const shouldDebug = (component: any, info: Pick<StoreInfo, 'storeInstance'>) => {
  const StoreCons = info.storeInstance?.constructor
  return DebugComponents.get(component)?.has(StoreCons)
}

export const DebugComponents = new Map<any, Set<any>>()
export const DebugStores = new Set<any>()
