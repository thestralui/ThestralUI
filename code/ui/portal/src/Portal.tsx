'use client'

import { DocumentMarker } from '@thestralui/web/internal-runtime'
import { useDirection } from '@thestralui/use-direction'
import { ButtonNestingContext } from '@thestralui/stacks'
import '@thestralui/polyfill-dev'

import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import {
  ThestralUIRoot,
  Theme,
  useDidFinishSSR,
  usePortalThemeState,
} from '@thestralui/web'
import { useStackedZIndex, ZIndexHardcodedContext } from '@thestralui/z-index-stack'
import * as React from 'react'
import { createPortal } from 'react-dom'
import { getStackedZIndexProps } from './helpers'
import type { PortalProps } from './PortalProps'
import {
  initialDestination,
  registerModal,
  observeDestination,
  bindPortalHost,
} from './modalAccessibility'

const ModalOwner = React.createContext<string | null>(null)

export const Portal = React.memo((propsIn: PortalProps): React.ReactNode => {
  const { children, passThrough, style, open, hidden } = propsIn

  const { name: themeName, layers: themeLayers } = usePortalThemeState()
  const direction = useDirection(undefined, null)
  const didHydrate = useDidFinishSSR()
  const zIndex = useStackedZIndex(getStackedZIndexProps(propsIn))

  const id = React.useId()
  const parent = React.useContext(ModalOwner)
  // Owners commonly focus a modal field from their opening effect. Mount the
  // content in that same commit so its refs are available to the effect.
  const [destination, setDestination] = React.useState<HTMLElement | null>(() =>
    initialDestination(
      propsIn.accessibilityViewIsModal && typeof document !== 'undefined'
        ? document
        : undefined
    )
  )
  const sourceRef = React.useCallback(
    (source: HTMLTemplateElement | null) => {
      if (!source) return
      return observeDestination(source, !!parent, setDestination)
    },
    [parent]
  )
  const isModal =
    !!propsIn.accessibilityViewIsModal &&
    !propsIn.accessibilityElementsHidden &&
    !hidden &&
    !passThrough &&
    didHydrate
  const owner = isModal ? id : parent
  const hostRef = React.useCallback(
    (host: HTMLSpanElement | null) => {
      if (!host) return
      return bindPortalHost(
        host,
        owner,
        propsIn.accessibilityElementsHidden,
        style?.inset != null
      )
    },
    [owner, style?.inset, propsIn.accessibilityElementsHidden]
  )
  useIsomorphicLayoutEffect(() => {
    if (isModal && destination) return registerModal(destination, { id, parent, zIndex })
  }, [id, isModal, parent, zIndex, destination])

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
            <ThestralUIRoot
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
            </ThestralUIRoot>
          </ModalOwner.Provider>,
          destination
        )}
    </>
  )
})
