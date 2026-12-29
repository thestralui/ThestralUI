import { useContext, useMemo, useState } from 'react'
import { ZIndexHardcodedContext, ZIndexStackContext } from './context'
import {
  useLayerOrder,
  ZIndexBranchContext,
  ZIndexRegistryContext,
} from './scopedZIndices'

export function StackZIndexRoot({ children }: { children: React.ReactNode }) {
  const [registry] = useState(() => ({}))
  return (
    <ZIndexRegistryContext.Provider value={registry}>
      <ZIndexStackContext.Provider value={1}>
        <ZIndexHardcodedContext.Provider value={undefined}>
          <ZIndexBranchContext.Provider value={null}>
            {children}
          </ZIndexBranchContext.Provider>
        </ZIndexHardcodedContext.Provider>
      </ZIndexStackContext.Provider>
    </ZIndexRegistryContext.Provider>
  )
}

export const StackZIndexContext = ({
  children,
  zIndex,
}: {
  children: React.ReactNode
  zIndex?: number
}) => {
  const existing = useContext(ZIndexStackContext)

  const parent = useContext(ZIndexBranchContext)
  const inheritedPin = useContext(ZIndexHardcodedContext)
  const order = useLayerOrder()
  const branch = useMemo(
    () => ({
      depth: parent?.depth ?? existing,
      path: [...(parent?.path ?? []), order],
    }),
    [parent, existing, order]
  )

  return (
    <ZIndexBranchContext.Provider value={branch}>
      <ZIndexHardcodedContext.Provider value={zIndex ?? inheritedPin}>
        <ZIndexStackContext.Provider value={existing + 1}>
          {children}
        </ZIndexStackContext.Provider>
      </ZIndexHardcodedContext.Provider>
    </ZIndexBranchContext.Provider>
  )
}
