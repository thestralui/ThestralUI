import { useContext, useState } from 'react'
import { ZIndexHardcodedContext, ZIndexStackContext } from './context'
import { ZIndexRegistryContext } from './scopedZIndices'

export function StackZIndexRoot({ children }: { children: React.ReactNode }) {
  const [registry] = useState(() => ({}))
  return (
    <ZIndexRegistryContext.Provider value={registry}>
      <ZIndexStackContext.Provider value={1}>
        <ZIndexHardcodedContext.Provider value={undefined}>
          {children}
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

  let content = (
    <ZIndexStackContext.Provider value={existing + 1}>
      {children}
    </ZIndexStackContext.Provider>
  )

  if (typeof zIndex !== 'undefined') {
    content = (
      <ZIndexHardcodedContext.Provider value={zIndex}>
        {content}
      </ZIndexHardcodedContext.Provider>
    )
  }

  return content
}
