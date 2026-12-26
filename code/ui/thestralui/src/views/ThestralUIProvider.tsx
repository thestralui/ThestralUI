'use client'

import type { ThestralUIProviderProps } from '@thestralui/core'
import { ThestralUIProvider as OGProvider } from '@thestralui/core'
import { BodyTextProvider } from '@thestralui/text/internal-runtime'
import { PortalProvider } from '@thestralui/portal'
import { ZIndexStackContext } from '@thestralui/z-index-stack'

export const ThestralUIProvider = ({ children, ...props }: ThestralUIProviderProps) => {
  return (
    <OGProvider {...props}>
      <ZIndexStackContext.Provider value={1}>
        <BodyTextProvider>
          <PortalProvider shouldAddRootHost>{children}</PortalProvider>
        </BodyTextProvider>
      </ZIndexStackContext.Provider>
    </OGProvider>
  )
}
