'use client'

import type { ThestralUIProviderProps } from '../styling/types/types'
import { ThestralUIProvider as RootProvider } from '../styling/theme/ThestralUIProvider'
import { BodyTextProvider } from './typography/text/body-text-provider'
import { PortalProvider } from '../behaviors/layering/portal/PortalRegistry'
import { ZIndexStackContext } from '../behaviors/layering/z-index/context'

export const ThestralUIProvider = ({ children, ...props }: ThestralUIProviderProps) => {
  return (
    <RootProvider {...props}>
      <ZIndexStackContext.Provider value={1}>
        <BodyTextProvider>
          <PortalProvider shouldAddRootHost>{children}</PortalProvider>
        </BodyTextProvider>
      </ZIndexStackContext.Provider>
    </RootProvider>
  )
}
