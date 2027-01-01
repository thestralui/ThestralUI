'use client'

import { DocumentMarker } from '../../styling/internal-runtime'
import { useDirection } from '@thestralui/ui/hooks/use-direction/index'
import { ButtonNestingContext } from '@thestralui/ui/components/layout/stack/index'

import { useIsomorphicLayoutEffect } from '../../constants/index'
import { PortalThemeRoot } from '@thestralui/ui/styling/theme/ThestralUIRoot'
import { Theme, useDidFinishSSR, usePortalThemeState } from '../../styling/index'
import { useStackedZIndex, ZIndexHardcodedContext } from '../z-index-stack/index'
import * as React from 'react'
import { createPortal } from '@thestralui/web/overlay/renderer'
import { getStackedZIndexProps } from '@thestralui/ui/behaviors/layering/portal/helpers'
import type { PortalProps } from '@thestralui/ui/behaviors/layering/portal/PortalProps'
import {
  ModalOwner,
  usePortalOwner,
} from '@thestralui/ui/behaviors/layering/portal/usePortalOwner'

export const Portal = React.memo((propsIn: PortalProps): React.ReactNode => {
  const { children, passThrough, style, open, hidden } = propsIn

  const { name: themeName, layers: themeLayers } = usePortalThemeState()
  const direction = useDirection(undefined, null)
  const didHydrate = useDidFinishSSR()
  const zIndex = useStackedZIndex(getStackedZIndexProps(propsIn))

  const { owner, hostRef, destination, sourceRef } = usePortalOwner(
    propsIn,
    didHydrate,
    zIndex,
    useIsomorphicLayoutEffect
  )

  if (passThrough) {
    return children
  }

  if (!didHydrate) {
    return null
  }

  // The source marker identifies the React subtree's actual document, even
  // when it was itself rendered through a portal into another window.
  return (
    <>
      <DocumentMarker ref={sourceRef} />
      {destination &&
        createPortal(
          <ModalOwner.Provider value={owner}>
            <PortalThemeRoot
              ref={hostRef}
              theme={themeName}
              style={{
                zIndex,
                direction,
                position: 'fixed',
                inset: 0,
                contain: 'strict',
                pointerEvents: open ? 'auto' : 'none',
                // ios 26 safari colors the status-bar strip by hit-testing the top edge
                // of the viewport: a full-viewport fixed host whose children are all
                // invisible (opacity 0) samples as a solid white bar. visibility:hidden
                // boxes are never hit-tested, and unlike display:none they keep layout,
                // so closed-but-mounted content can still be measured. consumers pass
                // hidden while closed AND not animating out (a childless host is
                // already exempt from sampling, so default undefined is fine).
                visibility: hidden ? 'hidden' : undefined,
                display: 'flex',
                ...style,
              }}
            >
              {/* the portal escapes its mount ancestry, so direct theme values have to be
          replayed here or portaled content silently falls back to the theme */}
              {themeLayers.reduceRight(
                (node, layer, index) => (
                  <Theme key={index} forceClassName _themeUpdate={layer}>
                    {node}
                  </Theme>
                ),
                // provide computed z-index to children so nested portals can stack above
                (
                  <ZIndexHardcodedContext.Provider value={zIndex}>
                    <ButtonNestingContext.Provider value={false}>
                      {children}
                    </ButtonNestingContext.Provider>
                  </ZIndexHardcodedContext.Provider>
                ) as React.ReactNode
              )}
            </PortalThemeRoot>
          </ModalOwner.Provider>,
          destination
        )}
    </>
  )
})
